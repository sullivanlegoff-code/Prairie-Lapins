/**
 * « Benny Rampage »: the powers seen on Benny (owner, 30 Nov. 2026: « Les pouvoirs rué et bull de protection et aimant doivent avoir
 * un effet quand on les a. […] Je veux un vrai effet de pouvoir. »).
 *
 * - The Ruée (`dash`): a warm glow behind her, flames at her heels, embers trailing back towards the camera, speed lines on the
 *   screen's edges; at its start a blast on the ground and a puff of fire (the activity adds the dust, the shake and the sound).
 * - The rainbow bubble (`bubble`): a soap bubble around her, its rainbow rim turning slowly, two white glints, breathing in and out,
 *   nearly clear inside; it blinks and thins in its last second, and bursts (a ring opening, iridescent droplets) when it shields
 *   her from a bump or when the power ends.
 * - The magnet (`magnet`): waves pulsing out on the ground around her, gold and blue sparks turning round her, a little horseshoe
 *   magnet shining over her head; the coins it pulls leave a gold trail.
 *
 * Light for the iPhone: every picture (glows, the bubble's rim and body, the magnet) is painted once on a small canvas, then only
 * drawn with `drawImage`; particles live in a pool of fixed size (typed arrays, the oldest one reused when it is full) and the
 * effects of a frame create nothing. No blur, no shadow.
 */
import type {RunPower} from '../simulation/bennyRun';

/** How long a power's last moments blink (ms; the same as the power line: POWER_ENDING). */
const ENDING = 1000;
/** The bubble around her: its radius and its centre's height over her feet, both in her scale (s, px per metre of her size). */
export const BUBBLE_RADIUS = .95, BUBBLE_LIFT = .82;
/** Particles kept at most at once (the oldest one is reused past this). */
export const FX_CAPACITY = 192;
/** Rings at most at once (a blast, a burst, a pulse). */
export const FX_RINGS = 6;

/** What a particle is: an ember, a soap droplet, a gold spark, a blue spark, a dot of a coin's trail. */
export const FX = {ember: 0, drop: 1, gold: 2, blue: 3, trail: 4} as const;
export type FxKind = typeof FX[keyof typeof FX];
/** What a ring is: the dash's blast on the ground, the bubble bursting, the magnet's first pulse, the dash's puff of fire. */
export const RING = {blast: 0, pop: 1, pulse: 2, puff: 3} as const;
const RING_MS = [420, 320, 520, 260] as const;

/** A fixed pool of particles: `spawn` never grows it, it reuses the oldest slot once all are taken. */
export class FxPool {
  readonly capacity: number;
  readonly x: Float64Array; readonly y: Float64Array; readonly vx: Float64Array; readonly vy: Float64Array;
  readonly born: Float64Array; readonly life: Float64Array; readonly r: Float64Array; readonly grow: Float64Array; readonly fall: Float64Array;
  readonly kind: Uint8Array;
  private next = 0;
  constructor(capacity = FX_CAPACITY) {
    this.capacity = capacity;
    this.x = new Float64Array(capacity); this.y = new Float64Array(capacity); this.vx = new Float64Array(capacity); this.vy = new Float64Array(capacity);
    this.born = new Float64Array(capacity); this.life = new Float64Array(capacity); this.r = new Float64Array(capacity); this.grow = new Float64Array(capacity);
    this.fall = new Float64Array(capacity); this.kind = new Uint8Array(capacity);
  }
  spawn(kind: FxKind, x: number, y: number, vx: number, vy: number, born: number, life: number, r: number, grow = 0, fall = 0): void {
    const i = this.next; this.next = (i + 1) % this.capacity;
    this.kind[i] = kind; this.x[i] = x; this.y[i] = y; this.vx[i] = vx; this.vy[i] = vy; this.born[i] = born; this.life[i] = life; this.r[i] = r; this.grow[i] = grow; this.fall[i] = fall;
  }
  /** How many particles are still alive at `now`. */
  alive(now: number): number { let n = 0; for (let i = 0; i < this.capacity; i++) if (this.life[i] > 0 && now - this.born[i] < this.life[i]) n++; return n; }
  clear(): void { this.life.fill(0); this.next = 0; }
}

