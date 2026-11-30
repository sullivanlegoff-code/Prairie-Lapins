import {BENNY_RUN} from '../simulation/bennyRun';
import {GALLOP_M, cycleFrame, type PaintedName} from './bennyRunLook';

/**
 * The opening scene of « Benny Rampage » (owner, 30 Nov. 2026: « Je veux qu'au début il y ait une animation de Benny qui vole le
 * lapin dragon. […] L'animation du début doit être très travaillée. »), its timeline only: what is on screen `t` ms after « C'est
 * parti ! » (pure, no drawing; the screen, BennyRunActivity.ts, paints it). On the run's own road, seen by the run's camera:
 *
 *  1. wide shot (0 → 0.5 s): the Dragon (the island's evolved one, sitting) asleep on her hoard by the road ahead, Benny crouched;
 *  2. tiptoe (0.5 → 2.1 s): Benny creeps up behind the hoard, crouched, in little careful hops with a pause between two;
 *  3. the theft (2.1 → 2.6 s): one blow of her wand on the heap, a spray of coins flies up to the coin counter (a sight only);
 *  4. waking (2.6 → 3.0 s): an eye opens, « ! », Benny freezes, a silence;
 *  5. the roar (3.0 → 3.8 s): a quarter of a second mouth open, the screen shaking; then she leaps into the air in a burst of dust
 *     and shows as the run's Dragon seen from the front, wings spread, cross (the run's `dragon` « face »): « GRAOOOU ! », hovering
 *     over her hoard (her wing beats as a little rhythmic squash, up and down), leaning towards Benny; rings of dust, a red veil;
 *  6. the getaway (3.8 → 5.2 s): Benny back to the middle lane, galloping up to the run's start speed; the Dragon flies up and off
 *     past the top right of the screen, growing as she passes over the camera, while the run's Dragon (from behind) already rises
 *     from the bottom (`BACK_LEAD_MS` before the end): there is always a Dragon on screen.
 *
 * Then the run goes on from there without a cut: the same distance, lane, speed and gallop (`OPENING_M` m run; the calm start's
 * first coins lie past it, BENNY_RUN.calmCoinsAt).
 */

/** The shots' bounds (ms from the start of the scene). */
export const OPENING = {
  wideTo: 500,
  sneakTo: 2100,
  /** The blow: raised, swung, landing on the heap (`hitAt`), back. */
  raiseTo: 2200, swingTo: 2290, hitAt: 2290, backFrom: 2450, stealTo: 2600,
  /** Waking: an eye opens and « ! » at `eyeAt`, Benny startled. */
  eyeAt: 2700, wakeTo: 3000,
  /** The roar: mouth open on the hoard until `leapAt`, then the leap into the air (to hover height by `hoverAt`). */
  leapAt: 3250, hoverAt: 3450, roarTo: 3800,
  /** The getaway: she flies off at `liftAt` and is out of sight by `goneAt`; « Cours, Benny ! » at `runWordAt`. */
  liftAt: 4000, goneAt: 5000, runWordAt: 4350,
} as const;
/** The whole scene (ms). */
export const OPENING_MS = 5200;
/** The run's Dragon (seen from behind) starts rising from the bottom this long before the scene's end, so that the two overlap. */
export const BACK_LEAD_MS = 450;
/** Benny's little hops on tiptoe, how far they take her (m), how high each one is (m), the share of a step spent hopping. */
export const SNEAK_STEPS = 4, SNEAK_M = 3.4, HOP_UP = .16, HOP_SHARE = .5;
/** How long the getaway's gallop takes to reach the run's start speed (s); she gets to it exactly at the scene's end. */
const FLEE_S = (OPENING_MS - OPENING.roarTo) / 1000;
/** How far Benny has run when the run takes over (m). */
export const OPENING_M = SNEAK_M + BENNY_RUN.speedStart * FLEE_S * 2 / 3;
/** How far towards the right lane she creeps (lanes from the middle one), then back to the middle for the getaway. */
export const SNEAK_ASIDE = .4;
/** The hoard: `x` m right of the road's middle (in the right lane), `z` m along the road from Benny's start; the Dragon sitting on it
 *  is `high` m tall, raised `seat` m on her heap; `scale` the size of the heap's pieces. Flying (the run's « face » painting), her
 *  picture is `face` m wide, its middle `hover` m over her seat. (30 Nov., after the first captures: bigger, so that she towers over Benny, nearer the middle.) */
