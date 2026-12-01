// « Benny Rampage »: the paintings of the run's endings (owner's picks of 1 Dec. 2026: fall 1A, water 2B, scenery 3C, creature 4C,
// trap 5A, end screen 6B), from the production sheets checked against the game's sprites (their colours brought back onto the
// evolved Dragon's and Benny's own, see output/imagegen/rampage-fins-v2/production/decoupage.md). Node built-ins plus an installed
// Playwright, which does the pixel work in a page (like scripts/prepare-benny-run-cave.mjs).
//
//   PLAYWRIGHT_MODULE=<installed playwright module> node scripts/prepare-benny-run-endings.mjs [--sources <folder>]
//
// The sources (default output/imagegen/rampage-fins-v2/production, ignored by Git):
// - fond-<scene>.png: the four backgrounds (1024 × 1536), reduced to 720 × 1080;
// - poses-<ending>.png: sheets of drawings on pure white. Each is cut out of its white (flood fill from the border, then white
//   pockets shut in by a drawing), split into its separate drawings (top row first, each row left to right), and each drawing
//   is laid in one atlas per ending at one same scale: `UNIT` px for the height of Benny sitting (the Dragon sitting is three
//   times as tall). Codex does not keep one scale from one drawing to the next, so each drawing's height in those units is
//   measured on the sheet with the sheet's own scale for each character (`ppu`, sheet pixels per unit, read on the sheet);
// - ecran-cadre.png, ecran-elements.png and poses-duo.png: the end card's stone tablet and its pieces, one small file each.
// src/config/bennyRunEndings.json gets every frame's place (x, y, width, height in the atlas) and its height in units.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const argument = name => { const at = process.argv.indexOf(name); return at > 0 ? process.argv[at + 1] : undefined; };
const SOURCES = argument('--sources') ?? 'output/imagegen/rampage-fins-v2/production';
const TARGET = 'public/assets/benny-run', CONFIG = 'src/config/bennyRunEndings.json';
/** Atlas pixels for one unit (Benny sitting's height). */
const UNIT = 120;
/** The backgrounds' size in the game, and the WebP qualities. */
const BACKDROP = {width: 720, height: 1080}, QUALITY = .84, BACKDROP_QUALITY = .8;

/**
 * The sheets: each drawing in the order found (null: a stray piece left out), its name, and whose scale it takes (`b` Benny,
 * `d` the Dragon, or both together on one drawing, which then takes the Dragon's). `ppu`: sheet pixels per unit for each,
 * read on the sheet (Benny sitting, or the Dragon sitting / flying with a Benny on her back for scale).
 */
export const SHEETS = {
  chute: {sheet: 'poses-chute.png', ppu: {b: 255, d: 100}, drawings: [
    ['benny-fall-1', 'b'], ['benny-fall-2', 'b'], ['dragon-dive', 'd'], ['dragon-brake', 'd'], null,
    ['fly-land', 'd'], ['fly-up', 'd'], ['fly-down', 'd'], ['fly-glide', 'd']]},
  eau: {sheet: 'poses-eau.png', ppu: {b: 370, d: 152}, drawings: [
    // (The Dragon patting Benny in the water is left out: on that drawing Benny sits at the Dragon's feet, not in the river.)
    ['benny-wet', 'b'], null, ['dragon-blow', 'd'], ['benny-puff', 'b'], ['benny-puff-sulk', 'b'], ['dragon-laugh', 'd']]},
  decor: {sheet: 'poses-decor.png', ppu: {b: 350, d: 150}, drawings: [
    ['benny-flat', 'b'], ['benny-dazed', 'b'], ['dragon-land', 'd'], ['dragon-hold-flat', 'd'], ['dragon-hold-round', 'd'], ['dragon-sit', 'd']]},
  creature: {sheet: 'poses-creature.png', ppu: {b: 324, d: 143}, drawings: [
    ['benny-startled', 'b'], ['benny-laugh-1', 'b'], ['benny-laugh-2', 'b'], ['dragon-pick', 'd'], ['dragon-coin', 'd'], ['dragon-takeoff', 'd']]},
  piege: {sheet: 'poses-piege.png', ppu: {b: 264, d: 125}, drawings: [
    ['benny-stop', 'b'], ['dragon-run', 'd'], ['dragon-blow', 'd'], ['benny-soot', 'b'], ['benny-soot-blink', 'b'], ['benny-cough', 'b'],
    ['fly-up', 'd'], ['fly-down', 'd']]},
};
/** The end card's pieces: the tablet (its fixed top, sides and bottom as shares of its height and width, for a CSS border-image
 *  whose middle stretches), and the sheet of elements: seal, (the refused pair: left out), plate, green and grey buttons, the
 *  three icons (one blot, cut in thirds). Sizes: the widths they are kept at (px). */
