// 从开源图标包里挑一批，做成工坊用的图标库。想加图标：把名字写进下面的单子，重跑一次。
//   在任意空目录 npm i @phosphor-icons/core pixelarticons，然后
//   node 工具/做图标库.mjs <那个目录>/node_modules
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../src/酒馆/图标库.json');
const [, , modules] = process.argv;
const PHOSPHOR = `sliders-horizontal plugs-connected text-aa book-open user-gear image puzzle-piece smiley address-book list magic-wand paper-plane-tilt stop-circle arrow-right mask-happy pencil-simple dots-three caret-left caret-right
heart heart-straight star star-four sparkle moon moon-stars sun sun-horizon cloud cloud-moon snowflake drop fire lightning rainbow wind waves flower flower-tulip flower-lotus leaf plant tree clover cactus butterfly bird cat dog rabbit fish paw-print horse ghost skull
planet shooting-star meteor rocket compass anchor sailboat mountains campfire house castle-turret lamp coffee tea-bag wine martini cookie cake ice-cream cherries orange-slice crown crown-simple diamond sword shield key lock-key eye eyeglasses
feather pen-nib paint-brush palette camera film-strip music-note music-notes vinyl-record headphones gift envelope envelope-simple mailbox chat-circle chat-teardrop chats quotes book book-bookmark books notebook scroll bookmark-simple calendar-heart clock hourglass bell megaphone
globe map-trifold map-pin flag tag ticket gear gear-six wrench toolbox plug cpu robot game-controller dice-five club spade hand-heart user user-circle users identification-card mask-sad umbrella handbag high-heel dress asterisk infinity dots-nine squares-four faders text-t images arrow-up paper-plane hand-waving`.split(/\s+/);
// 像素图标的名字和上面不一样，左边是上面的名字
const PIXEL = { 'sliders-horizontal': 'sliders', 'plugs-connected': 'plug', 'text-aa': 'text-start-t', 'book-open': 'book-open', 'user-gear': 'user', image: 'image', 'puzzle-piece': 'blocks', smiley: 'smile', 'address-book': 'contact', list: 'menu', 'magic-wand': 'sparkles',
  'paper-plane-tilt': 'send', 'stop-circle': 'cancel', 'arrow-right': 'arrow-right', 'mask-happy': 'laugh', 'pencil-simple': 'pencil', 'dots-three': 'more-horizontal', 'caret-left': 'chevron-left', 'caret-right': 'chevron-right',
  heart: 'heart', star: 'star', moon: 'moon', sun: 'sun', cloud: 'cloud', 'cloud-moon': 'cloud-moon', fire: 'fire', lightning: 'zap', leaf: 'leaf', fish: 'fish', dog: 'dog', snowflake: 'snowflake', skull: 'skull', house: 'home', coffee: 'coffee', gift: 'gift', envelope: 'mail', bell: 'bell', key: 'key', eye: 'eye', camera: 'camera', 'music-note': 'music',
  book: 'library', 'bookmark-simple': 'bookmark', clock: 'clock', flag: 'flag', gear: 'settings-cog', users: 'users', 'game-controller': 'gamepad', crown: 'crown', sword: 'sword', diamond: 'diamond-gem', feather: 'feather', cake: 'cake', tree: 'tree', headphones: 'headphone', chats: 'message' };

const inner = (file) => readFileSync(file, 'utf8').replace(/^[^]*?<svg[^>]*>|<\/svg>\s*$/g, '').replace(/>\s+</g, '><').trim();
const library = {};
for (const style of ['thin', 'regular', 'duotone', 'fill']) {
  library[style] = { box: 256, icons: Object.fromEntries(PHOSPHOR.map((name) => [name, inner(join(modules, '@phosphor-icons/core/assets', style, `${name}${style === 'regular' ? '' : `-${style}`}.svg`))])) };
}
library.pixel = { box: 24, icons: {} };
for (const [name, from] of Object.entries(PIXEL)) {
  const file = join(modules, 'pixelarticons/svg', `${from}.svg`);
  if (existsSync(file)) library.pixel.icons[name] = inner(file); else console.log('像素图标里没有', name, from);
}
writeFileSync(OUT, `${JSON.stringify(library)}\n`);
console.log(Object.entries(library).map(([style, set]) => `${style} ${Object.keys(set.icons).length} 个`).join('，'));
