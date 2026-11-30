// @vitest-environment happy-dom
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {mountBennyRunActivity} from '../src/ui/BennyRunActivity';
import {BACK_LEAD_MS, HOARD, HOP_UP, OPENING, OPENING_CUES, OPENING_M, OPENING_MS, SNEAK_M, newOpeningShot, openingShot, type OpeningShotName} from '../src/ui/bennyRunOpening';
import {BENNY_RUN, dragonVisible} from '../src/simulation/bennyRun';
import RUN_ART from '../src/config/bennyRunArt.json';

// « Benny Rampage »: the opening scene (owner, 30 Nov. 2026: « une animation de Benny qui vole le lapin dragon »), then the run.
const ORDER: OpeningShotName[] = ['wide', 'sneak', 'steal', 'wake', 'roar', 'flee', 'done'];

describe('the opening scene’s timeline', () => {
  it('plays its shots in order, in 3 to 6 seconds, Benny never going back, and ends at the run’s start speed', () => {
    expect(OPENING_MS).toBeGreaterThanOrEqual(3000); expect(OPENING_MS).toBeLessThanOrEqual(6000);
    const seen: OpeningShotName[] = []; let distance = -1, at = 0;
    for (let t = 0; t <= OPENING_MS + 100; t += 5) {
      const s = openingShot(t);
      if (seen[seen.length - 1] !== s.shot) seen.push(s.shot);
      expect(s.distance, `${t} ms`).toBeGreaterThanOrEqual(distance - 1e-9); distance = s.distance; at = t;
      expect(s.speed).toBeGreaterThanOrEqual(0); expect(s.speed).toBeLessThanOrEqual(BENNY_RUN.speedStart + 1e-9);
      // Every picture it asks for is in the run's atlases.
      expect((RUN_ART as Record<string, {frames: Record<string, unknown>}>)[s.sheet]?.frames[s.frame], `${s.sheet} ${s.frame}`).toBeDefined();
    }
    expect(at).toBeGreaterThan(OPENING_MS);
    expect(seen).toEqual(ORDER);
    // The getaway ends at the start speed, in the middle lane, the camera back at its running height, nothing shaking.
    const end = openingShot(OPENING_MS);
    expect(end.speed).toBeCloseTo(BENNY_RUN.speedStart, 6); expect(openingShot(OPENING_MS - 16).speed).toBeCloseTo(BENNY_RUN.speedStart, 1);
    expect(end.distance).toBeCloseTo(OPENING_M, 6); expect(end.aside).toBeCloseTo(0, 6); expect(end.lift).toBeCloseTo(0, 6); expect(end.shake).toBe(0);
    expect(end.sheet).toBe('benny-galop'); expect(end.alpha).toBeLessThan(.05);
  });
  it('tells the story: asleep, the theft from behind the hoard, the waking, the roar, the take-off', () => {
    const at = (t: number) => openingShot(t);
    expect(at(100)).toMatchObject({dragon: 'sleep', eyesShut: true, sheet: 'benny-actions2', frame: 'crouch'}); expect(at(100).lift).toBeGreaterThan(1);
    // On tiptoe (30 Nov.): crouched all the way, little careful hops with a pause between two (still, on the ground).
    let hopped = 0, paused = 0;
    for (let t = OPENING.wideTo; t < OPENING.sneakTo; t += 10) { const s = at(t); expect(s.frame, `${t} ms`).toBe('crouch'); expect(s.hop).toBeLessThanOrEqual(HOP_UP + 1e-9);
      if (s.hop > .05) hopped++; else if (s.speed === 0 && s.hop === 0) paused++; }
    expect(hopped).toBeGreaterThan(20); expect(paused).toBeGreaterThan(20);
    // Benny stays behind the hoard (it is ahead of her on screen) until the getaway.
    for (let t = 0; t < OPENING.roarTo; t += 50) expect(HOARD.z - at(t).distance).toBeGreaterThan(3);
    expect(at(OPENING.hitAt + 20)).toMatchObject({sheet: 'benny-coup', frame: 'hit'});
    expect(at(OPENING.eyeAt + 50)).toMatchObject({dragon: 'wake', eyesShut: false, frame: 'bump'}); expect(at(OPENING.eyeAt + 50).alert).toBeGreaterThan(0);
    // The roar: a quarter of a second mouth open on her hoard, the screen shaking; then the leap into the air, flying (« face »),
    // hovering over her hoard, leaning towards Benny, her wings beating.
    const roar = at(OPENING.wakeTo + 150);
    expect(roar).toMatchObject({dragon: 'roar', mouthOpen: true, flying: false}); expect(roar.shake).toBeGreaterThan(8); expect(roar.veil).toBeGreaterThan(0);
    expect(OPENING.leapAt - OPENING.wakeTo).toBeLessThanOrEqual(300);
    const hover = at(OPENING.leapAt + 300);
    expect(hover).toMatchObject({dragon: 'hover', flying: true, mouthOpen: false}); expect(hover.up).toBeGreaterThan(1); expect(hover.lean).toBeLessThan(0); expect(hover.ring).toBeGreaterThanOrEqual(0);
    const squashes = [0, 60, 120, 180, 240].map(d => at(OPENING.leapAt + 300 + d).squash); expect(Math.max(...squashes) - Math.min(...squashes)).toBeGreaterThan(.03);
    // Flying off: up and to the right, coming nearer the camera, gone by `goneAt`; the run's Dragon already rising before the end.
    const off = at(OPENING.liftAt + 600);
    expect(off.dragon).toBe('rise'); expect(off.up).toBeGreaterThan(hover.up + 2); expect(off.drift).toBeGreaterThan(1); expect(off.follow).toBeGreaterThan(1);
    expect(at(OPENING.goneAt).alpha).toBe(0); expect(at(OPENING.goneAt - 200).alpha).toBe(1);
    expect(at(OPENING_MS - BACK_LEAD_MS - 1).back).toBe(0); expect(OPENING_MS - BACK_LEAD_MS).toBeLessThan(OPENING.goneAt); expect(at(OPENING_MS).back).toBe(1);
    // Benny runs past the hoard during the getaway.
    expect(at(OPENING_MS).distance).toBeGreaterThan(HOARD.z + 3); expect(at(OPENING.roarTo).distance).toBe(SNEAK_M);
  });
  it('lets each moment happen once, in time order, and reuses the shot it is given', () => {
    const keys = OPENING_CUES.map(c => `${c.kind}${c.n}`);
    expect(new Set(keys).size).toBe(keys.length);
    for (const kind of ['title', 'hit', 'eye', 'roar', 'leap', 'flee', 'lift', 'run']) expect(OPENING_CUES.filter(c => c.kind === kind), kind).toHaveLength(1);
    for (let i = 1; i < OPENING_CUES.length; i++) expect(OPENING_CUES[i].at).toBeGreaterThanOrEqual(OPENING_CUES[i - 1].at);
    expect(OPENING_CUES.every(c => c.at < OPENING_MS)).toBe(true);
    // Counted frame after frame, each cue comes due once.
    const shot = newOpeningShot(); let due = 0;
    for (let t = 0; t <= OPENING_MS; t += 16) { expect(openingShot(t, shot)).toBe(shot); expect(shot.cues).toBeGreaterThanOrEqual(due); due = shot.cues; }
    expect(due).toBe(OPENING_CUES.length);
  });
  it('leaves the calm start’s coins past the metres it runs, so that none is run through while the rules wait', () => {
    expect(OPENING_M).toBeGreaterThan(10); expect(OPENING_M).toBeLessThan(BENNY_RUN.calmCoinsAt - 2);
  });
});

