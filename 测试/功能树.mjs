// 功能树和 src/ 对账：每个源文件都要挂在树上，树上写的路径都要存在，拼接清单不能漏文件。
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const tree = readFileSync(join(ROOT, '功能树/功能树.md'), 'utf8').match(/```([\s\S]*?)```/)[1];
const list = readFileSync(join(SRC, '拼接顺序.txt'), 'utf8');
const problems = [];

const paths = [...tree.matchAll(/(?:外壳|共用|蓝图|酒馆|预览|导出)\/[^\s、；（）]*/g)].map((match) => match[0]);
for (const path of paths) if (!existsSync(join(SRC, path))) problems.push(`树上的路径不存在：${path}`);
for (const [, card] of tree.matchAll(/→ (\S+)/g)) if (!existsSync(join(ROOT, '功能树', `${card}.md`))) problems.push(`没有这张卡片：${card}`);

const folders = paths.filter((path) => path.endsWith('/'));
const files = readdirSync(SRC, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
  .map((entry) => relative(SRC, join(entry.parentPath, entry.name)).split(sep).join('/'))
  .filter((file) => file !== 'worker.js' && file !== '拼接顺序.txt');
for (const file of files) {
  if (!paths.includes(file) && !folders.some((folder) => file.startsWith(folder))) problems.push(`没挂到树上：${file}`);
  if (!file.startsWith('预览/样例/酒馆/') && !list.includes(file)) problems.push(`没写进 拼接顺序.txt：${file}`);
}

console.log(problems.length ? problems.join('\n') : `功能树对得上，${files.length} 个文件`);
process.exitCode = problems.length ? 1 : 0;
