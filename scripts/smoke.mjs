// 冒烟测试：先 `npx wrangler d1 migrations apply bss-db --local`，再
// `npx wrangler dev --local --var BSS_PROXY_SECRET:test-proxy --var ADMIN_TOKEN:test-admin --var STUDIO_ORIGIN:http://127.0.0.1:8787 --var HOME_ORIGIN:http://localhost:8787`，
// 然后 `node scripts/smoke.mjs [蓝乐园源] [admin令牌] [代理 secret] [工坊源]`
// 蓝乐园代理不在本地，脚本自己用 secret 签 X-BSS-User / X-BSS-Sig；所有路径带 /skins 前缀。
// 限流超了：npx wrangler d1 execute bss-db --local --command "DELETE FROM rate"
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import worker from '../src/worker.js';
const HOST = process.argv[2] || 'http://localhost:8787';        // 蓝乐园源（/skins/...）
const STUDIO = process.argv[5] || 'http://127.0.0.1:8787';       // 工坊源
const ADMIN = process.argv[3] || 'test-admin';
const SECRET = process.argv[4] || 'test-proxy';
const BASE = HOST + '/skins';
const RUN = crypto.randomBytes(4).toString('hex');          // 每次跑用不同的 Discord id，避免和上次的数据混
const b64u = (buf) => Buffer.from(buf).toString('base64url');
function sign(u, secret = SECRET) {
  const payload = b64u(JSON.stringify(u));
  return { 'X-BSS-User': payload, 'X-BSS-Sig': b64u(crypto.createHmac('sha256', secret).update(payload).digest()) };
}
const exp = (sec = 120) => Math.floor(Date.now() / 1000) + sec;
const mkUser = (n, extra = {}) => ({ id: '1' + RUN.replace(/[a-f]/g, (c) => c.charCodeAt(0) % 10) + n, username: 'user_' + n, name: '用户' + n, avatar: null, owner: false, exp: exp(), ...extra });
const A = mkUser(1, { avatar: 'abc123' }), B = mkUser(2), SITE = mkUser(3, { owner: true });
let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) { pass++; console.log('  ok  ' + msg); } else { fail++; console.log('FAIL  ' + msg); } }

function crc32(buf) { let c, crc = -1; for (let i = 0; i < buf.length; i++) { c = (crc ^ buf[i]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; crc = (crc >>> 8) ^ c; } return (crc ^ -1) >>> 0; }
function chunk(type, data) { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4); data.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length); return b; }
function png(w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = rgb[0]; raw[o + 1] = rgb[1]; raw[o + 2] = rgb[2]; }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const blob = (buf, type = 'image/png') => new Blob([buf], { type });
const PACK = { kind: 'blueprint-skin', schemaVersion: 1, id: 't', name: '测试', author: '@某人', version: '1.0.0', description: 'd' };
const packBlob = (o = PACK) => new Blob([JSON.stringify(o)], { type: 'application/json' });

async function call(method, path, { body, token, json, user = A, headers: extraH } = {}) {
  const headers = { ...(user ? sign(user) : {}), ...(extraH || {}) };
  if (token) headers.Authorization = 'Bearer ' + token;
  if (json) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(json); }
  const r = await fetch(path.startsWith('http') ? path : BASE + path, { method, headers, body, redirect: 'manual' });
  const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch {}
  return { status: r.status, j, txt, headers: r.headers };
}

const form = (meta, files = {}) => { const f = new FormData(); f.set('meta', JSON.stringify(meta)); for (const [k, v] of Object.entries(files)) f.set(k, v, k + (v.type === 'application/json' ? '.json' : '.png')); return f; };

console.log('健康检查');
ok((await call('GET', '/api/health')).j?.ok === true, '/api/health');

console.log('发表');
let r = await call('POST', '/api/skins', { body: form({ summary: '一句话', intro: '第一行\n第二行', tags: ['极简', '日间'], captions: ['封面', '细节'] }, { skin: packBlob(), image0: blob(png(4, 6, [200, 30, 30])), image1: blob(png(8, 8, [30, 30, 200])) }) });
ok(r.status === 201 && r.j.id?.length === 10 && !('editToken' in r.j) && r.j.url === '/skins?id=' + r.j.id, '发表返回 id/url（无 editToken，url 带 /skins 前缀） ' + JSON.stringify(r.j).slice(0, 80));
const id = r.j.id;
{
  const dd = (await call('GET', '/api/skins/' + id, { user: null })).j;
  ok(dd.publisher && dd.publisher.name === A.name && dd.publisher.avatarUrl === `https://cdn.discordapp.com/avatars/${A.id}/abc123.png?size=128`, 'publisher = 发布者 Discord 显示名 + 头像');
}

