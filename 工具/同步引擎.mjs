// 把蓝图仓库打包好的皮肤内核搬进工坊。引擎只在蓝图里改，工坊这份是生成物。
//   node 工具/同步引擎.mjs <蓝图仓库>/src/模块/skins/5c1a.js
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TARGET = join(dirname(fileURLToPath(import.meta.url)), '../src/蓝图/引擎/皮肤内核.js');
const STAMP = /\n\/\* bp-skin-core sha256:([a-f0-9]{64}) \*\/\n$/;

function checkedCore(file) {
  const text = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const stamp = text.match(STAMP);
  const sha = createHash('sha256').update(text.slice(0, stamp?.index)).digest('hex');
  if (sha !== stamp?.[1]) throw new Error(`${file} 和末尾的摘要对不上：它被手改过，或者不是蓝图打包出来的 5c1a.js`);
  return { text, sha };
}

const source = process.argv[2];
if (!source) {
  console.log('工坊引擎完好，sha256 ' + checkedCore(TARGET).sha);
} else {
  const { text, sha } = checkedCore(source);
  writeFileSync(TARGET, text);
  console.log(`已同步，sha256 ${sha}。接着跑 node 工具/构建.mjs`);
}
