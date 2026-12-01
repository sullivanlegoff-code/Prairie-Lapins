import ENDINGS from '../config/bennyRunEndings.json';
import {ENDING_ART, endingFrame, type EndingFx, type EndingKind, type EndingPoint, type EndingShot, type EndingSprite} from './bennyRunEnding';

/**
 * The paintings of the run's endings and how a shot of bennyRunEnding.ts is painted. To spare the iPhone's memory nothing is
 * loaded with the run: an ending's backdrop and atlases are asked for when the run ends (or as Benny falls, 0.7 s before), and let
 * go when the screen closes or a new run starts.
 */

/** The screen's unit (px): the height of Benny sitting; the Dragon sitting is three. */
export const endingUnit = (width: number, height: number) => Math.min(height * .1, width * .26);

/** Draws an ember or a coin of the run (from the run's own atlases), its middle at x, y, `side` px; false if it could not (its atlas
 *  is not there): a plain shape is drawn instead. */
export interface EndingExtras {
  ember?(c: CanvasRenderingContext2D, x: number, y: number, side: number, k: number): boolean;
  coin?(c: CanvasRenderingContext2D, x: number, y: number, side: number, k: number): boolean;
}

interface Picture {image: HTMLImageElement; ready: boolean; failed: boolean}

export class EndingArt {
  private pictures = new Map<string, Picture>();
  constructor(private readonly base: string) {}
  private picture(url: string): Picture {
    let p = this.pictures.get(url);
    if (!p) {
      const image = new Image(); image.decoding = 'async'; p = {image, ready: false, failed: false}; const q = p;
      image.onload = () => { void (image.decode?.() ?? Promise.resolve()).catch(() => undefined).then(() => { q.ready = true; }); };
      image.onerror = () => { q.failed = true; };
      image.src = `${this.base}${url}`; this.pictures.set(url, p);
    }
    return p;
  }
  private urls(kind: EndingKind): string[] {
    const art = ENDING_ART[kind];
    return [ENDINGS.backdrops[art.backdrop].url, ...art.sheets.map(s => ENDINGS.endings[s].url)];
  }
  /** Asks for an ending's paintings (once). */
  load(kind: EndingKind): void { for (const url of this.urls(kind)) this.picture(url); }
  /** The end card's pieces (small): asked for with the ending, so that the card shows them at once. */
  loadCard(): void { for (const piece of Object.values(ENDINGS.card)) this.picture(piece.url); }
  ready(kind: EndingKind): boolean { return this.urls(kind).every(u => this.pictures.get(u)?.ready); }
  failed(kind: EndingKind): boolean { return this.urls(kind).some(u => this.pictures.get(u)?.failed); }
  /** Lets every picture go (the screen closes, a run starts). */
  release(): void { for (const p of this.pictures.values()) { p.image.onload = null; p.image.onerror = null; p.image.removeAttribute('src'); } this.pictures.clear(); }

