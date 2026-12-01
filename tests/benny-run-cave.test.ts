// @vitest-environment happy-dom
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
// @ts-expect-error -- the browser tsconfig has no Node types; Vitest runs this file in Node.
import {readFileSync} from 'node:fs';
import {mountBennyRunActivity} from '../src/ui/BennyRunActivity';
import {BACK_LEAD_MS, CAVE, CAVE_M, CHASE, CHASE_CUES, CHASE_MS, ZOOM_TO, caveShot, newCaveShot, waitingShot, type CaveDragon} from '../src/ui/bennyRunCave';
import {BENNY_RUN, dragonNear, dragonVisible, inCalmStart} from '../src/simulation/bennyRun';
import RUN_ART from '../src/config/bennyRunArt.json';
import {BENNY_FRAMES} from '../src/config/bennyArt';

// « Benny Rampage » starts in the Dragon's cave (owner, 1 Dec. 2026: « Je veux que quand on lance le jeu on voit benny dans la
// grotte du dragon. […] un seul message sur l'écran en haut "touche pour commencer à jouer". Quand on touche le lapin dragon nous
// repère et commence à nous pourchasser. »).

describe('the cave’s timeline', () => {
  it('waits with the Dragon asleep, breathing, Benny as in her enclosure, nothing due', () => {
    const a = waitingShot(0), b = waitingShot(600, newCaveShot());
    for (const s of [a, b]) expect(s).toMatchObject({benny: 'idle', dragon: 'sleep', eyesShut: true, flying: false, snore: 1, zoom: 1, alpha: 1, cues: 0, back: 0, shake: 0, veil: 0, distance: 0});
    expect(a.breath).not.toBe(b.breath);
  });
  it('plays the chase in order, in 2.5 to 3.5 s: the eye, the roar, the leap, the getaway, the take-off; Benny never going back', () => {
    expect(CHASE_MS).toBeGreaterThanOrEqual(2500); expect(CHASE_MS).toBeLessThanOrEqual(3500);
    const moods: CaveDragon[] = ['sleep'], bennies: string[] = ['idle']; let distance = -1, zoom = 0;
    for (let t = 0; t <= CHASE_MS + 100; t += 5) {
      const s = caveShot(t);
      if (moods.at(-1) !== s.dragon) moods.push(s.dragon);
      if (bennies.at(-1) !== s.benny) bennies.push(s.benny);
      expect(s.distance, `${t} ms`).toBeGreaterThanOrEqual(distance - 1e-9); distance = s.distance;
      expect(s.zoom, `${t} ms`).toBeGreaterThanOrEqual(zoom - 1e-9); zoom = s.zoom;
      expect(s.speed).toBeGreaterThanOrEqual(0); expect(s.speed).toBeLessThanOrEqual(BENNY_RUN.speedStart + 1e-9);
      // Every picture it asks for is in the run's atlas (her gallop from behind).
      expect((RUN_ART as Record<string, {frames: Record<string, unknown>}>)['benny-galop'].frames[s.frame], s.frame).toBeDefined();
    }
    expect(moods).toEqual(['sleep', 'wake', 'roar', 'hover', 'rise']);
    expect(bennies).toEqual(['idle', 'alert', 'flee']);
    // Frozen until she bolts: no metre run before the getaway (the rules wait).
    for (let t = 0; t < CHASE.fleeAt; t += 50) expect(caveShot(t).distance).toBe(0);
    // The end: the start speed, CAVE_M run, the cave grown about its way out and faded, nothing shaking, the flying Dragon gone.
    const end = caveShot(CHASE_MS);
    expect(end.speed).toBeCloseTo(BENNY_RUN.speedStart, 6); expect(caveShot(CHASE_MS - 16).speed).toBeCloseTo(BENNY_RUN.speedStart, 1);
    expect(end.distance).toBeCloseTo(CAVE_M, 6); expect(end.zoom).toBeCloseTo(ZOOM_TO, 6); expect(end.alpha).toBe(0); expect(end.shake).toBe(0);
    expect(end.dragonAlpha).toBe(0); expect(end.move).toBe(1);
    // The dolly forward lasts 1 to 1.3 s, from ×1 to ×3 or 4.
    expect(CHASE_MS - CHASE.zoomFrom).toBeGreaterThanOrEqual(1000); expect(CHASE_MS - CHASE.zoomFrom).toBeLessThanOrEqual(1300);
    expect(ZOOM_TO).toBeGreaterThanOrEqual(3); expect(ZOOM_TO).toBeLessThanOrEqual(4);
    expect(caveShot(CHASE.fadeFrom - 1).alpha).toBe(1);
  });
  it('tells the story: the eye and « ! », the roar shaking the screen, the leap into the air, always a Dragon on screen', () => {
    const at = (t: number) => caveShot(t);
    expect(at(CHASE.eyeAt - 10)).toMatchObject({dragon: 'sleep', eyesShut: true, benny: 'alert'});
    expect(at(CHASE.eyeAt + 100)).toMatchObject({dragon: 'wake', eyesShut: false, alert: 1}); expect(at(CHASE.eyeAt + 300).snore).toBe(0);
    const roar = at(CHASE.roarAt + 150);
    expect(roar).toMatchObject({dragon: 'roar', mouthOpen: true, flying: false}); expect(roar.shake).toBeGreaterThan(8); expect(roar.veil).toBeGreaterThan(0); expect(roar.ring).toBeGreaterThanOrEqual(0);
    expect(Math.abs(roar.wing)).toBeGreaterThan(.05);
    const hover = at(CHASE.hoverAt + 200);
    expect(hover).toMatchObject({dragon: 'hover', flying: true, mouthOpen: false, alert: 0}); expect(hover.up).toBeGreaterThan(.3); expect(hover.lean).toBeLessThan(0);
    const squashes = [0, 60, 120, 180, 240].map(d => at(CHASE.hoverAt + 100 + d).squash); expect(Math.max(...squashes) - Math.min(...squashes)).toBeGreaterThan(.03);
    const off = at(CHASE.liftAt + 400); expect(off.dragon).toBe('rise'); expect(off.rise).toBeGreaterThan(.3);
    // The run's Dragon (from behind) rises before the flying one is gone: one of them is always on screen.
    expect(at(CHASE_MS - BACK_LEAD_MS - 1).back).toBe(0); expect(CHASE_MS - BACK_LEAD_MS).toBeLessThan(CHASE.goneAt); expect(at(CHASE_MS).back).toBe(1);
    for (let t = 0; t <= CHASE_MS; t += 10) { const s = at(t); expect(s.dragonAlpha > 0 || s.back > 0, `${t} ms`).toBe(true); }
    // The getaway: her gallop from behind, from her spot in the cave to her place in the run.
    expect(at(CHASE.fleeAt + 100)).toMatchObject({benny: 'flee'}); expect(at(CHASE.fleeAt + 100).move).toBeGreaterThan(0);
    expect(at(CHASE.fleeAt + 100).move).toBeLessThan(1);
  });
  it('lets each moment happen once, in time order, and reuses the shot it is given', () => {
    const kinds = CHASE_CUES.map(c => c.kind); expect(new Set(kinds).size).toBe(kinds.length);
    for (let i = 1; i < CHASE_CUES.length; i++) expect(CHASE_CUES[i].at).toBeGreaterThan(CHASE_CUES[i - 1].at);
    expect(CHASE_CUES.every(c => c.at > 0 && c.at < CHASE_MS)).toBe(true);
    const shot = newCaveShot(); let due = 0;
    for (let t = 0; t <= CHASE_MS; t += 16) { expect(caveShot(t, shot)).toBe(shot); expect(shot.cues).toBeGreaterThanOrEqual(due); due = shot.cues; }
    expect(due).toBe(CHASE_CUES.length);
  });
  it('leaves the calm start’s coins past the metres run out of the cave', () => {
    expect(CAVE_M).toBeGreaterThan(5); expect(CAVE_M).toBeLessThan(BENNY_RUN.calmCoinsAt - 2);
  });
  it('knows the cave’s picture as it is (its size), and keeps its points inside it', () => {
    const bytes = readFileSync('public/assets/benny-run/grotte.webp');
    expect(bytes.toString('latin1', 0, 4)).toBe('RIFF'); expect(bytes.toString('latin1', 8, 12)).toBe('WEBP');
    const chunk = bytes.toString('latin1', 12, 16);
    const size = chunk === 'VP8X' ? [1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)] : chunk === 'VP8 ' ? [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff] : [0, 0];
    expect(size).toEqual([CAVE.picture.width, CAVE.picture.height]);
    expect(bytes.length).toBeLessThan(210_000);
    for (const v of [CAVE.exit.x, CAVE.exit.y, CAVE.hoard.x, CAVE.hoard.top, CAVE.hoard.foot, CAVE.benny.x, CAVE.benny.feet, ...CAVE.benny.path]) { expect(v).toBeGreaterThan(0); expect(v).toBeLessThan(1); }
    expect(CAVE.hoard.top).toBeLessThan(CAVE.hoard.foot); expect(CAVE.hoard.left).toBeLessThan(CAVE.hoard.x); expect(CAVE.hoard.x).toBeLessThan(CAVE.hoard.right);
    // The alert pose of the enclosure is one of her atlas's pictures.
    expect(BENNY_FRAMES.frames['ears-3']).toBeDefined();
  });
});

