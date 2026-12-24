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

const themeReady = (page) => page.waitForFunction(() => { const doc = document.querySelector('#st-day').contentDocument; return doc?.querySelector('#custom-style')?.textContent && doc.querySelector('#chat .mes'); });
async function openTheme() {
  const page = await open();
  await page.click('[data-kind=theme]'); await themeReady(page);
  return page;
}
const fillSign = async (page, field, text) => { await page.click('[data-ttab=sign]'); await page.fill(field, text); };
const pickFile = async (page, button, file) => { const [picker] = await Promise.all([page.waitForEvent('filechooser'), page.click(button)]); await picker.setFiles(file); await page.waitForTimeout(400); };
const DOT = { name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') };
async function exportTheme(page) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('#t-export')]);
  return JSON.parse(readFileSync(await file.path(), 'utf8'));
}
async function importTheme(page, json) {
  await page.setInputFiles('#t-file', { name: 'theme.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(json)) });
  await page.waitForTimeout(300);
}

const tests = {
  async 在酒馆那边换过起点后蓝图这边照样能改() {
    const page = await openTheme();
    await page.click('[data-tstart=rouge]'); await page.click('[data-kind=skin]');
    await page.click('[data-starter=sujian]');
    assert.equal(await page.inputValue('#f-name'), '素笺');
    return page;
  },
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
    await pickFile(page, '#stk-local', DOT);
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
  async 酒馆皮肤调完能导出再导回来() {
    const page = await openTheme();
    for (const key of ['plain', 'mist', 'rouge', 'moss']) {
      await page.click(`[data-tstart=${key}]`);
      assert.equal(await page.locator('#theme-contrast .warn').count(), 0, key);
      for (const view of ['chat', 'settings', 'world', 'characters']) {
        await page.click(`[data-tview=${view}]`);
        await shot(page, `酒馆-${key}-${view}`);
      }
      await page.click('[data-tview=chat]');
    }
    await page.fill('[data-th="day.canvas"]', '#dde4ee');
    await fillSign(page, '#t-name', '试 */ 一下'); await fillSign(page, '#t-author', '@甲');
    const look = () => inStage(page, (doc) => ['#chat', '#chat .mes', '#send_form'].map((s) => doc.defaultView.getComputedStyle(doc.querySelector(s)).backgroundColor).join());
    await page.waitForTimeout(200);
    const before = await look();
    assert.match(before, /221, 228, 238/);
    const json = await exportTheme(page), css = json.custom_css;
    assert.match(css, /^\/\*\n原版：「晦明v42\.1」@honest_cc[^]*二改：「试 \* \/ 一下」@甲[^]*@芝士[^]*禁止用于任何商业用途/);
    assert.ok(!css.includes('hm-font-popup'));

    await page.click('#t-reset'); await importTheme(page, json);
    assert.equal(await look(), before);
    await fillSign(page, '#t-author', '乙');
    assert.match((await exportTheme(page)).custom_css, /」@甲 → 「[^」]*」@乙/);

    // 在酒馆里手改过的，改动不能丢；删掉作者声明，导出时补回
    await importTheme(page, { ...json, custom_css: css.replace('以下是二改', '手改过') });
    assert.match(await page.textContent('#toast'), /在酒馆里又改过/);
    await fillSign(page, '#t-css', '#chat{color:red}');
    assert.match((await exportTheme(page)).custom_css, /@honest_cc[^]*#chat\{color:red\}/);
    await importTheme(page, { kind: 'blueprint-skin', name: 'x' });
    assert.match(await page.textContent('#toast'), /切到「蓝图」/);
    return page;
  },
  async 酒馆皮肤能换布局图标装饰() {
    const page = await openTheme(), stage = page.frameLocator('#st-day');
    const styles = () => inStage(page, (doc) => doc.getElementById('custom-style').textContent);
    await page.click('[data-ttab=layout]');
    for (const [kind, names] of [['mes', ['chat', 'banner', 'book', 'text', 'letter']], ['top', ['pill', 'side', 'bottom']], ['send', ['float', 'pill', 'line']]]) {
      for (const name of names) {
        await page.click(`[data-lay=${kind}] [data-v=${name}]`);
        await shot(page, `布局-${kind}-${name}`);
        // 顶栏挪到哪，都得看得见、点得到
        const seen = await inStage(page, (doc) => { const box = doc.querySelector('#rightNavHolder .drawer-icon').getBoundingClientRect(); return doc.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.closest('#rightNavHolder') !== null; });
        assert.ok(seen, name);
      }
    }
    await page.click('[data-tview=characters]');
    assert.ok(await inStage(page, (doc) => doc.querySelector('#right-nav-panel').getBoundingClientRect().bottom <= doc.querySelector('#top-bar').getBoundingClientRect().top + 1), '面板盖住了底部的顶栏');
    await page.click('[data-tview=chat]');

    await page.click('[data-ttab=icons]'); await page.click('[data-istyle=duotone]');
    await stage.locator('#send_but').click();
    assert.match(await page.textContent('#theme-slot-edit b'), /发送/);
    await pickFile(page, '[data-slotpic]', DOT);
    assert.match(await styles(), /#send_but::before \{[^}]*var\(--bss-img-/);

    await page.click('[data-ttab=decor]'); await page.click('[data-deco=stamp]');
    const pick = stage.locator('#bss-pick'), from = await pick.boundingBox();
    await page.mouse.move(from.x + 40, from.y + 30); await page.mouse.down();
    await page.mouse.move(from.x + 10, from.y - 30, { steps: 4 }); await page.mouse.up();
    await page.waitForTimeout(200);
    const to = await pick.boundingBox();
    assert.ok(Math.abs(to.x - from.x + 30) < 3 && Math.abs(to.y - from.y + 60) < 3, JSON.stringify({ from, to }));
    await page.click('[data-shelf=own]'); await pickFile(page, '[data-ownpic]', DOT);
    await page.click('[data-frame=bot] [data-v=wreath]'); await page.click('[data-tex=chat] [data-v=grid]');
    await shot(page, '装饰');

    const before = await styles();
    await fillSign(page, '#t-name', '装饰试'); await fillSign(page, '#t-author', '甲');
    const json = await exportTheme(page);
    await page.waitForTimeout(400); await page.reload(); await themeReady(page);
    assert.equal(await styles(), before);
    await page.click('#t-reset'); await importTheme(page, json);
    assert.equal(await styles(), before);

    // 别人的主题上也能加，导回来不会重复叠
    await importTheme(page, { name: '别人的', main_text_color: 'rgba(1, 2, 3, 1)', custom_css: '/* 作者：丙 */\n#chat{color:red}' });
    await page.click('[data-ttab=icons]'); await page.click('[data-istyle=pixel]');
    await page.click('[data-ttab=decor]'); await page.click('[data-shelf=edge]'); await page.click('[data-deco=lace]');
    const theirs = await styles();
    await importTheme(page, await exportTheme(page));
    assert.equal(await styles(), theirs);
    return page;
  },
  async 蓝图和酒馆两边各存各的() {
    const page = await open();
    await page.fill('#f-name', '蓝图这边');
    await page.click('[data-kind=theme]'); await themeReady(page);
    await fillSign(page, '#t-name', '酒馆这边'); await page.waitForTimeout(400);
    await page.click('#t-undo'); await page.click('#t-undo');
    assert.equal(await page.getAttribute('.app', 'data-kind'), 'skin');   // 再往前撤就是蓝图那边的改动
    await page.fill('#f-name', '蓝图又改'); await page.click('[data-kind=theme]'); await themeReady(page);
    await fillSign(page, '#t-name', '酒馆又改'); await page.waitForTimeout(400);
    await page.reload(); await themeReady(page);
    assert.equal(await page.inputValue('#t-name'), '酒馆又改');
    await page.click('[data-kind=skin]');
    await page.waitForFunction(() => document.querySelector('#st-day').contentDocument?.querySelector('.fh-skin-credit'));
    assert.equal(await page.inputValue('#f-name'), '蓝图又改');
    assert.match(await sentinel(page), /零串色/);
    return page;
  },
  async 手机上打开工坊() {
    const page = await open(home, { width: 390, height: 800 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    await page.locator('#stage').scrollIntoViewIfNeeded();
    await shot(page, '工坊-手机');
    await page.click('[data-kind=theme]'); await themeReady(page);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    await shot(page, '工坊-手机-酒馆');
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
