// 冒烟测试：先 `npx wrangler d1 migrations apply bss-db --local`，再
// `npx wrangler dev --local --var ADMIN_TOKEN:test-admin`，然后 `node scripts/smoke.mjs [http://127.0.0.1:8787] [admin令牌]`
import zlib from 'node:zlib';
const BASE = process.argv[2] || 'http://127.0.0.1:8787';
const ADMIN = process.argv[3] || 'test-admin';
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

async function call(method, path, { body, token, json } = {}) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (json) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(json); }
  const r = await fetch(BASE + path, { method, headers, body });
  const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch {}
  return { status: r.status, j, txt, headers: r.headers };
}

const form = (meta, files = {}) => { const f = new FormData(); f.set('meta', JSON.stringify(meta)); for (const [k, v] of Object.entries(files)) f.set(k, v, k + (v.type === 'application/json' ? '.json' : '.png')); return f; };

console.log('健康检查');
ok((await call('GET', '/api/health')).j?.ok === true, '/api/health');

console.log('发表');
let r = await call('POST', '/api/skins', { body: form({ summary: '一句话', intro: '第一行\n第二行', tags: ['极简', '日间'], captions: ['封面', '细节'] }, { skin: packBlob(), image0: blob(png(4, 6, [200, 30, 30])), image1: blob(png(8, 8, [30, 30, 200])) }) });
ok(r.status === 201 && r.j.id?.length === 10 && r.j.editToken && r.j.url.includes(r.j.id), '发表返回 id/editToken/url ' + JSON.stringify(r.j).slice(0, 80));
const id = r.j.id, token = r.j.editToken;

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
const img = await fetch(BASE + d.images[0].url);
ok(img.status === 200 && img.headers.get('content-type') === 'image/png' && /immutable/.test(img.headers.get('cache-control')), '/f/ 图片可取且 immutable');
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
r = await call('PUT', '/api/skins/' + id, { token, body: form({ summary: '改过', images: [{ file: 'image0', caption: '新图' }, { keep: k1, caption: '改说明' }] }, { image0: blob(png(5, 5, [10, 200, 10])) }) });
ok(r.status === 200 && r.j.images.length === 2 && r.j.images[1].key === k1 && r.j.images[0].w === 5 && r.j.images[0].caption === '新图' && r.j.summary === '改过', '换顺序 + 加一张 + 改说明');
ok((await fetch(BASE + '/f/' + k0)).status === 404, '被替换掉的旧图已从 存储移除');
const newKey = r.j.images[0].key;
r = await call('PUT', '/api/skins/' + id, { token, body: form({ images: [{ keep: k1 }] }) });
ok(r.status === 200 && r.j.images.length === 1 && r.j.images[0].key === k1, '删掉一张');
ok((await fetch(BASE + '/f/' + newKey)).status === 404, '被删图片已从 存储移除');
r = await call('PUT', '/api/skins/' + id, { token, body: form({ images: [{ keep: k1 }] }, { skin: packBlob({ ...PACK, name: '测试二', version: '1.1.0' }) }) });
ok(r.j.name === '测试二' && r.j.skinVersion === '1.1.0', '换皮肤包后名字/版本跟着变');
r = await call('PUT', '/api/skins/' + id, { token, body: form({ images: [{ keep: 'img/xxxxxxxxxx/00000000.png' }] }) });
ok(r.status === 400, '保留不属于本皮肤的图 400：' + r.j?.error);
r = await call('PUT', '/api/skins/' + id, { token: 'bad-token', body: form({}) });
ok(r.status === 403, '错误令牌 403：' + r.j?.error);
r = await call('PUT', '/api/skins/' + id, { body: form({}) });
ok(r.status === 403, '无令牌 403');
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
ok(r.status === 403, '无令牌看管理列表 403');
r = await call('GET', '/api/admin/skins', { token: ADMIN });
const adm = r.j?.items?.find((s) => s.id === id);
ok(adm && adm.reportCount === 1 && adm.reports[0].reason === '测试举报', '管理列表带举报数与理由');
r = await call('POST', '/api/admin/skins/' + id + '/status', { token: ADMIN, json: { status: 'hidden' } });
ok(r.status === 200 && r.j.status === 'hidden', '管理员隐藏');
ok(!(await call('GET', '/api/skins')).j.items.some((s) => s.id === id), '隐藏后列表不见');
ok((await call('GET', '/api/skins/' + id)).status === 404, '隐藏后匿名详情 404');
ok((await call('GET', '/api/skins/' + id, { token })).status === 200, '隐藏后作者带令牌仍可看');
ok((await call('GET', '/api/skins/' + id + '/download')).status === 404, '隐藏后匿名不能下载');
r = await call('POST', '/api/admin/skins/' + id + '/status', { token: ADMIN, json: { status: 'public' } });
ok(r.j.status === 'public' && (await call('GET', '/api/skins')).j.items.some((s) => s.id === id), '恢复后列表重新出现');

console.log('删除');
ok((await call('DELETE', '/api/skins/' + id, { token: 'nope' })).status === 403, '错误令牌删除 403');
ok((await call('DELETE', '/api/skins/' + id, { token })).status === 200, '删除成功');
ok((await call('GET', '/api/skins/' + id)).status === 404, '删除后详情 404');
ok(!(await call('GET', '/api/skins')).j.items.some((s) => s.id === id), '删除后列表不见');
ok((await fetch(BASE + '/f/' + k1)).status === 404, '删除后 存储图片已清');

console.log('\n通过 ' + pass + '，失败 ' + fail);
process.exit(fail ? 1 : 0);