/** A 2D context that answers everything (happy-dom draws nothing): what is drawn is counted by picture. */
function fakeCanvas(): Map<string, number> {
  const drawn = new Map<string, number>(), gradient = {addColorStop: () => undefined, setTransform: () => undefined};
  const k2d = new Proxy({} as Record<string | symbol, unknown>, {
    get: (target, name) => name in target ? target[name] : name === 'createRadialGradient' || name === 'createLinearGradient' || name === 'createPattern' ? () => gradient
      : name === 'drawImage' ? (image: {src?: string}) => { if (image?.src) drawn.set(image.src, (drawn.get(image.src) ?? 0) + 1); } : name === 'measureText' ? () => ({width: 10}) : name === 'getTransform' ? () => ({a: 1, b: 0, c: 0, d: 1, e: 0, f: 0}) : () => undefined,
    set: (target, name, value) => { target[name] = value; return true; },
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) => kind === '2d' ? k2d : null) as never);
  return drawn;
}

describe('the cave on the run’s screen', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'innerWidth', {value: 390, configurable: true}); Object.defineProperty(window, 'innerHeight', {value: 844, configurable: true});
    vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']});
  });
  afterEach(() => { document.body.innerHTML = ''; vi.useRealTimers(); vi.restoreAllMocks(); });
  function mount(best = 50) {
    let now = 1000; const frames: (() => void)[] = [], sounds: string[] = [], finished: unknown[] = [];
    const activity = mountBennyRunActivity(document.body, {clock: () => now, frame: step => frames.push(step), best: () => best,
      sound: kind => sounds.push(kind), onFinished: summary => { finished.push(summary); }});
    activity.open();
    const step = (ms: number) => { for (let t = 0; t < ms; t += 16) { now += 16; vi.advanceTimersByTime(16); for (const f of frames.splice(0)) f(); } };
    const go = () => { document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); };
    const tap = () => document.querySelector('canvas')!.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}));
    const layer = document.querySelector<HTMLElement>('.benny-run-activity')!, prompt = document.querySelector<HTMLElement>('[data-benny-run-prompt]')!;
    return {activity, step, go, tap, layer, prompt, sounds, finished, key: (key: string) => document.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true}))};
  }
  /** The texts shown on the screen apart from the canvas (the top bar hidden by the cave counts as hidden). */
  const shownTexts = (layer: HTMLElement) => [...layer.querySelectorAll<HTMLElement>('p, button')]
    .filter(el => !el.closest('[hidden]') && !(layer.classList.contains('benny-run-in-cave') && el.closest('.benny-run-top, .benny-run-quest, .benny-run-tip, .benny-run-pop')))
    .map(el => el.textContent?.trim()).filter(Boolean);

  it('waits in the cave after « C’est parti ! », without a time limit: the rules still, the top bar hidden, one line at the top', () => {
    const {activity, step, go, layer, prompt, key} = mount();
    expect(prompt.hidden).toBe(true);
    go(); step(100);
    const g = activity.game!, at = g.at;
    expect(layer.classList.contains('benny-run-in-cave')).toBe(true);
    expect(prompt.hidden).toBe(false); expect(prompt.textContent).toBe('Touche pour commencer à jouer');
    // The one text on screen (the cross to leave is a symbol, not a message).
    expect(shownTexts(layer).filter(text => text !== '✕')).toEqual(['Touche pour commencer à jouer']);
    step(60_000);
    expect(g.at).toBe(at); expect(g.distance).toBe(0); expect(activity.playing).toBe(true); expect(layer.classList.contains('benny-run-in-cave')).toBe(true);
    // Arrows are not gestures here; a pause, a hidden tab or a lost focus freeze nothing: the cave waits.
    key('ArrowLeft'); expect(g.lane).toBe(1);
    window.dispatchEvent(new Event('blur')); expect(activity.playing).toBe(true); expect(document.querySelector<HTMLElement>('[data-benny-run-card]')!.hidden).toBe(true);
    step(1000); expect(g.at).toBe(at);
  });
  it('starts the chase at a touch, then the run, its top bar back, its Dragon on Benny’s heels without counting as a bump', () => {
    const {activity, step, go, tap, layer, prompt, sounds, key} = mount();
    go(); step(2000);
    const g = activity.game!, at = g.at;
    tap(); step(100);
    expect(prompt.classList.contains('benny-run-gone')).toBe(true); expect(layer.classList.contains('benny-run-in-cave')).toBe(true);
    // During the chase the rules still wait (no step, no gesture), and a touch skips nothing.
    step(1500); tap(); key('ArrowLeft');
    expect(g.at).toBe(at); expect(g.lane).toBe(1); expect(g.distance).toBeLessThan(CAVE_M);
    expect(sounds).toContain('rumble'); expect(sounds).toContain('shock'); expect(sounds).toContain('whoosh');
    step(CHASE_MS - 1600 - 200); expect(g.at).toBe(at); expect(layer.classList.contains('benny-run-in-cave')).toBe(true);
    step(400);
    // The run: from where the chase left Benny, its clock from where it stood, the top bar back, the Dragon in sight.
    expect(layer.classList.contains('benny-run-in-cave')).toBe(false); expect(prompt.hidden).toBe(true);
    expect(activity.playing).toBe(true); expect(g.at).toBeGreaterThan(at); expect(g.at - g.startedAt).toBeLessThan(400);
    expect(g.distance).toBeGreaterThan(CAVE_M); expect(g.distance).toBeLessThan(CAVE_M + 5); expect(g.speed).toBe(BENNY_RUN.speedStart);
    expect(dragonVisible(g)).toBe(true); expect(dragonNear(g)).toBe(false);
    expect(layer.classList.contains('benny-run-chased')).toBe(false);
    key('ArrowLeft'); expect(g.lane).toBe(0);
    // All along the calm start the Dragon stays in sight; the screen never says she is on Benny's tail after a bump.
    for (let i = 0; i < 200 && inCalmStart(g); i++) { step(100); expect(dragonVisible(g)).toBe(true); expect(layer.classList.contains('benny-run-chased')).toBe(false); }
    expect(inCalmStart(g)).toBe(false); expect(g.lastBumpAt).toBeNull();
  });
  it('starts the chase with Space or Enter too (a new press), and leaves with Escape or the cross without recording a run', () => {
    for (const how of [' ', 'Enter']) {
      const {activity, step, go, key} = mount();
      go(); step(300); const g = activity.game!;
      key(how); step(CHASE_MS + 200); expect(g.at, how).toBeGreaterThan(g.startedAt);
      activity.dispose();
    }
    for (const how of ['Escape', 'cross']) {
      const {activity, step, go, key, finished} = mount();
      go(); step(300);
      if (how === 'Escape') key('Escape'); else document.querySelector<HTMLElement>('[data-benny-run-leave]')!.click();
      expect(activity.active, how).toBe(false); expect(finished, how).toHaveLength(0);
      activity.dispose();
    }
  });
  it('plays at every run (« Rejouer ») and before the tutorial, which waits past the 150 m', () => {
    const {activity, step, go, tap, layer} = mount(0);
    go(); step(100); tap(); step(CHASE_MS + 300);
    const g = activity.game!; expect(g.tutorial).not.toBeNull(); expect(g.tutorial!.waiting).toBe(true);
    document.querySelector<HTMLElement>('[data-benny-run-pause]')!.click(); document.querySelector<HTMLElement>('[data-benny-run-quit]')!.click();
    document.querySelector<HTMLElement>('[data-benny-run-again]')!.click(); step(100);
    expect(activity.game).not.toBe(g); expect(layer.classList.contains('benny-run-in-cave')).toBe(true); expect(activity.game!.at).toBe(activity.game!.startedAt);
  });
  it('stands still in a pause during the chase and goes on where it stood (no 3, 2, 1)', () => {
    const {activity, step, go, tap} = mount();
    go(); step(100); tap(); step(CHASE.fleeAt + 200);
    const g = activity.game!, distance = g.distance;
    window.dispatchEvent(new Event('blur'));
    expect(activity.playing).toBe(false);
    // Nothing won yet: no « Tu as gagné 0 pièce » on the pause card.
    const card = document.querySelector<HTMLElement>('[data-benny-run-card]')!;
    expect(card.textContent).toContain('Partie en pause'); expect(card.textContent).not.toContain('Tu as gagné');
    step(2000); expect(g.distance).toBe(distance);
    document.querySelector<HTMLElement>('[data-benny-run-resume]')!.click();
    expect(activity.playing).toBe(true); step(300); expect(g.distance).toBeGreaterThan(distance); expect(g.at).toBe(g.startedAt);
  });
  it('draws the cave, the Dragon and Benny from the game’s own pictures, loads Benny’s atlas in the cave only and lets it go at the start', async () => {
    const drawn = fakeCanvas();
    // Every picture « loads » at once (happy-dom loads none), the atlas's frames too.
    const source = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')!, asked: string[] = [], images: HTMLImageElement[] = [];
    Object.defineProperty(HTMLImageElement.prototype, 'src', {configurable: true, get() { return (this as {url?: string}).url ?? ''; },
      set(url: string) { (this as {url?: string}).url = url; if (url) { asked.push(url); images.push(this as HTMLImageElement); queueMicrotask(() => (this as HTMLImageElement).onload?.(new Event('load'))); } }});
    const atlas = JSON.parse(readFileSync('public/assets/rabbits/benny/frames/benny-frames.json', 'utf8')) as unknown;
    const fetched = vi.spyOn(globalThis, 'fetch').mockImplementation((async (url: string) => ({json: async () => String(url).endsWith('benny-frames.json') ? atlas : {frames: {}}})) as never);
    const settle = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
    try {
      const {activity, step, go, tap} = mount();
      await settle();
      expect(asked.some(url => url.endsWith('assets/benny-run/grotte.webp'))).toBe(true);
      // Not her atlas before the cave.
      expect(asked.some(url => url.endsWith('benny-frames.webp'))).toBe(false);
      go(); step(50); await settle();
      const atlasImage = images.find(i => i.src.endsWith('benny-frames.webp'));
      expect(atlasImage).toBeDefined(); expect(fetched).toHaveBeenCalled();
      // Waiting long enough for her to blink, move her nose and play an act or two as in her enclosure.
      step(20_000);
      const count = (end: string) => [...drawn.entries()].filter(([url]) => url.endsWith(end)).reduce((n, [, k]) => n + k, 0);
      expect(count('assets/benny-run/grotte.webp')).toBeGreaterThan(0);
      expect(count('/benny-v1.webp') + count('/benny-v1.png')).toBeGreaterThan(0);
      expect(count('benny-frames.webp')).toBeGreaterThan(0);
      for (const part of ['dragon-v2-body', 'dragon-v2-wing', 'dragon-evolution-eyes-closed']) expect(count(`/${part}.webp`), part).toBeGreaterThan(0);
      tap(); step(CHASE_MS + 300);
      expect(activity.game!.at).toBeGreaterThan(activity.game!.startedAt);
      expect(count('/dragon-v2-mouth-open-body.webp')).toBeGreaterThan(0);
      expect(count('assets/benny-run/dragon.webp')).toBeGreaterThan(0); // Flying: the run's « face », then its back.
      expect(count('assets/benny-run/benny-galop.webp')).toBeGreaterThan(0);
      // Her atlas let go as the run starts (about 22 MB decoded on an iPhone).
      expect(atlasImage!.src).toBe('');
      const before = count('benny-frames.webp'); step(500); expect(count('benny-frames.webp')).toBe(before);
      activity.dispose();
    } finally { Object.defineProperty(HTMLImageElement.prototype, 'src', source); }
    // And without any picture: the cave waits and the run starts all the same.
    const {activity, step, go, tap} = mount();
    go(); step(500); tap(); step(CHASE_MS + 500);
    expect(activity.game!.at).toBeGreaterThan(activity.game!.startedAt);
  });
});
