import {BENNY_RUN} from '../simulation/bennyRun';
import {GALLOP_M, cycleFrame} from './bennyRunLook';

/**
 * The start of « Benny Rampage » in the Dragon's cave (owner, 1 Dec. 2026: « Je veux que quand on lance le jeu on voit benny dans
 * la grotte du dragon. Je veux que Benny agisse normalement dans la grotte. un seul message sur l'écran en haut "touche pour
 * commencer à jouer". Quand on touche le lapin dragon nous repère et commence à nous pourchasser. […] Je veux une vraie animation
 * quand on lance le jeu. »), its timeline only: pure, no drawing (the screen, BennyRunActivity.ts, paints it).
 *
 * Before the touch the cave waits, without a time limit: the Dragon asleep on her hoard, Benny as in her enclosure
 * (bennyRunIdle.ts). Then, `t` ms after the touch:
 *
 *  1. Benny freezes, ears up (0 → 0.35 s);
 *  2. the Dragon opens an eye, « ! » over her head, a silence (0.35 → 0.9 s);
 *  3. the roar (0.9 → 1.45 s): mouth open, her wing beating hard, the screen shaking, rings of dust, coins rolling off the heap,
 *     a red veil; then she leaps into the air as the run's Dragon seen from the front (`dragon` « face »), hovering over her hoard;
 *  4. Benny bolts (from 1.8 s): her gallop seen from behind, in the middle of the path, towards the way out; the cave grows around
 *     its way out (a dolly forward of 1.3 s, ×1 to ×`ZOOM_TO`, fading at the end) while the run's road already goes by behind it;
 *  5. the flying Dragon passes over the camera and is gone, as the run's Dragon (from behind) rises behind Benny (`BACK_LEAD_MS`
 *     before the end): there is always a Dragon on screen.
 *
 * Then the run goes on from there without a cut: the same distance, lane, speed and gallop (`CAVE_M` m run; the calm start's
 * first coins lie past them, BENNY_RUN.calmCoinsAt).
 */

/** The cave's picture (public/assets/benny-run/grotte.webp, made by scripts/prepare-benny-run-cave.mjs from the approved painting
 *  B: its band from 10 % to 90 % of the width, 1248 px high) and its useful points, as shares of its width and height: the middle
 *  of the way out (drawn on the run's vanishing point, see HORIZON), the hoard (the middle and top of its flat top, its foot, its
 *  sides). On screen: Benny's feet and height (shares of the screen's height, across in shares of its width, her little hops kept
 *  between `path`), the Dragon's height sitting (share of the screen's height). */
export const CAVE = {
  picture: {url: 'assets/benny-run/grotte.webp', width: 666, height: 1248},
  exit: {x: .5, y: .232},
  hoard: {x: .72, top: .435, foot: .585, left: .44, right: .96},
  benny: {x: .47, feet: .82, high: .16, path: [.36, .6]},
  dragonHigh: .24,
} as const;

/** The moments after the touch (ms). */
export const CHASE = {
  /** An eye opens and « ! » (`eyeAt`); the roar (`roarAt`), until she leaps up (`leapAt`), at her hover height by `hoverAt`. */
  eyeAt: 350, roarAt: 900, leapAt: 1450, hoverAt: 1650,
  /** Benny bolts (`fleeAt`), the dolly forward starts (`zoomFrom`), the Dragon flies off (`liftAt`, out of sight by `goneAt`), the
   *  cave fades out from `fadeFrom` to the end. */
  fleeAt: 1800, zoomFrom: 1900, liftAt: 2100, goneAt: 2950, fadeFrom: 2750,
} as const;
/** The whole animation (ms). */
export const CHASE_MS = 3200;
/** The run's Dragon (seen from behind) starts rising from the bottom this long before the end, so that the two overlap. */
export const BACK_LEAD_MS = 450;
/** How much the cave has grown around its way out at the end. */
export const ZOOM_TO = 3.6;
/** How high she hovers over her seat (her sitting height's share). */
export const HOVER = .5;
/** How long Benny's gallop takes to reach the run's start speed (s); she gets to it exactly at the end. */
const FLEE_S = (CHASE_MS - CHASE.fleeAt) / 1000;
/** How far Benny has run when the run takes over (m). */
export const CAVE_M = BENNY_RUN.speedStart * FLEE_S * 2 / 3;