/** A 2D context that answers everything (happy-dom draws nothing): the scene is drawn through, to the end, without a fault. */
function fakeCanvas(): Set<string> {
  const drawn = new Set<string>(), gradient = {addColorStop: () => undefined, setTransform: () => undefined};
  const k2d = new Proxy({} as Record<string | symbol, unknown>, {
    get: (target, name) => name in target ? target[name] : name === 'createRadialGradient' || name === 'createLinearGradient' || name === 'createPattern' ? () => gradient
      : name === 'drawImage' ? (image: {src?: string}) => { if (image?.src) drawn.add(image.src); } : name === 'measureText' ? () => ({width: 10}) : name === 'getTransform' ? () => ({a: 1, b: 0, c: 0, d: 1, e: 0, f: 0}) : () => undefined,
    set: (target, name, value) => { target[name] = value; return true; },
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) => kind === '2d' ? k2d : null) as never);
  return drawn;
}

describe('the opening scene on the run’s screen', () => {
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
    const skip = document.querySelector<HTMLButtonElement>('[data-benny-run-skip]')!;
    return {activity, step, go, skip, sounds, finished, key: (key: string) => document.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true}))};
  }

  it('plays the scene first, the rules still (no step, no gesture), then the run takes over without a cut', () => {
    const {activity, step, go, skip, sounds, key} = mount();
    expect(skip.hidden).toBe(true);
    go(); step(100);
    const g = activity.game!, at = g.at, lane = g.lane;
    expect(skip.hidden).toBe(false); expect(skip.textContent).toBe('Touche pour passer');
    expect(document.querySelector('.benny-run-pop')!.textContent).toBe('Benny Rampage');
    step(1500);
    expect(g.at).toBe(at); expect(g.distance).toBeGreaterThan(0); expect(g.distance).toBeLessThan(OPENING_M);
    key('ArrowLeft'); key('ArrowUp'); expect(g.lane).toBe(lane); expect(g.airUntil).toBeLessThanOrEqual(g.at);
    step(OPENING_MS - 1600 - 200); expect(g.at).toBe(at); expect(sounds).toContain('rumble'); expect(sounds).toContain('coin');
    expect(g.coins).toBe(0); // The stolen coins are a sight only.
    step(400);
    // The run: from where the scene left Benny, its clock from where it stood, its Dragon on her heels.
    expect(skip.hidden).toBe(true); expect(activity.playing).toBe(true);
    expect(g.at).toBeGreaterThan(at); expect(g.at - g.startedAt).toBeLessThan(400);
    expect(g.distance).toBeGreaterThan(OPENING_M); expect(g.distance).toBeLessThan(OPENING_M + 5);
    expect(g.lane).toBe(lane); expect(g.speed).toBe(BENNY_RUN.speedStart); expect(dragonVisible(g)).toBe(true);
    key('ArrowLeft'); expect(g.lane).toBe(lane - 1);
  });
  it('is skipped by a tap on the screen, the button, Space or Enter: the run takes over at once, as at the scene’s end', () => {
    for (const how of ['tap', 'button', ' ', 'Enter']) {
      const {activity, step, go, skip, key} = mount();
      go(); step(700);
      const g = activity.game!, at = g.at;
      if (how === 'tap') document.querySelector('canvas')!.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}));
      else if (how === 'button') skip.click();
      else key(how);
      expect(skip.hidden, how).toBe(true); expect(g.distance, how).toBeCloseTo(OPENING_M, 6); expect(g.at, how).toBe(at);
      expect(dragonVisible(g), how).toBe(true);
      step(200); expect(g.at, how).toBeGreaterThan(at); expect(g.distance, how).toBeGreaterThan(OPENING_M);
      activity.dispose();
    }
  });
  it('stands still in a pause and goes on where it stood (no 3, 2, 1); Escape stops the run as before', () => {
    const {activity, step, go, skip, finished, key} = mount();
    go(); step(1000);
    const g = activity.game!, distance = g.distance;
    window.dispatchEvent(new Event('blur'));
    expect(activity.playing).toBe(false); expect(skip.hidden).toBe(true);
    step(2000); expect(g.distance).toBe(distance);
    document.querySelector<HTMLElement>('[data-benny-run-resume]')!.click();
    expect(activity.playing).toBe(true); expect(skip.hidden).toBe(false);
    step(300); expect(g.distance).toBeGreaterThan(distance); expect(g.at).toBe(g.startedAt);
    key('Escape'); expect(finished).toHaveLength(1); expect(skip.hidden).toBe(true);
  });
  it('plays at every run (« Rejouer ») and before the tutorial, which waits for the calm start', () => {
    const {activity, step, go, skip} = mount(0);
    go(); step(OPENING_MS + 300);
    const g = activity.game!; expect(g.tutorial).not.toBeNull(); expect(g.tutorial!.waiting).toBe(true);
    document.querySelector<HTMLElement>('[data-benny-run-pause]')!.click(); document.querySelector<HTMLElement>('[data-benny-run-quit]')!.click();
    document.querySelector<HTMLElement>('[data-benny-run-again]')!.click(); step(100);
    expect(activity.game).not.toBe(g); expect(skip.hidden).toBe(false); expect(activity.game!.at).toBe(activity.game!.startedAt);
  });
  it('draws the whole scene without a fault, its pictures loaded (the Dragon of the island among them) or not', async () => {
    const drawn = fakeCanvas();
    // Every picture « loads » at once (happy-dom loads none): the Dragon, her hoard and Benny are drawn.
    const source = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')!, asked: string[] = [];
    Object.defineProperty(HTMLImageElement.prototype, 'src', {configurable: true, get() { return (this as {url?: string}).url ?? ''; },
      set(url: string) { (this as {url?: string}).url = url; if (url) { asked.push(url); queueMicrotask(() => (this as HTMLImageElement).onload?.(new Event('load'))); } }});
    try {
      const {activity, step, go} = mount();
      for (let i = 0; i < 6; i++) await Promise.resolve();
      expect(asked.some(url => url.endsWith('assets/rabbits/dragon/dragon-v2-body.webp'))).toBe(true);
      expect(asked.some(url => url.endsWith('assets/rabbits/dragon/dragon-evolution-eyes-closed.webp'))).toBe(true);
      go(); step(OPENING_MS + 500);
      expect(activity.game!.at).toBeGreaterThan(activity.game!.startedAt);
      for (const part of ['dragon-v2-body', 'dragon-v2-wing', 'dragon-v2-mouth-open-body', 'dragon-evolution-eyes-closed']) expect([...drawn].some(url => url.endsWith(`/${part}.webp`)), part).toBe(true);
      expect([...drawn].some(url => url.endsWith('assets/benny-run/dragon.webp'))).toBe(true); // Flying: the run's « face », then its back.
      activity.dispose();
    } finally { Object.defineProperty(HTMLImageElement.prototype, 'src', source); }
    // And without any picture.
    const {activity, step, go} = mount();
    go(); step(OPENING_MS + 500);
    expect(activity.game!.at).toBeGreaterThan(activity.game!.startedAt);
  });
});
