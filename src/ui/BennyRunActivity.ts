import '../display/benny-run.css';
import {FULLSCREEN_ACTIVITY_EVENT} from '../config/bennyFlightGameArt';
import {advanceBennyRun, grantRunPower, BENNY_RUN, BENNY_RUN_SETTING_SHORT, comboMultiplier, floorHeight, ledgeHeight, platformAt, lanesAt, reach, settingAt, wallLane, dragonVisible, inAir, invincible, powerActive, runHeight, runInput, runSummary, sliding, startBennyRun, layRunMoment, layRunGuest, takeRunEvents, RUN_SETTINGS,
  type BennyRun, type RunGuest, type RunEntity, type RunEvent, type RunInput, type RunKind, type RunMoment, type RunPower, type RunSetting, type RunSummary, type TutorialStep, type WallSegment} from '../simulation/bennyRun';
import {RUN_SIDES, type RunSidePicture} from '../config/bennyRunSides';
import {pausableClock, settleCard} from './activityPause';
import {RunTips, RunWords, WORD, type RunWord, type WordRank} from './bennyRunNotices';
import RUN_ART from '../config/bennyRunArt.json';
import {BENNY_FLIGHT, BENNY_FLIGHT_ATLAS} from '../config/bennyFlightArt';
import {flightBody} from '../display/bennyFlight';
import {createRunFloor, type RunFloorView} from './bennyRunFloor';
import {createPowerFx, powerView} from './bennyRunPowerFx';
import {FEATHER_HIGH, FEATHER_SHARE, FEATHER_WIDE, FLAME_SHARE, FLAME_WIDE, GUEST_BUBBLE_MS, GUEST_FRAMES, GUEST_WAVE_MS, bennyDrawnHeight, guestPictures, guestSquare, speechBubble} from './bennyRunGuestArt';
import type {SpeciesId} from '../config/species';
import {LABORATORY_BUILD} from '../config/runtime';
import {LEGENDARY_EVOLVED_PARTS} from '../config/legendaryArt';
import {rabbitBlinkArt} from '../config/rabbitBlinkArt';
import {preferWebp} from '../display/webpTwins';
import {BACK_LEAD_MS, CAVE, CHASE_CUES, CHASE_MS, newCaveShot, caveShot, waitingShot, type ChaseCueKind} from './bennyRunCave';
import {createBennyIdle} from './bennyRunIdle';
import {ART_WAIT_MS, ENDING_CUES, ENDING_MS, FADE_MS, SKIP_AFTER_MS, endingOf, endingShot, newEndingShot, type EndingKind} from './bennyRunEnding';
import {EndingArt, type EndingExtras} from './bennyRunEndingArt';
import ENDINGS from '../config/bennyRunEndings.json';

// The run's tables (sizes, timings, decor, fog, words): src/ui/bennyRunLook.ts.
import {ANIM, PAINTED, coinFrame, FOE_SHEETS, PAINTED_BENNY, POSE_MS, landHold, HOP_MS, HOP_HEIGHT, ROLL_TURN, GLIDE, WALL_TILT, WING_FPS, GALLOP_M,
  ANIM_MS, cycleFrame, GHOST_MS, DRAGONNET_WAKES, AIM_FROM, POUNCE_MS, WING_BEAT, HORIZON, SETTING_COLOURS, SETTING_WASH, WEATHER, FLOOR_DECOR,
  FIELD, FENCE_BACK_NEAR, SIDE_THINGS, FLOOR_PICTURES, DECOR, STRIP_LEVELS, stripKey, SIDE_PICTURES, decorLoaded, decorTiled, stripsPrepared,
  STRIP_HIGH, GROUND_RATIO, SLOW_DRAW_MS, DETAIL, WALL_THICK, STREAK_FROM, GAP_MIN_PX, BEND, SLAB_TILE, GROW, PROP_GROW, GHOST_AHEAD, SKY_FILES,
  GATES, GATE_BRIDGE, SKY_FADE, SKY_FOOT, ROAD_GROUND, MEADOW, MEADOW_BANDS, ROAD_EDGE, PROP_SHEET, PROPS, ROAD_FILL, BASE_TILE, MID_LOOK, FOG_FROM,
  FOG, hash01, hazeAt, PLANK_ALONG, PAINTED_LOOK, SETTING_NAMES, CHALLENGE_TEXT, MAGNET_PULL, FLASH_MS, POWER_ENDING, HINTS, HINTS_KEY,
  POWER_NAMES, SWIPE, SLOW_RATE, CATCH_UP_MS, HIT_STOP, plural, BENNY_AT, BENNY_SIZE, BLADES, CAMERA_BACK, CAM_LANE, CLIFF_DEPTH, CLIFF_TILE,
  COIN_FLIGHT, COIN_FLIGHTS, FAR, FLICK, FLOOR_RATIO, FOG_RGB, FOG_TO, GAP_SHADE, GATE_FLASH, HIT_STOP_GAP, HOLE_DARK, HOLE_RGB, HOP_CARRY,
  LANE_WIDTH, LUNGE_FROM, MEADOW_GREEN, MEADOW_TILE, NEAR, PROP_EVERY, SHAKES, STREAK_MS, TALLY_GAP, TALLY_MS, TURN_SPEED, VERGE, WALL_HEIGHT,
  WALL_STRIDE_M, WALL_TILT_PAINTED, WING_CHANGE_MS, OBSTACLE_HIGH, RUIN_ARCH_HIGH, RUIN_TOP, WATER_TILE, WATER_FLOW, BANK_DEEP, DECK_M, DECK_BEHIND, DECK_FALL_MS, POST_SHARE, BALE_TURN_M, BALE_HOP_M, BALE_GROW, WALL_CUE_FROM, WALL_ROW_TIP, fullPillarRow, stairCuts, standHeight, takeOffHeight,
  RUIN_WALL, type PaintedName, type MeadowSheet, type DecorName, type StripLevel, type StripPicture, type HintKind, type RunSound} from './bennyRunLook';
export {BENNY_RUN_DECOR, decorLoaded, decorTiled, stripsPrepared, FOG_FROM, FOG_TO, FOG_RGB, hazeAt, type RunSound} from './bennyRunLook';
/** What a run won, said on the end card: pattes (its coins paid, none once the day's rewarded runs are used), Hearts, the
 *  rewarded runs left today, and other lines (a setting's record beaten, a run for the fun of it, a save refused). */
export interface RunReward {pattes: number; hearts: number; rewardedLeft?: number; rewardedPerDay?: number; notes: string[]}
/** The laboratory's handle on the run (`window.__bennyRun`, laboratory build only): the run under way, a power given at once (as if
 *  picked up: its start plays), a thing set `ahead` m in front of Benny (in her lane unless `lane` is given). */
export interface BennyRunLab {
  game(): BennyRun | null;
  power(name: RunPower): boolean;
  place(kind: RunKind, ahead: number, lane?: number): RunEntity | null;
  /** A big moment laid `ahead` m in front of Benny (what was laid there before is cleared); returns where it ends. */
  moment(kind: RunMoment, ahead: number): number | null;
  /** A rabbit of the island (src/config/bennyRunGuests.ts) laid `ahead` m in front of Benny (what was there before is cleared);
   *  returns where its stretch ends. */
  guest(species: SpeciesId, ahead: number): number | null;
}
export function mountBennyRunActivity(host: HTMLElement, options: {
  /** Records a finished run (the record); returns what it won for the end card (or a line), if anything. */
  onFinished?: (summary: RunSummary) => RunReward | string | void;
  /** The best score kept by the game, read before each run. */
  best?: () => number;
  /** The longest run kept by the game (m): a banner stands across the road there. */
  bestMetres?: () => number;
  /** A short sound for an action (the game's Bruitages channel); silent when absent. */
  sound?: (kind: RunSound, pitch?: number) => void;
  onExit?: () => void; clock?: () => number; frame?: (step: () => void) => number;
  /** How long « C'est parti ! » may wait for the pictures to be loaded and decoded (ms); none when absent. */
  waitForArt?: number;
  /** The rewarded runs left today and how many a day (said on the start card); nothing said when absent. */
  rewardedLeft?: () => {left: number; perDay: number} | null;
  /** The start in the Dragon's cave before each run (bennyRunCave.ts); false only for tests that start straight in the run. */
  opening?: boolean;
} = {}) {
  const time = pausableClock(options.clock ?? (() => performance.now())), clock = time.now, frame = options.frame ?? (step => requestAnimationFrame(step));
  const layer = document.createElement('div'); layer.className = 'benny-run-activity'; layer.hidden = true;
  layer.setAttribute('role', 'dialog'); layer.setAttribute('aria-modal', 'true'); layer.setAttribute('aria-label', 'Benny Rampage');
  layer.innerHTML = `<div class="benny-run-top"><div class="benny-run-lives" role="img"><span class="benny-run-life"></span><span class="benny-run-life"><i></i></span></div>
<div class="benny-run-plaque"><p class="benny-run-score"></p><p class="benny-run-mult" hidden></p></div>
<button type="button" class="benny-run-round" data-benny-run-pause aria-label="Pause">❚❚</button><button type="button" class="kit-close" data-benny-run-exit aria-label="Quitter">✕</button>
<div class="benny-run-row"><p class="benny-run-metres"></p><p class="benny-run-coins"></p><p class="benny-run-hearts" hidden></p><p class="benny-run-power"></p></div></div>
<div class="benny-run-quest" hidden><p class="benny-run-challenge"></p><div class="benny-run-quest-bar" aria-hidden="true"><span></span></div></div>
<canvas class="benny-run-canvas" data-benny-run-canvas></canvas>
<div class="benny-run-alarm" aria-hidden="true"></div>
<p class="benny-run-tip" aria-live="polite" hidden></p>
<p class="benny-run-pop" aria-hidden="true"></p>
<p class="benny-run-prompt" data-benny-run-prompt hidden>Touche pour commencer à jouer</p>
<button type="button" class="benny-run-leave kit-bare" data-benny-run-leave aria-label="Quitter" hidden>✕</button>
<div class="benny-run-card" data-benny-run-card></div>
<div class="benny-run-turn" data-benny-run-turn hidden><div class="benny-run-phone" aria-hidden="true"></div><p>Tourne ton iPhone à la verticale pour jouer à Benny Rampage</p></div>`;
  host.append(layer);
  const $ = <T extends Element>(selector: string) => layer.querySelector<T>(selector)!;
  const canvas = $<HTMLCanvasElement>('[data-benny-run-canvas]'), card = $<HTMLElement>('[data-benny-run-card]'), pop = $<HTMLElement>('.benny-run-pop');
  const score = $<HTMLElement>('.benny-run-score'), metres = $<HTMLElement>('.benny-run-metres'), coins = $<HTMLElement>('.benny-run-coins'), hearts = $<HTMLElement>('.benny-run-hearts');
  const challengeLine = $<HTMLElement>('.benny-run-challenge'), quest = $<HTMLElement>('.benny-run-quest'), questFill = $<HTMLElement>('.benny-run-quest-bar span');
  const tipLine = $<HTMLElement>('.benny-run-tip'), lives = $<HTMLElement>('.benny-run-lives'), lastLife = $<HTMLElement>('.benny-run-life:last-child'), mult = $<HTMLElement>('.benny-run-mult');
  const powerLine = $<HTMLElement>('.benny-run-power'), turn = $<HTMLElement>('[data-benny-run-turn]');
  const prompt = $<HTMLElement>('[data-benny-run-prompt]'), leave = $<HTMLButtonElement>('[data-benny-run-leave]');
  const sideways = () => window.innerWidth > window.innerHeight;
  const context = canvas.getContext('2d');
  const abort = new AbortController();
  let game: BennyRun | null = null, running = false, best = 0, viewLane = 1, lastDrawAt = 0;
  /** Screen-space bits flying out of a pot or a creature, coin sparkles, and the present shake. */
  let bits: {x: number; y: number; vx: number; vy: number; at: number; life: number; colour: string; size: number; frame?: string; sheet?: 'eclats' | MeadowSheet; turn?: number; spin?: number; fall?: number; grow?: number; fade?: number}[] = [];
  let shakeX = 0, shakeY = 0;
  let shake: {at: number; ms: number; px: number} | null = null, hurtAt: number | null = null, lastCoinSound = 0, stopTimer: ReturnType<typeof setTimeout> | undefined;
  const sound = (kind: RunSound, pitch = 1) => { try { options.sound?.(kind, pitch); } catch { /* Sound is optional. */ } };
  function burst(x: number, y: number, colours: readonly string[], count: number, speed: number): void {
    const at = clock();
    for (let i = 0; i < count; i++) { const a = Math.random() * Math.PI * 2, v = speed * (.4 + Math.random() * .8);
      bits.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * .6, at, life: 380 + Math.random() * 260, colour: colours[i % colours.length], size: 3 + Math.random() * 4}); }
    if (bits.length > 160) bits = bits.slice(-160);
  }
  /** Painted pieces (16 Nov., instead of coloured dots where they show most): shards of a pot, splinters, chips, sparks, puffs of
   *  dust, frames of the `eclats` atlas thrown out from (x, y), `size` px wide, turning as they fly; `fall` their gravity (px/s²),
   *  `grow` how much they swell over their life, `fade` the share of it they fade over (at its end). */
  function pieces(x: number, y: number, frames: readonly string[], count: number, speed: number, size: number, o: {fall?: number; grow?: number; life?: number; up?: number; spin?: number; spread?: number; dir?: number; fade?: number; sheet?: 'eclats' | MeadowSheet} = {}): boolean {
    if (!art[o.sheet ?? 'eclats'].ready) return false;
    const at = clock();
    for (let i = 0; i < count; i++) {
      // Thrown up and out (`dir` leans them to one side, `spread` narrows the fan), each its own size and turn.
      const a = -Math.PI / 2 + (o.dir ?? 0) * .6 + (Math.random() * 2 - 1) * Math.PI * (o.spread ?? .5), v = speed * (.5 + Math.random() * .7);
      bits.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * (o.up ?? .3), at, life: (o.life ?? 520) * (.8 + Math.random() * .4), colour: '', size: size * (.7 + Math.random() * .5),
        frame: frames[i % frames.length], sheet: o.sheet, turn: Math.random() * Math.PI * 2, spin: (Math.random() * 2 - 1) * (o.spin ?? 14), fall: o.fall ?? 1400, grow: o.grow ?? 0, fade: o.fade ?? .4});
    }
    if (bits.length > 160) bits = bits.slice(-160);
    return true;
  }
  /** Painted puffs of dust on the ground at (x, y), `size` px, blown out sideways (`dir`), `count` of them; `faint` > 1 makes them
   *  lighter (their opacity peaks at 1 / faint). */
  function dust(x: number, y: number, size: number, dir: number, count: number, faint = 1): boolean {
    return pieces(x + dir * size * .3, y - size * .25, ['dust-big', 'dust-small'], count, 110, size, {dir: dir * 2.3, spread: .08, up: .1, fall: -40, grow: .8, life: 420, spin: .8, fade: faint});
  }
  /** The star of an impact where a blow lands: painted, it opens quickly and fades (`s` the thing's scale, px per metre). */
  function impactStar(x: number, y: number, s: number): boolean {
    if (!art.eclats.ready) return false;
    bits.push({x, y, vx: 0, vy: 0, at: clock(), life: 170, colour: '', size: Math.max(30, s * 1.1), frame: 'star', turn: Math.random() * .6, spin: 0, fall: 0, grow: .6, fade: .7});
    return true;
  }
  /** Effects waiting for the blow of a hop to land (see HOP_MS). */
  let pending: {at: number; run: () => void}[] = [];
  const later = (ms: number, run: () => void) => { if (ms <= 0) run(); else pending.push({at: clock() + ms, run}); };
  /** A short freeze on a strike, so that the hit lands (the game clock stops, the drawing goes on). */
  let lastStopAt = -1e9;
  function hitStop(ms = HIT_STOP): void {
    if (!running || performance.now() - lastStopAt < HIT_STOP_GAP) return;
    lastStopAt = performance.now();
    time.pause(); clearTimeout(stopTimer);
    stopTimer = setTimeout(() => { if (running) time.resume(); }, ms);
  }
  /** The game's own time: the clock, less what the slow motions have held back. */
  let slowLost = 0, slowUntil = 0, lastLoopAt = 0;
  const gameTime = () => clock() - slowLost;
  // The paintings (owner's picks of 12 November 2026: Benny A seen from behind, the evolved Dragon A): drawn once loaded, the shapes
  // stand in until then (and in tests, where no picture loads).
  /** The creatures' sheet of the world the thing being drawn stands in, and that world. */
  let foeSheet: PaintedName = 'creatures', foeWorld: RunSetting = 'grotte';
  /** What the creature being drawn is doing: asleep or waiting, aiming at Benny, or pouncing on her; and on which side she is. */
  let pose: 'idle' | 'aim' | 'attack' = 'idle', aimSide = 1;
  /** The creatures that just struck Benny, drawn on her for a moment; the run whose « it struck you in passing » was said. */
  let pounces: {e: RunEntity; at: number}[] = [], saidPounce: BennyRun | null = null;
  /** A creature's attack pose (painted turned to the left: mirrored when Benny is on its right); its awake picture until it loads. */
  function pounce(c: CanvasRenderingContext2D, kind: 'dragonnet' | 'ember' | 'flyer', awake: string, x: number, y: number, w: number): boolean {
    if (!art.attaques.ready) return fitted(c, 'creatures', awake, x, y, w);
    c.save(); c.translate(x, 0); if (aimSide > 0) c.scale(-1, 1); const done = fitted(c, 'attaques', `${kind}-${foeWorld}`, 0, y, w * 1.1); c.restore(); return done;
  }
  /** The island's rabbits in the run (1 Dec. 2026): their atlases loaded when one is laid ahead, not with the run's. */
  const guestArt = guestPictures(import.meta.env.BASE_URL);
  /** The endings' paintings (src/ui/bennyRunEndingArt.ts): asked for only as the run ends, let go with the run's. */
  const endingArt = new EndingArt(import.meta.env.BASE_URL);
  /** Volant and Benny drawn together (his square at his own scale: sdrawn a little smaller, so that both stay under the top bar). */
  const CARRY_SCALE = .85;
  /** Where the rabbit on the road was last drawn (its bubble goes over it). */
  let guestSpot: {x: number; y: number} | null = null;
  /** Dadi running beside her (2 Dec. 2026): where he is drawn across (m, eased after her lane), his waves of bass under way (clock and
   *  where across they start), and his leaving at the end (clock, where across, and how far behind he was). */
  let escortX = 0, waves: {at: number; x: number}[] = [], leaving: {at: number; x: number} | null = null;
  /** A trap's attacks: where its rabbit was drawn last (m across, m along the road, m up), where it set off from for this attack,
   *  and for each attack (by when it falls) when it was announced and the side Feu crosses from. */
  let guestLast: {x: number; z: number; up: number} | null = null, trapFrom: {x: number; z: number; up: number} | null = null;
  const attacks = new Map<number, {at: number; side: 'left' | 'right'}>();
  const art = Object.fromEntries(PAINTED.map(name => [name, {image: null, ready: false}])) as Record<PaintedName, {image: HTMLImageElement | null; ready: boolean}>;
  // Her flight power with her own wings (owner, 17 Nov.: « les mêmes ailes que dans le jeu original »): the island's rig seen from
  // behind, its wingless back bodies and its two back wings at the shoulders, appearing and folding away as on the island.
  type FlightFrameRect = {frame: {x: number; y: number; w: number; h: number}; spriteSourceSize: {x: number; y: number}; sourceSize: {w: number; h: number}};
  const wingArt: {image: HTMLImageElement | null; frames: Record<string, FlightFrameRect> | null; ready: boolean} = {image: null, frames: null, ready: false};
  // The Dragon of the cave at the start (bennyRunCave.ts): the island's evolved Dragon, side on and sitting (owner's painting), in four
  // small pictures loaded with the run's: her body without its wing, the wing (turning about its root, behind her), her body with
  // its mouth open, and her shut eyelids. One missing: the cave shows without her.
  const LAIR = LEGENDARY_EVOLVED_PARTS.dragon, LAIR_LIDS = rabbitBlinkArt('dragon', true)?.patches.find(p => p.kind === 'eyes-closed') ?? null;
  const LAIR_FILES = {body: LAIR.body.url, wing: LAIR.part.url, mouth: LAIR.mouth?.url ?? null, lids: LAIR_LIDS?.url ?? null};
  type LairPart = keyof typeof LAIR_FILES;
  const LAIR_PARTS = Object.keys(LAIR_FILES) as LairPart[];
  const lair = Object.fromEntries(LAIR_PARTS.map(k => [k, {image: null, ready: false, failed: false}])) as Record<LairPart, {image: HTMLImageElement | null; ready: boolean; failed: boolean}>;
  /** Each of her pictures loaded, or given up (failed to load): the run does not wait for a missing one. */
  const lairSettled = () => LAIR_PARTS.every(k => !LAIR_FILES[k] || lair[k].ready || lair[k].failed);
  // The cave's painting (owner's pick B, 1 Dec. 2026), loaded with the run's pictures; Benny waiting in it as in her enclosure
  // (bennyRunIdle.ts): her rest sprite A1 loaded with them too, her atlas only while the cave is on screen.
  const cavePicture: {image: HTMLImageElement | null; ready: boolean; failed: boolean} = {image: null, ready: false, failed: false};
  const idle = createBennyIdle();
  // The painted sky of the new decor (the floating isles at sunset), shown above the horizon in every setting.
  // Each world its own (16 Nov.): smoke and a red glow over the lava, a cold sky over the snow.
  const skyPictures = Object.fromEntries(RUN_SETTINGS.map(s => [s, {image: null, ready: false}])) as Record<RunSetting, {image: HTMLImageElement | null; ready: boolean}>;
  // The textures, repeated into a strip of five by two (so a row of the road never wraps round), sharp near and softened far off.
  const decor = Object.fromEntries(DECOR.map(name => [name, {image: null, near: null, far: null}])) as Record<DecorName, {image: HTMLImageElement | null; near: CanvasImageSource | null; far: CanvasImageSource | null}>;
  const NEAR_SIDE = 256, FAR_SIDE = 64;
  function tiled(image: CanvasImageSource, side: number): HTMLCanvasElement | null {
    const el = document.createElement('canvas'); el.width = side * 5; el.height = side * 2; const k = el.getContext('2d'); if (!k) return null;
    k.imageSmoothingQuality = 'high';
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) k.drawImage(image, i * side, j * side, side, side);
    return el;
  }
  function softened(image: HTMLImageElement): HTMLCanvasElement | null {
    const half = document.createElement('canvas'); half.width = half.height = 96; const k = half.getContext('2d'); if (!k) return null;
    k.imageSmoothingQuality = 'high'; k.drawImage(image, 0, 0, 96, 96); return tiled(half, FAR_SIDE);
  }
  /** Set on a device too slow for the painted track, even at its softest picture (see watchFrames). */
  /** How wide (screen points) a column of a painted wall is: wider is fewer pictures to draw a frame (a device that cannot keep up
   *  gets wider ones, see watchFrames). The track never goes back to flat colours (owner, 17 Nov.: the walls and the road turned
   *  green after a while on the iPhone). */
  let detail = 0, columnPx: number = DETAIL[0].column;
  // The painted strips of the sides of the road (RUN_SIDES), each at its own proportions.
  const strips = new Map<string, {image: HTMLImageElement | null; pic: StripPicture | null}>(SIDE_PICTURES.map(p => [stripKey(p), {image: null, pic: null}]));
  const stripOf = (p: RunSidePicture): StripPicture | null => strips.get(stripKey(p))?.pic ?? null;
  /** Three copies of a strip end to end (a column never runs off its end), `scale` of its size, only its `crop` rows. */
  function stripCopies(image: HTMLImageElement, p: RunSidePicture, scale: number): HTMLCanvasElement | null {
    const [c0, c1] = p.crop ?? [0, 1], sy = image.naturalHeight * c0, sh = image.naturalHeight * (c1 - c0);
    const w = Math.max(1, Math.round(image.naturalWidth * scale)), h = Math.max(1, Math.round(sh * scale));
    const el = document.createElement('canvas'); el.width = w * 3; el.height = h; const k = el.getContext('2d'); if (!k) return null;
    k.imageSmoothingQuality = 'high';
    for (let i = 0; i < 3; i++) k.drawImage(image, 0, sy, image.naturalWidth, sh, i * w, 0, w, h);
    return el;
  }
  const decorReady = () => FLOOR_DECOR.every(name => decor[name].near && decor[name].far);
  /** The ground drawn by the graphics card (bennyRunFloor), under the canvas; null where WebGL is missing (the canvas paints it). */
  const floor = createRunFloor();
  if (floor) { floor.canvas.hidden = true; canvas.before(floor.canvas); }
  /** Hands the floor its paintings once the meadow's, the slabs' and the planks' are loaded. */
  function floorPictures(): void {
    if (!floor || floor.ready()) return;
    const [meadow, slabs, planks, field, blades] = FLOOR_PICTURES.map(name => decor[name].image);
    if (![meadow, slabs, planks, field, blades].every(i => i && i.complete && i.naturalWidth)) return;
    try { floor.setPictures({meadow: meadow!, slabs: slabs!, planks: planks!, field: field!, blades: blades!}); } catch { /* The canvas paints the ground. */ }
  }
  /** Whether the ground is drawn by the floor this frame. */
  const floorOn = () => !!floor && floor.ready() && decorReady();
  /** The fog's colour (0 to 1), for the floor drawn by the graphics card. */
  const haze: [number, number, number] = [FOG_RGB[0] / 255, FOG_RGB[1] / 255, FOG_RGB[2] / 255];
  const hazeRgb = (a: number) => `rgba(${FOG},${a})`;
  /** Everything a run needs to look right from its first metre: the floor, the sides, Benny's gallop and the creatures. */
  const artReady = () => decorReady() && stripsPrepared(!!floor).every(k => strips.get(k)?.pic) && (['benny', 'benny-galop', 'creatures', 'objets', 'pieces', 'obstacles'] as const).every(n => art[n].ready) && skyPictures.grotte.ready && lairSettled()
    && (cavePicture.ready || cavePicture.failed) && idle.spriteReady;
  /** Counts the times the run's pictures were let go (`releaseArt`): a picture still loading from before is then dropped. */
  let artRound = 0;
  const decoded = (image: HTMLImageElement) => (typeof image.decode === 'function' ? image.decode() : Promise.resolve()).catch(() => undefined);
  function loadArt(): void {
    const round = artRound, current = () => round === artRound;
    for (const s of RUN_SETTINGS) { const sky = skyPictures[s]; if (sky.image) continue;
      const image = new Image(); image.decoding = 'async'; image.onload = () => { void decoded(image).then(() => { if (!current()) return; sky.ready = true; }); }; image.src = `${import.meta.env.BASE_URL}${SKY_FILES[s].url}`; sky.image = image; }
    for (const name of DECOR) {
      if (decor[name].image || !decorLoaded(name)) continue;
      const image = new Image(); image.decoding = 'async'; image.onload = () => {
        if (!current()) return;
        // As bitmaps where the browser has them: drawn from many times a frame, they stay ready on the graphics card.
        if (FLOOR_PICTURES.includes(name)) floorPictures();
        if (!decorTiled(name)) return;
        const near = tiled(image, NEAR_SIDE), far = softened(image);
        if (typeof createImageBitmap !== 'function' || !near || !far) { decor[name].near = near; decor[name].far = far; return; }
        void Promise.all([createImageBitmap(near), createImageBitmap(far)]).then(([n, f]) => { if (current()) { decor[name].near = n; decor[name].far = f; } else { n.close(); f.close(); } }, () => { if (current()) { decor[name].near = near; decor[name].far = far; } });
      };
      image.src = `${import.meta.env.BASE_URL}assets/benny-run/${name}.webp`; decor[name].image = image;
    }
    const prepared = new Set(stripsPrepared(!!floor));
    for (const p of SIDE_PICTURES) {
      const s = strips.get(stripKey(p)); if (!s || s.image || !prepared.has(stripKey(p))) continue;
      const image = new Image(); image.decoding = 'async'; image.onload = () => {
        if (!current()) return;
        const scale = Math.min(1, STRIP_HIGH / image.naturalHeight), copies: HTMLCanvasElement[] = [];
        for (let i = 0; i < STRIP_LEVELS; i++) { const el = stripCopies(image, p, scale / 2 ** i); if (!el) return; copies.push(el); }
        const set = (els: CanvasImageSource[]) => { s.pic = copies.map((el, i) => ({el: els[i], w: el.width / 3, h: el.height})); };
        if (typeof createImageBitmap !== 'function') { set(copies); return; }
        void Promise.all(copies.map(el => createImageBitmap(el))).then(els => { if (current()) set(els); else for (const el of els) el.close(); }, () => { if (current()) set(copies); });
      };
      image.src = `${import.meta.env.BASE_URL}assets/benny-run/${p.file}.webp`; s.image = image;
    }
    if (!wingArt.image) {
      const image = new Image(); image.decoding = 'async'; wingArt.image = image;
      const loaded = new Promise<void>(done => { image.onload = () => done(); }); image.src = BENNY_FLIGHT_ATLAS.url;
      void fetch(BENNY_FLIGHT_ATLAS.atlas).then(r => r.json() as Promise<{frames: Record<string, FlightFrameRect>}>).then(async atlas => { await loaded; if (!current()) return; wingArt.frames = atlas.frames; wingArt.ready = true; }, () => undefined);
    }
    for (const k of LAIR_PARTS) {
      const part = lair[k], url = LAIR_FILES[k]; if (part.image || !url) continue;
      const image = new Image(); image.decoding = 'async'; image.onload = () => { void decoded(image).then(() => { if (current()) part.ready = true; }); };
      image.onerror = () => { if (current()) part.failed = true; }; image.src = preferWebp(url); part.image = image;
    }
    if (!cavePicture.image) {
      const image = new Image(); image.decoding = 'async'; image.onload = () => { void decoded(image).then(() => { if (current()) cavePicture.ready = true; }); };
      image.onerror = () => { if (current()) cavePicture.failed = true; }; image.src = `${import.meta.env.BASE_URL}${CAVE.picture.url}`; cavePicture.image = image;
    }
    idle.loadSprite();
    for (const name of PAINTED) {
      if (art[name].image) continue;
      const image = new Image(); image.decoding = 'async'; image.onload = () => { void decoded(image).then(() => { if (current()) art[name].ready = true; }); };
      image.src = `${import.meta.env.BASE_URL}${RUN_ART[name].image}`; art[name].image = image;
    }
  }
  /** Lets go of the run's pictures once it is closed (about a hundred megabytes decoded on a phone, which the island needs back):
   *  the next run loads them again, from the browser's cache. */
  function releaseArt(): void {
    artRound++;
    const drop = (image: HTMLImageElement | null) => { if (image) { image.onload = null; image.src = ''; } };
    const free = (bitmap: CanvasImageSource | null) => { if (typeof ImageBitmap !== 'undefined' && bitmap instanceof ImageBitmap) bitmap.close(); else if (bitmap instanceof HTMLCanvasElement) bitmap.width = bitmap.height = 0; };
    for (const s of RUN_SETTINGS) { drop(skyPictures[s].image); skyPictures[s] = {image: null, ready: false}; }
    for (const name of DECOR) { const d = decor[name]; drop(d.image); free(d.near); free(d.far); decor[name] = {image: null, near: null, far: null}; }
    for (const s of strips.values()) { drop(s.image); for (const level of s.pic ?? []) free(level.el); s.image = null; s.pic = null; }
    for (const name of PAINTED) { drop(art[name].image); art[name] = {image: null, ready: false}; }
    guestArt.release(); endingArt.release();
    drop(wingArt.image); Object.assign(wingArt, {image: null, frames: null, ready: false});
    for (const k of LAIR_PARTS) { const image = lair[k].image; if (image) image.onerror = null; drop(image); lair[k] = {image: null, ready: false, failed: false}; }
    if (cavePicture.image) cavePicture.image.onerror = null; drop(cavePicture.image); Object.assign(cavePicture, {image: null, ready: false, failed: false});
    idle.release(true);
    for (const el of layers.values()) if (el) el.width = el.height = 0; layers.clear();
    if (layerEl) layerEl.width = layerEl.height = 0;
    floor?.release(); if (floor) floor.canvas.hidden = true;
  }
  /** One frame of a painting, its anchor (Benny's feet, the Dragon's body) at (x, y), `side` wide, mirrored if asked. */
  function paint(c: CanvasRenderingContext2D, name: PaintedName, frame: string, x: number, y: number, side: number, mirror = false): void {
    const image = art[name].image, at = (RUN_ART[name].frames as Record<string, number[]>)[frame], size = RUN_ART[name].size; if (!image || !at) return;
    // (An atlas with a wider square for a tall drawing is drawn as much bigger: Benny keeps her size.)
    side *= (RUN_ART[name] as {room?: number}).room ?? 1;
    c.save(); c.translate(x, y); if (mirror) c.scale(-1, 1);
    c.drawImage(image, at[0], at[1], size, size, -side / 2, RUN_ART[name].anchor === 'feet' ? -side * .97 : -side / 2, side, side); c.restore();
  }
  /** One frame of the flight atlas, its square cell (trimmed in the atlas) centred on (x, y), `scale` screen pixels per atlas pixel. */
  function flightFrame(c: CanvasRenderingContext2D, name: string, x: number, y: number, scale: number, mirror = false): void {
    const f = wingArt.frames?.[name]; if (!f || !wingArt.image) return;
    c.save(); c.translate(x, y); if (mirror) c.scale(-1, 1);
    c.drawImage(wingArt.image, f.frame.x, f.frame.y, f.frame.w, f.frame.h, (f.spriteSourceSize.x - f.sourceSize.w / 2) * scale, (f.spriteSourceSize.y - f.sourceSize.h / 2) * scale, f.frame.w * scale, f.frame.h * scale);
    c.restore();
  }
  /** Benny flying (her power), seen from behind as on the island: body, then both wings at her shoulders, beating about 11 times a
   *  second; at the start of the power they open out of her shoulders, at its end they fold away. `side` is her running painting's
   *  side, `feet` where her paws would be; false until the atlas has loaded. */
  function flying(c: CanvasRenderingContext2D, g: BennyRun, now: number, side: number, feet: number): boolean {
    if (!wingArt.ready || !g.active) return false;
    const rig = BENNY_FLIGHT.views.dos, since = g.at - (g.active.until - BENNY_RUN.powers.flight), left = g.active.until - g.at;
    // Her body painted at her running size (measured on her tail in Chromium: the island's back body is slimmer than her run's).
    const bodySide = side * 1.1, scale = bodySide / BENNY_FLIGHT.body.size, k = BENNY_FLIGHT.scale;
    const beat = Math.floor(now / 1000 * WING_FPS) % BENNY_FLIGHT.beats + 1;
    const opening = since < WING_CHANGE_MS ? Math.min(8, 1 + Math.floor(since / WING_CHANGE_MS * 8)) : 0;
    const closing = !opening && left < WING_CHANGE_MS ? Math.min(8, 1 + Math.floor((1 - left / WING_CHANGE_MS) * 8)) : 0;
    // Hovering: she rises and sinks a little with each beat (down on the downstroke).
    const cy = feet - bodySide * .5 + (opening || closing ? 0 : Math.sin(now / 1000 * WING_FPS / BENNY_FLIGHT.beats * Math.PI * 2) * bodySide * .03);
    flightFrame(c, rig.bodies[(opening || closing ? 1 : flightBody(beat, 'dos')) - 1], 0, cy, scale);
    for (const wing of rig.wings) {
      const sx = (wing.shoulder[0] - BENNY_FLIGHT.body.source / 2) * k * scale, sy = cy + (wing.shoulder[1] - BENNY_FLIGHT.body.source / 2) * k * scale;
      const name = opening ? `${BENNY_FLIGHT.transition.appear}-${opening}` : closing ? `${BENNY_FLIGHT.transition.disappear}-${closing}` : `${wing.series}-${beat}`;
      // (The opening and folding are painted as one wing in profile: mirrored for her right shoulder, as the beating wing is.)
      flightFrame(c, name, sx, sy, scale, wing.mirror);
    }
    return true;
  }
  /** One fitted drawing (a creature, an object) set on (x, bottom), `w` wide and `h` tall (its own proportions if `h` is left out);
   *  false while its painting has not loaded. */
  function fitted(c: CanvasRenderingContext2D, wanted: 'creatures' | 'attaques' | 'chests' | 'objets' | 'pieces' | 'obstacles' | MeadowSheet, frame: string, x: number, bottom: number, w: number, h?: number): boolean {
    // A creature in its world's colours (the meadow's while that sheet loads).
    const name: PaintedName = wanted === 'creatures' && art[foeSheet].ready ? foeSheet : wanted;
    const image = art[name].image, at = (RUN_ART[name].frames as Record<string, number[]>)[frame], size = RUN_ART[name].size;
    if (!art[name].ready || !image || !at) return false;
    const sideX = w / at[2], sideY = h === undefined ? sideX : h / at[3];
    c.drawImage(image, at[0], at[1], size, size, x - sideX / 2, bottom - sideY * .98, sideX, sideY); return true;
  }
  /** One fitted drawing (an arrow, a shard) centred on (x, y), `w` wide, turned by `turn` (rad); false while it has not loaded. */
  function sprite(c: CanvasRenderingContext2D, name: 'obstacles' | 'eclats' | MeadowSheet, frame: string, x: number, y: number, w: number, turn = 0): boolean {
    const image = art[name].image, at = (RUN_ART[name].frames as Record<string, number[]>)[frame], size = RUN_ART[name].size;
    if (!art[name].ready || !image || !at) return false;
    const side = w / at[2]; c.save(); c.translate(x, y); if (turn) c.rotate(turn);
    c.drawImage(image, at[0], at[1], size, size, -side / 2, -side * (.98 - at[3] / 2), side, side); c.restore(); return true;
  }
  const slowMo = (ms: number) => { const now = clock(); if (now > slowUntil + 900) slowUntil = now + ms; };
  const shakeFor = (kind: keyof typeof SHAKES) => { const s = SHAKES[kind]; if (!shake || shake.px <= s.px || clock() - shake.at > shake.ms) shake = {at: clock(), ...s}; };
  let rings: {x: number; y: number; at: number; size: number; ground?: boolean}[] = [];
  /** A strike that lands a few metres ahead: a rainbow streak from Benny's wand to what it strikes, so the blow reads as reaching it. */
  let streaks: {x0: number; y0: number; x1: number; y1: number; at: number}[] = [];
  /** Coins picked up close together climb in pitch (back down after a pause). */
  let coinRun = 0;
  /** Coins flying from Benny to the counter (it counts each one as it lands), and the coins of the series under way. */
  let coinFlights: {at: number; x: number; y: number}[] = [], tally = {count: 0, last: -1e9};
  /** The powers seen on her (30 Nov.: the dash's fire, the soap bubble, the magnet's field; see bennyRunPowerFx.ts): their effects,
   *  where she is drawn with her power (one object reused), when that power started (run time), whether the bubble was up last frame. */
  const fx = createPowerFx(), view = powerView();
  let powerFrom = -1e9, bubbleWas = false;
  /** Creatures struck: each melts away in its own way where it was (a chest breaks open, see GHOST_MS). */
  let ghosts: {e: RunEntity; at: number; ahead: number; dir?: number}[] = [];
  /** A struck creature flashes white for this long when the blow lands (ms). */
  const HIT_FLASH_MS = 90;
  /** While a struck creature's last moment is drawn: how far through it is (0 to 1), null otherwise. */
  let vanishing: number | null = null;
  /** How far ahead of Benny the thing being drawn is (m). */
  let thingAhead = 99;
  let swing: {at: number; lane: number; hop: number; far?: boolean} | null = null, shock: number | null = null, flashes: {at: number; text: string; x: number; big?: boolean; row?: number}[] = [];
  let width = 0, height = 0;
  /** The road's lanes (3 for now; zones of up to 5 later) and the walls' distance from its middle. */
  let lanes = 3, viewLanes = 3, frameDt = 0;
  /** The lane each thing is drawn in (it glides to its lane). */
  const shownLanes = new Map<number, number>();
  const wallX = () => lanes / 2 * LANE_WIDTH + .35;
  /** How wide the road is drawn `ahead` m in front of Benny (in lanes): it opens over 6 m into a wide hall and closes over
   * 6 m past its end. */
  function lanesDrawn(g: BennyRun, ahead: number): number {
    const z = g.distance + ahead; let wide = 0;
    for (const w of g.zones) wide = Math.max(wide, z >= w.from && z < w.to ? Math.min(1, (z - w.from) / 6) : z >= w.to ? Math.max(0, 1 - (z - w.to) / 6) : 0);
    return g.baseLanes + (BENNY_RUN.wideLanes - g.baseLanes) * wide;
  }
  const halfAt = (g: BennyRun, ahead: number) => lanesDrawn(g, ahead) / 2 * LANE_WIDTH;
  const wallXAt = (g: BennyRun, ahead: number) => halfAt(g, ahead) + .35;
  /** Where along the road to cut it for drawing: finer near Benny and around the edges of a wide hall. */
  function cuts(g: BennyRun, from: number, to: number): number[] {
    const list = [from, to];
    for (let z = from; z < to; z += z < 30 ? 3 : 8) list.push(z);
    for (const w of g.zones) for (const edge of [w.from, w.to]) for (let k = 0; k <= 6; k += 1.5) { const z = edge - g.distance + k; if (z > from && z < to) list.push(z); }
    return [...new Set(list)].sort((a, b) => a - b);
  }
  /** A strip of the road between `from` and `to` m ahead, `x0`..`x1` as shares of each side's half-width (-1 to 1). */
  function strip(c: CanvasRenderingContext2D, g: BennyRun, from: number, to: number, colour: string, up = 0, x0 = -1, x1 = 1): void {
    const zs = cuts(g, from, to); c.fillStyle = colour; c.beginPath();
    zs.forEach((z, i) => { const p = project(x0 * halfAt(g, z), z, up); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
    for (const z of [...zs].reverse()) { const p = project(x1 * halfAt(g, z), z, up); c.lineTo(p.x, p.y); }
    c.closePath(); c.fill();
  }
  /** A setting's colours, the tops and sides of stairs and platforms in wood and rock once the decor is painted. */
  const paintedLook = (setting: RunSetting) => decorReady() ? {...SETTING_COLOURS[setting], wall: PAINTED_LOOK.top, wallOff: PAINTED_LOOK.side} : SETTING_COLOURS[setting];
  const posmod = (a: number, m: number) => ((a % m) + m) % m;
  /** The meadow's grass (owner, 20 Nov. 2026: « à droite et à gauche et sur l'horizon c'est une prairie énorme »), as a pattern of
   *  its painted tile: one fill a row of the screen, across the whole width (near and far tiles, per drawing context). */
  const meadow = {k: null as CanvasRenderingContext2D | null, near: null as CanvasPattern | null, far: null as CanvasPattern | null, from: null as CanvasImageSource | null};
  const meadowMatrix = typeof DOMMatrix === 'function' ? new DOMMatrix() : null;
  function meadowPattern(c: CanvasRenderingContext2D, far: boolean): CanvasPattern | null {
    const t = decor[MEADOW], src = t.near;
    if (!src || !t.far || !meadowMatrix) return null;
    if (meadow.k !== c || meadow.from !== src) { meadow.k = c; meadow.from = src; meadow.near = c.createPattern(src, 'repeat'); meadow.far = c.createPattern(t.far, 'repeat'); }
    return far ? meadow.far : meadow.near;
  }
  /**
   * The painted ground, row by row of the screen (each row is one depth): the meadow across the whole width, out to the horizon, then
   * the road's slabs over it, cut to the road's edges (no stair steps along them); over a gap, the dark of the hole instead of the slabs.
   */
  function paintedFloor(c: CanvasRenderingContext2D, g: BennyRun): void {
    const horizon = height * HORIZON, H = cameraHeight() + camUp, k = scale0() * CAMERA_BACK, {band: BAND, grow} = DETAIL[detail];
    const aheadAt = (y: number) => k * H / Math.max(.01, y - horizon) - CAMERA_BACK;
    const row = (name: DecorName, x0: number, x1: number, a0: number, a1: number, across: number, along: number, y: number, s: number, deep: number) => {
      const far = a0 > 30, t = decor[name], el = far ? t.far : t.near, side = far ? FAR_SIDE : NEAR_SIDE; if (!el) return;
      const sw = Math.min(side * 4, (x1 - x0) / across * side), sh = Math.max(.5, Math.min(side, (a0 - a1) / along * side));
      c.drawImage(el, posmod(x0, across) / across * side, posmod(-(g.distance + a0), along) / along * side, sw, sh, width / 2 + (x0 + bendAt((a0 + a1) / 2) - camX) * s, y, (x1 - x0) * s, deep);
    };
    // The rows, far to near, measured once: where each lies on the screen (hills included) and what is under it.
    const rows: {a0: number; a1: number; top: number; deep: number; s: number; mid: number; hole: boolean}[] = [];
    for (let y = Math.max(0, Math.floor(horizon)), step: number = BAND; y < height + 60; y += step) {
      step = Math.round(BAND + grow * Math.max(0, Math.min(1, (y - horizon) / Math.max(1, height - horizon))));
      const a0 = Math.min(FAR, aheadAt(y)), a1 = Math.max(NEAR, aheadAt(y + step)); if (a1 >= FAR || a0 <= NEAR) continue;
      const mid = (a0 + a1) / 2, z = g.distance + mid, top = project(0, a0, 0).y, deep = project(0, a1, 0).y - top + .8; if (deep <= .8) continue;
      rows.push({a0, a1, top, deep, s: project(0, mid, 0).s, mid, hole: g.holes.some(h => z >= h.from && z < h.to)});
    }
    // The meadow: its flat green under everything (no seam can show), then its painted grass, a row at a time.
    const trueHorizon = height * HORIZON;
    c.fillStyle = MEADOW_GREEN; c.fillRect(0, trueHorizon, width, height - trueHorizon);
    for (const r of rows) {
      const pattern = meadowPattern(c, r.a0 > 30); if (!pattern || !meadowMatrix) break;
      const side = r.a0 > 30 ? FAR_SIDE : NEAR_SIDE, scaleX = r.s * MEADOW_TILE / side, along = (r.a0 - r.a1) / MEADOW_TILE * side, scaleY = r.deep / Math.max(.5, along);
      const v0 = posmod(-(g.distance + r.a0), MEADOW_TILE) / MEADOW_TILE * side;
      meadowMatrix.a = scaleX; meadowMatrix.b = 0; meadowMatrix.c = 0; meadowMatrix.d = scaleY;
      meadowMatrix.e = width / 2 + (bendAt(r.mid) - camX) * r.s; meadowMatrix.f = r.top - v0 * scaleY;
      pattern.setTransform(meadowMatrix); c.fillStyle = pattern; c.fillRect(0, r.top, width, r.deep);
    }
    // The road: cut to its edges, its slabs row by row; a gap's rows are the dark of the hole (its far cliff is drawn by `ground`).
    const zs = cuts(g, NEAR, FAR), edge = (z: number) => halfAt(g, z) + ROAD_EDGE;
    c.save(); c.beginPath();
    zs.forEach((z, i) => { const p = project(-edge(z), z, 0); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
    for (let i = zs.length - 1; i >= 0; i--) { const p = project(edge(zs[i]), zs[i], 0); c.lineTo(p.x, p.y); }
    c.closePath(); c.clip();
    for (const r of rows) {
      const half = halfAt(g, r.mid) + ROAD_EDGE + .3;
      if (r.hole) { c.fillStyle = HOLE_DARK; c.fillRect(0, r.top, width, r.deep); continue; }
      const bridge = gate && g.distance + r.mid >= gate.z - GATE_BRIDGE && g.distance + r.mid < gate.z;
      if (bridge) row('decor-planches', -half, half, r.a0, r.a1, PLANK_ALONG * 2, PLANK_ALONG, r.top, r.s, r.deep);
      else row(ROAD_GROUND[settingAt(g, g.distance + r.mid)], -half, half, r.a0, r.a1, SLAB_TILE, SLAB_TILE, r.top, r.s, r.deep);
    }
    c.restore();
    // Far off, the meadow fades into the warm light of the horizon.
    // The morning fog: all white past FOG_TO m, thinning to nothing at FOG_FROM m.
    const fogTop = project(0, FOG_TO, 0).y, fogMid = project(0, (FOG_FROM + FOG_TO) / 2, 0).y, fogEnd = project(0, FOG_FROM, 0).y, grad = c.createLinearGradient(0, fogTop, 0, fogEnd);
    grad.addColorStop(0, hazeRgb(1)); grad.addColorStop((fogMid - fogTop) / Math.max(1, fogEnd - fogTop), hazeRgb(.5)); grad.addColorStop(1, hazeRgb(0));
    c.fillStyle = hazeRgb(1); c.fillRect(0, trueHorizon, width, fogTop - trueHorizon); c.fillStyle = grad; c.fillRect(0, fogTop, width, fogEnd - fogTop);
  }
  /** The cliff of an isle facing Benny, `ahead` m in front, from `x0` to `x1` m across, seen only inside the opening `hole` (a path). */
  function cliffFace(c: CanvasRenderingContext2D, ahead: number, x0: number, x1: number, hole: () => void): void {
    const t = decor['decor-falaise'], el = ahead > 30 ? t.far : t.near, side = ahead > 30 ? FAR_SIDE : NEAR_SIDE; if (!el || ahead >= FAR) return;
    c.save(); hole(); c.clip();
    const top = project(x0, ahead, 0), s = top.s;
    for (let x = Math.floor(x0 / CLIFF_TILE) * CLIFF_TILE; x < x1; x += CLIFF_TILE) {
      const a = Math.max(x, x0), b = Math.min(x + CLIFF_TILE, x1);
      c.drawImage(el, posmod(a, CLIFF_TILE) / CLIFF_TILE * side, 0, (b - a) / CLIFF_TILE * side, side, width / 2 + (a + bendAt(ahead) - camX) * s, top.y, (b - a) * s, CLIFF_DEPTH * s);
    }
    // Deeper down, the isle fades into the clouds.
    const grad = c.createLinearGradient(0, top.y + CLIFF_DEPTH * s * .5, 0, top.y + CLIFF_DEPTH * s);
    grad.addColorStop(0, 'rgba(46,28,18,0)'); grad.addColorStop(1, HOLE_DARK);
    c.fillStyle = grad; c.fillRect(width / 2 + (x0 + bendAt(ahead) - camX) * s, top.y + CLIFF_DEPTH * s * .5, (x1 - x0) * s, CLIFF_DEPTH * s * .5 + 1);
    c.restore();
  }
  /** The sides of the road (owner, 19 Nov.: the old walls of the scenery gone): tall grass past a fence on both sides, now and then
   *  a wall Benny runs on; over an open side, only the verge and the void. From the farthest to the nearest: a nearer thing passes in
   *  front. Their pictures: RUN_SIDES (src/config/bennyRunSides.ts). */
  function paintedWalls(c: CanvasRenderingContext2D, g: BennyRun): void {
    if (!floorOn() && SIDE_THINGS) meadowThings(c, g);
    for (const w of [...g.walls].sort((a, b) => b.from - a.from)) {
      const dir = w.side === 'left' ? -1 : 1;
      if (w.void) { if (SIDE_THINGS) roadside(c, g, dir, w.from, w.to, true); continue; }
      const from = Math.max(NEAR, w.from - g.distance), to = Math.min(FAR, w.to - g.distance); if (to <= from) continue;
      const world = worldAhead((from + to) / 2);
      if (w.runnable) { runWall(c, g, w, dir, from, to, world); continue; }
      if (!floorOn()) tallGrass(c, g, dir, from, to, world);
      if (SIDE_THINGS) roadside(c, g, dir, w.from, w.to, false);
      fence(c, g, dir, from, to, world);
    }
  }
  /** The meadow's painted things (rocks, roses, stumps, mushrooms, ferns, blossoming trees, pumpkins…) scattered out in the grass on
   *  both sides, in three bands farther and farther from the road, sparser and bigger away from it; all drawn from the farthest (they
   *  stand beyond the fences, so a fence or a wall nearer the road always passes in front). The same spots every run. */
  function meadowThings(c: CanvasRenderingContext2D, g: BennyRun): void {
    const list: {x: number; ahead: number; n: number; scale: number}[] = [];
    MEADOW_BANDS.forEach((band, b) => {
      const first = Math.floor((g.distance + NEAR + 1) / band.every), last = Math.floor((g.distance + FAR) / band.every);
      for (let k = first; k <= last; k++) for (const dir of [-1, 1]) {
        const n = 7919 * (b + 1) + k * 2 + (dir > 0 ? 1 : 0); if (hash01(n + 401) > band.keep) continue;
        const z = k * band.every + hash01(n) * band.every * .8, ahead = z - g.distance; if (ahead < NEAR + 1 || ahead > FAR) continue;
        list.push({x: dir * (halfAt(g, ahead) + band.out[0] + hash01(n + 13) * (band.out[1] - band.out[0])), ahead, n, scale: PROP_GROW * band.grow});
      }
    });
    list.sort((a, b) => b.ahead - a.ahead);
    for (const t of list) prop(c, t.n, 'grotte', t.x, t.ahead, 0, t.scale);
  }
  /** A fence or a wall in flat colours, while its painting has not loaded (or if it never does): never an invisible wall. */
  function flatBand(c: CanvasRenderingContext2D, g: BennyRun, at: (z: number) => number, from: number, to: number, high: number, colour: string): void {
    const zs = cuts(g, from, to); c.fillStyle = colour; c.beginPath();
    zs.forEach((z, i) => { const p = project(at(z), z, 0); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
    for (let i = zs.length - 1; i >= 0; i--) { const p = project(at(zs[i]), zs[i], high); c.lineTo(p.x, p.y); }
    c.closePath(); c.fill();
  }
  /** A wall Benny can run on, in volume (owner, 20 Nov.): its shadow at its foot, its top seen from above (wallTop), its painted strip
   *  along the road, whose grass cap sticks up over the top's edge, and its end facing Benny when it begins ahead of her (one lane
   *  thick, the start of the same picture laid flat, a little shaded). */
  function runWall(c: CanvasRenderingContext2D, g: BennyRun, w: WallSegment, dir: number, from: number, to: number, world: RunSetting): void {
    // (A wall of the ruins shows the ruined wall's painting, cream stone and ivy, once loaded; its coping a little higher, at its top.)
    const ruin = w.ruin ? stripOf(RUIN_WALL) : null, wall = RUN_SIDES.wall, pic = ruin ?? stripOf(wall.picture[world]), x = (z: number) => dir * (wallXAt(g, z) + wall.out);
    if (!pic) { flatBand(c, g, x, from, to, wall.high, '#e8d3a6'); flatBand(c, g, x, from, to, wall.high * .22, '#8fd0ee'); return; }
    footShadow(c, g, dir, from, to);
    wallTop(c, g, x, dir, from, to, wall.high * (ruin ? RUIN_TOP : wall.top.topAt));
    stripBand(c, g, x, from, to, wall.high, pic, 0, true);
    if (from > 0 && from === w.from - g.distance) {
      const a = project(x(from), from, 0), b = project(x(from) + dir * WALL_THICK, from, wall.high), left = Math.min(a.x, b.x), right = Math.max(a.x, b.x);
      if (right > 0 && left < width && a.y > b.y) {
        const level = stripLevel(pic, (a.y - b.y) / pic[0].h), part = Math.min(1, WALL_THICK / (wall.high * pic[0].w / pic[0].h));
        c.drawImage(level.el, 0, 0, level.w * part, level.h, left, b.y, right - left, a.y - b.y);
        c.fillStyle = 'rgba(60,30,30,.22)'; c.fillRect(left, b.y, right - left, a.y - b.y);
        const haze = hazeAt(from); if (haze > .02) { c.fillStyle = `rgba(${FOG},${haze.toFixed(3)})`; c.fillRect(left, b.y, right - left, a.y - b.y); }
      }
    }
  }
  /** The painted cream stones of a wall's top, as patterns of its decor tile (near and far copies, per drawing context). */
  const topFill = {k: null as CanvasRenderingContext2D | null, from: null as CanvasImageSource | null, near: null as CanvasPattern | null, far: null as CanvasPattern | null};
  function topPattern(c: CanvasRenderingContext2D, far: boolean): CanvasPattern | null {
    const t = decor[RUN_SIDES.wall.top.file as DecorName], src = t?.near;
    if (!src || !t.far || !meadowMatrix) return null;
    if (topFill.k !== c || topFill.from !== src) { topFill.k = c; topFill.from = src; topFill.near = c.createPattern(src, 'repeat'); topFill.far = c.createPattern(t.far, 'repeat'); }
    return far ? topFill.far : topFill.near;
  }
  /**
   * The top of a wall to run on, seen from above (owner, 20 Nov.: « en volume »): one lane wide from its face at `at(z)` m across
   * outwards (`dir`), `up` m high, from `from` to `to` m ahead, its painted stones laid flat, in slices from the farthest, each about
   * a column high on the screen and filled with the stones' pattern set to that slice's perspective (no seam where the tile repeats);
   * then, over the whole of it at once, the sky's light and a darker rim along its outer edge.
   */
  function wallTop(c: CanvasRenderingContext2D, g: BennyRun, at: (z: number) => number, dir: number, from: number, to: number, up: number): void {
    const T = RUN_SIDES.wall.top.tile, rowPx = columnPx * 1.6, outer = (z: number) => at(z) + dir * WALL_THICK;
    const m = meadowMatrix; if (!topPattern(c, false) || !m) return;
    for (let z = to; z > from;) {
      // The slice from `z1` (near, A) to `z` (far, B): about `rowPx` high on the screen, never more than 12 m long.
      const B = project(at(z), z, up), probe = Math.max(from, z - .1), perMetre = (project(at(probe), probe, up).y - B.y) / Math.max(.001, z - probe);
      const z1 = Math.max(from, z - Math.min(12, Math.max(.05, rowPx / Math.max(.001, perMetre)))), A = project(at(z1), z1, up);
      const far = z, near = z1; z = z1;
      if (A.y < -2 || B.y > height + 2 || A.y - B.y < .05) continue;
      const An = project(outer(near), near, up), Bn = project(outer(far), far, up);
      if (Math.max(A.x, An.x, B.x, Bn.x) < 0 || Math.min(A.x, An.x, B.x, Bn.x) > width) continue;
      const pattern = topPattern(c, far > 30), side = far > 30 ? FAR_SIDE : NEAR_SIDE; if (!pattern) return;
      // The pattern: across its tile from the face outwards, along it with the road (the slice's own slant and foreshortening).
      const perV = T / side / (far - near), s = (A.s + B.s) / 2, v0 = posmod((g.distance + near) / T, 1) * side;
      m.a = dir * s * T / side; m.b = 0; m.c = (B.x - A.x) * perV; m.d = (B.y - A.y) * perV; m.e = A.x - m.c * v0; m.f = A.y - m.d * v0;
      pattern.setTransform(m);
      // (Half a pixel more on its far side: no hairline between two slices.)
      c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(An.x, An.y); c.lineTo(Bn.x, Bn.y - .5); c.lineTo(B.x, B.y - .5); c.closePath();
      c.fillStyle = pattern; c.fill();
      const haze = hazeAt(far); if (haze > .02) { c.fillStyle = `rgba(${FOG},${haze.toFixed(3)})`; c.fill(); }
    }
    // The sky's light on the whole top, then its outer rim a little darker (where it turns down out of sight).
    const zs = cuts(g, from, to), band = (x0: (z: number) => number, x1: (z: number) => number, fill: string) => {
      c.beginPath(); zs.forEach((z, i) => { const p = project(x0(z), z, up); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
      for (let i = zs.length - 1; i >= 0; i--) { const p = project(x1(zs[i]), zs[i], up); c.lineTo(p.x, p.y); }
      c.closePath(); c.fillStyle = fill; c.fill();
    };
    band(at, outer, 'rgba(255,240,218,.18)');
    band(z => outer(z) - dir * .16, outer, 'rgba(120,72,52,.32)');
  }
  /** Sets the transform to `base` sheared by `ky` around x = `left` (what save, transform and restore did, in one order). */
  function shear(c: CanvasRenderingContext2D, base: DOMMatrix, ky: number, left: number): void {
    c.setTransform(base.a + base.c * ky, base.b + base.d * ky, base.c, base.d, base.e - base.c * ky * left, base.f - base.d * ky * left);
  }
  /**
   * A painted strip standing along the road at `at(z)` m across, from `from` to `to` m ahead, `high` m tall, repeating every so many
   * metres (its proportions kept), drawn column by column from the farthest: each column sheared along the slope of the strip there.
   * Near Benny its top and its foot slope apart, so a tall column is cut into slices, each sheared on its own: no more stair steps on
   * the edges (owner, 19 Nov.). `shift` moves the picture along (a share of it); a `solid` strip takes the far haze.
   */
  function stripBand(c: CanvasRenderingContext2D, g: BennyRun, at: (z: number) => number, from: number, to: number, high: number, pic: StripPicture, shift = 0, solid = false): void {
    const tile = high * pic[0].w / pic[0].h, base = c.getTransform(); let sheared = false;
    const horizon = height * HORIZON, eye = cameraHeight() + camUp;
    for (let z = to; z > from;) {
      const ax = screenX(at(z), z), perMetre = Math.abs(ax - screenX(at(z - .1), z - .1)) / .1;
      const z1 = Math.max(from, z - Math.min(tile * .9, Math.max(.03, columnPx / Math.max(.001, perMetre)))), bx = screenX(at(z1), z1);
      const left = Math.min(ax, bx), dx = Math.abs(ax - bx), across = dx + 1;
      // (Each side's height on the screen: horizon + (eye - h) × its scale.)
      const sl = scaleAt(ax <= bx ? z : z1), sr = scaleAt(ax <= bx ? z1 : z);
      const b0 = horizon + eye * sl, b1 = horizon + eye * sr, t0 = horizon + (eye - high) * sl, t1 = horizon + (eye - high) * sr;
      const seen = solid ? 1 : 1 - hazeAt(z);
      if (seen > .02 && Math.max(b0, b1) > 0 && Math.min(t0, t1) < height + 40 && left < width + 40 && left + across > -40) {
        // The copy nearest the column's size: as tall as it is on the screen, or squeezed along the road at most two to one.
        const along = (z - z1) / tile, level = stripLevel(pic, Math.min((b0 + b1 - t0 - t1) / 2 / pic[0].h, 2 * across / Math.max(1, along * pic[0].w)));
        const sx = posmod((g.distance + z1) / tile + shift, 1) * level.w, sw = Math.max(.5, along * level.w);
        // How far the top and the foot of the column part from one shear: as many slices as it takes to keep that under two pixels.
        const slices = dx > .01 ? Math.min(3, Math.max(1, Math.ceil(Math.abs((t1 - t0) - (b1 - b0)) / 3))) : 1;
        for (let i = 0; i < slices; i++) {
          const h0 = high * i / slices, h1 = high * (i + 1) / slices;
          const l0 = horizon + (eye - h0) * sl, r0 = horizon + (eye - h0) * sr, l1 = horizon + (eye - h1) * sl, r1 = horizon + (eye - h1) * sr;
          const ky = dx > .01 ? ((r0 - l0) + (r1 - l1)) / 2 / dx : 0, lean = ky * dx / 2;
          shear(c, base, ky, left); sheared = true;
          const top = (l1 + r1) / 2 - lean, bottom = (l0 + r0) / 2 - lean, sy = level.h * (1 - h1 / high), sh = level.h / slices;
          if (!solid) c.globalAlpha = seen;
          c.drawImage(level.el, sx, sy, sw, sh, left - .5, top - (i < slices - 1 ? .6 : 0), across, bottom - top + (i < slices - 1 ? .6 : 0) + .5);
          if (solid) { const haze = hazeAt(z); if (haze > .02) { c.fillStyle = `rgba(${FOG},${haze.toFixed(3)})`; c.fillRect(left - .5, top, across, bottom - top + .5); } }
        }
      }
      z = z1;
    }
    if (sheared) c.setTransform(base);
    if (!solid) c.globalAlpha = 1;
  }
  /** The copy of a strip for a drawing `share` of its full size. */
  const stripLevel = (pic: StripPicture, share: number): StripLevel => pic[Math.max(0, Math.min(pic.length - 1, Math.floor(-Math.log2(Math.max(1e-6, share)))))];
  /** One painted thing of a world's sheet, standing at `x` m across, `ahead` m away, `up` m high; which one and its size are drawn from
   *  `n` (the same every frame). It fades in from afar. */
  function prop(c: CanvasRenderingContext2D, n: number, world: RunSetting, x: number, ahead: number, up: number, scale: number): void {
    const image = decor[PROP_SHEET[world]].image, props = PROPS[world]; if (!image || !image.complete || !image.naturalWidth || ahead > FAR) return;
    const cell = image.width / 3, [col, rw, tall] = props[Math.floor(hash01(n + 31) * props.length) % props.length], size = scale * tall * (.85 + hash01(n + 59) * .3) / .82;
    const p = project(x, ahead, up), px = size * p.s; if (p.x + px / 2 < 0 || p.x - px / 2 > width || px < 1) return;
    const seen = Math.max(0, Math.min(1, (FAR - ahead) / 12)) * (1 - hazeAt(ahead)); if (seen < .02) return;
    c.globalAlpha = seen; c.drawImage(image, col * cell, rw * cell, cell, cell, p.x - px / 2, p.y - px * .93, px, px); c.globalAlpha = 1;
  }
  /** The shadow at a wall's foot on the ground: it sits the wall on the road. */
  function footShadow(c: CanvasRenderingContext2D, g: BennyRun, dir: number, from: number, to: number): void {
    const zs = cuts(g, from, to), x = (z: number) => dir * wallXAt(g, z); c.beginPath();
    zs.forEach((z, i) => { const p = project(x(z), z, 0); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
    for (const z of [...zs].reverse()) { const p = project(x(z) - dir * .9, z, 0); c.lineTo(p.x, p.y); }
    c.closePath(); c.fillStyle = 'rgba(70,30,20,.2)'; c.fill();
  }
  const worldAhead = (ahead: number): RunSetting => game ? settingAt(game, game.distance + ahead) : 'grotte';
  /** The tall grass behind a fence, taller than Benny (RUN_SIDES.grass), coming out of the fog like the rest. */
  function tallGrass(c: CanvasRenderingContext2D, g: BennyRun, dir: number, from: number, to: number, world: RunSetting): void {
    const t = RUN_SIDES.grass, pic = stripOf(t.picture[world]);
    if (!pic) { flatBand(c, g, z => dir * (halfAt(g, z) + t.out), from, to, t.high * .8, '#5f9a3a'); return; }
    stripBand(c, g, z => dir * (halfAt(g, z) + t.out), from, to, t.high, pic, dir > 0 ? .37 : 0);
  }
  /** A fence along the road (not run on), in its painted picture (RUN_SIDES.fence). */
  function fence(c: CanvasRenderingContext2D, g: BennyRun, dir: number, from: number, to: number, world: RunSetting): void {
    const f = RUN_SIDES.fence, pic = stripOf(f.picture[world]), at = (z: number) => dir * (halfAt(g, z) + f.out);
    if (!pic) { flatBand(c, g, at, from, to, f.high, '#b07a3c'); return; }
    // In volume, beam by beam (owner, 21 Nov.: « que ça fasse barrière par poutre »): its face behind, the top of each rail seen from
    // above, its face along the road.
    const back = (z: number) => at(z) + dir * f.thick, shift = dir > 0 ? .5 : 0, zs = cuts(g, from, to);
    if (from < FENCE_BACK_NEAR) stripBand(c, g, back, from, Math.min(to, FENCE_BACK_NEAR), f.high, pic, shift);
    for (const rail of railsOf(pic)) {
      const up = f.high * (1 - rail.at);
      c.fillStyle = rail.colour;
      for (let i = 1; i < zs.length; i++) {
        const z0 = zs[i - 1], z1 = zs[i], seen = 1 - hazeAt(Math.max(z0, z1)); if (seen < .02) continue;
        const A = project(at(z0), z0, up), B = project(back(z0), z0, up), D = project(back(z1), z1, up), E = project(at(z1), z1, up);
        if (Math.max(A.y, E.y) < 0 || Math.min(A.y, E.y) > height) continue;
        c.globalAlpha = seen; c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.lineTo(D.x, D.y - .5); c.lineTo(E.x, E.y - .5); c.closePath(); c.fill();
      }
      c.globalAlpha = 1;
    }
    stripBand(c, g, at, from, to, f.high, pic, shift);
  }
  /** A fence painting's rails (where each one's top is, a share of the height from the top: rows solid nearly all along) and the
   *  colour of each one's top in the light (a little lighter than its face), read once from the painting. */
  const rails = new WeakMap<StripPicture, {at: number; colour: string}[]>();
  function railsOf(pic: StripPicture): {at: number; colour: string}[] {
    const known = rails.get(pic); if (known) return known;
    const found: {at: number; colour: string}[] = [];
    try {
      const level = pic[pic.length - 1], w = Math.max(1, Math.round(level.w)), h = Math.max(1, Math.round(level.h));
      const k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d', {willReadFrequently: true});
      if (x) {
        x.drawImage(level.el, 0, 0, w, h, 0, 0, w, h); const data = x.getImageData(0, 0, w, h).data;
        const solid = (y: number) => { let n = 0; for (let i = 0; i < w; i++) if (data[(y * w + i) * 4 + 3] > 200) n++; return n >= w * .85; };
        for (let y = 0; y < h; y++) {
          if (!solid(y)) continue;
          let end = y; while (end < h && solid(end)) end++;
          if (end - y >= Math.max(2, h * .04)) {
            let r = 0, gr = 0, b = 0, n = 0;
            for (let yy = y; yy < Math.min(end, y + Math.max(2, Math.round(h * .04))); yy++) for (let i = 0; i < w; i++) { const o = (yy * w + i) * 4; if (data[o + 3] > 200) { r += data[o]; gr += data[o + 1]; b += data[o + 2]; n++; } }
            const lit = (v: number) => Math.min(255, Math.round(v / Math.max(1, n) * 1.12 + 8));
            found.push({at: y / h, colour: `rgb(${lit(r)},${lit(gr)},${lit(b)})`});
          }
          y = end;
        }
      }
    } catch { found.length = 0; }
    rails.set(pic, found); return found;
  }

  const button = (label: string, action: () => void, key: string) => {
    const element = document.createElement('button'); element.type = 'button'; element.textContent = label; element.dataset[key] = '';
    element.addEventListener('click', event => { event.stopPropagation(); action(); }); return element;
  };
  const paragraph = (text: string, className: string) => { const p = document.createElement('p'); p.className = className; p.textContent = text; return p; };
  function showCard(...children: HTMLElement[]): void { counting = null; card.classList.remove('benny-run-end'); card.replaceChildren(...children); card.hidden = false; }
  /**
   * The words of the run, kept off the middle of the road (see bennyRunNotices): `tip` for a sentence (one at a time on the label
   * under the top bar, the others wait), `word` for a short big word that does not last; the danger is shown, not written
   * (the screen's edges beat red while the Dragon is on Benny's tail).
   */
  const tips = new RunTips(), words = new RunWords();
  let shownTip: string | null = null, shownWord: RunWord | null = null;
  const tip = (text: string, urgent = false) => { tips.say(text, clock(), urgent); notices(); };
  function word(text: string, rank: WordRank = WORD.cheer, sub?: string): void { words.say(text, clock(), rank, sub); notices(); }
  /** Puts the tip and the word of this moment on screen (a new one springs in). */
  function notices(): void {
    const now = clock(), t = running || tips.held ? tips.tick(now) : null;
    if (t !== shownTip) { shownTip = t; tipLine.hidden = !t; if (t) { tipLine.textContent = t; tipLine.classList.remove('show'); void tipLine.offsetWidth; tipLine.classList.add('show'); } }
    const w = words.current(now);
    if (w && w !== shownWord) {
      pop.replaceChildren(w.text); if (w.sub) { const sub = document.createElement('small'); sub.textContent = w.sub; pop.append(sub); }
      pop.classList.toggle('benny-run-count', w.rank === WORD.count); pop.classList.toggle('benny-run-small', w.rank === WORD.combo);
      pop.style.animationDuration = `${w.ms}ms`; pop.classList.remove('show'); void pop.offsetWidth; pop.classList.add('show');
    }
    shownWord = w;
  }
  /**
   * The canvas resolution, at most 2 pixels per point: on a device that cannot keep up (more than half the frames of the last
   * 60 slower than 50 per second), it steps down by a quarter (by half when most were slower than 30 per second), to 1 at
   * the least, after its walls are drawn in wider columns: a little softer, but smooth, and always painted.
   */
  /** (Read from the page at most twice a second: asking where the counter is every frame makes the browser lay the page out.) */
  let coinSpot = {x: 0, y: 0}, coinSpotAt = -1e9;
  let ratioCap = 2, sampled = 0, slowSampled = 0, verySlow = 0, lastFrameAt = 0, drawMs = 0;
  function watchFrames(now: number): void {
    const gap = now - lastFrameAt; lastFrameAt = now;
    if (gap <= 0 || gap > 200) return; // A pause or a hidden tab: not a measure.
    // (A steady 30 a second is a screen held to 30, an iPhone saving its battery: not a device that cannot keep up. Slow is
    //  missing 60 without being held to 30, or stalling.)
    // (Or a frame that takes most of a 60th of a second to draw, whatever the screen's pace.)
    sampled++; if ((gap > 20 && gap < 29) || gap > 40 || drawMs > SLOW_DRAW_MS) slowSampled++; if (gap > 40) verySlow++;
    if (sampled < 60) return;
    // Too slow: first wider wall columns (fewer pictures, the same look), then a softer picture, down to one pixel a point.
    if (slowSampled > sampled / 2) {
      if (detail < DETAIL.length - 1) { detail++; columnPx = DETAIL[detail].column; }
      else if (ratioCap > 1 && (window.devicePixelRatio || 1) > 1) { ratioCap = Math.max(1, ratioCap - (verySlow > sampled / 2 ? .5 : .25)); measure(); }
    }
    sampled = 0; slowSampled = 0; verySlow = 0;
  }
  /** Full quality again (lot 2.2): a slow stretch of one run (the pictures still loading at its start) does not soften the next. */
  function fullQuality(): void {
    detail = 0; columnPx = DETAIL[0].column; ratioCap = 2; sampled = 0; slowSampled = 0; verySlow = 0; lastFrameAt = 0; drawMs = 0; measure();
  }
  function measure(): void {
    const ratio = Math.min(ratioCap, window.devicePixelRatio || 1), box = canvas.getBoundingClientRect();
    width = Math.max(1, box.width); height = Math.max(1, box.height);
    coinSpotAt = -1e9;
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    context?.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (floor) { const f = floor.canvas.style; f.left = `${canvas.offsetLeft}px`; f.top = `${canvas.offsetTop}px`; f.width = `${width}px`; f.height = `${height}px`; }
  }
  /** A coin landing on the counter: it bumps, in Web Animations (lot 2.5: restarting a CSS animation made the page lay itself out). */
  const still = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  function bump(el: HTMLElement): void {
    if (still?.matches) return;
    if (typeof el.animate === 'function') { el.animate([{transform: 'scale(1.18)'}, {transform: 'none'}], {duration: 180, easing: 'ease-out'}); return; }
    el.classList.remove('benny-run-got'); void el.offsetWidth; el.classList.add('benny-run-got');
  }
  /** The record when this run started, whether it is beaten yet, and the last 500 m reached. */
  /** How many times each kind of obstacle has been got past this run. */
  const cleared = new Map<string, number>();
  /** The row of pillars across the road ahead and when it was looked for (rowAcross); whether this run has said to run on the wall. */
  let rowAhead = -1, rowLookedAt = -1e9, rowTold = false;
  let comboShown = 0, livesLost = false, multShown = 1, runBest = 0, beaten = false, milestone = 0, metresBest = 0, metresBeaten = false;
  /** The hints already given on this device. */
  const hinted = (() => { try { return new Set<string>(JSON.parse(localStorage.getItem(HINTS_KEY) ?? '[]')); } catch { return new Set<string>(); } })();
  function hints(g: BennyRun): void {
    if (g.tutorial) return;
    // A row of pillars across the road, the first one of the run while she has not run on a wall yet: said (each run).
    if (!rowTold && g.wallRuns === 0 && !g.wall) { const row = rowAcross(g); if (row >= 0 && row - g.distance < 40) { rowTold = true; tip(WALL_ROW_TIP); } }
    const near = (z: number) => z - g.distance > 0 && z - g.distance < 38;
    const kinds: HintKind[] = [];
    for (const e of g.entities) if (near(e.z)) kinds.push(...(e.rock ? ['rock'] : e.geyser ? ['geyser'] : e.cart ? ['cart'] : e.snow ? ['snow'] : e.bale ? ['bale'] : e.kind === 'fireball' ? ['fire'] : e.kind === 'spring' ? ['spring'] : e.gold ? ['gold'] : []) as HintKind[]);
    if (g.pits.some(p => near(p.from))) kinds.push('pit');
    if (g.platforms.some(p => near(p.from))) kinds.push('platform');
    // The first stretch with no wall (no pit in it): the void at the side.
    if (g.walls.some(w => w.void && near(w.from)) && !g.pits.some(p => p.open && near(p.from))) kinds.push('edge');
    const kind = kinds.find(k => !hinted.has(k)); if (!kind) return;
    hinted.add(kind); tip(HINTS[kind]);
    try { localStorage.setItem(HINTS_KEY, JSON.stringify([...hinted])); } catch { /* Only for this session. */ }
  }
  /** The counters change a frame only where their text or look really changed (owner, 17 Nov.: « très laggy » on the iPhone;
   *  rewriting a counter each frame made the browser lay the page out and refresh what VoiceOver reads, every frame). */
  const put = (el: HTMLElement, text: string) => { if (el.textContent !== text) el.textContent = text; };
  const hide = (el: HTMLElement, hidden: boolean) => { if (el.hidden !== hidden) el.hidden = hidden; };
  const label = (el: HTMLElement, text: string) => { if (el.getAttribute('aria-label') !== text) el.setAttribute('aria-label', text); };
  const style = (el: HTMLElement, prop: string, value: string) => { if (el.style.getPropertyValue(prop) !== value) el.style.setProperty(prop, value); };
  function hud(): void {
    const g = game; if (!g) return;
    hints(g);
    put(score, `${g.score}`);
    // Beating the record during the run: said at once, with confetti, and the score turns gold.
    if (!beaten && runBest > 0 && g.score > runBest && !g.tutorial) {
      beaten = true; score.classList.add('benny-run-beaten'); word('Nouveau record !', WORD.record); sound('power');
      burst(width / 2, height * .3, ['#ff6b6b', '#ffb84d', '#ffe66b', '#7be08a', '#6bb8ff', '#b07bff'], 40, 420);
    }
    // The challenge under way and how far along it is.
    // The challenge under way, in a panel at the bottom with its progress bar.
    const ch = g.challenge; put(challengeLine, ch ? `Défi : ${CHALLENGE_TEXT[ch.kind](ch.goal)} · ${ch.count}/${ch.goal}` : '');
    hide(quest, !ch || tips.held || !running); if (ch) style(questFill, 'width', `${Math.round(Math.min(1, ch.count / ch.goal) * 100)}%`);
    // Every 500 m.
    const reached = Math.floor(g.distance / 500) * 500;
    if (metresBest > 0 && !metresBeaten && g.distance > metresBest) { metresBeaten = true; word('Plus loin que jamais !', WORD.big); sound('power', 1.2); }
    if (reached > milestone && !g.tutorial && reached % 1000) { milestone = reached; word(`${reached} m !`, WORD.big); sound('coin', 1.5); }
    // A combo shows only its count of hits (owner: no bar, nothing else): a big word at each new hit, brief.
    if (g.combo !== comboShown) { if (g.combo > 1 && g.at <= g.comboUntil && !tips.held) word(`${g.combo} coups`, WORD.combo); comboShown = g.combo; }
    put(metres, `${Math.floor(g.distance)} m`); { let flying = 0; const now = clock(); for (const f of coinFlights) if (now - f.at < COIN_FLIGHT) flying++;
      const landed = Math.max(0, g.coins - flying); if (`${landed}` !== coins.textContent) { if (landed > Number(coins.textContent)) bump(coins); coins.textContent = `${landed}`; } } label(coins, plural(g.coins, 'pièce'));
    // The Hearts won so far in this run, shown once there is one.
    hide(hearts, g.hearts === 0); put(hearts, `${g.hearts}`); label(hearts, plural(g.hearts, 'cœur'));
    const active = g.active && g.at < g.active.until ? g.active : null;
    put(powerLine, active ? `${POWER_NAMES[active.power]} · ${Math.ceil((active.until - g.at) / 1000)} s` : '');
    // Its last second: the line blinks (and Benny's aura too), so its end is no surprise.
    powerLine.classList.toggle('benny-run-ending', !!active && active.until - g.at < POWER_ENDING);
    // After a bump: how long the Dragon stays on Benny's tail (a second bump meanwhile ends the run).
    const left = g.lastBumpAt === null || g.tutorial ? 0 : BENNY_RUN.dragonMs - (g.at - g.lastBumpAt);
    layer.classList.toggle('benny-run-chased', left > 0 && !g.over && running);
    // The bumps before the Dragon catches Benny, as two hearts (the rule unchanged: a second bump while she is on Benny's tail ends
    // the run): the second one lost after a bump fills back up over `dragonMs`, and is whole again when the Dragon flies off.
    const lost = left > 0 || g.over;
    lastLife.classList.toggle('benny-run-lost', lost); style(lastLife, '--fill', lost && !g.over ? `${Math.round((1 - left / BENNY_RUN.dragonMs) * 100)}%` : '0%');
    if (lost !== livesLost) { livesLost = lost; if (lost) { lastLife.classList.remove('benny-run-broke'); void lastLife.offsetWidth; lastLife.classList.add('benny-run-broke'); } }
    label(lives, g.over ? 'Plus de cœur' : left > 0 ? `Encore un choc et la Dragon t’attrape (${Math.ceil(left / 1000)} s)` : 'Deux chocs avant que la Dragon t’attrape');
    // The combo's multiplier beside the score, while the combo lasts; it springs at each new step.
    const times = g.combo > 1 && g.at <= g.comboUntil ? comboMultiplier(g.combo) : 1;
    if (times !== multShown) { multShown = times; mult.hidden = times < 2; mult.textContent = `×${times}`; if (times > 1) { mult.classList.remove('show'); void mult.offsetWidth; mult.classList.add('show'); } }
    notices();
  }

  // Perspective: a point `x` metres across, `ahead` metres in front of Benny and `up` metres high.
  // Upright screen, the camera close behind Benny (owner, 14 Nov.: like the lane runners he plays): at her feet the lanes alone are a
  // little wider than the screen (`ROAD_FILL`), the walls beside her out of sight; she runs at `BENNY_AT` of the way down.
  const scale0 = () => Math.min(width * ROAD_FILL, height * .8) / (viewLanes * LANE_WIDTH);
  const cameraHeight = () => Math.min(24, Math.max(2.2, (height * BENNY_AT - height * HORIZON) / scale0()));
  /** The same projection, one figure at a time, creating nothing (lot 2.5: for the loops drawn thousands of times a frame). */
  const scaleAt = (ahead: number) => scale0() * CAMERA_BACK / (Math.max(-CAMERA_BACK + .5, ahead) + CAMERA_BACK);
  const screenX = (x: number, ahead: number) => width / 2 + (x + bendAt(ahead) - camX) * scaleAt(ahead);
  const project = (x: number, ahead: number, up: number) => {
    const horizon = height * HORIZON, s = scale0() * CAMERA_BACK / (Math.max(-CAMERA_BACK + .5, ahead) + CAMERA_BACK);
    return {x: width / 2 + (x + bendAt(ahead) - camX) * s, y: horizon + (cameraHeight() + camUp - up) * s, s};
  };
  // (No more hills, 21 Nov.: the ground is flat, so the ground drawn and the things standing on it always agree.)
  /** The road winds in the distance (drawing only: the lanes and the rules stay straight): everything `ahead` m away is drawn this
   *  many metres aside, nothing at Benny's feet, `bend` m at the far end; the bends come and go with the distance run. */
  let bend = 0;
  const bendAt = (ahead: number) => { const k = Math.min(1, Math.max(0, ahead) / FAR); return bend * k * k; };
  /** The camera follows Benny a little: towards a wall she runs on (and up with her), up with her onto a platform. */
  let camX = 0, camUp = 0;
  const laneX = (lane: number) => (lane - (lanes - 1) / 2) * LANE_WIDTH;
  function quad(c: CanvasRenderingContext2D, points: {x: number; y: number}[], fill: string): void {
    c.beginPath(); c.moveTo(points[0].x, points[0].y); for (const p of points.slice(1)) c.lineTo(p.x, p.y); c.closePath(); c.fillStyle = fill; c.fill();
  }
  /** When the setting last changed under Benny's feet (the sky fades over), and what it was before. */
  let settingSince = -1e9, settingBefore: RunSetting = 'grotte', shownSetting: RunSetting = 'grotte';
  /** The last gate seen ahead (it stays drawn until it has passed the camera). */
  let gate: {z: number; setting: RunSetting} | null = null;
  const gateNow = (g: BennyRun) => { if (g.upcoming) gate = {z: g.upcoming.z, setting: g.upcoming.setting}; return gate && gate.z - g.distance > NEAR && gate.z - g.distance < FAR ? gate : null; };
  /** The arch across the road at the gate, with the new world's name on its panel. */
  function drawGate(c: CanvasRenderingContext2D, g: BennyRun, at: {z: number; setting: RunSetting}): void {
    const look = GATES[at.setting], image = decor[look.name].image, ahead = at.z - g.distance; if (!image || !image.complete || !image.naturalWidth) return;
    const p = project(0, ahead, 0), w = look.wide * p.s, h = w * image.naturalHeight / image.naturalWidth;
    c.globalAlpha = Math.max(0, Math.min(1, (FAR - ahead) / 12)) * (1 - hazeAt(ahead)); c.drawImage(image, p.x - w / 2, p.y - h * .985, w, h);
    const [l, t, r, b] = look.panel, px = p.x - w / 2 + l * w, py = p.y - h * .985 + t * h, pw = (r - l) * w, ph = (b - t) * h;
    if (ph > 6) { const text = SETTING_NAMES[at.setting]; c.textAlign = 'center'; c.textBaseline = 'middle';
      let size = ph * .5; c.font = `800 ${size}px system-ui`; const fit = c.measureText(text).width; if (fit > pw * .9) { size *= pw * .9 / fit; c.font = `800 ${size}px system-ui`; }
      c.fillStyle = '#5a3418'; c.fillText(text, px + pw / 2, py + ph / 2 + size * .05); c.textBaseline = 'alphabetic'; }
    c.globalAlpha = 1;
  }
  /** The scenery beside the road, every few metres beyond the walls: gold heaps and crystals in the cave, lava bubbles and chain
   * posts on the bridge, pines and snowy rocks on the mountain path. Shapes for now, until the painted settings. */
  function scenery(c: CanvasRenderingContext2D, g: BennyRun): void {
    const first = Math.floor((g.distance + NEAR) / 7), last = Math.floor((g.distance + FAR) / 7);
    for (let k = last; k >= first; k--) for (const dir of [-1, 1]) {
      const z = k * 7 + ((k * 37 + (dir > 0 ? 3 : 0)) % 5), ahead = z - g.distance; if (ahead < NEAR || ahead > FAR) continue;
      const kind = (k * 13 + (dir > 0 ? 7 : 0)) % 3, x = dir * (wallXAt(g, ahead) + 1.6 + ((k * 29) % 7) * .45), p = project(x, ahead, 0), s = p.s;
      switch (settingAt(g, z)) {
        case 'grotte':
          if (kind === 0) { c.fillStyle = '#f4c430'; c.beginPath(); c.moveTo(p.x - s * 1.1, p.y); c.lineTo(p.x, p.y - s * .9); c.lineTo(p.x + s * 1.1, p.y); c.fill(); c.fillStyle = '#ffe58a'; c.beginPath(); c.arc(p.x - s * .2, p.y - s * .45, s * .14, 0, Math.PI * 2); c.fill(); }
          else if (kind === 1) { c.fillStyle = '#7fd6e8'; c.beginPath(); c.moveTo(p.x, p.y - s * 1.8); c.lineTo(p.x + s * .35, p.y - s * .6); c.lineTo(p.x, p.y); c.lineTo(p.x - s * .35, p.y - s * .6); c.fill(); }
          else { c.fillStyle = '#7a5a36'; c.beginPath(); c.ellipse(p.x, p.y - s * .3, s * .7, s * .35, 0, 0, Math.PI * 2); c.fill(); }
          break;
        case 'pont':
          if (kind === 2) { c.fillStyle = '#4a3a30'; c.fillRect(p.x - s * .12, p.y - s * 2.2, s * .24, s * 2.2); c.strokeStyle = '#8a7a6a'; c.lineWidth = Math.max(1, s * .06); c.beginPath(); c.moveTo(p.x, p.y - s * 2); c.lineTo(p.x - dir * s * 1.5, p.y - s * 1.2); c.stroke(); }
          else { const r = s * (.25 + .15 * Math.abs(Math.sin(g.at / 300 + k))); c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(p.x, p.y - r * .5, r, 0, Math.PI * 2); c.fill(); }
          break;
        case 'montagne':
          if (kind === 2) { c.fillStyle = '#e9eef4'; c.beginPath(); c.ellipse(p.x, p.y - s * .35, s * .8, s * .45, 0, 0, Math.PI * 2); c.fill(); }
          else if (p.x + s > 0 && p.x - s < width) { c.fillStyle = '#3f7a4a'; c.beginPath(); for (const [w, y] of [[1, .6], [.8, 1.2], [.55, 1.75]]) { c.moveTo(p.x - s * w, p.y - s * (y - .6)); c.lineTo(p.x, p.y - s * (y + .7)); c.lineTo(p.x + s * w, p.y - s * (y - .6)); } c.fill(); c.fillStyle = '#6b4a2a'; c.fillRect(p.x - s * .1, p.y - s * .2, s * .2, s * .25); }
          break;
      }
    }
  }
  /** Above the horizon: the cave's ceiling with its stalactites and a gold glow far off; the lava's red glow with rocks and
   * rising sparks; the mountain sky with two rows of snowy peaks and drifting clouds (shapes until the painted settings). */
  /** The still parts of the settings' skies, painted once into images (per setting, screen size and horizon). */
  const layers = new Map<string, HTMLCanvasElement | null>();
  function skyLayer(key: string, h: number, paint: (k: CanvasRenderingContext2D) => void): HTMLCanvasElement | null {
    const id = `${key}|${width}|${Math.round(h)}`; if (layers.has(id)) return layers.get(id)!;
    const ratio = Math.min(2, window.devicePixelRatio || 1), el = document.createElement('canvas'); el.width = Math.max(1, Math.ceil(width * ratio)); el.height = Math.max(1, Math.ceil((h + 1) * ratio));
    const k = el.getContext('2d'); if (k) { k.scale(ratio, ratio); paint(k); }
    if (layers.size > 16) layers.clear(); layers.set(id, k ? el : null); return k ? el : null;
  }
  /** Above the horizon: the cave's ceiling with its stalactites and a gold glow far off; the lava's red glow with rocks and
   * rising sparks; the mountain sky with two rows of snowy peaks and drifting clouds (shapes until the painted settings). */
  function backdrop(c: CanvasRenderingContext2D, setting: RunSetting): void {
    const horizon = project(0, FAR, 0).y, now = clock(), alpha = c.globalAlpha;
    // The painted sky: its top part, at the right proportions, down to the horizon (over the meadow: the true horizon, where the meadow
    // ends far off, its picture covering the width, its foot there, then a little haze over the line).
    const painted = skyPictures[setting], crop = SKY_FILES[setting].crop;
    if (painted.ready && painted.image && crop) {
      const img = painted.image, foot = height * HORIZON + 1, ih = img.naturalHeight * crop, k = Math.max(width / img.naturalWidth, foot / ih), sw = width / k, sh = foot / k;
      c.drawImage(img, (img.naturalWidth - sw) / 2, ih - sh, sw, sh, 0, 0, width, foot);
      const from = foot * .35, grad = c.createLinearGradient(0, from, 0, foot); grad.addColorStop(0, hazeRgb(0)); grad.addColorStop(.6, hazeRgb(.55)); grad.addColorStop(1, hazeRgb(1));
      c.fillStyle = grad; c.fillRect(0, from, width, foot - from);
      return;
    }
    if (painted.ready && painted.image) { const img = painted.image, h = horizon + 1; c.drawImage(img, 0, 0, img.width, Math.min(img.height, img.width * h / width), 0, 0, width, h); return; }
    const sky = (k: CanvasRenderingContext2D, top: string, bottom: string) => { const grad = k.createLinearGradient(0, 0, 0, horizon); grad.addColorStop(0, top); grad.addColorStop(1, bottom); k.fillStyle = grad; k.fillRect(0, 0, width, horizon + 1); };
    const glow = (k: CanvasRenderingContext2D, colour: string, r: number) => { const grad = k.createRadialGradient(width / 2, horizon, 0, width / 2, horizon, r); grad.addColorStop(0, colour); grad.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = grad; k.fillRect(0, 0, width, horizon + 1); };
    const ridge = (k: CanvasRenderingContext2D, colour: string, base: number, peaks: number, rise: number, seed: number, snow?: string) => {
      const points: [number, number][] = [];
      for (let i = 0; i <= peaks * 2; i++) points.push([(i + (i % 2 ? (((i * seed) % 7) - 3) * .12 : 0)) / (peaks * 2) * width, base - (i % 2 ? rise * (.55 + ((i * seed) % 9) / 18) : rise * ((i * seed) % 5) / 14)]);
      k.fillStyle = colour; k.beginPath(); k.moveTo(0, horizon + 1); for (const [x, y] of points) k.lineTo(x, y); k.lineTo(width, horizon + 1); k.fill();
      if (snow) { k.fillStyle = snow; for (let i = 1; i < points.length; i += 2) { const [x, y] = points[i], [lx, ly] = points[i - 1], [rx, ry] = points[i + 1];
        const q = .3; k.beginPath(); k.moveTo(x, y); k.lineTo(x + (rx - x) * q, y + (ry - y) * q); k.lineTo(x, y + (ry - y) * q * .7); k.lineTo(x + (lx - x) * q, y + (ly - y) * q); k.fill(); } }
    };
    // A still layer drawn from its image (only from `from` of the way down, where it has something), or straight onto the screen.
    const still = (key: string, paint: (k: CanvasRenderingContext2D) => void, from = 0) => { const el = skyLayer(setting + key, horizon, paint); if (!el) { paint(c); return; }
      const top = Math.floor(horizon * from), k = el.height / (horizon + 1); c.drawImage(el, 0, top * k, el.width, el.height - top * k, 0, top, width, horizon + 1 - top); };
    switch (setting) {
      case 'grotte':
        still('', k => {
          sky(k, '#1a110a', '#5e4122'); glow(k, 'rgba(255,214,120,.45)', width * .45);
          k.fillStyle = '#2b1d11';
          for (let i = 0; i < 16; i++) { const x = (i + .5) / 16 * width + (((i * 37) % 11) - 5) * 2, w = width / 34 * (1 + ((i * 17) % 3) * .35), len = horizon * (.22 + ((i * 53) % 7) / 16);
            k.beginPath(); k.moveTo(x - w, 0); k.lineTo(x + w, 0); k.lineTo(x, len); k.fill(); }
        });
        break;
      case 'pont':
        still('', k => { sky(k, '#230b08', '#b5381a'); glow(k, 'rgba(255,150,60,.5)', width * .55); ridge(k, '#3a1712', horizon, 7, horizon * .28, 13); });
        for (let i = 0; i < 18; i++) { const x = ((i * 97) % 100) / 100 * width, y = horizon - ((now / 18 + i * 61) % (horizon * 1.1)), r = 1.5 + (i % 3);
          c.globalAlpha = alpha * Math.max(0, Math.min(1, y / horizon)); c.fillStyle = i % 2 ? '#ffb04a' : '#ffd27a'; c.beginPath(); c.arc(x + Math.sin(now / 400 + i) * 6, y, r, 0, Math.PI * 2); c.fill(); }
        c.globalAlpha = alpha;
        break;
      case 'montagne':
        still('-sky', k => sky(k, '#79b4e4', '#f6c9a2'));
        for (let i = 0; i < 4; i++) { const x = ((now / 90 + i * width * .37) % (width * 1.4)) - width * .2, y = horizon * (.18 + i * .13);
          c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(x, y, width * .09, horizon * .06, 0, 0, Math.PI * 2); c.ellipse(x + width * .06, y - horizon * .03, width * .06, horizon * .05, 0, 0, Math.PI * 2); c.fill(); }
        still('-peaks', k => { ridge(k, '#9fb0cc', horizon - horizon * .05, 4, horizon * .55, 5, '#f4f8fc'); ridge(k, '#7d93b2', horizon, 6, horizon * .3, 11, '#e6eef6'); }, .35);
        break;
    }
  }
  /** Embers rising over the lava, snowflakes drifting down on the mountain (screen-space, the same paths every time: cheap). */
  function weather(c: CanvasRenderingContext2D, g: BennyRun, now: number): void {
    const fade = Math.min(1, (clock() - settingSince) / SKY_FADE);
    for (const [setting, alpha] of [[settingBefore, 1 - fade], [g.setting, fade]] as const) {
      if (alpha <= .01 || (setting !== 'pont' && setting !== 'montagne')) continue;
      const n = WEATHER[setting], snow = setting === 'montagne';
      // (Grouped by colour and by a few steps of fading: one order fills a group, not one a flake.)
      const groups = new Map<string, number[]>();
      for (let i = 0; i < n; i++) {
        const speed = snow ? 40 + hash01(i * 7 + 1) * 50 : 60 + hash01(i * 7 + 1) * 90, size = snow ? 1.5 + hash01(i * 7 + 2) * 2.8 : 1.2 + hash01(i * 7 + 2) * 2.2;
        const span = height + 40, run = ((now / 1000) * speed + hash01(i * 7 + 3) * span) % span, y = snow ? run - 20 : height + 20 - run;
        const x = hash01(i * 7 + 4) * width + Math.sin(now / (snow ? 900 : 600) + i) * (snow ? 14 : 8);
        const fade = snow ? .85 : Math.round(Math.max(0, Math.min(1, (height - run) / height)) * 5) / 5 * .9; if (fade <= 0) continue;
        const key = `${snow ? '#ffffff' : i % 3 ? '#ffb04a' : '#ffe27a'}|${fade}`, list = groups.get(key) ?? []; list.push(x, y, size); groups.set(key, list);
      }
      for (const [key, list] of groups) {
        const [fill, fade] = key.split('|'); c.globalAlpha = alpha * Number(fade); c.fillStyle = fill; c.beginPath();
        for (let k = 0; k < list.length; k += 3) { c.moveTo(list[k] + list[k + 2], list[k + 1]); c.arc(list[k], list[k + 1], list[k + 2], 0, Math.PI * 2); }
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }
  function road(c: CanvasRenderingContext2D, g: BennyRun, colours: typeof SETTING_COLOURS[RunSetting]): void {
    // The sky fades from the last setting's over 800 ms.
    const fade = Math.min(1, (clock() - settingSince) / SKY_FADE);
    // (No roll of the camera on a wall: owner, 16 Nov., « je ne veux pas que la caméra fasse de rotation, elle doit rester la même ».)
    // (Under the floor drawn by the graphics card, the canvas is clear: the sky drawn over its top, the rest left for the floor.)
    if (floorOn()) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); }
    const sky = (setting: RunSetting) => backdrop(c, setting);
    if (fade < 1) { sky(settingBefore); c.globalAlpha = fade; }
    sky(g.setting); c.globalAlpha = 1;
    // Painted, the ground of the track (floor, walls, gaps) is drawn on its own layer at a softer resolution, then laid on the
    // screen in one go: the textures are soft anyway, and it is four times less to paint (the characters stay sharp).
    const gpu = floorOn() && floor ? floor.draw(floorView(g)) : false;
    if (floor) floor.canvas.hidden = !gpu;
    const layer = !gpu && decorReady() ? groundLayer() : null;
    if (gpu) ground(c, g, colours, true);
    else if (layer) { layer.k.clearRect(0, 0, width, height); ground(layer.k, g, colours); c.drawImage(layer.el, 0, 0, layer.el.width, layer.el.height, 0, 0, width, height); }
    else if (!gpu) ground(c, g, colours);
    // The setting's wash, blended from the last one's.
    if (decorReady()) { const a = SETTING_WASH[fade < 1 ? settingBefore : g.setting], b = SETTING_WASH[g.setting], k = fade < 1 ? fade : 1, mix = (i: number) => a[i] + (b[i] - a[i]) * k;
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = `rgba(${mix(0) | 0},${mix(1) | 0},${mix(2) | 0},${(mix(3) * 1.3).toFixed(3)})`; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); }
  }
  let layerEl: HTMLCanvasElement | null = null, layerK: CanvasRenderingContext2D | null = null;
  function groundLayer(): {el: HTMLCanvasElement; k: CanvasRenderingContext2D} | null {
    if (!layerEl) { layerEl = document.createElement('canvas'); layerK = layerEl.getContext('2d'); }
    if (!layerK) return null;
    const ratio = Math.min(GROUND_RATIO, ratioCap, window.devicePixelRatio || 1), w = Math.max(1, Math.round(width * ratio)), h = Math.max(1, Math.round(height * ratio));
    if (layerEl.width !== w || layerEl.height !== h) { layerEl.width = w; layerEl.height = h; }
    layerK.setTransform(ratio, 0, 0, ratio, 0, 0); return {el: layerEl, k: layerK};
  }
  /** What the floor drawn by the graphics card needs this frame (see bennyRunFloor). */
  function floorView(g: BennyRun): RunFloorView {
    const d = g.distance, ahead = (list: readonly {from: number; to: number}[]) => list.map(r => [r.from - d, r.to - d] as const).filter(([a, b]) => b > NEAR && a < 2000);
    // (The ground and the field are soft paintings: drawn at 1.5 pixels a point at most, a quarter of the graphics card's work on a phone.)
    return {width, height, ratio: Math.min(ratioCap, FLOOR_RATIO, window.devicePixelRatio || 1), shiftX: shakeX, shiftY: shakeY,
      horizon: height * HORIZON, scale: scale0(), cameraHeight: cameraHeight() + camUp, cameraBack: CAMERA_BACK, cameraX: camX, bend, bendFar: FAR,
      meadowTile: MEADOW_TILE, meadowShift: posmod(d, MEADOW_TILE) / MEADOW_TILE, slabTile: SLAB_TILE, slabShift: posmod(d, SLAB_TILE) / SLAB_TILE,
      plankAcross: PLANK_ALONG * 2, plankAlong: PLANK_ALONG, plankShift: posmod(d, PLANK_ALONG) / PLANK_ALONG,
      laneWidth: LANE_WIDTH, lanes: g.baseLanes, wideLanes: BENNY_RUN.wideLanes, halls: ahead(g.zones), edge: ROAD_EDGE,
      holes: ahead(g.holes), bridge: gate ? [gate.z - GATE_BRIDGE - d, gate.z - d] : null, haze, hole: HOLE_RGB, fogFrom: FOG_FROM, fogTo: FOG_TO,
      field: {high: FIELD.high, out: RUN_SIDES.grass.out, tile: FIELD.tile, shift: posmod(d, FIELD.tile) / FIELD.tile, wave: (clock() / 1000 * 1.6) % (Math.PI * 20)},
      blades: {rows: BLADES.rows, gap: BLADES.gap, high: BLADES.high, length: BLADES.length, shift: posmod(d, BLADES.length) / BLADES.length}};
  }
  function ground(c: CanvasRenderingContext2D, g: BennyRun, colours: typeof SETTING_COLOURS[RunSetting], gpu = false): void {
    const horizon = project(0, FAR, 0).y, edge = lanes / 2 * LANE_WIDTH;
    // The next setting, from its start onwards: drawn beyond a line across the whole ground.
    const border = g.upcoming ? Math.max(NEAR, Math.min(FAR, g.upcoming.z - g.distance)) : FAR, next = g.upcoming ? SETTING_COLOURS[g.upcoming.setting] : colours;
    // Painted (concept C): the isle's track over a sea of clouds; the textures stand in for the flat colours once loaded.
    const painted = decorReady();
    if (painted) {
      if (!gpu) paintedFloor(c, g);
    } else {
      c.fillStyle = colours.side; c.fillRect(0, horizon, width, height - horizon);
      if (border < FAR) { const b = project(0, border, 0).y; c.fillStyle = next.side; c.fillRect(0, horizon, width, Math.max(0, b - horizon)); }
      scenery(c, g);
      strip(c, g, NEAR, border, colours.ground);
      if (border < FAR) strip(c, g, border, FAR, next.ground);
    }
    // Lane stripes that scroll with the distance, so the speed reads.
    // (All the stripes of one colour in one shape: one order to fill them, not one each.)
    const stripes = new Map<string, {x: number; y: number}[][]>();
    for (let k = 0; k < 40; k++) {
      const z0 = NEAR + k * 4 - (g.distance % 4), z1 = z0 + 2;
      if (z0 > FAR) break;
      // The stripes of the lanes there (none where the road is opening or closing).
      const n0 = lanesDrawn(g, z0), n1 = lanesDrawn(g, z1); if (n0 !== n1 || n0 % 1) continue;
      const fill = painted ? PAINTED_LOOK.lane : z0 < border ? colours.lane : next.lane, list = stripes.get(fill) ?? [];
      for (let i = 1; i < n0; i++) { const x = (i - n0 / 2) * LANE_WIDTH; list.push([project(x - .06, z0, 0), project(x + .06, z0, 0), project(x + .06, z1, 0), project(x - .06, z1, 0)]); }
      stripes.set(fill, list);
    }
    for (const [fill, list] of stripes) {
      c.beginPath(); for (const q of list) { c.moveTo(q[0].x, q[0].y); for (let i = 1; i < 4; i++) c.lineTo(q[i].x, q[i].y); c.closePath(); }
      c.fillStyle = fill; c.fill();
    }
    // The meadow's decor on the ground (30 Nov. 2026): the rope bridges, falling behind Benny, then the fords' water, banks and stones.
    // (Before the gaps and the cracked slabs: those are drawn over the bridge's deck.)
    if (g.bridges.length) ropeBridges(c, g);
    if (g.fords.length) fordsDrawn(c, g);
    // Gaps in the road: a chasm (lava on the bridge), with a bright lip on its near and far edges.
    for (const h of g.holes) {
      const from = Math.max(NEAR, h.from - g.distance), to = Math.min(FAR, h.to - g.distance); if (to <= from) continue;
      const look = SETTING_COLOURS[settingAt(g, h.from)];
      // Painted: the clouds far below, the next isle's cliff facing Benny, and a shadow under the lip she would fall from.
      if (painted) {
        const wide = (z: number) => halfAt(g, z) + VERGE;
        const opening = () => { c.beginPath(); const a = project(-wide(from), from, 0), b = project(wide(from), from, 0), e = project(wide(to), to, 0), f = project(-wide(to), to, 0); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(e.x, e.y); c.lineTo(f.x, f.y); c.closePath(); };
        // (On a rope bridge, nothing but the dark of the ravine under the missing planks: no cliff of earth and grass.)
        if (!onRopeBridge(g, h.from)) cliffFace(c, to, -wide(to), wide(to), opening);
        // Read as a gap, not a step (a fall ends the run): the far cliff in shadow, at least a few pixels of it however far, a bright
        // lip on both edges.
        { const n = project(0, from, 0), f = project(0, to, 0), a = project(-wide(to), to, 0), b = project(wide(to), to, 0), deep = Math.max(GAP_MIN_PX, n.y - f.y);
          c.save(); c.fillStyle = GAP_SHADE; c.fillRect(Math.min(a.x, b.x), f.y, Math.abs(b.x - a.x), deep); c.restore();
          c.strokeStyle = PAINTED_LOOK.lip; c.lineWidth = Math.max(2, f.s * .12); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
        if (from > NEAR) { strip(c, g, from - .35, from, 'rgba(60,36,20,.45)'); const a = project(-wide(from), from, 0), b = project(wide(from), from, 0); c.strokeStyle = PAINTED_LOOK.lip; c.lineWidth = Math.max(3, a.s * .18); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
        continue;
      }
      strip(c, g, from, to, look.hole);
      if (settingAt(g, h.from) === 'pont') for (let k = 0; k < 3; k++) { const z = from + ((g.at / 400 + k / 3) % 1) * (to - from), a = project(-edge * .6, z, 0), b = project(edge * .6, z, 0); c.strokeStyle = 'rgba(255,230,140,.5)'; c.lineWidth = Math.max(1, a.s * .08); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
      for (const z of [from, to]) if (z > NEAR && z < FAR) strip(c, g, z - .25, z + .25, look.holeEdge);
    }
    // Cracked slabs in a lane (thin dark cracks), then the pit once they gave way (with a lip like a gap's).
    for (const p of g.pits) {
      const from = Math.max(NEAR, p.from - g.distance), to = Math.min(FAR, p.to - g.distance); if (to <= from) continue;
      const n = lanesAt(g, p.from), x = (p.lane - (n - 1) / 2) * LANE_WIDTH, x0 = x - LANE_WIDTH * .48, x1 = x + LANE_WIDTH * .48, look = SETTING_COLOURS[settingAt(g, p.from)];
      if (p.open && painted) {
        // Painted: the clouds through the open lane, the cliff at its far end, the grass lip at its near end.
        const opening = [project(x0, from, 0), project(x1, from, 0), project(x1, to, 0), project(x0, to, 0)];
        quad(c, opening, HOLE_DARK);
        if (!onRopeBridge(g, p.from)) cliffFace(c, to, x0, x1, () => { c.beginPath(); c.moveTo(opening[0].x, opening[0].y); for (const q of opening.slice(1)) c.lineTo(q.x, q.y); c.closePath(); });
        // Like a gap across the road: a shaded band however far, a bright lip at both ends.
        { const f0 = project(x0, to, 0), f1 = project(x1, to, 0), deep = Math.max(GAP_MIN_PX, opening[0].y - f0.y);
          c.fillStyle = GAP_SHADE; c.fillRect(Math.min(f0.x, f1.x), f0.y, Math.abs(f1.x - f0.x), deep);
          c.strokeStyle = PAINTED_LOOK.lip; c.lineWidth = Math.max(2, f0.s * .12); c.beginPath(); c.moveTo(f0.x, f0.y); c.lineTo(f1.x, f1.y); c.stroke(); }
        if (from > NEAR) { const a = project(x0, from, 0), b = project(x1, from, 0); c.strokeStyle = PAINTED_LOOK.lip; c.lineWidth = Math.max(3, a.s * .18); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
      } else if (p.open) { quad(c, [project(x0, from, 0), project(x1, from, 0), project(x1, to, 0), project(x0, to, 0)], look.hole);
        for (const z of [from, to]) if (z > NEAR) quad(c, [project(x0, z - .2, 0), project(x1, z - .2, 0), project(x1, z + .2, 0), project(x0, z + .2, 0)], look.holeEdge); }
      else {
        quad(c, [project(x0, from, 0), project(x1, from, 0), project(x1, to, 0), project(x0, to, 0)], 'rgba(40,24,12,.25)');
        c.strokeStyle = 'rgba(30,18,10,.8)'; const a = project(x, from, 0); c.lineWidth = Math.max(1, a.s * .06); c.beginPath();
        for (let k = 0; k < 4; k++) { const z0 = from + (to - from) * k / 4, z1 = from + (to - from) * (k + 1) / 4, p0 = project(x + (k % 2 ? .5 : -.5), z0, 0), p1 = project(x + (k % 2 ? -.4 : .4), z1, 0); if (!k) c.moveTo(p0.x, p0.y); c.lineTo(p1.x, p1.y); }
        c.stroke();
      }
    }
    // The walls, in their segments: runnable ones are lit and striped, the others dark (painted: earth and grass, or stone).
    if (painted) { paintedWalls(c, g); return; }
    for (const w of g.walls) for (const [lo, hi] of [[NEAR, border], [border, FAR]] as const) {
      if (w.void) continue; // The void beside the road: nothing to see but the dark.
      const from = Math.max(lo, w.from - g.distance), to = Math.min(hi, w.to - g.distance); if (to <= from) continue;
      const dir = w.side === 'left' ? -1 : 1, zs = cuts(g, from, to);
      // A wall Benny can run on is earth with grass (it reads as ground); the others are grey stone.
      c.fillStyle = w.runnable ? '#7d9b4c' : '#6e7480'; c.beginPath();
      zs.forEach((z, i) => { const p = project(dir * wallXAt(g, z), z, 0); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); });
      for (const z of [...zs].reverse()) { const p = project(dir * wallXAt(g, z), z, WALL_HEIGHT); c.lineTo(p.x, p.y); }
      c.closePath(); c.fill();
      if (w.runnable) for (let z = Math.ceil(from / 6) * 6; z < to; z += 6) {
        const x = dir * wallXAt(g, z), a = project(x, z, .3), b = project(x, z, WALL_HEIGHT - .3);
        c.strokeStyle = 'rgba(90,60,30,.45)'; c.lineWidth = Math.max(1, a.s * .05); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
      }
    }
  }
  // ——— The meadow's decor on the ground (owner's picks of 30 Nov. 2026: ford A, bridge A; the rules: bennyRun.ts, 16f1a50) ———
  /** The rectangle (atlas pixels) of a fitted frame's drawing in its square (centred, on its bottom: see fitted), at the size `like`
   *  gives (a sheet of one square gives its first drawing's), `wider` times as wide (kept inside its square). */
  function drawingRect(name: MeadowSheet, frame: string, like = frame, wider = 1): [number, number, number, number] | null {
    const frames = RUN_ART[name].frames as Record<string, number[]>, at = frames[frame], fit = frames[like], size = RUN_ART[name].size;
    if (!at || !fit) return null;
    const w = Math.min(size, fit[2] * size * wider), h = fit[3] * size;
    return [at[0] + (size - w) / 2, at[1] + size * .98 - h, w, h];
  }
  /** A band of the ground across the road and `out` m past its edges on both sides, `a` to `b` m ahead: its outline as the path. */
  function groundBand(c: CanvasRenderingContext2D, g: BennyRun, a: number, b: number, out: number): void {
    const horizon = height * HORIZON, eye = cameraHeight() + camUp, ha = halfAt(g, a) + out, hb = halfAt(g, b) + out, ya = horizon + eye * scaleAt(a), yb = horizon + eye * scaleAt(b);
    c.beginPath(); c.moveTo(screenX(-ha, a), ya); c.lineTo(screenX(ha, a), ya); c.lineTo(screenX(hb, b), yb); c.lineTo(screenX(-hb, b), yb); c.closePath();
  }
  /** The ford's painted water as patterns (near and far copies, per drawing context), like the meadow's. */
  const waterFill = {k: null as CanvasRenderingContext2D | null, from: null as CanvasImageSource | null, near: null as CanvasPattern | null, far: null as CanvasPattern | null};
  function waterPattern(c: CanvasRenderingContext2D, far: boolean): CanvasPattern | null {
    const t = decor['decor-eau'], src = t.near;
    if (!src || !t.far || !meadowMatrix) return null;
    if (waterFill.k !== c || waterFill.from !== src) { waterFill.k = c; waterFill.from = src; waterFill.near = c.createPattern(src, 'repeat'); waterFill.far = c.createPattern(t.far, 'repeat'); }
    return far ? waterFill.far : waterFill.near;
  }
  /** The water of a ford runs across the road and its verges, up to the tall grass (which stands over it). */
  const FORD_OUT = RUN_SIDES.grass.out + ROAD_EDGE;
  /**
   * The fords (owner's pick of 30 Nov. 2026, ford A: a turquoise stream, round flat stones): the painted water across the road, in
   * perspective slice by slice and flowing sideways, its two painted banks laid on the ground where it starts and ends, and the flat
   * stones of the lanes that have them, one under each coin (none over the stretch of water to jump). Far to near; nothing created.
   */
  function fordsDrawn(c: CanvasRenderingContext2D, g: BennyRun): void {
    const d = g.distance, flow = posmod(clock() / 1000 * WATER_FLOW, WATER_TILE);
    for (const f of g.fords) {
      const from = Math.max(NEAR, f.from - d), to = Math.min(FAR, f.to - d); if (to <= from) continue;
      for (let z1 = to; z1 > from;) {
        const z0 = Math.max(from, z1 - (z1 < 25 ? 1 : 3)), mid = (z0 + z1) / 2, s = scaleAt(mid), far = z1 > 30;
        groundBand(c, g, z0, z1, FORD_OUT);
        const pattern = waterPattern(c, far);
        if (!pattern || !meadowMatrix) { c.fillStyle = '#56bfd9'; c.fill(); }
        else {
          const side = far ? FAR_SIDE : NEAR_SIDE, top = project(0, z1, 0).y, deep = project(0, z0, 0).y - top, along = (z1 - z0) / WATER_TILE * side;
          meadowMatrix.a = s * WATER_TILE / side; meadowMatrix.b = 0; meadowMatrix.c = 0; meadowMatrix.d = deep / Math.max(.5, along);
          meadowMatrix.e = width / 2 + (bendAt(mid) - camX + flow) * s; meadowMatrix.f = top - posmod(-(d + z1), WATER_TILE) / WATER_TILE * side * meadowMatrix.d;
          pattern.setTransform(meadowMatrix); c.fillStyle = pattern; c.fill();
        }
        const haze = hazeAt(mid); if (haze > .02) { c.fillStyle = `rgba(${FOG},${haze.toFixed(3)})`; c.fill(); }
        z1 = z0;
      }
      bank(c, g, 'gue-berge-loin', f.to - d - BANK_DEEP * .5, f.to - d + BANK_DEEP * .5);
      // The flat stones, far to near, one picture of three drawn from the place (the same every frame).
      if (art.gue.ready) {
        const n = lanesAt(g, f.from), count = Math.floor((f.to - f.from - .8) / 1.6);
        for (let k = count; k >= 0; k--) {
          const at = f.from + .8 + k * 1.6, ahead = at - d; if (ahead > FAR || ahead < NEAR + .6 || (f.jump && at > f.jump.from - .4 && at < f.jump.to + .4)) continue;
          c.globalAlpha = 1 - hazeAt(ahead);
          for (const lane of f.stones) fitted(c, 'gue', `stone-${1 + Math.floor(hash01(Math.round(at * 10) * 7 + lane) * 3)}`, screenX((lane - (n - 1) / 2) * LANE_WIDTH, ahead), project(0, ahead - .55, 0).y, LANE_WIDTH * .95 * scaleAt(ahead));
        }
        c.globalAlpha = 1;
      }
      bank(c, g, 'gue-berge-pres', f.from - d - BANK_DEEP * .5, f.from - d + BANK_DEEP * .5);
    }
  }
  /** One of the ford's painted banks laid on the ground from `a` to `b` m ahead, across the water's width, repeating from left to right. */
  function bank(c: CanvasRenderingContext2D, g: BennyRun, name: 'gue-berge-pres' | 'gue-berge-loin', a: number, b: number): void {
    const image = decor[name].image; if (!image || !image.complete || !image.naturalWidth || b <= NEAR || a >= FAR) return;
    // (A bank cut by the camera keeps its far part: only the share of the picture between a and b, from its top.)
    const cut = Math.max(NEAR, a), share = (b - cut) / (b - a); b = Math.min(FAR, b); a = cut;
    const mid = (a + b) / 2, s = scaleAt(mid), tile = BANK_DEEP * image.naturalWidth / image.naturalHeight, half = halfAt(g, mid) + FORD_OUT;
    const top = project(0, b, 0).y, bottom = project(0, a, 0).y; if (bottom - top < .5) return;
    c.save(); groundBand(c, g, a, b, FORD_OUT); c.clip();
    c.globalAlpha = 1 - hazeAt(mid);
    for (let x = Math.floor(-half / tile) * tile; x < half; x += tile) c.drawImage(image, 0, 0, image.naturalWidth, image.naturalHeight * share, screenX(x, mid), top, tile * s + 1, bottom - top);
    c.restore();
  }
  /**
   * The rope bridges over a ravine (owner's pick of 30 Nov. 2026, bridge A): the painted deck laid along the road, slice by slice (its
   * picture repeating every DECK_M m), over the dark of the ravine; a gap or a cracked plank of the rules is drawn over it. Behind
   * Benny it gives way: each length of deck, once DECK_BEHIND m behind her, breaks up in its three pictures and falls into the dark.
   * Posts at its ends and every other length on both sides. Drawn only once its painting has loaded.
   */
  /** Whether a rope bridge is drawn at `z` (m along the run): its gaps open on the dark of the ravine. */
  function onRopeBridge(g: BennyRun, z: number): boolean { return !!art.pont.ready && g.bridges.some(b => z >= b.from && z < b.to); }
  function ropeBridges(c: CanvasRenderingContext2D, g: BennyRun): void {
    const image = art.pont.image, deck = drawingRect('pont', 'deck'); if (!art.pont.ready || !image || !deck) return;
    const d = g.distance, back = d - DECK_BEHIND, out = ROAD_EDGE + .15;
    for (const br of g.bridges) {
      const from = Math.max(NEAR, br.from - d), to = Math.min(FAR, br.to - d); if (to <= from) continue;
      // Under the deck and where it is gone, the dark of the ravine.
      strip(c, g, from, to, HOLE_DARK, 0, -1 - out / halfAt(g, from), 1 + out / halfAt(g, from));
      const tileOf = (z: number) => Math.floor((z - br.from) / DECK_M + 1e-9), ends = (k: number) => Math.min(br.to, br.from + (k + 1) * DECK_M);
      // The deck still standing: from the first length whose far end is not yet DECK_BEHIND m behind her, slice by slice, far to near.
      const first = back < br.from ? 0 : tileOf(back) + (ends(tileOf(back)) > back ? 0 : 1), alive = Math.max(from, br.from + first * DECK_M - d);
      for (let z1 = to; z1 > alive + 1e-3;) {
        const k = tileOf(d + z1 - 1e-6), start = br.from + k * DECK_M - d, z0 = Math.max(alive, start, z1 - (z1 < 25 ? 1 : 3)), mid = (z0 + z1) / 2;
        if (!g.holes.some(h => h.from < d + z1 && h.to > d + z0)) {
          const v0 = (z0 - start) / DECK_M, v1 = (z1 - start) / DECK_M, top = project(0, z1, 0).y, bottom = project(0, z0, 0).y, half = halfAt(g, mid) + out;
          if (bottom - top > .3) {
            const x = screenX(-half, mid), w = half * 2 * scaleAt(mid);
            c.drawImage(image, deck[0], deck[1] + deck[3] * (1 - v1) + .5, deck[2], Math.max(.5, deck[3] * (v1 - v0) - 1), x, top, w, bottom - top + .7);
            const haze = hazeAt(mid); if (haze > .02) { c.fillStyle = `rgba(${FOG},${haze.toFixed(3)})`; c.fillRect(x, top, w, bottom - top + .7); }
          }
        }
        z1 = Math.min(z0, z1 - 1e-3);
      }
      // The lengths giving way behind her: each one's three pictures over DECK_FALL_MS, dropping and fading into the ravine.
      const fallen = DECK_FALL_MS / 1000 * Math.max(1, g.speed);
      for (let k = Math.max(0, tileOf(back - fallen)); k < first; k++) {
        const end = ends(k), t = (back - end) / Math.max(1, g.speed) * 1000 / DECK_FALL_MS; if (t >= 1 || t < 0) continue;
        const start = br.from + k * DECK_M, a = Math.max(NEAR, start - d), b = end - d; if (b <= a) continue;
        const frame = t < .25 ? 'fall-1' : t < .55 ? 'fall-2' : 'fall-3', rect = drawingRect('pont', frame, 'deck', 1.12); if (!rect) continue;
        const drop = 4.9 * Math.max(0, t * DECK_FALL_MS / 1000 - .06) ** 2, mid = (a + b) / 2, half = (halfAt(g, mid) + out) * 1.12, share = (b - a) / (end - start);
        const top = project(0, b, -drop).y, bottom = project(0, a, -drop).y; if (bottom - top < .3) continue;
        c.globalAlpha = Math.max(0, Math.min(1, (1 - t) / .4));
        c.drawImage(image, rect[0], rect[1], rect[2], rect[3] * share, screenX(-half, mid), top, half * 2 * scaleAt(mid), bottom - top);
        c.globalAlpha = 1;
      }
      // The posts, far to near: at both ends and every other length, on both sides, while the deck there stands.
      const post = (RUN_ART.pont.frames as Record<string, number[]>).post, size = RUN_ART.pont.size;
      for (let k = Math.ceil((br.to - br.from) / DECK_M); k >= 0; k--) {
        const pz = Math.min(br.to, br.from + k * DECK_M), ahead = pz - d;
        if ((k % 2 && pz < br.to) || pz < back || ahead < NEAR + 1 || ahead > FAR) continue;
        const s = scaleAt(ahead), side = .55 * s / (post[2] * POST_SHARE), y = project(0, ahead, 0).y;
        c.globalAlpha = 1 - hazeAt(ahead);
        for (const dir of [-1, 1]) c.drawImage(image, post[0], post[1], size, size, screenX(dir * (halfAt(g, ahead) + out + .1), ahead) - side / 2, y - side * .98, side, side);
        c.globalAlpha = 1;
      }
    }
  }
  /** A hay bale rolling down towards Benny (owner, 30 Nov. 2026: « Il faut bien les animer »): its four pictures turning with the metres
   *  it rolls, a little bounce on each turn, a puff of dust and straws thrown up behind it; standing still before it starts to roll. */
  function hayBale(c: CanvasRenderingContext2D, e: RunEntity, x: number, y: number, w: number, h: number, at: number): boolean {
    w *= BALE_GROW; h *= BALE_GROW; // (Bigger than a ball, 2 Dec. 2026.)
    const rolling = !!e.rolling, hop = rolling ? Math.abs(Math.sin(e.z * Math.PI / BALE_HOP_M)) * h * .12 : 0;
    if (!art.foin.ready) { c.fillStyle = '#e8b93c'; c.beginPath(); c.ellipse(x, y - h / 2 - hop, w / 2, h / 2, 0, 0, Math.PI * 2); c.fill(); return true; }
    // The dust behind it (two puffs going back up the road and fading, drawn before it: it rolls out of them).
    if (rolling) for (let k = 0; k < 2; k++) {
      const p = (at / 380 + k * .5 + e.id * .37) % 1, a0 = c.globalAlpha; c.globalAlpha = a0 * (1 - p) * .85;
      fitted(c, 'foin', 'dust', x + (k ? 1 : -1) * w * (.15 + p * .3), y - h * (.05 + p * .5), w * (.7 + p * .8)); c.globalAlpha = a0;
    }
    c.save(); c.translate(x, y - hop); if (rolling) c.rotate(Math.sin(e.z * 1.3) * .05);
    // (Squashed a little where it touches down.)
    if (rolling && hop < h * .03) c.scale(1.04, .96);
    fitted(c, 'foin', `roll-${cycleFrame(-e.z, BALE_TURN_M)}`, 0, 0, w * 1.08); c.restore(); return true;
  }
  /** The splashes of the fords: a big one where Benny fell in (its four pictures), a little one under her paws as she lands on a stone. */
  let splashes: {lane: number; z: number; at: number; big: boolean}[] = [], splashed = -1;
  function splashesDrawn(c: CanvasRenderingContext2D, g: BennyRun, now: number, big: boolean): void {
    if (!splashes.length || !art.gue.ready) return;
    if (splashes.some(sp => now - sp.at > 600)) splashes = splashes.filter(sp => now - sp.at <= 600);
    for (const sp of splashes) {
      if (sp.big !== big) continue;
      const k = (now - sp.at) / (big ? 440 : 320); if (k < 0 || k >= 1) continue;
      const n = lanesAt(g, sp.z), p = project((sp.lane - (n - 1) / 2) * LANE_WIDTH, Math.max(.3, sp.z - g.distance), 0), a0 = c.globalAlpha;
      if (big) { c.globalAlpha = a0 * Math.min(1, (1 - k) * 3); fitted(c, 'gue', `splash-${Math.min(4, 1 + Math.floor(k * 4))}`, p.x, p.y + p.s * .2, p.s * 2.8); }
      else { c.globalAlpha = a0 * (1 - k); fitted(c, 'gue', 'splash-4', p.x, p.y + p.s * .2, p.s * (1.3 + k * .7)); }
      c.globalAlpha = a0;
    }
  }
  /** The raised platforms: stone sides, a lighter top with a path, the ramp up to it (shapes until the painted settings). */
  /** The stairs: a raised stretch of road along one lane, its top drawn step by step up and back down (shapes, like the platforms). */
  /** One painted face of a step or a platform: the quad `points` filled with its flat colour, then with a part of a texture (`sx`, `sy`,
   *  `sw`, `sh` as shares of the tile) stretched over it, clipped to it; a little of the far haze. (B, 16 Nov.: stairs and
   *  platforms in planks and stone like the decor, no more flat colours.) */
  function paintedQuad(c: CanvasRenderingContext2D, points: {x: number; y: number}[], fill: string, name: DecorName, ahead: number, sx: number, sy: number, sw: number, sh: number, shade = 0): void {
    quad(c, points, fill);
    const t = decor[name], far = ahead > 30, el = far ? t.far : t.near, side = far ? FAR_SIDE : NEAR_SIDE; if (!el || !decorReady()) return;
    const xs = points.map(p => p.x), ys = points.map(p => p.y), left = Math.min(...xs), top = Math.min(...ys), w = Math.max(...xs) - left, h = Math.max(...ys) - top;
    if (w < .5 || h < .5) return;
    c.save(); c.beginPath(); c.moveTo(points[0].x, points[0].y); for (const p of points.slice(1)) c.lineTo(p.x, p.y); c.closePath(); c.clip();
    c.drawImage(el, posmod(sx, 1) * side, posmod(sy, 1) * side, Math.max(.5, Math.min(side * 4, sw * side)), Math.max(.5, Math.min(side, sh * side)), left - .5, top - .5, w + 1, h + 1);
    if (shade > 0) { c.fillStyle = `rgba(60,30,20,${shade})`; c.fillRect(left - 1, top - 1, w + 2, h + 2); }
    const haze = hazeAt(ahead); if (haze > .02) { c.fillStyle = `rgba(${FOG},${haze.toFixed(3)})`; c.fillRect(left - 1, top - 1, w + 2, h + 2); }
    c.restore();
  }
  /** The stone of a platform's or a step's sides in each world. */
  const STEP_SIDE = {grotte: 'decor-corps-creme', pont: 'decor-lave-pierre', montagne: 'decor-neige-pierre'} as const satisfies Record<RunSetting, DecorName>;
  /** How many metres one plank texture and one stone texture cover on a step or a platform. */
  const DECK_TILE = PLANK_ALONG, STEP_TILE = 2.4;
  /** The top of the wall in the middle of a wide hall, in each world: the walls' rough stone, warm and unlike the road's slabs. */
  const MID_TOP = {grotte: 'decor-corps-ocre', pont: 'decor-lave-corps-roche', montagne: 'decor-neige-corps-roche'} as const satisfies Record<RunSetting, DecorName>;
  /** The cuts of the stairs being drawn and each piece's height (reused every frame: nothing allocated). */
  const stairZs: number[] = [], stairHs: number[] = [];
  /** Cuts the stairs `l` on the screen (`from` to `to` m ahead) into flat treads fixed on the road: their distances in `stairZs`, each
   *  piece's height in `stairHs` (see stairCuts). Returns how many pieces. */
  function stairPieces(g: BennyRun, l: {lane: number; from: number; to: number; top: number}, from: number, to: number): number {
    stairCuts(l, g.distance, from, to, stairZs); stairHs.length = 0;
    for (let i = 0; i + 1 < stairZs.length; i++) stairHs.push(ledgeHeight(g, l.lane, g.distance + (stairZs[i] + stairZs[i + 1]) / 2));
    return stairHs.length;
  }
  /** The shadow a raised stretch casts on the road beside it, `x` m across to `x + dx`, from `from` to `to` m ahead: along the road's
   *  bend like the stretch itself, cut where it is (one straight quad cut across the bend: it slid over the road and under Benny's
   *  platform as she ran on it). Creates nothing. */
  function sideShadow(c: CanvasRenderingContext2D, x: number, dx: number, from: number, to: number, fill: string): void {
    const horizon = height * HORIZON, eye = cameraHeight() + camUp;
    c.beginPath(); c.moveTo(screenX(x, from), horizon + eye * scaleAt(from));
    for (let z = from; ; z = Math.min(to, z + (z < 25 ? 2 : 6))) { c.lineTo(screenX(x, z), horizon + eye * scaleAt(z)); if (z >= to) break; }
    for (let z = to; ; z = Math.max(from, z - (z < 25 ? 2 : 6))) { c.lineTo(screenX(x + dx, z), horizon + eye * scaleAt(z)); if (z <= from) break; }
    c.closePath(); c.fillStyle = fill; c.fill();
  }
  /** A dark edge along a raised stretch: a band 9 cm wide at `x` m across, `up` m high, through the distances `zs` (nothing created). */
  function deckEdge(c: CanvasRenderingContext2D, x: number, up: number, zs: readonly number[], fill: string): void {
    const horizon = height * HORIZON, eye = cameraHeight() + camUp, half = .045;
    c.beginPath();
    for (let i = 0; i < zs.length; i++) { const z = zs[i], y = horizon + (eye - up) * scaleAt(z); if (i) c.lineTo(screenX(x - half, z), y); else c.moveTo(screenX(x - half, z), y); }
    for (let i = zs.length - 1; i >= 0; i--) { const z = zs[i]; c.lineTo(screenX(x + half, z), horizon + (eye - up) * scaleAt(z)); }
    c.closePath(); c.fillStyle = fill; c.fill();
  }
  function ledges(c: CanvasRenderingContext2D, g: BennyRun): void {
    for (const l of [...g.ledges].sort((a, b) => b.from - a.from)) {
      const from = Math.max(NEAR, l.from - g.distance), to = Math.min(FAR, l.to - g.distance); if (to <= from) continue;
      const n = lanesAt(g, l.from), x = (l.lane - (n - 1) / 2) * LANE_WIDTH, x0 = x - LANE_WIDTH * .47, x1 = x + LANE_WIDTH * .47;
      if (l.wall) { midWall(c, g, l, from, to, x0, x1); continue; }
      const look = paintedLook(settingAt(g, l.from)), stone = STEP_SIDE[settingAt(g, l.from)], across = (x1 - x0) / DECK_TILE;
      // Far to near: each tread's planks on top at its own height, its riser of stone facing Benny, its stone sides. (Cut at every
      // step's edge, fixed on the road, since 30 Nov.: flat treads that stay put under her, see stairCuts.)
      const pieces = stairPieces(g, l, from, to);
      for (let i = pieces - 1; i >= 0; i--) {
        const z = stairZs[i], z1 = stairZs[i + 1], h = stairHs[i], world = g.distance + z;
        for (const [sx, dx] of [[x0, -1], [x1, 1]] as const) if (dx * (sx + bendAt(z) - camX) < 0)
          paintedQuad(c, [project(sx, z, 0), project(sx, z1, 0), project(sx, z1, h), project(sx, z, h)], look.wallOff, stone, z, world / STEP_TILE, 0, (z1 - z) / STEP_TILE, h / STEP_TILE, .12);
        paintedQuad(c, [project(x0, z, h), project(x1, z, h), project(x1, z1, h), project(x0, z1, h)], look.wall, 'decor-planches', z, 0, world / DECK_TILE, across, (z1 - z) / DECK_TILE);
        // The riser where a step goes up (seen from in front): stone; a dark edge where a tread ends, up or down.
        const below = i > 0 ? stairHs[i - 1] : from > NEAR ? 0 : h;
        if (h > below + .05) paintedQuad(c, [project(x0, z, below), project(x1, z, below), project(x1, z, h), project(x0, z, h)], look.wallOff, stone, z, 0, 0, (x1 - x0) / STEP_TILE, (h - below) / STEP_TILE);
        if (decorReady() && Math.abs(h - below) > .05) { const edge = Math.max(h, below), a = project(x0, z, edge), b = project(x1, z, edge); c.strokeStyle = 'rgba(40,24,12,.7)'; c.lineWidth = Math.max(1, a.s * .05); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
      }
    }
  }
  /** The long wall in the middle of a wide hall (17 Nov.): built like the walls of its world, seen from behind and from the side — its
   *  shadow on the road, the body's stones, the coloured band with its arches at the foot, a paved top with a pale lip, the body again
   *  on the end that faces Benny. Wooden stairs read as a footbridge, not as a wall. */
  function midWall(c: CanvasRenderingContext2D, g: BennyRun, l: {lane: number; from: number; to: number; top: number}, from: number, to: number, x0: number, x1: number): void {
    const setting = settingAt(g, l.from), look = MID_LOOK[setting], across = (x1 - x0) / STEP_TILE, band = .9;
    for (const [sx, dx] of [[x0, -.45], [x1, .45]] as const) sideShadow(c, sx, dx, from, to, 'rgba(0,0,0,.24)');
    const pieces = stairPieces(g, l, from, to);
    for (let i = pieces - 1; i >= 0; i--) {
      const z = stairZs[i], z1 = stairZs[i + 1], h = stairHs[i], world = g.distance + z;
      for (const [sx, dx] of [[x0, -1], [x1, 1]] as const) if (dx * (sx + bendAt(z) - camX) < 0) {
        paintedQuad(c, [project(sx, z, 0), project(sx, z1, 0), project(sx, z1, h), project(sx, z, h)], look.flat.blocks, look.blocks, z, world / STEP_TILE, 0, (z1 - z) / STEP_TILE, h / STEP_TILE, .1);
        const b = Math.min(band, h);
        if (b > .05) paintedQuad(c, [project(sx, z, 0), project(sx, z1, 0), project(sx, z1, b), project(sx, z, b)], look.flat.base, look.base, z, world / (BASE_TILE * 1.2), 0, (z1 - z) / (BASE_TILE * 1.2), 1);
      }
      paintedQuad(c, [project(x0, z, h), project(x1, z, h), project(x1, z1, h), project(x0, z1, h)], look.flat.rock, MID_TOP[setting], z, 0, world / STEP_TILE, across, (z1 - z) / STEP_TILE);
      if (decorReady()) for (const sx of [x0, x1]) { const a = project(sx, z, h), b = project(sx, z1, h); c.strokeStyle = 'rgba(255,240,205,.95)'; c.lineWidth = Math.max(1.5, a.s * .12); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
      const below = i > 0 ? stairHs[i - 1] : from > NEAR ? 0 : h;
      if (h > below + .05) paintedQuad(c, [project(x0, z, below), project(x1, z, below), project(x1, z, h), project(x0, z, h)], look.flat.blocks, look.blocks, z, 0, 0, across, (h - below) / STEP_TILE);
      if (decorReady() && Math.abs(h - below) > .05) { const edge = Math.max(h, below), a = project(x0, z, edge), b = project(x1, z, edge); c.strokeStyle = 'rgba(255,240,205,.95)'; c.lineWidth = Math.max(1.5, a.s * .12); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
    }
  }
  function platforms(c: CanvasRenderingContext2D, g: BennyRun): void {
    const top = BENNY_RUN.platformHeight;
    for (const p of [...g.platforms].sort((a, b) => b.from - a.from)) {
      const from = Math.max(NEAR, p.from - g.distance), to = Math.min(FAR, p.to - g.distance); if (to <= from) continue;
      const n = lanesAt(g, p.from), x = (p.lane - (n - 1) / 2) * LANE_WIDTH, x0 = x - LANE_WIDTH * .47, x1 = x + LANE_WIDTH * .47;
      const look = paintedLook(settingAt(g, p.from)), stone = STEP_SIDE[settingAt(g, p.from)], across = (x1 - x0) / DECK_TILE;
      // Its shadow on the road beside it, then far to near: its stone sides (the one facing the middle shows) and its deck of planks.
      // (Along the road's bend since 30 Nov., like the platform: one straight quad slid over the road beside it as Benny ran on it.)
      for (const [sx, dx] of [[x0, -.5], [x1, .5]] as const) sideShadow(c, sx, dx, from, to, 'rgba(0,0,0,.22)');
      // (Its pieces cut at fixed places on the road, like the stairs: they no longer slide along under Benny.)
      const zs = stairZs; zs.length = 0; zs.push(from);
      for (let z = from; z < to;) { const every = z < 25 ? 1 : 3; z = Math.min(to, Math.max(z + 1e-3, (Math.floor((g.distance + z) / every + 1e-9) + 1) * every - g.distance)); zs.push(z); }
      for (let i = zs.length - 2; i >= 0; i--) {
        const z = zs[i], z1 = zs[i + 1], world = g.distance + z;
        for (const [sx, dx] of [[x0, -1], [x1, 1]] as const) if (dx * (sx + bendAt(z) - camX) < 0)
          paintedQuad(c, [project(sx, z, 0), project(sx, z1, 0), project(sx, z1, top), project(sx, z, top)], look.wallOff, stone, z, world / STEP_TILE, 0, (z1 - z) / STEP_TILE, top / STEP_TILE, .12);
        paintedQuad(c, [project(x0, z, top), project(x1, z, top), project(x1, z1, top), project(x0, z1, top)], look.wall, 'decor-planches', z, 0, world / DECK_TILE, across, (z1 - z) / DECK_TILE);
      }
      // Its front facing Benny: stone, then dark edges along the top so its height reads from behind.
      if (p.from - g.distance > NEAR) paintedQuad(c, [project(x0, from, 0), project(x1, from, 0), project(x1, from, top), project(x0, from, top)], look.wallOff, stone, from, 0, 0, (x1 - x0) / STEP_TILE, top / STEP_TILE);
      // The dark edges: a band 9 cm wide laid along each side of the deck, thinner with the distance like the deck, along the bend.
      // (Until 30 Nov. a line from end to end, as thick everywhere as at its near end: once the platform's start had passed the
      // camera, Benny on it, that end was at the lens and the line some hundred pixels wide, a dark band over the deck that swung
      // about as she ran — the « shadow » moving over every platform.)
      for (const sx of [x0, x1]) deckEdge(c, sx, top, zs, 'rgba(40,24,12,.75)');
      if (p.from - g.distance > NEAR) { const a = project(x0, from, top), b = project(x1, from, top); c.strokeStyle = 'rgba(40,24,12,.75)'; c.lineWidth = Math.max(1.5, a.s * .09); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
    }
  }
  /** The row of pillars across the whole road ahead (its distance on the road, -1 if none), looked for ten times a second. */
  function rowAcross(g: BennyRun): number {
    if (g.at < rowLookedAt || g.at - rowLookedAt >= 100 || (rowAhead >= 0 && rowAhead < g.distance)) { rowLookedAt = g.at; rowAhead = fullPillarRow(g); }
    return rowAhead;
  }
  /**
   * A row of pillars across the whole road coming (owner, 30 Nov.: « il faut courir sur un mur pour les esquiver. C'est bien mais il
   * faut que le game design le montre »): the wall to run on beside it lights up, a warm glow beating gently over its face on the
   * last 22 m before the row; the coins on it lead the way (no arrows since 2 Dec. 2026). Not once she is on a
   * wall, flying or charging. Creates nothing.
   */
  function wallCue(c: CanvasRenderingContext2D, g: BennyRun, now: number): void {
    if (g.wall || powerActive(g, 'flight') || powerActive(g, 'dash') || g.over) return;
    const row = rowAcross(g), ahead = row - g.distance; if (row < 0 || ahead < 1) return;
    const shown = Math.min(1, (WALL_CUE_FROM - ahead) / 10) * (1 - hazeAt(ahead)); if (shown <= .02) return;
    const beat = .5 + .5 * Math.sin(now / 150), high = RUN_SIDES.wall.high, horizon = height * HORIZON, eye = cameraHeight() + camUp;
    for (const w of g.walls) {
      if (!w.runnable || w.void || w.to <= row - 22 || w.from > row + 1) continue;
      const dir = w.side === 'left' ? -1 : 1, from = Math.max(.5, w.from - g.distance, ahead - 22), to = Math.min(FAR, w.to - g.distance, ahead + 1); if (to <= from) continue;
      // The glow over the wall's face, from its foot to its top (the face stands at the road's edge, `wallXAt` m across).
      // (Stronger on 30 Nov. after the captures: in portrait the wall is a thin strip at the screen's edge.)
      c.globalAlpha = shown * (.38 + .27 * beat); c.fillStyle = '#ffd24a'; c.beginPath();
      for (let z = from; ; z = Math.min(to, z + 2)) { const x = screenX(dir * wallXAt(g, z), z), y = horizon + eye * scaleAt(z); if (z === from) c.moveTo(x, y); else c.lineTo(x, y); if (z >= to) break; }
      for (let z = to; ; z = Math.max(from, z - 2)) { c.lineTo(screenX(dir * wallXAt(g, z), z), horizon + (eye - high) * scaleAt(z)); if (z <= from) break; }
      c.closePath(); c.fill();
      // Its top edge, bright.
      c.globalAlpha = shown * (.65 + .35 * beat); c.strokeStyle = '#fff4c2'; c.lineWidth = 5; c.beginPath();
      for (let z = from; ; z = Math.min(to, z + 2)) { const x = screenX(dir * wallXAt(g, z), z), y = horizon + (eye - high) * scaleAt(z); if (z === from) c.moveTo(x, y); else c.lineTo(x, y); if (z >= to) break; }
      c.stroke();
      // (No arrows any more, owner 2 Dec. 2026: « Plus de flèches dans le jeu ». The glow alone shows the wall.)
    }
    c.globalAlpha = 1;
  }
  /** The wind as a gust comes and blows: white streaks across the path, the way it blows. */
  function wind(c: CanvasRenderingContext2D, g: BennyRun, now: number): void {
    const w = g.gusts.find(o => o.warned) ?? (gustAt !== null && now - gustAt.at < 700 ? {dir: gustAt.dir, z: g.distance} : null); if (!w) return;
    const strength = gustAt && now - gustAt.at < 700 ? 1 - (now - gustAt.at) / 700 : .5 + .5 * Math.max(0, 1 - (w.z - g.distance) / BENNY_RUN.gustWarn);
    c.strokeStyle = `rgba(255,255,255,${.45 * strength})`; c.lineCap = 'round';
    for (let k = 0; k < 9; k++) {
      const p = ((now / 600 + k * .37) % 1), y = height * (.3 + ((k * 53) % 50) / 100), len = width * (.12 + .1 * strength), x = w.dir > 0 ? -len + p * (width + len * 2) : width + len - p * (width + len * 2);
      c.lineWidth = 2 + 2 * strength; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - w.dir * len * .5, y - 6, x - w.dir * len, y); c.stroke();
    }
  }
  /** A banner across the road at the longest run so far: two poles and a ribbon « Ton record · N m ». */
  function recordBanner(c: CanvasRenderingContext2D, g: BennyRun): void {
    const ahead = metresBest - g.distance; if (metresBest <= 0 || ahead < NEAR || ahead > FAR) return;
    const half = wallXAt(g, ahead) - .2, top = 3.4, l = project(-half, ahead, 0), r = project(half, ahead, 0), lt = project(-half, ahead, top), rt = project(half, ahead, top), band = project(0, ahead, top - .7);
    c.fillStyle = '#5c3e24'; for (const [a, b] of [[l, lt], [r, rt]]) c.fillRect(a.x - Math.max(1, a.s * .06), b.y, Math.max(2, a.s * .12), a.y - b.y);
    c.fillStyle = '#d94a3a'; c.fillRect(lt.x, lt.y, rt.x - lt.x, band.y - lt.y);
    c.fillStyle = '#fff'; c.font = `800 ${Math.round(Math.max(8, (band.y - lt.y) * .62))}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(`Ton record · ${metresBest} m`, (lt.x + rt.x) / 2, (lt.y + band.y) / 2); c.textBaseline = 'alphabetic';
  }
  /** Painted things beside the road, far to near: on the verge where the side is open or fenced, against a stone wall; none along a
   *  wall to run on, none over a gap in the road. Each spot's thing, place and size are drawn from its number (the same every frame). */
  function roadside(c: CanvasRenderingContext2D, g: BennyRun, dir: -1 | 1, fromZ: number, toZ: number, open: boolean): void {
    // (With the walls, from the back to the front, since 16 Nov.: a wall nearer than a thing passes in front of it, a fence too.)
    const first = Math.floor(Math.max(fromZ, g.distance + NEAR) / PROP_EVERY), last = Math.floor(Math.min(toZ, g.distance + FAR) / PROP_EVERY);
    for (let k = last; k >= first; k--) {
      const n = k * 2 + (dir > 0 ? 1 : 0), z = k * PROP_EVERY + hash01(n) * (PROP_EVERY - 2), ahead = z - g.distance; if (z < fromZ || z >= toZ || ahead < NEAR + 1 || ahead > FAR || hash01(n + 977) < .25) continue;
      if (g.holes.some(h => z > h.from - 1 && z < h.to + 1)) continue;
      const x = dir * (halfAt(g, ahead) + VERGE + .15 + (open ? 0 : .1)), p = project(x, ahead, 0);
      c.fillStyle = 'rgba(50,28,20,.22)'; c.beginPath(); c.ellipse(p.x, p.y, p.s * 1.1, p.s * .2, 0, 0, Math.PI * 2); c.fill();
      prop(c, n, settingAt(g, z), x, ahead, 0, PROP_GROW);
    }
  }
  /** The last gust that blew (for the streaks to fade). */
  let gustAt: {at: number; dir: -1 | 1} | null = null;
  /** When each geyser burst out (it rises over a moment). */
  const geysersUp = new Map<number, number>();
  /** When each rock hit the road (its fall is drawn over a moment). */
  const rocksDown = new Map<number, number>();
  const SHAPES: Record<string, {colour: string; w: number; h: number; up?: number; round?: boolean; label?: string}> = {
    // (Bigger since 14 Nov., with the close camera: creatures and pots stand up to Benny, as in the lane runners the owner plays.)
    coin: {colour: '#f4c430', w: .6, h: .6, up: .5, round: true}, power: {colour: '#b07bff', w: 1.25, h: 1.25, up: .5, round: true}, wallCoin: {colour: '#f4c430', w: .6, h: .6, up: 1.6, round: true},
    // (16 Nov., obstacles in volume, read from 40 m: as wide as a lane, the barrier and the boulders up to Benny's knees and more, under
    // a jump's top (1.4 m); the beam a thick log whose underside stays where it stops her (1.1 m up); the springboard a board on its
    // spring. Only their drawing: the rules keep their sizes in bennyRun.ts.)
    // (30 Nov., owner: « ça doit être clair » — the fence low and solid down to the road, the log under a tall gable, the pillar much
    // taller: OBSTACLE_HIGH.)
    pot: {colour: '#c96b3a', w: 1.3, h: 1.3, round: true}, barrier: {colour: '#7a5a3a', w: 2.1, h: OBSTACLE_HIGH.barrier, label: 'saute'},
    spring: {colour: '#4fb06a', w: 1.7, h: 1, label: 'tremplin'},
    beam: {colour: '#7a5a3a', w: 2.1, h: OBSTACLE_HIGH.beamLog, up: OBSTACLE_HIGH.beamUnder, label: 'roulade'}, pillar: {colour: '#8a8a8a', w: 1.9, h: OBSTACLE_HIGH.pillar},
    dragonnet: {colour: '#8e3a5a', w: 1.75, h: 1.3, round: true}, chest: {colour: '#6e3b2e', w: 1.8, h: 1.25},
    ember: {colour: '#ff9a2a', w: 1.4, h: 1.4, up: .4, round: true},
    flyer: {colour: '#7b4fc9', w: 1.35, h: 1.2, round: true},
    fireball: {colour: '#ff6a1a', w: 1.3, h: 1.3, up: .1, round: true, label: 'saute'},
    // The traps of the Dragon's friends (1 Dec. 2026): Phoenix's burning feather, a lane's piece of Feu's line of flames, low, to jump.
    feather: {colour: '#ff7a1a', w: FEATHER_WIDE, h: FEATHER_HIGH, label: 'saute'}, flame: {colour: '#ff5a1a', w: FLAME_WIDE, h: .9, label: 'saute'},
  };
  /** Obstacles standing on the road, with a shadow at their foot that sets them down on it (like the pots and the creatures). */
  const SET_DOWN = new Set(['barrier', 'pillar', 'spring', 'fireball']);
  function thing(c: CanvasRenderingContext2D, g: BennyRun, e: RunEntity): void {
    const shape = SHAPES[e.kind], ahead = e.z - g.distance; if (!shape || ahead > FAR || ahead < -3) return;
    // Out of the fog: faint at 90 m, clear by about 60 m (and in from nothing over its first 8 m: nothing pops up).
    const seen = Math.min(1, (FAR - ahead) / 8) * (1 - hazeAt(ahead));
    if (seen < .98) { if (seen < .02) return; c.save(); c.globalAlpha *= seen; try { drawThing(c, g, e, shape, ahead); } finally { c.restore(); } return; }
    drawThing(c, g, e, shape, ahead);
  }
  function drawThing(c: CanvasRenderingContext2D, g: BennyRun, e: RunEntity, shape: NonNullable<typeof SHAPES[RunEntity['kind']]>, ahead: number): void {
    foeWorld = settingAt(g, e.z); foeSheet = FOE_SHEETS[foeWorld];
    // A creature changing lanes (an ember hopping, a dragonnet crossing) slides over rather than jumps.
    let shown = shownLanes.get(e.id) ?? e.lane; shown += (e.lane - shown) * Math.min(1, frameDt * 12); if (Math.abs(e.lane - shown) < .01) shown = e.lane; shownLanes.set(e.id, shown);
    // (A coin out over the void, beside the road, is a lane's width out: where Benny floats when she jumps out there.)
    const n = lanesAt(g, e.z); let x = e.kind === 'coin' || (e.lane >= 0 && e.lane <= n - 1) ? (shown - (n - 1) / 2) * LANE_WIDTH : e.lane < 0 ? -wallXAt(g, ahead) + .4 : wallXAt(g, ahead) - .4;
    // The little flying monster hovers at a jump's height over the road (it is struck only by jumping through it).
    // Things on the road sit on its height here: stairs and a platform's top.
    const ground = e.kind === 'flyer' ? 0 : ledgeHeight(g, e.lane, e.z) + (platformAt(g, e.lane, e.z) ? BENNY_RUN.platformHeight : 0);
    let up = e.kind === 'flyer' ? BENNY_RUN.flyerHeight + .5 + Math.sin(g.at / 180 + e.id) * .08 : standHeight(ground, e.up, shape.up ?? 0);
    // The magnet: the coins of the other lanes fly over to Benny in her last metres before them (leaving a gold trail, 30 Nov.).
    let pulled = false;
    if (e.kind === 'coin' && e.lane !== g.lane && powerActive(g, 'magnet') && ahead < MAGNET_PULL) {
      const pull = (1 - Math.max(0, ahead) / MAGNET_PULL) ** 2; x += (laneX(viewLane) - x) * pull; up += .5 * Math.sin(Math.PI * pull); pulled = pull > .02;
    }
    // A rock up under the ceiling (its shadow on the road grows as it shakes loose), then falling fast.
    if (e.rock) {
      const fell = rocksDown.get(e.id), drop = e.rock === 'up' ? 1 : fell === undefined ? 0 : Math.max(0, 1 - (clock() - fell) / 160);
      if (drop > 0) { const g0 = project(x, ahead, 0), r = BENNY_RUN.rockLand / Math.max(BENNY_RUN.rockLand, ahead); c.fillStyle = `rgba(0,0,0,${.12 + .25 * r})`; c.beginPath(); c.ellipse(g0.x, g0.y, g0.s * .9 * r, g0.s * .25 * r, 0, 0, Math.PI * 2); c.fill(); }
      up = 7 * drop * drop + (e.rock === 'up' ? Math.sin(g.at / 40 + e.id) * .05 : 0);
    }
    // A creature that sees her coming goes for her: awake and hopping, leaning towards her lane, then pouncing (struck first, it is a
    // ghost: no more aiming). On a wall, none reaches her (the flyer is a creature like the others, 17 Nov.).
    pose = 'idle'; aimSide = e.id % 2 ? 1 : -1;
    if (vanishing === null && FOES.has(e.kind) && !e.knock && !(e.kind === 'chest' && e.hp === 1) && !g.wall && !powerActive(g, 'flight') && !powerActive(g, 'dash')) {
      const off = laneX(viewLane) - x;
      if (ahead > -2 && ahead < AIM_FROM && Math.abs(off) < LANE_WIDTH * 1.5) {
        const k = Math.min(1, 1 - ahead / AIM_FROM), lunge = Math.max(0, Math.min(1, 1 - ahead / LUNGE_FROM));
        if (Math.abs(off) > .05) aimSide = off > 0 ? 1 : -1;
        pose = lunge > 0 ? 'attack' : 'aim';
        x += off * (.1 * k + .42 * lunge);
        if (e.kind === 'flyer') up += (bennyHeight(g) + .7 - up) * .6 * lunge;
        else up += Math.abs(Math.sin(g.at / 120 + e.id)) * .28 * k * (1 - lunge) + .55 * Math.sin(Math.min(1, lunge * 1.4) * Math.PI);
      }
    }
    const grow = 1 + ((GROW[e.kind] ?? 1) - 1) * (vanishing === null ? 1 : 1 - vanishing), base = project(x, ahead, up), w = shape.w * grow * base.s, h = shape.h * grow * base.s;
    thingAhead = ahead;
    if (pulled) fx.trail(base.x, base.y - h / 2, w, clock());
    // Its shadow on the ground (things standing on the road; the coins and the flyer over it, fainter): it sits them on the road.
    if (vanishing === null && ((GROW[e.kind] ?? 1) > 1 || SET_DOWN.has(e.kind)) && !e.rock) { const g0 = project(x, ahead, ground), off = up - ground > .2 ? .5 : 1;
      c.fillStyle = `rgba(40,20,10,${(.22 * off).toFixed(2)})`; c.beginPath(); c.ellipse(g0.x, g0.y, w * .42, Math.max(1, w * .1), 0, 0, Math.PI * 2); c.fill(); }
    if (!figure(c, e, base.x, base.y, w, h, g.at, project(x, ahead, 0).y)) {
      c.fillStyle = shape.colour;
      if (shape.round) { c.beginPath(); c.ellipse(base.x, base.y - h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); c.fill(); }
      else c.fillRect(base.x - w / 2, base.y - h, w, h);
    }
    if (vanishing !== null) return; // A struck creature melting away: no warning, no word.
    if (e.kind === 'power' && e.power && base.s > 14) { c.fillStyle = '#fff'; c.font = `800 ${Math.round(Math.max(10, base.s * .3))}px system-ui`; c.textAlign = 'center'; c.fillText(POWER_NAMES[e.power], base.x, base.y - h - 4); }
    // A creature that will strike Benny unless she strikes it first (beside her or straight ahead, 1.4 s away at most): a red « ! ».
    // Over a chest struck once, higher: its dizzy stars show beneath.
    if (threatening(g, e)) { const r = Math.max(9, base.s * .32) * (1 + .12 * Math.sin(g.at / 90)), y = base.y - h * (e.kind === 'dragonnet' ? 1.3 : 1) - r * (e.kind === 'chest' && e.hp === 1 ? 3 : 1.6);
      c.fillStyle = '#d93a3a'; c.beginPath(); c.arc(base.x, y, r, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff'; c.font = `900 ${Math.round(r * 1.5)}px system-ui`; c.textAlign = 'center'; c.fillText('!', base.x, y + r * .52); return; }
    // No arrow and no word over the obstacles any more (owner, 2 Dec. 2026: « Plus de flèches dans le jeu »).
  }
  /** A struck creature's last moment, `k` from 0 to 1 where it was: the chest breaks open and its lid hops, the dragonnet is
   *  thrown up spinning and shrinks, the ember flares up tall and goes out, the flyer tumbles away upwards. */
  function vanish(c: CanvasRenderingContext2D, g: BennyRun, e: RunEntity, k: number, dir = 1, flash = 0): void {
    const p = screenOf(g, e), s = Math.max(.01, p.s), d = dir < 0 ? -1 : 1;
    const fade = e.kind === 'chest' ? 1 - Math.max(0, (k - .55) / .45) : 1 - k;
    c.save(); c.globalAlpha = Math.max(0, Math.min(1, fade)); vanishing = k;
    c.translate(p.x, p.y);
    switch (e.kind) {
      case 'chest': { const hop = Math.sin(Math.min(1, k * 2.2) * Math.PI) * s * .25; c.translate(0, -hop); c.scale(1 + .08 * Math.sin(k * Math.PI), 1 - .06 * Math.sin(k * Math.PI)); break; }
      // (16 Nov., an impact like Blade of Brim's: thrown away from the blow, in a high arc, spinning over.)
      case 'dragonnet': c.translate(d * k * s * 1.8, -Math.sin(k * Math.PI) * s * 1.5 - k * s * .5); c.rotate(d * k * Math.PI * 1.6); c.scale(1 - k * .45, 1 - k * .45); break;
      case 'ember': c.translate(d * k * s * .5, -k * s * .9); c.scale(1 + k * .5, 1 + k * .5); break;
      case 'flyer': c.translate(d * k * s * 1.8, -k * s * 2.4); c.rotate(d * k * Math.PI * 2.5); c.scale(1 - k * .55, 1 - k * .55); break;
    }
    c.translate(-p.x, -p.y);
    thing(c, g, e);
    // The blow landing: the creature flashes white for a moment (drawn again over itself, added: cheap on every browser).
    if (flash > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.max(0, Math.min(1, fade)) * flash; thing(c, g, e); thing(c, g, e); c.globalCompositeOperation = 'source-over'; }
    vanishing = null; c.restore();
  }
  /** Boards closing a fence down to the road: `w` px wide, `high` px tall over its foot (`x`, `y`), in the painted wood's colours. */
  function boards(c: CanvasRenderingContext2D, x: number, y: number, w: number, high: number): void {
    const left = x - w / 2, line = Math.max(1, w * .02);
    c.fillStyle = '#3a2110'; c.fillRect(left - line, y - high - line, w + line * 2, high + line);
    c.fillStyle = '#7b4a25'; c.fillRect(left, y - high, w, high);
    c.fillStyle = '#5a3418'; for (let k = 1; k < 6; k++) c.fillRect(left + w * k / 6 - line / 2, y - high, line, high);
    c.fillStyle = 'rgba(30,14,6,.35)'; c.fillRect(left, y - high * .28, w, high * .28);
  }
  /** Over a log to roll under, `w` px wide, its top at `logTop`: its two posts going on up to `roof`, a gable of boards between them,
   *  a beam across their tops (the painted wood's colours, dark outlines like the paintings'). Nothing created. */
  function gable(c: CanvasRenderingContext2D, x: number, logTop: number, roof: number, w: number): void {
    const tall = logTop - roof; if (tall <= 1) return;
    const line = Math.max(1, w * .022), post = w * .12, inner = w * .37, beam = Math.max(2, tall * .14);
    // The gable: boards side by side, a shade darker under the beam; then the posts and the beam across.
    c.fillStyle = '#3a2110'; c.fillRect(x - inner - line, roof + beam * .5, inner * 2 + line * 2, tall - beam * .5 + 2);
    c.fillStyle = '#8f5a2c'; c.fillRect(x - inner, roof + beam * .5, inner * 2, tall - beam * .5 + 2);
    c.fillStyle = '#6a3f1d'; for (let k = 1; k < 5; k++) c.fillRect(x - inner + inner * 2 * k / 5 - line / 2, roof + beam, line, tall - beam);
    c.fillStyle = 'rgba(30,14,6,.3)'; c.fillRect(x - inner, roof + beam, inner * 2, tall * .18);
    for (const side of [-1, 1]) { const px = x + side * w * .385 - post / 2;
      c.fillStyle = '#3a2110'; c.fillRect(px - line, roof - line, post + line * 2, tall + line + 2);
      c.fillStyle = '#9a5a2a'; c.fillRect(px, roof, post, tall + 2); c.fillStyle = 'rgba(255,220,170,.25)'; c.fillRect(px, roof, post * .3, tall + 2); }
    c.fillStyle = '#3a2110'; c.fillRect(x - w * .5 - line, roof - beam * .5 - line, w + line * 2, beam + line * 2);
    c.fillStyle = '#a8612e'; c.fillRect(x - w * .5, roof - beam * .5, w, beam); c.fillStyle = 'rgba(255,220,170,.3)'; c.fillRect(x - w * .5, roof - beam * .5, w, beam * .3);
  }
  /** Shapes that say what each thing is, standing on (`x`, `y`), `w` × `h` px; false for those still drawn as a plain block. */
  function figure(c: CanvasRenderingContext2D, e: RunEntity, x: number, y: number, w: number, h: number, at: number, ground = y): boolean {
    const ellipse = (cx: number, cy: number, rx: number, ry: number, colour: string) => { c.fillStyle = colour; c.beginPath(); c.ellipse(cx, cy, Math.max(.5, rx), Math.max(.5, ry), 0, 0, Math.PI * 2); c.fill(); };
    const eyes = (cx: number, cy: number, gap: number, r: number, closed = false) => {
      for (const dir of [-1, 1]) if (closed) { c.strokeStyle = '#2a1a12'; c.lineWidth = Math.max(1, r * .5); c.beginPath(); c.arc(cx + dir * gap, cy - r * .3, r, .2 * Math.PI, .8 * Math.PI); c.stroke(); }
      else { ellipse(cx + dir * gap, cy, r, r * 1.15, '#fff'); ellipse(cx + dir * gap, cy + r * .15, r * .5, r * .6, '#2a1a12'); }
    };
    switch (e.kind) {
      case 'feather': case 'flame': return guestTrap(c, e, x, y, w, at);
      case 'pot': {
        // A clay jar.
        c.save(); c.translate(x, y - h * .5);
        // A golden one shines: a halo, a gold body, a glint.
        if (e.gold) { const a0 = c.globalAlpha; c.globalAlpha = a0 * (.35 + .2 * Math.sin(at / 120 + e.id)); ellipse(0, 0, w * .8, h * .7, '#fff3a0'); c.globalAlpha = a0; }
        // Painted: the clay pot or the golden one (owner-approved objects board), standing on the road.
        if (fitted(c, 'objets', e.gold ? 'pot-gold' : 'pot', 0, h * .5, w * .95)) {} else {
        ellipse(0, h * .06, w * .5, h * .42, e.gold ? '#e8b923' : '#c96b3a'); c.fillStyle = e.gold ? '#c9961a' : '#a8542a'; c.fillRect(-w * .22, -h * .5, w * .44, h * .2);
        ellipse(0, -h * .5, w * .28, h * .07, '#7a3a1c'); c.fillStyle = '#f4c430'; c.fillRect(-w * .45, h * .02, w * .9, h * .08);
        ellipse(-w * .2, -h * .08, w * .08, h * .14, 'rgba(255,255,255,.35)'); }
        // A turning four-point sparkle above a golden one.
        if (e.gold) { const r = w * (.28 + .06 * Math.sin(at / 90 + e.id)); c.translate(w * .3, -h * .75); c.rotate(at / 400); c.fillStyle = '#fff'; c.beginPath();
          for (let i = 0; i < 8; i++) { const k = i % 2 ? r * .25 : r; c.lineTo(Math.cos(i * Math.PI / 4) * k, Math.sin(i * Math.PI / 4) * k); } c.fill(); }
        c.restore(); return true;
      }
      case 'chest': {
        // The greedy chest: its lid chomps, teeth and eyes in the gap.
        const open = (.15 + .25 * Math.abs(Math.sin(at / 160 + e.id))) * h, lid = h * .38;
        // Painted (13 Nov.): whole and smiling, rocking on its feet; struck once, thrown along the road and tumbling over; struck
        // again (or against decor), broken open on its coins.
        if (art.chests.ready) {
          if (vanishing !== null) return fitted(c, 'chests', 'broken', x, y, w * 1.05);
          // Struck once, it shows it until the second blow: cracked, bandaged, dizzy; tumbling while it flies, then swaying, dazed.
          const hurt = e.hp === 1, turn = hurt ? (e.knock ? Math.sin(at / 60 + e.id) * .4 - .2 : Math.sin(at / 160 + e.id) * .14) : Math.sin(at / 220 + e.id) * .06;
          c.save(); c.translate(x, y - h * .45); c.rotate(turn); fitted(c, 'chests', hurt ? 'damaged' : 'intact', 0, h * .45, w * 1.05); c.restore(); return true;
        }
        c.fillStyle = '#6e3b2e'; c.fillRect(x - w / 2, y - h * .55, w, h * .55);
        c.fillStyle = '#2a120c'; c.fillRect(x - w * .46, y - h * .55 - open, w * .92, open);
        c.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const tx = x - w * .4 + i * w * .2; c.beginPath(); c.moveTo(tx - w * .07, y - h * .55); c.lineTo(tx + w * .07, y - h * .55); c.lineTo(tx, y - h * .55 - open * .5); c.fill(); }
        eyes(x, y - h * .55 - open * .55, w * .18, Math.max(1.5, open * .22));
        c.fillStyle = '#8a4a36'; c.beginPath(); c.moveTo(x - w / 2, y - h * .55 - open); c.lineTo(x + w / 2, y - h * .55 - open); c.lineTo(x + w * .44, y - h * .55 - open - lid); c.lineTo(x - w * .44, y - h * .55 - open - lid); c.fill();
        c.fillStyle = '#f4c430'; c.fillRect(x - w * .06, y - h * .55 - open - lid * .7, w * .12, lid * .5); c.fillRect(x - w / 2, y - h * .3, w, h * .07); return true;
      }
      case 'dragonnet': {
        // A little dragon asleep, curled up, with a Z floating up.
        // Painted: asleep on its coins (the creatures stay where they are).
        // Struck, it tumbles dizzy; a few metres before Benny it wakes up with a start.
        if (art.creatures.ready) {
          if (pose === 'attack') return pounce(c, 'dragonnet', 'dragonnet-awake', x, y, w * 1.15);
          const awake = pose === 'aim' || thingAhead < DRAGONNET_WAKES;
          fitted(c, 'creatures', vanishing !== null ? 'dragonnet-hit' : awake ? 'dragonnet-awake' : 'dragonnet-sleep', x, y, w * 1.15);
          if (vanishing !== null || awake) return true;
          const z = (at / 900 + e.id * .3) % 1, a0 = c.globalAlpha; c.globalAlpha = a0 * (1 - z); c.fillStyle = '#fff'; c.font = `800 ${Math.round(Math.max(8, h * .4))}px system-ui`; c.textAlign = 'center'; c.fillText('z', x + w * .4, y - h * (1.1 + z * .6)); c.globalAlpha = a0;
          return true;
        }
        for (const dir of [-1, 1]) { c.fillStyle = '#c47a9a'; c.beginPath(); c.moveTo(x + dir * w * .1, y - h * .7); c.lineTo(x + dir * w * .5, y - h * 1.05); c.lineTo(x + dir * w * .35, y - h * .55); c.fill(); }
        ellipse(x, y - h * .4, w * .5, h * .4, '#8e3a5a'); ellipse(x, y - h * .62, w * .26, h * .24, '#a3476a');
        eyes(x, y - h * .62, w * .1, Math.max(1, w * .05), true);
        const z = (at / 900 + e.id * .3) % 1, a0 = c.globalAlpha; c.globalAlpha = a0 * (1 - z); c.fillStyle = '#fff'; c.font = `800 ${Math.round(Math.max(8, h * .4))}px system-ui`; c.textAlign = 'center'; c.fillText('z', x + w * .35, y - h * (1 + z * .6)); c.globalAlpha = a0;
        return true;
      }
      case 'ember': {
        // A living flame that flickers.
        const f = 1 + .08 * Math.sin(at / 70 + e.id);
        // Struck, it goes out in a puff of smoke.
        if (pose === 'attack' && pounce(c, 'ember', 'ember-1', x, y, w * 1.05)) return true;
        if (fitted(c, 'creatures', vanishing !== null ? 'ember-smoke' : Math.floor(at / (pose === 'aim' ? 70 : 110) + e.id) % 2 ? 'ember-2' : 'ember-1', x, y, w * 1.05)) return true;
        c.fillStyle = '#ff6a1a'; c.beginPath(); c.moveTo(x, y - h * 1.15 * f); c.quadraticCurveTo(x + w * .6, y - h * .5, x, y); c.quadraticCurveTo(x - w * .6, y - h * .5, x, y - h * 1.15 * f); c.fill();
        c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(x, y - h * .8 * f); c.quadraticCurveTo(x + w * .32, y - h * .3, x, y - h * .05); c.quadraticCurveTo(x - w * .32, y - h * .3, x, y - h * .8 * f); c.fill();
        eyes(x, y - h * .38, w * .12, Math.max(1, w * .07)); return true;
      }
      case 'flyer': {
        // Painted: wings up, wings down.
        if (pose === 'attack' && pounce(c, 'flyer', 'flyer-1', x, y, w * 2)) return true;
        if (fitted(c, 'creatures', vanishing !== null ? 'flyer-hit' : Math.floor(at / (pose === 'aim' ? 60 : 90) + e.id) % 2 ? 'flyer-2' : 'flyer-1', x, y, w * 2)) return true;
        const flap = Math.abs(Math.sin(at / 90 + e.id)); c.fillStyle = '#b89af0';
        for (const dir of [-1, 1]) { c.beginPath(); c.moveTo(x + dir * w * .3, y - h * .6); c.lineTo(x + dir * w * 1.1, y - h * (.6 + .7 * flap)); c.lineTo(x + dir * w * .9, y - h * .2); c.fill(); }
        ellipse(x, y - h / 2, w / 2, h / 2, '#7b4fc9'); eyes(x, y - h * .55, w * .17, Math.max(1, w * .1));
        c.fillStyle = '#fff'; for (const dir of [-1, 1]) { c.beginPath(); c.moveTo(x + dir * w * .12, y - h * .25); c.lineTo(x + dir * w * .04, y - h * .25); c.lineTo(x + dir * w * .08, y - h * .1); c.fill(); }
        return true;
      }
      case 'barrier': if (e.rock) {
        // A boulder: grey-brown, a lighter side, a crack. Painted in volume (16 Nov.): a round one or a wide one (one in two), moss on
        // top, as wide as the lane and under a jump's top.
        // A stone of the ruins: falling (and up under the sky before it falls), then landed, cracked in its dust.
        if (e.ruin) { const fell = rocksDown.get(e.id); if (fitted(c, 'ruines', e.rock === 'up' || (fell !== undefined && clock() - fell < 160) ? 'rock-air' : 'rock-down', x, y, w * .62)) return true; }
        if (e.id % 2 ? fitted(c, 'obstacles', 'rock-round', x, y, w * .55) : fitted(c, 'obstacles', 'rock-wide', x, y, w * .9)) return true;
        ellipse(x, y - h * 1.05, w * .36, h * 1.1, '#6f6258'); ellipse(x - w * .1, y - h * 1.4, w * .18, h * .5, '#8d8075');
        c.strokeStyle = '#4a3f37'; c.lineWidth = Math.max(1, w * .03); c.beginPath(); c.moveTo(x + w * .08, y - h * 1.7); c.lineTo(x + w * .16, y - h * 1.1); c.lineTo(x + w * .06, y - h * .6); c.stroke(); return true;
      } else {
        // A wooden fence: two posts and two planks, low (to jump), and closed down to the road by boards behind its planks (30 Nov.:
        // no gap under it to roll through, since a roll does not pass it).
        boards(c, x, y, w * .84, h * .95);
        if (fitted(c, 'objets', 'barrier', x, y, w, h * 1.15)) return true;
        c.fillStyle = '#5c3e24'; c.fillRect(x - w * .45, y - h, w * .08, h); c.fillRect(x + w * .37, y - h, w * .08, h);
        c.fillStyle = '#8a6440'; c.fillRect(x - w / 2, y - h * .9, w, h * .3); c.fillRect(x - w / 2, y - h * .45, w, h * .3); return true;
      }
      case 'spring': {
        // The springboard (16 Nov.): a board on a golden spring, pressed a little lower to the road (its green arrow painted out on
        // 2 Dec. 2026, owner: « Plus de flèches dans le jeu »).
        if (fitted(c, 'obstacles', 'spring', x, y, w, h * 1.05)) return true;
        return false;
      }
      case 'beam': {
        // A log held up across the lane on two posts: roll under it. Painted: the log's top where the log is, its posts on the road.
        // Over it since 30 Nov. (owner: « plus clair qu'on ne peut pas sauter au dessus »), its posts go on up to a tall gable of
        // boards under a roof beam, far over a jump: a low doorway, the way on is under it.
        // The low arch of the ruins (30 Nov. 2026): the painted ruined arch over the lane, its opening too low to pass but rolling.
        if (e.ruin && fitted(c, 'ruines', 'arch', x, ground, w * 1.1, RUIN_ARCH_HIGH * h / OBSTACLE_HIGH.beamLog)) return true;
        gable(c, x, y - h, ground - OBSTACLE_HIGH.beamRoof * h / OBSTACLE_HIGH.beamLog, w);
        if (fitted(c, 'objets', 'beam', x, ground, w * 1.04, ground - (y - h))) return true;
        c.fillStyle = '#5c3e24'; c.fillRect(x - w * .48, y - h, w * .06, h * 3.4); c.fillRect(x + w * .42, y - h, w * .06, h * 3.4);
        c.fillStyle = '#8a6440'; c.fillRect(x - w / 2, y - h, w, h); ellipse(x + w / 2, y - h / 2, h * .25, h / 2, '#c49a6a');
        c.strokeStyle = '#6b4a2a'; c.lineWidth = Math.max(1, h * .08); c.beginPath(); c.moveTo(x - w * .3, y - h * .5); c.lineTo(x + w * .2, y - h * .5); c.stroke(); return true;
      }
      case 'pillar': if (e.geyser) {
        // A vent in the road (dark, glowing, bubbling), then a column of lava rising out of it.
        ellipse(x, y, w * .42, w * .12, '#2a0e06'); ellipse(x, y, w * .3, w * .08, '#ff6a1a');
        const rose = geysersUp.get(e.id), grow = e.geyser === 'idle' ? 0 : rose === undefined ? 1 : Math.min(1, (clock() - rose) / 220);
        if (!grow) { const b = (at / 160 + e.id) % 1; ellipse(x + w * .1, y - b * h * .2, w * .05, w * .05, '#ffb03a'); return true; }
        const top = y - h * grow * (1 + .04 * Math.sin(at / 60 + e.id)), half = w * .36;
        const lava = c.createLinearGradient(x - half, 0, x + half, 0); lava.addColorStop(0, '#c2300c'); lava.addColorStop(.5, '#ffb03a'); lava.addColorStop(1, '#c2300c');
        c.fillStyle = lava; c.beginPath(); c.moveTo(x - half, y); c.quadraticCurveTo(x - half * .7, (y + top) / 2, x - half * .9, top); c.lineTo(x + half * .9, top); c.quadraticCurveTo(x + half * .7, (y + top) / 2, x + half, y); c.fill();
        for (let k = 0; k < 3; k++) { const a = at / 120 + k * 2.1 + e.id; ellipse(x + Math.sin(a) * half * 1.2, top - Math.abs(Math.cos(a)) * h * .15, half * .35, half * .35, k ? '#ff6a1a' : '#ffe36b'); }
        return true;
      } else {
        // (Half again as tall since 30 Nov., too tall to jump: two blocks of the painted pillar one on the other, the upper a little
        // narrower, rather than one block stretched up.)
        // A pillar of the ruins (30 Nov. 2026): the painted ruined column, cream stone and ivy, its full height.
        if (e.ruin && fitted(c, 'ruines', 'pillar', x, y, w * .7, h)) return true;
        if (fitted(c, 'objets', 'pillar', x, y, w * .95, h * .54)) { fitted(c, 'objets', 'pillar', x, y - h * .47, w * .88, h * .53); return true; }
        c.fillStyle = '#8a8a8a'; c.fillRect(x - w * .4, y - h, w * .8, h);
        c.fillStyle = '#a4a4a4'; for (const k of [-.2, .1]) c.fillRect(x + k * w, y - h, w * .08, h);
        c.fillStyle = '#6e6e6e'; c.fillRect(x - w / 2, y - h, w, h * .08); c.fillRect(x - w / 2, y - h * .08, w, h * .08); return true;
      }
      case 'power': {
        // A glowing bubble that bobs, with the power's sign inside: a magnet, a rainbow, « ×2 », a pair of wings.
        const cy = y - h / 2 + Math.sin(at / 200 + e.id) * h * .08, r = w / 2;
        const glow = c.createRadialGradient(x, cy, r * .2, x, cy, r * 1.4); glow.addColorStop(0, 'rgba(255,255,255,.9)'); glow.addColorStop(.6, 'rgba(200,170,255,.55)'); glow.addColorStop(1, 'rgba(200,170,255,0)');
        c.fillStyle = glow; c.beginPath(); c.arc(x, cy, r * 1.4, 0, Math.PI * 2); c.fill();
        c.lineWidth = Math.max(1.5, r * .16);
        switch (e.power) {
          case 'magnet':
            c.strokeStyle = '#d93a3a'; c.beginPath(); c.arc(x, cy, r * .45, Math.PI, 0, true); c.stroke();
            c.fillStyle = '#e8e8e8'; c.fillRect(x - r * .45 - c.lineWidth / 2, cy - r * .5, c.lineWidth, r * .3); c.fillRect(x + r * .45 - c.lineWidth / 2, cy - r * .5, c.lineWidth, r * .3); break;
          case 'bubble':
            ['#ff6b6b', '#ffb84d', '#7be08a', '#6bb8ff', '#b07bff'].forEach((colour, i) => { c.strokeStyle = colour; c.lineWidth = Math.max(1, r * .08); c.beginPath(); c.arc(x, cy + r * .25, r * (.7 - i * .1), Math.PI, 0); c.stroke(); }); break;
          case 'double':
            c.fillStyle = '#f4c430'; c.beginPath(); c.arc(x, cy, r * .55, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#7a4a10'; c.font = `900 ${Math.round(Math.max(8, r * .6))}px system-ui`; c.textAlign = 'center'; c.fillText('×2', x, cy + r * .2); break;
          case 'dash':
            c.strokeStyle = '#ff8a2a'; c.lineWidth = Math.max(2, r * .16); for (const dx of [-.3, .1]) { c.beginPath(); c.moveTo(x + dx * r, cy - r * .4); c.lineTo(x + (dx + .3) * r, cy); c.lineTo(x + dx * r, cy + r * .4); c.stroke(); } break;
          case 'flight':
            c.fillStyle = '#fff'; for (const dir of [-1, 1]) { c.beginPath(); c.ellipse(x + dir * r * .3, cy, r * .35, r * .18, dir * -.5, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(x + dir * r * .35, cy + r * .2, r * .25, r * .12, dir * -.3, 0, Math.PI * 2); c.fill(); } break;
        }
        return true;
      }
      case 'fireball': {
        const turn = at / 60 + e.id;
        // On the mountain, a snowball rolling down, a spray of snow behind it.
        if (e.cart) {
          // A wooden mine cart heaped with gold, seen from the front as it comes at Benny (16 Nov.), as wide as the lane, rocking a little.
          { c.save(); c.translate(x, y); c.rotate(Math.sin(at / 70 + e.id) * .03); const ok = fitted(c, 'obstacles', 'cart-front', 0, 0, w * 1.45); c.restore(); if (ok) return true; }
          c.fillStyle = '#3a2a1c'; for (const dx of [-.3, .3]) { c.beginPath(); c.arc(x + dx * w, y - h * .12, w * .12, 0, Math.PI * 2); c.fill(); }
          c.fillStyle = '#7a5634'; c.beginPath(); c.moveTo(x - w * .5, y - h * 1.1); c.lineTo(x + w * .5, y - h * 1.1); c.lineTo(x + w * .4, y - h * .2); c.lineTo(x - w * .4, y - h * .2); c.fill();
          c.fillStyle = '#5c3e24'; c.fillRect(x - w * .5, y - h * .75, w, h * .08);
          ellipse(x, y - h * 1.1, w * .42, h * .2, '#f4c430'); ellipse(x - w * .15, y - h * 1.18, w * .12, h * .08, '#fff6c8');
          return true;
        }
        if (e.snow) {
          for (let k = 3; k > 0; k--) ellipse(x + Math.sin(turn + k) * w * .1, y - h * (.45 + k * .16), w * (.3 - k * .06), h * (.22 - k * .04), 'rgba(255,255,255,.75)');
          ellipse(x, y - h / 2, w / 2, h / 2, '#f4f8fc'); ellipse(x - w * .14, y - h * .62, w * .16, h * .14, '#ffffff'); ellipse(x + Math.cos(turn) * w * .18, y - h / 2 + Math.sin(turn) * h * .18, w * .1, h * .1, '#c9d6e6');
          return true;
        }
        if (e.bale) return hayBale(c, e, x, y, w, h, at);
        // A rolling ball of fire, flames trailing behind it (away from Benny).
        for (let k = 3; k > 0; k--) ellipse(x, y - h * (.5 + k * .18), w * (.32 - k * .06), h * (.3 - k * .05), k % 2 ? '#ffb03a' : '#ff6a1a');
        ellipse(x, y - h / 2, w / 2, h / 2, '#e8461a'); ellipse(x + Math.cos(turn) * w * .15, y - h / 2 + Math.sin(turn) * h * .15, w * .22, h * .22, '#ffd24a');
        return true;
      }
      case 'heart': {
        // A Heart floating above the road, bobbing: red, with a white shine.
        // Bigger than a coin: a Heart is worth more and must be seen from far off on a phone.
        const cy = y - h / 2 + Math.sin(at / 180 + e.id) * h * .08, r = w * .4;
        c.beginPath(); c.moveTo(x, cy + r * 1.1);
        c.bezierCurveTo(x - r * 2.2, cy + r * .2, x - r * 1.2, cy - r * 1.6, x, cy - r * .5);
        c.bezierCurveTo(x + r * 1.2, cy - r * 1.6, x + r * 2.2, cy + r * .2, x, cy + r * 1.1);
        c.closePath(); c.fillStyle = '#ff4d6d'; c.fill(); c.strokeStyle = '#7a0f2b'; c.lineWidth = Math.max(1, r * .18); c.stroke();
        ellipse(x - r * .7, cy - r * .3, r * .28, r * .2, 'rgba(255,255,255,.85)'); return true;
      }
      case 'coin': case 'wallCoin': {
        // While coins count double: a white halo that pulses around each one.
        if (game && powerActive(game, 'double')) { const k = .5 + .5 * Math.sin(at / 110 + e.id); ellipse(x, y - h / 2, w * (.62 + .1 * k), h * (.62 + .1 * k), `rgba(255,255,255,${.35 + .3 * k})`); }
        if (fitted(c, 'pieces', coinFrame(at, e.id), x, y, w) || fitted(c, 'objets', 'coin', x, y, w)) return true;
        ellipse(x, y - h / 2, w / 2, h / 2, '#f4c430'); ellipse(x, y - h / 2, w * .32, h * .32, '#e0a81e'); ellipse(x - w * .14, y - h * .66, w * .1, h * .1, '#fff6c8'); return true;
      }
      default: return false;
    }
  }
  /** -1 on a wall to her left, 1 to her right, eased in and out (the roll and her tilt follow it). */
  let wallTilt = 0, lastStride = 0, lastDustStride = 0;
  let leapArc = 0, laneSpeed = 0, rollFrom = -1e9, wasFlat = false;
  /** For her detailed animation: when a ground charge struck the ground, when she left a wall (and which), when a bound across
   *  ended, whether she was in a ground charge, on a wall, bounding, and whether her last time in the air was a big one. */
  let poundAt = -1e9, wasPound = false, wallOffAt = -1e9, wallOffSide: 'left' | 'right' = 'left', hadWall = false, leapEndAt = -1e9, wasLeaping = false, bigAir = false;
  const FOES = new Set(['dragonnet', 'chest', 'ember', 'flyer']);
  function threatening(g: BennyRun, e: RunEntity): boolean {
    const ahead = e.z - g.distance, across = g.wall ? wallLane(g, g.wall.side) : g.lane;
    if (!FOES.has(e.kind) || ahead <= 0 || ahead > Math.max(reach(g), g.speed * 1.4) || powerActive(g, 'flight') || powerActive(g, 'dash')) return false;
    return !g.wall && Math.abs(e.lane - across) <= 1;
  }
  /** Benny's landings: when she last touched down (a squash and a puff of dust), and whether she was in the air last frame. */
  let landedAt = -1e9, wasUp = false, saidBlocked = false;
  /** Benny's height: on a wall, at her wall-run height (a bound from one wall to the other arcs over the gap). */
  /** Off a springboard, in its bounce (the camera rises with her a little: the bounce goes over the tall pillars, 30 Nov.). */
  const bouncing = (g: BennyRun) => inAir(g) && g.airUntil === g.bounceUntil && !g.pound;
  /** High over the road (bounced over the pillars, or flying): what she passes over is drawn under her, never over her. */
  const overAll = (g: BennyRun) => !g.wall && (powerActive(g, 'flight') || (bouncing(g) && runHeight(g) - floorHeight(g) > BENNY_RUN.overHeight));
  const bennyHeight = (g: BennyRun) => g.wall ? BENNY_RUN.wallRunHeight + Math.sin(leapArc * Math.PI) * 1.4 : powerActive(g, 'flight') ? takeOff(g) : runHeight(g);
  /** Flying, she rises to her flight's height over its first moment (drawn only: by the rules she is up there at once). */
  /** (Taken up by Volant, from her height at that moment, `liftFrom`, since `liftAt`: from a wall too. The Envol from the ground.) */
  const takeOff = (g: BennyRun) => liftAt > powerFrom ? takeOffHeight(liftFrom, runHeight(g), g.at - liftAt) : takeOffHeight(floorHeight(g), runHeight(g), g.at - powerFrom);
  /** When Volant took her up and from what height (drawn), and her height as last drawn. */
  let liftAt = -1e9, liftFrom = 0, shownUp = 0;
  /** The void: Benny drops, and the Dragon rises from below in its catch pose, and she lands on its back. */
  function fallCatch(c: CanvasRenderingContext2D, g: BennyRun, now: number): void {
    if (g.fallFrom === null) return;
    const t = Math.min(1, (g.at - g.fallFrom) / BENNY_RUN.fallMs), side = Math.min(width, height) * .6;
    // The Dragon swoops up from below the screen, then holds her.
    const rise = Math.min(1, t / .6), x = width / 2, feet = height * (1.22 - .42 * rise);
    if (art.dragon.ready) paint(c, 'dragon', 'catch', x, feet, side);
    // Its painting holds Benny already (in its arms): she is not drawn a second time.
    void now;
  }
  /** Her detailed animation (17 Nov., owner: « anime en détail toutes les actions de Benny », the run and the wall-run above all):
   *  which of her own pictures shows her now, or null to keep her older pose (the strike, a plain jump, the landing).
   *  Her wall pictures are painted on a wall on her left (mirrored for the right one), her bound across going to the right. */
  function animPose(g: BennyRun, now: number, wall: BennyRun['wall'], leaping: boolean, moves: string | null, pose: string): {sheet: PaintedName; frame: string; mirror: boolean} | null {
    const pick = (sheet: PaintedName, frame: string, mirror = false) => ({sheet, frame, mirror});
    if (g.fallFrom !== null) return pick('benny-actions2', 'void');
    if (wall) {
      const right = wall.side === 'right';
      // Bounding across: stretched out towards the other wall, then her paws catching it.
      if (leaping) return pick('benny-mur-b', 1 - leapArc < .78 ? 'bound' : 'catch', !right);
      if (g.at - (wall.since ?? g.at) < ANIM_MS.climb) return pick('benny-mur-b', 'climb', right);
      if (now - leapEndAt < ANIM_MS.catch) return pick('benny-mur-b', 'catch', right);
      return pick('benny-mur-a', `wall-${cycleFrame(g.distance, WALL_STRIDE_M)}`, right);
    }
    if (now - wallOffAt < ANIM_MS.down && inAir(g)) return pick('benny-mur-b', 'down', wallOffSide === 'right');
    if (g.pound && inAir(g)) return pick('benny-actions', 'dive');
    if (now - poundAt < ANIM_MS.impact && !inAir(g)) return pick('benny-actions', 'impact');
    // Off a springboard: stretched up on the way up (turning over at its top), her falling pose on the way down.
    if (inAir(g) && g.airUntil === g.bounceUntil) return (g.at - g.airFrom) / (g.airUntil - g.airFrom) < .75 ? pick('benny-actions2', 'spring') : pick('benny-moves', 'fall');
    if (g.at < g.stumbleUntil && g.at - (g.stumbleUntil - BENNY_RUN.stumbleMs) < ANIM_MS.bump) return pick('benny-actions2', 'bump');
    if (!inAir(g) && bigAir && now - landedAt < Math.max(ANIM_MS.crouch, landHold(g))) return pick('benny-actions2', 'crouch');
    // Her wand strike at what is ahead: raised in both paws, swung over her head, brought down ahead to her right (mirrored for a
    // strike to her left), then back in her mouth.
    if (swing && now - swing.at < POSE_MS.strike && !inAir(g) && !powerActive(g, 'dash')) { const t = now - swing.at;
      return pick('benny-coup', t < POSE_MS.windup ? 'raise' : t < 85 ? 'swing' : t < 165 ? 'hit' : 'back', g.lane < g.laneFrom); }
    // A plain jump: the crouch of the take-off, rising, curled up at the top, reaching for the ground on the way down.
    if (inAir(g) && !g.pound && g.airUntil > g.airFrom) { const k = (g.at - g.airFrom) / (g.airUntil - g.airFrom); return pick('benny-saut', k < .1 ? 'takeoff' : k < .38 ? 'rise' : k < .62 ? 'top' : 'drop'); }
    if (moves) return null;
    if (powerActive(g, 'dash') && !inAir(g)) return pick('benny-actions', `dash-${cycleFrame(g.distance, GALLOP_M, 2)}`);
    if (pose !== 'run-1' && pose !== 'run-2') return null;
    // Her run: one cycle of eight pictures painted together (one same coat), her body still, her paws, tail and ears moving; the
    // same cycle gliding to another lane (only leaning a little), so that her coat never changes while she runs.
    return pick('benny-galop', `run-${cycleFrame(g.distance, GALLOP_M, 8)}`);
  }
  function benny(c: CanvasRenderingContext2D, g: BennyRun, now: number): void {
    // Falling into the void she is out of sight once the Dragon has her (see fallCatch).
    if (g.fallFrom !== null && (g.at - g.fallFrom) / BENNY_RUN.fallMs > .45) return;
    const wall = g.wall, flat = sliding(g);
    // A lane strike's hop: up and down over its whole length, carried past her lane by the blow, then back.
    const hopK = swing?.hop && !wall && !flat && !inAir(g) && now - swing.at < HOP_MS.land ? (now - swing.at) / HOP_MS.land : -1, hopDir = swing?.hop ?? 0;
    const hopUp = hopK < 0 ? 0 : HOP_HEIGHT * Math.sin(Math.PI * Math.max(0, (hopK - .1) / .9)) ** .8;
    const carry = hopK < 0 ? 0 : hopDir * HOP_CARRY * (swing?.far ? 4.5 : 1) * LANE_WIDTH * Math.sin(Math.PI * Math.min(1, Math.max(0, (hopK - .2) / .8)));
    const x = laneX(viewLane) + carry;
    const up = bennyHeight(g) + hopUp, p = project(x, 0, up), s = p.s * BENNY_SIZE; shownUp = up;
    // Over the void she drops out of sight, faster and faster, smaller as she goes down (the Dragon dives after her).
    const drop = g.fallFrom === null ? 0 : Math.min(1, (g.at - g.fallFrom) / BENNY_RUN.fallMs / .45);
    if (drop > 0) { p.y += drop * drop * s * 1.6; c.save(); c.globalAlpha = 1 - drop * drop; c.translate(p.x, p.y); c.scale(1 - drop * .35, 1 - drop * .35); c.translate(-p.x, -p.y); }
    // Rolling, she curls up into a ball that turns.
    if (flat && !wasFlat) rollFrom = g.at;
    wasFlat = flat;
    const w = (flat ? .75 : .8) * s, h = (flat ? .75 : 1) * s;
    // Each stride on a wall kicks a little earth and grass off it, from her paws (on the wall's side).
    { const st = Math.sign(Math.sin(g.distance / 1.6 * Math.PI * 2)); if (wall && st !== lastStride && Math.abs(wallTilt) > .7 && !(leapArc > .06 && leapArc < .94)) {
      const side = wall.side === 'left' ? -1 : 1; burst(p.x + side * h * .45, p.y - h * .35, ['rgba(150,100,60,.9)', 'rgba(110,160,60,.9)', 'rgba(200,170,120,.8)'], 4, 90); dust(p.x + side * h * .45, p.y - h * .3, s * .25, -side, 1, 1.6); } lastStride = st; }
    // Running: a stride every 1.6 m, so the faster she runs the quicker her paws go; she bobs, her ears flop, she leans into a lane change.
    const stride = g.distance / 1.6 * Math.PI * 2, grounded = !flat && !inAir(g) && !powerActive(g, 'flight');
    // Her lean follows how fast she glides across (inertia: into the move, then back as she settles).
    const animated = ANIM.every(name => art[name].ready), phase = ((g.distance / GALLOP_M) % 1 + 1) % 1;
    // (Galloping, she is highest in the flight picture, lowest on the push and the landing.)
    // (Her run redone on 17 Nov., owner: « elle bouge trop »: with her painted cycle she barely bobs and leans half as much.)
    const bob = grounded && hopK < 0 ? (animated && !wall ? Math.max(0, Math.sin(Math.PI * 2 * phase)) * .018 : Math.abs(Math.sin(stride)) * .07) * s : 0, lean = Math.max(-.3, Math.min(.3, laneSpeed * .045)) * (animated ? .5 : 1);
    // Gliding to another lane she leans into it with her own pictures (only a little turned on top of them).
    const turning = animated && grounded && hopK < 0 && !wall && Math.abs(laneSpeed) > TURN_SPEED[0] && !(swing && now - swing.at < POSE_MS.strike);
    // Touching down: a squash for a moment and a puff of dust at her feet; taking off and rising: a stretch.
    const up2 = inAir(g) && !wall && !powerActive(g, 'flight');
    // (Painted puffs of dust since 16 Nov., blown out to both sides of her paws.)
    if (up2) bigAir = g.airUntil === g.bounceUntil || g.airUntil - g.airFrom > 900;
    if (wasPound && !g.pound && !inAir(g)) poundAt = now;
    wasPound = g.pound && inAir(g);
    if (hadWall && !wall) wallOffAt = now;
    if (wall) wallOffSide = wall.side;
    hadWall = !!wall;
    { const leaping = !!wall && leapArc > .06 && leapArc < .94; if (wasLeaping && !leaping) leapEndAt = now; wasLeaping = leaping; }
    if (wasUp && !up2 && !wall && !flat) { landedAt = now; const ground = project(x, 0, floorHeight(g)); sound('land', .9 + Math.random() * .2);
      // Onto a stone of a ford: a little splash round her paws.
      if (g.fords.some(f => f.from <= g.distance && g.distance < f.to && f.stones.includes(g.lane))) { splashes.push({lane: g.lane, z: g.distance, at: now, big: false}); if (splashes.length > 8) splashes.shift(); }
      if (!(dust(ground.x, ground.y, s * .42, -1, 2) && dust(ground.x, ground.y, s * .42, 1, 2))) burst(ground.x, ground.y, ['rgba(230,215,190,.9)', 'rgba(200,180,150,.8)'], 7, 110); }
    // Running: a little puff behind a paw now and then (every other stride), faint.
    { const st = Math.floor(g.distance / 1.6); if (grounded && hopK < 0 && !wall && st !== lastDustStride && st % 2 === 0) { const ground = project(x + (st % 4 ? .25 : -.25), 0, floorHeight(g)); dust(ground.x, ground.y, s * .22, st % 4 ? 1 : -1, 1, 2.4); } lastDustStride = st; }
    wasUp = up2;
    const land = Math.max(0, 1 - (now - landedAt) / 150), rising = up2 && g.at - g.airFrom < 220 ? 1 - (g.at - g.airFrom) / 220 : 0;
    // The hop: crouched on the spring, stretched on the bound, squashed on landing.
    const hopMs = hopK < 0 ? -1 : now - swing!.at;
    const hopSquash = hopMs < 0 ? 0 : hopMs < HOP_MS.spring ? -.12 : hopMs < HOP_MS.bound ? .08 : hopMs > HOP_MS.land - 70 ? -.1 * Math.sin(Math.PI * (hopMs - HOP_MS.land + 70) / 70) : 0;
    const squash = 1 - .2 * land + .1 * rising + hopSquash;
    // Her power's effects behind her (the dash's glow, the magnet's waves and far sparks).
    view.x = p.x; view.feet = p.y - bob; view.s = s; fx.back(c, view, now);
    c.save(); c.translate(p.x, p.y - h / 2 - bob + h / 2 * (1 - squash));
    if (flat) { if (!art['benny-roll'].ready) c.rotate((g.slideUntil - g.at) / 90); }
    // The hop: she leans back on the spring, then into the blow, and comes back upright as she lands.
    // (A blow to her right is turned anticlockwise: the wand's tip comes up, ahead, onto the creature in front of her.)
    else if (hopMs >= 0) c.rotate(hopDir * (hopMs < HOP_MS.spring ? .1 : hopMs < HOP_MS.bound ? 0 : hopMs < HOP_MS.blow ? -.3 : -.3 * (1 - (hopMs - HOP_MS.blow) / (HOP_MS.land - HOP_MS.blow))));
    // On a wall: tipped over until her paws are on it (eased in on the push off the ground, through upright on a bound across).
    // (Her own wall pictures already lie onto the wall: a little more tilt, none on a bound across.)
    else if (wall || wallTilt) c.rotate(animated ? (wall && leapArc > .06 && leapArc < .94 ? 0 : -wallTilt * WALL_TILT_PAINTED) : art.benny.ready ? -wallTilt * WALL_TILT : wall ? (wall.side === 'left' ? -1.1 : 1.1) : 0);
    // Off a springboard: a whole somersault at the top of the bounce (not once a ground charge has started).
    else if (inAir(g) && g.airUntil === g.bounceUntil && !g.pound) { const k = (g.at - g.airFrom) / (g.airUntil - g.airFrom); c.rotate(lean + Math.PI * 2 * Math.min(1, Math.max(0, (k - .15) / .6))); }
    else c.rotate(turning ? lean * .4 : lean);
    if (!flat) c.scale(1 / Math.sqrt(squash), squash);
    // She blinks while she stumbles, and slower all through her invincibility after her first life lost (5 s).
    if (g.at < g.stumbleUntil ? Math.floor(now / 80) % 2 : invincible(g) && Math.floor(now / 140) % 2) c.globalAlpha = .45;
    // Painted: her pose for the moment (the wall pose leans onto a wall on her right, mirrored for the left one; the strike swings
    // her wand the way she moved), standing on her feet.
    // The lane strike's hop and the forward roll have their own painted poses (sheets of 13 Nov.): the blow drawn to her right,
    // mirrored for a strike to her left; the roll's four quarters, the wand going round with her, a little bounce on each.
    const turns = Math.max(1, Math.round((g.slideUntil - rollFrom) / ROLL_TURN)), rolled = flat ? Math.min(.999, (g.at - rollFrom) / (g.slideUntil - rollFrom)) * turns * 4 : 0;
    const roll = flat && art['benny-roll'].ready ? Math.floor(rolled) % 4 : -1;
    // Carried by Volant (1 Dec. 2026): his painting, holding her under her arms, in place of her and her wings.
    if (g.carry && guestArt.draw(c, 'invite-volant', GUEST_FRAMES.volant.carry[Math.floor(now / 110) % 2], 0, h / 2, guestSquare('invite-volant', 'volant', s / BENNY_SIZE * bennyDrawnHeight(BENNY_SIZE, PAINTED_BENNY)) * CARRY_SCALE)) { /* Volant has her */ }
    else if (powerActive(g, 'flight') && flying(c, g, now, s * PAINTED_BENNY, h / 2)) { /* her wings */ }
    // A ground charge striking the ground: the impact, wand planted, before she rolls on.
    else if (animated && now - poundAt < ANIM_MS.impact) paint(c, 'benny-actions', 'impact', 0, s / 2, s * PAINTED_BENNY);
    else if (hopMs >= 0 && art['benny-strike'].ready) {
      const frame = hopMs < HOP_MS.spring ? 'hop-1' : hopMs < HOP_MS.bound ? 'hop-2' : hopMs < HOP_MS.blow ? 'hop-3' : 'hop-4';
      paint(c, 'benny-strike', frame, 0, h / 2, s * PAINTED_BENNY, hopDir < 0);
    } else if (roll >= 0) {
      const quarter = rolled % 1, hopRoll = Math.sin(Math.PI * quarter) * .06 * s;
      // (Getting up she is nearly standing: drawn nearly at her running size, so that the run goes on without a jump in size.)
      paint(c, 'benny-roll', `roll-${roll + 1}`, 0, h * .45 - hopRoll, s * PAINTED_BENNY * (roll === 3 ? .95 : .8));
    } else if (art.benny.ready) {
      // On a wall she runs stride after stride (her running poses, tipped over onto the wall); bounding across to the other wall,
      // her jump.
      const leaping = !!wall && leapArc > .06 && leapArc < .94;
      const pose = flat ? 'roll' : wall ? (leaping ? 'jump' : Math.sin(stride) > 0 ? 'run-1' : 'run-2') : inAir(g) || powerActive(g, 'flight') ? 'jump' : swing && now - swing.at < POSE_MS.strike ? 'strike' : Math.sin(stride) > 0 ? 'run-1' : 'run-2';
      const mirror = pose === 'strike' && !wall && g.lane < g.laneFrom;
      // The wind-up of a strike, the landing and the fall have their own painted poses (sheet of 13 Nov.).
      // On the way down from a plain jump (after its top), her falling pose: ears up, paws reaching for the ground.
      const coming = inAir(g) && !wall && !g.pound && g.airUntil !== g.bounceUntil && !powerActive(g, 'flight') && g.airUntil > g.airFrom && (g.at - g.airFrom) / (g.airUntil - g.airFrom) > .62;
      const moves: string | null = g.fallFrom !== null || coming ? 'fall' : wall && g.at - (wall.since ?? g.at) < POSE_MS.push ? 'push' : swing && now - swing.at < POSE_MS.windup && !wall && !flat && !inAir(g) ? 'windup' : now - landedAt < landHold(g) && !wall && !flat && !inAir(g) ? 'land' : null;
      // Pushing off onto a wall she tips over towards it, into her wall-running lean.
      const own = animated ? animPose(g, now, wall, leaping, moves, pose) : null;
      if (own) paint(c, own.sheet, own.frame, 0, h / 2, s * PAINTED_BENNY, own.mirror);
      else if (moves) paint(c, 'benny-moves', moves, 0, h / 2, s * PAINTED_BENNY, mirror);
      else paint(c, 'benny', pose, 0, flat ? h * .45 : h / 2, s * PAINTED_BENNY * (flat ? .8 : 1), mirror);
    } else {
    if (!flat) {
      // Back paws, one up as the other pushes (tucked in the air).
      c.fillStyle = '#c4834a';
      for (const side of [-1, 1]) { const lift = grounded ? Math.max(0, Math.sin(stride + (side > 0 ? Math.PI : 0))) * .16 * s : .08 * s;
        c.beginPath(); c.ellipse(side * w * .26, h * .5 - lift, w * .14, h * .11, 0, 0, Math.PI * 2); c.fill(); }
      // The wand in her right paw: a rainbow star at its tip.
      const tip = {x: w * .62, y: -h * .2 + Math.sin(stride) * .05 * s};
      c.strokeStyle = '#8a5a2b'; c.lineWidth = Math.max(2, s * .06); c.beginPath(); c.moveTo(w * .36, h * .12); c.lineTo(tip.x, tip.y); c.stroke();
      c.fillStyle = `hsl(${(now / 6) % 360} 90% 65%)`; c.beginPath();
      for (let i = 0; i < 10; i++) { const r = (i % 2 ? .06 : .14) * s, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(tip.x + Math.cos(a) * r, tip.y + Math.sin(a) * r); }
      c.fill();
    }
    c.fillStyle = '#d99a5b'; c.beginPath(); c.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2); c.fill();
    if (!flat) {
      // Long ears, swept back by the wind and flopping with each stride. In a jump they trail low on the way up and fly up and
      // out on the way down; with the Dragon at her heels they lie flat back, a little shorter.
      const jump = inAir(g) && !wall && !powerActive(g, 'flight') && g.airUntil > g.airFrom ? Math.min(1, (g.at - g.airFrom) / (g.airUntil - g.airFrom)) : -1;
      const fly = jump < 0 ? 0 : jump < .5 ? -.12 * (1 - jump * 2) : .5 * (jump - .5) * 2, scared = dragonVisible(g) && !wall;
      for (const side of [-1, 1]) { const flop = side * (.18 + fly + (scared ? .35 : 0)) + Math.sin(stride + side) * (grounded ? .12 : .04);
        c.save(); c.translate(side * w * .2, -h * .38); c.rotate(flop); if (scared) c.scale(1, .8);
        c.fillStyle = '#d99a5b'; c.beginPath(); c.ellipse(0, -.28 * s, w * .11, .3 * s, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#f2b8a0'; c.beginPath(); c.ellipse(0, -.26 * s, w * .05, .22 * s, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
    } else { c.fillStyle = '#7d6a5a'; c.fillRect(-w * .28, -h / 2 - .2 * s, w * .14, .25 * s); c.fillRect(w * .14, -h / 2 - .2 * s, w * .14, .25 * s); }
    c.fillStyle = '#fff8ee'; c.beginPath(); c.arc(0, h * .3, w * .14, 0, Math.PI * 2); c.fill();
    }
    c.restore();
    // Her power's effects in front of her (30 Nov., instead of a coloured ring): the soap bubble, the dash's flames and embers, the
    // magnet's near sparks and its horseshoe.
    fx.front(c, view, now, frameDt);
    // Flying: a faint shadow far below her on the road, so that she reads as high over what she passes.
    if (powerActive(g, 'flight') && !wall) { const k = Math.min(1, Math.max(0, bennyHeight(g) - floorHeight(g)) / BENNY_RUN.flightHeight), ground = project(x, 0, floorHeight(g));
      c.globalAlpha = .1 * k; c.fillStyle = '#000'; c.beginPath(); c.ellipse(ground.x, ground.y, w * .4, s * .09, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; }
    if (!inAir(g) && !wall && !powerActive(g, 'flight')) { const k = 1 - hopUp / HOP_HEIGHT * .35; c.fillStyle = `rgba(0,0,0,${.18 * k})`; c.beginPath(); c.ellipse(p.x, project(x, 0, floorHeight(g)).y, w * .55 * k, s * .12 * k, 0, 0, Math.PI * 2); c.fill(); }
    // The shock wave: see shockDrawn.
    shockDrawn(c, g, now, x);
    // The wand's rainbow sweep for a moment after a strike.
    const sweepAt = swing ? swing.at + (swing.hop ? HOP_MS.bound : 0) : 0;
    // (16 Nov.: a crisp crescent, white at its heart, edged with the rainbow, sweeping the way she strikes, out beyond her ears so that
    // it never hides her; it grows from the wand's start to its end over the first half, then thins away.)
    if (swing && now >= sweepAt && now - sweepAt < 200) {
      const k = (now - sweepAt) / 200, d = swing.hop < 0 || (!swing.hop && g.lane < g.laneFrom) ? -1 : 1, cx = p.x, cy = p.y - h * .55, r0 = s * 1.02, r1 = s * 1.22;
      // From over her head down to her side, the way of the blow (mirrored for the left).
      const a0 = -Math.PI * .62, a1 = -Math.PI * .02, head = a0 + (a1 - a0) * Math.min(1, k * 2.2), tail = a0 + (a1 - a0) * Math.max(0, k * 1.6 - .6);
      const arc = (r: number, from: number, to: number, back = false) => { if (d > 0) c.arc(cx, cy, r, from, to, back); else c.arc(cx, cy, r, Math.PI - from, Math.PI - to, !back); };
      if (head > tail + .02) {
        c.save(); c.globalAlpha = 1 - k * k;
        const grad = c.createRadialGradient(cx, cy, r0, cx, cy, r1); grad.addColorStop(0, 'rgba(255,107,107,.9)'); grad.addColorStop(.2, 'rgba(255,230,107,.95)'); grad.addColorStop(.45, '#ffffff'); grad.addColorStop(.75, 'rgba(123,224,138,.9)'); grad.addColorStop(1, 'rgba(176,123,255,.85)');
        c.beginPath(); arc(r1, tail, head); arc(r0, head, tail, true); c.closePath(); c.fillStyle = grad; c.fill();
        c.strokeStyle = 'rgba(90,50,30,.55)'; c.lineWidth = 1.5; c.stroke(); c.restore();
      }
    }
    if (drop > 0) c.restore();
  }
  /** How long before the run's start its Dragon began rising from below (ms): she rises during the cave's last moment
   *  (BACK_LEAD_MS), so that a Dragon is always on screen as the flying one leaves; 0 when the cave was not played. */
  let backLead = 0;
  function dragon(c: CanvasRenderingContext2D, g: BennyRun): void {
    if (!dragonVisible(g)) return;
    // Behind Benny (between her and the camera), on her outer side, at the very bottom of the screen (the close camera: her head and wings rise into view, Benny stays in sight): she swoops in from below, then hovers.
    // (After a bump, for `dragonMs`; else from the start, on Benny's heels all along the calm start, dropping back and flying off
    // `calmDragonMs` past it, or `introMs` after the start when there is no calm start.)
    const bumped = g.lastBumpAt !== null && g.at - g.lastBumpAt < BENNY_RUN.dragonMs, lead = bumped ? 0 : backLead, at = g.at + lead;
    const since = bumped ? g.at - g.lastBumpAt! : g.at - g.startedAt + lead;
    const left = bumped ? BENNY_RUN.dragonMs - since : g.distance < g.calmTo ? Infinity : g.calmLeftAt !== null ? g.calmLeftAt + BENNY_RUN.calmDragonMs - g.at : BENNY_RUN.introMs - since;
    const out = Math.min(1, since / 450, Math.max(0, left / 450));
    const side = viewLane > (lanes - 1) / 2 ? -1 : 1, x = laneX(viewLane) + side * 1.7, ahead = -4 - (1 - out) * 3;
    const p = project(x, ahead, 1.1 + Math.sin(at / 260) * .15), size = .7 * p.s;
    c.save(); c.globalAlpha = out;
    // Painted: her flight seen from behind, wings up then down.
    if (art.dragon.ready) { paint(c, 'dragon', Math.floor(at / WING_BEAT) % 2 ? 'fly-2' : 'fly-1', p.x, p.y, size * 4.4); c.restore(); return; }
    c.fillStyle = '#b58ad1';
    for (const dir of [-1, 1]) { c.beginPath(); c.moveTo(p.x + dir * size * .6, p.y); c.lineTo(p.x + dir * size * 1.6, p.y - size * .8 * Math.abs(Math.sin(g.at / 120))); c.lineTo(p.x + dir * size * .3, p.y - size * .3); c.fill(); }
    // Seen from behind: a tail swinging below, the body, a row of spines, the head with two horns (shapes until her painting).
    const swing = Math.sin(g.at / 180) * size * .35;
    c.strokeStyle = '#9c2f3c'; c.lineWidth = size * .16; c.lineCap = 'round';
    c.beginPath(); c.moveTo(p.x, p.y + size * .4); c.quadraticCurveTo(p.x + swing, p.y + size * .9, p.x - swing * .6, p.y + size * 1.2); c.stroke(); c.lineCap = 'butt';
    c.fillStyle = '#9c2f3c'; c.beginPath(); c.ellipse(p.x, p.y, size * .7, size * .55, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#f4c430';
    for (const k of [-.25, .05, .35]) { const y = p.y + k * size; c.beginPath(); c.moveTo(p.x - size * .09, y); c.lineTo(p.x, y - size * .18); c.lineTo(p.x + size * .09, y); c.fill(); }
    const head = p.y - size * .62;
    c.fillStyle = '#f2e3c4'; for (const dir of [-1, 1]) { c.beginPath(); c.moveTo(p.x + dir * size * .18, head - size * .1); c.lineTo(p.x + dir * size * .42, head - size * .52); c.lineTo(p.x + dir * size * .3, head - size * .02); c.fill(); }
    c.fillStyle = '#b23a48'; c.beginPath(); c.ellipse(p.x, head, size * .38, size * .3, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  // ── The start in the Dragon's cave (bennyRunCave.ts: its timeline; bennyRunIdle.ts: Benny as in her enclosure; here only drawn):
  // the cave waits for a touch, without a time limit; then the Dragon wakes, roars and takes off after Benny, who bolts out of the
  // cave; the run takes over without a cut. Nothing is made while it is drawn (iPhone): the shot, the shake and the spots are kept
  // from frame to frame; no other full-screen canvas.
  /** The cave on screen: waiting for a touch (`at` null), or its chase under way since `at` (screen clock) with `played` of its cues
   *  played; null once the run has taken over (or when it is not played). */
  let cave: {at: number | null; played: number} | null = null;
  const shot = newCaveShot(), caveShake = {at: 0, ms: 1e6, px: 0};
  /** Where the hoard is on screen this frame (its foot, half its width), and the Dragon's head, nose and scale there (px per metre of
   *  her 4.5 m sitting height), for the dust, the « z » and the « ! ». */
  const spot = {x: 0, y: 0, wide: 0, dk: 0, headX: 0, headY: 0, noseX: 0, noseY: 0};
  /** Where the Dragon sits with the cave at rest (her feet, kept whole on screen) and her height sitting (px). */
  const seatAt = {x: 0, y: 0, high: 0};
  /** The last stride that puffed dust; the screen clock of Benny's last step in the cave. */
  let filmStride = -1, idleAt = 0;
  /** The cave's scale (screen px per picture px) at rest: it covers the screen with 16 px to spare (the shake), its way out on the
   *  run's vanishing point (HORIZON, in the middle). */
  const caveScale = () => { const P = CAVE.picture, E = CAVE.exit;
    return Math.max((width + 32) / P.width, (height * HORIZON + 16) / (E.y * P.height), (height * (1 - HORIZON) + 16) / ((1 - E.y) * P.height)); };
  /** A point of the cave's picture (shares of it) on screen, the cave grown `zoom` times about its way out. */
  const caveX = (fx: number, zoom = shot.zoom) => width / 2 + (fx - CAVE.exit.x) * CAVE.picture.width * caveScale() * zoom;
  const caveY = (fy: number, zoom = shot.zoom) => height * HORIZON + (fy - CAVE.exit.y) * CAVE.picture.height * caveScale() * zoom;
  /** A point seen with the cave at rest, grown with it about its way out. */
  const zoomX = (x: number) => width / 2 + (x - width / 2) * shot.zoom, zoomY = (y: number) => height * HORIZON + (y - height * HORIZON) * shot.zoom;
  /** The glints on the gold (shares of the picture), twinkling one after the other while she sleeps. */
  const GLINTS: readonly (readonly [number, number])[] = [[.55, .445], [.68, .47], [.83, .45], [.9, .5], [.61, .505], [.76, .525]];
  /** The way the player asked: reduced motion (Benny then only blinks, as in her enclosure). */
  const reducedMotion = () => !!still?.matches;
  /** The groundline of the run `ahead` m in front of Benny, `up` m high (px). */
  const groundY = (ahead: number, up: number) => height * HORIZON + (cameraHeight() + camUp - up) * scaleAt(ahead);
  /** Benny's spot in the run (her feet) this frame. */
  const filmBennyX = () => screenX(laneX(viewLane), 0);
  function placeSeat(): void {
    const high = height * CAVE.dragonHigh, image = lair.body.image, half = high * (image?.naturalWidth || 477) / (image?.naturalHeight || 449) / 2;
    seatAt.x = Math.min(width - half - 6, Math.max(half + 6, caveX(CAVE.hoard.x, 1))); seatAt.y = caveY(CAVE.hoard.top, 1); seatAt.high = high;
  }
  /** The cave's painting (grown about its way out and fading at the end of the chase), its glints, the rings of dust of the roar and
   *  the Dragon sitting on her hoard. */
  function caveBack(c: CanvasRenderingContext2D, now: number): void {
    const P = CAVE.picture, H = CAVE.hoard, k = caveScale() * shot.zoom, image = cavePicture.image;
    c.globalAlpha = shot.alpha;
    if (cavePicture.ready && image) c.drawImage(image, caveX(0), caveY(0), P.width * k, P.height * k);
    else { c.fillStyle = '#3a2a1c'; c.fillRect(-20, -20, width + 40, height + 40); }
    spot.x = caveX(H.x); spot.y = caveY(H.foot); spot.wide = (caveX(H.right) - caveX(H.left)) / 2;
    if (!shot.flying && cavePicture.ready) for (let i = 0; i < GLINTS.length; i++) {
      const p = (now / 1300 + i * .29) % 1, a = Math.sin(p * Math.PI); if (a < .05) continue;
      c.globalAlpha = shot.alpha * a * .9; sprite(c, 'eclats', i % 2 ? 'spark' : 'star', caveX(GLINTS[i][0]), caveY(GLINTS[i][1]), height * shot.zoom * (.022 + .016 * a), now / 700 + i);
    }
    // The rings of dust of the roar, spreading on the ground from the hoard.
    if (shot.ring >= 0) for (let i = 0; i < 2; i++) {
      const r = Math.min(1, Math.max(0, shot.ring * 1.3 - i * .3)); if (r <= 0 || r >= 1) continue;
      const rad = spot.wide * (.75 + r * 1.5); c.globalAlpha = shot.alpha * (1 - r) * .75; c.strokeStyle = '#efdcb4'; c.lineWidth = 9 * (1 - r) + 2;
      c.beginPath(); c.ellipse(spot.x, spot.y, rad, rad * .26, 0, 0, Math.PI * 2); c.stroke();
    }
    c.globalAlpha = shot.alpha; lairDragon(c); c.globalAlpha = 1;
  }
  /** The island's Dragon (her own paintings), sitting on her hoard turned to the path (mirrored), until she leaps up. */
  function lairDragon(c: CanvasRenderingContext2D): void {
    if (shot.flying) return;
    const body = lair[shot.mouthOpen && lair.mouth.ready ? 'mouth' : 'body'], image = body.image; if (!body.ready || !image) return;
    placeSeat();
    const iw = image.naturalWidth || 477, ih = image.naturalHeight || 449, x = zoomX(seatAt.x), y = zoomY(seatAt.y), high = seatAt.high * shot.zoom;
    const size = high / ih, sx = size * (1 + (1 - shot.breath) * .6), sy = size * shot.breath;
    c.save(); c.translate(x, y); c.scale(-sx, sy); c.translate(-iw / 2, -ih * .985);
    // Her wing behind her, turning about its root; her body; her eyelids while she sleeps.
    const wing = lair.wing.image;
    if (lair.wing.ready && wing) { c.save(); c.translate(LAIR.pivot.x, LAIR.pivot.y); c.rotate(shot.wing); c.translate(-LAIR.pivot.x, -LAIR.pivot.y); c.drawImage(wing, 0, 0, iw, ih); c.restore(); }
    c.drawImage(image, 0, 0, iw, ih);
    const lids = lair.lids.image;
    if (shot.eyesShut && !shot.mouthOpen && LAIR_LIDS && lair.lids.ready && lids) c.drawImage(lids, LAIR_LIDS.x, LAIR_LIDS.y, LAIR_LIDS.width, LAIR_LIDS.height);
    c.restore();
    // (Mirrored: a point (px, py) of her painting is at x - (px - iw / 2) * sx; her nose's tip is at (468, 165).)
    spot.headX = x - (385 - iw / 2) * sx; spot.headY = y + (8 - ih * .985) * sy;
    spot.noseX = x - (468 - iw / 2) * sx; spot.noseY = y + (165 - ih * .985) * sy; spot.dk = high / 4.5;
  }
  /** Flying (from her leap on): the run's Dragon seen from the front, wings spread, cross (« face »), over her hoard, her wing beat a
   *  little squash, leaning towards Benny; then up and over the camera, growing, and gone. */
  function faceDragon(c: CanvasRenderingContext2D): void {
    if (!shot.flying || shot.dragonAlpha <= 0 || !art.dragon.ready) return;
    placeSeat();
    const r = shot.rise, high = seatAt.high * shot.zoom, x0 = zoomX(seatAt.x), side = high * 1.25 * (1 + 1.5 * r * r);
    const x = x0 + (width / 2 - x0) * .45 * r, y = zoomY(seatAt.y) - high * (.5 + shot.up) - r * r * height * .95;
    // Her shadow on the hoard under her while she hovers.
    if (r < .2) { c.globalAlpha = .22 * shot.alpha * (1 - r * 5); c.fillStyle = '#000'; c.beginPath(); c.ellipse(x0, zoomY(seatAt.y), high * .35, high * .07, 0, 0, Math.PI * 2); c.fill(); }
    c.globalAlpha = shot.dragonAlpha;
    c.save(); c.translate(x, y); c.rotate(shot.lean); c.scale(1 + (1 - shot.squash) * .5, shot.squash);
    paint(c, 'dragon', 'face', 0, 0, side);
    c.restore(); c.globalAlpha = 1;
  }
  /** Benny in the cave: as in her enclosure while it waits, frozen ears up when the Dragon wakes (turned to her), then galloping off
   *  (the run's pictures from behind), from her spot in the cave to her place in the run. Never drawn in shapes. */
  function caveBenny(c: CanvasRenderingContext2D, g: BennyRun, now: number): void {
    const P = CAVE.benny, high = height * P.high, x0 = Number.isNaN(idle.x) ? width * P.x : idle.x, y0 = height * P.feet;
    if (shot.benny !== 'flee') { idle.draw(c, x0 + shot.tremble * high, y0, high, now, shot.benny === 'alert' ? 'ears-3' : undefined, shot.benny === 'alert' ? 1 : idle.facing); return; }
    // Her painted square in the run is this much bigger than her height there.
    const s = scaleAt(0), runSide = s * BENNY_SIZE * PAINTED_BENNY, square = runSide / (bennyMetres * s), m = shot.move;
    const x = x0 + (filmBennyX() - x0) * m, y = y0 + (groundY(0, 0) - y0) * m, side = high * square + (runSide - high * square) * m;
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(x, y, side * .24, side * .065, 0, 0, Math.PI * 2); c.fill();
    paint(c, 'benny-galop', shot.frame, x, y, side);
    // Galloping off: a puff of dust behind a paw every other stride (as in the run).
    const st = Math.floor(g.distance / 1.6);
    if (shot.speed > 3 && st !== filmStride && st % 2 === 0) dust(x + (st % 4 ? .25 : -.25) * s, y, side * .12, st % 4 ? 1 : -1, 1, 2.4);
    filmStride = st;
  }
  /** What stands in front of the cave's painting: the flying Dragon, then Benny. */
  function caveFront(c: CanvasRenderingContext2D, g: BennyRun, now: number): void { faceDragon(c); caveBenny(c, g, now); }
  const Z_FONT = "28px 'Lilita One', 'Trebuchet MS', system-ui";
  /** The « z » of her sleep, rising from her nose, and the « ! » over her head as she wakes (drawn over everything). */
  function caveMarks(c: CanvasRenderingContext2D, now: number): void {
    if (!lair.body.ready || spot.dk <= 0 || shot.flying) return;
    c.font = Z_FONT; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = '#3b2a1a'; c.lineWidth = 5;
    if (shot.snore > 0) for (let i = 0; i < 3; i++) {
      const p = (now / 2100 + i / 3) % 1, size = Math.max(16, (.5 + .8 * p) * spot.dk) / 28;
      c.globalAlpha = shot.snore * Math.min(1, p * 8) * (1 - p) ** .8; c.fillStyle = '#ffffff';
      c.save(); c.translate(spot.noseX - p * spot.dk * .8 - Math.sin(p * 5 + i) * spot.dk * .15, spot.noseY - p * spot.dk * 1.8); c.scale(size, size); c.strokeText('z', 0, 0); c.fillText('z', 0, 0); c.restore();
    }
    if (shot.alert > 0) {
      const pop = shot.alert < 1 ? shot.alert * 1.35 : 1, size = pop * spot.dk * .9 / 28;
      c.globalAlpha = Math.min(1, shot.alert * 1.5); c.fillStyle = '#ffd23a';
      c.save(); c.translate(spot.headX, spot.headY - spot.dk * .25); c.scale(size, size); c.strokeText('!', 0, 0); c.fillText('!', 0, 0); c.restore();
    }
    c.globalAlpha = 1;
  }
  /** The red veil at the screen's edges during the roar (its gradient made once for the screen's size). */
  let veilGrad: CanvasGradient | null = null, veilW = 0, veilH = 0;
  function veil(c: CanvasRenderingContext2D): void {
    if (shot.veil <= 0) return;
    if (!veilGrad || veilW !== width || veilH !== height) {
      veilW = width; veilH = height; veilGrad = c.createRadialGradient(width / 2, height / 2, Math.min(width, height) * .28, width / 2, height / 2, Math.max(width, height) * .7);
      veilGrad.addColorStop(0, 'rgba(190,20,25,0)'); veilGrad.addColorStop(1, 'rgba(190,20,25,1)');
    }
    c.globalAlpha = shot.veil * .55; c.fillStyle = veilGrad; c.fillRect(-20, -20, width + 40, height + 40); c.globalAlpha = 1;
  }
  /** Plays one moment of the chase, once: its sounds, dust and coins. */
  function cue(kind: ChaseCueKind): void {
    const P = CAVE.benny, bx = Number.isNaN(idle.x) ? width * P.x : idle.x, by = height * P.feet, b = height * P.high, k = spot.wide;
    switch (kind) {
      case 'eye': sound('dodge', .55); break;
      case 'roar':
        // The roar: the ground shakes, dust rises around the hoard and coins roll off it onto the path.
        sound('rumble', .6); sound('bump', .5); later(120, () => sound('shock', .6));
        pieces(spot.x - k * .7, spot.y - k * .12, ['gold-1', 'gold-2'], 9, 300, k * .14, {spread: .35, dir: -1, up: .25, fall: 1300, life: 900, spin: 10});
        pieces(spot.x + k * .5, spot.y - k * .12, ['gold-1', 'gold-2'], 5, 260, k * .13, {spread: .35, dir: 1, up: .25, fall: 1300, life: 800, spin: 10});
        dust(spot.x - k, spot.y, k * .55, -1, 2); dust(spot.x + k, spot.y, k * .55, 1, 2); break;
      case 'leap':
        // She leaps off her hoard: a burst of dust, the gold scattered.
        sound('shock', .8); sound('whoosh', .7); later(150, () => sound('rumble', .45)); later(400, () => sound('rumble', .4));
        pieces(spot.x, spot.y - k * .35, ['gold-1', 'gold-2', 'spark'], 14, 520, k * .14, {spread: .9, up: .5, fall: 1700, life: 800});
        pieces(spot.x, spot.y - k * .25, ['dust-big', 'dust-small'], 7, 240, k * .6, {spread: .7, up: .2, fall: -60, grow: 1, life: 700, spin: .8});
        break;
      case 'flee': sound('whoosh', 1.1); dust(bx - b * .2, by, b * .45, -1, 2); dust(bx + b * .2, by, b * .45, 1, 2); break;
      case 'lift': sound('whoosh', .65); sound('rumble', 1.1); break;
    }
  }
  /** Shows or hides what only the cave has (its one line at the top, its discreet cross) and hides the run's top bar meanwhile. */
  function caveShown(on: boolean): void {
    layer.classList.toggle('benny-run-in-cave', on); hide(prompt, !on); hide(leave, !on); prompt.classList.remove('benny-run-gone');
  }
  /** One frame of the cave: true while it is on screen (false once the run has taken over). */
  function caveFrame(now: number): boolean {
    const g = game, cv = cave; if (!g || !cv) return false;
    lastLoopAt = now; watchFrames(now);
    if (cv.at === null) {
      // Waiting, without a time limit: the Dragon asleep, Benny as in her enclosure. The rules stand still.
      const dt = Math.min(100, Math.max(0, now - idleAt)); idleAt = now;
      waitingShot(now, shot);
      idle.step(dt, reducedMotion(), width * CAVE.benny.path[0], width * CAVE.benny.path[1], height * CAVE.benny.high);
      const c = context, t0 = performance.now();
      if (c) { caveBack(c, now); caveFront(c, g, now); caveMarks(c, now); }
      drawMs = performance.now() - t0;
      return true;
    }
    const t = now - cv.at;
    if (t >= CHASE_MS) { relay(); return false; }
    caveShot(t, shot, now); g.distance = shot.distance; backLead = shot.back * BACK_LEAD_MS;
    while (cv.played < shot.cues) cue(CHASE_CUES[cv.played++].kind);
    if (shot.shake > 0) { caveShake.at = now; caveShake.px = shot.shake; shake = caveShake; } else if (shake === caveShake) shake = null;
    notices();
    const t0 = performance.now(); draw(now); drawMs = performance.now() - t0;
    return true;
  }
  /** The touch in the cave (not a gesture of the run): the Dragon spots Benny and the chase starts. */
  function chase(): void {
    if (!cave || cave.at !== null || !running || sideways()) return;
    cave.at = clock(); cave.played = 0; prompt.classList.add('benny-run-gone');
  }
  /** The run takes over where the chase ends: the same distance, lane, speed and gallop; its clock starts where it stood (the cave's
   *  time is not the run's), its Dragon on Benny's heels, the top bar fading in. Benny's atlas is let go at once (22 MB decoded). */
  function relay(): void {
    const g = game; if (!g || !cave) return;
    cave = null; caveShown(false); idle.release();
    caveShot(CHASE_MS, shot); g.distance = shot.distance; viewLane = g.lane; laneSpeed = 0; backLead = BACK_LEAD_MS;
    if (shake === caveShake) shake = null;
    slowLost += Math.max(0, gameTime() - g.at); lastLoopAt = clock();
    hud();
  }
  /** A number in the game's lettering: gold, outlined in dark brown. */
  function goldText(c: CanvasRenderingContext2D, text: string, x: number, y: number, px: number): void {
    c.font = `${px}px 'Lilita One', 'Trebuchet MS', system-ui`; c.lineWidth = Math.max(4, px * .2); c.strokeStyle = '#3b1f0c'; c.strokeText(text, x, y + px * .06); c.strokeText(text, x, y);
    const grad = c.createLinearGradient(0, y - px * .8, 0, y); grad.addColorStop(0, '#fffbe0'); grad.addColorStop(.45, '#ffe36b'); grad.addColorStop(1, '#f29a12');
    c.fillStyle = grad; c.fillText(text, x, y);
  }
  /** Where the coin counter of the top bar is, in the canvas's points. */
  function coinTarget(): {x: number; y: number} {
    const now = performance.now(); if (now - coinSpotAt < 500) return coinSpot;
    const a = coins.getBoundingClientRect(), b = canvas.getBoundingClientRect(); coinSpotAt = now;
    return coinSpot = a.width ? {x: a.left + 16 - b.left, y: a.top + a.height / 2 - b.top} : {x: width / 2, y: 40};
  }
  /** Benny's painted height (m) and a rabbit's square there, in pixels `s` per metre. */
  const bennyMetres = bennyDrawnHeight(BENNY_SIZE, PAINTED_BENNY);
  const guestSide = (q: {atlas: string; species: SpeciesId}, s: number) => guestSquare(q.atlas, q.species, bennyMetres) * s;
  const ease = (k: number) => 1 - (1 - Math.max(0, Math.min(1, k))) ** 2;
  const FEU_CROSS_MS = 650;
  /** Where a rabbit of the island is (m across, m ahead of Benny, m up), the picture it shows and whether it is mirrored, now; null
   *  when it is not on screen. The helpers wait beside the road on their side; Phoenix comes from behind over her, sets down where his
   *  feathers fall, turns to her and goes; Feu runs past her along the edge, then across the road where his flames light. */
  function guestPlace(g: BennyRun, q: RunGuest, now: number): {x: number; ahead: number; up: number; frame: string; mirror: boolean; alpha: number} | null {
    const d = q.side === 'left' ? -1 : 1, edge = (ahead: number) => d * (halfAt(g, ahead) + .5);
    if (q.camp === 'benny') {
      if (q.state === 'helped' && q.effect === 'carry') return null;
      const ahead = q.z - g.distance; if (ahead > FAR || ahead < NEAR + 1) return null;
      if (q.species === 'volant') return {x: edge(ahead), ahead, up: 1.3 + Math.sin(g.at / 260) * .15, frame: GUEST_FRAMES.volant.wait[Math.floor(now / 130) % 2], mirror: d > 0, alpha: 1};
      // (Once he has joined her, he is drawn running beside her: see escortDrawn.)
      if (q.state === 'helped') return null;
      return {x: edge(ahead), ahead, up: 0, frame: GUEST_FRAMES.dadi.wait[Math.floor(now / 520) % 2], mirror: d > 0, alpha: 1};
    }
    if (q.announcedAt === undefined || q.dropAt === undefined) return null;
    // Each attack (2 Dec. 2026: three, announced earlier): from where it was, the rabbit goes to where it strikes.
    const t = g.at - q.announcedAt, T = Math.max(1, q.dropAt - q.announcedAt), last = (q.attack ?? 1) >= BENNY_RUN.guestAttacks;
    const lanesX = (q.lanes ?? [1]).reduce((n, l) => n + laneX(l), 0) / (q.lanes?.length || 1);
    if (q.species === 'phoenix') {
      const fly = GUEST_FRAMES.phoenix.fly[Math.floor(now / 120) % 2], from = trapFrom ?? {x: edge(0), z: q.from - 4, up: 6.5};
      if (t < T) { const k = ease(t / T), z = from.z + (q.z - from.z) * k; return {x: from.x + (lanesX - from.x) * k, ahead: z - g.distance, up: from.up + (5 - from.up) * k, frame: fly, mirror: lanesX < from.x, alpha: 1}; }
      // Dropped: he turns to her over the road, ahead of her, and after his last attack goes away.
      const hold = Math.max(16, q.z - g.distance);
      if (!last || t < T + 1500) return {x: lanesX * (1 - ease((t - T) / 1500)), ahead: hold, up: 5, frame: GUEST_FRAMES.phoenix.turn[0], mirror: d > 0, alpha: 1};
      const u = (t - T - 1500) / 800; if (u >= 1) return null;
      return {x: 0, ahead: hold + 40 * u * u, up: 5 + 6 * u, frame: fly, mirror: false, alpha: 1 - u};
    }
    // Feu: runs along the edge he is on to the line, crosses the road as it lights, then the next attack from the other side.
    const run = GUEST_FRAMES.feu.run[Math.floor(now / 90) % 2], cross = GUEST_FRAMES.feu.cross[Math.floor(now / 90) % 2];
    const s = feuSide(q) === 'left' ? -1 : 1, rim = (ahead: number) => s * (halfAt(g, ahead) + .5), from = trapFrom ?? {x: rim(-5), z: q.from - 5, up: 0};
    if (t < T) { const k = ease(t / T), z = from.z + (q.z - from.z) * k, ahead = z - g.distance; return {x: from.x + (rim(ahead) - from.x) * Math.min(1, k * 2.5), ahead, up: 0, frame: run, mirror: s < 0, alpha: 1}; }
    const ahead = q.z - g.distance, u = (t - T) / FEU_CROSS_MS; if (u >= 1.4 || ahead < NEAR + 1) return null;
    return {x: rim(ahead) * (1 - 2 * Math.min(1, u)) - s * Math.max(0, u - 1) * 6, ahead, up: 0, frame: cross, mirror: s > 0, alpha: !last || u <= 1 ? 1 : 1 - (u - 1) / .4};
  }
  /** The side Feu runs on for his attack under way: his own side first, then the other one after each crossing. */
  const feuSide = (q: RunGuest): 'left' | 'right' => ((q.attack ?? 1) % 2 === 1) === (q.side === 'left') ? 'left' : 'right';
  /** Dadi running with Benny (2 Dec. 2026, evening: « Je veux que Dadi coure avec nous plutôt qu'il soit là juste sur le côté »): he
   *  comes running from behind and runs shoulder to shoulder with her, a little more than half a lane to her side (towards the middle
   *  of the road; on a wall, in the edge lane under her), hopping with his speaker held up; each wave of bass, his speaker throbs; at
   *  the end he drops back, waving to her. */
  function escortDrawn(c: CanvasRenderingContext2D, g: BennyRun, now: number): void {
    const d = g.escort, gone = leaving && now - leaving.at < ESCORT_LEAVE_MS ? (now - leaving.at) / ESCORT_LEAVE_MS : -1;
    if (!d && gone < 0) return;
    guestArt.load('invite-dadi');
    const step = laneX(1) - laneX(0), toward = g.lane >= lanes - 1 ? -1 : g.lane <= 0 ? 1 : -1;
    const toX = g.wall ? laneX(g.wall.side === 'left' ? 0 : lanes - 1) : laneX(g.lane) + toward * step * .62;
    escortX += (toX - escortX) * Math.min(1, frameDt * 6);
    const since = d ? g.at - d.since : 1e9, join = Math.min(1, since / 900);
    // (Level with her, a little behind: drawn at her size; at the end he drops back.)
    const ahead = gone >= 0 ? -.3 - 11 * gone * gone : -9 + 8.7 * ease(join), x = gone >= 0 ? leaving!.x : escortX;
    const hop = gone >= 0 ? 0 : Math.abs(Math.sin(now / 115)) * .35, pulse = waves.length ? Math.max(0, 1 - (now - waves[waves.length - 1].at) / 220) : 0;
    const p = project(x, ahead, hop), side = guestSquare('invite-dadi', 'dadi', bennyMetres) * p.s * (1 + .06 * pulse);
    c.fillStyle = 'rgba(40,20,10,.2)'; c.beginPath(); const g0 = project(x, ahead, 0); c.ellipse(g0.x, g0.y, side * .2, Math.max(1, side * .045), 0, 0, Math.PI * 2); c.fill();
    c.save(); c.globalAlpha = gone > .6 ? 1 - (gone - .6) / .4 : 1;
    c.translate(p.x, p.y); c.rotate(gone >= 0 ? 0 : Math.sin(now / 115) * .05); c.translate(-p.x, -p.y);
    guestArt.draw(c, 'invite-dadi', gone >= 0 ? GUEST_FRAMES.dadi.wait[1] : pulse > 0 ? GUEST_FRAMES.dadi.boom[0] : GUEST_FRAMES.dadi.run[Math.floor(now / 230) % 2], p.x, p.y, side, x > laneX(g.lane));
    c.restore();
  }
  const ESCORT_LEAVE_MS = 1400;
  /** The shock wave on the road (2 Dec. 2026): it opens as far as it strikes, from `shockBehind` m behind her to `shockReach` m ahead,
   *  across the whole road, drawn lying on the ground in perspective: a gold wash, a wide soft glow, a bright gold band with a white
   *  heart, a second thinner wave just behind it; a flash at her feet and short rays thrown out along the ground. */
  const SHOCK_MS = 650, SHOCK_POINTS = 44;
  function shockDrawn(c: CanvasRenderingContext2D, g: BennyRun, now: number, x: number): void {
    if (shock === null || now - shock >= SHOCK_MS) return;
    const t = now - shock, k = t / SHOCK_MS, feet = project(x, 0, floorHeight(g)), s0 = feet.s;
    const back = BENNY_RUN.shockBehind, front = BENNY_RUN.shockReach, mid = (front - back) / 2, rz = (front + back) / 2, rx = halfAt(g, 0) + .5;
    const ring = (r: number) => { c.beginPath();
      for (let i = 0; i <= SHOCK_POINTS; i++) { const a = i / SHOCK_POINTS * Math.PI * 2, q = project(x + Math.cos(a) * rx * r, mid + Math.sin(a) * rz * r - mid * (1 - r), floorHeight(g));
        if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); }
      c.closePath(); };
    const out = (u: number) => 1 - (1 - Math.max(0, Math.min(1, u))) ** 3;
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round';
    // The flash at her feet, and the rays along the ground.
    if (t < 200) { const f = 1 - t / 200, R = s0 * (1.2 + 1.6 * t / 200), grad = c.createRadialGradient(feet.x, feet.y, 0, feet.x, feet.y, R);
      grad.addColorStop(0, `rgba(255,250,225,${.95 * f})`); grad.addColorStop(.4, `rgba(255,214,110,${.6 * f})`); grad.addColorStop(1, 'rgba(255,170,60,0)');
      c.fillStyle = grad; c.beginPath(); c.ellipse(feet.x, feet.y, R, R * .55, 0, 0, Math.PI * 2); c.fill(); }
    if (t < 260) { const f = 1 - t / 260; c.strokeStyle = `rgba(255,236,170,${.85 * f})`; c.lineWidth = Math.max(1.5, s0 * .05);
      for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * Math.PI * 2, r0 = out(t / 260) * .35, r1 = r0 + .28;
        const p0 = project(x + Math.cos(a) * rx * r0, mid * r0 + Math.sin(a) * rz * r0, floorHeight(g)), p1 = project(x + Math.cos(a) * rx * r1, mid * r1 + Math.sin(a) * rz * r1, floorHeight(g));
        c.beginPath(); c.moveTo(p0.x, p0.y); c.lineTo(p1.x, p1.y); c.stroke(); } }
    // The main wave, then the second one 110 ms behind it.
    const r = out(k), fade = 1 - k;
    ring(r); c.fillStyle = `rgba(255,200,100,${.16 * fade})`; c.fill();
    c.strokeStyle = `rgba(255,170,70,${.32 * fade})`; c.lineWidth = s0 * (.55 * fade + .12); c.stroke();
    c.strokeStyle = `rgba(255,216,107,${.9 * fade})`; c.lineWidth = s0 * (.2 * fade + .05); c.stroke();
    c.strokeStyle = `rgba(255,255,245,${Math.sqrt(fade)})`; c.lineWidth = Math.max(1.5, s0 * .06 * fade); c.stroke();
    if (t > 110) { const k2 = (t - 110) / (SHOCK_MS - 110), r2 = out(k2) * .82;
      ring(r2); c.strokeStyle = `rgba(255,236,190,${.55 * (1 - k2)})`; c.lineWidth = Math.max(1.5, s0 * .1 * (1 - k2)); c.stroke(); }
    c.restore();
  }
  /** The rabbit of the island on the road, where it is (in front of Benny when `front`, else behind her), its atlas loaded the
   *  moment it is laid ahead; Dadi's wave of bass running along the road. */
  function guestDrawn(c: CanvasRenderingContext2D, g: BennyRun, now: number, front: boolean): void {
    const q = g.guest; if (q) guestArt.load(q.atlas);
    // Dadi's waves of bass: from his speaker, running ahead along the road as far as they strike, growing and fading.
    if (!front) { waves = waves.filter(w => now - w.at < GUEST_WAVE_MS * 1.3);
      for (const w of waves) for (const lag of [0, .18]) {
        const k = (now - w.at) / GUEST_WAVE_MS - lag; if (k < 0 || k > 1) continue;
        const ahead = (BENNY_RUN.guestWaveReach - 1) * k, p = project(w.x * (1 - k), ahead, 0), side = halfAt(g, ahead) * 2 * (.6 + .9 * k) / .56 * p.s;
        c.save(); c.globalAlpha = (1 - k) * (lag ? .5 : .9); guestArt.draw(c, 'invite-dadi', GUEST_FRAMES.dadi.wave[0], p.x, p.y + side * .2, side);
        // (Its ring on the road, glowing, so that the wave reads at a glance.)
        const r = halfAt(g, ahead) * (.7 + .6 * k) * p.s; c.strokeStyle = lag ? 'rgba(214,190,255,.8)' : 'rgba(255,255,255,.95)'; c.lineWidth = Math.max(2, p.s * (lag ? .12 : .22));
        c.shadowColor = 'rgba(170,120,255,.9)'; c.shadowBlur = 12; c.beginPath(); c.ellipse(p.x, p.y, r, r * .3, 0, 0, Math.PI * 2); c.stroke(); c.restore();
      } }
    if (!q) { if (!front) guestSpot = null; return; }
    const at = guestPlace(g, q, now); if (!at) { if (!front) guestSpot = null; return; }
    if ((at.ahead > 0) === front) return;
    const p = project(at.x, at.ahead, at.up), side = guestSide(q, p.s), seen = Math.min(1, (FAR - at.ahead) / 8) * (1 - hazeAt(Math.max(0, at.ahead)));
    if (at.up < .2) { c.fillStyle = `rgba(40,20,10,${(.22 * seen * at.alpha).toFixed(2)})`; c.beginPath(); c.ellipse(p.x, p.y, side * .22, Math.max(1, side * .05), 0, 0, Math.PI * 2); c.fill(); }
    c.save(); c.globalAlpha = seen * at.alpha; const drawn = guestArt.draw(c, q.atlas, at.frame, p.x, p.y, side, at.mirror); c.restore();
    guestSpot = drawn ? {x: p.x, y: p.y - side * .62} : null; guestLast = {x: at.x, z: g.distance + at.ahead, up: at.up};
  }
  /** The line of the rabbit that has just shown, in its bubble over it (2.5 s). */
  function guestBubble(c: CanvasRenderingContext2D, g: BennyRun): void {
    const q = g.guest; if (!q || q.arrivedAt === null || !guestSpot) return;
    const t = g.at - q.arrivedAt; if (t < 0 || t > GUEST_BUBBLE_MS) return;
    speechBubble(c, q.line, guestSpot.x, guestSpot.y, width, Math.min(1, t / 150, (GUEST_BUBBLE_MS - t) / 300));
  }
  /** Phoenix's feather and a lane's piece of Feu's flames: before they fall (or light) only their shadow, growing on the lane they
   *  will take; then the feather drops from the sky and burns, planted, and the flames flicker. Never drawn in shapes. */
  function guestTrap(c: CanvasRenderingContext2D, e: RunEntity, x: number, y: number, w: number, at: number): boolean {
    const s = w / (e.kind === 'feather' ? FEATHER_WIDE : FLAME_WIDE), drop = e.dropAt ?? at, told = attacks.get(drop), from = told?.at ?? drop - 1750;
    const atlas = e.kind === 'feather' ? 'invite-phoenix' : 'invite-feu';
    // (Feu's flames light as he crosses over their lane.)
    const across = told?.side === 'right' ? 2.2 - laneX(e.lane) : laneX(e.lane) + 2.2;
    const lit = e.kind === 'feather' ? at >= drop : at >= drop + FEU_CROSS_MS * Math.min(1, Math.max(0, across / 4.4));
    if (!lit) {
      const k = Math.max(0, Math.min(1, 1 - (drop - at) / Math.max(1, drop - from)));
      // Announced from afar (2 Dec. 2026): a ring of warning light throbbing on the lane it takes, under its growing shadow.
      const beat = .5 + .5 * Math.sin(at / 110);
      c.strokeStyle = `rgba(255,${e.kind === 'feather' ? 70 : 120},30,${(.45 + .45 * beat).toFixed(2)})`; c.lineWidth = Math.max(2, w * .05);
      c.beginPath(); c.ellipse(x, y, w * .48 * (.9 + .1 * beat), Math.max(2, w * .14), 0, 0, Math.PI * 2); c.stroke();
      c.fillStyle = e.kind === 'feather' ? `rgba(40,20,10,${(.12 + .3 * k).toFixed(2)})` : `rgba(255,110,30,${(.15 + .35 * k).toFixed(2)})`;
      c.beginPath(); c.ellipse(x, y, w * (e.kind === 'feather' ? .2 + .25 * k : .45), Math.max(1, w * (e.kind === 'feather' ? .06 + .05 * k : .08)), 0, 0, Math.PI * 2); c.fill(); return true;
    }
    if (e.kind === 'feather') {
      const u = Math.min(1, (at - drop) / 220), side = FEATHER_HIGH * s / FEATHER_SHARE;
      c.fillStyle = 'rgba(40,20,10,.35)'; c.beginPath(); c.ellipse(x, y, w * .4, Math.max(1, w * .1), 0, 0, Math.PI * 2); c.fill();
      guestArt.draw(c, atlas, GUEST_FRAMES.phoenix.feather[Math.floor(at / 140 + e.id) % 2], x, y - (1 - u) ** 2 * 6 * s, side); return true;
    }
    guestArt.draw(c, atlas, GUEST_FRAMES.feu.flame[Math.floor(at / 120 + e.lane) % 2], x, y + w * .04, w * 1.08 / FLAME_SHARE); return true;
  }
  function draw(now: number): void {
    const c = context, g = game; if (!c || !g) return;
    const dt = Math.min(.05, Math.max(0, (now - lastDrawAt) / 1000)); lastDrawAt = now;
    // The lanes under Benny now; the camera pulls back gently in a wide hall.
    frameDt = dt; if (shownLanes.size > 200) for (const id of shownLanes.keys()) if (!g.entities.some(e => e.id === id)) shownLanes.delete(id);
    lanes = g.lanes; viewLanes += (lanesDrawn(g, 8) - viewLanes) * Math.min(1, dt * 2.5);
    // Benny glides between lanes, and onto and off a wall (drawn just inside it), instead of jumping there.
    // (Her paws on the wall's face: she is drawn close against it, tipped over onto it.)
    const onWall = (wallX() - .45 - laneX(lanes - 1)) / LANE_WIDTH, target = g.wall ? (g.wall.side === 'left' ? -onWall : lanes - 1 + onWall) : g.overVoid ? (g.overVoid === 'left' ? -1 : lanes) : g.lane;
    // A spring: she is carried a little past her lane and settles; onto a wall, straight there (no swing through the wall).
    // (A bound from one wall to the other takes its time, so that she is seen flying across: about a third of a second.)
    // (Running out of the cave, she is in her lane.)
    if (cave) { viewLane = g.lane; laneSpeed = 0; }
    else if (g.wall || Math.abs(target - viewLane) > lanes) { viewLane += (target - viewLane) * Math.min(1, dt * (g.wall && Math.abs(target - viewLane) > 1.5 ? 9 : 24)); laneSpeed = 0; }
    else { for (let left = dt; left > 0; left -= 1 / 240) { const h = Math.min(left, 1 / 240); laneSpeed += ((target - viewLane) * GLIDE.pull - laneSpeed * GLIDE.damp) * h; viewLane += laneSpeed * h; } }
    // On a wall, she tips over onto it (eased).
    { const to = g.wall ? (g.wall.side === 'left' ? -1 : 1) : 0; wallTilt += (to - wallTilt) * Math.min(1, dt * 9); if (Math.abs(wallTilt) < .002 && !to) wallTilt = 0; }
    // The blow's pending effects.
    if (pending.length) { const due = pending.filter(e => e.at <= now); pending = pending.filter(e => e.at > now); for (const e of due) e.run(); }
    { const side = g.wall ? (g.wall.side === 'left' ? -1 : 1) : 0, toX = side ? laneX(side < 0 ? 0 : lanes - 1) * CAM_LANE : laneX(viewLane) * CAM_LANE, toUp = floorHeight(g) * .4 + (bouncing(g) ? (runHeight(g) - floorHeight(g)) * .45 : 0)
        // (Flying at 6 m the camera rises with her, as for a bounce, so that she stays well in sight in landscape.)
        + (powerActive(g, 'flight') ? (bennyHeight(g) - floorHeight(g)) * .55 : 0);
      bend = BEND * (Math.sin(g.distance / 150) + .55 * Math.sin(g.distance / 67 + 1.3)) / 1.55;
      camX += (toX - camX) * Math.min(1, dt * 7); camUp += (toUp - camUp) * Math.min(1, dt * 4); }
    // Crossing from one wall to the other: a bound through the air.
    leapArc = g.wall ? Math.min(1, Math.abs(target - viewLane) / (lanes - 1 + 2 * onWall)) : 0;
    // Her power for its effects; the bubble bursts when it goes (a bump it shielded her from, its end, another power).
    { const on = g.active && g.at < g.active.until ? g.active.power : null; view.power = on; view.since = g.at - powerFrom; view.left = on ? g.active!.until - g.at : 0;
      const bubble = on === 'bubble'; if (bubbleWas && !bubble && !ending) { fx.pop(now); sound('dodge', 1.6); } bubbleWas = bubble; }
    c.save();
    shakeX = 0; shakeY = 0;
    if (shake) { const k = (now - shake.at) / shake.ms; if (k >= 1) shake = null; else { const a = shake.px * (1 - k); shakeX = (Math.random() * 2 - 1) * a; shakeY = (Math.random() * 2 - 1) * a; c.translate(shakeX, shakeY); } }
    road(c, g, SETTING_COLOURS[g.setting]);
    if (decorReady()) weather(c, g, now);
    speedLines(c, g, now);
    if (cave && shot.streaks > 0) streakLines(c, now, shot.streaks * .55);
    if (!ending) fx.screen(c, view, now, width, height, height * HORIZON);
    platforms(c, g); ledges(c, g);
    wallCue(c, g, now);
    recordBanner(c, g);
    wind(c, g, now);
    const ahead = [...g.entities].sort((a, b) => b.z - a.z), arch = decorReady() ? gateNow(g) : null;
    // (The gate between two worlds stands among the things: those past it are drawn first.)
    for (const e of ahead) if (e.z - g.distance > 0 && (!arch || e.z >= arch.z)) thing(c, g, e);
    if (arch && arch.z - g.distance > 0) drawGate(c, g, arch);
    if (arch) for (const e of ahead) if (e.z - g.distance > 0 && e.z < arch.z) thing(c, g, e);
    // A creature struck melts away: its picture fades out where it was, over a short moment.
    ghosts = ghosts.filter(gh => now - gh.at < (GHOST_MS[gh.e.kind] ?? 240));
    // Carried on by the blow, it keeps its distance in front of Benny while it goes (drawn before her: it is ahead of her).
    // The creature that struck her, pouncing on her for a moment.
    pounces = pounces.filter(p => now - p.at < POUNCE_MS);
    for (const p of pounces) { const k = (now - p.at) / POUNCE_MS; c.save(); c.globalAlpha = Math.min(1, (1 - k) * 2.5); thing(c, g, {...p.e, z: g.distance + .9 - .5 * k}); c.restore(); }
    guestDrawn(c, g, now, false);
    for (const gh of ghosts) vanish(c, g, {...gh.e, z: g.distance + Math.max(GHOST_AHEAD, gh.ahead)}, Math.max(0, (now - gh.at) / (GHOST_MS[gh.e.kind] ?? 240)), gh.dir, now >= gh.at && now - gh.at < HIT_FLASH_MS ? 1 - (now - gh.at) / HIT_FLASH_MS : 0);
    // During the end scene, Benny and the Dragon are in the scene, not on the road.
    // Running out of the cave: its painting over the road, growing about its way out and fading (the dust and coins over it).
    if (cave) caveBack(c, now);
    // The painted pieces (shards, sparks, dust) fly where the blow lands, in front of her: drawn before Benny, they never hide her.
    bits = bits.filter(b => now - b.at < b.life);
    for (const b of bits) { if (!b.frame) continue; const t = (now - b.at) / 1000, k = (now - b.at) / b.life; c.globalAlpha = Math.min(1, (1 - k) / (b.fade ?? .4));
      sprite(c, b.sheet ?? 'eclats', b.frame, b.x + b.vx * t, b.y + b.vy * t + (b.fall ?? 0) / 2 * t * t, b.size * (1 + (b.grow ?? 0) * k), (b.turn ?? 0) + (b.spin ?? 0) * t); }
    c.globalAlpha = 1;
    // (Things she has just passed are drawn over her, nearer the camera; high over them, under her: a tall pillar passing beneath
    // her bounce no longer hides her.)
    const over = overAll(g);
    if (over) for (const e of ahead) if (e.z - g.distance <= 0) thing(c, g, e);
    splashesDrawn(c, g, now, false);
    if (cave) caveFront(c, g, now);
    else if (!ending) benny(c, g, now);
    if (!over) for (const e of ahead) if (e.z - g.distance <= 0) thing(c, g, e);
    guestDrawn(c, g, now, true);
    escortDrawn(c, g, now);
    // Fallen into a ford: the splash over her.
    splashesDrawn(c, g, now, true);
    c.globalAlpha = 1;
    // Under the gate: its pillars go by on both sides, then a flash of the new world's light.
    if (arch && arch.z - g.distance <= 0) drawGate(c, g, arch);
    if (!ending && (!cave || shot.back > 0)) dragon(c, g);
    if (!ending) fallCatch(c, g, now);
    // Shards and sparkles.
    // Impact rings: a white circle that opens and fades where a strike lands.
    streaks = streaks.filter(s => now - s.at < STREAK_MS);
    for (const s of streaks) { if (now < s.at) continue; const k = (now - s.at) / STREAK_MS, grad = c.createLinearGradient(s.x0, s.y0, s.x1, s.y1);
      grad.addColorStop(0, 'rgba(255,255,255,0)'); grad.addColorStop(.35, `rgba(255,179,200,${.8 * (1 - k)})`); grad.addColorStop(.7, `rgba(231,209,255,${.9 * (1 - k)})`); grad.addColorStop(1, `rgba(255,255,255,${1 - k})`);
      c.strokeStyle = grad; c.lineCap = 'round'; c.lineWidth = 9 * (1 - k) + 2; c.beginPath(); c.moveTo(s.x0 + (s.x1 - s.x0) * k * .6, s.y0 + (s.y1 - s.y0) * k * .6); c.lineTo(s.x1, s.y1); c.stroke(); c.lineCap = 'butt'; }
    rings = rings.filter(r => now - r.at < 260);
    for (const r of rings) { const k = (now - r.at) / 260; c.strokeStyle = r.ground ? `rgba(120,235,255,${.9 * (1 - k)})` : `rgba(255,255,255,${.9 * (1 - k)})`; c.lineWidth = 6 * (1 - k) + 1; c.beginPath();
      if (r.ground) c.ellipse(r.x, r.y, r.size * (.5 + k), r.size * (.5 + k) * .32, 0, 0, Math.PI * 2); else c.arc(r.x, r.y, r.size * (.4 + k), 0, Math.PI * 2); c.stroke(); }
    bits = bits.filter(b => now - b.at < b.life);
    for (const b of bits) { if (b.frame) continue; const t = (now - b.at) / 1000, k = (now - b.at) / b.life;
      c.globalAlpha = 1 - k; c.fillStyle = b.colour || '#fff';
      c.fillRect(b.x + b.vx * t - b.size / 2, b.y + b.vy * t + 900 * t * t - b.size / 2, b.size, b.size); }
    c.globalAlpha = 1;
    // The powers' embers, droplets, sparks and rings.
    fx.particles(c, now);
    if (!cave && !ending) guestBubble(c, g);
    c.restore();
    // Through the gate: the new world's light washes over the screen and fades.
    if (now - settingSince < GATE_FLASH) { const k = 1 - (now - settingSince) / GATE_FLASH, tone = SKY_FOOT[g.setting];
      c.fillStyle = `rgba(${g.setting === 'grotte' ? '255,236,190' : tone},${(.55 * k * k).toFixed(3)})`; c.fillRect(0, 0, width, height); }
    // A bump: the screen's edges flush red for a moment.
    if (hurtAt !== null && now - hurtAt < 400) {
      const k = 1 - (now - hurtAt) / 400, grad = c.createRadialGradient(width / 2, height / 2, Math.min(width, height) * .3, width / 2, height / 2, Math.max(width, height) * .7);
      grad.addColorStop(0, 'rgba(200,40,40,0)'); grad.addColorStop(1, `rgba(200,40,40,${.45 * k})`); c.fillStyle = grad; c.fillRect(0, 0, width, height);
    }
    if (cave) { veil(c); caveMarks(c, now); }
    flashes = flashes.filter(f => now - f.at < FLASH_MS);
    // Points spring out gold and outlined (a strike's bigger), jump, then float up and fade.
    c.textAlign = 'center'; c.lineJoin = 'round';
    for (const f of flashes) {
      const age = now - f.at, size = f.big ? 44 : 30, pop = age < 90 ? .45 + .95 * age / 90 : age < 210 ? 1.4 - .4 * (age - 90) / 120 : 1;
      const y = height * (f.big ? .62 : .52) - Math.sin(Math.min(1, age / 210) * Math.PI) * 22 - Math.max(0, age - 210) * .08 - (f.row ?? 0) * 46, px = Math.round(size * pop);
      c.globalAlpha = age > FLASH_MS * .7 ? Math.max(0, 1 - (age - FLASH_MS * .7) / (FLASH_MS * .3)) : 1;
      goldText(c, f.text, f.x, y, px);
    }
    c.globalAlpha = 1;
    // The coins picked up fly to the counter in the top bar; a series is tallied under it.
    coinFlights = coinFlights.filter(f => now - f.at < COIN_FLIGHT);
    const to = coinTarget();
    for (const f of coinFlights) { const k = (now - f.at) / COIN_FLIGHT, e = k * k, x = f.x + (to.x - f.x) * e, y = f.y + (to.y - f.y) * e - Math.sin(k * Math.PI) * 60, r = 14 - 5 * k;
      // (The painted coin, spinning quicker as it flies to the counter.)
      if (fitted(c, 'pieces', coinFrame(now * 2, f.at), x, y + r, r * 2)) continue;
      c.fillStyle = '#3b2414'; c.beginPath(); c.arc(x, y, r + 1.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#f4c430'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff6c8'; c.beginPath(); c.arc(x - r * .3, y - r * .3, r * .32, 0, Math.PI * 2); c.fill(); }
    if (tally.count > 1 && now - tally.last < TALLY_MS) { c.globalAlpha = Math.min(1, (TALLY_MS - (now - tally.last)) / 200); goldText(c, `+${tally.count}`, to.x, to.y + 40 + Math.max(0, 1 - (now - tally.last) / 120) * -6, 24); c.globalAlpha = 1; }
    c.globalAlpha = 1;
  }
  /** The tutorial's advice, one per step (tutoiement). */
  const COACH: Record<TutorialStep, string> = {
    pot: 'Un pot à côté de toi : glisse vers lui pour le frapper avec ton bâton !',
    jump: 'Une barrière : glisse vers le haut pour sauter !',
    roll: 'Une poutre : glisse vers le bas pour passer dessous en roulade !',
    front: 'Un coffre glouton droit devant : roule dedans pour le frapper ; il faut deux coups !',
    flyer: 'Un petit monstre volant : glisse vers lui pour le frapper !',
    wall: 'Des piliers partout : glisse vers le mur pour courir dessus !',
  };
  function showCoach(step: TutorialStep | null, again = false): void {
    if (!step) { tips.hold(null, clock()); tip('Bravo ! Maintenant, cours aussi loin que tu peux !', true); return; }
    tips.hold((again ? 'Encore une fois ! ' : '') + COACH[step], clock()); notices();
  }
  /** Where a thing is drawn on screen now (for the shards). */
  const screenOf = (g: BennyRun, e: RunEntity) => { const n = lanesAt(g, e.z), ahead = e.z - g.distance, x = e.lane < 0 ? -wallXAt(g, ahead) + .4 : e.lane > n - 1 ? wallXAt(g, ahead) - .4 : (e.lane - (n - 1) / 2) * LANE_WIDTH;
    return project(x, Math.max(.3, e.z - g.distance), e.kind === 'flyer' ? BENNY_RUN.flyerHeight + .5 : .5); };
  function react(): void {
    const g = game; if (!g) return;
    for (const event of takeRunEvents(g)) switch (event.type) {
      case 'strike': {
        if (event.by === 'spin') { word('Coup tournoyant !'); slowMo(260); }
        if (event.by === 'kick' && event.entity.kind === 'chest') { word('Coup de pied !'); slowMo(120); }
        // A chest struck the first time is still on the road (thrown): only its last strike leaves it broken open.
        // A lane change strikes with a hop (to the side she moved to): the blow lands a moment later.
        if (event.by === 'bass') { if (event.entity.kind !== 'pot') ghosts.push({e: {...event.entity}, at: clock(), ahead: event.entity.z - g.distance, dir: event.entity.id % 2 ? 1 : -1}); const p = screenOf(g, event.entity); if (event.entity.kind === 'pot') { if (!pieces(p.x, p.y - p.s * .5, ['pot-1', 'pot-2', 'pot-3', 'pot-4'], 6, 520, Math.max(18, p.s * .75), {spread: .5, up: .5})) burst(p.x, p.y, ['#c96b3a', '#e08a52', '#8a4a26'], 14, 300); } else impactStar(p.x, p.y - p.s * .55, p.s); flashes.push({at: clock(), text: `+${event.points}`, x: p.x, big: false}); break; }
        const hopping = (event.by === 'lane' || event.by === 'far' || event.by === 'spin') && !g.wall && !inAir(g) && !sliding(g);
        if (hopping && !(swing?.hop && clock() - swing.at < HOP_MS.bound)) swing = {at: clock(), lane: g.lane, hop: Math.sign(g.lane - g.laneFrom) || 1};
        // The long blow, into the lane after hers: she lunges much further over, towards it, before she settles in her lane.
        if (event.by === 'far' && swing) swing.far = true;
        else if (!hopping) swing = {at: clock(), lane: g.lane, hop: 0};
        const delay = hopping && swing ? Math.max(0, swing.at + HOP_MS.bound - clock()) : 0;
        if (event.entity.kind !== 'pot' && g.entities.every(o => o.id !== event.entity.id)) ghosts.push({e: {...event.entity}, at: clock() + delay, ahead: event.entity.z - g.distance, dir: Math.sign(event.entity.lane - g.laneFrom) || swing?.hop || (event.entity.id % 2 ? 1 : -1)});
        // Three things or more broken in one roll: it is said.
        if (event.roll && event.roll >= 3) word(`Roulade en chaîne ×${event.roll} !`);
        const p = screenOf(g, event.entity);
        // Struck from afar (more than a few metres ahead): the streak of the wand reaching it.
        if (event.by !== 'shock' && event.by !== 'chest' && event.entity.z - g.distance > STREAK_FROM) { const b = project(laneX(viewLane), .3, bennyHeight(g) + .6); streaks.push({x0: b.x, y0: b.y, x1: p.x, y1: p.y - p.s * .4, at: clock() + delay}); }
        later(delay, () => {
        // The chest's first blow pays nothing yet (it is thrown on): « Bam ! » rather than « +0 ».
        // Two blows at once (a chest knocked then broken, a double strike): the second rises above the first instead of over it.
        // (The shock wave's strikes write no « Bam ! » and open no ring of their own: the wave itself shows them, 2 Dec. 2026.)
        if (event.points || event.by !== 'shock') { const t = clock(), row = flashes.filter(f => f.big && t - f.at < 300).length;
          flashes.push({at: t, text: event.points ? `+${event.points}` : 'Bam !', x: (p.x + width / 2) / 2, big: true, row}); }
        // A glowing ring opens on the ground under Benny with each strike.
        if (event.by !== 'shock') { const b = project(laneX(viewLane), 0, bennyHeight(g)); rings.push({x: b.x, y: b.y, at: clock(), size: b.s * 1.2, ground: true}); }
        // Each strike of a combo a semitone higher (up to an octave); a new multiplier is announced.
        const pitch = 2 ** (Math.min(12, event.combo - 1) / 12);
        // The pot bursts into painted shards (its gold ones for a golden pot) and a puff of dust; a creature struck, a star of
        // impact and the wand's sparks (16 Nov.). The coloured dots only while the paintings have not loaded.
        const piece = Math.max(18, p.s * .75), away = Math.sign(event.entity.lane - g.laneFrom);
        if (event.entity.gold) { pieces(p.x, p.y - p.s * .5, ['gold-1', 'gold-2', 'spark'], 9, 560, piece, {dir: away, spread: .4, up: .5}); burst(p.x, p.y, ['#fff3a0', '#f4c430', '#ffffff'], 12, 380); word('Pot doré !'); }
        if (event.entity.kind === 'pot') {
          if (!event.entity.gold && !pieces(p.x, p.y - p.s * .5, ['pot-1', 'pot-2', 'pot-3', 'pot-4'], 8, 560, piece, {dir: away, spread: .4, up: .5})) burst(p.x, p.y, ['#c96b3a', '#e08a52', '#8a4a26', '#a8542a', '#f4c430'], 22, 320);
          if (!pieces(p.x + away * p.s * .3, p.y + p.s * .4, ['dust-big', 'dust-small'], 2, 60, piece * 1.1, {fall: -60, grow: .7, life: 480, spread: .45, spin: 1, fade: .8})) burst(p.x, p.y, ['rgba(220,180,140,.8)'], 6, 90);
          sound('pot', pitch);
        }
        else { if (!impactStar(p.x, p.y - p.s * .55, p.s)) burst(p.x, p.y, ['#fff', '#e7d1ff', '#ffb3c8', '#ffe36b'], 12, 220);
          pieces(p.x, p.y - p.s * .55, ['spark'], 5, 330, Math.max(12, p.s * .35), {fall: 300, life: 380, spread: 1, spin: 6, dir: away}); sound('strike', pitch); }
        // A creature lands harder than a pot: a longer freeze, a bigger ring.
        rings.push({x: p.x, y: p.y - p.s * .4, at: clock(), size: p.s * (event.entity.kind === 'pot' ? .9 : 1.4)});
        // A shock wave's strikes ring and score but neither freeze nor shake the run.
        if (event.by !== 'shock') { shakeFor('strike'); if (event.entity.kind !== 'pot') hitStop(); }
        }); break;
      }
      case 'crash': { if (event.entity.kind === 'chest') ghosts.push({e: {...event.entity}, at: clock(), ahead: event.entity.z - g.distance}); const p = screenOf(g, event.entity); if (!pieces(p.x, p.y - p.s * .3, ['wood', 'wood', 'spark'], 6, 380, Math.max(14, p.s * .5))) burst(p.x, p.y, ['#c96b3a', '#8a4a26'], 8, 180); sound('pot'); break; }
      case 'coin': { const t = clock(); tally = t - tally.last < TALLY_GAP ? {count: tally.count + 1, last: t} : {count: 1, last: t};
        if (coinFlights.length < COIN_FLIGHTS) { const b = project(laneX(viewLane), .6, bennyHeight(g) + .8); coinFlights.push({at: t, x: b.x, y: b.y}); } }
        if (clock() - lastCoinSound > 60) { coinRun = clock() - lastCoinSound < 450 ? Math.min(12, coinRun + 1) : 0; lastCoinSound = clock(); sound('coin', 2 ** (coinRun / 24)); } break;
      case 'bump': cleared.set(event.entity.cart ? 'cart' : event.entity.kind, 0); hurtAt = clock(); shakeFor('bump'); sound('bump');
        // A creature that struck her: it pounces on her, a star where it lands; the first one of a run that got her in passing says why.
        if (FOES.has(event.entity.kind)) {
          pounces.push({e: {...event.entity}, at: clock()});
          const b = project(laneX(viewLane), .6, bennyHeight(g) + .9); pieces(b.x, b.y, ['star'], 1, 40, Math.max(40, b.s * 1.2), {life: 320, grow: .6, fade: .5});
          if (event.entity.lane !== g.lane && saidPounce !== g) { saidPounce = g; tip('Aïe ! Un ennemi à côté de toi t’attaque si tu passes sans le frapper. Change de voie vers lui pour le frapper !', true); }
        }
        break;
      // (The bubble bursts on her as it goes: see draw.)
      case 'shield': word('La bulle te protège !'); sound('power'); break;
      case 'spared': sound('power'); break;
      case 'power': { word(`${POWER_NAMES[event.power]} !`); sound('power'); powerFrom = g.at; fx.start(event.power, view, clock());
        // The dash sets off with a blast: a puff of dust on both sides, a light shake, a whoosh.
        if (event.power === 'dash') { const ground = project(laneX(viewLane), 0, floorHeight(g)); dust(ground.x, ground.y, ground.s * .7, -1, 2); dust(ground.x, ground.y, ground.s * .7, 1, 2); shakeFor('power'); sound('whoosh', 1.15); }
        break; }
      case 'frenzy': powerFrom = g.at; fx.start('magnet', view, clock());
        word('Frénésie !', WORD.big, 'Les pièces viennent à toi'); burst(width / 2, height * .62, ['#ffe36b', '#ffb3c8', '#e7d1ff', '#fff'], 24, 360); sound('power', 1.25); shakeFor('strike'); break;
      case 'heart': word('+1 Cœur !'); burst(width / 2, height * .7, ['#ff4d6d', '#ffd1dc', '#fff'], 14, 240); sound('power', 1.5); break;
      case 'wallStart': sound('wall', event.side === 'left' ? .94 : 1.06); break;
      case 'cleared': { const k = event.entity.cart ? 'cart' : event.entity.kind; cleared.set(k, (cleared.get(k) ?? 0) + 1); }
        // (The first three dodges of a run are named, lot 2.7: the player learns what jumping or rolling past a thing does.)
        if (event.points && g.dodges <= 3) word('Esquive !');
        if (event.points) { const p = screenOf(g, event.entity); flashes.push({at: clock(), text: `+${event.points}`, x: p.x}); if (!pieces(p.x, p.y - 10, ['spark'], 3, 160, Math.max(12, p.s * .3), {fall: 200, life: 380, spread: 1, spin: 4})) burst(p.x, p.y - 10, ['#fff', '#ffe66b'], 6, 160); sound('dodge', .95 + Math.random() * .1); }
        break;
      case 'wallEnd': flashes.push({at: clock(), text: `Mur +${event.points}`, x: width / 2}); if (event.trail) { word('Traînée parfaite !', WORD.cheer, `${event.trail} pièces`); sound('power', 1.1); } break;
      case 'wallLeap': flashes.push({at: clock(), text: `Saut de mur +${event.points}`, x: width / 2}); sound('wall', 1 + .06 * Math.min(6, event.chain - 1));
        shakeFor('strike'); break;
      // Her fall's ending is asked for now, 0.7 s before she is caught.
      case 'fall': word(splashed === g.at ? 'Plouf ! Dans l’eau !' : 'Oh non, un trou !', WORD.big); sound('bump', .7); endingArt.load(g.fellInto === 'water' ? 'eau' : 'chute'); break;
      // A hay bale burst into straw by her dash or her bubble: the painted burst, straws and dust thrown out.
      case 'burst': { const p = screenOf(g, event.entity), size = Math.max(40, p.s * 2.4);
        if (pieces(p.x, p.y - p.s * .4, ['burst'], 1, 30, size, {sheet: 'foin', fall: 0, grow: .45, life: 520, spin: .6, spread: .1, up: 0, fade: .6})) {
          pieces(p.x, p.y - p.s * .3, ['dust'], 4, 260, size * .45, {sheet: 'foin', fall: -30, grow: .7, life: 560, spin: 1.5, spread: .6, up: .2, fade: .8}); }
        else burst(p.x, p.y, ['#f2c84b', '#e0a52e', '#fff1b8'], 14, 260);
        sound('pot', .7); break; }
      // Into the water of a ford: a splash where she fell in.
      case 'splash': splashed = g.at; splashes.push({lane: event.lane, z: event.z, at: clock(), big: true}); if (splashes.length > 8) splashes.shift(); break;
      case 'saved': word('Ouf, de justesse !'); break;
      // Out over the void in a jump: back onto the road before landing!
      case 'overVoid': tip('Au-dessus du vide : reviens sur la piste !', true); sound('jump', .8); break;
      // The shock wave (2 Dec. 2026, owner: « Je ne veux pas que ce soit marqué sur l'écran [...] je veux un vrai visuel »): no word,
      // a flash and a star at her feet, stones, sparks and dust thrown out, then dust raised all along the ring as it opens; a shake
      // but no slow motion (it must not slow the run down).
      case 'shockwave': {
        shock = clock(); sound('shock'); later(60, () => sound('rumble', .55)); shakeFor('shock');
        const fx0 = view.x, fy = view.feet, k = Math.max(20, view.s);
        impactStar(fx0, fy - k * .25, k * 1.6);
        pieces(fx0, fy - k * .1, ['stone', 'stone', 'wood'], 12, 620, k * .16, {spread: .95, up: .55, fall: 1900, life: 760, spin: 12});
        pieces(fx0, fy - k * .2, ['spark', 'star'], 10, 760, k * .12, {spread: 1, up: .35, fall: 900, life: 480});
        for (const d of [-1, 1]) dust(fx0 + d * k * .3, fy, k * .9, d, 4);
        // (The dust the ring raises as it goes: out on both sides of the road, then far ahead.)
        later(110, () => { const g2 = game; if (!g2) return; const a = project(-halfAt(g2, 1.5) * .75, 1.5, 0), b = project(halfAt(g2, 1.5) * .75, 1.5, 0);
          dust(a.x, a.y, a.s * .95, -1, 3); dust(b.x, b.y, b.s * .95, 1, 3); });
        later(260, () => { const g2 = game; if (!g2) return; for (const d of [-1, 0, 1]) { const q = project(d * halfAt(g2, BENNY_RUN.shockReach) * .7, BENNY_RUN.shockReach * .9, 0);
          dust(q.x, q.y, q.s * 1.1, d || (Math.random() < .5 ? -1 : 1), 2, 1.3); } });
        break;
      }
      case 'challenge':
        if (event.points === undefined) tip(`Défi : ${CHALLENGE_TEXT[event.kind](event.goal)}`);
        else { word('Défi réussi !', WORD.big, `+${event.points}`); sound('power'); burst(width / 2, height * .3, ['#7be08a', '#ffe66b', '#fff'], 24, 360); }
        break;
      case 'gust':
        if (event.warn) { word(event.dir > 0 ? 'Coup de vent → !' : '← Coup de vent !', WORD.big); sound('whoosh'); }
        else { gustAt = {at: clock(), dir: event.dir}; if (event.pushed) { sound('whoosh', 1.3); shakeFor('strike'); } }
        break;
      case 'geyser': { geysersUp.set(event.entity.id, clock()); const p = screenOf(g, event.entity); burst(p.x, p.y, ['#ff6a1a', '#ffb03a', '#ffe36b'], 8, 220);
        if (Math.abs(event.entity.lane - g.lane) <= 1) sound('sizzle', .9 + Math.random() * .2); break; }
      case 'rockfall': { rocksDown.set(event.entity.id, clock()); { const p = screenOf(g, event.entity); if (!(pieces(p.x, p.y, ['stone'], 5, 260, Math.max(10, p.s * .3)) && dust(p.x, p.y + p.s * .4, p.s * .9, -1, 1) && dust(p.x, p.y + p.s * .4, p.s * .9, 1, 1))) burst(p.x, p.y, ['#6f6258', '#8d8075', '#4a3f37'], 6, 160); }
        if (event.entity.lane === g.lane || Math.abs(event.entity.lane - g.lane) === 1) { sound('rumble'); shakeFor('strike'); } break; }
      case 'crumble': { const n = lanesAt(g, event.pit.from), x = (event.pit.lane - (n - 1) / 2) * LANE_WIDTH, p = project(x, event.pit.from - g.distance + 1, 0);
        if (!(pieces(p.x, p.y, ['stone'], 6, 240, Math.max(10, p.s * .3)) && dust(p.x, p.y, p.s * .8, 1, 1))) burst(p.x, p.y, ['#5a3d22', '#8a6440', '#3a2a1c'], 10, 200); if (event.pit.from - g.distance < 30) sound('rumble', 1.3); break; }
      case 'platformUp': sound('jump', 1.2); break;
      case 'blocked':
        if (!event.side) { sound('bump', .8); tip('Trop haut : monte les marches !', true); break; }
        // Against a wall she cannot run on: a little bounce off it, towards it then back.
        sound('bump', .6); laneSpeed += (event.side === 'left' ? -1 : 1) * 3.2;
        if (!saidBlocked) { saidBlocked = true; tip('Pas sur ce mur ni sur la barrière : cours sur les murs bleu clair !'); }
        break;
      case 'lanes':
        viewLane += event.shift;
        if (event.shift > 0) tip('La salle s’élargit : cinq couloirs !');
        break;
      case 'close': flashes.push({at: clock(), text: `De justesse ! +${event.points}`, x: width / 2}); sound('dodge', 1.3); break;
      case 'km': milestone = event.km * 1000; word(`${event.km} km !`, WORD.big, `+${event.points}`); sound('power', 1.15); break;
      case 'bounce': { sound('jump', 1.4); shakeFor('strike'); const ground = project(laneX(viewLane), .5, 0); if (!(dust(ground.x, ground.y, ground.s * .8, -1, 1) && dust(ground.x, ground.y, ground.s * .8, 1, 1))) burst(ground.x, ground.y, ['#7be08a', '#4fb06a', '#fff'], 10, 200);
        flashes.push({at: clock(), text: 'Boing !', x: width / 2}); break; }
      case 'series': word(`Série de ${event.length} !`, WORD.cheer, `+${event.points}`); sound('power', 1.05); break;
      case 'landing': word('Atterrissage en douceur !'); sound('land'); break;
      case 'faster': if (event.pace === 1) tip('Vitesse de croisière… et ça accélère encore !'); else word('Plus vite !', WORD.big, `Allure ${event.pace}`); sound('power', 1.3); break;
      case 'setting': word(SETTING_NAMES[event.setting], WORD.big); settingBefore = shownSetting; shownSetting = event.setting; settingSince = clock(); break;
      case 'tutorial': showCoach(event.step, event.again); break;
      case 'caught': finish(event); break;
      // The island's rabbits (1 Dec. 2026): its line in a bubble as it shows; Volant takes her up, Dadi turns the music on; the
      // feathers fall and the flames light.
      case 'guestArrive': guestArt.load(event.guest.atlas); sound(event.guest.camp === 'benny' ? 'power' : 'whoosh', event.guest.camp === 'benny' ? 1.2 : .8); break;
      case 'guestHelp': if (event.guest.effect === 'bassWave') { leaving = null; escortX = laneX(event.guest.side === 'left' ? 0 : lanes - 1); sound('power', 1.2); }
        // Volant takes her up from where she is, as the Envol does (drawn): the camera rises with them, both kept under the top bar.
        else { liftAt = g.at; liftFrom = shownUp; sound('whoosh', 1.1); sound('power', 1.3); } break;
      case 'guestTrap': sound(event.guest.effect === 'flameLine' ? 'sizzle' : 'whoosh', event.guest.effect === 'flameLine' ? 1 : 1.4); break;
      // Each of a trap's three attacks: told by a sound, the rabbit sets off from where it is to where it strikes.
      case 'guestAttack': { const q = event.guest; trapFrom = event.attack > 1 ? guestLast : null; if (q.dropAt !== undefined) attacks.set(q.dropAt, {at: q.announcedAt ?? g.at, side: feuSide(q)});
        if (attacks.size > 12) attacks.delete(attacks.keys().next().value!); sound(q.effect === 'flameLine' ? 'sizzle' : 'whoosh', q.effect === 'flameLine' ? .8 : 1.6); break; }
      // Dadi's speaker: a wave of bass (a thud, the screen shakes a little when it strikes), and his leaving.
      case 'guestWave': waves.push({at: clock(), x: escortX}); sound('shock', .7); if (event.struck) { shakeFor('bump'); later(100, () => sound('rumble', .45)); } break;
      case 'guestLeave': leaving = {at: clock(), x: escortX}; break;
      default: break;
    }
  }
  /** The first gaps of a run are announced as they come into sight. */
  let holesAnnounced = 0, lastHoleSeen = -1;
  function announceHoles(g: BennyRun): void {
    const next = g.holes.find(h => h.from > g.distance && h.from - g.distance < 45);
    if (!next || next.from === lastHoleSeen || holesAnnounced >= 2) return;
    lastHoleSeen = next.from; holesAnnounced++;
    tip(next.to - next.from > 10 ? 'Un grand gouffre : cours sur le mur et saute d’un mur à l’autre !' : 'Un trou : saute par-dessus !');
  }
  function loop(): void {
    if (!running || !game) return;
    const now = clock();
    // The cave first: the rules wait (no step, no event) while it waits for a touch and during the chase out of it.
    if (cave && caveFrame(now)) { if (running) frame(loop); return; }
    if (now < slowUntil) slowLost += Math.min(50, Math.max(0, now - lastLoopAt)) * (1 - SLOW_RATE);
    { const behind = gameTime() - game.at; if (behind > CATCH_UP_MS) slowLost += behind - CATCH_UP_MS; }
    lastLoopAt = now; watchFrames(now); advanceBennyRun(game, gameTime()); react(); announceHoles(game); hud();
    const t0 = performance.now(); drawAhead(now); drawMs = performance.now() - t0;
    if (running) frame(loop);
  }
  /**
   * The rules move in steps of 1/120 s, the screen at its own pace: a frame drawn at the last step would move the road by one,
   * two or three steps (a jolt of up to half the speed, every few frames, worse on a 120 Hz screen). So the picture is drawn
   * where the run is at this very moment: the time and the road carried on by what is left over (under a step), then put back.
   */
  function drawAhead(now: number): void {
    const g = game; if (!g) return;
    const lead = g.over ? 0 : Math.min(BENNY_RUN.step, Math.max(0, gameTime() - g.at)), at = g.at, distance = g.distance;
    g.at += lead; g.distance += g.speed * lead / 1000;
    try { draw(now); } finally { g.at = at; g.distance = distance; }
  }
  function input(gesture: RunInput): void {
    if (!running || !game || sideways() || cave) return;
    const g = game, wasAir = inAir(g), wasRolling = sliding(g);
    runInput(g, gameTime(), gesture);
    if (gesture === 'up' && inAir(g) && g.airFrom === g.at && !wasAir) sound('jump', .96 + Math.random() * .08);
    if (gesture === 'down' && sliding(g) && !wasRolling) sound('roll');
    react(); hud();
  }
  /** Streaks along the screen's sides that thicken with the speed. */
  function speedLines(c: CanvasRenderingContext2D, g: BennyRun, now: number): void {
    const k = Math.max(0, (g.speed - BENNY_RUN.speedStart - 4) / (BENNY_RUN.speedMax - BENNY_RUN.speedStart - 4)); if (k > 0) streakLines(c, now, k);
  }
  function streakLines(c: CanvasRenderingContext2D, now: number, k: number): void {
    c.save(); c.globalAlpha = .12 + .2 * k; c.strokeStyle = 'rgb(255,250,235)'; c.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      const seed = (i * 97 + Math.floor(now / 70) * 31) % 100 / 100, left = i % 2 === 0, x = left ? seed * width * .18 : width - seed * width * .18;
      const y = height * (.25 + ((i * 0.137 + now / 600) % 1) * .75), len = 30 + 70 * k;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (left ? -1 : 1) * len * .25, y + len); c.stroke();
    }
    c.restore();
  }
  /**
   * The end: a painted scene before the card (owner, 1 Dec. 2026), one for each way the run ends (src/ui/bennyRunEnding.ts): the
   * fall (a hole or the void, always the same: the Dragon catches Benny on her back), the water, the decor, a creature, a rabbit's
   * trap. Nothing can be done during it; a tap (or Space, Enter) skips it after 1 s. Its paintings are loaded only now: if they are
   * not there within 1.5 s, the card comes straight away. « Quitter » has no scene.
   */
  let ending: {at: number; kind: EndingKind; started: number | null; cue: number; done: () => void} | null = null;
  /** The scene last played, painted behind the end card (its last picture before the fade). */
  let endingShown: EndingKind | null = null;
  const endShot = newEndingShot();
  const endingExtras: EndingExtras = {
    ember: (c, x, y, side) => fitted(c, 'creatures', Math.floor(clock() / 110) % 2 ? 'ember-2' : 'ember-1', x, y + side / 2, side),
    coin: (c, x, y, side) => fitted(c, 'pieces', coinFrame(clock(), 7), x, y + side / 2, side),
  };
  function skipEnding(): void {
    if (!ending || clock() - ending.at < SKIP_AFTER_MS) return;
    const done = ending.done; ending = null; done();
  }
  function endLoop(): void {
    if (!ending || !game) return;
    const e = ending, now = clock();
    if (e.started === null) {
      // (The top bar is hidden during the scene, as in the cave.)
      if (endingArt.ready(e.kind)) { e.started = now; endingShown = e.kind; layer.classList.add('benny-run-in-ending'); }
      else if (endingArt.failed(e.kind) || now - e.at >= ART_WAIT_MS) { ending = null; e.done(); return; }
    }
    draw(now);
    if (e.started !== null) {
      const t = now - e.started, cues = ENDING_CUES[e.kind];
      endingShot(e.kind, t, endShot); endShot.skippable = now - e.at >= SKIP_AFTER_MS;
      while (e.cue < cues.length && cues[e.cue].at <= t) { const cue = cues[e.cue++]; sound(cue.sound, cue.pitch); }
      if (context) endingArt.paint(context, endShot, width, height, endingExtras);
      if (endShot.done) { ending = null; e.done(); return; }
    }
    frame(endLoop);
  }
  /** Behind the end card: the scene's last picture, once played. */
  function endingBehind(): void {
    if (!endingShown || !context || !endingArt.ready(endingShown)) return;
    endingShot(endingShown, ENDING_MS[endingShown] - FADE_MS - 1, endShot); endShot.skippable = false;
    endingArt.paint(context, endShot, width, height, endingExtras);
  }
  function finish(event: Extract<RunEvent, {type: 'caught'}>): void {
    if (!game) return;
    clearTimeout(stopTimer); time.resume(); sound('caught');
    running = false; tips.clear(); words.clear(); coinFlights = []; tally = {count: 0, last: -1e9}; layer.classList.remove('benny-run-chased'); notices();
    // Recorded now, before the scene (plan 1.3): leaving during the scene no longer loses the run; the card only shows it.
    settle();
    const kind = endingOf(event.cause, event.entity.kind, event.into); endingArt.load(kind); endingArt.loadCard();
    ending = {at: clock(), kind, started: null, cue: 0, done: showEnd}; frame(endLoop);
  }
  /**
   * The end card, in the game's window (owner's look B): the score counts up, then the record springs; the loot (coins, pattes,
   * Hearts) counts too; only the figures that are not zero; « Rejouer » big and first.
   */
  let counting: {at: number; items: {el: HTMLElement; to: number; from: number; suffix: string}[]; then: () => void} | null = null;
  const COUNT_MS = 900;
  function countLoop(): void {
    const k = counting ? Math.min(1, (clock() - counting.at) / COUNT_MS) : 1, e = 1 - (1 - k) ** 3;
    if (!counting) return;
    for (const it of counting.items) it.el.textContent = `${Math.round(it.from + (it.to - it.from) * e)}${it.suffix}`;
    if (k >= 1) { const then = counting.then; counting = null; then(); return; }
    frame(countLoop);
  }
  const chip = (text: string, className = '') => { const li = document.createElement('li'); li.textContent = text; if (className) li.className = className; return li; };
  /** Whether a run is under way (started, its end card not shown yet), and whether the player stopped it (« Quitter »). */
  let inRun = false, stopped = false;
  /** The run once recorded (paid, record kept): done once, as soon as it ends; the end card reads it (plan 1.3). */
  let settled: {s: RunSummary; reward: RunReward; record: boolean; previous: number} | null = null;
  function settle(): void {
    if (!game || settled) return;
    inRun = false;
    const s = runSummary(game), record = s.score > best && s.score > 0, previous = best; best = Math.max(best, s.score);
    const won = options.onFinished?.(s), reward: RunReward = typeof won === 'object' && won ? won : {pattes: 0, hearts: 0, notes: won ? [won] : []};
    settled = {s, reward, record, previous};
  }
  /**
   * « Quitter » during a run, from the pause, the cross or Escape (owner, 23 Nov. 2026, D2): the run is paid as if it had ended
   * (coins, Hearts, record, within the day's rewarded runs), then its end card is shown. Anywhere else, the screen closes.
   */
  function quitRun(): void {
    // (In the cave nothing has been run yet: the screen closes, nothing recorded.)
    if (!game || !inRun || ending || cave) { close(); return; }
    clearTimeout(countdown); countdown = undefined; clearTimeout(stopTimer); time.resume();
    running = false; tips.clear(); words.clear(); coinFlights = []; tally = {count: 0, last: -1e9}; layer.classList.remove('benny-run-chased'); notices();
    stopped = true; showEnd();
  }
  function showEnd(): void {
    if (!game) return;
    settle(); if (!settled) return;
    const {s, reward, record, previous} = settled;
    layer.classList.remove('benny-run-in-ending'); hud(); draw(clock()); endingBehind(); // The run as it stood (or the scene's last picture), without the scene's words.
    const again = button('Rejouer', () => start(), 'bennyRunAgain'); again.classList.add('benny-run-again');
    const quit = button('Quitter', close, 'bennyRunQuit'); quit.classList.add('secondary');
    const title = paragraph(stopped ? 'Course arrêtée : tu gardes tes gains !' : 'La Dragon a rattrapé Benny !', 'benny-run-title');
    // The score, counted up from 0; the record springs once it is reached.
    const big = paragraph('0', 'benny-run-big'), points = document.createElement('div'); points.className = 'benny-run-points'; points.append(big, paragraph('points', 'benny-run-unit'));
    // (A record is pressed in the wax seal at the top of the tablet.)
    const recordLine = record ? paragraph(previous ? 'Nouveau record !' : 'Ton premier record !', 'benny-run-record') : best ? paragraph(`Ton record : ${best}`, 'benny-run-best') : null;
    const formerLine = record && previous ? paragraph(`L’ancien était de ${previous}.`, 'benny-run-best') : null;
    // The loot: the run's coins, and what they became.
    const loot = document.createElement('ul'); loot.className = 'benny-run-loot';
    const counted: {el: HTMLElement; to: number; from: number; suffix: string}[] = [{el: big, to: s.score, from: 0, suffix: ''}];
    const lootItem = (to: number, suffix: string, icon: string, label: string) => {
      const li = document.createElement('li'); li.className = `benny-run-prize benny-run-${icon}`; const n = document.createElement('strong'); n.textContent = '0';
      li.append(n, paragraph(label, 'benny-run-prize-label')); loot.append(li); counted.push({el: n, to, from: 0, suffix});
    };
    // The tablet (owner's choice 6B, 1 Dec. 2026): the Dragon and Benny on the left, the run's plaques on the right.
    lootItem(s.metres, '', 'metres', 'm');
    { const li = document.createElement('li'); li.className = 'benny-run-prize benny-run-time'; const n = document.createElement('strong');
      n.textContent = `${Math.floor(s.seconds / 60)}:${String(s.seconds % 60).padStart(2, '0')}`; li.append(n, paragraph('min', 'benny-run-prize-label')); loot.append(li); }
    if (s.coins) lootItem(s.coins, '', 'coin', s.coins > 1 ? 'pièces' : 'pièce');
    if (reward.pattes > 0) lootItem(reward.pattes, '', 'pattes', 'pattes');
    if (reward.hearts > 0) lootItem(reward.hearts, '', 'heart', reward.hearts > 1 ? 'Cœurs' : 'Cœur');
    // The run's figures: only those that are not zero.
    const stats = document.createElement('ul'); stats.className = 'benny-run-stats';
    for (const [n, text] of [[s.pots, plural(s.pots, 'pot') + (s.goldPots ? ` (${plural(s.goldPots, 'doré')})` : '')], [s.foes, plural(s.foes, 'créature')], [s.wallRuns, plural(s.wallRuns, 'mur')], [s.leaps, plural(s.leaps, 'bond')],
      [s.dodges, plural(s.dodges, 'esquive')], [s.challenges, plural(s.challenges, 'défi')], [s.bestCombo > 1 ? s.bestCombo : 0, `combo max ${s.bestCombo}`]] as const) if (n) stats.append(chip(text));
    // The points won in each setting crossed (the best one first).
    const parts = (Object.keys(s.bySetting) as RunSetting[]).filter(k => s.bySetting[k] > 0).sort((a, b) => s.bySetting[b] - s.bySetting[a]);
    const notes = [...(parts.length > 1 ? [parts.map(k => `${BENNY_RUN_SETTING_SHORT[k]} ${s.bySetting[k]}`).join(' · ')] : []), ...reward.notes,
      ...(reward.rewardedLeft === undefined ? [] : reward.rewardedLeft > 0 ? [`Encore ${reward.rewardedLeft} ${reward.rewardedLeft > 1 ? 'courses récompensées' : 'course récompensée'} aujourd’hui${reward.rewardedPerDay ? ` sur ${reward.rewardedPerDay}` : ''}.`] : reward.pattes > 0 ? ['C’était ta dernière course récompensée aujourd’hui : reviens demain !'] : [])];
    const duo = document.createElement('img'); duo.className = 'benny-run-duo'; duo.alt = ''; duo.src = `${import.meta.env.BASE_URL}${ENDINGS.card.duo.url}`;
    const tablet = document.createElement('div'); tablet.className = 'benny-run-tablet'; tablet.append(duo, loot);
    const buttons = document.createElement('div'); buttons.className = 'benny-run-buttons'; buttons.append(again, quit);
    showCard(title, ...(record && recordLine ? [recordLine] : []), points, ...(!record && recordLine ? [recordLine] : []), ...(formerLine ? [formerLine] : []), tablet,
      ...(stats.childElementCount ? [stats] : []), ...notes.map(n => paragraph(n, 'benny-run-rules')), buttons);
    card.classList.add('benny-run-end');
    settleCard(card); again.focus();
    counting = {at: clock(), items: counted, then: () => { if (recordLine) recordLine.classList.add('show'); if (record) { sound('power'); } }};
    frame(countLoop);
  }
  function start(withTutorial = false): void {
    if (sideways()) { orientation(); return; }
    clearTimeout(stopTimer); time.resume(); fullQuality();
    best = Math.max(best, options.best?.() ?? 0);
    // The first run (no record yet) starts with the tutorial; it can be asked for again from the start card.
    tips.clear(); words.clear(); comboShown = 0; livesLost = false; multShown = 1;
    slowLost = 0; slowUntil = 0; lastLoopAt = clock(); settingSince = -1e9; shownSetting = 'grotte'; gate = null;
    runBest = best; beaten = false; milestone = 0; metresBest = options.bestMetres?.() ?? 0; metresBeaten = false; score.classList.remove('benny-run-beaten');
    ending = null; endingShown = null; endingArt.release(); layer.classList.remove('benny-run-in-ending');
    settled = null; rowTold = false; rowAhead = -1; rowLookedAt = -1e9; game = startBennyRun(gameTime(), undefined, 3, withTutorial || best === 0); lanes = game.lanes; viewLanes = lanes; viewLane = game.lane; camX = 0; camUp = 0; landedAt = -1e9; wasUp = false; swing = null; pending = []; wallTilt = 0; laneSpeed = 0; rollFrom = -1e9; wasFlat = false; shock = null; guestSpot = null; escortX = 0; waves = []; leaving = null; guestLast = null; trapFrom = null; attacks.clear(); cleared.clear(); flashes = []; coinFlights = []; tally = {count: 0, last: -1e9}; bits = []; rings = []; streaks = []; splashes = []; splashed = -1; fx.reset(); powerFrom = -1e9; liftAt = -1e9; bubbleWas = false; bend = 0; coinRun = 0; shake = null; hurtAt = null; running = true; card.hidden = true; counting = null; lastDrawAt = clock();
    holesAnnounced = 0; lastHoleSeen = -1; geysersUp.clear(); rocksDown.clear(); ghosts = []; pounces = []; gustAt = null;
    inRun = true; stopped = false;
    // The cave first (owner, 1 Dec. 2026), its one line at the top and the top bar hidden, unless a test starts straight in the run.
    // Benny's atlas is loaded now, only for the cave.
    const withCave = options.opening !== false;
    cave = withCave ? {at: null, played: 0} : null; caveShown(withCave); filmStride = -1; backLead = 0; spot.dk = 0; idleAt = clock();
    if (withCave) { idle.reset(); idle.load(); waitingShot(0, shot); }
    hud(); if (!withCave) word('Benny Rampage', WORD.big); frame(loop);
  }
  /** Starts at once when the pictures are ready (or when nothing is to wait for); otherwise says « Chargement… » on the button and
   *  starts as soon as they are, or after `waitForArt` ms at most. */
  let artWait: ReturnType<typeof setTimeout> | undefined;
  function startWhenReady(el: HTMLButtonElement, go: () => void): void {
    const until = clock() + (options.waitForArt ?? 0);
    if (artWait !== undefined) return;
    // (Its own words back in every case, lot 2.6: the phone turned sideways while loading left it on « Chargement… ».)
    const label = el.textContent, done = () => { el.textContent = label; el.disabled = false; };
    const check = () => {
      artWait = undefined;
      if (layer.hidden) { done(); return; }
      // (Ready: every picture is drawn once, so that none is first prepared in the middle of the run.)
      if ((artReady() && (!floor || floor.ready())) || clock() >= until) { warm(); done(); go(); return; }
      el.disabled = true; el.textContent = 'Chargement…'; artWait = setTimeout(check, 120);
    };
    check();
  }
  /** Draws every picture of the run once, tiny, then clears it (owner, 21 Nov.: « parfaitement smooth […] quitte à mettre un
   *  chargement »): the browser decodes and readies each one during « Chargement… », not at its first jump, wall or creature. */
  let warmRound = -1;
  function warm(): void {
    if (warmRound === artRound || !context) return;
    warmRound = artRound;
    const c = context, all: (CanvasImageSource | null)[] = [wingArt.image];
    for (const sky of RUN_SETTINGS) all.push(skyPictures[sky].image);
    for (const name of DECOR) all.push(decor[name].image, decor[name].near, decor[name].far);
    for (const st of strips.values()) for (const level of st.pic ?? []) all.push(level.el);
    for (const name of PAINTED) all.push(art[name].image);
    for (const k of LAIR_PARTS) all.push(lair[k].image);
    all.push(cavePicture.image);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    for (const image of all) if (image) try { c.drawImage(image, 0, 0, 2, 2); } catch { /* Not loaded: nothing to ready. */ }
    c.clearRect(0, 0, 4, 4); c.restore();
  }
  function intro(): void {
    game = startBennyRun(clock()); lanes = game.lanes; viewLane = game.lane; running = false; measure(); hud(); draw(clock());
    const learn = button('Revoir le tutoriel', () => startWhenReady(learn, () => start(true)), 'bennyRunTutorial'), record = Math.max(best, options.best?.() ?? 0);
    // Short: the tutorial teaches the gestures on the first run; the full rules wait behind « Comment jouer ? ».
    const rules = document.createElement('div'); rules.className = 'benny-run-how'; rules.hidden = true;
    const how = button('Comment jouer ?', () => { rules.hidden = !rules.hidden; how.textContent = rules.hidden ? 'Comment jouer ?' : 'Cacher les règles'; }, 'bennyRunHow');
    rules.append(
      paragraph('Glisse vers le haut pour sauter, sur le côté pour changer de couloir, vers le bas pour faire une roulade (en l’air : charge au sol).', 'benny-run-rules'),
      paragraph('Frappe les pots et les créatures avec ton bâton : de face avec une roulade, sur le côté en glissant vers leur couloir. Une créature de chaque côté ? Ton bâton tournoie et frappe les deux. Une créature que tu dépasses sans la frapper t’attaque !', 'benny-run-rules'),
      paragraph('Au bord, glisse vers le mur (même en sautant) pour courir dessus. Pour descendre : saute depuis le mur, glisse vers l’autre côté pour frapper ce qui t’attend en bas, ou charge au sol pour faire une onde de choc. Passe sur un pouvoir pour l’utiliser tout de suite.', 'benny-run-rules'),
      paragraph('Au-dessus d’un grand gouffre, glisse vers l’autre mur pour bondir dessus.', 'benny-run-rules'));
    const go = button('C’est parti !', () => startWhenReady(go, () => start()), 'bennyRunStart'); go.classList.add('benny-run-again'); learn.classList.add('secondary'); how.classList.add('secondary');
    showCard(paragraph('Benny Rampage', 'benny-run-title'),
      paragraph('Benny a chipé un peu du trésor de la Dragon : cours, frappe tout ce qui bouge, et ne te fais pas rattraper !', 'benny-run-rules'),
      ...(record > 0 ? [paragraph(`Ton record : ${record}`, 'benny-run-record')] : []),
      ...rewardedLine(),
      go, ...(record > 0 ? [learn] : []), how, rules);
  }
  /** The rewarded runs left today, on the start card (lot 2.7). */
  function rewardedLine(): HTMLElement[] {
    const day = options.rewardedLeft?.(); if (!day) return [];
    return [paragraph(day.left > 0 ? `Encore ${day.left} ${day.left > 1 ? 'courses récompensées' : 'course récompensée'} aujourd’hui sur ${day.perDay}.`
      : 'Plus de course récompensée aujourd’hui : tu cours pour le plaisir.', 'benny-run-rules')];
  }
  function close(): void {
    if (layer.hidden) return;
    caveWanted = false; prompt.textContent = 'Touche pour commencer à jouer';
    ending = null; endingShown = null; counting = null; cave = null; caveShown(false); layer.classList.remove('benny-run-in-ending');
    clearTimeout(stopTimer); clearTimeout(countdown); countdown = undefined; clearTimeout(artWait); artWait = undefined;
    running = false; inRun = false; time.resume(); game = null; layer.hidden = true; tips.clear(); words.clear(); layer.classList.remove('benny-run-chased'); notices();
    window.dispatchEvent(new CustomEvent(FULLSCREEN_ACTIVITY_EVENT, {detail: false})); releaseArt(); options.onExit?.();
  }
  /** The 3, 2, 1 before the run goes on after a pause. */
  let countdown: ReturnType<typeof setTimeout> | undefined;
  function pause(): void {
    // Waiting in the cave: nothing to freeze, the cave waits (a hidden tab draws nothing meanwhile).
    if (cave && cave.at === null) return;
    if (!running && !countdown) return;
    if (countdown) { clearTimeout(countdown); countdown = undefined; } else time.pause();
    running = false; layer.classList.remove('benny-run-chased'); notices();
    const ch = game?.challenge, again = button('Reprendre', resume, 'bennyRunResume'), quit = button('Quitter', quitRun, 'bennyRunQuit'); again.classList.add('benny-run-again'); quit.classList.add('secondary');
    // What the run has won so far (lot 2.7): « Quitter » keeps it. Nothing said while nothing is won (a pause in the cave's chase).
    const won = game ? [...(game.coins ? [plural(game.coins, 'pièce')] : []), ...(game.hearts ? [plural(game.hearts, 'Cœur')] : [])].join(' et ') : '';
    showCard(paragraph('Partie en pause', 'benny-run-title'), ...(won ? [paragraph(`Tu as gagné ${won} pendant cette course.`, 'benny-run-rules')] : []),
      ...(ch ? [paragraph(`Défi : ${CHALLENGE_TEXT[ch.kind](ch.goal)} (${ch.count}/${ch.goal})`, 'benny-run-rules')] : []),
      again, quit);
  }
  function resume(): void {
    if (sideways() || running || countdown || !game) return;
    // In the chase out of the cave: it goes on at once, where it stood (nothing to put a thumb back on yet).
    if (cave) { card.hidden = true; time.resume(); running = true; lastDrawAt = clock(); lastLoopAt = clock(); frame(loop); return; }
    card.hidden = true; draw(clock());
    // Time to put a thumb back on the screen: 3, 2, 1, then the run goes on.
    let n = 3;
    const next = () => {
      if (n === 0) { countdown = undefined; time.resume(); running = true; lastDrawAt = clock(); lastLoopAt = clock(); frame(loop); return; }
      word(String(n), WORD.count); sound('coin', n === 1 ? 1.5 : 1); n--; countdown = setTimeout(next, 500);
    };
    next();
  }

  // Gestures, like arrows: one finger down is one move at most (owner: « un glissement = un déplacement, on ne doit pas pouvoir
  // jouer en laissant le doigt enfoncé »). The move fires as soon as the finger has moved far enough; after that, nothing more
  // counts until the finger is lifted, turns included.
  let touch: {x: number; y: number; id: number; moved: boolean} | null = null;
  const way = (dx: number, dy: number): RunInput => Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
  canvas.addEventListener('pointerdown', event => {
    // A tap skips the end scene (after 1 s).
    if (ending) { event.preventDefault(); skipEnding(); return; }
    // A touch in the cave starts the chase (it is not a gesture of the run); during the chase, nothing.
    if (cave) { event.preventDefault(); chase(); return; }
    event.preventDefault(); touch = {x: event.clientX, y: event.clientY, id: event.pointerId, moved: false}; }, {signal: abort.signal});
  canvas.addEventListener('pointermove', event => {
    if (!touch || touch.id !== event.pointerId || touch.moved) return;
    const dx = event.clientX - touch.x, dy = event.clientY - touch.y, far = Math.max(Math.abs(dx), Math.abs(dy));
    if (far < SWIPE) return;
    touch.moved = true; input(way(dx, dy));
  }, {signal: abort.signal});
  canvas.addEventListener('pointerup', event => {
    // A short flick lifted before reaching the swipe distance still counts.
    if (touch && touch.id === event.pointerId && !touch.moved) {
      const dx = event.clientX - touch.x, dy = event.clientY - touch.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) >= FLICK) input(way(dx, dy));
    }
    touch = null;
  }, {signal: abort.signal});
  canvas.addEventListener('pointercancel', () => { touch = null; }, {signal: abort.signal});
  $<HTMLButtonElement>('[data-benny-run-exit]').addEventListener('click', () => quitRun(), {signal: abort.signal});
  leave.addEventListener('click', event => { event.stopPropagation(); close(); }, {signal: abort.signal});
  $<HTMLButtonElement>('[data-benny-run-pause]').addEventListener('click', () => pause(), {signal: abort.signal});
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }, {signal: abort.signal});
  // The control centre or a call over the game (the page stays visible but loses the focus): paused too.
  window.addEventListener('blur', () => pause(), {signal: abort.signal}); window.addEventListener('pagehide', () => pause(), {signal: abort.signal});
  function orientation(): void {
    if (layer.hidden) return;
    const wrong = sideways(); turn.hidden = !wrong;
    if (wrong) pause(); else enterCave();
  }
  /** Opening the Antre: the cave as soon as the phone is upright and its pictures are ready (« Chargement… » at the top meanwhile,
   *  `waitForArt` ms at most), each picture readied once first, as « C'est parti ! » did. */
  let caveWanted = false;
  function enterCave(): void {
    if (!caveWanted || layer.hidden || sideways() || artWait !== undefined) return;
    measure(); prompt.textContent = 'Chargement…'; hide(prompt, false);
    const until = clock() + (options.waitForArt ?? 0);
    const check = () => {
      artWait = undefined;
      if (layer.hidden || !caveWanted) return;
      if (sideways()) return;
      if ((artReady() && (!floor || floor.ready())) || clock() >= until) { caveWanted = false; prompt.textContent = 'Touche pour commencer à jouer'; warm(); start(); return; }
      artWait = setTimeout(check, 120);
    };
    check();
  }
  window.addEventListener('resize', () => { if (!layer.hidden) { orientation(); measure(); if (game) draw(clock()); } }, {signal: abort.signal});
  window.addEventListener('orientationchange', () => setTimeout(() => { orientation(); measure(); if (game) draw(clock()); }, 200), {signal: abort.signal});
  const keys: Record<string, RunInput> = {ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down'};
  document.addEventListener('keydown', event => {
    if (layer.hidden) return;
    if (event.key === 'Escape') { event.preventDefault(); quitRun(); return; }
    if (ending && (event.key === ' ' || event.key === 'Enter')) { event.preventDefault(); if (!event.repeat) skipEnding(); return; }
    // In the cave, Space or Enter starts the chase like a touch (only a new press, not a key held down from « C'est parti ! »).
    if (cave && (event.key === ' ' || event.key === 'Enter')) { event.preventDefault(); if (!event.repeat) chase(); return; }
    const gesture = keys[event.key]; if (gesture && running) { event.preventDefault(); input(gesture); }
  }, {signal: abort.signal});

  // The laboratory only (`npm run build:lab`, never the normal game): a handle for automatic captures of the powers, tested at run
  // time (and dropped from the normal build, where LABORATORY_BUILD is false). It touches neither the accounts nor the saves.
  if (LABORATORY_BUILD) {
    const lab: BennyRunLab = {
      game: () => game,
      power: name => { const g = game; if (!g || g.over || !(name in BENNY_RUN.powers)) return false; grantRunPower(g, name); react(); hud(); return true; },
      place: (kind, ahead, lane) => { const g = game; if (!g) return null; const e: RunEntity = {id: g.nextId++, kind, lane: lane ?? g.lane, z: g.distance + ahead}; g.entities.push(e); return e; },
      moment: (kind, ahead) => {
        const g = game; if (!g) return null; const z = g.distance + ahead, before = (x: {z?: number; from?: number}) => (x.z ?? x.from ?? 0) < z - 5;
        g.entities = g.entities.filter(before); g.holes = g.holes.filter(before); g.pits = g.pits.filter(before); g.fords = g.fords.filter(before); g.bridges = g.bridges.filter(before);
        const end = layRunMoment(g, kind, z); g.nextSpawnZ = Math.max(g.nextSpawnZ, end + 12); return end;
      },
      guest: (species, ahead) => {
        const g = game; if (!g) return null; const z = g.distance + ahead, before = (x: {z?: number; from?: number}) => (x.z ?? x.from ?? 0) < z - 5;
        g.entities = g.entities.filter(before); g.holes = g.holes.filter(before); g.pits = g.pits.filter(before); g.fords = g.fords.filter(before); g.bridges = g.bridges.filter(before);
        g.moments = g.moments.filter(m => m.to < z - 5); g.guest = null; g.tutorial = null; tips.clear();
        // (The tutorial held the road back, `nextSpawnZ` at Infinity: once it is cut short, the road is laid again past the rabbit.)
        const end = layRunGuest(g, species, z); g.nextSpawnZ = Number.isFinite(g.nextSpawnZ) ? Math.max(g.nextSpawnZ, end + 12) : end + 12; guestArt.load(g.guest!.atlas); return end;
      },
    };
    const host = window as unknown as {__bennyRun?: BennyRunLab}; host.__bennyRun = lab;
    abort.signal.addEventListener('abort', () => { if (host.__bennyRun === lab) delete host.__bennyRun; });
  }

  return {
    get active() { return !layer.hidden; },
    get playing() { return running; },
    get game() { return game; },
    element: layer,
    open() {
      layer.hidden = false; window.dispatchEvent(new CustomEvent(FULLSCREEN_ACTIVITY_EVENT, {detail: true})); loadArt(); void document.fonts?.load("40px 'Lilita One'").catch(() => undefined);
      // Straight into the cave (owner, 2 Dec. 2026: the Antre opens on Benny waiting in the cave, no start card first). Only a
      // test that starts straight in the run (no cave) still gets the old start card.
      if (options.opening === false) { intro(); orientation(); $<HTMLButtonElement>('[data-benny-run-start]').focus(); return; }
      caveWanted = true; card.hidden = true; orientation(); enterCave();
    },
    close, input,
    dispose() { close(); abort.abort(); floor?.destroy(); layer.remove(); },
  };
}
