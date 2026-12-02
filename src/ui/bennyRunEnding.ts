import ENDINGS from '../config/bennyRunEndings.json';
import type {FellInto, HitCause} from '../simulation/bennyRun';
import type {RunSound} from './bennyRunLook';

/**
 * The endings of « Benny Rampage » (owner, 30 Nov. 2026: « Il faut plusieurs fin différentes. Si Benny tombe dans un trou ou dans le
 * vide alors une animation se lance en plein écran où on voit le lapin dragon qui vient la récupérer sur son dos. Je veux une
 * animation super belle. Ce n'est plus un moment où le joueur peut agir et c'est toujours la même. Il faut aussi une animation pour
 * les autres moments. »; picks of 1 Dec.: fall 1A, water 2B, scenery 3C, creature 4C, trap 5A), their timelines only: pure, no
 * drawing (bennyRunEndingArt.ts loads the paintings and paints a shot, BennyRunActivity.ts plays it).
 *
 * Full screen, over a painted backdrop, the player no longer acts; a tap after `SKIP_AFTER_MS` goes straight to the end card.
 *  - chute (the void: a gap, a pit, the side of the road), always the same: Benny falls through the sky, the Dragon dives, brakes
 *    under her and catches her on her back, then flies up in triumph, Benny sulking on her back, and glides off;
 *  - eau (a ford's water): Benny sits in the water up to her neck, the Dragon lands on the bank and blows a warm breath on her, she
 *    dries at once into a ball of fluff that pops out onto the bank and sulks, the Dragon laughs;
 *  - decor (a second bump into the scenery): Benny flat against a stone pillar like a pancake slides down it, dazed; the Dragon lands,
 *    holds her flat in her paw and blows into it: Benny is round again;
 *  - creature (a second touch by a creature of the lair): an ember of the run bounces on her head, two tickle her and she rolls with
 *    laughter, the Dragon picks up a coin and flies off with her on her back, the embers waving;
 *  - piege (a trap of a rabbit of the island, Phoenix's feather or Feu's flames): the tip of her tail smokes like a wick, the Dragon
 *    runs up and blows it out like a candle, Benny's muzzle black with soot, she coughs a ring of smoke and is flown off.
 * Quitting has no ending: the end card at once.
 *
 * A shot gives what is on screen `t` ms in: the backdrop (fading in over the frozen run, panned), the paintings back to front (their
 * feet at x, y in shares of the screen, their height in units: Benny sitting is one unit, the Dragon sitting three), the effects
 * (drawn in the canvas: wind, splashes, breath, smoke, stars…), the fade out.
 */

export type EndingKind = 'chute' | 'eau' | 'decor' | 'creature' | 'piege';
export const ENDING_KINDS: readonly EndingKind[] = ['chute', 'eau', 'decor', 'creature', 'piege'];
/** Each ending's length (ms); its last `FADE_MS` fade out to the end card. */
export const ENDING_MS: Readonly<Record<EndingKind, number>> = {chute: 5000, eau: 4000, decor: 4000, creature: 4000, piege: 4000};
export const FADE_MS = 300;
/** The backdrop fades in over the frozen run in this long (ms). */
export const INTRO_MS = 350;
/** A tap skips to the end card only from this moment (ms): an early tap meant for the run does not skip what has not been seen. */
export const SKIP_AFTER_MS = 1000;
/** The longest wait for the paintings (ms) once the run is caught: past it the end card comes without the scene. */
export const ART_WAIT_MS = 1500;

/** Which ending: a fall by where it ends, else by what dealt the last bump. */
export const endingOf = (cause: HitCause, entityKind: string, into?: FellInto): EndingKind =>
  entityKind === 'hole' ? (into === 'water' ? 'eau' : 'chute') : cause === 'lapin' ? 'piege' : cause === 'creature' ? 'creature' : 'decor';

