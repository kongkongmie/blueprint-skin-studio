// 从工坊到广场走一遍：双配套发表、更新、二改载入，只发酒馆，站主放配套脚本。
// 先按 scripts/smoke.mjs 开头的说明在本地起 wrangler dev（8787 端口），再：
//   PLAYWRIGHT=<playwright 目录> CHROME=<chrome 路径> node 测试/发表.cjs [截图目录]
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const assert = require('node:assert');
const crypto = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const STUDIO = 'http://127.0.0.1:8787', HOME = 'http://localhost:8787/skins';
const shots = process.argv[2];
const b64u = (text) => Buffer.from(text).toString('base64url');
// 本地没有蓝乐园，登录头自己签
function login(owner) {
  const user = b64u(JSON.stringify({ id: owner ? '100000000000000001' : '100000000000000002', username: 'tester', name: owner ? '站主' : '安娜的读者', avatar: null, owner, exp: Math.floor(Date.now() / 1000) + 120 }));
  return { 'X-BSS-User': user, 'X-BSS-Sig': crypto.createHmac('sha256', 'test-proxy').update(user).digest('base64url') };
}
let browser;
async function visit(owner, url = STUDIO) {
  const context = await browser.newContext({ viewport: { width: 1500, height: 950 }, deviceScaleFactor: shots ? 2 : 1 });
  await context.addInitScript(() => localStorage.setItem('bp-skin-studio-guide-seen-v1', '1'));
  await context.route('http://localhost:8787/**', (route) => route.continue({ headers: { ...route.request().headers(), ...login(owner) } }));
  const page = await context.newPage();
  page.errors = [];
  // alignToggles 是主脑自己的定时小活儿，预览框正好在重载时会落空一次，不影响使用
  page.on('pageerror', (error) => { if (!/alignToggles/.test(error.stack)) page.errors.push(error.message); });
  await page.goto(url);
  return page;
}
const stageReady = (page) => page.waitForFunction(() => document.querySelector('#st-day')?.contentDocument?.querySelector('#chat .mes'));
const shot = (page, name) => shots && page.screenshot({ path: join(shots, name + '.png') });
const cards = (page) => page.locator('#pub-imgs .pub-card');
const imagesReady = (page, count) => page.waitForFunction((n) => { const c = [...document.querySelectorAll('#pub-imgs .pub-card')]; return c.length === n && c.every((x) => x.querySelector('.pub-th img')) && !document.querySelector('#pub-go').disabled; }, count, { timeout: 60000 });
async function send(page) {
  await page.click('#pub-go');
  await page.waitForFunction(() => document.querySelector('#pub-box').dataset.st === 'done' || !document.querySelector('#pub-err').hidden, null, { timeout: 30000 });
  assert.equal(await page.locator('#pub-err').isVisible() && await page.textContent('#pub-err'), false);
  return new URL(await page.getAttribute('#pub-see', 'href')).searchParams.get('id');
}
const detail = async (id) => (await fetch(`${HOME}/api/skins/${id}`)).json();
async function fillSkin(page) {
  await page.click('[data-starter=scrapbook]');
  await page.click('[data-tab=a]'); await page.fill('#f-name', '车站来信'); await page.fill('#f-author', '安娜的读者');
}
async function fillTheme(page, name = '车站来信·酒馆') {
  await page.click('[data-kind=theme]'); await stageReady(page);
  await page.click('[data-tstart=rouge]');
  await page.click('[data-ttab=sign]'); await page.fill('#t-name', name); await page.fill('#t-author', '安娜的读者');
}

