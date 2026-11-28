// Yetiti's first appearance (owner, 28 November 2026, concept A « La grande tempête »). Paintings made with the image model outside
// the repository (output/imagegen/yetiti-apparition-v1/prod/, ignored):
// - storm.png and aurora.png: the storm and the aurora night, edge to edge;
// - gust.png (a gust of blizzard), burst.png (a burst of snow) and flakes.png (a 3 × 2 sheet of snowflakes) on flat magenta: white and
//   pale blue snow, unmixed from the magenta (snow's red is about its green, magenta's red is full and its green
//   empty, so 255 - red + green tells how much snow covers each pixel), so soft wisps keep their lavender and no pink fringe;
// - footprint.png (one yeti footprint in the snow) on flat magenta, keyed like the Christmas art.
// Writes the served pictures (public/assets/effects/yetiti/) and src/config/yetitiReveal.json (their sizes). Then run
// scripts/make-webp-twins.mjs.
//   node scripts/prepare-yetiti-reveal.mjs output/imagegen/yetiti-apparition-v1/prod
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {decodeRgbPng} from './prepare-rabbit-masters.mjs';
import {encodePng} from './derive-nursery-overlays.mjs';
import {keyMagenta, resize} from './prepare-noel-art.mjs';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));

const source = process.argv[2];
if (!source) throw Error('Usage: node scripts/prepare-yetiti-reveal.mjs <folder>');
const OUT = 'public/assets/effects/yetiti';
mkdirSync(OUT, {recursive: true});
const sizes = {};
const read = name => decodeRgbPng(readFileSync(`${source}/${name}.png`));
const save = (name, img) => { writeFileSync(`${OUT}/${name}.png`, encodePng(img)); sizes[name] = {width: img.width, height: img.height}; };
const fitWithin = (img, max) => { const k = Math.min(1, max / Math.max(img.width, img.height)); return k === 1 ? img : resize(img, Math.round(img.width * k), Math.round(img.height * k)); };

/** Snow over magenta (255, 0, 255): snow's red is about its green plus 10, so its share is (255 - red + green) / 245; then the magenta is taken out. */
function unmix(img) {
  const p = Buffer.from(img.pixels);
  for (let i = 0; i < p.length; i += 4) {
    const a = Math.max(0, Math.min(1, (255 - p[i] + p[i + 1]) / 245));
    if (a < .04) { p[i] = p[i + 1] = p[i + 2] = p[i + 3] = 0; continue; }
    const un = (value, back) => Math.max(0, Math.min(255, Math.round((value - (1 - a) * back) / a)));
    p[i] = un(p[i], 255); p[i + 1] = un(p[i + 1], 0); p[i + 2] = un(p[i + 2], 255); p[i + 3] = Math.round(a * 255);
  }
  return {width: img.width, height: img.height, pixels: p};
}
function box(img, level = 10, area = {x: 0, y: 0, width: img.width, height: img.height}) {
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (let y = area.y; y < area.y + area.height; y++) for (let x = area.x; x < area.x + area.width; x++)
    if (img.pixels[(y * img.width + x) * 4 + 3] > level) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return {x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1};
}
function crop(img, b) {
  const out = Buffer.alloc(b.width * b.height * 4);
  for (let y = 0; y < b.height; y++) img.pixels.copy(out, y * b.width * 4, ((b.y + y) * img.width + b.x) * 4, ((b.y + y) * img.width + b.x + b.width) * 4);
  return {width: b.width, height: b.height, pixels: out};
}
const cut = img => crop(img, box(img));

for (const name of ['storm', 'aurora']) { const img = read(name); save(name, resize(img, 1536, Math.round(img.height * 1536 / img.width))); }
save('gust', fitWithin(cut(unmix(read('gust'))), 1024));
save('burst', fitWithin(cut(unmix(read('burst'))), 900));
save('footprint', fitWithin(cut(keyMagenta(read('footprint'))), 360));
const sheet = unmix(read('flakes')), cw = Math.floor(sheet.width / 3), ch = Math.floor(sheet.height / 2);
for (let k = 0; k < 6; k++) {
  const cell = {x: (k % 3) * cw, y: Math.floor(k / 3) * ch, width: cw, height: ch};
  save(`flake-${k + 1}`, fitWithin(crop(sheet, box(sheet, 24, cell)), 96));
}
writeFileSync('src/config/yetitiReveal.json', JSON.stringify(sizes, null, 2) + '\n');
console.log(sizes);