  /** Paints the shot over what is already on the canvas (the frozen run). */
  paint(c: CanvasRenderingContext2D, shot: EndingShot, width: number, height: number, extras: EndingExtras = {}, hint = 'Touche l’écran pour passer'): void {
    const art = ENDING_ART[shot.kind], unit = endingUnit(width, height);
    // The backdrop covers the screen; the fall's is taller than it (its top first, then the camera goes down it).
    const back = this.pictures.get(ENDINGS.backdrops[art.backdrop].url);
    if (back?.ready && shot.backdrop > 0) {
      const W = back.image.naturalWidth, H = back.image.naturalHeight, tall = shot.kind === 'chute' ? 1.25 : 1;
      const s = Math.max(width / W, height * tall / H), w = W * s, h = H * s;
      const y = shot.kind === 'chute' ? -shot.pan * height : (height - h) / 2;
      c.save(); c.globalAlpha = shot.backdrop; c.drawImage(back.image, (width - w) / 2, y, w, h); c.restore();
    }
    const boxes = shot.sprites.map(s => this.box(s, width, height, unit));
    const at = (p: EndingPoint): {x: number; y: number} => 'sprite' in p ? this.point(boxes[p.sprite], p.fx, p.fy) : {x: p.x * width, y: p.y * height};
    // Effects behind the paintings first (wind, ripples, dust on the ground), then the paintings, then the rest.
    const behind = new Set<EndingFx['kind']>(['wind', 'ripples', 'dust', 'burst']);
    for (const f of shot.fx) if (behind.has(f.kind)) this.fx(c, f, at, unit, width, height, extras);
    shot.sprites.forEach((s, i) => this.sprite(c, s, boxes[i]));
    for (const f of shot.fx) if (!behind.has(f.kind)) this.fx(c, f, at, unit, width, height, extras);
    if (shot.skippable && shot.fade < 1) {
      c.save(); c.globalAlpha = .85 * (1 - shot.fade); c.font = '700 14px system-ui'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(40,24,14,.6)';
      c.strokeText(hint, width / 2, height - 22); c.fillStyle = '#fff8e8'; c.fillText(hint, width / 2, height - 22); c.restore();
    }
    if (shot.fade > 0) { c.fillStyle = `rgba(255,246,228,${shot.fade.toFixed(3)})`; c.fillRect(0, 0, width, height); }
  }

  private box(s: EndingSprite, width: number, height: number, unit: number) {
    const f = endingFrame(s.sheet, s.frame), h = (f?.[4] ?? 1) * s.size * unit * s.squash, w = f ? f[2] / f[3] * (f[4] ?? 1) * s.size * unit / s.squash : h;
    return {x: s.x * width, y: s.y * height, w, h, rot: s.rot, mirror: s.mirror};
  }
  private point(b: ReturnType<EndingArt['box']> | undefined, fx: number, fy: number) {
    if (!b) return {x: 0, y: 0};
    const lx = (fx - .5) * b.w * (b.mirror ? -1 : 1), ly = -fy * b.h, cos = Math.cos(b.rot), sin = Math.sin(b.rot);
    return {x: b.x + lx * cos - ly * sin, y: b.y + lx * sin + ly * cos};
  }
  private sprite(c: CanvasRenderingContext2D, s: EndingSprite, b: ReturnType<EndingArt['box']>): void {
    const f = endingFrame(s.sheet, s.frame), pic = this.pictures.get(ENDINGS.endings[s.sheet].url);
    if (!f || !pic?.ready || s.alpha <= 0) return;
    c.save(); c.globalAlpha = s.alpha; c.translate(b.x, b.y); c.rotate(b.rot); if (b.mirror) c.scale(-1, 1);
    c.drawImage(pic.image, f[0], f[1], f[2], f[3], -b.w / 2, -b.h, b.w, b.h); c.restore();
  }