const tests = {
  async 双配套从发表到二改() {
    const page = await visit(false); await stageReady(page);
    await fillSkin(page); await fillTheme(page);
    await page.click('#t-publish'); await imagesReady(page, 2);
    assert.equal(await page.textContent('#pub-kind .on'), '酒馆皮肤');
    await page.click('[data-pk=duo]'); await imagesReady(page, 4);
    assert.match(await page.textContent('#pub-other'), /车站来信·酒馆/);
    assert(await page.locator('#pub-script').isHidden(), '普通用户看不到脚本那一栏');
    await page.fill('#pub-summary', '一封没寄出去的信，两边都是旧信纸的颜色。'); await page.fill('#pub-tags', '手账, 暖色');
    await shot(page, '1-发表窗口');
    const id = await send(page), made = await detail(id);
    assert.deepEqual([made.kind, made.name, made.parts.map((p) => p.part), made.images.map((i) => i.part)], ['duo', '车站来信', ['skin', 'theme'], ['tavern', 'tavern', 'blueprint', 'blueprint']]);
    assert(made.images[0].w > made.images[0].h, '酒馆的图是横的');

    const list = await visit(false, HOME); await list.waitForSelector('.cover.two'); await list.waitForTimeout(500);
    await shot(list, '2-广场列表');
    await list.click(`a[href*="${id}"]`); await list.waitForSelector('.shots .part'); await list.waitForTimeout(500);
    assert.deepEqual(await list.locator('.pack b').allTextContents(), ['蓝图皮肤', '酒馆主题']);
    await shot(list, '3-详情');
    await list.setViewportSize({ width: 390, height: 844 }); await list.reload(); await list.waitForSelector('.pack'); await list.waitForTimeout(500);
    assert(await list.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '手机上不横向溢出');
    if (shots) await list.screenshot({ path: join(shots, '4-详情手机.png'), fullPage: true });

    const again = await visit(false, `${STUDIO}/?skin=${id}`);
    await again.waitForFunction(() => /已载入广场皮肤/.test(document.querySelector('#toast').textContent));
    assert.equal(await again.inputValue('#f-name'), '车站来信'); assert.equal(await again.inputValue('#t-name'), '车站来信·酒馆');

    const edit = await visit(false, `${STUDIO}/?edit=${id}`); await stageReady(edit);
    await edit.click('#pub-conn-btn'); await imagesReady(edit, 4);
    assert.equal(await edit.textContent('#pub-kind .on'), '双配套');
    await edit.click('[data-pk=blueprint]'); assert.equal(await edit.textContent('#pub-kind .on'), '蓝图皮肤');
    await edit.click('[data-pk=duo]'); await edit.fill('#pub-summary', '改过一句');
    await send(edit);
    const after = await detail(id);
    assert.deepEqual([after.kind, after.summary, after.images.map((i) => i.key)], ['duo', '改过一句', made.images.map((i) => i.key)]);
    return [page, list, again, edit];
  },
  async 只发酒馆皮肤() {
    const page = await visit(false); await stageReady(page);
    await page.click('[data-kind=theme]'); await stageReady(page);
    await page.click('#t-publish');
    assert(await page.locator('#t-name.bad,#t-author.bad').count(), '没署名先拦下');
    await fillTheme(page, '胭脂信'); await page.click('#t-publish'); await imagesReady(page, 2);
    const id = await send(page), made = await detail(id);
    assert.deepEqual([made.kind, made.name, made.author, made.skinUrl], ['tavern', '胭脂信', '安娜的读者', null]);
    const again = await visit(false, `${STUDIO}/?skin=${id}`);
    await again.waitForFunction(() => document.querySelector('.app').dataset.kind === 'theme');
    assert.equal(await again.inputValue('#t-name'), '胭脂信');
    return [page, again];
  },
  async 导入一个脚本就能发() {
    const page = await visit(true); await stageReady(page);
    await fillSkin(page);
    const [saved] = await Promise.all([page.waitForEvent('download'), page.click('#b-export')]);
    const skin = JSON.parse(readFileSync(await saved.path(), 'utf8'));
    await page.reload(); await stageReady(page);
    const src = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 1280; c.height = 800; c.getContext('2d').fillRect(0, 0, 900, 500); return c.toDataURL('image/png'); });
    const script = { type: 'script', enabled: true, name: '车站来信脚本', id: 'x', content: 'void 0', info: '', button: { enabled: false, buttons: [] }, data: {},
      plaza: { skin, summary: '一封没寄出去的信。', tags: ['手账', '暖色'], intro: '第一行\n第二行', shots: [{ caption: '白天', src }, { caption: '夜里', src }] } };
    const file = (value) => ({ name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(value)) });
    await page.setInputFiles('#f-file', file({ ...script, plaza: undefined }));
    await page.waitForFunction(() => /没带蓝图皮肤/.test(document.querySelector('#toast').textContent));
    assert(await page.locator('#m-publish').isHidden());
    await page.setInputFiles('#f-file', file(script)); await imagesReady(page, 4);
    assert.equal(await page.textContent('#pub-kind .on'), '双配套');
    await shot(page, '7-导入脚本后的发表窗口');
    const id = await send(page), made = await detail(id);
    assert.deepEqual([made.kind, made.name, made.summary, made.intro, made.tags, made.parts.map((p) => p.part), made.images.map((i) => i.part + i.caption)],
      ['duo', '车站来信', '一封没寄出去的信。', '第一行\n第二行', ['手账', '暖色'], ['skin', 'script'], ['tavern白天', 'tavern夜里', 'blueprint日间', 'blueprint夜间']]);
    const sent = await (await fetch(`${HOME}/api/skins/${id}/download?part=script`)).json();
    assert.deepEqual([sent.name, sent.content, 'plaza' in sent], ['车站来信脚本', 'void 0', false]);

    const edit = await visit(true, `${STUDIO}/?edit=${id}`); await stageReady(edit);
    await edit.click('#pub-conn-btn'); await imagesReady(edit, 4);
    await edit.setInputFiles('#pub-script-file', file({ ...script, content: 'void 1', plaza: { ...script.plaza, summary: '新的一版' } }));
    await edit.waitForFunction(() => document.querySelector('#pub-summary').value === '新的一版'); await imagesReady(edit, 4);
    assert.equal(await send(edit), id);
    const next = await (await fetch(`${HOME}/api/skins/${id}/download?part=script&again`)).json();
    assert.deepEqual([(await detail(id)).summary, next.content], ['新的一版', 'void 1']);
    return [page, edit];
  },
  async 站主放配套脚本() {
    const page = await visit(true); await stageReady(page);
    await fillSkin(page); await fillTheme(page);
    await page.click('#t-publish'); await imagesReady(page, 2);
    await page.click('[data-pk=duo]'); await page.waitForSelector('#pub-script', { state: 'visible' });
    const script = { type: 'script', enabled: true, name: '车站来信脚本', id: 'x', content: 'void 0', info: '', button: { enabled: false, buttons: [] }, data: {} };
    await page.setInputFiles('#pub-script-file', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(script)) });
    await imagesReady(page, 2);
    await shot(page, '5-站主放脚本');
    const id = await send(page), made = await detail(id);
    assert.deepEqual([made.kind, made.parts.map((p) => p.part)], ['duo', ['skin', 'script']]);
    const list = await visit(false, `${HOME}?id=${id}`); await list.waitForSelector('.pack');
    assert.deepEqual(await list.locator('.pack b').allTextContents(), ['一键脚本', '蓝图皮肤']);
    await list.waitForTimeout(400); await shot(list, '6-带脚本的详情');
    return [page, list];
  }
};

(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--no-sandbox'] });
  const results = await Promise.all(Object.entries(tests).map(async ([name, run]) => {
    try { for (const page of await run()) assert.deepEqual(page.errors, []); console.log('通过', name); return true; }
    catch (error) { console.log('没过', name, '\n', error.message.slice(0, 900)); return false; }
  }));
  await browser.close();
  process.exit(results.every(Boolean) ? 0 : 1);
})();