/** The paintings: the backdrop of each ending and the atlases it draws from (bennyRunEndings.json, by scripts/prepare-benny-run-endings.mjs). */
export type EndingSheet = keyof typeof ENDINGS.endings;
export type EndingBackdrop = keyof typeof ENDINGS.backdrops;
export const ENDING_ART: Readonly<Record<EndingKind, {backdrop: EndingBackdrop; sheets: readonly EndingSheet[]}>> = {
  chute: {backdrop: 'chute', sheets: ['chute']},
  eau: {backdrop: 'gue', sheets: ['eau']},
  decor: {backdrop: 'pilier', sheets: ['decor']},
  // (She flies off with Benny on her back: the fall's flying pictures.)
  creature: {backdrop: 'prairie', sheets: ['creature', 'chute']},
  piege: {backdrop: 'prairie', sheets: ['piege']},
};
/** A frame's place in its atlas and its height in units. */
export const endingFrame = (sheet: EndingSheet, frame: string): readonly number[] | undefined =>
  (ENDINGS.endings[sheet].frames as Record<string, number[]>)[frame];
/** A frame's width over its height (its box in the atlas). */
export const frameAspect = (sheet: EndingSheet, frame: string): number => { const f = endingFrame(sheet, frame); return f ? f[2] / f[3] : 1; };

/** A painting on screen: its feet (bottom middle) at x, y (shares of the screen), `size` times its own height in units, turned
 *  `rot` rad about its feet, mirrored, squashed (its height × `squash`, its width ÷ it), `alpha`. */
export interface EndingSprite {sheet: EndingSheet; frame: string; x: number; y: number; size: number; rot: number; alpha: number; mirror: boolean; squash: number}
/** A point: on the screen (shares), or on a painting of the shot (`sprite` its index; `fx` across its box from the left, `fy` up
 *  its box from its feet, 0 to 1, the box mirrored with it). */
export type EndingPoint = {x: number; y: number} | {sprite: number; fx: number; fy: number};
export type EndingFxKind = 'wind' | 'burst' | 'splash' | 'ripples' | 'drops' | 'breath' | 'steam' | 'poof' | 'stars' | 'dust' | 'smoke' | 'ring' | 'flame' | 'ember' | 'coin' | 'bang' | 'sparkle';
/** An effect: its kind, where (and towards where), its progress `k` (0 to 1, or a running clock in s for the lasting ones), its
 *  size (units), how much it shows. */
export interface EndingFx {kind: EndingFxKind; at: EndingPoint; to?: EndingPoint; k: number; size: number; alpha: number}
export interface EndingShot {
  kind: EndingKind; t: number;
  /** The backdrop's opacity over the frozen run, and its pan (a share of its height it is moved up: the camera going down). */
  backdrop: number; pan: number;
  sprites: EndingSprite[]; fx: EndingFx[];
  /** The veil of the end (0 to 1), whether a tap now skips, whether it is over. */
  fade: number; skippable: boolean; done: boolean;
}

/** Something that happens once at `at` ms: a sound. */
export interface EndingCue {readonly at: number; readonly sound: RunSound; readonly pitch?: number}
export const ENDING_CUES: Readonly<Record<EndingKind, readonly EndingCue[]>> = {
  chute: [{at: 1500, sound: 'whoosh'}, {at: 2450, sound: 'land', pitch: .8}, {at: 2700, sound: 'whoosh', pitch: .8}, {at: 4400, sound: 'whoosh', pitch: 1.2}],
  eau: [{at: 0, sound: 'bump', pitch: .7}, {at: 1450, sound: 'land', pitch: .8}, {at: 1950, sound: 'whoosh', pitch: .7}, {at: 2600, sound: 'pot', pitch: 1.4}, {at: 2900, sound: 'land', pitch: 1.4}],
  decor: [{at: 0, sound: 'bump'}, {at: 1250, sound: 'whoosh', pitch: 1.6}, {at: 2300, sound: 'land', pitch: .8}, {at: 3150, sound: 'pot', pitch: 1.6}],
  creature: [{at: 250, sound: 'pot', pitch: 1.8}, {at: 2350, sound: 'land', pitch: .8}, {at: 2650, sound: 'coin'}, {at: 3300, sound: 'whoosh'}],
  piege: [{at: 0, sound: 'sizzle'}, {at: 1100, sound: 'land', pitch: 1.2}, {at: 1700, sound: 'whoosh', pitch: .6}, {at: 3200, sound: 'dodge', pitch: .6}, {at: 3550, sound: 'whoosh'}],
};

