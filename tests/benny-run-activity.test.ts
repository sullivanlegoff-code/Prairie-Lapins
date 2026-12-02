// @vitest-environment happy-dom
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {mountBennyRunActivity} from '../src/ui/BennyRunActivity';
import {BENNY_RUN} from '../src/simulation/bennyRun';
// @ts-expect-error -- the browser tsconfig has no Node types; Vitest runs this file in Node.
import {readFileSync} from 'node:fs';

/** The run's screen, driven by a hand clock and hand frames (no canvas drawing in happy-dom). These tests start straight in the run
 *  (`opening: false`): the start in the Dragon's cave before it has its own tests, in benny-run-cave.test.ts. */
function mount(best = 0) {
  let now = 1000; const frames: (() => void)[] = [], sounds: string[] = [], finished: unknown[] = [];
  const activity = mountBennyRunActivity(document.body, {opening: false, clock: () => now, frame: step => frames.push(step), best: () => best,
    sound: kind => sounds.push(kind), onFinished: summary => { finished.push(summary); }});
  activity.open();
  const step = (ms: number) => { for (let t = 0; t < ms; t += 16) { now += 16; vi.advanceTimersByTime(16); const pending = frames.splice(0); for (const f of pending) f(); } };
  return {activity, step, sounds, finished, key: (key: string) => document.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true}))};
}
const upright = (width: number, height: number) => { Object.defineProperty(window, 'innerWidth', {value: width, configurable: true}); Object.defineProperty(window, 'innerHeight', {value: height, configurable: true}); };
beforeEach(() => { upright(390, 844); vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']}); });
afterEach(() => { document.body.innerHTML = ''; vi.useRealTimers(); });

describe('« Benny Rampage » screen', () => {
  it('starts the first run with the tutorial, answers the arrow keys at once, and plays a sound for a jump', () => {
    const {activity, step, sounds, key} = mount();
    document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); step(100);
    const g = activity.game!;
    expect(g.tutorial).not.toBeNull();
    // The calm start first (no advice yet), then the tutorial's advice holds the tip label under the top bar.
    expect(document.querySelector<HTMLElement>('.benny-run-tip')!.hidden).toBe(true);
    // (150 m since 1 Dec. 2026: its first step is laid 30 m before the end, some 11.6 s in.)
    step(11_000); expect(g.tutorial!.waiting).toBe(true); expect(document.querySelector<HTMLElement>('.benny-run-tip')!.hidden).toBe(true);
    step(1000); expect(g.tutorial!.waiting).toBe(false);
    expect(document.querySelector<HTMLElement>('.benny-run-tip')!.hidden).toBe(false);
    key('ArrowLeft'); expect(g.lane).toBe(0);
    key('ArrowUp'); expect(sounds).toContain('jump');
  });
  it('draws ahead of the last rule step but leaves the run itself on its steps', () => {
    const {activity, step} = mount(50);
    document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); step(100);
    const g = activity.game!, steps = (g.at - g.startedAt) / (1000 / 120);
    step(16 * 7);
    const after = (g.at - g.startedAt) / (1000 / 120);
    expect(Math.abs(after - Math.round(after))).toBeLessThan(1e-6); expect(Math.round(after - steps)).toBeGreaterThanOrEqual(13);
  });
  it('shows the Dragon’s countdown after a bump, then a scene a tap skips after 1 s, then the score card', () => {
    const {activity, step, finished} = mount(50);
    document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); step(100);
    const g = activity.game!;
    expect(g.tutorial).toBeNull();
    g.entities = [{id: 9001, kind: 'pillar', lane: g.lane, z: g.distance + 2}]; step(400);
    // The danger is shown, not written: the screen's edges beat red while the Dragon is on Benny's tail.
    expect(activity.element.classList.contains('benny-run-chased')).toBe(true);
    g.lastBumpAt! -= BENNY_RUN.invincibleMs; // (Her 5 s of invincibility over, the Dragon still near.)
    g.entities = [{id: 9002, kind: 'pillar', lane: g.lane, z: g.distance + 2}]; step(400);
    expect(g.over).toBe(true);
    // The scene plays first: no card yet, but the run is already recorded (plan 1.3); a tap skips the scene, only after 1 s.
    const card = document.querySelector<HTMLElement>('[data-benny-run-card]')!, tap = () => document.querySelector('canvas')!.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}));
    expect(card.hidden).toBe(true); expect(finished).toHaveLength(1);
    tap(); expect(card.hidden).toBe(true);
    step(1000); tap();
    expect(card.hidden).toBe(false); expect(card.textContent).toMatch(/La Dragon a rattrapé Benny/); expect(finished).toHaveLength(1);
  });
  it('keeps a run left during its end scene, recorded once (plan 1.3)', () => {
    const {activity, step, finished, key} = mount(50);
    document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); step(100);
    const g = activity.game!; g.score = 120;
    g.entities = [{id: 9001, kind: 'pillar', lane: g.lane, z: g.distance + 2}]; step(400);
    g.lastBumpAt! -= BENNY_RUN.invincibleMs; // (Her 5 s of invincibility over, the Dragon still near.)
    g.entities = [{id: 9002, kind: 'pillar', lane: g.lane, z: g.distance + 2}]; step(400);
    expect(g.over).toBe(true); expect(finished).toHaveLength(1);
    // The cross during the scene: the screen closes, the run stays recorded, never twice.
    document.querySelector<HTMLElement>('[data-benny-run-exit]')!.click();
    expect(activity.element.hidden).toBe(true); expect(finished).toHaveLength(1);
    expect((finished[0] as {score: number}).score).toBeGreaterThanOrEqual(120);
    // A new run is recorded on its own.
    activity.open(); document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); step(100);
    const h = activity.game!; h.entities = [{id: 9003, kind: 'pillar', lane: h.lane, z: h.distance + 2}]; step(400);
    h.lastBumpAt! -= BENNY_RUN.invincibleMs;
    h.entities = [{id: 9004, kind: 'pillar', lane: h.lane, z: h.distance + 2}]; step(400);
    expect(finished).toHaveLength(2);
    // Skipping the scene shows the card without recording the run again.
    step(1000); key(' '); expect(document.querySelector<HTMLElement>('[data-benny-run-card]')!.hidden).toBe(false); expect(finished).toHaveLength(2);
  });
  it('counts the score and the loot up on the end card, shows only the figures that are not zero and the rewarded runs left', () => {
    let now = 1000; const frames: (() => void)[] = [];
    const activity = mountBennyRunActivity(document.body, {opening: false, clock: () => now, frame: step => frames.push(step), best: () => 50,
      onFinished: () => ({pattes: 40, hearts: 1, notes: ['Record de décor battu : Grotte !'], rewardedLeft: 2, rewardedPerDay: 3})});
    activity.open();
    const step = (ms: number) => { for (let t = 0; t < ms; t += 16) { now += 16; vi.advanceTimersByTime(16); for (const f of frames.splice(0)) f(); } };
    document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); step(100);
    const g = activity.game!; g.score = 300; g.coins = 40; g.pots = 4;
    g.entities = [{id: 9001, kind: 'pillar', lane: g.lane, z: g.distance + 2}]; step(400);
    g.lastBumpAt! -= BENNY_RUN.invincibleMs; // (Her 5 s of invincibility over, the Dragon still near.)
    g.entities = [{id: 9002, kind: 'pillar', lane: g.lane, z: g.distance + 2}]; step(400); step(1000);
    document.querySelector('canvas')!.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}));
    const card = document.querySelector<HTMLElement>('[data-benny-run-card]')!, big = card.querySelector('.benny-run-big')!;
    expect(Number(big.textContent)).toBeLessThan(g.score);
    step(1200);
    expect(big.textContent).toBe(`${g.score}`);
    expect(card.textContent).toMatch(/40pattes/); expect(card.textContent).toMatch(/1Cœur/); expect(card.textContent).toMatch(/4 pots/);
    expect(card.textContent).not.toMatch(/0 mur|0 défi|0 bond/);
    expect(card.textContent).toMatch(/Encore 2 courses récompensées aujourd’hui sur 3/); expect(card.textContent).toMatch(/Record de décor battu/);
    expect(card.querySelector('.benny-run-record')!.classList.contains('show')).toBe(true);
    expect(card.querySelector('button')!.textContent).toBe('Rejouer');
  });
  it('shows the end card by itself when the scene’s paintings do not come, and lays it out as the den’s tablet (6B)', () => {
    const {activity, step} = mount(50);
    document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); step(100);
    const g = activity.game!; g.coins = 7;
    g.entities = [{id: 9001, kind: 'pillar', lane: g.lane, z: g.distance + 2}]; step(400);
    g.lastBumpAt! -= BENNY_RUN.invincibleMs; // (Her 5 s of invincibility over, the Dragon still near.)
    g.entities = [{id: 9002, kind: 'pillar', lane: g.lane, z: g.distance + 2}]; step(400);
    const card = document.querySelector<HTMLElement>('[data-benny-run-card]')!;
    expect(card.hidden).toBe(true);
    // (No picture ever loads in happy-dom: after 1.5 s the card comes without the scene.)
    step(1700); expect(card.hidden).toBe(false); expect(card.classList.contains('benny-run-end')).toBe(true);
    const tablet = card.querySelector('.benny-run-tablet')!;
    expect(tablet.querySelector<HTMLImageElement>('img.benny-run-duo')!.src).toMatch(/fin-ecran-duo\.webp$/);
    expect([...tablet.querySelectorAll('.benny-run-prize')].map(li => [...li.classList].find(c => c !== 'benny-run-prize'))).toEqual(['benny-run-metres', 'benny-run-time', 'benny-run-coin']);
    expect([...card.querySelectorAll('.benny-run-buttons button')].map(b => b.textContent)).toEqual(['Rejouer', 'Quitter']);
  });
  it('pays the run when « Quitter » is pressed from the pause, then shows its end card (D2)', () => {
    const {activity, step, finished} = mount(50);
    document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); step(100);
    const g = activity.game!; g.coins = 12; step(200);
    document.querySelector<HTMLElement>('[data-benny-run-pause]')!.click();
    document.querySelector<HTMLElement>('[data-benny-run-quit]')!.click();
    expect(finished).toHaveLength(1); expect((finished[0] as {coins: number}).coins).toBe(12);
    const card = document.querySelector<HTMLElement>('[data-benny-run-card]')!;
    expect(activity.active).toBe(true); expect(card.hidden).toBe(false); expect(card.textContent).toMatch(/Course arrêtée : tu gardes tes gains/);
    // Quitter on the end card closes the screen, without paying twice.
    card.querySelector<HTMLElement>('[data-benny-run-quit]')!.click();
    expect(activity.active).toBe(false); expect(finished).toHaveLength(1);
  });
  it('pays the run too when the cross is pressed during it, but closes at once from the start card', () => {
    const {activity, step, finished} = mount(50);
    document.querySelector<HTMLElement>('[data-benny-run-exit]')!.click();
    expect(activity.active).toBe(false); expect(finished).toHaveLength(0);
    activity.open(); document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); step(100);
    document.querySelector<HTMLElement>('[data-benny-run-exit]')!.click();
    expect(finished).toHaveLength(1); expect(activity.active).toBe(true);
  });
  it('starts every run at full quality, even after a slow run softened the picture (lot 2.2)', () => {
    Object.defineProperty(window, 'devicePixelRatio', {value: 2, configurable: true});
    let now = 1000; const frames: (() => void)[] = [];
    const activity = mountBennyRunActivity(document.body, {opening: false, clock: () => now, frame: f => frames.push(f), best: () => 50});
    const canvas = document.querySelector<HTMLCanvasElement>('[data-benny-run-canvas]')!;
    canvas.getBoundingClientRect = () => ({x: 0, y: 0, left: 0, top: 0, right: 390, bottom: 844, width: 390, height: 844, toJSON: () => ({})});
    activity.open();
    const step = (ms: number, gap: number) => { for (let t = 0; t < ms; t += gap) { now += gap; vi.advanceTimersByTime(gap); for (const f of frames.splice(0)) f(); } };
    document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); step(100, 16);
    expect(canvas.width).toBe(780);
    // Every frame 45 ms apart for long enough: the walls go wider, then the picture softer.
    for (let i = 0; i < 8; i++) { const g = activity.game!; g.entities = []; g.nextSpawnZ = Infinity; g.holes = []; g.pits = []; g.fords = []; step(45 * 60, 45); }
    expect(canvas.width).toBeLessThan(780);
    document.querySelector<HTMLElement>('[data-benny-run-pause]')!.click(); document.querySelector<HTMLElement>('[data-benny-run-quit]')!.click();
    document.querySelector<HTMLElement>('[data-benny-run-again]')!.click();
    expect(canvas.width).toBe(780);
    Object.defineProperty(window, 'devicePixelRatio', {value: 1, configurable: true});
  });
  it('bumps the coin counter in Web Animations, without making the page lay itself out (lot 2.5)', () => {
    const animate = vi.fn(), read = vi.fn(() => 0);
    Object.defineProperty(HTMLElement.prototype, 'animate', {value: animate, configurable: true});
    const {activity, step} = mount(50);
    document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); step(100);
    const counter = document.querySelector<HTMLElement>('.benny-run-coins')!;
    Object.defineProperty(counter, 'offsetWidth', {get: read, configurable: true});
    activity.game!.coins += 3; step(100);
    expect(animate).toHaveBeenCalled(); expect(read).not.toHaveBeenCalled();
    delete (HTMLElement.prototype as {animate?: unknown}).animate;
  });
  it('puts the start button’s words back when the phone was turned sideways while loading (lot 2.6)', () => {
    let now = 1000; const frames: (() => void)[] = [];
    const activity = mountBennyRunActivity(document.body, {opening: false, clock: () => now, frame: f => frames.push(f), best: () => 50, waitForArt: 2000});
    activity.open();
    const go = document.querySelector<HTMLButtonElement>('[data-benny-run-start]')!, label = go.textContent;
    go.click(); expect(go.textContent).toBe('Chargement…'); expect(go.disabled).toBe(true);
    upright(844, 390);
    for (let t = 0; t < 2500; t += 120) { now += 120; vi.advanceTimersByTime(120); frames.splice(0); }
    expect(go.textContent).toBe(label); expect(go.disabled).toBe(false); expect(activity.playing).toBe(false);
  });
  it('names the first three dodges, shows the run’s winnings on the pause card and the rewarded runs left on the start card (lot 2.7)', () => {
    let now = 1000; const frames: (() => void)[] = [];
    const activity = mountBennyRunActivity(document.body, {opening: false, clock: () => now, frame: f => frames.push(f), best: () => 50, rewardedLeft: () => ({left: 2, perDay: 3})});
    activity.open();
    expect(document.querySelector('[data-benny-run-card]')!.textContent).toMatch(/Encore 2 courses récompensées aujourd’hui sur 3\./);
    const step = (ms: number) => { for (let t = 0; t < ms; t += 16) { now += 16; vi.advanceTimersByTime(16); for (const f of frames.splice(0)) f(); } };
    document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); step(100);
    const g = activity.game!, pop = document.querySelector<HTMLElement>('.benny-run-pop')!;
    g.entities = []; g.nextSpawnZ = Infinity; step(3000);
    // A barrier jumped over: « Esquive ! ».
    g.entities.push({id: 9500, kind: 'barrier', lane: g.lane, z: g.distance + 4}); document.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowUp', bubbles: true})); step(900);
    expect(g.dodges).toBe(1); expect(pop.textContent).toMatch(/Esquive !/);
    g.coins = 7; g.hearts = 1;
    document.querySelector<HTMLElement>('[data-benny-run-pause]')!.click();
    expect(document.querySelector('[data-benny-run-card]')!.textContent).toMatch(/Tu as gagné 7 pièces et 1 Cœur pendant cette course\./);
  });
  it('says on the start card when no rewarded run is left today', () => {
    mountBennyRunActivity(document.body, {opening: false, clock: () => 0, frame: () => 1, rewardedLeft: () => ({left: 0, perDay: 3})}).open();
    expect(document.querySelector('[data-benny-run-card]')!.textContent).toMatch(/Plus de course récompensée aujourd’hui : tu cours pour le plaisir\./);
  });
  it('plays a shock wave at full pace: no slow motion, and its strikes freeze nothing', () => {
    const {activity, step, key} = mount(50);
    document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); step(100);
    const g = activity.game!; g.entities = []; g.nextSpawnZ = Infinity; for (const w of g.walls) w.runnable = true;
    key('ArrowLeft'); key('ArrowLeft'); expect(g.wall).not.toBeNull();
    for (const lane of [0, 1, 2]) g.entities.push({id: 9100 + lane, kind: 'ember', lane, z: g.distance + 3});
    key('ArrowDown'); step(200);
    const before = g.at; step(160); const slow = g.at - before;
    step(900); const after = g.at; step(160); const full = g.at - after;
    expect(g.foes).toBe(3); expect(slow).toBeGreaterThan(full * .9); expect(full).toBeGreaterThan(140); // The shock wave never slows the run.
  });
  it('answers one move per finger down: a turn without lifting the finger does nothing, a new touch answers again', () => {
    const {activity, step} = mount(50);
    document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); step(100);
    const g = activity.game!, canvas = document.querySelector('canvas')!, lane = g.lane;
    const at = (type: string, x: number, y: number) => canvas.dispatchEvent(new PointerEvent(type, {bubbles: true, clientX: x, clientY: y, pointerId: 1}));
    at('pointerdown', 100, 300); at('pointermove', 125, 300); expect(g.lane).toBe(lane + 1);
    at('pointermove', 160, 300); expect(g.lane).toBe(lane + 1); // Still the same swipe, a little longer.
    at('pointermove', 160, 270); at('pointerup', 160, 270); expect(g.airUntil).toBeLessThanOrEqual(g.at); // Then up, without lifting: nothing.
    at('pointerdown', 200, 300); at('pointermove', 200, 260); at('pointerup', 200, 260); expect(g.airUntil).toBeGreaterThan(g.at); // A new touch: up.
  });
  it('moves one lane per swipe: holding the finger and going on the same way does not move her again', () => {
    const {activity, step} = mount(50);
    document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); step(100);
    const g = activity.game!, canvas = document.querySelector('canvas')!, lane = g.lane;
    const at = (type: string, x: number, y: number) => canvas.dispatchEvent(new PointerEvent(type, {bubbles: true, clientX: x, clientY: y, pointerId: 1}));
    at('pointerdown', 100, 300); at('pointermove', 125, 300); expect(g.lane).toBe(lane + 1);
    for (let x = 150; x <= 400; x += 25) at('pointermove', x, 300); // A long hold, the finger going on to the right.
    expect(g.lane).toBe(lane + 1); expect(g.wall).toBeNull(); // A second move would have taken her up the edge wall.
    at('pointerup', 400, 300);
  });
  it('says so at once when the run beats the record, and turns the score gold', () => {
    const {activity, step, sounds} = mount(50);
    document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); step(100);
    const g = activity.game!, score = document.querySelector<HTMLElement>('.benny-run-score')!;
    step(100); expect(score.classList.contains('benny-run-beaten')).toBe(false);
    g.score = 51; step(50);
    expect(score.classList.contains('benny-run-beaten')).toBe(true); expect(sounds).toContain('power');
    expect(document.querySelector('.benny-run-pop')?.textContent ?? '').toMatch(/Nouveau record/);
  });
  it('pauses by itself when the window loses the focus (the control centre, a call)', () => {
    const {activity, step} = mount(50);
    document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); step(100);
    const g = activity.game!; window.dispatchEvent(new Event('blur')); const at = g.at;
    expect(activity.playing).toBe(false); expect(document.querySelector<HTMLElement>('[data-benny-run-card]')!.hidden).toBe(false);
    step(500); expect(g.at).toBe(at);
  });
  it('pauses on the button, then counts 3, 2, 1 before the run goes on', () => {
    const {activity, step} = mount(50);
    document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); step(100);
    const g = activity.game!;
    document.querySelector<HTMLElement>('[data-benny-run-pause]')!.click();
    const card = document.querySelector<HTMLElement>('[data-benny-run-card]')!, at = g.at;
    expect(card.hidden).toBe(false); expect(activity.playing).toBe(false);
    step(500); expect(g.at).toBe(at);
    document.querySelector<HTMLElement>('[data-benny-run-resume]')!.click();
    expect(card.hidden).toBe(true); expect(document.querySelector('.benny-run-pop')!.textContent).toBe('3');
    step(1000); expect(g.at).toBe(at); expect(activity.playing).toBe(false);
    step(600); expect(activity.playing).toBe(true); expect(g.at).toBeGreaterThan(at);
  });
  it('pauses held sideways and refuses to start until the iPhone is upright again', () => {
    upright(844, 390);
    const {activity} = mount(50);
    window.dispatchEvent(new Event('resize'));
    expect(document.querySelector<HTMLElement>('[data-benny-run-turn]')!.hidden).toBe(false);
    document.querySelector<HTMLElement>('[data-benny-run-start]')?.click();
    expect(activity.playing).toBe(false);
  });
});