const CARD = {width: 640, slice: {top: .2, side: .1, bottom: .09}};
const ELEMENTS = [['sceau', 260], null, ['plaque', 420], ['vert', 420], ['gris', 300], ['icones', 330]];
const ICONS = ['drapeau', 'piece', 'sablier'];
const DUO_HEIGHT = 460;

const base64 = file => readFileSync(`${SOURCES}/${file}`).toString('base64');
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch();
const config = {unit: UNIT, endings: {}, backdrops: {}, card: {}};
const written = {};
try {
  const page = await browser.newPage();
  // The page's tools: decode, cut out, find the drawings, encode.
  await page.evaluate(() => {
    const w = /** @type {any} */ (window);
    w.decode = async png => { const bytes = Uint8Array.from(atob(png), ch => ch.charCodeAt(0));
      return createImageBitmap(new Blob([bytes], {type: 'image/png'}), {premultiplyAlpha: 'none', colorSpaceConversion: 'none'}); };
    w.pixelsOf = bitmap => { const c = new OffscreenCanvas(bitmap.width, bitmap.height), k = c.getContext('2d'); k.drawImage(bitmap, 0, 0); return k.getImageData(0, 0, bitmap.width, bitmap.height); };
    // The white around the drawings (and white pockets of 250 px or more shut in by one): transparent; the rim keeps a soft edge.
    w.cutOut = data => { const {width, height, data: px} = data, n = width * height, gone = new Uint8Array(n), stack = [];
      const light = i => Math.min(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) >= 200 && Math.max(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) - Math.min(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) <= 26;
      const seed = i => { if (!gone[i] && light(i)) { gone[i] = 1; stack.push(i); } };
      for (let x = 0; x < width; x++) { seed(x); seed((height - 1) * width + x); }
      for (let y = 0; y < height; y++) { seed(y * width); seed(y * width + width - 1); }
      while (stack.length) { const i = stack.pop(), x = i % width; if (x) seed(i - 1); if (x < width - 1) seed(i + 1); if (i >= width) seed(i - width); if (i < n - width) seed(i + width); }
      const white = i => !gone[i] && Math.min(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) >= 247 && Math.max(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) - Math.min(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) <= 5;
      const seen = new Uint8Array(n);
      for (let s = 0; s < n; s++) { if (seen[s] || !white(s)) continue; const pocket = [s]; seen[s] = 1;
        for (let k = 0; k < pocket.length; k++) { const i = pocket[k], x = i % width;
          for (const j of [i - width, i + width, x ? i - 1 : -1, x < width - 1 ? i + 1 : -1]) if (j >= 0 && j < n && !seen[j] && white(j)) { seen[j] = 1; pocket.push(j); } }
        if (pocket.length >= 250) for (const i of pocket) gone[i] = 1; }
      for (let i = 0; i < n; i++) { if (gone[i]) { px[i * 4 + 3] = 0; continue; }
        const x = i % width, rim = (x && gone[i - 1]) || (x < width - 1 && gone[i + 1]) || (i >= width && gone[i - width]) || (i < n - width && gone[i + width]);
        if (rim) { const m = Math.min(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]); px[i * 4 + 3] = Math.max(0, Math.min(255, Math.round((255 - m) * 255 / 70))); } }
      return data; };
    // The separate drawings (8-connected blots of visible pixels; specks under 4 % of the biggest dropped), top row first.
    w.drawings = data => { const {width, height, data: px} = data, label = new Int32Array(width * height).fill(-1), found = [];
      for (let s = 0; s < width * height; s++) { if (label[s] >= 0 || px[s * 4 + 3] < 24) continue;
        const id = found.length, stack = [s]; label[s] = id; let x0 = width, y0 = height, x1 = 0, y1 = 0, count = 0;
        while (stack.length) { const i = stack.pop(), x = i % width, y = (i - x) / width; count++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy, j = ny * width + nx;
            if (nx >= 0 && ny >= 0 && nx < width && ny < height && label[j] < 0 && px[j * 4 + 3] >= 24) { label[j] = id; stack.push(j); } } }
        found.push({id, x0, y0, x1, y1, count}); }
      const biggest = Math.max(...found.map(b => b.count)), kept = found.filter(b => b.count >= biggest * .04);
      const rows = []; for (const b of [...kept].sort((a, b) => (a.y0 + a.y1) - (b.y0 + b.y1))) {
        const mid = (b.y0 + b.y1) / 2, row = rows.at(-1); if (row && Math.abs(mid - row.mid) < height / 4) row.list.push(b); else rows.push({mid, list: [b]}); }
      return {label, list: rows.flatMap(r => r.list.sort((a, b) => a.x0 - b.x0))}; };
    // One drawing alone (its pixels and its soft rim), as a canvas of its own size.
    w.alone = (data, label, b) => { const W = b.x1 - b.x0 + 5, H = b.y1 - b.y0 + 5, out = new ImageData(W, H);
      for (let y = Math.max(0, b.y0 - 2); y <= Math.min(data.height - 1, b.y1 + 2); y++) for (let x = Math.max(0, b.x0 - 2); x <= Math.min(data.width - 1, b.x1 + 2); x++) {
        const i = y * data.width + x; if (label[i] !== b.id && !(label[i] < 0 && data.data[i * 4 + 3])) continue;
        const o = ((y - b.y0 + 2) * W + (x - b.x0 + 2)) * 4; for (let k = 0; k < 4; k++) out.data[o + k] = data.data[i * 4 + k]; }
      const c = new OffscreenCanvas(W, H); c.getContext('2d').putImageData(out, 0, 0); return c; };
    w.webp = async (canvas, quality) => { const blob = await canvas.convertToBlob({type: 'image/webp', quality}), buffer = new Uint8Array(await blob.arrayBuffer()); let text = '';
      for (let i = 0; i < buffer.length; i += 0x8000) text += String.fromCharCode(...buffer.subarray(i, i + 0x8000)); return btoa(text); };
    w.scaled = (source, width, height) => { const c = new OffscreenCanvas(width, height), k = c.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(source, 0, 0, width, height); return c; };
  });

  // The backgrounds.
  for (const scene of ['chute', 'gue', 'pilier', 'prairie']) {
    const webp = await page.evaluate(async ({png, size, quality}) => { const w = /** @type {any} */ (window), b = await w.decode(png);
      return w.webp(w.scaled(b, size.width, size.height), quality); }, {png: base64(`fond-${scene}.png`), size: BACKDROP, quality: BACKDROP_QUALITY});
    const file = `fin-fond-${scene}.webp`; written[file] = Buffer.from(webp, 'base64');
    config.backdrops[scene] = {url: `assets/benny-run/${file}`, ...BACKDROP};
  }

  // The endings' atlases: shelves of drawings, each at its height in units × UNIT.
  for (const [ending, spec] of Object.entries(SHEETS)) {
    const result = await page.evaluate(async ({png, spec, unit, quality}) => {
      const w = /** @type {any} */ (window), data = w.cutOut(w.pixelsOf(await w.decode(png))), {label, list} = w.drawings(data);
      if (list.length !== spec.drawings.length) throw Error(`${spec.sheet}: ${list.length} drawings found, ${spec.drawings.length} expected`);
      const parts = [];
      list.forEach((b, k) => { const d = spec.drawings[k]; if (!d) return; const [name, who] = d, units = (b.y1 - b.y0 + 1) / spec.ppu[who], scale = units * unit / (b.y1 - b.y0 + 1);
        const pic = w.alone(data, label, b); parts.push({name, units, pic, width: Math.ceil(pic.width * scale), height: Math.ceil(pic.height * scale)}); });
      // Shelf packing, at most 2048 wide.
      const maxWidth = 2048, frames = {}; let x = 0, y = 0, shelf = 0, atlasWidth = 0;
      const place = [...parts].sort((a, b) => b.height - a.height);
      for (const p of place) { if (x + p.width > maxWidth) { x = 0; y += shelf + 2; shelf = 0; }
        p.x = x; p.y = y; x += p.width + 2; shelf = Math.max(shelf, p.height); atlasWidth = Math.max(atlasWidth, x); }
      const atlas = new OffscreenCanvas(atlasWidth, y + shelf), k = atlas.getContext('2d'); k.imageSmoothingQuality = 'high';
      for (const p of parts) { k.drawImage(p.pic, p.x, p.y, p.width, p.height); frames[p.name] = [p.x, p.y, p.width, p.height, Math.round(p.units * 1000) / 1000]; }
      return {webp: await w.webp(atlas, quality), width: atlas.width, height: atlas.height, frames};
    }, {png: base64(spec.sheet), spec, unit: UNIT, quality: QUALITY});
    const file = `fin-${ending}.webp`; written[file] = Buffer.from(result.webp, 'base64');
    config.endings[ending] = {url: `assets/benny-run/${file}`, width: result.width, height: result.height, frames: result.frames};
  }

  // The end card: the tablet (cut out, cropped to itself), its pieces, the pair.
  const card = await page.evaluate(async ({cadre, elements, duo, spec, list, icons, duoHeight, quality}) => {
    const w = /** @type {any} */ (window), out = {};
    const one = async (png, keep) => { const data = w.cutOut(w.pixelsOf(await w.decode(png))), found = w.drawings(data); return {data, ...found, keep}; };
    const c = await one(cadre), b = c.list.reduce((m, x) => (x.x1 - x.x0) * (x.y1 - x.y0) > (m.x1 - m.x0) * (m.y1 - m.y0) ? x : m), pic = w.alone(c.data, c.label, b);
    const height = Math.round(pic.height * spec.width / pic.width); out.cadre = {webp: await w.webp(w.scaled(pic, spec.width, height), quality), width: spec.width, height};
    const e = await one(elements);
    if (e.list.length !== list.length) throw Error(`ecran-elements: ${e.list.length} drawings found, ${list.length} expected`);
    for (let k = 0; k < list.length; k++) { const d = list[k]; if (!d) continue; const [name, width] = d, p = w.alone(e.data, e.label, e.list[k]), h = Math.round(p.height * width / p.width);
      if (name !== 'icones') { out[name] = {webp: await w.webp(w.scaled(p, width, h), quality), width, height: h}; continue; }
      // The three icons, side by side in one blot: cut in thirds of its width, each made square.
      for (let i = 0; i < 3; i++) { const third = p.width / 3, s = new OffscreenCanvas(Math.round(third), p.height); s.getContext('2d').drawImage(p, -i * third, 0);
        const side = Math.round(width / 3); out[icons[i]] = {webp: await w.webp(w.scaled(s, side, Math.round(p.height * side / third)), quality), width: side, height: Math.round(p.height * side / third)}; } }
    const d = await one(duo), dp = w.alone(d.data, d.label, d.list[0]), dw = Math.round(dp.width * duoHeight / dp.height);
    out.duo = {webp: await w.webp(w.scaled(dp, dw, duoHeight), quality), width: dw, height: duoHeight};
    return out;
  }, {cadre: base64('ecran-cadre.png'), elements: base64('ecran-elements.png'), duo: base64('poses-duo.png'), spec: CARD, list: ELEMENTS, icons: ICONS, duoHeight: DUO_HEIGHT, quality: QUALITY});
  for (const [name, piece] of Object.entries(card)) {
    const file = `fin-ecran-${name}.webp`; written[file] = Buffer.from(piece.webp, 'base64');
    config.card[name] = {url: `assets/benny-run/${file}`, width: piece.width, height: piece.height};
  }
  const s = CARD.slice, cadre = config.card.cadre;
  cadre.slice = {top: Math.round(cadre.height * s.top), side: Math.round(cadre.width * s.side), bottom: Math.round(cadre.height * s.bottom)};
} finally { await browser.close(); }

mkdirSync(TARGET, {recursive: true});
for (const [file, bytes] of Object.entries(written)) writeFileSync(`${TARGET}/${file}`, bytes);
writeFileSync(CONFIG, JSON.stringify(config, null, 2) + '\n');
console.log(JSON.stringify(Object.fromEntries(Object.entries(written).map(([f, b]) => [f, b.length]))));