console.log('列表 / 详情');
r = await call('GET', '/api/skins?sort=new');
ok(r.j.items.some((s) => s.id === id) && r.j.items[0].imageCount === 2 && !('intro' in r.j.items[0]) && r.j.items[0].cover, '最新列表含该皮肤，卡片无 intro/images');
r = await call('GET', '/api/skins?sort=hot&q=某人&tag=极简');
ok(r.j.items.some((s) => s.id === id), '搜索 + 标签筛选命中');
r = await call('GET', '/api/skins?tag=极');
ok(!r.j.items.some((s) => s.id === id), '标签需整词匹配');
r = await call('GET', '/api/skins/' + id);
const d = r.j;
ok(d.name === '测试' && d.author === '某人' && d.skinVersion === '1.0.0' && d.intro === '第一行\n第二行' && d.images.length === 2, '详情字段（作者已去 @）');
ok(d.images[0].w === 4 && d.images[0].h === 6 && d.images[1].w === 8 && d.images[1].caption === '细节', 'Worker 解析出图片宽高 ' + d.images.map((i) => i.w + 'x' + i.h));
const img = await fetch(HOST + d.images[0].url);
ok(d.images[0].url.startsWith('/skins/f/') && d.skinUrl.startsWith('/skins/f/') && d.cover === d.images[0].url, '返回的 url / cover / skinUrl 带 /skins 前缀');
ok(img.headers.get('cross-origin-resource-policy') === 'cross-origin' && r.headers.get('cross-origin-resource-policy') === 'cross-origin', '/skins/f/ 与 /skins/api/ 带 CORP: cross-origin');
ok(img.status === 200 && img.headers.get('content-type') === 'image/png' && /immutable/.test(img.headers.get('cache-control')), '/skins/f/ 图片可取且 immutable');
ok((await call('GET', '/api/skins/zzzzzzzzzz')).status === 404, '不存在的 id 404');

console.log('下载与计数');
r = await call('GET', '/api/skins/' + id + '/skin.json');
ok(r.j?.kind === 'blueprint-skin' && !r.headers.get('content-disposition'), 'skin.json 不带 attachment');
ok((await call('GET', '/api/skins/' + id)).j.downloads === 0, 'skin.json 不计数');
r = await call('GET', '/api/skins/' + id + '/download');
const cd = decodeURIComponent(r.headers.get('content-disposition') || '');
ok(r.j?.name === '测试' && cd.includes("filename*=UTF-8''蓝图皮肤-测试 @某人.bpskin.json"), 'download 文件名 ' + cd);
ok((await call('GET', '/api/skins/' + id)).j.downloads === 1, '下载后 downloads=1');