/** Something that happens once, at `at` ms (the screen plays it once: sounds, dust, coins). */
export type ChaseCueKind = 'eye' | 'roar' | 'leap' | 'flee' | 'lift';
export interface ChaseCue {readonly at: number; readonly kind: ChaseCueKind}
export const CHASE_CUES: readonly ChaseCue[] = [
  {at: CHASE.eyeAt, kind: 'eye'}, {at: CHASE.roarAt, kind: 'roar'}, {at: CHASE.leapAt, kind: 'leap'}, {at: CHASE.fleeAt, kind: 'flee'}, {at: CHASE.liftAt, kind: 'lift'},
];

/** Benny: waiting as in her enclosure, frozen on the alert, or galloping off (the run's pictures from behind). */
export type CaveBenny = 'idle' | 'alert' | 'flee';
/** The Dragon: sitting (the island's painting) asleep, waking, mouth open; then flying (the run's « face »): hovering, flying off. */
export type CaveDragon = 'sleep' | 'wake' | 'roar' | 'hover' | 'rise';
/** The cave at one moment. Distances in metres, the shake in pixels, the rest from 0 to 1 unless said. */
export interface CaveShot {
  /** Benny: her state, how far she has come from her spot in the cave to her place in the run (0 to 1), how far along the road and
   *  how fast (m/s), her gallop's picture, a tremble (her height's share). */
  benny: CaveBenny; move: number; distance: number; speed: number; frame: string; tremble: number;
  /** The cave: how much it has grown around its way out, how much it shows. */
  zoom: number; alpha: number;
  /** The Dragon: her mood, whether she shows as the flying « face », eyes shut, mouth open, her breath (her height's scale), her
   *  wing's turn (rad), how high over her seat (her height's share), how far into flying off (0 to 1), her lean (rad, negative
   *  towards Benny), the squash of her wing beat, how much she shows, the « ! » over her head, the « z » of her sleep. */
  dragon: CaveDragon; flying: boolean; eyesShut: boolean; mouthOpen: boolean; breath: number; wing: number; up: number; rise: number;
  lean: number; squash: number; dragonAlpha: number; alert: number; snore: number;
  /** How far up from the bottom the run's Dragon (seen from behind) has risen, 0 to 1. */
  back: number;
  /** The screen shaking (px), the red veil at its edges, the rings of dust from the hoard (-1: none), the speed lines. */
  shake: number; veil: number; ring: number; streaks: number;
  /** How many of CHASE_CUES are due by now. */
  cues: number;
}
export const newCaveShot = (): CaveShot => ({benny: 'idle', move: 0, distance: 0, speed: 0, frame: 'run-1', tremble: 0, zoom: 1, alpha: 1,
  dragon: 'sleep', flying: false, eyesShut: true, mouthOpen: false, breath: 1, wing: 0, up: 0, rise: 0, lean: 0, squash: 1, dragonAlpha: 1, alert: 0, snore: 1,
  back: 0, shake: 0, veil: 0, ring: -1, streaks: 0, cues: 0});

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => { const k = clamp01(v); return k * k * (3 - 2 * k); };
/** Her gallop's pictures, named once (no string made a frame). */
const GALLOP = ['run-1', 'run-2', 'run-3', 'run-4', 'run-5', 'run-6', 'run-7', 'run-8'] as const;
/** How far she has run by `u` (0 to 1 through the getaway): her speed climbing to the start speed, V (2u - u²). */
const fled = (u: number) => BENNY_RUN.speedStart * FLEE_S * (u * u - u * u * u / 3);
/** Flying: her wing beat as a squash (down on the downstroke) and a rise and fall with it (her height's share). */
const beat = (o: CaveShot, t: number) => { o.squash = 1 - .07 * (.5 + .5 * Math.sin(t / 72)); return .035 * Math.sin(t / 72 + 1.2); };

/** The cave while it waits (`t` ms since it opened): the Dragon asleep, breathing slowly. */
export function waitingShot(t: number, into: CaveShot = newCaveShot()): CaveShot {
  return caveShot(-1, into, t);
}

/** The animation `t` ms after the touch (negative: still waiting), written into `into` (the screen passes its own, so that nothing is
 *  made each frame); `clock` drives the sleeping Dragon's breath while she waits. Past `CHASE_MS` it holds its last moment. */
