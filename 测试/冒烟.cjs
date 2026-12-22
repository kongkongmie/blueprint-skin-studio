// 打开构建好的工坊，把常用的路走一遍。需要 playwright 和 Chrome：
//   PLAYWRIGHT=<playwright 目录> CHROME=<chrome 路径> node 测试/冒烟.cjs [截图目录]
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const assert = require('node:assert');
const { existsSync, readFileSync } = require('node:fs');
const { createServer } = require('node:http');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');

const PUBLIC = join(__dirname, '../public');
const shots = process.argv[2];
const server = createServer((req, res) => {
  const path = req.url.split('?')[0];
  const file = join(PUBLIC, path === '/' ? 'index.html' : path);
  if (!existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(readFileSync(file));
});

let browser, home;
async function open(url = home, viewport = { width: 1500, height: 950 }) {
  const context = await browser.newContext({ viewport, acceptDownloads: true });
  await context.addInitScript(() => localStorage.setItem('bp-skin-studio-guide-seen-v1', '1'));
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', (error) => page.errors.push(error.message));
  await page.goto(url);
  await page.waitForFunction(() => document.querySelector('#st-day').contentDocument?.querySelector('.fh-stk-layer,.fh-skin-credit'));
  return page;
}
const inStage = (page, fn, arg) => page.locator('#st-day').evaluate((frame, [code, value]) => new Function('doc', 'arg', `return (${code})(doc, arg)`)(frame.contentDocument, value), [fn.toString(), arg]);
const shot = (page, name) => shots && page.screenshot({ path: join(shots, `${name}.png`) });
const sentinel = async (page) => { await page.waitForTimeout(500); return page.textContent('#sentinel'); };

const tests = {
  async 酒馆样例里四套示范都不串色() {
    const page = await open();
    assert.equal(await page.getAttribute('#stage', 'data-scene'), 'tavern');
    for (const key of ['kongming', 'tide', 'scrapbook', 'sujian']) {
      await page.click(`[data-starter=${key}]`);
      for (const view of ['panel', 'chat']) {
        await page.click(`[data-view=${view}]`);
        assert.match(await sentinel(page), /零串色/, key);
        assert.equal(await inStage(page, (doc) => doc.defaultView.getComputedStyle(doc.querySelector('#fruit-heart-v6')).display !== 'none'), view === 'panel');
        await shot(page, `样例-${key}-${view}`);
      }
      assert.equal(await inStage(page, (doc) => [...doc.querySelectorAll('.mes_text iframe')].filter((frame) => frame.offsetHeight < 40).length), 0, key);
    }
    return page;
  },
  async 样例的手机电脑和日夜同屏() {
    const page = await open();
    assert.equal(await inStage(page, (doc) => doc.defaultView.innerWidth), 390);
    await page.click('[data-size=desk]'); await page.click('[data-sm=both]');
    assert.equal(await inStage(page, (doc) => doc.defaultView.innerWidth), 1280);
    await page.click('[data-view=chat]');
    await inStage(page, (doc) => { doc.getElementById('chat').scrollTop = 300; });
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#st-night').evaluate((frame) => frame.contentDocument.getElementById('chat').scrollTop), 300);
    await shot(page, '样例-电脑-日夜同屏');
    return page;
  },
  async 主脑能翻页能关掉() {
    const page = await open();
    const stage = page.frameLocator('#st-day');
    await stage.locator('.fh-nav-item[data-nav=settings]').click();
    assert.match(await stage.locator('.fh-page-head h2').textContent(), /综合设置/);
    await stage.locator('.fh-close').click();
    assert.equal(await stage.locator('#fruit-heart-v6').isVisible(), false);
    return page;
  },
  async 贴纸能贴能拖() {
    const page = await open();
    await page.click('[data-view=chat]'); await page.click('[data-tab=f]');
    assert.equal(await page.locator('#view-seg .on').getAttribute('data-view'), 'panel');
    const [picker] = await Promise.all([page.waitForEvent('filechooser'), page.click('#stk-local')]);
    await picker.setFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') });
    const sticker = page.frameLocator('#st-day').locator('.fh-stk');
    await sticker.waitFor();
    const from = await sticker.boundingBox();
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2); await page.mouse.down();
    await page.mouse.move(from.x + from.width / 2 + 60, from.y + from.height / 2 + 80, { steps: 4 }); await page.mouse.up();
    await page.waitForTimeout(400);
    const to = await sticker.boundingBox();
    assert.ok(Math.abs(to.x - from.x - 60) < 3 && Math.abs(to.y - from.y - 80) < 3, JSON.stringify({ from, to }));
    return page;
  },
  async 只做一块时只剩那一块() {
    const page = await open();
    await page.click('[data-part=module]');
    const seen = await inStage(page, (doc) => [...doc.querySelectorAll('#fruit-heart-v6,.mes_text iframe,.bpa-host,.btl,.custom-meow-fm-ghost')].filter((e) => doc.defaultView.getComputedStyle(e).display !== 'none').length);
    assert.equal(seen, 1);
    return page;
  },
  async 蓝图收的能导出_不收的拦下() {
    const page = await open();
    await page.click('[data-starter=sujian]'); await page.fill('#f-author', '测试');
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('#b-export')]);
    const pack = JSON.parse(readFileSync(await file.path(), 'utf8'));
    assert.equal(pack.kind, 'blueprint-skin');
    assert.equal(pack.credits.at(-1).name, '素笺');
    await page.click('[data-tab=e]'); await page.click('[data-slot=panel]');
    await page.fill('#f-css', '.fh-btn{animation:x 1s infinite}');
    await page.waitForTimeout(400); await page.click('#b-export');
    assert.match(await page.textContent('#toast'), /蓝图会拒收.*无限循环/);
    return page;
  },
  async 分享长图能出图() {
    const page = await open();
    await page.click('#b-stage-share');
    await page.waitForFunction(() => { const image = document.querySelector('#share-img'); return !image.hidden && image.naturalWidth > 0; }, null, { timeout: 50000 });
    return page;
  },
  async 简化预览和离线版() {
    const page = await open();
    await page.click('[data-scene=simple]');
    await page.waitForFunction(() => document.querySelector('#st-day').contentDocument?.querySelector('.fh-skin-credit') && document.querySelector('#st-day').contentDocument.querySelector('.wrap'));
    assert.match(await sentinel(page), /零串色/);
    const offline = await open(pathToFileURL(join(PUBLIC, 'index.html')).href);
    assert.equal(await offline.getAttribute('#stage', 'data-scene'), 'simple');
    assert.deepEqual(offline.errors, []);
    return page;
  },
  async 手机上打开工坊() {
    const page = await open(home, { width: 390, height: 800 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    await page.locator('#stage').scrollIntoViewIfNeeded();
    await shot(page, '工坊-手机');
    return page;
  },
};

(async () => {
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  home = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-proxy-server'] });
  const queue = Object.entries(tests);
  let failed = 0;
  await Promise.all([1, 2, 3].map(async () => {
    while (queue.length) {
      const [name, test] = queue.shift();
      try {
        const page = await test();
        assert.deepEqual(page.errors, []);
        await page.context().close();
        console.log('✓', name);
      } catch (error) { failed++; console.log('✗', name, '\n ', error.message.split('\n').slice(0, 6).join('\n  ')); }
    }
  }));
  await browser.close(); server.close();
  process.exitCode = failed ? 1 : 0;
})();