console.log('更新');
const k0 = d.images[0].key, k1 = d.images[1].key;
r = await call('PUT', '/api/skins/' + id, { body: form({ summary: '改过', images: [{ file: 'image0', caption: '新图' }, { keep: k1, caption: '改说明' }] }, { image0: blob(png(5, 5, [10, 200, 10])) }) });
ok(r.status === 200 && r.j.images.length === 2 && r.j.images[1].key === k1 && r.j.images[0].w === 5 && r.j.images[0].caption === '新图' && r.j.summary === '改过', '换顺序 + 加一张 + 改说明');
ok((await fetch(BASE + '/f/' + k0)).status === 404, '被替换掉的旧图已从 存储移除');
const newKey = r.j.images[0].key;
r = await call('PUT', '/api/skins/' + id, { body: form({ images: [{ keep: k1 }] }) });
ok(r.status === 200 && r.j.images.length === 1 && r.j.images[0].key === k1, '删掉一张');
ok((await fetch(BASE + '/f/' + newKey)).status === 404, '被删图片已从 存储移除');
r = await call('PUT', '/api/skins/' + id, { body: form({ images: [{ keep: k1 }] }, { skin: packBlob({ ...PACK, name: '测试二', version: '1.1.0' }) }) });
ok(r.j.name === '测试二' && r.j.skinVersion === '1.1.0', '换皮肤包后名字/版本跟着变');
r = await call('PUT', '/api/skins/' + id, { body: form({ images: [{ keep: 'img/xxxxxxxxxx/00000000.png' }] }) });
ok(r.status === 400, '保留不属于本皮肤的图 400：' + r.j?.error);
r = await call('PUT', '/api/skins/' + id, { user: null, token: 'random-junk', body: form({}) });
ok(r.status === 403, '无登录 + 只有 Bearer 随便一串 → 403');
r = await call('PUT', '/api/skins/' + id, { user: B, token: 'bad-token', body: form({}) });
ok(r.status === 403, '错误令牌 403：' + r.j?.error);
r = await call('PUT', '/api/skins/' + id, { user: B, body: form({}) });
ok(r.status === 403, '无令牌（登录了但不是发表者）403');
r = await call('PUT', '/api/skins/' + id, { user: null, body: form({}) });
ok(r.status === 403, '未登录无令牌 403');
r = await call('PUT', '/api/skins/' + id, { token: ADMIN, body: form({ intro: '管理员改的' }) });
ok(r.status === 200 && r.j.intro === '管理员改的', '管理员令牌可更新');

console.log('校验');
r = await call('POST', '/api/skins', { body: form({}, { skin: packBlob({ kind: 'x', name: 'a', author: 'b' }), image0: blob(png(2, 2, [1, 2, 3])) }) });
ok(r.status === 400 && /蓝图皮肤包/.test(r.j.error), 'kind 不对 400：' + r.j?.error);
r = await call('POST', '/api/skins', { body: form({}, { skin: packBlob() }) });
ok(r.status === 400, '没图 400：' + r.j?.error);
r = await call('POST', '/api/skins', { body: form({ tags: ['1', '2', '3', '4', '5', '6', '7'] }, { skin: packBlob(), image0: blob(png(2, 2, [1, 2, 3])) }) });
ok(r.status === 400, '标签超 6 个 400：' + r.j?.error);
r = await call('POST', '/api/skins', { body: form({}, { skin: packBlob(), image0: blob(Buffer.from('not an image at all, just text')) }) });
ok(r.status === 400, '非图片 400：' + r.j?.error);
const huge = Buffer.concat([png(2, 2, [1, 2, 3]), Buffer.alloc(6 * 1024 * 1024)]);
r = await call('POST', '/api/skins', { body: form({}, { skin: packBlob(), image0: blob(huge) }) });
ok(r.status === 413, '单张 >5MB 413：' + r.j?.error);
r = await call('POST', '/api/skins', { body: form({}, { skin: new Blob([JSON.stringify({ ...PACK, pad: 'x'.repeat(300 * 1024) })], { type: 'application/json' }), image0: blob(png(2, 2, [1, 2, 3])) }) });
ok(r.status === 413, '皮肤包 >256KB 413：' + r.j?.error);

console.log('举报与管理');
r = await call('POST', '/api/skins/' + id + '/report', { json: { reason: '测试举报' } });
ok(r.status === 200, '举报成功');
r = await call('POST', '/api/skins/' + id + '/report', { json: { reason: '' } });
ok(r.status === 400, '空理由 400');
r = await call('GET', '/api/admin/skins');
ok(r.status === 403, '普通登录用户看管理列表 403');
r = await call('GET', '/api/admin/skins', { user: null });
ok(r.status === 403, '未登录无令牌看管理列表 403');
r = await call('GET', '/api/admin/skins', { token: ADMIN });
const adm = r.j?.items?.find((s) => s.id === id);
ok(adm && adm.reportCount === 1 && adm.reports[0].reason === '测试举报', '管理列表带举报数与理由');
r = await call('POST', '/api/admin/skins/' + id + '/status', { token: ADMIN, json: { status: 'hidden' } });
ok(r.status === 200 && r.j.status === 'hidden', '管理员隐藏');
ok(!(await call('GET', '/api/skins')).j.items.some((s) => s.id === id), '隐藏后列表不见');
ok((await call('GET', '/api/skins/' + id, { user: null })).status === 404, '隐藏后匿名详情 404');
ok((await call('GET', '/api/skins/' + id, { user: B })).status === 404, '隐藏后别的登录用户详情 404');
ok((await call('GET', '/api/skins/' + id, { user: null, token: 'random-junk' })).status === 404, '隐藏后随便一串 Bearer 看不到');
ok((await call('GET', '/api/skins/' + id, { user: A })).status === 200, '隐藏后发表者登录仍可看');
ok((await call('GET', '/api/skins/' + id + '/download', { user: null })).status === 404, '隐藏后匿名不能下载');
r = await call('POST', '/api/admin/skins/' + id + '/status', { token: ADMIN, json: { status: 'public' } });
ok(r.j.status === 'public' && (await call('GET', '/api/skins')).j.items.some((s) => s.id === id), '恢复后列表重新出现');

