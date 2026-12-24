// 蓝图皮肤工坊 · 皮肤广场后端（Cloudflare Workers + D1 + KV）。接口约定见 docs/API.md。

// 文件存储：现在用 KV（免费档不用绑卡，1 GB ≈ 1000 套皮肤；超额只会停写，不扣费）。
// 这里包成 R2 的 get/put/delete 样子，以后迁到 R2 只要把 store() 改成直接返回 env.FILES_R2。
function store(env) {
  const kv = env.FILES;
  return {
    async get(key) {
      const r = await kv.getWithMetadata(key, { type: 'stream' });
      if (!r || r.value === null) return null;
      return { body: r.value, httpMetadata: { contentType: r.metadata && r.metadata.ct } };
    },
    put(key, value, opts) {
      const ct = opts && opts.httpMetadata && opts.httpMetadata.contentType;
      return kv.put(key, value, { metadata: { ct: ct || 'application/octet-stream' } });
    },
    delete(key) { return kv.delete(key); },
  };
}

const LIM = {
  skinBytes: 256 * 1024,
  themeBytes: 4 * 1024 * 1024,     // 酒馆主题：壁纸和图标会直接存进文件里
  scriptBytes: 4 * 1024 * 1024,    // 配套脚本：只有站主能放
  imgBytes: 5 * 1024 * 1024,
  imgTotal: 20 * 1024 * 1024,
  bodyMax: 28 * 1024 * 1024,
  summary: 80, intro: 2000, tags: 6, tagLen: 12, caption: 40,
  nameLen: 60, authorLen: 40, reason: 200,
  maxImgs: 8,
  postPerDay: 6, putPerDay: 30, reportPerDay: 12,
  assetBytes: 600 * 1024, assetPerDay: 30,   // 工坊「一键转公链」：单张 ≤ 600 KB（工坊先压过），每人每天 30 张
};
const DAY = 86400000;
const B32 = 'abcdefghijklmnopqrstuvwxyz234567';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization,Content-Type',
  'Access-Control-Expose-Headers': 'Content-Disposition',
  'Access-Control-Max-Age': '86400',
  'Cross-Origin-Resource-Policy': 'cross-origin',   // 工坊在另一个源，要能显示图片缩略图、读 skin.json
};

class HttpError extends Error {
  constructor(status, msg, extra) { super(msg); this.status = status; this.extra = extra; }
}
const bad = (msg) => new HttpError(400, msg);

function json(obj, status = 200, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS, ...extra },
  });
}

const PREFIX = '/skins';                       // 挂在蓝乐园 /skins 下，见 docs/接入蓝乐园.md
// 工坊域名 / 蓝乐园域名来自 env（wrangler.jsonc 的 vars；本地用 --var 覆盖）
const DEFAULT_STUDIO = 'https://blueprint-skin-studio.lanleyuan.workers.dev';
const DEFAULT_HOME = 'https://home.lanleyuan.workers.dev';
const PAGES = { '': '/gallery.html', '/': '/gallery.html', '/bridge': '/bridge.html', '/bridge/': '/bridge.html', '/admin': '/admin.html', '/admin/': '/admin.html' };
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://cdn.discordapp.com; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";

// 工坊域名上除 / 和 /index.html 以外的路径都跳去蓝乐园（GET/HEAD 301，其余 308）
export function studioRedirect(url, method, env) {
  const home = (env.HOME_ORIGIN || DEFAULT_HOME).replace(/\/+$/, '');
  const p = url.pathname;
  let to;
  if (p === '/gallery.html' || p === '/gallery') to = PREFIX;
  else if (p === '/admin.html' || p === '/admin') to = PREFIX + '/admin';
  else if (p === PREFIX || p.startsWith(PREFIX + '/')) to = p;
  else to = PREFIX + p;
  const status = method === 'GET' || method === 'HEAD' ? 301 : 308;
  return new Response(null, { status, headers: { Location: home + to + url.search } });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const full = url.pathname;
    if (url.origin === (env.STUDIO_ORIGIN || DEFAULT_STUDIO)) {
      if (full === '/' || full === '/index.html') return servePage(request, env, url, '/index.html');
      if (full === '/sample/index.html') return servePage(request, env, url, full);   // 预览用的酒馆样例页
      return studioRedirect(url, request.method, env);
    }
    if (full !== PREFIX && !full.startsWith(PREFIX + '/')) return notFound();
    const p = full.slice(PREFIX.length);          // '' | '/' | '/studio' | '/api/...' | '/f/...'
    if (p === '/studio' || p === '/studio/') {
      return new Response(null, { status: 302, headers: { Location: (env.STUDIO_ORIGIN || DEFAULT_STUDIO).replace(/\/+$/, '') + '/' + url.search, 'Cache-Control': 'no-store' } });
    }
    if (Object.prototype.hasOwnProperty.call(PAGES, p)) return servePage(request, env, url, PAGES[p]);
    if (!(p.startsWith('/api/') || p === '/api' || p.startsWith('/f/'))) return notFound();
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    try {
      if (p.startsWith('/f/')) return await serveFile(request, env, decodeURIComponent(p.slice(3)));
      return await route(request, env, url, p);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message, ...(e.extra || {}) }, e.status);
      console.error('worker error', e && e.stack || e);
      return json({ error: '服务器出错了，请稍后再试' }, 500);
    }
  },
};

function notFound() {
  return new Response('Not Found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
}

async function servePage(request, env, url, file) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
  const res = await env.ASSETS.fetch(new Request(new URL(file, url), request));
  const h = new Headers(res.headers);
  h.set('Cache-Control', 'public, max-age=0, must-revalidate');
  if (file === '/bridge.html' && res.ok) {       // 中转页只认工坊域名：把它写进页面
    h.delete('Content-Length'); h.delete('ETag');
    const origin = (env.STUDIO_ORIGIN || DEFAULT_STUDIO).replace(/\/+$/, '');
    return new Response(request.method === 'HEAD' ? null : (await res.text()).replace('__STUDIO_ORIGIN__', origin), { status: res.status, headers: withSecurity(h, file) });
  }
  return new Response(res.body, { status: res.status, headers: withSecurity(h, file) });
}
// 蓝乐园同源的页面加 CSP；中转页要让跨源 opener 不断
function withSecurity(h, file) {
  if (file !== '/index.html') {
    h.set('Content-Security-Policy', CSP);
    h.set('X-Content-Type-Options', 'nosniff');
    h.set('Cross-Origin-Resource-Policy', 'same-origin');
    if (file === '/bridge.html') h.set('Cross-Origin-Opener-Policy', 'unsafe-none');
  }
  return h;
}

