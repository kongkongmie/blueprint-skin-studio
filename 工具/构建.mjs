// 把 src/ 拼成 public/index.html（单个网页，用户能整份下载离线用）和 public/sample/index.html（酒馆样例页）。
//   node 工具/构建.mjs          生成
//   node 工具/构建.mjs --check  只检查 public/ 里这两页是不是最新的，不写文件
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');

const read = (file) => readFileSync(join(SRC, file), 'utf8').replace(/\r\n/g, '\n');
// 字符串要放进 <script>，里面的 </script> 会提前关掉脚本
const literal = (text) => JSON.stringify(text).replace(/<\/script/gi, '<\\/script');

// 只去掉引号外的空白，保留键的顺序（JSON.parse 会把 "10" 这种键提前）
const compactJson = (text) => { JSON.parse(text); return text.replace(/("(?:[^"\\]|\\.)*")|\s+/g, (_, string) => string ?? ''); };

function starters(lines) {
  return lines.map((line) => {
    const [key, label, note, file] = line.split(' | ');
    return `  { key: '${key}', label: '${label}', note: '${note}', pack: ${compactJson(read(file))} }`;
  }).join(',\n') + '\n';
}

export function buildStudio() {
  const list = read('拼接顺序.txt').split('\n').filter((line) => line && !line.startsWith('#'));
  let page = '';
  for (let i = 0; i < list.length; i++) {
    const [word, ...rest] = list[i].split(' ');
    if (word === '原样') page += rest.join(' ') + '\n';
    else if (word === '文本') page += `  var ${rest[0]} = ${literal(read(rest[1]))};\n`;
    else if (word === '对象') {
      const parts = rest.slice(1).map((pair) => { const at = pair.indexOf('='); return `"${pair.slice(0, at)}": ${literal(read(pair.slice(at + 1)))}`; });
      page += `  var ${rest[0]} = {${parts.join(', ')}};\n`;
    } else if (word === '示范') {
      const group = [];
      while (list[i]?.startsWith('示范 ')) group.push(list[i++].slice(3));
      i--;
      page += starters(group);
    } else {
      const text = read(list[i]);
      if (!text.endsWith('\n')) throw new Error(`${list[i]} 末尾缺换行`);
      page += text;
    }
  }
  return page.replace(/\n/g, '\r\n');
}

// 自成一页：字体也内嵌，预览框里不用再请求别的文件
export function buildSample() {
  const css = read('预览/样例/酒馆/酒馆样式.css').replace(/url\(字体:([^)]+)\)/g, (_, font) =>
    `url(data:font/woff2;base64,${readFileSync(join(SRC, '预览/样例/酒馆', font)).toString('base64')})`);
  const [source, ...body] = read('预览/样例/酒馆/酒馆页.html').split('\n');
  return `<!DOCTYPE html>\n${source}\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n`
    + `<title>酒馆样例</title>\n<style>\n${css}</style>\n</head>\n${body.join('\n')}</html>\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pages = { 'public/index.html': buildStudio(), 'public/sample/index.html': buildSample() };
  const check = process.argv.includes('--check');
  for (const [file, page] of Object.entries(pages)) {
    const path = join(ROOT, file);
    const fresh = existsSync(path) && readFileSync(path, 'utf8') === page;
    if (check && !fresh) {
      console.error(`${file} 不是最新的，请跑 node 工具/构建.mjs`);
      process.exitCode = 1;
    } else if (!check) {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, page);
      console.log(`已生成 ${file}，${(page.length / 1024).toFixed(0)} K 字`);
    } else console.log(`${file} 和 src/ 一致`);
  }
}
