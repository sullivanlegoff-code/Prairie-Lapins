import {BENNY_ATLAS, BENNY_FRAMES, type BennyFrameName} from '../config/bennyArt';
import {rabbitArt} from '../config/rabbitArt';
import {BennyClock, bennyBody, bennyShadow, hopTravel, type BennyActState} from '../display/bennyTimeline';
import {preferWebp} from '../display/webpTwins';

/**
 * Benny waiting in the Dragon's cave before a run (owner, 1 Dec. 2026: « Je veux que Benny soit ici et fasse les animations qu'elle
 * fait dans l'enclos. »): exactly her enclosure's Benny, drawn on the run's canvas. The same pictures (her rest sprite A1,
 * benny-v1, and her painted atlas), the same rhythm (BennyClock, bennyBody, bennyShadow, hopTravel of src/display/bennyTimeline.ts)
 * and the same drawing as BennyView.show (src/display/bennyView.ts): A1 at rest, a `whole` or `pose` picture instead of it, or a
 * `patch` (blink) over it.
 *
 * Memory (iPhone): her atlas is 2035 × 2786, about 22 MB decoded. It is loaded only when the cave opens (`load`) and let go as
 * soon as the run starts (`release`); until it is ready she stays on A1. Her little hops across stay on the path, between two
 * shares of the screen's width, turning round where there is no room ahead.
 */
type AtlasRect = {frame: {x: number; y: number; w: number; h: number}; spriteSourceSize: {x: number; y: number; w: number; h: number}};
/** How far one hop carries her across (her height's share). */
export const IDLE_HOP = .3;

export interface BennyIdle {
  /** Starts loading her atlas (once; the rest sprite A1 is loaded by `loadSprite`, with the run's pictures). */
  load(): void;
  loadSprite(): void;
  /** Lets go of her atlas (the run started or the screen closed); `all` lets go of A1 too. */
  release(all?: boolean): void;
  readonly atlasReady: boolean;
  readonly spriteReady: boolean;
  /** Back to the middle of her path, on A1, her clock fresh. */
  reset(): void;
  /** One step of her clock (ms), her hops carrying her across between `left` and `right` (px). */
  step(dt: number, reduced: boolean, left: number, right: number, height: number): void;
  /** Where she is across (px), and the way she faces (1 right, -1 left). */
  readonly x: number; readonly facing: 1 | -1;
  /** Her picture now (null: A1), or the one given; the screen draws it with `draw`. */
  frame(): BennyFrameName | null;
  /** Draws her, feet at (x, feet), A1 `high` px tall, with her ground shadow; `frame` instead of her own if given. */
  draw(c: CanvasRenderingContext2D, x: number, feet: number, high: number, now: number, frame?: BennyFrameName | null, facing?: 1 | -1): boolean;
}