async function route(request, env, url, p) {
  const m = request.method;
  if (p === '/api/health') return json({ ok: true });
  if (p === '/api/me') return getMe(request, env);
  if (p === '/api/my') return mySkins(request, env);
  if (p === '/api/skins') {
    if (m === 'GET') return listSkins(env, url);
    if (m === 'POST') return createSkin(request, env);
    throw new HttpError(405, '不支持的请求方法');
  }
  if (p === '/api/assets') {
    if (m === 'POST') return uploadAsset(request, env);
    if (m === 'GET') return myAssets(request, env);
    throw new HttpError(405, '不支持的请求方法');
  }
  if (p.startsWith('/api/assets/a/') && m === 'DELETE') return deleteAsset(request, env, decodeURIComponent(p.slice('/api/assets/'.length)));
  if (p === '/api/admin/skins' && m === 'GET') return adminList(request, env, url);
  let r;
  if ((r = p.match(/^\/api\/admin\/skins\/([a-z2-7]{10})\/status$/)) && m === 'POST') return adminStatus(request, env, r[1]);
  if ((r = p.match(/^\/api\/skins\/([a-z2-7]{10})(?:\/(download|skin\.json|theme\.json|report))?$/))) {
    const id = r[1], sub = r[2];
    if (!sub) {
      if (m === 'GET') return getSkin(request, env, id);
      if (m === 'PUT') return updateSkin(request, env, id);
      if (m === 'DELETE') return deleteSkin(request, env, id);
    } else if (sub === 'report') {
      if (m === 'POST') return reportSkin(request, env, id);
    } else if (m === 'GET') {
      const part = sub === 'download' ? url.searchParams.get('part') || '' : sub === 'theme.json' ? 'theme' : 'skin';
      return downloadSkin(request, env, id, part, sub === 'download' && !url.searchParams.has('again'), sub === 'download');
    }
    throw new HttpError(405, '不支持的请求方法');
  }
  throw new HttpError(404, '接口不存在');
}