export const HOARD = {x: 2, z: 7.6, high: 4.5, seat: .42, scale: 1.3, face: 5.2, hover: 1.6} as const;
/** The camera's rise over the wide shot (m above its running height), coming down to Benny as she creeps. */
export const WIDE_LIFT = 1.6;

/** Something that happens once, at `at` ms (the screen plays it once: sounds, words, sprays). `n` numbers the steps and the coins. */
export type OpeningCueKind = 'title' | 'step' | 'hit' | 'coin' | 'eye' | 'roar' | 'leap' | 'flee' | 'lift' | 'run';
export interface OpeningCue {readonly at: number; readonly kind: OpeningCueKind; readonly n: number}
/** The coins of the spray that land on the counter, each with its own clink, climbing in pitch. */
export const LOOT_COINS = 6, LOOT_FLY_MS = 620, LOOT_GAP_MS = 55;
/** When each hop lands. */
const stepAt = (n: number) => OPENING.wideTo + (n + HOP_SHARE) / SNEAK_STEPS * (OPENING.sneakTo - OPENING.wideTo);
export const OPENING_CUES: readonly OpeningCue[] = ([
  {at: 0, kind: 'title', n: 0},
  ...Array.from({length: SNEAK_STEPS}, (_, n) => ({at: stepAt(n), kind: 'step' as const, n})),
  {at: OPENING.hitAt, kind: 'hit', n: 0},
  ...Array.from({length: LOOT_COINS}, (_, n) => ({at: OPENING.hitAt + LOOT_FLY_MS + n * LOOT_GAP_MS, kind: 'coin' as const, n})),
  {at: OPENING.eyeAt, kind: 'eye', n: 0},
  {at: OPENING.wakeTo, kind: 'roar', n: 0},
  {at: OPENING.leapAt, kind: 'leap', n: 0},
  {at: OPENING.roarTo, kind: 'flee', n: 0},
  {at: OPENING.liftAt, kind: 'lift', n: 0},
  {at: OPENING.runWordAt, kind: 'run', n: 0},
] as OpeningCue[]).sort((a, b) => a.at - b.at);

export type OpeningShotName = 'wide' | 'sneak' | 'steal' | 'wake' | 'roar' | 'flee' | 'done';
/** The Dragon: sitting (the island's painting) asleep, waking, mouth open; then flying (the run's « face »): hovering, flying off. */
export type DragonMood = 'sleep' | 'wake' | 'roar' | 'hover' | 'rise';
/** The scene at one moment. Distances in metres, the camera's lift in metres, the shake in pixels, the rest from 0 to 1. */
export interface OpeningShot {
  shot: OpeningShotName;
  /** Benny: how far along the road, how fast (m/s), how far aside from her lane (lanes), her picture, a tremble (m), a hop (m up). */
  distance: number; speed: number; aside: number; sheet: PaintedName; frame: string; mirror: boolean; tremble: number; hop: number;
  /** The camera's rise over its running height. */
  lift: number;
  /** The Dragon: her mood, whether she shows as the flying « face », eyes shut, mouth open, her breath (her height's scale), her
   *  wing's turn (rad), how high she is over her seat (m: hovering or flying), how far she has come along the road (m) and across it
   *  (m, to the right), her lean (rad, negative towards Benny), the squash of her wing beat (her height's scale), how much she shows,
   *  the « ! » over her head, the « z » of her sleep. */
  dragon: DragonMood; flying: boolean; eyesShut: boolean; mouthOpen: boolean; breath: number; wing: number; up: number; follow: number; drift: number;
  lean: number; squash: number; alpha: number; alert: number; snore: number;
  /** How far up from the bottom the run's Dragon (seen from behind) has risen, 0 to 1 (it starts `BACK_LEAD_MS` before the end). */
  back: number;
  /** The screen shaking (px), the red veil at its edges, the rings of dust from the hoard (-1: none), the speed lines. */
  shake: number; veil: number; ring: number; streaks: number;
  /** How many of OPENING_CUES are due by now (the screen plays those it has not played yet). */
  cues: number;
}
export const newOpeningShot = (): OpeningShot => ({shot: 'wide', distance: 0, speed: 0, aside: 0, sheet: 'benny-actions2', frame: 'crouch', mirror: false, tremble: 0, hop: 0,
  lift: WIDE_LIFT, dragon: 'sleep', flying: false, eyesShut: true, mouthOpen: false, breath: 1, wing: 0, up: 0, follow: 0, drift: 0, lean: 0, squash: 1, alpha: 1,
  alert: 0, snore: 1, back: 0, shake: 0, veil: 0, ring: -1, streaks: 0, cues: 0});

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => { const k = clamp01(v); return k * k * (3 - 2 * k); };
/** Her gallop's pictures, named once (no string made a frame). */
const GALLOP = ['run-1', 'run-2', 'run-3', 'run-4', 'run-5', 'run-6', 'run-7', 'run-8'] as const;
const gallop = (distance: number, stride: number) => GALLOP[cycleFrame(distance, stride, 8) - 1];
/** How far she has crept by `s` (0 to 1 through the tiptoe): each hop carries her a step forward, then she waits, never back. */
const crept = (s: number) => { const n = Math.min(SNEAK_STEPS - 1, Math.floor(s * SNEAK_STEPS)), within = s * SNEAK_STEPS - n;
  return SNEAK_M / SNEAK_STEPS * (n + smooth(within / HOP_SHARE)); };