export function caveShot(t: number, into: CaveShot = newCaveShot(), clock = t): CaveShot {
  const o = into, C = CHASE, V = BENNY_RUN.speedStart;
  // Defaults: Benny waiting on her spot, the Dragon asleep on her hoard, the cave whole, the screen at rest.
  o.benny = t < 0 ? 'idle' : 'alert'; o.move = 0; o.distance = 0; o.speed = 0; o.frame = GALLOP[0]; o.tremble = 0; o.zoom = 1; o.alpha = 1;
  o.flying = false; o.mouthOpen = false; o.eyesShut = t < C.eyeAt; o.snore = t < 0 ? 1 : clamp01(1 - (t - C.eyeAt) / 250);
  o.breath = 1 + .028 * Math.sin(2 * Math.PI * clock / 2400); o.wing = .03 * Math.sin(clock / 1100); o.dragon = 'sleep';
  o.up = 0; o.rise = 0; o.lean = 0; o.squash = 1; o.dragonAlpha = 1; o.alert = 0;
  o.back = clamp01((t - (CHASE_MS - BACK_LEAD_MS)) / BACK_LEAD_MS); o.shake = 0; o.veil = 0; o.ring = -1; o.streaks = 0;
  let n = 0; while (n < CHASE_CUES.length && CHASE_CUES[n].at <= t) n++; o.cues = n;
  if (t < 0) return o;
  // The « ! » springs over her head as her eye opens, and stays until she leaps.
  if (t >= C.eyeAt && t < C.leapAt) { o.alert = clamp01((t - C.eyeAt) / 90); o.dragon = 'wake'; o.wing = 0; o.breath = 1; }
  if (t >= C.roarAt && t < C.leapAt) {
    // The roar: mouth open, her wing beating hard, her chest swelling; the screen shakes, a red veil, rings of dust.
    o.dragon = 'roar'; o.mouthOpen = true; o.breath = 1 + .05 * smooth((t - C.roarAt) / 120); o.wing = .35 * Math.sin((t - C.roarAt) / 45);
  }
  if (t >= C.roarAt && t < C.fleeAt + 300) {
    const r = (t - C.roarAt) / (C.fleeAt + 300 - C.roarAt);
    o.shake = 14 * (1 - r) ** 1.4; o.veil = .6 * Math.sin(Math.PI * clamp01(r * 1.25)); o.ring = clamp01((t - C.roarAt) / 900);
    if (o.ring >= 1) o.ring = -1;
    if (t < C.fleeAt) o.tremble = .012 * Math.sin(t / 23) * (1 - r * .6);
  }
  if (t >= C.leapAt) {
    // The leap: up out of her seat (a little past her hover height, then settling), her wing beats, leaning towards Benny.
    const k = (t - C.leapAt) / (C.hoverAt - C.leapAt);
    o.dragon = t < C.liftAt ? 'hover' : 'rise'; o.flying = true; o.breath = 1; o.eyesShut = false;
    o.up = HOVER * (k < 1 ? 1 - (1 - k) * (1 - k) + .25 * Math.sin(Math.PI * k) : 1) + (k < 1 ? 0 : beat(o, t));
    o.lean = -.13 * smooth(k);
    if (t >= C.liftAt) {
      // Flying off, up and over the camera, growing; gone by `goneAt`.
      o.rise = clamp01((t - C.liftAt) / (C.goneAt - C.liftAt)); o.lean = -.13 + .4 * smooth(o.rise);
      o.dragonAlpha = 1 - smooth((t - C.goneAt + 180) / 180);
      if (t - C.liftAt < 220) o.shake = Math.max(o.shake, 4 * (1 - (t - C.liftAt) / 220));
    }
  }
  if (t >= C.fleeAt) {
    // Benny bolts: from her spot to the middle of the path, galloping faster and faster up to the start speed.
    const u = clamp01((t - C.fleeAt) / (CHASE_MS - C.fleeAt));
    o.benny = 'flee'; o.move = smooth((t - C.fleeAt) / 650); o.distance = fled(u); o.speed = V * (2 * u - u * u);
    o.frame = GALLOP[cycleFrame(o.distance, GALLOP_M, 8) - 1]; o.streaks = smooth((t - C.fleeAt - 300) / 700);
  }
  // The dolly forward into the way out (slow, then faster), the cave fading out at the end.
  const z = clamp01((t - C.zoomFrom) / (CHASE_MS - C.zoomFrom));
  o.zoom = 1 + (ZOOM_TO - 1) * z ** 1.7; o.alpha = 1 - smooth((t - C.fadeFrom) / (CHASE_MS - C.fadeFrom));
  return o;
}
