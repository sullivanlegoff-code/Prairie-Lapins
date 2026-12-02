import RUN_ART from '../config/bennyRunArt.json';
import {RUN_GUESTS} from '../config/bennyRunGuests';
import type {SpeciesId} from '../config/species';

/**
 * « Benny Rampage »: the paintings of the island's rabbits who come into the run (owner's picks of 1 Dec. 2026, rules in
 * src/simulation/bennyRun.ts, table in src/config/bennyRunGuests.ts). Their atlases are not loaded with the run's (`PAINTED`): each is
 * loaded when its rabbit is laid on the road ahead (some seconds before it shows), kept for the run, and let go with the run's
 * pictures (an iPhone's memory).
 */
type Atlas = {image: string; size: number; frames: Record<string, number[]>};
const ATLASES = RUN_ART as unknown as Record<string, Atlas>;

/** The atlases of the rabbits of the table (one each). */
export const GUEST_ATLASES: readonly string[] = [...new Set(RUN_GUESTS.map(r => r.atlas))];

/** The pictures drawn of each, by what it is doing (all in its atlas: tests/benny-run-guests-draw.test.ts). */
export const GUEST_FRAMES = {
  volant: {wait: ['wait-1', 'wait-2'], carry: ['carry-1', 'carry-2']},
  // (Running beside Benny, 2 Dec. 2026: his nodding and his waving, with a hop: no new painting.)
  dadi: {wait: ['wait-1', 'wait-2'], run: ['wait-1', 'wait-2'], boom: ['boom'], wave: ['wave']},
  phoenix: {fly: ['fly-1', 'fly-2'], turn: ['turn'], feather: ['feather-1', 'feather-2']},
  feu: {run: ['run-1', 'run-2'], cross: ['cross-1', 'cross-2'], flame: ['flame-1', 'flame-2']},
} as const satisfies Partial<Record<SpeciesId, Record<string, readonly string[]>>>;

/** How tall each is next to Benny, as on the island (Dadi from his evolved sprite, a little taller). */
export const GUEST_HEIGHT: Partial<Record<SpeciesId, number>> = {volant: 1, dadi: 1.05, phoenix: .92, feu: .7};
/** How much of its atlas's square (one square for all its pictures) the rabbit's own drawing fills in height (measured on the
 *  atlases): the square is drawn `height / share` tall so that the rabbit stands at its height. */
const SHARE: Record<string, number> = {'invite-volant': .66, 'invite-dadi': .89, 'invite-phoenix': .6, 'invite-feu': .6};
/** How tall Benny's running painting stands (m, at her feet's scale): her square (`BENNY_SIZE × PAINTED_BENNY`) and the share of
 *  it her drawing fills. */
export const bennyDrawnHeight = (bennySize: number, paintedBenny: number) => bennySize * paintedBenny * .93;
/** The side of a rabbit's square (in the unit of `bennyHeight`). */
export const guestSquare = (atlas: string, species: SpeciesId, bennyHeight: number) => bennyHeight * (GUEST_HEIGHT[species] ?? 1) / (SHARE[atlas] ?? .8);
/** The trap's things, sized on the road: a planted feather this tall, a lane's piece of the line of flames this wide (m). */
export const FEATHER_HIGH = 2.4, FLAME_WIDE = 2.4, FEATHER_WIDE = 1.6;
/** Share of the square: the burning feather's height, a piece of flames' width (measured). */
export const FEATHER_SHARE = .5, FLAME_SHARE = .78;

/** How long the rabbit's line stays in its bubble (ms) and how long Dadi's wave of bass runs along the road. */
export const GUEST_BUBBLE_MS = 2500, GUEST_WAVE_MS = 700;

export interface GuestPictures {
  /** Starts loading a rabbit's atlas (once a run). */
  load(atlas: string): void;
  ready(atlas: string): boolean;
  /** One picture: its square `side` px, the drawing's foot at (x, bottom); false while it has not loaded. */
  draw(c: CanvasRenderingContext2D, atlas: string, frame: string, x: number, bottom: number, side: number, mirror?: boolean): boolean;
  /** Lets go of them all (the run closed). */
  release(): void;
  /** The atlases asked for so far (for the laboratory and the tests). */
  loaded(): string[];
}
export function guestPictures(base: string): GuestPictures {
  const pics = new Map<string, {image: HTMLImageElement; ready: boolean}>();
  return {
    load(atlas) {
      const at = ATLASES[atlas]; if (!at || pics.has(atlas)) return;
      const image = new Image(), pic = {image, ready: false}; image.decoding = 'async'; pics.set(atlas, pic);
      image.onload = () => { void (typeof image.decode === 'function' ? image.decode() : Promise.resolve()).catch(() => undefined).then(() => { if (pics.get(atlas) === pic) pic.ready = true; }); };
      image.src = `${base}${at.image}`;
    },
    ready: atlas => pics.get(atlas)?.ready ?? false,
    draw(c, atlas, frame, x, bottom, side, mirror = false) {
      const pic = pics.get(atlas), at = ATLASES[atlas], rect = at?.frames[frame]; if (!pic?.ready || !rect) return false;
      c.save(); c.translate(x, bottom); if (mirror) c.scale(-1, 1);
      c.drawImage(pic.image, rect[0], rect[1], at.size, at.size, -side / 2, -side * .98, side, side); c.restore(); return true;
    },
    release() { for (const pic of pics.values()) { pic.image.onload = null; pic.image.src = ''; } pics.clear(); },
    loaded: () => [...pics.keys()],
  };
}

/** Kept under the run's top bar (hearts, score, counters: about 90 px tall). */
const TOP_BAR = 96;
/** A rabbit's line in a bubble over it (the end scene's bubbles), its point towards (x, y), kept on the screen. */
export function speechBubble(c: CanvasRenderingContext2D, text: string, x: number, y: number, screenWidth: number, alpha: number): void {
  const px = Math.round(Math.max(15, Math.min(20, screenWidth * .045)));
  c.save(); c.globalAlpha *= alpha; c.font = `800 ${px}px system-ui`;
  const w = Math.min(screenWidth - 24, c.measureText(text).width + px * 1.4), h = px * 2, left = Math.max(12, Math.min(screenWidth - 12 - w, x - w / 2));
  const top = Math.max(TOP_BAR, y - h - px * .7), tip = Math.max(left + 14, Math.min(left + w - 14, x));
  c.fillStyle = '#fff8e8'; c.strokeStyle = '#6b5a3a'; c.lineWidth = 2;
  c.beginPath(); c.roundRect(left, top, w, h, 12); c.fill(); c.stroke();
  // Its point, towards the rabbit.
  c.beginPath(); c.moveTo(tip - 8, top + h - 1); c.lineTo(tip, top + h + px * .6); c.lineTo(tip + 8, top + h - 1); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#fff8e8'; c.fillRect(tip - 7, top + h - 3, 14, 3);
  c.fillStyle = '#3b3326'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, left + w / 2, top + h / 2 + 1);
  c.restore();
}
