// 把 src/ 拼成 public/index.html（单个网页，用户能整份下载离线用）。
//   node 工具/构建.mjs          生成
//   node 工具/构建.mjs --check  只检查 public/index.html 是不是最新的，不写文件
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const OUT = join(ROOT, 'public/index.html');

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

export function build() {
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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const page = build();
  if (process.argv.includes('--check')) {
    if (readFileSync(OUT, 'utf8') !== page) { console.error('public/index.html 不是最新的，请跑 node 工具/构建.mjs'); process.exit(1); }
    console.log('public/index.html 和 src/ 一致');
  } else {
    writeFileSync(OUT, page);
    console.log(`已生成 public/index.html，${(page.length / 1024).toFixed(0)} K 字`);
  }
}