export function createBennyIdle(): BennyIdle {
  const art = rabbitArt('benny')!, sprite = BENNY_FRAMES.sprite, anchor = BENNY_FRAMES.anchor;
  /** Her A1 picture's pixels per meadow unit (the shadow's offsets are in meadow units). */
  const unitPx = art.width / art.worldWidth;
  let clock = new BennyClock('benny-grotte');
  const atlas: {image: HTMLImageElement | null; frames: Record<string, AtlasRect> | null; ready: boolean; round: number} = {image: null, frames: null, ready: false, round: 0};
  const a1: {image: HTMLImageElement | null; ready: boolean} = {image: null, ready: false};
  /** Where she stands across the screen (px; NaN until the first step puts her in the middle), the way she faces, her hop's ends. */
  let x = NaN, facing: 1 | -1 = 1, from = 0, to = 0, hopping: BennyActState | null = null;
  const drop = (image: HTMLImageElement | null) => { if (image) { image.onload = null; image.onerror = null; image.src = ''; } };
  return {
    load() {
      if (atlas.image) return;
      const round = ++atlas.round, image = new Image(); image.decoding = 'async'; atlas.image = image;
      const loaded = new Promise<void>(done => { image.onload = () => done(); });
      image.src = BENNY_ATLAS.url;
      void fetch(BENNY_ATLAS.atlas).then(r => r.json() as Promise<{frames: Record<string, AtlasRect>}>).then(async json => {
        await loaded; if (round !== atlas.round || !atlas.image) return;
        if (typeof image.decode === 'function') await image.decode().catch(() => undefined);
        if (round === atlas.round && atlas.image) { atlas.frames = json.frames; atlas.ready = true; }
      }, () => undefined);
    },
    loadSprite() {
      if (a1.image) return;
      const image = new Image(); image.decoding = 'async'; a1.image = image;
      image.onload = () => { a1.ready = true; }; image.src = preferWebp(art.url);
    },
    release(all = false) {
      atlas.round++; drop(atlas.image); atlas.image = null; atlas.frames = null; atlas.ready = false;
      if (all) { drop(a1.image); a1.image = null; a1.ready = false; }
    },
    get atlasReady() { return atlas.ready; },
    get spriteReady() { return a1.ready; },
    reset() { clock = new BennyClock('benny-grotte'); x = NaN; facing = 1; hopping = null; },
    step(dt, reduced, left, right, height) {
      if (Number.isNaN(x)) x = (left + right) / 2;
      x = Math.min(right, Math.max(left, x));
      // (Without her atlas, no act: she stays on A1 rather than sliding across.)
      const started = clock.step(dt, {active: true, idle: !clock.act, asleep: false, reduced: reduced || !atlas.ready});
      if (started?.travel && started.hops) {
        // Forwards if there is room for her hops, else turned round; never past the ends of her path.
        const want = IDLE_HOP * height * started.hops, ahead = facing > 0 ? right - x : x - left, behind = facing > 0 ? x - left : right - x;
        if (ahead < want && behind > ahead) facing = facing > 0 ? -1 : 1;
        from = x; to = x + facing * Math.min(want, Math.max(ahead, behind)); to = Math.min(right, Math.max(left, to)); hopping = started;
      }
      const act = clock.act;
      if (hopping && act === hopping) x = from + (to - from) * hopTravel(act);
      else if (hopping) { x = to; hopping = null; }
    },
    get x() { return x; },
    get facing() { return facing; },
    frame: () => clock.frame(false),
    draw(c, bx, feet, high, now, given, face = facing) {
      if (!a1.ready || !a1.image) return false;
      // Her own picture, or the one given (then without her act's squash). Without her atlas: A1.
      const frame = given === undefined ? clock.frame(false) : given;
      const rect = frame && atlas.ready ? atlas.frames?.[frame] : undefined, kind = rect && frame ? BENNY_FRAMES.frames[frame]?.kind : null;
      const k = high / sprite.height, {squashX, squashY} = bennyBody(rect && given === undefined ? clock.act : null, now);
      // Her shadow on the ground, following her body (smaller under a hop).
      const s = bennyShadow(rect ? frame : null), rx = sprite.width * k * .36 * s.scaleX;
      c.save(); c.globalAlpha = .24 * s.alpha; c.fillStyle = '#2a1a0c'; c.beginPath();
      c.ellipse(bx + face * s.x * unitPx * k, feet, rx, Math.max(2, rx * .22 * s.scaleY), 0, 0, Math.PI * 2); c.fill(); c.restore();
      c.save(); c.translate(bx, feet); c.scale(face * squashX * k, squashY * k);
      if (kind !== 'whole' && kind !== 'pose') c.drawImage(a1.image, sprite.x - anchor.x, sprite.y - anchor.y, sprite.width, sprite.height);
      if (rect && atlas.image) c.drawImage(atlas.image, rect.frame.x, rect.frame.y, rect.frame.w, rect.frame.h, rect.spriteSourceSize.x - anchor.x, rect.spriteSourceSize.y - anchor.y, rect.frame.w, rect.frame.h);
      c.restore();
      return true;
    },
  };
}