console.log('删除');
ok((await call('DELETE', '/api/skins/' + id, { user: B, token: 'nope' })).status === 403, '错误令牌 + 非发表者删除 403');
ok((await call('DELETE', '/api/skins/' + id, { user: null, token: 'random-junk' })).status === 403, '无登录 + 随便 Bearer 删除 403');
ok((await call('DELETE', '/api/skins/' + id)).status === 200, 'A 靠登录身份删除成功');
ok((await call('GET', '/api/skins/' + id)).status === 404, '删除后详情 404');
ok(!(await call('GET', '/api/skins')).j.items.some((s) => s.id === id), '删除后列表不见');
ok((await fetch(BASE + '/f/' + k1)).status === 404, '删除后 存储图片已清');

console.log('登录 / 身份');
const SKIN2 = (n) => ({ ...PACK, name: '身份测试' + n });
const newSkin = (user, n = 'x', extra = {}) => call('POST', '/api/skins', { user, body: form({ summary: 's', tags: [] }, { skin: packBlob(SKIN2(n)), image0: blob(png(3, 3, [9, 9, 9])) }), ...extra });
r = await call('GET', '/api/me', { user: null });
ok(r.status === 200 && r.j.user === null, '/api/me 未登录 → user:null');
r = await call('GET', '/api/me', { user: A });
ok(r.j.user && r.j.user.name === A.name && r.j.user.username === A.username && r.j.user.owner === false && r.j.user.avatarUrl === `https://cdn.discordapp.com/avatars/${A.id}/abc123.png?size=128` && !('id' in r.j.user), '/api/me 已登录：name/username/avatarUrl/owner，不回 id');
r = await call('GET', '/api/me', { user: B });
ok(r.j.user.avatarUrl === `https://cdn.discordapp.com/embed/avatars/${Number((BigInt(B.id) >> 22n) % 6n)}.png`, '/api/me 没头像 → 默认头像地址');
r = await call('GET', '/api/me', { user: mkUser(9, { name: null }) });
ok(r.j.user.name === 'user_9', 'name 为空时回退 username');
r = await call('GET', '/api/me', { user: SITE });
ok(r.j.user.owner === true, '站主 owner:true');

r = await newSkin(null, 'anon');
ok(r.status === 401 && r.j.login === true && r.j.error === '请先登录 Discord 再发表', '未登录发表 401 + login:true');
const forged = sign(A, 'wrong-secret');
r = await newSkin(null, 'forged', { headers: forged });
ok(r.status === 401, '伪造签名（secret 不对）当未登录');
{ const h = sign(A); h['X-BSS-User'] = b64u(JSON.stringify({ ...A, owner: true })); r = await call('GET', '/api/me', { user: null, headers: h }); }
ok(r.j.user === null, '篡改 payload（签名对不上）当未登录');
r = await newSkin(null, 'expired', { headers: sign({ ...A, exp: exp(-5) }) });
ok(r.status === 401, '过期签名当未登录');
r = await call('GET', '/api/me', { user: null, headers: { 'X-BSS-User': sign(A)['X-BSS-User'] } });
ok(r.j.user === null, '只有 X-BSS-User 没有签名当未登录');
r = await call('GET', '/api/me', { user: null, headers: { 'X-BSS-Sig': sign(A)['X-BSS-Sig'] } });
ok(r.j.user === null, '只有签名没有 payload 当未登录');
r = await call('GET', '/api/my', { user: null });
ok(r.status === 401, '/api/my 未登录 401');

