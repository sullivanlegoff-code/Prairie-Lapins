// « Benny Rampage »: the Dragon's cave where each run starts (owner, 1 Dec. 2026, cave B: « Je veux que quand on lance le jeu on
// voit benny dans la grotte du dragon »). The approved painting (1024 × 1536) keeps its middle band (10 % to 90 % of its width, where
// all that matters lies), reduced to 1248 px high and encoded in WebP with an installed Playwright (like prepare-benny-run-decor.mjs).
//
//   PLAYWRIGHT_MODULE=<installed playwright module> node scripts/prepare-benny-run-cave.mjs [--source <png>]
//
// The source defaults to output/imagegen/rampage-grotte-v1/production/grotte-B-prod.png (ignored by Git). The sizes and the useful
// points of the result are in src/ui/bennyRunCave.ts (CAVE): keep them equal if the painting or the crop changes.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const argument = name => { const at = process.argv.indexOf(name); return at > 0 ? process.argv[at + 1] : undefined; };
const SOURCE = argument('--source') ?? 'output/imagegen/rampage-grotte-v1/production/grotte-B-prod.png';
const TARGET = 'public/assets/benny-run/grotte.webp';
/** The band of the painting kept (shares of its width), the height of the result (px) and its WebP quality. */
const BAND = [.1, .9], HEIGHT = 1248, QUALITY = .82;

const png = readFileSync(SOURCE), sourceWidth = png.readUInt32BE(16), sourceHeight = png.readUInt32BE(20);
const sx = Math.round(sourceWidth * BAND[0]), sw = Math.round(sourceWidth * BAND[1]) - sx;
const width = Math.round(sw * HEIGHT / sourceHeight);
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const webp = await page.evaluate(async ({png, sx, sw, width, height, quality}) => {
    const bytes = Uint8Array.from(atob(png), char => char.charCodeAt(0)), bitmap = await createImageBitmap(new Blob([bytes], {type: 'image/png'}));
    const canvas = new OffscreenCanvas(width, height), k = canvas.getContext('2d'); k.imageSmoothingQuality = 'high';
    k.drawImage(bitmap, sx, 0, sw, bitmap.height, 0, 0, width, height);
    const blob = await canvas.convertToBlob({type: 'image/webp', quality}), buffer = new Uint8Array(await blob.arrayBuffer()); let text = '';
    for (let i = 0; i < buffer.length; i += 0x8000) text += String.fromCharCode(...buffer.subarray(i, i + 0x8000));
    return btoa(text);
  }, {png: png.toString('base64'), sx, sw, width, height: HEIGHT, quality: QUALITY});
  const bytes = Buffer.from(webp, 'base64');
  mkdirSync('public/assets/benny-run', {recursive: true}); writeFileSync(TARGET, bytes);
  console.log(JSON.stringify({file: TARGET, width, height: HEIGHT, bytes: bytes.length, crop: {x: sx, width: sw, of: [sourceWidth, sourceHeight]}}));
} finally { await browser.close(); }