/* ---------------- 工具 ---------------- */
const enc = new TextEncoder();
function hex(buf) { return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join(''); }
async function sha256(s) { return hex(await crypto.subtle.digest('SHA-256', enc.encode(s))); }
function b64url(bytes) {
  let s = ''; for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function randId(n) {
  const a = crypto.getRandomValues(new Uint8Array(n));
  return [...a].map((b) => B32[b & 31]).join('');
}
function randHex8() { return hex(crypto.getRandomValues(new Uint8Array(4))); }
const len = (s) => [...s].length;
function clip(s, n) { return [...s].slice(0, n).join(''); }
function str(v) { return typeof v === 'string' ? v : ''; }

async function ipHash(request, env) {
  const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'local';
  return sha256((env.IP_SALT || 'bss-dev-salt') + '|' + ip);
}

// 用户「一键转公链」的图（a/ 开头）：绑了 R2 桶 IMAGES_R2 就存 R2（免费 10 GB），没绑就先存 KV。
// 开通 R2 后：Cloudflare 后台建桶 → wrangler.jsonc 加 "r2_buckets": [{ "binding": "IMAGES_R2", "bucket_name": "<桶名>" }] → 推送。
// 读的时候 R2 没有再回头查 KV，之前存在 KV 的图照样能看。
function imageStore(env) { return env.IMAGES_R2 || store(env); }

async function rateCheck(env, ip, kind, max) {
  const since = Date.now() - DAY;
  await env.DB.prepare('DELETE FROM rate WHERE ts < ?').bind(since).run();
  const row = await env.DB.prepare('SELECT COUNT(*) AS c FROM rate WHERE ip_hash=? AND kind=? AND ts>=?').bind(ip, kind, since).first();
  if ((row && row.c || 0) >= max) throw new HttpError(429, '操作太频繁了，请 24 小时后再试');
}
async function rateAdd(env, ip, kind) {
  await env.DB.prepare('INSERT INTO rate (ip_hash, kind, ts) VALUES (?,?,?)').bind(ip, kind, Date.now()).run();
}

/* ---------------- 蓝乐园身份头 ---------------- */
function b64urlDecode(str) {
  const s = str.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(s + '='.repeat((4 - (s.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
// 定长比较，不因第一个不同字节提前返回
function safeEqual(a, b) {
  const x = enc.encode(a), y = enc.encode(b);
  if (x.length !== y.length) return false;
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}
const userCache = new WeakMap();
// 验证 X-BSS-User / X-BSS-Sig，返回 { id, username, name, avatar, owner } 或 null（伪造、过期、没配 secret 都当未登录）
function currentUser(request, env) {
  if (!userCache.has(request)) userCache.set(request, verifyUser(request, env).catch(() => null));
  return userCache.get(request);
}
async function verifyUser(request, env) {
  const secret = env.BSS_PROXY_SECRET;
  const payload = request.headers.get('X-BSS-User'), sig = request.headers.get('X-BSS-Sig');
  if (!secret || !payload || !sig) return null;
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const expect = b64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(payload))));
  if (!safeEqual(expect, sig)) return null;
  const u = JSON.parse(new TextDecoder().decode(b64urlDecode(payload)));
  if (!u || typeof u !== 'object' || !(Number(u.exp) * 1000 > Date.now())) return null;
  if (typeof u.id !== 'string' || !u.id) return null;
  return {
    id: u.id, username: str(u.username), name: typeof u.name === 'string' && u.name ? u.name : null,
    avatar: typeof u.avatar === 'string' && u.avatar ? u.avatar : null, owner: u.owner === true,
  };
}
function avatarUrl(id, hash) {
  if (hash) return `https://cdn.discordapp.com/avatars/${id}/${hash}.png?size=128`;
  let n = 0;
  try { n = Number((BigInt(id) >> 22n) % 6n); } catch { /* id 不是数字时用 0 */ }
  return `https://cdn.discordapp.com/embed/avatars/${n}.png`;
}
function publicUser(u) {
  return { name: u.name || u.username, username: u.username, avatarUrl: avatarUrl(u.id, u.avatar), owner: u.owner };
}
async function getMe(request, env) {
  const u = await currentUser(request, env);
  return json({ user: u ? publicUser(u) : null });
}
async function requireUser(request, env) {
  const u = await currentUser(request, env);
  if (!u) throw new HttpError(401, '请先登录 Discord 再发表', { login: true });
  return u;
}
async function mySkins(request, env) {
  const u = await requireUser(request, env);
  await ensureExtra(env);
  const { results } = await env.DB.prepare(SKINS + " WHERE owner_id=? AND status!='deleted' ORDER BY created_at DESC, id DESC LIMIT 200").bind(u.id).all();
  return json({ items: results.map((r) => toSkin(r, true)) });
}

function bearer(request) {
  const h = request.headers.get('Authorization') || '';
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : '';
}
async function isAdminToken(request, env) {
  const t = bearer(request);
  if (!t || !env.ADMIN_TOKEN) return false;
  return safeEqual(await sha256(t), await sha256(env.ADMIN_TOKEN));
}
// 站主登录或 ADMIN_TOKEN
async function isAdmin(request, env) {
  const u = await currentUser(request, env);
  if (u && u.owner) return true;
  return isAdminToken(request, env);
}
// 返回 'admin' | 'owner' | null：站主 / ADMIN_TOKEN → admin；登录用户 id == owner_id → owner（owner_id 为空的旧皮肤只有 admin 能管）
async function authOf(request, env, row) {
  if (await isAdmin(request, env)) return 'admin';
  const u = await currentUser(request, env);
  if (u && row && row.owner_id && row.owner_id === u.id) return 'owner';
  return null;
}

/* ---------------- 序列化 ---------------- */
function parseJson(s, d) { try { return JSON.parse(s); } catch { return d; } }
function toSkin(row, card) {
  const imgs = parseJson(row.images, []).map((i) => ({ key: i.key, url: PREFIX + '/f/' + i.key, w: i.w || 0, h: i.h || 0, caption: i.caption || '', part: i.part || '' }));
  const parts = partsOf(row), kind = kindOf(parts);
  // 双配套的卡片两边各露一张
  const other = kind === 'duo' && imgs[0] && imgs.find((i) => i.part && i.part !== (imgs[0].part || 'blueprint'));
  const o = {
    id: row.id, name: row.name, author: row.author, summary: row.summary, intro: row.intro,
    tags: parseJson(row.tags, []),
    kind, parts: Object.keys(parts).map((k) => ({ part: k, name: parts[k].name || '', bytes: parts[k].bytes })),
    cover: imgs[0] ? imgs[0].url : null, coverPart: imgs[0] ? imgs[0].part : '', cover2: other ? other.url : null,
    images: imgs,
    skinUrl: row.skin_key ? PREFIX + '/f/' + row.skin_key : null, themeUrl: parts.theme ? PREFIX + '/f/' + parts.theme.key : null, skinBytes: row.skin_bytes, skinVersion: row.skin_version,
    downloads: row.downloads, status: row.status, createdAt: row.created_at, updatedAt: row.updated_at,
    publisher: row.owner_id ? { name: row.owner_name || row.owner_username || '', avatarUrl: avatarUrl(row.owner_id, row.owner_avatar) } : null,
  };
  if (card) { delete o.intro; delete o.images; o.imageCount = imgs.length; }
  if (row.report_count !== undefined) o.reportCount = row.report_count;
  return o;
}

/* ---------------- 一套里有哪几份：蓝图皮肤、酒馆主题、配套脚本 ---------------- */
// 蓝图皮肤仍在 skins 表的 skin_key；另外两份记在 skin_extra，没有这一行就是老的纯蓝图皮肤。
// 表第一次用到时自己建，不用手动跑迁移。kind 存一份只为了筛选，以 kindOf 算出来的为准。
const SKINS = 'SELECT s.*, x.parts AS extra_parts FROM skins s LEFT JOIN skin_extra x ON x.skin_id = s.id';
let extraTableReady = null;
function ensureExtra(env) {
  if (!extraTableReady) extraTableReady = env.DB.prepare("CREATE TABLE IF NOT EXISTS skin_extra (skin_id TEXT PRIMARY KEY, kind TEXT NOT NULL DEFAULT 'blueprint', parts TEXT NOT NULL DEFAULT '{}')").run()
    .catch((e) => { extraTableReady = null; throw e; });
  return extraTableReady;
}
function saveExtra(env, id, parts) {
  const { skin, ...extra } = parts;
  return env.DB.prepare('INSERT OR REPLACE INTO skin_extra (skin_id, kind, parts) VALUES (?,?,?)').bind(id, kindOf(parts), JSON.stringify(extra));
}
// { skin?, theme?, script? }，每份 { key, bytes, name }
function partsOf(row) {
  return { ...(row.skin_key ? { skin: { key: row.skin_key, bytes: row.skin_bytes, name: row.name } } : {}), ...parseJson(row.extra_parts || '{}', {}) };
}
function kindOf(parts) { return !(parts.theme || parts.script) ? 'blueprint' : parts.skin ? 'duo' : 'tavern'; }

/* ---------------- 图片头解析 ---------------- */
function sniffImage(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const n = u8.length;
  const ascii = (o, l) => String.fromCharCode(...u8.subarray(o, o + l));
  try {
    if (n >= 24 && u8[0] === 0x89 && ascii(1, 3) === 'PNG') {
      return { type: 'image/png', ext: 'png', w: dv.getUint32(16), h: dv.getUint32(20) };
    }
    if (n >= 12 && ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') {
      let w = 0, h = 0;
      const fmt = ascii(12, 4);
      try {
        if (fmt === 'VP8X') {
          w = 1 + (u8[24] | (u8[25] << 8) | (u8[26] << 16));
          h = 1 + (u8[27] | (u8[28] << 8) | (u8[29] << 16));
        } else if (fmt === 'VP8L') {
          const b = dv.getUint32(21, true);
          w = (b & 0x3fff) + 1; h = ((b >> 14) & 0x3fff) + 1;
        } else if (fmt === 'VP8 ') {
          w = dv.getUint16(26, true) & 0x3fff; h = dv.getUint16(28, true) & 0x3fff;
        }
      } catch { w = h = 0; }
      return { type: 'image/webp', ext: 'webp', w, h };
    }
    if (n >= 4 && u8[0] === 0xff && u8[1] === 0xd8 && u8[2] === 0xff) {
      let w = 0, h = 0, o = 2;
      while (o + 9 < n) {
        if (u8[o] !== 0xff) { o++; continue; }
        const mk = u8[o + 1];
        if (mk === 0xd8 || mk === 0x01 || (mk >= 0xd0 && mk <= 0xd7) || mk === 0xff) { o += mk === 0xff ? 1 : 2; continue; }
        const l = dv.getUint16(o + 2);
        if (mk >= 0xc0 && mk <= 0xcf && mk !== 0xc4 && mk !== 0xc8 && mk !== 0xcc) {
          h = dv.getUint16(o + 5); w = dv.getUint16(o + 7); break;
        }
        o += 2 + l;
      }
      return { type: 'image/jpeg', ext: 'jpg', w, h };
    }
  } catch { /* 解析失败 */ }
  return null;
}

/* ---------------- 请求体解析 / 校验 ---------------- */
async function readForm(request) {
  const cl = Number(request.headers.get('Content-Length') || 0);
  if (cl > LIM.bodyMax) throw new HttpError(413, '上传内容太大了（图片合计需 ≤ 20 MB）');
  const ct = request.headers.get('Content-Type') || '';
  if (!/multipart\/form-data/i.test(ct)) throw bad('请求格式不对，需要 multipart/form-data');
  let fd;
  try { fd = await request.formData(); } catch { throw bad('请求体解析失败'); }
  let meta = {};
  const raw = fd.get('meta');
  if (raw != null) {
    try { meta = JSON.parse(typeof raw === 'string' ? raw : await raw.text()); } catch { throw bad('meta 不是合法 JSON'); }
    if (!meta || typeof meta !== 'object' || Array.isArray(meta)) throw bad('meta 格式不对');
  }
  return { fd, meta };
}

async function readSkinPack(fd) {
  const f = fd.get('skin');
  if (f == null) return null;
  let text, bytes;
  if (typeof f === 'string') { text = f; bytes = enc.encode(f).length; } else { bytes = f.size; if (bytes > LIM.skinBytes) throw new HttpError(413, '皮肤包太大了（需 ≤ 256 KB）'); text = await f.text(); }
  if (bytes > LIM.skinBytes) throw new HttpError(413, '皮肤包太大了（需 ≤ 256 KB）');
  let pack;
  try { pack = JSON.parse(text); } catch { throw bad('皮肤包不是合法的 JSON'); }
  if (!pack || typeof pack !== 'object' || pack.kind !== 'blueprint-skin') throw bad('这不是蓝图皮肤包（kind 须为 blueprint-skin）');
  const name = str(pack.name).trim();
  const author = str(pack.author).trim().replace(/^[@＠\s]+/, '').trim();
  if (!name) throw bad('皮肤包里没有名字（name）');
  if (!author) throw bad('皮肤包里没有作者（author）');
  if (len(name) > LIM.nameLen) throw bad('皮肤名太长了（≤ ' + LIM.nameLen + ' 字）');
  if (len(author) > LIM.authorLen) throw bad('作者名太长了（≤ ' + LIM.authorLen + ' 字）');
  return {
    text, bytes, name, author,
    version: clip(str(pack.version == null ? '' : String(pack.version)).trim(), 32),
    description: str(pack.description).trim(),
  };
}

async function readJsonFile(fd, field, max, label) {
  const f = fd.get(field);
  if (f == null) return null;
  if (typeof f === 'string') throw bad(label + '要用文件上传');
  if (f.size > max) throw new HttpError(413, label + '太大了（需 ≤ ' + max / 1048576 + ' MB）');
  const text = (await f.text()).replace(/^\uFEFF/, '');
  let data;
  try { data = JSON.parse(text); } catch { throw bad(label + '不是合法的 JSON'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw bad(label + '格式不对');
  const name = str(data.name).trim();
  if (!name) throw bad(label + '里没有名字（name）');
  if (len(name) > LIM.nameLen) throw bad(label + '的名字太长了（≤ ' + LIM.nameLen + ' 字）');
  return { text, bytes: f.size, name, data };
}
// 酒馆「用户设置 → UI 主题 → 导出」的那种文件
async function readTheme(fd) {
  const f = await readJsonFile(fd, 'theme', LIM.themeBytes, '酒馆主题');
  if (!f) return null;
  const t = f.data;
  if (t.kind || typeof t.custom_css !== 'string' || typeof t.main_text_color !== 'string' || Object.values(t).some((v) => v && typeof v === 'object')) throw bad('这不是酒馆的 UI 主题文件');
  return f;
}
// 酒馆助手的脚本能做任何事，所以只收站主自己放的
async function readScript(fd, request, env) {
  if (fd.get('script') == null) return null;
  if (!(await isAdmin(request, env))) throw new HttpError(403, '配套脚本只有站主能放，皮肤请用主题文件发表');
  const f = await readJsonFile(fd, 'script', LIM.scriptBytes, '配套脚本');
  if (f.data.type !== 'script' || typeof f.data.content !== 'string') throw bad('这不是酒馆助手导出的脚本文件');
  return f;
}
function checkAuthor(meta) {
  const a = str(meta.author).trim().replace(/^[@＠\s]+/, '').trim();
  if (len(a) > LIM.authorLen) throw bad('作者名太长了（≤ ' + LIM.authorLen + ' 字）');
  return a;
}
function checkPart(p) { return p === 'blueprint' || p === 'tavern' ? p : undefined; }
// 图注明是哪一部分的；只有一部分的皮肤不用标
function imageRow(key, im, caption, part) { return { key, w: im.w || 0, h: im.h || 0, caption, ...(part ? { part } : {}) }; }

function checkText(meta, key, max, label) {
  if (meta[key] === undefined) return undefined;
  if (typeof meta[key] !== 'string') throw bad(label + '格式不对');
  const v = meta[key].replace(/\r\n?/g, '\n').trim();
  if (len(v) > max) throw bad(label + '太长了（≤ ' + max + ' 字）');
  return v;
}
function checkTags(meta) {
  if (meta.tags === undefined) return undefined;
  if (!Array.isArray(meta.tags)) throw bad('标签格式不对');
  const out = [];
  for (const t of meta.tags) {
    const s = str(t).trim().replace(/^#/, '').trim();
    if (!s) continue;
    if (len(s) > LIM.tagLen) throw bad('标签「' + clip(s, 6) + '…」太长了（每个 ≤ ' + LIM.tagLen + ' 字）');
    if (!out.includes(s)) out.push(s);
  }
  if (out.length > LIM.tags) throw bad('标签最多 ' + LIM.tags + ' 个');
  return out;
}
function checkCaption(c) {
  const s = str(c).trim();
  if (len(s) > LIM.caption) throw bad('图片说明太长了（≤ ' + LIM.caption + ' 字）');
  return s;
}

async function readImageFile(fd, field, idx) {
  const f = fd.get(field);
  if (!f || typeof f === 'string') throw bad('找不到图片 ' + field);
  if (f.size > LIM.imgBytes) throw new HttpError(413, '第 ' + (idx + 1) + ' 张图片太大了（单张 ≤ 5 MB）');
  const buf = new Uint8Array(await f.arrayBuffer());
  const info = sniffImage(buf);
  if (!info) throw bad('第 ' + (idx + 1) + ' 张图片格式不支持（只收 png / webp / jpeg）');
  return { buf, ...info };
}

/* ---------------- 列表 / 详情 ---------------- */
function escLike(s) { return s.replace(/[\\%_]/g, (c) => '\\' + c); }

async function listSkins(env, url) {
  const sort = url.searchParams.get('sort') === 'hot' ? 'hot' : 'new';
  const q = (url.searchParams.get('q') || '').trim().slice(0, 50);
  const tag = (url.searchParams.get('tag') || '').trim().slice(0, 24);
  let limit = parseInt(url.searchParams.get('limit') || '24', 10);
  if (!(limit > 0)) limit = 24;
  limit = Math.min(limit, 50);
  const cursor = url.searchParams.get('cursor') || '';
  const kind = url.searchParams.get('kind') || '';

  const where = ["status='public'"]; const args = [];
  if (q) {
    const l = '%' + escLike(q) + '%';
    where.push("(name LIKE ? ESCAPE '\\' OR author LIKE ? ESCAPE '\\' OR summary LIKE ? ESCAPE '\\' OR tags LIKE ? ESCAPE '\\')");
    args.push(l, l, l, l);
  }
  // 找蓝图或酒馆皮肤时，双配套也算
  if (kind === 'duo') where.push("x.kind='duo'");
  else if (kind === 'tavern') where.push("x.kind IN ('tavern','duo')");
  else if (kind === 'blueprint') where.push("(x.kind IS NULL OR x.kind!='tavern')");
  if (tag) { where.push("tags LIKE ? ESCAPE '\\'"); args.push('%' + escLike(JSON.stringify(tag)) + '%'); }
  if (cursor) {
    let c;
    try { c = JSON.parse(atob(cursor.replace(/-/g, '+').replace(/_/g, '/'))); } catch { throw bad('cursor 无效'); }
    if (sort === 'hot') {
      if (!Array.isArray(c) || c.length !== 3) throw bad('cursor 无效');
      where.push('(downloads, created_at, id) < (?,?,?)'); args.push(Number(c[0]), Number(c[1]), String(c[2]));
    } else {
      if (!Array.isArray(c) || c.length !== 2) throw bad('cursor 无效');
      where.push('(created_at, id) < (?,?)'); args.push(Number(c[0]), String(c[1]));
    }
  }
  const order = sort === 'hot' ? 'downloads DESC, created_at DESC, id DESC' : 'created_at DESC, id DESC';
  await ensureExtra(env);
  const { results } = await env.DB.prepare(`${SKINS} WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ?`).bind(...args, limit + 1).all();
  let next = null;
  const rows = results.slice(0, limit);
  if (results.length > limit) {
    const last = rows[rows.length - 1];
    const c = sort === 'hot' ? [last.downloads, last.created_at, last.id] : [last.created_at, last.id];
    next = btoa(JSON.stringify(c)).replace(/\+/g, '-').replace(/\//g, '_');
  }
  return json({ items: rows.map((r) => toSkin(r, true)), next });
}

async function loadRow(env, id) {
  await ensureExtra(env);
  return env.DB.prepare(SKINS + ' WHERE id=?').bind(id).first();
}

async function getSkin(request, env, id) {
  const row = await loadRow(env, id);
  if (!row || row.status === 'deleted') throw new HttpError(404, '没有找到这个皮肤');
  if (row.status !== 'public' && !(await authOf(request, env, row))) throw new HttpError(404, '没有找到这个皮肤');
  return json(toSkin(row, false));
}

const PART_FILE = {
  skin: (n, a) => `蓝图皮肤-${n} @${a}.bpskin.json`,
  theme: (n, a) => `酒馆主题-${n} @${a}.json`,
  script: (n, a) => `酒馆助手脚本-${n} @${a}.json`,
};
// part 不写就给最主要的一份；count 时下载数 +1，attach 时按文件名下载
async function downloadSkin(request, env, id, part, count, attach) {
  const row = await loadRow(env, id);
  if (!row || row.status === 'deleted') throw new HttpError(404, '没有找到这个皮肤');
  if (row.status !== 'public' && !(await authOf(request, env, row))) throw new HttpError(404, '没有找到这个皮肤');
  const parts = partsOf(row);
  if (!part) part = ['skin', 'script', 'theme'].find((k) => parts[k]);
  if (!Object.prototype.hasOwnProperty.call(parts, part)) throw new HttpError(404, '这套皮肤里没有这一份');
  const obj = await store(env).get(parts[part].key);
  if (!obj) throw new HttpError(404, '皮肤文件丢失了');
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS };
  if (attach) {
    const clean = (s) => s.replace(/[\\/:*?"<>|\r\n\t]+/g, ' ').trim();
    const fname = PART_FILE[part](clean(row.name), clean(row.author));
    headers['Content-Disposition'] = `attachment; filename="${part === 'skin' ? 'skin.bpskin' : part}.json"; filename*=UTF-8''${encodeURIComponent(fname).replace(/['()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())}`;
  }
  if (count) await env.DB.prepare('UPDATE skins SET downloads = downloads + 1 WHERE id=?').bind(id).run();
  return new Response(obj.body, { headers });
}

/* ---------------- 发表 ---------------- */
async function createSkin(request, env) {
  const user = await requireUser(request, env);
  const ip = await ipHash(request, env);
  await rateCheck(env, ip, 'post', LIM.postPerDay);
  const { fd, meta } = await readForm(request);
  const pack = await readSkinPack(fd);
  const theme = await readTheme(fd), script = await readScript(fd, request, env);
  if (!pack && !theme && !script) throw bad('缺少皮肤文件');
  const name = pack ? pack.name : (theme || script).name, author = pack ? pack.author : checkAuthor(meta);
  if (!author) throw bad('请写上皮肤的署名');

  const summary = checkText(meta, 'summary', LIM.summary, '简介') ?? clip(pack ? pack.description : '', LIM.summary);
  const intro = checkText(meta, 'intro', LIM.intro, '详细介绍') ?? '';
  const tags = checkTags(meta) ?? [];
  const captions = Array.isArray(meta.captions) ? meta.captions : [];
  const imageParts = Array.isArray(meta.imageParts) ? meta.imageParts : [];

  const files = [];
  let total = 0;
  for (let i = 0; i < LIM.maxImgs; i++) {
    if (!fd.get('image' + i)) { if (fd.get('image' + (i + 1))) throw bad('图片编号不连续'); break; }
    const im = await readImageFile(fd, 'image' + i, i);
    total += im.buf.length;
    im.caption = checkCaption(captions[i]);
    im.part = checkPart(imageParts[i]);
    files.push(im);
  }
  if (fd.get('image' + LIM.maxImgs)) throw bad('图片最多 ' + LIM.maxImgs + ' 张');
  if (!files.length) throw bad('至少要上传 1 张展示图');
  if (total > LIM.imgTotal) throw new HttpError(413, '图片合计太大了（≤ 20 MB）');

  const id = randId(10);
  const images = files.map((f) => imageRow(`img/${id}/${randHex8()}.${f.ext}`, f, f.caption, f.part));
  const written = [];
  try {
    const parts = await putParts(env, id, { skin: pack, theme, script }, written);
    for (let i = 0; i < files.length; i++) {
      await store(env).put(images[i].key, files[i].buf, { httpMetadata: { contentType: files[i].type } });
      written.push(images[i].key);
    }
    const now = Date.now();
    const row = env.DB.prepare(
      `INSERT INTO skins (id,name,author,summary,intro,tags,images,skin_key,skin_bytes,skin_version,edit_hash,downloads,status,ip_hash,created_at,updated_at,owner_id,owner_name,owner_username,owner_avatar)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,0,'public',?,?,?,?,?,?,?)`
    ).bind(id, name, author, summary, intro, JSON.stringify(tags), JSON.stringify(images), pack ? parts.skin.key : '', pack ? pack.bytes : 0, pack ? pack.version : '', '', ip, now, now, user.id, user.name, user.username, user.avatar);
    await ensureExtra(env);
    await env.DB.batch([row, saveExtra(env, id, parts)]);
  } catch (e) {
    await Promise.allSettled(written.map((k) => store(env).delete(k)));
    throw e;
  }
  await rateAdd(env, ip, 'post');
  return json({ id, url: PREFIX + '?id=' + id }, 201);
}

// 把这次上传的几份存起来，返回 { 部分: { key, bytes, name } }
async function putParts(env, id, files, written) {
  const parts = {};
  for (const k of ['skin', 'theme', 'script']) {
    if (!files[k]) continue;
    const key = `skins/${id}/${randHex8()}.json`;
    await store(env).put(key, files[k].text, { httpMetadata: { contentType: 'application/json; charset=utf-8' } });
    written.push(key);
    parts[k] = { key, bytes: files[k].bytes, name: files[k].name };
  }
  return parts;
}

/* ---------------- 更新 / 删除 ---------------- */
async function updateSkin(request, env, id) {
  const row = await loadRow(env, id);
  if (!row || row.status === 'deleted') throw new HttpError(404, '没有找到这个皮肤');
  const who = await authOf(request, env, row);
  if (!who) throw new HttpError(403, '只能修改自己发表的皮肤（请登录发表时用的 Discord 账号）');
  const ip = await ipHash(request, env);
  if (who !== 'admin') await rateCheck(env, ip, 'put', LIM.putPerDay);

  const { fd, meta } = await readForm(request);
  const pack = await readSkinPack(fd), theme = await readTheme(fd), script = await readScript(fd, request, env);
  // meta.parts 是改完之后要有哪几份；不写就只替换传上来的，别的不动
  const oldParts = partsOf(row), sent = { skin: pack, theme, script };
  const want = Array.isArray(meta.parts) ? ['skin', 'theme', 'script'].filter((k) => meta.parts.includes(k)) : ['skin', 'theme', 'script'].filter((k) => sent[k] || oldParts[k]);
  if (!want.length) throw bad('至少要留一份皮肤文件');
  const missing = want.find((k) => !sent[k] && !oldParts[k]);
  if (missing) throw bad('缺少' + { skin: '蓝图皮肤', theme: '酒馆主题', script: '配套脚本' }[missing] + '文件');
  const metaAuthor = checkAuthor(meta);
  const old = parseJson(row.images, []);
  const oldByKey = new Map(old.map((i) => [i.key, i]));

  const summary = checkText(meta, 'summary', LIM.summary, '简介');
  const intro = checkText(meta, 'intro', LIM.intro, '详细介绍');
  const tags = checkTags(meta);

  // 最终图片顺序
  let plan; // [{keep:oldImg, caption} | {file:im, caption}]
  if (meta.images === undefined) {
    plan = old.map((i) => ({ keep: i, caption: i.caption || '', part: i.part }));
  } else {
    if (!Array.isArray(meta.images)) throw bad('images 格式不对');
    plan = [];
    const usedKeep = new Set(), usedFile = new Set();
    for (let i = 0; i < meta.images.length; i++) {
      const it = meta.images[i];
      if (!it || typeof it !== 'object') throw bad('images 格式不对');
      const cap = it.caption === undefined ? undefined : checkCaption(it.caption), part = checkPart(it.part);
      if (typeof it.keep === 'string') {
        const o = oldByKey.get(it.keep);
        if (!o) throw bad('要保留的图片不属于这个皮肤');
        if (usedKeep.has(it.keep)) throw bad('同一张图片重复了');
        usedKeep.add(it.keep);
        plan.push({ keep: o, caption: cap === undefined ? (o.caption || '') : cap, part: it.part === undefined ? o.part : part });
      } else if (typeof it.file === 'string' && /^image[0-7]$/.test(it.file)) {
        if (usedFile.has(it.file)) throw bad('同一张图片重复了');
        usedFile.add(it.file);
        plan.push({ file: it.file, caption: cap || '', part });
      } else throw bad('images 里每项需要 keep 或 file');
    }
  }
  if (plan.length < 1) throw bad('至少要保留 1 张展示图');
  if (plan.length > LIM.maxImgs) throw bad('图片最多 ' + LIM.maxImgs + ' 张');
  let total = 0;
  const written = [];
  const finalImgs = [];
  let parts;
  try {
    for (let i = 0; i < plan.length; i++) {
      const it = plan[i];
      if (it.keep) { finalImgs.push(imageRow(it.keep.key, it.keep, it.caption, it.part)); continue; }
      const im = await readImageFile(fd, it.file, i);
      total += im.buf.length;
      if (total > LIM.imgTotal) throw new HttpError(413, '图片合计太大了（≤ 20 MB）');
      const key = `img/${id}/${randHex8()}.${im.ext}`;
      await store(env).put(key, im.buf, { httpMetadata: { contentType: im.type } });
      written.push(key);
      finalImgs.push(imageRow(key, im, it.caption, it.part));
    }
    const put = await putParts(env, id, Object.fromEntries(want.map((k) => [k, sent[k]])), written);
    parts = Object.fromEntries(want.map((k) => [k, put[k] || oldParts[k]]));
    // 有蓝图皮肤就跟它叫；只有酒馆的，名字取自主题文件，署名另填
    let skinVersion = row.skin_version, name = row.name, author = row.author;
    if (!parts.skin) { skinVersion = ''; name = (theme || script || parts.theme || parts.script).name; author = metaAuthor || author; }
    else if (pack) { skinVersion = pack.version; name = pack.name; author = pack.author; }
    const me = await currentUser(request, env);
    const isOwnerUser = !!(me && row.owner_id && me.id === row.owner_id);
    const save = env.DB.prepare(
      `UPDATE skins SET name=?,author=?,summary=?,intro=?,tags=?,images=?,skin_key=?,skin_bytes=?,skin_version=?,updated_at=?,owner_name=?,owner_username=?,owner_avatar=? WHERE id=?`
    ).bind(
      name, author,
      summary !== undefined ? summary : row.summary,
      intro !== undefined ? intro : row.intro,
      tags !== undefined ? JSON.stringify(tags) : row.tags,
      JSON.stringify(finalImgs), parts.skin ? parts.skin.key : '', parts.skin ? parts.skin.bytes : 0, skinVersion, Date.now(),
      isOwnerUser ? me.name : row.owner_name, isOwnerUser ? me.username : row.owner_username, isOwnerUser ? me.avatar : row.owner_avatar, id
    );
    await env.DB.batch([save, saveExtra(env, id, parts)]);
  } catch (e) {
    await Promise.allSettled(written.map((k) => store(env).delete(k)));
    throw e;
  }
  // 清理不再使用的旧对象
  const keepKeys = new Set(finalImgs.map((i) => i.key));
  const trash = old.map((i) => i.key).filter((k) => !keepKeys.has(k));
  for (const k in oldParts) if (!parts[k] || parts[k].key !== oldParts[k].key) trash.push(oldParts[k].key);
  await Promise.allSettled(trash.map((k) => store(env).delete(k)));
  if (who !== 'admin') await rateAdd(env, ip, 'put');
  return json(toSkin(await loadRow(env, id), false));
}

async function deleteSkin(request, env, id) {
  const row = await loadRow(env, id);
  if (!row || row.status === 'deleted') throw new HttpError(404, '没有找到这个皮肤');
  if (!(await authOf(request, env, row))) throw new HttpError(403, '只能删除自己发表的皮肤（请登录发表时用的 Discord 账号）');
  await env.DB.prepare("UPDATE skins SET status='deleted', updated_at=?, owner_name=NULL, owner_username=NULL, owner_avatar=NULL WHERE id=?").bind(Date.now(), id).run();
  const keys = [...Object.values(partsOf(row)).map((p) => p.key), ...parseJson(row.images, []).map((i) => i.key)];
  await Promise.allSettled(keys.map((k) => store(env).delete(k)));
  return json({ ok: true });
}

/* ---------------- 举报 / 管理 ---------------- */
async function reportSkin(request, env, id) {
  const row = await loadRow(env, id);
  if (!row || row.status === 'deleted') throw new HttpError(404, '没有找到这个皮肤');
  let body;
  try { body = await request.json(); } catch { throw bad('请求体需要是 JSON'); }
  const reason = str(body && body.reason).trim();
  if (!reason) throw bad('请填写举报理由');
  if (len(reason) > LIM.reason) throw bad('理由太长了（≤ ' + LIM.reason + ' 字）');
  const ip = await ipHash(request, env);
  await rateCheck(env, ip, 'report', LIM.reportPerDay);
  await env.DB.prepare('INSERT INTO reports (skin_id, reason, ip_hash, created_at) VALUES (?,?,?,?)').bind(id, reason, ip, Date.now()).run();
  await rateAdd(env, ip, 'report');
  return json({ ok: true });
}

async function requireAdmin(request, env) {
  if (!(await isAdmin(request, env))) throw new HttpError(403, '需要站主登录或管理员令牌');
}

async function adminList(request, env, url) {
  await requireAdmin(request, env);
  const st = url.searchParams.get('status') || '';
  const where = ['1=1']; const args = [];
  if (['public', 'hidden', 'deleted'].includes(st)) { where.push('status=?'); args.push(st); }
  await ensureExtra(env);
  const { results } = await env.DB.prepare(
    `SELECT s.*, x.parts AS extra_parts, (SELECT COUNT(*) FROM reports r WHERE r.skin_id = s.id) AS report_count
     FROM skins s LEFT JOIN skin_extra x ON x.skin_id = s.id WHERE ${where.join(' AND ')} ORDER BY created_at DESC LIMIT 200`
  ).bind(...args).all();
  const { results: reps } = await env.DB.prepare(
    'SELECT skin_id, reason, created_at FROM reports ORDER BY created_at DESC LIMIT 300'
  ).all();
  const by = {};
  for (const r of reps) (by[r.skin_id] ||= []).push({ reason: r.reason, createdAt: r.created_at });
  return json({ items: results.map((r) => ({ ...toSkin(r, true), reports: by[r.id] || [] })) });
}

async function adminStatus(request, env, id) {
  await requireAdmin(request, env);
  let body;
  try { body = await request.json(); } catch { throw bad('请求体需要是 JSON'); }
  if (!body || !['public', 'hidden'].includes(body.status)) throw bad("status 只能是 'public' 或 'hidden'");
  const row = await loadRow(env, id);
  if (!row || row.status === 'deleted') throw new HttpError(404, '没有找到这个皮肤');
  await env.DB.prepare('UPDATE skins SET status=?, updated_at=? WHERE id=?').bind(body.status, Date.now(), id).run();
  return json(toSkin(await loadRow(env, id), true));
}

/* ---------------- 工坊素材：一键转公链 ---------------- */
// 登录的 Discord 用户把工坊里的本地图（素材槽 / 贴纸）传上来，换一个公开网址。
// 存在同一个 KV；路径 a/<账号指纹 8 位>/<随机 16 位>.<ext>，站主能按账号找到、删掉。
// 限流按账号记（rate 表 ip_hash 列放「u:账号指纹」），不用新表。
// 「我传过的图」：D1 里记一张小表（第一次用到时自己建，不用手动跑迁移）。KV 里的图本身不动。
let assetsTableReady = null;
function ensureAssetsTable(env) {
  if (!assetsTableReady) assetsTableReady = env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS assets (key TEXT PRIMARY KEY, owner_id TEXT NOT NULL, bytes INTEGER NOT NULL DEFAULT 0, w INTEGER NOT NULL DEFAULT 0, h INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_assets_owner ON assets(owner_id, created_at DESC)'),
  ]).catch((e) => { assetsTableReady = null; throw e; });
  return assetsTableReady;
}
async function assetWho(env, user) { return 'u:' + (await sha256((env.IP_SALT || 'bss-dev-salt') + '|' + user.id)); }
function assetUrl(env, key) { return (env.HOME_ORIGIN || DEFAULT_HOME).replace(/\/+$/, '') + PREFIX + '/f/' + key; }
async function myAssets(request, env) {
  const user = await requireUser(request, env);
  await ensureAssetsTable(env);
  const who = await assetWho(env, user);
  let { results } = await env.DB.prepare('SELECT key, bytes, w, h, created_at FROM assets WHERE owner_id=? ORDER BY created_at DESC LIMIT 300').bind(user.id).all();
  // 这个窗口上线前传的图没进表：一天最多补一次，从 KV 按前缀找回来
  if (!results.length) {
    const since = Date.now() - DAY;
    const done = await env.DB.prepare("SELECT COUNT(*) AS c FROM rate WHERE ip_hash=? AND kind='assetscan' AND ts>=?").bind(who, since).first();
    if (!(done && done.c)) {
      await rateAdd(env, who, 'assetscan');
      const ls = await env.FILES.list({ prefix: `a/${who.slice(2, 10)}/`, limit: 300 });
      const now = Date.now();
      for (const k of ls.keys || []) await env.DB.prepare('INSERT OR IGNORE INTO assets (key, owner_id, bytes, w, h, created_at) VALUES (?,?,0,0,0,?)').bind(k.name, user.id, now).run();
      if ((ls.keys || []).length) ({ results } = await env.DB.prepare('SELECT key, bytes, w, h, created_at FROM assets WHERE owner_id=? ORDER BY created_at DESC LIMIT 300').bind(user.id).all());
    }
  }
  const used = await env.DB.prepare("SELECT COUNT(*) AS c FROM rate WHERE ip_hash=? AND kind='asset' AND ts>=?").bind(who, Date.now() - DAY).first();
  return json({ items: results.map((r) => ({ key: r.key, url: assetUrl(env, r.key), bytes: r.bytes, w: r.w, h: r.h, createdAt: r.created_at })), today: used && used.c || 0, perDay: LIM.assetPerDay, maxBytes: LIM.assetBytes });
}
async function deleteAsset(request, env, key) {
  const user = await requireUser(request, env);
  if (!/^a\/[0-9a-f]{8}\/[0-9a-f]{16}\.(png|webp|jpg)$/.test(key)) throw new HttpError(404, '没有这张图');
  await ensureAssetsTable(env);
  const who = await assetWho(env, user);
  const row = await env.DB.prepare('SELECT owner_id FROM assets WHERE key=?').bind(key).first();
  const mine = (row && row.owner_id === user.id) || key.startsWith(`a/${who.slice(2, 10)}/`);
  if (!mine && !user.owner) throw new HttpError(403, '只能删自己传的图');
  await imageStore(env).delete(key);
  if (env.IMAGES_R2) await store(env).delete(key).catch(() => {});
  await env.DB.prepare('DELETE FROM assets WHERE key=?').bind(key).run();
  return json({ ok: true, key });
}

async function uploadAsset(request, env) {
  const user = await requireUser(request, env);
  const who = 'u:' + (await sha256((env.IP_SALT || 'bss-dev-salt') + '|' + user.id));
  await rateCheck(env, who, 'asset', LIM.assetPerDay);
  const cl = Number(request.headers.get('Content-Length') || 0);
  if (cl > LIM.assetBytes + 64 * 1024) throw new HttpError(413, '图片太大了（单张 ≤ 600 KB，工坊会先帮你压）');
  const { fd } = await readForm(request);
  const f = fd.get('file');
  if (!f || typeof f === 'string') throw bad('没收到图片');
  if (f.size > LIM.assetBytes) throw new HttpError(413, '图片太大了（单张 ≤ 600 KB，工坊会先帮你压）');
  const buf = new Uint8Array(await f.arrayBuffer());
  const info = sniffImage(buf);
  if (!info) throw bad('只收 png / webp / jpeg；动图和 SVG 请用你自己的图床');
  const key = `a/${who.slice(2, 10)}/${randHex8()}${randHex8()}.${info.ext}`;
  await imageStore(env).put(key, buf, { httpMetadata: { contentType: info.type } });
  await rateAdd(env, who, 'asset');
  try { await ensureAssetsTable(env); await env.DB.prepare('INSERT OR IGNORE INTO assets (key, owner_id, bytes, w, h, created_at) VALUES (?,?,?,?,?,?)').bind(key, user.id, buf.length, info.w || 0, info.h || 0, Date.now()).run(); } catch (e) { console.warn('assets 表写失败', e); }
  return json({ url: assetUrl(env, key), key, bytes: buf.length, w: info.w, h: info.h }, 201);
}

/* ---------------- 文件 ---------------- */
async function serveFile(request, env, key) {
  if (!/^(?:(skins|img)\/[a-z2-7]{10}\/[0-9a-f]{8}\.(json|png|webp|jpg)|a\/[0-9a-f]{8}\/[0-9a-f]{16}\.(png|webp|jpg))$/.test(key)) throw new HttpError(404, '文件不存在');
  if (request.method !== 'GET' && request.method !== 'HEAD') throw new HttpError(405, '不支持的请求方法');
  let obj = key.startsWith('a/') ? await imageStore(env).get(key) : null;
  if (!obj) obj = await store(env).get(key);
  if (!obj) throw new HttpError(404, '文件不存在');
  const h = new Headers(CORS);
  h.set('Content-Type', (obj.httpMetadata && obj.httpMetadata.contentType) || 'application/octet-stream');
  h.set('Cache-Control', 'public, max-age=31536000, immutable');
  h.set('X-Content-Type-Options', 'nosniff');
  if (obj.etag) h.set('ETag', obj.httpEtag || '"' + obj.etag + '"');
  return new Response(request.method === 'HEAD' ? null : obj.body, { headers: h });
}