/** The meadow's decor of 30 Nov. 2026 drawn through a 2D context that answers everything (happy-dom draws nothing), every picture
 *  loading at once: the paintings it draws from are noted by their file. */
describe('« Benny Rampage »: the meadow’s decor on the screen', () => {
  const descriptors = (['src', 'complete', 'naturalWidth', 'naturalHeight', 'decode'] as const).map(k => [k, Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, k)] as const);
  afterEach(() => { for (const [k, d] of descriptors) { if (d) Object.defineProperty(HTMLImageElement.prototype, k, d); else delete (HTMLImageElement.prototype as unknown as Record<string, unknown>)[k]; } vi.restoreAllMocks(); });
  function paintedCanvas(): Set<string> {
    const drawn = new Set<string>(), gradient = {addColorStop: () => undefined, setTransform: () => undefined};
    const k2d = new Proxy({} as Record<string | symbol, unknown>, {
      get: (target, name) => name in target ? target[name] : name === 'createRadialGradient' || name === 'createLinearGradient' || name === 'createPattern' ? () => gradient
        : name === 'drawImage' ? (image: {src?: string}) => { if (image?.src) drawn.add(image.src); } : name === 'measureText' ? () => ({width: 10}) : name === 'getTransform' ? () => ({a: 1, b: 0, c: 0, d: 1, e: 0, f: 0}) : () => undefined,
      set: (target, name, value) => { target[name] = value; return true; },
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) => kind === '2d' ? k2d : null) as never);
    // Every picture loads at once (a moment after its address is set).
    const own = new WeakMap<HTMLImageElement, string>();
    Object.defineProperty(HTMLImageElement.prototype, 'src', {configurable: true, get(this: HTMLImageElement) { return own.get(this) ?? ''; },
      set(this: HTMLImageElement, value: string) { own.set(this, value); if (value) setTimeout(() => this.onload?.(new Event('load')), 0); }});
    for (const [k, v] of [['complete', true], ['naturalWidth', 256], ['naturalHeight', 64]] as const) Object.defineProperty(HTMLImageElement.prototype, k, {configurable: true, get: () => v});
    Object.defineProperty(HTMLImageElement.prototype, 'decode', {configurable: true, value: () => Promise.resolve()});
    return drawn;
  }
  const settle = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
  it('draws a rolling hay bale, a ford, a rope bridge falling behind Benny and the ruins from their paintings, and their burst and splash', async () => {
    const drawn = paintedCanvas();
    const {activity, step} = mount(50);
    document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); step(100); await settle(); step(50); await settle();
    const g = activity.game!, d = g.distance, other = g.lane === 0 ? 2 : 0;
    g.nextSpawnZ = Infinity; g.holes = []; g.pits = [];
    const bale = {id: 9101, kind: 'fireball' as const, lane: other, z: d + 30, bale: true, rolling: true};
    g.entities = [bale, {id: 9102, kind: 'pillar', lane: other, z: d + 45, ruin: true}, {id: 9103, kind: 'barrier', lane: other, z: d + 50, rock: 'up', ruin: true},
      {id: 9104, kind: 'beam', lane: other, z: d + 55, ruin: true}];
    g.fords = [{from: d + 8, to: d + 13, stones: [g.lane], jump: {from: d + 10, to: d + 10.5}}];
    g.bridges = [{from: d - 20, to: d + 40}];
    g.walls.push({side: 'left', from: d, to: d + 60, runnable: true, ruin: true});
    step(300);
    g.events.push({type: 'burst', entity: bale}, {type: 'splash', lane: g.lane, z: g.distance});
    step(200);
    for (const file of ['foin', 'gue', 'pont', 'ruines', 'gue-berge-pres', 'gue-berge-loin']) expect([...drawn].some(url => url.endsWith(`assets/benny-run/${file}.webp`)), file).toBe(true);
    expect(g.over).toBe(false);
  });
});

describe('« Benny Rampage »: the shock wave on the screen (owner, 2 Dec. 2026)', () => {
  it('writes no word for it any more: its look alone shows it', () => {
    const source = readFileSync('src/ui/BennyRunActivity.ts', 'utf8');
    expect(source).not.toMatch(/word\(['`]Onde de choc/);
    expect(source).toMatch(/case 'shockwave': \{[\s\S]{0,1200}impactStar\(/);
  });
});
