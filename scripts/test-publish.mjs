// 发表功能端到端测试：node scripts/test-publish.mjs（需要 PW_DIR 指向装了 playwright 的目录）
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire((process.env.PW_DIR || 'H:/tmp_pw') + '/');
const { chromium } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = path.join(root, 'public');
const shots = path.join(root, 'docs', 'shots');
const PORT = 8790;
const srv = http.createServer((q, r) => {
  let f = path.join(pub, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep) || !path.extname(f)) f = path.join(pub, 'index.html');
  if (!fs.existsSync(f)) { r.statusCode = 404; return r.end('nf'); }
  r.setHeader('content-type', f.endsWith('.html') ? 'text/html;charset=utf-8' : 'application/octet-stream'); r.end(fs.readFileSync(f));
}).listen(PORT);

function parseMultipart(buf, ct) {
  const b = Buffer.from('--' + /boundary=(.+)$/.exec(ct)[1]);
  const parts = {}; let i = buf.indexOf(b);
  while (i >= 0) {
    const j = buf.indexOf(b, i + b.length); if (j < 0) break;
    const seg = buf.subarray(i + b.length + 2, j - 2);
    const h = seg.indexOf('\r\n\r\n'); const head = seg.subarray(0, h).toString('utf8');
    const name = /name="([^"]+)"/.exec(head)[1];
    parts[name] = { head, body: seg.subarray(h + 4), filename: (/filename="([^"]*)"/.exec(head) || [])[1] };
    i = j;
  }
  return parts;
}
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const browser = await chromium.launch();
const sample = { kind: 'blueprint-skin', schemaVersion: 1, id: 'plaza-test', name: '广场测试', author: 'KKM', description: '测试用', version: '1.2.0', baseTemplate: 'minimal' };

async function newPage(vp, url, mock) {
  const ctx = await browser.newContext({ viewport: vp, acceptDownloads: true });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.addInitScript(() => { try { localStorage.setItem('bp-skin-studio-guide-seen-v1', '1'); } catch (_) {} });
  await page.route('**/api/**', mock);
  await page.goto('http://localhost:' + PORT + url);
  await page.waitForSelector('#b-publish');
  return { page, errs, ctx };
}
const IMG = { key: 'img/x/1.webp', url: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', w: 420, h: 800, caption: '旧图' };
let posted = null;
const mock = async (route) => {
  const req = route.request(), u = new URL(req.url());
  const J = (o, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o), headers: { 'access-control-allow-origin': '*' } });
  if (u.pathname === '/api/skins' && req.method() === 'POST') { posted = { method: 'POST', parts: parseMultipart(req.postDataBuffer(), req.headers()['content-type']) }; return J({ id: 'abcde23456', editToken: 'TOKEN_xyz', url: '/gallery.html?id=abcde23456' }); }
  if (u.pathname === '/api/skins/x1/skin.json') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(sample) });
  if (u.pathname === '/api/skins/x1' && req.method() === 'GET') return J({ id: 'x1', name: sample.name, summary: '旧简介', intro: '旧介绍\n第二行', tags: ['甲', '乙'], images: [IMG, { ...IMG, key: 'img/x/2.webp', caption: '第二' }] });
  if (u.pathname === '/api/skins/x1' && req.method() === 'PUT') { posted = { method: 'PUT', auth: req.headers()['authorization'], parts: parseMultipart(req.postDataBuffer(), req.headers()['content-type']) }; return J({ id: 'x1', name: sample.name, createdAt: 1 }); }
  return J({ error: '没这个接口' }, 404);
};