r = await newSkin(A, 'a1');
ok(r.status === 201, 'A 发表');
const aid = r.j.id;
r = await call('PUT', '/api/skins/' + aid, { user: B, body: form({ summary: 'B 想改' }) });
ok(r.status === 403, 'B 不能改 A 的');
r = await call('DELETE', '/api/skins/' + aid, { user: B });
ok(r.status === 403, 'B 不能删 A 的');
r = await call('PUT', '/api/skins/' + aid, { user: null, body: form({ summary: '匿名想改' }) });
ok(r.status === 403, '未登录不能改');
r = await call('PUT', '/api/skins/' + aid, { user: { ...A, name: '新名字', avatar: 'newhash' }, body: form({ summary: 'A 改了' }) });
ok(r.status === 200 && r.j.summary === 'A 改了' && !('editToken' in r.j), 'A 靠登录身份能改');
ok(r.j.publisher.name === '新名字' && r.j.publisher.avatarUrl.includes('/newhash.png'), 'A 更新时刷新发布者显示信息');
r = await call('GET', '/api/skins/' + aid + '/verify', { user: A });
ok(r.status === 404 || r.status === 405, '/verify 接口已去掉');

r = await newSkin(B, 'b1');
const bid = r.j.id;
r = await call('PUT', '/api/skins/' + bid, { user: A, body: form({ summary: 'A 想改 B' }) });
ok(r.status === 403, 'A 改不了 B 的');
r = await call('DELETE', '/api/skins/' + bid, { user: A });
ok(r.status === 403, 'A 删不了 B 的');
r = await call('PUT', '/api/skins/' + bid, { user: SITE, body: form({ summary: '站主改 B' }) });
ok(r.status === 200 && r.j.summary === '站主改 B' && r.j.publisher.name === B.name, '站主能改任何人的，发布者不变');
r = await call('GET', '/api/my', { user: A });
ok(r.status === 200 && r.j.items.some((x) => x.id === aid) && !r.j.items.some((x) => x.id === bid) && r.j.items[0].publisher && r.j.items[0].cover.startsWith('/skins/f/'), '/api/my 只列自己的（卡片）');
r = await call('POST', '/api/admin/skins/' + aid + '/status', { user: SITE, json: { status: 'hidden' } });
ok(r.status === 200 && r.j.status === 'hidden', '站主 owner:true 不带口令能隐藏');
r = await call('GET', '/api/my', { user: A });
ok(r.j.items.some((x) => x.id === aid && x.status === 'hidden'), '/api/my 含 hidden');
ok(!(await call('GET', '/api/skins', { user: null })).j.items.some((x) => x.id === aid), '隐藏后广场列表不见');
r = await call('GET', '/api/admin/skins', { user: SITE });
ok(r.status === 200 && r.j.items.some((x) => x.id === aid), '站主不带口令看管理列表');
r = await call('POST', '/api/admin/skins/' + aid + '/status', { user: B, json: { status: 'public' } });
ok(r.status === 403, '非站主登录用户不能改状态');
r = await call('PUT', '/api/skins/' + aid, { user: SITE, body: form({ intro: '站主改' }) });
ok(r.status === 200 && r.j.intro === '站主改' && r.j.publisher.name === '新名字', '站主能改别人的，发布者信息不被覆盖');
await call('POST', '/api/admin/skins/' + aid + '/status', { user: SITE, json: { status: 'public' } });
r = await call('DELETE', '/api/skins/' + aid, { user: A });
ok(r.status === 200, 'A 靠登录身份删除');
r = await call('GET', '/api/my', { user: A });
ok(!r.j.items.some((x) => x.id === aid), '/api/my 不含 deleted');
try {
  const out = execSync(`npx wrangler d1 execute bss-db --local --json --command "SELECT owner_id, owner_name, owner_username, owner_avatar, status FROM skins WHERE id='${aid}'"`, { encoding: 'utf8', cwd: new URL('..', import.meta.url) });
  const row = JSON.parse(out.slice(out.indexOf('[')))[0].results[0];
  ok(row.status === 'deleted' && row.owner_id === A.id && row.owner_name === null && row.owner_username === null && row.owner_avatar === null, '删除后 owner_name/username/avatar 已清空（owner_id 保留）');
} catch (e) { ok(false, '删除后发布者信息清空（查本地 D1 失败：' + String(e.message).slice(0, 80) + '）'); }
await call('DELETE', '/api/skins/' + bid, { user: B });