  /** The effects, drawn in the canvas. A small fixed scatter (no randomness: the same shot always looks the same). */
  private fx(c: CanvasRenderingContext2D, f: EndingFx, at: (p: EndingPoint) => {x: number; y: number}, unit: number, width: number, height: number, extras: EndingExtras): void {
    const {x, y} = at(f.at), r = f.size * unit, k = f.k, hash = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    c.save(); c.globalAlpha = Math.max(0, Math.min(1, f.alpha));
    switch (f.kind) {
      case 'wind': { // Streaks rushing up past a falling Benny (or around a diving Dragon).
        c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineCap = 'round';
        const local = f.size > 1, n = local ? 6 : 16;
        for (let i = 0; i < n; i++) {
          const sx = local ? x + (hash(i) - .5) * r * 1.2 : hash(i) * width, len = (local ? .5 : .12) * (local ? r : height) * (.6 + hash(i + 9) * .8);
          const sy = local ? y + (hash(i + 3) - .5) * r : ((hash(i + 5) * height - k * height * (1.4 + hash(i + 7))) % height + height) % height;
          c.lineWidth = 1.5 + hash(i + 11) * 2.5; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + (local ? len * .55 : 0), sy + len); c.stroke();
        }
        break;
      }
      case 'burst': case 'poof': { // A ring of soft clouds opening out.
        const n = f.kind === 'burst' ? 10 : 7, spread = r * (.3 + .7 * Math.sqrt(k)), a = (1 - k) ** 1.5;
        // (The catch's burst: a ring of small puffs behind the Dragon; a poof: fewer, rounder.)
        const burst = f.kind === 'burst', puff = burst ? .06 + .05 : .18;
        c.fillStyle = burst ? `rgba(255,244,250,${(.75 * a).toFixed(3)})` : `rgba(255,255,255,${(.85 * a).toFixed(3)})`;
        for (let i = 0; i < n; i++) { const ang = i / n * Math.PI * 2 + hash(i); c.beginPath(); c.arc(x + Math.cos(ang) * spread, y + Math.sin(ang) * spread * .6, r * (puff + (burst ? .04 : .12) * hash(i + 2)) * (1 + k * (burst ? .5 : 1)), 0, Math.PI * 2); c.fill(); }
        break;
      }
      case 'splash': { // A crown of water and drops thrown up.
        c.fillStyle = `rgba(225,245,255,${(.9 * (1 - k)).toFixed(3)})`;
        for (let i = 0; i < 12; i++) { const vx = (hash(i) - .5) * 1.6, vy = .9 + hash(i + 4) * .9, px = x + vx * r * k, py = y - (vy * k - 1.6 * k * k) * r;
          c.beginPath(); c.arc(px, py, r * .05 * (1 + hash(i + 8)), 0, Math.PI * 2); c.fill(); }
        c.strokeStyle = `rgba(255,255,255,${(.8 * (1 - k)).toFixed(3)})`; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, r * (.3 + .5 * k), r * (.08 + .12 * k), 0, 0, Math.PI * 2); c.stroke();
        break;
      }
      case 'ripples': { // Rings spreading on the water.
        c.lineWidth = 2;
        for (let i = 0; i < 3; i++) { const p = (k * .7 + i / 3) % 1; c.strokeStyle = `rgba(255,255,255,${(.55 * (1 - p)).toFixed(3)})`; c.beginPath(); c.ellipse(x, y, r * (.35 + .6 * p), r * (.07 + .12 * p), 0, 0, Math.PI * 2); c.stroke(); }
        break;
      }
      case 'drops': { // Drops falling from her wet fur.
        c.fillStyle = 'rgba(210,240,255,.85)';
        for (let i = 0; i < 5; i++) { const p = (k * 1.3 + hash(i)) % 1; c.beginPath(); c.arc(x + (hash(i + 2) - .5) * r * .7, y + p * r * .45, r * .035, 0, Math.PI * 2); c.fill(); }
        break;
      }
      case 'breath': { // A soft warm puff from the mouth to its target (no flame).
        const to = f.to ? at(f.to) : {x: x + r, y}, n = 9;
        for (let i = 0; i < n; i++) { const p = Math.min(1, k * 1.4 - i / n * .4); if (p <= 0) continue;
          const px = x + (to.x - x) * p, py = y + (to.y - y) * p + Math.sin(i * 1.7 + k * 9) * r * .06, rad = r * (.08 + .22 * p);
          const g = c.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, `rgba(255,190,110,${(.5 * (1 - k * .6)).toFixed(3)})`); g.addColorStop(1, 'rgba(255,170,90,0)');
          c.fillStyle = g; c.beginPath(); c.arc(px, py, rad, 0, Math.PI * 2); c.fill(); }
        break;
      }
      case 'steam': case 'smoke': { // Wisps rising (white steam, grey smoke).
        const grey = f.kind === 'smoke', n = 6;
        for (let i = 0; i < n; i++) { const p = (k + i / n) % 1, a = (1 - p) * (grey ? .55 : .5);
          c.fillStyle = grey ? `rgba(120,116,112,${a.toFixed(3)})` : `rgba(255,255,255,${a.toFixed(3)})`;
          c.beginPath(); c.arc(x + Math.sin(p * 6 + i) * r * .15, y - p * r * 1.2, r * (.08 + .2 * p), 0, Math.PI * 2); c.fill(); }
        break;
      }
      case 'ring': { // A ring of smoke coughed out, rising and widening.
        c.strokeStyle = `rgba(110,106,104,${(.75 * (1 - k)).toFixed(3)})`; c.lineWidth = Math.max(2, r * .12 * (1 - k * .5));
        c.beginPath(); c.ellipse(x - k * r * .3, y - k * r * 1.1, r * (.18 + .35 * k), r * (.12 + .22 * k), 0, 0, Math.PI * 2); c.stroke();
        break;
      }
      case 'flame': { // A low line of little flames dying down.
        for (let i = 0; i < 5; i++) { const fx = x + (i - 2) * r * .22, h = r * (.25 + .15 * hash(i)) * (1 - k);
          const g = c.createLinearGradient(fx, y, fx, y - h); g.addColorStop(0, 'rgba(255,120,30,.9)'); g.addColorStop(1, 'rgba(255,220,90,0)');
          c.fillStyle = g; c.beginPath(); c.moveTo(fx - r * .08, y); c.quadraticCurveTo(fx, y - h * 1.3, fx + r * .08, y); c.fill(); }
        break;
      }
      case 'ember': if (!extras.ember?.(c, x, y, r, k)) { c.fillStyle = '#ff9a2a'; c.beginPath(); c.arc(x, y, r * .35, 0, Math.PI * 2); c.fill(); } break;
      case 'coin': if (!extras.coin?.(c, x, y, r, k)) { c.fillStyle = '#f4c430'; c.beginPath(); c.arc(x, y, r * .4, 0, Math.PI * 2); c.fill(); } break;
      case 'dust': { // Puffs of dust spreading sideways on the ground.
        const a = (1 - k) * .7;
        for (let i = 0; i < 6; i++) { const side = i % 2 ? 1 : -1, d = r * (.2 + .5 * k) * (1 + hash(i) * .5);
          c.fillStyle = `rgba(236,222,196,${a.toFixed(3)})`; c.beginPath(); c.arc(x + side * d, y - r * .05 - hash(i + 3) * r * .1 * k, r * (.08 + .12 * k), 0, Math.PI * 2); c.fill(); }
        break;
      }
      case 'stars': { // Little stars turning round a dazed head.
        for (let i = 0; i < 3; i++) { const ang = k * 5 + i * Math.PI * 2 / 3; this.star(c, x + Math.cos(ang) * r * .45, y + Math.sin(ang) * r * .14, r * .1, '#ffd84a'); }
        break;
      }
      case 'sparkle': { for (let i = 0; i < 4; i++) { const p = (k + i / 4) % 1; c.globalAlpha = Math.sin(p * Math.PI) * f.alpha; this.star(c, x + (hash(i) - .5) * r, y - (hash(i + 2) - .3) * r * .8, r * .12, '#fff3a0'); } break; }
      case 'bang': { // A « ! » popping.
        const s = k < .3 ? k / .3 * 1.2 : 1.2 - .2 * Math.min(1, (k - .3) / .2);
        c.font = `900 ${Math.round(r * .55 * s)}px system-ui`; c.textAlign = 'center'; c.lineWidth = Math.max(3, r * .08); c.strokeStyle = '#5a2e08'; c.fillStyle = '#ffd23a';
        c.strokeText('!', x, y); c.fillText('!', x, y); break;
      }
    }
    c.restore();
  }
  private star(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
    c.fillStyle = color; c.strokeStyle = 'rgba(90,46,8,.8)'; c.lineWidth = 1.5; c.beginPath();
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
    c.closePath(); c.fill(); c.stroke();
  }
}