/** 0 before `a`, 1 after `b`, linear between. */
const seg = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const easeOut = (k: number) => 1 - (1 - k) ** 3;
const easeIn = (k: number) => k * k * k;
const easeInOut = (k: number) => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
/** Two pictures taking turns every `ms`. */
const turns = (t: number, ms: number, a: string, b: string) => Math.floor(t / ms) % 2 ? b : a;

type Builder = (t: number, put: (s: Partial<EndingSprite> & Pick<EndingSprite, 'sheet' | 'frame' | 'x' | 'y'>) => number, fx: (f: Partial<EndingFx> & Pick<EndingFx, 'kind' | 'at'>) => void) => {pan?: number};

const SCENES: Record<EndingKind, Builder> = {
  // 1. The fall (5 s).
  chute(t, put, fx) {
    fx({kind: 'wind', at: {x: .5, y: .5}, k: t / 1000, alpha: seg(t, 200, 500) * (1 - seg(t, 4500, 4900))});
    const pan = .22 * easeInOut(seg(t, 300, 2300)) - .18 * easeInOut(seg(t, 2600, 4400));
    // Benny falls from the broken road's edge, tumbling (her two falling pictures in turn), slower once the Dragon is near.
    if (t < 2500) {
      const k = seg(t, 300, 2500), y = lerp(.12, .64, 1 - (1 - k) ** 1.6), sway = Math.sin(t / 260) * .05;
      put({sheet: 'chute', frame: turns(t, 190, 'benny-fall-1', 'benny-fall-2'), x: .46 + sway, y, rot: Math.sin(t / 330) * .35, size: 1.15});
    }
    // The Dragon dives from the top right, wings folded…
    if (t >= 1400 && t < 2250) {
      const k = easeIn(seg(t, 1400, 2250));
      put({sheet: 'chute', frame: 'dragon-dive', x: lerp(1.05, .5, k), y: lerp(-.05, .86, k), rot: lerp(.25, -.1, k)});
      fx({kind: 'wind', at: {x: lerp(1.05, .5, k), y: lerp(-.25, .6, k)}, k: t / 1000, size: 2, alpha: .8});
    }
    // …brakes under her, wings up…
    if (t >= 2250 && t < 2550) put({sheet: 'chute', frame: 'dragon-brake', x: .5, y: .86 - .03 * Math.sin(seg(t, 2250, 2550) * Math.PI), squash: 1 - .06 * Math.sin(seg(t, 2250, 2550) * Math.PI)});
    if (t >= 2450 && t < 3100) fx({kind: 'burst', at: {x: .5, y: .62}, k: seg(t, 2450, 3100), size: 3});
    // …catches her on her back (a little bounce), then flies up in triumph, wing beats, and glides off to the right.
    if (t >= 2550 && t < 2800) put({sheet: 'chute', frame: 'fly-land', x: .48, y: .84, squash: 1 + .05 * Math.sin(seg(t, 2550, 2800) * Math.PI)});
    if (t >= 2800 && t < 4400) {
      const k = seg(t, 2800, 4400);
      put({sheet: 'chute', frame: turns(t - 2800, 230, 'fly-up', 'fly-down'), x: lerp(.48, .52, k), y: lerp(.84, .62, easeOut(k)) + .012 * Math.sin(t / 115), rot: -.08});
    }
    if (t >= 4400) {
      const k = easeIn(seg(t, 4400, ENDING_MS.chute));
      put({sheet: 'chute', frame: 'fly-glide', x: lerp(.52, 1.45, k), y: lerp(.62, .4, k), rot: -.12});
    }
    return {pan};
  },
  // 2. The water (4 s).
  eau(t, put, fx) {
    const bx = .64, by = .6;
    if (t < 700) fx({kind: 'splash', at: {x: bx, y: by}, k: seg(t, 0, 700), size: 2});
    fx({kind: 'ripples', at: {x: bx, y: by - .005}, k: t / 1000, size: 1.3, alpha: 1 - seg(t, 2500, 2700)});
    // The Dragon lands on the near bank (bottom left)…
    if (t >= 1050) {
      const land = easeOut(seg(t, 1050, 1450)), laugh = t >= 2900;
      put({sheet: 'eau', frame: laugh ? 'dragon-laugh' : 'dragon-blow', x: .3, y: lerp(-.1, .96, land), size: .95,
        squash: laugh ? 1 + .03 * Math.sin(t / 70) : 1 + .05 * Math.sin(seg(t, 1450, 1650) * Math.PI), rot: t >= 1900 && t < 2600 ? -.05 : 0});
      if (t >= 1400 && t < 1900) fx({kind: 'dust', at: {x: .3, y: .96}, k: seg(t, 1400, 1900), size: 2});
    }
    // …and blows a warm breath on Benny, in the water up to her neck, sulking; a puff, and she is a ball of fluff that pops onto the bank.
    if (t < 2600) put({sheet: 'eau', frame: 'benny-wet', x: bx, y: by + .006 * Math.sin(t / 240), size: 1.1});
    if (t >= 300 && t < 2000) fx({kind: 'drops', at: {x: bx, y: by - .05}, k: t / 1000, size: 1, alpha: 1 - seg(t, 1800, 2000)});
    if (t >= 1900 && t < 2650) fx({kind: 'breath', at: {sprite: 0, fx: .86, fy: .62}, to: {x: bx, y: by - .03}, k: seg(t, 1900, 2650), size: 1.3});
    if (t >= 2200 && t < 2700) fx({kind: 'steam', at: {x: bx, y: by - .04}, k: seg(t, 2200, 2700), size: 1.2});
    if (t >= 2580 && t < 3000) fx({kind: 'poof', at: {x: bx, y: by - .03}, k: seg(t, 2580, 3000), size: 1.6});
    if (t >= 2600) {
      const hop = seg(t, 2600, 2900), x = lerp(bx, .74, hop), y = lerp(by, .93, hop) - Math.sin(hop * Math.PI) * .12;
      put({sheet: 'eau', frame: t < 3050 ? 'benny-puff' : 'benny-puff-sulk', x, y, size: 1.1, squash: t >= 2900 ? 1 - .1 * Math.sin(seg(t, 2900, 3100) * Math.PI) : 1});
    }
    return {};
  },
  // 3. The scenery (4 s): against the pillar on the right of the backdrop.
  decor(t, put, fx) {
    if (t < 1700) {
      const slide = easeIn(seg(t, 1150, 1700));
      put({sheet: 'decor', frame: 'benny-flat', x: .66, y: lerp(.5, .83, slide), size: 1.25, squash: 1 + .04 * Math.sin(seg(t, 0, 500) * Math.PI * 3) * (1 - seg(t, 0, 500))});
      if (t < 1200) fx({kind: 'stars', at: {x: .66, y: .3}, k: t / 1000, size: 1, alpha: seg(t, 150, 350)});
    } else if (t < 2450) {
      put({sheet: 'decor', frame: 'benny-dazed', x: .68, y: .86, size: 1.1, rot: .08 * Math.sin(t / 160)});
      fx({kind: 'stars', at: {x: .68, y: .66}, k: t / 1000, size: .8});
    }
    if (t >= 1650 && t < 2150) fx({kind: 'dust', at: {x: .66, y: .86}, k: seg(t, 1650, 2150), size: 1.4});
    // The Dragon lands, then holds Benny flat in her paw and blows her round again.
    if (t >= 1800) {
      const land = easeOut(seg(t, 1800, 2300));
      const frame = t < 2450 ? 'dragon-land' : t < 3100 ? 'dragon-hold-flat' : 'dragon-hold-round';
      put({sheet: 'decor', frame, x: .34, y: lerp(-.1, .92, land), size: .95, squash: frame === 'dragon-hold-round' ? 1 + .03 * Math.sin(seg(t, 3100, 3400) * Math.PI) : 1});
      if (t >= 2250 && t < 2800) fx({kind: 'dust', at: {x: .34, y: .92}, k: seg(t, 2250, 2800), size: 2.2});
      if (t >= 2400 && t < 2750) fx({kind: 'poof', at: {x: .62, y: .8}, k: seg(t, 2400, 2750), size: 1});
      if (t >= 3050 && t < 3350) fx({kind: 'breath', at: {sprite: 0, fx: .74, fy: .66}, to: {sprite: 0, fx: .9, fy: .62}, k: seg(t, 3050, 3350), size: .6});
      if (t >= 3150) fx({kind: 'bang', at: {sprite: 0, fx: .9, fy: .88}, k: seg(t, 3150, 3600), size: 1});
    }
    return {};
  },
  // 4. The creatures (4 s): the run's embers tickle her (drawn from the run's own atlas by the screen).
  creature(t, put, fx) {
    if (t < 1000) {
      put({sheet: 'creature', frame: 'benny-startled', x: .55, y: .9, size: 1.15, squash: 1 - .08 * Math.max(0, Math.sin(t / 1000 * Math.PI * 3))});
      fx({kind: 'ember', at: {x: .55, y: .58 - Math.abs(Math.sin(t / 1000 * Math.PI * 3)) * .1}, k: t / 1000, size: .55});
    } else {
      // (Until the Dragon takes her on her back: a poof, and she is gone from the ground.)
      if (t < 3300) put({sheet: 'creature', frame: turns(t, 160, 'benny-laugh-1', 'benny-laugh-2'), x: .57, y: .91, size: 1.2, rot: .05 * Math.sin(t / 90)});
      if (t >= 3250 && t < 3600) fx({kind: 'poof', at: {x: .57, y: .86}, k: seg(t, 3250, 3600), size: 1});
      const away = seg(t, 3000, 3400);
      fx({kind: 'ember', at: {x: .5 + .04 * Math.sin(t / 150) + away * .25, y: .84 - .04 * Math.abs(Math.sin(t / 110))}, k: t / 1000, size: .5});
      fx({kind: 'ember', at: {x: .7 + .04 * Math.cos(t / 130) + away * .1, y: .86 - .04 * Math.abs(Math.cos(t / 120))}, k: t / 1000 + .5, size: .5});
    }
    // The Dragon lands on the left, picks up a coin rolling to her, and flies off with Benny on her back.
    if (t >= 2150 && t < 3300) {
      const land = easeOut(seg(t, 2150, 2450));
      put({sheet: 'creature', frame: t < 2750 ? 'dragon-pick' : t < 3050 ? 'dragon-coin' : 'dragon-takeoff', x: .27, y: lerp(-.1, .93, land), size: .9});
      if (t >= 2400 && t < 2900) fx({kind: 'dust', at: {x: .27, y: .93}, k: seg(t, 2400, 2900), size: 2});
      if (t >= 2200 && t < 2700) fx({kind: 'coin', at: {x: lerp(.48, .4, seg(t, 2200, 2700)), y: .92}, k: t / 1000, size: .35});
      if (t >= 2750 && t < 3200) fx({kind: 'sparkle', at: {sprite: 1, fx: .66, fy: .5}, k: seg(t, 2750, 3200), size: .8});
    }
    if (t >= 3300) {
      const k = seg(t, 3300, ENDING_MS.creature);
      put({sheet: 'chute', frame: turns(t, 200, 'fly-up', 'fly-down'), x: lerp(.35, 1.25, easeIn(k)), y: lerp(.88, .38, k), size: .9, rot: -.12});
    }
    return {};
  },
  // 5. The trap (4 s): the candle.
  piege(t, put, fx) {
    if (t < 400) fx({kind: 'flame', at: {x: .66, y: .9}, k: seg(t, 0, 400), size: 1.4});
    const benny = t < 2300 ? 'benny-stop' : t < 3100 ? (t >= 2600 && t < 2780 ? 'benny-soot-blink' : 'benny-soot') : 'benny-cough';
    if (t < 3550) {
      const i = put({sheet: 'piege', frame: benny, x: .66, y: .9, size: 1.15, squash: benny === 'benny-cough' ? 1 + .05 * Math.sin(t / 60) : 1});
      // Her tail smokes like a wick (she faces left: her tail on the right of her picture) until the Dragon blows on it.
      if (t < 2250) fx({kind: 'smoke', at: {sprite: i, fx: .9, fy: .35}, k: t / 1000, size: .7, alpha: 1 - seg(t, 1900, 2250)});
    }
    if (t >= 2150 && t < 3000) fx({kind: 'smoke', at: {x: .66, y: .8}, k: seg(t, 2150, 3000) + 10, size: 2.2, alpha: 1 - seg(t, 2500, 3000)});
    if (t >= 3150 && t < 3900) fx({kind: 'ring', at: {x: .63, y: .76}, k: seg(t, 3150, 3900), size: .7});
    // The Dragon runs in from the left, lies down to blow it out, then flies off with Benny on her back.
    if (t >= 900 && t < 3550) {
      const run = easeOut(seg(t, 900, 1550)), lying = t >= 1600;
      put({sheet: 'piege', frame: lying ? 'dragon-blow' : 'dragon-run', x: lying ? .3 : lerp(-.35, .3, run), y: .94 + (lying ? 0 : -.01 * Math.abs(Math.sin(t / 70))), size: .95});
      if (t >= 1650 && t < 2250) fx({kind: 'breath', at: {sprite: 1, fx: .97, fy: .42}, to: {x: .72, y: .84}, k: seg(t, 1650, 2250), size: .7});
    }
    if (t >= 2150 && t < 2500) fx({kind: 'poof', at: {x: .72, y: .84}, k: seg(t, 2150, 2500), size: .9});
    if (t >= 3550) {
      const k = seg(t, 3550, ENDING_MS.piege);
      put({sheet: 'piege', frame: turns(t, 200, 'fly-up', 'fly-down'), x: lerp(.42, 1.3, easeIn(k)), y: lerp(.9, .4, k), size: 1, rot: -.12});
    }
    return {};
  },
};