// ---- 1. 桌面：发表流程 ----
{
  const { page, errs } = await newPage({ width: 1280, height: 900 }, '/', mock);
  // 署名后才能发表；先验证拦截
  await page.click('#b-publish');
  ok(!(await page.$eval('#m-publish', e => e.classList.contains('on'))), '未署名时发表被拦截（同导出）');
  await page.fill('#f-author', 'KKM');
  await page.fill('#f-name', '测试皮肤');
  await page.click('#b-publish');
  await page.waitForSelector('#m-publish.on');
  await page.waitForFunction(() => document.querySelectorAll('#pub-imgs .pub-card img').length === 2, null, { timeout: 120000 });
  ok(true, '两张长图生成完毕');
  await page.fill('#pub-summary', '一句话'); await page.fill('#pub-tags', '极简, 夜间'); await page.fill('#pub-intro', '详细介绍\n换行');
  await page.fill('#pub-imgs .pub-card:nth-child(1) [data-cap]', '日间说明');
  await page.screenshot({ path: path.join(shots, 'publish-desktop.png') });
  const exp = await (async () => { const [d] = await Promise.all([page.waitForEvent('download'), (async () => { await page.click('#m-publish [data-close]'); await page.click('#b-export'); })()]); return fs.readFileSync(await d.path(), 'utf8'); })();
  await page.click('#b-publish'); await page.waitForSelector('#m-publish.on');
  await page.waitForFunction(() => !document.querySelector('#pub-go').disabled, null, { timeout: 120000 });
  await page.click('#pub-go');
  await page.waitForSelector('#pub-box[data-st=done]');
  const keys = Object.keys(posted.parts).sort();
  ok(JSON.stringify(keys) === JSON.stringify(['image0', 'image1', 'meta', 'skin']), 'multipart 字段 ' + keys.join(','));
  ok(posted.parts.skin.body.toString('utf8') === exp, 'skin 内容与导出皮肤包完全一致');
  const meta = JSON.parse(posted.parts.meta.body.toString('utf8'));
  ok(meta.summary === '一句话' && meta.tags.length === 2 && meta.captions[0] === '日间说明' && meta.intro === '详细介绍\n换行', 'meta 正确 ' + JSON.stringify(meta).slice(0, 120));
  ok(posted.parts.image0.body.subarray(8, 12).toString() === 'WEBP', 'image0 是 WebP，' + posted.parts.image0.body.length + ' 字节');
  const my = await page.evaluate(() => JSON.parse(localStorage.getItem('bss-my-skins')));
  ok(my[0].id === 'abcde23456' && my[0].editToken === 'TOKEN_xyz' && my[0].name === '测试皮肤', 'localStorage 写入');
  ok((await page.textContent('#pub-tok')) === 'TOKEN_xyz', '成功态显示令牌');
  await page.screenshot({ path: path.join(shots, 'publish-done.png') });
  // 原有功能
  await page.click('#m-publish [data-close]:not(footer *)').catch(() => {});
  await page.evaluate(() => document.querySelector('#m-publish').classList.remove('on'));
  await page.click('#b-share'); await page.waitForSelector('#share-img:not([hidden])', { timeout: 120000 });
  ok(true, '分享长图仍可用');
  ok(errs.length === 0, '控制台无报错 ' + errs.join('|').slice(0, 200));
}
// ---- 2. 手机 ----
{
  const { page, errs } = await newPage({ width: 390, height: 844 }, '/', mock);
  await page.fill('#f-author', 'KKM').catch(() => {});
  await page.evaluate(() => { document.querySelector('#f-author').value = 'KKM'; document.querySelector('#f-author').dispatchEvent(new Event('input', { bubbles: true })); });
  await page.click('#b-publish'); await page.waitForSelector('#m-publish.on');
  await page.waitForFunction(() => document.querySelectorAll('#pub-imgs .pub-card img').length === 2, null, { timeout: 120000 });
  await page.screenshot({ path: path.join(shots, 'publish-mobile.png') });
  await page.evaluate(() => document.querySelector('#pub-box .pub-bd').scrollTo(0, 99999));
  await page.screenshot({ path: path.join(shots, 'publish-mobile-bottom.png') });
  ok(errs.length === 0, '手机端控制台无报错 ' + errs.join('|').slice(0, 200));
}
// ---- 3. ?skin= ----
{
  const { page, errs } = await newPage({ width: 1280, height: 800 }, '/?skin=x1', mock);
  await page.waitForFunction(() => /已载入广场皮肤/.test(document.querySelector('#toast').textContent), null, { timeout: 15000 }).catch(() => {});
  const t = await page.textContent('#toast');
  ok(/已载入/.test(t) && (await page.inputValue('#f-name')) === sample.name, '?skin 载入：' + t);
  ok(errs.length === 0, '?skin 无报错 ' + errs.join('|'));
}
// ---- 4. ?edit= ----
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(() => { localStorage.setItem('bp-skin-studio-guide-seen-v1', '1'); localStorage.setItem('bss-my-skins', JSON.stringify([{ id: 'x1', name: 'n', editToken: 'TKN', createdAt: 1 }])); });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.route('**/api/**', mock);
  await page.goto('http://localhost:' + PORT + '/?edit=x1');
  await page.waitForSelector('#m-publish.on', { timeout: 20000 });
  ok((await page.inputValue('#pub-summary')) === '旧简介' && (await page.inputValue('#pub-tags')) === '甲，乙' && (await page.$$('#pub-imgs .pub-card')).length === 2, '?edit 回填简介/标签/2 张旧图');
  ok((await page.textContent('#pub-go')).includes('更新'), '按钮变「更新」');
  await page.screenshot({ path: path.join(shots, 'publish-edit.png') });
  await page.click('#pub-go'); await page.waitForSelector('#pub-box[data-st=done]');
  const meta = JSON.parse(posted.parts.meta.body.toString('utf8'));
  ok(posted.method === 'PUT' && posted.auth === 'Bearer TKN' && meta.images[0].keep === 'img/x/1.webp' && meta.images.length === 2 && !!posted.parts.skin, 'PUT 带令牌与 keep 计划');
  ok(errs.length === 0, '?edit 无报错 ' + errs.join('|'));
}
// ---- 5. file:// 离线 ----
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('bp-skin-studio-guide-seen-v1', '1'); } catch (_) {} });
  const page = await ctx.newPage();
  await page.goto('file:///' + path.join(pub, 'index.html').replace(/\\/g, '/'));
  await page.click('#b-publish');
  ok((await page.$eval('#pub-box', e => e.dataset.st)) === 'off' && (await page.$eval('#pub-online', e => e.href)).startsWith('https://blueprint-skin-studio'), '离线提示');
  ok((await page.$eval('#b-gallery', e => e.href)).endsWith('/gallery.html') && (await page.$eval('#b-gallery', e => e.href)).startsWith('https://'), '离线广场链接指向线上');
}
await browser.close(); srv.close();
console.log(fails ? 'FAILED ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