/** How far she has run by `u` (0 to 1 through the getaway): her speed climbing to the start speed, V (2u - u²). */
const fled = (u: number) => BENNY_RUN.speedStart * FLEE_S * (u * u - u * u * u / 3);
/** Flying: her wing beat as a squash (down on the downstroke) and a rise and fall with it. */
const beat = (o: OpeningShot, t: number) => { const p = Math.sin(t / 72); o.squash = 1 - .07 * (.5 + .5 * p); return .16 * Math.sin(t / 72 + 1.2); };

/** The scene `t` ms after its start, written into `into` (a new one if left out: the screen passes its own, so that nothing is
 *  made each frame). Past `OPENING_MS` it holds its last moment ('done'). */
export function openingShot(t: number, into: OpeningShot = newOpeningShot()): OpeningShot {
  const o = into, O = OPENING, V = BENNY_RUN.speedStart;
  t = Math.max(0, t);
  // Defaults: Benny still and upright in her lane, the Dragon asleep on her hoard, the screen at rest.
  o.mirror = false; o.tremble = 0; o.hop = 0; o.speed = 0; o.shake = 0; o.veil = 0; o.ring = -1; o.streaks = 0; o.alert = 0;
  o.up = 0; o.follow = 0; o.drift = 0; o.lean = 0; o.squash = 1; o.alpha = 1; o.flying = false;
  o.mouthOpen = false; o.eyesShut = t < O.eyeAt; o.snore = t < O.stealTo ? 1 : clamp01(1 - (t - O.stealTo) / 250);
  o.breath = 1 + .028 * Math.sin(2 * Math.PI * t / 1700); o.wing = .03 * Math.sin(t / 900); o.dragon = 'sleep';
  o.back = clamp01((t - (OPENING_MS - BACK_LEAD_MS)) / BACK_LEAD_MS);
  // The camera: high over the wide shot, coming down to Benny as she creeps.
  o.lift = WIDE_LIFT * (1 - smooth((t - 250) / 1300));
  // The cues due.
  let n = 0; while (n < OPENING_CUES.length && OPENING_CUES[n].at <= t) n++; o.cues = n;
  if (t < O.wideTo) {
    o.shot = 'wide'; o.distance = 0; o.aside = 0; o.sheet = 'benny-actions2'; o.frame = 'crouch';
  } else if (t < O.sneakTo) {
    // On tiptoe: crouched all the way, a little careful hop forward, then a pause, and again.
    const span = (O.sneakTo - O.wideTo) / 1000, s = (t - O.wideTo) / (O.sneakTo - O.wideTo), within = (s * SNEAK_STEPS) % 1, k = within / HOP_SHARE;
    o.shot = 'sneak'; o.distance = crept(s); o.aside = SNEAK_ASIDE * smooth(s * 1.15);
    o.speed = k < 1 ? SNEAK_M / SNEAK_STEPS / (span / SNEAK_STEPS * HOP_SHARE) * 6 * k * (1 - k) : 0;
    o.hop = k < 1 ? HOP_UP * Math.sin(Math.PI * k) : 0;
    o.sheet = 'benny-actions2'; o.frame = 'crouch';
    // (Waiting between two hops, she leans a little, listening.)
    o.tremble = k < 1 ? 0 : .03 * Math.sin(Math.PI * (k - 1) / (1 / HOP_SHARE - 1));
  } else if (t < O.stealTo) {
    // The blow on the heap: raised, swung, landing (to her right, where the hoard is), back.
    o.shot = 'steal'; o.distance = SNEAK_M; o.aside = SNEAK_ASIDE; o.sheet = 'benny-coup';
    o.frame = t < O.raiseTo ? 'raise' : t < O.swingTo ? 'swing' : t < O.backFrom ? 'hit' : 'back';
    o.breath = 1 + .028 * Math.sin(2 * Math.PI * t / 1700) + (t > O.hitAt ? .015 * Math.sin((t - O.hitAt) / 40) * (1 - clamp01((t - O.hitAt) / 300)) : 0);
  } else if (t < O.wakeTo) {
    // An eye opens: « ! » springs over her head; Benny startled, frozen; a silence.
    o.shot = 'wake'; o.distance = SNEAK_M; o.aside = SNEAK_ASIDE; o.dragon = 'wake'; o.wing = 0; o.breath = 1;
    o.sheet = 'benny-actions2'; o.frame = t < O.eyeAt ? 'crouch' : 'bump';
    o.alert = t < O.eyeAt ? 0 : clamp01((t - O.eyeAt) / 90);
  } else if (t < O.roarTo) {
    // The roar: a moment mouth open on her hoard (the screen shakes), then she leaps up, cross, and hovers over it, beating her
    // wings, leaning towards Benny; dust rings, a red veil.
    const r = (t - O.wakeTo) / (O.roarTo - O.wakeTo);
    o.shot = 'roar'; o.distance = SNEAK_M; o.aside = SNEAK_ASIDE; o.eyesShut = false;
    o.shake = 15 * (1 - r) ** 1.4; o.veil = .6 * Math.sin(Math.PI * clamp01(r * 1.15)); o.ring = t < O.leapAt ? -1 : clamp01((t - O.leapAt) / (O.roarTo - O.leapAt));
    o.sheet = 'benny-actions2'; o.frame = t < O.leapAt + 100 ? 'bump' : 'crouch'; o.tremble = .035 * Math.sin(t / 23) * (1 - r * .6);
    if (t < O.leapAt) { o.dragon = 'roar'; o.mouthOpen = true; o.breath = 1 + .05 * smooth((t - O.wakeTo) / 120); o.wing = .3 * Math.sin((t - O.wakeTo) / 45); }
    else {
      const k = (t - O.leapAt) / (O.hoverAt - O.leapAt);
      o.dragon = 'hover'; o.flying = true; o.breath = 1;
      // The leap: up out of her seat (a little past her hover height, then settling), then her wing beats.
      o.up = HOARD.hover * (k < 1 ? 1 - (1 - k) * (1 - k) + .25 * Math.sin(Math.PI * k) : 1) + (k < 1 ? 0 : beat(o, t));
      o.lean = -.13 * smooth(k);
    }
  } else {
    // The getaway: back to the middle lane, galloping faster and faster up to the start speed; the Dragon hovers a moment more,
    // then flies up and away past the top right, growing as she passes over the camera.
    const u = clamp01((t - O.roarTo) / (OPENING_MS - O.roarTo));
    o.shot = t < OPENING_MS ? 'flee' : 'done'; o.distance = SNEAK_M + fled(u); o.speed = V * (2 * u - u * u);
    o.aside = SNEAK_ASIDE * (1 - smooth((t - O.roarTo) / 500));
    o.sheet = 'benny-galop'; o.frame = gallop(o.distance, GALLOP_M);
    o.streaks = smooth((t - O.roarTo - 300) / 700);
    o.eyesShut = false; o.flying = true; o.breath = 1;
    const bob = beat(o, t);
    if (t < O.liftAt) { o.dragon = 'hover'; o.up = HOARD.hover + bob; o.lean = -.13; }
    else {
      const k = clamp01((t - O.liftAt) / (O.goneAt - O.liftAt));
      o.dragon = 'rise'; o.up = HOARD.hover + bob * (1 - k) + 11 * k * k; o.drift = 2.6 * k; o.follow = 3 * k; o.lean = -.13 + .45 * smooth(k);
      o.shake = t - O.liftAt < 220 ? 4 * (1 - (t - O.liftAt) / 220) : 0;
      o.alpha = 1 - smooth((t - O.goneAt + 150) / 150);
    }
  }
  return o;
}