/** The pictures painted once. */
interface Sprites {ember: HTMLCanvasElement; gold: HTMLCanvasElement; blue: HTMLCanvasElement; drop: HTMLCanvasElement; rim: HTMLCanvasElement; body: HTMLCanvasElement; magnet: HTMLCanvasElement}

function canvasOf(size: number): {el: HTMLCanvasElement; c: CanvasRenderingContext2D} | null {
  if (typeof document === 'undefined') return null;
  const el = document.createElement('canvas'); el.width = el.height = size;
  let c: CanvasRenderingContext2D | null = null; try { c = el.getContext('2d'); } catch { c = null; }
  return c && typeof c.createRadialGradient === 'function' ? {el, c} : null;
}
/** A soft round glow, `stops` from its heart to its edge. */
function glow(size: number, inner: string, middle: string, outer: string): HTMLCanvasElement | null {
  const k = canvasOf(size); if (!k) return null;
  const h = size / 2, grad = k.c.createRadialGradient(h, h, 0, h, h, h);
  grad.addColorStop(0, inner); grad.addColorStop(.35, middle); grad.addColorStop(1, outer);
  k.c.fillStyle = grad; k.c.fillRect(0, 0, size, size); return k.el;
}
function paintSprites(): Sprites | null {
  const ember = glow(48, 'rgba(255,246,206,1)', 'rgba(255,168,72,.85)', 'rgba(222,92,34,0)');
  const gold = glow(40, 'rgba(255,252,226,1)', 'rgba(255,214,96,.85)', 'rgba(255,186,64,0)');
  const blue = glow(40, 'rgba(246,252,255,1)', 'rgba(160,212,255,.75)', 'rgba(130,180,255,0)');
  if (!ember || !gold || !blue) return null;
  // A soap droplet: a thin iridescent ring, clear inside, a white glint.
  const d = canvasOf(32)!; { const c = d.c; c.lineWidth = 2.4;
    for (let i = 0; i < 12; i++) { c.strokeStyle = `hsla(${i * 30},80%,74%,.9)`; c.beginPath(); c.arc(16, 16, 12, i * Math.PI / 6, (i + 1.1) * Math.PI / 6); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.arc(16, 16, 11, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.arc(11.5, 11, 2.6, 0, Math.PI * 2); c.fill(); }
  // The bubble's rim: the rainbow all round in soft, warm pastels (it turns when drawn), a lighter thread inside it.
  const rim = canvasOf(256)!; { const c = rim.c, n = 90;
    c.lineWidth = 9;
    for (let i = 0; i < n; i++) { c.strokeStyle = `hsla(${(i * 360 / n + 330) % 360},78%,72%,.78)`; c.beginPath(); c.arc(128, 128, 119, i * Math.PI * 2 / n, (i + 1.15) * Math.PI * 2 / n); c.stroke(); }
    c.lineWidth = 3;
    for (let i = 0; i < n; i++) { c.strokeStyle = `hsla(${(i * 360 / n + 150) % 360},70%,82%,.45)`; c.beginPath(); c.arc(128, 128, 111, i * Math.PI * 2 / n, (i + 1.15) * Math.PI * 2 / n); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.6; c.beginPath(); c.arc(128, 128, 124, 0, Math.PI * 2); c.stroke(); }
  // Its body: nearly clear, a faint tint towards its edge, two white glints (the light from the top left; they do not turn).
  const body = canvasOf(256)!; { const c = body.c, grad = c.createRadialGradient(128, 128, 40, 128, 128, 124);
    grad.addColorStop(0, 'rgba(255,255,255,0)'); grad.addColorStop(.72, 'rgba(240,228,255,.05)'); grad.addColorStop(.92, 'rgba(255,214,236,.16)'); grad.addColorStop(1, 'rgba(204,232,255,.26)');
    c.fillStyle = grad; c.beginPath(); c.arc(128, 128, 124, 0, Math.PI * 2); c.fill();
    c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.78)'; c.lineWidth = 11; c.beginPath(); c.arc(128, 128, 98, Math.PI * 1.1, Math.PI * 1.36); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 9; c.beginPath(); c.arc(128, 128, 98, Math.PI * 1.41, Math.PI * 1.45); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.42)'; c.lineWidth = 5; c.beginPath(); c.arc(128, 128, 104, Math.PI * .18, Math.PI * .3); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.ellipse(84, 70, 11, 7, -.6, 0, Math.PI * 2); c.fill(); }
  // A little horseshoe magnet, painted: red, silver tips, outlined in dark brown, its poles down towards her.
  const magnet = canvasOf(96)!; { const c = magnet.c; c.lineCap = 'butt';
    const shoe = (colour: string, width: number) => { c.strokeStyle = colour; c.lineWidth = width; c.beginPath(); c.moveTo(24, 74); c.lineTo(24, 50); c.arc(48, 50, 24, Math.PI, 0); c.lineTo(72, 74); c.stroke(); };
    shoe('#4a2414', 26); shoe('#d6453a', 19);
    c.strokeStyle = '#e8ecf0'; c.lineWidth = 19; c.beginPath(); c.moveTo(24, 70); c.lineTo(24, 84); c.moveTo(72, 70); c.lineTo(72, 84); c.stroke();
    c.strokeStyle = '#4a2414'; c.lineWidth = 3; c.strokeRect(13.5, 70, 21, 16); c.strokeRect(61.5, 70, 21, 16);
    c.strokeStyle = 'rgba(255,214,196,.75)'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(48, 50, 26, Math.PI * 1.15, Math.PI * 1.55); c.stroke(); }
  return {ember, gold, blue, drop: d.el, rim: rim.el, body: body.el, magnet: magnet.el};
}

/** Where Benny is drawn this frame, and her power (filled in by the activity, one object reused). */
export interface PowerView {
  power: RunPower | null;
  /** Since the power started, and what is left of it (ms of the run). */
  since: number; left: number;
  /** Her feet on screen, and her scale (px per metre of her size). */
  x: number; feet: number; s: number;
}
export const powerView = (): PowerView => ({power: null, since: 0, left: 0, x: 0, feet: 0, s: 0});

export interface PowerFx {
  readonly pool: FxPool;
  /** The effects of a power starting (the activity adds dust, shake and sound). */
  start(power: RunPower, v: PowerView, now: number): void;
  /** The bubble bursting where it was last drawn. */
  pop(now: number): void;
  /** A dot of gold behind a coin the magnet pulls. */
  trail(x: number, y: number, size: number, now: number): void;
  /** Drawn before Benny (behind her): the dash's glow, the magnet's waves and its far sparks. */
  back(c: CanvasRenderingContext2D, v: PowerView, now: number): void;
  /** Drawn after Benny (in front of her): the bubble, the dash's flames and embers, the magnet's near sparks and its horseshoe. */
  front(c: CanvasRenderingContext2D, v: PowerView, now: number, dt: number): void;
  /** Particles and rings (after Benny). */
  particles(c: CanvasRenderingContext2D, now: number): void;
  /** The speed lines of the dash on the screen's edges (`horizon` the vanishing point's height). */
  screen(c: CanvasRenderingContext2D, v: PowerView, now: number, width: number, height: number, horizon: number): void;
  reset(): void;
}

export function createPowerFx(): PowerFx {
  const pool = new FxPool();
  let sprites: Sprites | null = null, tried = false;
  const ready = () => { if (!tried) { tried = true; sprites = paintSprites(); } return sprites; };
  // Rings: fixed slots, reused in turn.
  const ringKind = new Uint8Array(FX_RINGS), ringX = new Float64Array(FX_RINGS), ringY = new Float64Array(FX_RINGS), ringAt = new Float64Array(FX_RINGS).fill(-1e12), ringSize = new Float64Array(FX_RINGS);
  let nextRing = 0;
  const ring = (kind: number, x: number, y: number, size: number, now: number) => { const i = nextRing; nextRing = (i + 1) % FX_RINGS; ringKind[i] = kind; ringX[i] = x; ringY[i] = y; ringSize[i] = size; ringAt[i] = now; };
  /** Where the bubble was last drawn (its centre and radius), for its burst. */
  let bubbleX = 0, bubbleY = 0, bubbleR = 0;
  /** Embers owed to the dash's trail (one every EMBER_MS). */
  let emberDue = 0;
  const EMBER_MS = 24;
  /** Blinking in a power's last second: 1 before it; then fainter and fainter, every other beat fainter still. */
  const ending = (v: PowerView, now: number) => v.left >= ENDING ? 1 : (.35 + .65 * Math.max(0, v.left) / ENDING) * (Math.floor(now / 110) % 2 ? .5 : 1);
  const appear = (v: PowerView) => Math.min(1, v.since / 220);

  function start(power: RunPower, v: PowerView, now: number): void {
    const s = v.s, cy = v.feet - s * .7;
    if (power === 'dash') {
      ring(RING.blast, v.x, v.feet, s * 1.1, now); ring(RING.puff, v.x, cy, s * .9, now);
      for (let i = 0; i < 22; i++) { const a = Math.random() * Math.PI * 2, sp = s * (2.2 + Math.random() * 3);
        pool.spawn(FX.ember, v.x + Math.cos(a) * s * .3, cy + Math.sin(a) * s * .3, Math.cos(a) * sp, Math.sin(a) * sp * .6 + s * .8, now, 380 + Math.random() * 300, s * (.07 + Math.random() * .07), 1, -s * 3); }
    } else if (power === 'magnet') {
      ring(RING.pulse, v.x, cy, s * .9, now);
      for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, sp = s * (2 + Math.random() * 1.5);
        pool.spawn(i % 3 ? FX.gold : FX.blue, v.x + Math.cos(a) * s * .5, cy + Math.sin(a) * s * .5, Math.cos(a) * sp, Math.sin(a) * sp, now, 420 + Math.random() * 200, s * (.08 + Math.random() * .05), -.4, 0); }
    } else if (power === 'bubble') {
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2;
        pool.spawn(FX.blue, v.x + Math.cos(a) * s * BUBBLE_RADIUS, v.feet - s * BUBBLE_LIFT + Math.sin(a) * s * BUBBLE_RADIUS, 0, -s * .3, now, 360, s * .1, -.6, 0); }
    }
  }
  function pop(now: number): void {
    if (bubbleR <= 0) return;
    const R = bubbleR; ring(RING.pop, bubbleX, bubbleY, R, now);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + Math.random() * .3, sp = R * (1.6 + Math.random() * 1.6);
      pool.spawn(i % 4 === 3 ? FX.blue : FX.drop, bubbleX + Math.cos(a) * R * .92, bubbleY + Math.sin(a) * R * .92, Math.cos(a) * sp, Math.sin(a) * sp - R * .6, now, 420 + Math.random() * 260, R * (.07 + Math.random() * .06), -.3, R * 4); }
    bubbleR = 0;
  }
  function trail(x: number, y: number, size: number, now: number): void { pool.spawn(FX.trail, x, y, 0, 0, now, 240, Math.max(3, size * .28), -.6, 0); }

  function back(c: CanvasRenderingContext2D, v: PowerView, now: number): void {
    const sp = ready(); if (!sp || !v.power) return;
    const s = v.s, fade = ending(v, now), cy = v.feet - s * .7;
    if (v.power === 'dash') {
      // A warm glow behind her, flickering.
      const r = s * (1.25 + .08 * Math.sin(now / 45)) * (.6 + .4 * appear(v));
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .55 * fade; c.drawImage(sp.ember, v.x - r, cy - r * .95, r * 2, r * 2); c.restore();
    } else if (v.power === 'magnet') {
      // Waves pulsing out on the ground around her, three at a time.
      c.save(); c.strokeStyle = '#ffd56e';
      for (let i = 0; i < 3; i++) { const k = ((now / 900) + i / 3) % 1, rx = s * (.5 + 1.4 * k);
        c.globalAlpha = .55 * (1 - k) * fade * appear(v); c.lineWidth = Math.max(1.5, s * .07 * (1 - k)); c.beginPath(); c.ellipse(v.x, v.feet, rx, rx * .3, 0, 0, Math.PI * 2); c.stroke(); }
      c.restore();
      sparks(c, sp, v, now, fade, false);
    }
  }
  /** The magnet's sparks turning round her waist: the far half behind her, the near half in front. */
  function sparks(c: CanvasRenderingContext2D, sp: Sprites, v: PowerView, now: number, fade: number, near: boolean): void {
    const s = v.s, cy = v.feet - s * .72, n = 8;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      // (`far` > 0: beyond her, higher on the screen, smaller and fainter.)
      const a = now / 520 + i * Math.PI * 2 / n, far = Math.sin(a); if ((far < 0) !== near) continue;
      const wobble = Math.sin(now / 300 + i * 1.7) * s * .08, x = v.x + Math.cos(a) * s * .95, y = cy - far * s * .26 + wobble, r = s * (.11 - .04 * far) * (1 + .25 * Math.sin(now / 90 + i));
      c.globalAlpha = (.6 - .3 * far) * fade * appear(v); c.drawImage(i % 2 ? sp.blue : sp.gold, x - r, y - r, r * 2, r * 2);
    }
    c.restore();
  }
  function front(c: CanvasRenderingContext2D, v: PowerView, now: number, dt: number): void {
    const sp = ready(); if (!v.power) { bubbleR = 0; return; }
    const s = v.s, fade = ending(v, now);
    if (v.power === 'bubble') {
      // Breathing in and out, a little rounder one way then the other; popping into shape at the start.
      const grow = appear(v), pop = grow < 1 ? grow * (1 + .18 * Math.sin(grow * Math.PI)) : 1;
      const R = s * BUBBLE_RADIUS * pop * (1 + .035 * Math.sin(now / 420)), sx = 1 + .03 * Math.sin(now / 260), sy = 2 - sx, cy = v.feet - s * BUBBLE_LIFT;
      bubbleX = v.x; bubbleY = cy; bubbleR = R;
      if (!sp) return;
      c.save(); c.translate(v.x, cy); c.scale(sx, sy);
      c.globalAlpha = .9 * fade; c.drawImage(sp.body, -R, -R, R * 2, R * 2);
      c.rotate(now / 2600); c.globalAlpha = fade; c.drawImage(sp.rim, -R, -R, R * 2, R * 2);
      // (A second turn of the rim makes it fuller; in its last second there is only one: it thins.)
      if (v.left >= ENDING) { c.rotate(1.7); c.globalAlpha = .45; c.drawImage(sp.rim, -R * .985, -R * .985, R * 1.97, R * 1.97); }
      c.restore();
      return;
    }
    bubbleR = 0;
    if (!sp) return;
    if (v.power === 'dash') {
      // Flames at her heels, licking back towards the camera.
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) { const fx = v.x + (i - 1) * s * .26, len = s * (.75 + .25 * Math.sin(now / 55 + i * 2.1)) * (i === 1 ? 1.15 : .85), wide = s * (i === 1 ? .55 : .42);
        c.globalAlpha = .62 * fade; c.drawImage(sp.ember, fx - wide / 2, v.feet - s * .5, wide, len); }
      c.restore();
      // Embers thrown out behind her, a steady stream.
      emberDue += dt * 1000;
      while (emberDue >= EMBER_MS) { emberDue -= EMBER_MS; const side = Math.random() * 2 - 1;
        pool.spawn(FX.ember, v.x + side * s * .32, v.feet - s * (.25 + Math.random() * .3), side * s * (.6 + Math.random() * 1.4), s * (1.2 + Math.random() * 1.6), now, 420 + Math.random() * 320, s * (.05 + Math.random() * .06), 1.4, -s * 2.6); }
    } else if (v.power === 'magnet') {
      sparks(c, sp, v, now, fade, true);
      // The horseshoe over her head, bobbing and rocking, a soft gold glow behind it.
      const k = appear(v), bob = Math.sin(now / 260) * s * .06, mx = v.x, my = v.feet - s * 2.05 + bob + (1 - k) * s * .4, size = s * .62 * (.6 + .4 * k);
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .5 * fade * (.8 + .2 * Math.sin(now / 140)); c.drawImage(sp.gold, mx - size, my - size, size * 2, size * 2); c.restore();
      c.save(); c.globalAlpha = fade * k; c.translate(mx, my); c.rotate(Math.sin(now / 380) * .14); c.drawImage(sp.magnet, -size / 2, -size / 2, size, size); c.restore();
    }
  }
  function particles(c: CanvasRenderingContext2D, now: number): void {
    const sp = ready(); if (!sp) return;
    // Rings first.
    for (let i = 0; i < FX_RINGS; i++) {
      const ms = RING_MS[ringKind[i]], k = (now - ringAt[i]) / ms; if (k < 0 || k >= 1) continue;
      const x = ringX[i], y = ringY[i], size = ringSize[i];
      switch (ringKind[i]) {
        case RING.blast: c.globalAlpha = .8 * (1 - k); c.strokeStyle = '#ffb45c'; c.lineWidth = Math.max(2, size * .14 * (1 - k)); c.beginPath(); c.ellipse(x, y, size * (.5 + 2.2 * k), size * (.5 + 2.2 * k) * .3, 0, 0, Math.PI * 2); c.stroke();
          c.globalAlpha = .5 * (1 - k); c.strokeStyle = '#fff1d6'; c.lineWidth = Math.max(1, size * .05 * (1 - k)); c.beginPath(); c.ellipse(x, y, size * (.4 + 1.6 * k), size * (.4 + 1.6 * k) * .3, 0, 0, Math.PI * 2); c.stroke(); break;
        case RING.pop: { const r = size * (1 + .55 * k); c.globalAlpha = (1 - k) * (1 - k); c.drawImage(sp.rim, x - r, y - r, r * 2, r * 2); break; }
        case RING.pulse: { const r = size * (.6 + 1.4 * k); c.globalAlpha = .7 * (1 - k); c.strokeStyle = '#ffd56e'; c.lineWidth = Math.max(1.5, size * .12 * (1 - k)); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke(); break; }
        case RING.puff: { const r = size * (.8 + 1.5 * k); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .7 * (1 - k); c.drawImage(sp.ember, x - r, y - r, r * 2, r * 2); c.restore(); break; }
      }
    }
    c.globalAlpha = 1;
    // Then the particles: the glowing ones added to the light, the droplets painted.
    for (let pass = 0; pass < 2; pass++) {
      if (pass === 0) { c.save(); c.globalCompositeOperation = 'lighter'; }
      for (let i = 0; i < pool.capacity; i++) {
        const life = pool.life[i]; if (life <= 0) continue;
        const age = now - pool.born[i]; if (age < 0 || age >= life) continue;
        const kind = pool.kind[i]; if ((kind === FX.drop) !== (pass === 1)) continue;
        const t = age / 1000, k = age / life, r = pool.r[i] * Math.max(.1, 1 + pool.grow[i] * k);
        const x = pool.x[i] + pool.vx[i] * t, y = pool.y[i] + pool.vy[i] * t + pool.fall[i] / 2 * t * t;
        const image = kind === FX.ember ? sp.ember : kind === FX.drop ? sp.drop : kind === FX.blue ? sp.blue : sp.gold;
        c.globalAlpha = kind === FX.trail ? .7 * (1 - k) : Math.min(1, (1 - k) * 1.6);
        c.drawImage(image, x - r, y - r, r * 2, r * 2);
      }
      if (pass === 0) c.restore();
    }
    c.globalAlpha = 1;
  }
  /** Dash: warm speed lines streaming out from the vanishing point along the screen's left and right edges. */
  function screen(c: CanvasRenderingContext2D, v: PowerView, now: number, width: number, height: number, horizon: number): void {
    if (v.power !== 'dash') return;
    const k = Math.min(1, v.since / 200) * (v.left < ENDING ? Math.max(0, v.left) / ENDING : 1); if (k <= 0) return;
    const vx = width / 2, vy = horizon, n = 18;
    c.save(); c.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      c.strokeStyle = pass ? '#ffc27a' : '#fff6e2'; c.lineWidth = pass ? 3.5 : 2.2; c.globalAlpha = (pass ? .5 : .7) * k; c.beginPath();
      for (let i = pass; i < n; i += 2) {
        // Each line its own place along an edge, moving outwards fast (a new place every cycle).
        const cycle = now / 260 + i * .37, lap = Math.floor(cycle), f = cycle - lap, seed = ((i * 7919 + lap * 104729) % 1000) / 1000;
        const left = i % 4 < 2, ex = left ? width * seed * .16 : width * (1 - seed * .16), ey = horizon + (height - horizon) * (.1 + .9 * ((seed * 7.3) % 1));
        const dx = ex - vx, dy = ey - vy, from = .55 + .5 * f, to = from + .18 + .12 * seed;
        c.moveTo(vx + dx * from, vy + dy * from); c.lineTo(vx + dx * to, vy + dy * to);
      }
      c.stroke();
    }
    c.restore();
  }
  return {pool, start, pop, trail, back, front, particles, screen, reset() { pool.clear(); ringAt.fill(-1e12); bubbleR = 0; emberDue = 0; }};
}