console.log('酒馆皮肤 / 双配套 / 配套脚本');
{
  const THEME = { name: '测试酒馆', main_text_color: 'rgba(0,0,0,1)', custom_css: '/* t */', blur_strength: 3 };
  const SCRIPT = { type: 'script', enabled: true, name: '测试脚本', id: 'x', content: 'void 0', info: '', button: { enabled: false, buttons: [] }, data: {} };
  const file = (o) => new Blob([JSON.stringify(o)], { type: 'application/json' });
  const pic = (w, h) => blob(png(w, h, [7, 7, 7]));
  const name = (x) => decodeURIComponent(x.headers.get('content-disposition') || '');

  r = await call('POST', '/api/skins', { body: form({ captions: ['蓝', '酒'], imageParts: ['blueprint', 'tavern'] }, { skin: packBlob({ ...PACK, name: '成对的' }), theme: file(THEME), image0: pic(4, 6), image1: pic(9, 6) }) });
  ok(r.status === 201, '发表双配套 ' + (r.j?.error || ''));
  const duo = r.j.id;
  let s = (await call('GET', '/api/skins/' + duo)).j;
  ok(s.kind === 'duo' && s.name === '成对的' && s.parts.map((p) => p.part).join() === 'skin,theme' && s.images[1].part === 'tavern' && s.themeUrl.startsWith('/skins/f/'), '详情：kind=duo，两份都列出，图标明是哪一部分');
  const oldTheme = s.themeUrl, oldSkin = s.skinUrl;
  r = await call('GET', '/api/skins/' + duo + '/download');
  ok(r.j.kind === 'blueprint-skin', '不写 part 下到蓝图皮肤');
  r = await call('GET', '/api/skins/' + duo + '/download?part=theme&again');
  ok(r.j.custom_css === '/* t */' && name(r).includes('酒馆主题-成对的 @某人.json'), 'part=theme 下到酒馆主题 ' + name(r));
  ok((await call('GET', '/api/skins/' + duo)).j.downloads === 1, '接着下另一份（again）不重复计数');
  ok((await call('GET', '/api/skins/' + duo + '/theme.json')).j.name === '测试酒馆', 'theme.json 给工坊载入用');
  ok((await call('GET', '/api/skins/' + duo + '/download?part=script')).status === 404 && (await call('GET', '/api/skins/' + duo + '/download?part=constructor')).status === 404, '没有的那一份 404');

  r = await call('POST', '/api/skins', { user: B, body: form({}, { theme: file(THEME), image0: pic(9, 6) }) });
  ok(r.status === 400 && /署名/.test(r.j.error), '只发酒馆皮肤要写署名：' + r.j?.error);
  r = await call('POST', '/api/skins', { user: B, body: form({ author: '@酒馆作者' }, { theme: file(THEME), image0: pic(9, 6) }) });
  const tav = r.j.id;
  s = (await call('GET', '/api/skins/' + tav)).j;
  ok(r.status === 201 && s.kind === 'tavern' && s.name === '测试酒馆' && s.author === '酒馆作者' && s.skinUrl === null, '只发酒馆皮肤：名字取自主题');
  ok((await call('GET', '/api/skins/' + tav + '/download')).j.custom_css === '/* t */' && (await call('GET', '/api/skins/' + tav + '/skin.json')).status === 404, '只有酒馆时 download 给主题，skin.json 404');

  const ids = async (k) => (await call('GET', '/api/skins?limit=50&kind=' + k)).j.items.map((x) => x.id);
  const [fb, ft, fd2, fa] = [await ids('blueprint'), await ids('tavern'), await ids('duo'), await ids('')];
  ok(fb.includes(duo) && !fb.includes(tav) && ft.includes(duo) && ft.includes(tav) && fd2.includes(duo) && !fd2.includes(tav) && fa.includes(duo) && fa.includes(tav), '按种类筛选，双配套两边都算');
  const cardOf = (await call('GET', '/api/skins?kind=duo')).j.items.find((x) => x.id === duo);
  ok(cardOf.cover && cardOf.cover2 && cardOf.cover !== cardOf.cover2 && cardOf.coverPart === 'blueprint', '卡片两边各给一张封面');

  for (const [label, o] of [['蓝图皮肤', PACK], ['缺字段', { name: 'x' }], ['带嵌套', { ...THEME, x: {} }]]) {
    r = await call('POST', '/api/skins', { body: form({ author: 'a' }, { theme: file(o), image0: pic(2, 2) }) });
    ok(r.status === 400, '拿' + label + '当主题 400：' + r.j?.error);
  }
  r = await call('POST', '/api/skins', { body: form({ author: 'a' }, { script: file(SCRIPT), image0: pic(2, 2) }) });
  ok(r.status === 403, '普通用户放脚本 403：' + r.j?.error);
  r = await call('PUT', '/api/skins/' + duo, { body: form({}, { script: file(SCRIPT) }) });
  ok(r.status === 403, '普通用户更新时塞脚本也 403');

  r = await call('PUT', '/api/skins/' + duo, { body: form({ parts: ['skin', 'theme'], images: s.images.length ? undefined : [] }, { theme: file({ ...THEME, custom_css: '/* t2 */' }) }) });
  ok(r.status === 200 && r.j.kind === 'duo' && r.j.skinUrl === oldSkin && r.j.themeUrl !== oldTheme && r.j.images.map((i) => i.part).join() === 'blueprint,tavern', '只换主题，蓝图那份和图不动');
  ok((await fetch(HOST + oldTheme)).status === 404, '换下来的旧主题已清掉');
  r = await call('PUT', '/api/skins/' + duo, { user: SITE, body: form({ parts: ['skin', 'script'] }, { script: file(SCRIPT) }) });
  ok(r.status === 200 && r.j.kind === 'duo' && r.j.parts.map((p) => p.part).join() === 'skin,script' && r.j.themeUrl === null, '站主能放配套脚本');
  r = await call('GET', '/api/skins/' + duo + '/download?part=script');
  ok(r.j.type === 'script' && name(r).includes('酒馆助手脚本-成对的 @某人.json'), '下到脚本');
  r = await call('PUT', '/api/skins/' + duo, { body: form({ parts: ['theme'] }) });
  ok(r.status === 400, '要留的那份不存在 400：' + r.j?.error);
  r = await call('PUT', '/api/skins/' + duo, { body: form({ parts: ['skin'] }) });
  ok(r.status === 200 && r.j.kind === 'blueprint', '去掉配套就变回纯蓝图');
  ok(!(await ids('duo')).includes(duo), '筛选里也跟着变');
  const tUrl = (await call('GET', '/api/skins/' + tav)).j.themeUrl;
  await call('DELETE', '/api/skins/' + duo); await call('DELETE', '/api/skins/' + tav, { user: B });
  ok((await fetch(HOST + tUrl)).status === 404, '删除后主题文件已清');
}