export const newEndingShot = (kind: EndingKind = 'chute'): EndingShot =>
  ({kind, t: 0, backdrop: 0, pan: 0, sprites: [], fx: [], fade: 0, skippable: false, done: false});

/** The ending `kind` `t` ms in, written into `out` (one shot object reused, as the cave's). */
export function endingShot(kind: EndingKind, t: number, out: EndingShot = newEndingShot(kind)): EndingShot {
  const total = ENDING_MS[kind], at = Math.max(0, Math.min(t, total));
  out.kind = kind; out.t = at; out.sprites.length = 0; out.fx.length = 0;
  const put = (s: Partial<EndingSprite> & Pick<EndingSprite, 'sheet' | 'frame' | 'x' | 'y'>) =>
    out.sprites.push({size: 1, rot: 0, alpha: 1, mirror: false, squash: 1, ...s}) - 1;
  const fx = (f: Partial<EndingFx> & Pick<EndingFx, 'kind' | 'at'>) => { out.fx.push({k: 0, size: 1, alpha: 1, ...f}); };
  const {pan = 0} = SCENES[kind](at, put, fx);
  out.backdrop = seg(at, 0, INTRO_MS); out.pan = pan;
  out.fade = seg(at, total - FADE_MS, total); out.skippable = at >= SKIP_AFTER_MS; out.done = t >= total;
  return out;
}
