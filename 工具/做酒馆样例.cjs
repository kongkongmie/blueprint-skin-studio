// 从一个跑着的 SillyTavern 里取出页面骨架和样式，存成工坊预览用的样例页。酒馆出新版时重跑。
// 需要 playwright 和 Chrome；酒馆请用全新的数据目录，别用自己平时那份：
//   node server.js --port 8000 --dataRoot /tmp/st-data --browserLaunchEnabled false
//   node 工具/做酒馆样例.cjs http://127.0.0.1:8000/ 1.19.0
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const { mkdirSync, writeFileSync } = require('node:fs');
const { basename, join } = require('node:path');

const [, , ST = 'http://127.0.0.1:8000/', VERSION] = process.argv;
if (!VERSION) throw new Error('请写上酒馆版本号，例如 1.19.0');
const OUT = join(__dirname, '../src/预览/样例/酒馆');
const FONTS = ['fa-solid-900.woff2', 'NotoSans-Regular.woff2'];   // 其余字重和字体用不上，不搬
const SOURCE = `取自 SillyTavern ${VERSION}（AGPL-3.0），https://github.com/SillyTavern/SillyTavern/tree/${VERSION}`;

const get = async (url) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response;
};

// 展开 @import；字体换成占位（构建时再内嵌），小图标内嵌，别的外部资源去掉
async function flatten(url) {
  let css = await (await get(url)).text();
  for (const [rule, path] of css.matchAll(/@import\s+(?:url\()?["']?([^"')]+)["']?\)?\s*;/g)) {
    css = css.replace(rule, () => '');
    css = await flatten(new URL(path, url).href) + css;
  }
  for (const [call, path] of css.matchAll(/url\(\s*["']?((?!data:|#)[^"')]+)["']?\s*\)/g)) {
    const file = basename(path.split(/[?#]/)[0]);
    let value = 'none';
    if (FONTS.includes(file)) {
      writeFileSync(join(OUT, file), Buffer.from(await (await get(new URL(path, url))).arrayBuffer()));
      value = `url(字体:${file})`;
    } else if (file.endsWith('.svg') && !/^https?:/.test(path)) {
      value = `url("data:image/svg+xml,${encodeURIComponent(await (await get(new URL(path, url))).text())}")`;
    }
    css = css.replaceAll(call, value);
  }
  return css.replace(/@font-face\s*\{[^}]*\}/g, (rule) => {
    const font = rule.match(/url\(字体:[^)]+\)/);
    return font ? rule.replace(/src:[^;}]+/g, `src:${font[0]} format("woff2")`) : '';
  });
}

(async () => {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-proxy-server'] });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  await page.goto(ST);
  await page.waitForSelector('#extensionsMenuButton', { state: 'attached', timeout: 30000 });
  await page.waitForTimeout(2000);
  const { html, sheets } = await page.evaluate(() => {
    const pick = (selector) => document.querySelector(selector).cloneNode(true);
    const holder = pick('#top-settings-holder'), sheld = pick('#sheld'), message = pick('#message_template .mes');
    holder.querySelectorAll('.drawer-content').forEach((drawer) => drawer.replaceChildren());
    sheld.querySelector('#chat').replaceChildren();
    // 没连模型的酒馆会藏起发送键；样例要的是平时聊天的样子
    const input = sheld.querySelector('#send_textarea');
    sheld.querySelector('#send_form').classList.remove('no-connection');
    sheld.querySelector('#send_but').classList.remove('displayNone');
    input.placeholder = input.getAttribute('connected_text');
    holder.querySelector('#API-status-top').className = 'drawer-icon fa-solid fa-plug fa-fw closedIcon';
    message.querySelectorAll('img').forEach((image) => image.removeAttribute('src'));
    const template = document.createElement('template');
    template.id = 'sample-message';
    template.content.append(message);
    const parts = [pick('#bg1'), pick('#top-bar'), holder, sheld, template];
    parts[0].removeAttribute('style');
    return {
      html: `<body class="${document.body.className}">\n${parts.map((part) => part.outerHTML).join('\n')}\n</body>`
        .replace(/ data-i18n="[^"]*"/g, '').replace(/[ \t]+$/gm, '').replace(/\n{2,}/g, '\n'),
      sheets: [...document.querySelectorAll('link[rel=stylesheet]')].map((link) => link.href).filter((href) => !/third-party|css\/user\.css|brands|cropper|bright/.test(href)),
    };
  });
  await browser.close();
  const styles = await Promise.all(sheets.map(flatten));
  writeFileSync(join(OUT, '酒馆页.html'), `<!-- ${SOURCE} -->\n${html}\n`);
  writeFileSync(join(OUT, '酒馆样式.css'), `/* ${SOURCE} */\n${styles.join('\n').replace(/\r\n/g, '\n').trimEnd()}\n`);
  console.log(`已更新 ${OUT}：${sheets.length} 份样式，正文 ${html.length} 字`);
})().catch((error) => { console.error(error); process.exit(1); });