console.log('路径前缀 / 页面 / 旧域名');
const raw = async (path, init) => fetch(HOST + path, { redirect: 'manual', ...init });
ok((await raw('/api/health')).status === 404, '不带前缀 /api/health → 404');
ok((await raw('/f/skins/aaaaaaaaaa/00000000.json')).status === 404, '不带前缀 /f/ → 404');
ok((await raw('/gallery.html')).status === 404 && (await raw('/index.html')).status === 404 && (await raw('/')).status === 404, '不带前缀的页面 → 404');
ok((await raw('/skins/gallery.html')).status === 404 && (await raw('/skins/nope')).status === 404, '/skins 下未知路径 404');
for (const [path, mark] of [['/skins', 'gallery'], ['/skins/', 'gallery'], ['/skins?id=abc', 'gallery'], ['/skins/bridge', 'bridge'], ['/skins/admin', 'admin']]) {
  const rr = await raw(path); const t = await rr.text();
  ok(rr.status === 200 && /text\/html/.test(rr.headers.get('content-type') || '') && t.includes('<html') && /must-revalidate/.test(rr.headers.get('cache-control') || ''), path + ' → 200 HTML (' + mark + ')');
  ok(rr.headers.get('cross-origin-resource-policy') === 'same-origin', '  └ ' + path + ' 带 CORP: same-origin');
  const csp = rr.headers.get('content-security-policy') || '';
  ok(csp.includes("default-src 'self'") && csp.includes("frame-ancestors 'none'") && csp.includes('https://cdn.discordapp.com'), '  └ ' + path + ' 带 CSP');
  if (mark === 'bridge') {
    ok(rr.headers.get('cross-origin-opener-policy') === 'unsafe-none', '  └ bridge 带 COOP: unsafe-none');
    ok(t.includes("var STUDIO = '" + STUDIO + "'") && !t.includes('__STUDIO_ORIGIN__'), '  └ bridge 里写入了工坊源 ' + STUDIO);
  } else ok(!rr.headers.get('cross-origin-opener-policy'), '  └ ' + path + ' 不带 COOP');
}
{
  const rr = await raw('/skins/studio?skin=abc&x=1');
  ok(rr.status === 302 && rr.headers.get('location') === STUDIO + '/?skin=abc&x=1', '/skins/studio 302 → 工坊源（带查询串）');
  const st = await fetch(STUDIO + '/', { redirect: 'manual' }); const stt = await st.text();
  ok(st.status === 200 && stt.includes('蓝图皮肤工坊') && !st.headers.get('content-security-policy'), '工坊源 / 返回工坊（无 CSP）');
  ok((await fetch(STUDIO + '/index.html', { redirect: 'manual' })).status === 200, '工坊源 /index.html 也是工坊');
  for (const [pth, to] of [['/gallery.html?id=q', HOST + '/skins?id=q'], ['/admin', HOST + '/skins/admin'], ['/api/health', HOST + '/skins/api/health'], ['/skins/bridge', HOST + '/skins/bridge']]) {
    const x = await fetch(STUDIO + pth, { redirect: 'manual' });
    ok(x.status === 301 && x.headers.get('location') === to, '工坊源 ' + pth + ' → 蓝乐园 ' + to);
  }
}
ok((await raw('/skins/admin')).status === 200 && (await (await raw('/skins/admin')).text()).includes('管理'), '/skins/admin 是管理页');
// 工坊域名上的跳转：直接对 worker.fetch 做单元式测试（env 里把工坊源设成线上旧域名）
{
  const OLD = 'https://blueprint-skin-studio.lanleyuan.workers.dev';
  const NEW = 'https://home.lanleyuan.workers.dev';
  const env = { STUDIO_ORIGIN: OLD, HOME_ORIGIN: NEW, ASSETS: { fetch: async (rq) => new Response('<html>' + new URL(rq.url).pathname) } };
  const cases = [
    ['/gallery.html?id=xyz', 'GET', '/skins?id=xyz', 301], ['/gallery', 'GET', '/skins', 301],
    ['/admin.html', 'GET', '/skins/admin', 301], ['/admin', 'GET', '/skins/admin', 301],
    ['/api/skins?sort=hot&q=a', 'GET', '/skins/api/skins?sort=hot&q=a', 301], ['/f/img/aaaaaaaaaa/00000000.png', 'HEAD', '/skins/f/img/aaaaaaaaaa/00000000.png', 301],
    ['/api/skins', 'POST', '/skins/api/skins', 308], ['/api/skins/aaaaaaaaaa', 'PUT', '/skins/api/skins/aaaaaaaaaa', 308], ['/api/skins/aaaaaaaaaa', 'DELETE', '/skins/api/skins/aaaaaaaaaa', 308],
    ['/skins/api/health', 'GET', '/skins/api/health', 301],
  ];
  let allOk = true;
  for (const [path, method, to, st] of cases) {
    const res = await worker.fetch(new Request(OLD + path, { method, redirect: 'manual' }), env);
    if (res.status !== st || res.headers.get('location') !== NEW + to) { allOk = false; console.log('   跳转不对', method, path, res.status, res.headers.get('location')); }
  }
  ok(allOk, '工坊域名（旧域名）上除 / 外的路径跳去蓝乐园 ' + cases.length + ' 种情况（单元式，直接调 worker.fetch）');
  const r1 = await worker.fetch(new Request(OLD + '/?skin=abc'), env), r2 = await worker.fetch(new Request(OLD + '/index.html'), env);
  ok(r1.status === 200 && (await r1.text()) === '<html>/index.html' && r2.status === 200, '旧域名 / 和 /index.html 仍提供工坊');
  const r3 = await worker.fetch(new Request(NEW + '/skins/studio?edit=aaaaaaaaaa'), env);
  ok(r3.status === 302 && r3.headers.get('location') === OLD + '/?edit=aaaaaaaaaa', '蓝乐园 /skins/studio → 302 旧域名根路径');
}
console.log('\n通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
