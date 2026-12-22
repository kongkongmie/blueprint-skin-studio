// 把真主脑的首页和样式抄进预览。蓝图首页改版后重跑一次：
//   PLAYWRIGHT=… CHROME=… node 工具/抄主脑.cjs <蓝图仓库>/蓝图_工具/假酒馆/lab.cjs "<蓝图预设.json>"
// lab.cjs 是蓝图的「假酒馆」，用法见它旁边的 说明.md。
const { writeFileSync } = require('node:fs');
const { join, resolve } = require('node:path');

const [, , lab, preset] = process.argv;
const OUT = join(__dirname, '../src/预览/样例/蓝图真件');

(async () => {
  const { b: browser, p: page } = await require(resolve(lab)).launch({ preset, skin: 'kongming', mode: 'day', width: 430, height: 900 });
  await page.evaluate(() => window.__FRUIT_HEART_MAIN__.open('overview'));
  await page.waitForTimeout(1500);
  const { html, css, version } = await page.evaluate(() => {
    const panel = document.getElementById('fruit-heart-v6').cloneNode(true);
    panel.removeAttribute('style');
    return {
      html: panel.outerHTML,
      version: panel.textContent.match(/v\d{8}(\.\d+)?/)?.[0],
      css: [...document.querySelectorAll('head > style')].filter((style) => style.id && style.textContent.trim())
        .map((style) => `/* ${style.id} */\n${style.textContent.trim()}\n`).join('\n'),
    };
  });
  await browser.close();
  writeFileSync(join(OUT, '主脑面板.html'), html);
  writeFileSync(join(OUT, '主脑宿主.css'), css);
  console.log(`已抄主脑 ${version}：页面 ${html.length} 字，样式 ${css.length} 字`);
})();
