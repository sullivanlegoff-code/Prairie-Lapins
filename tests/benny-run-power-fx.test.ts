// @vitest-environment happy-dom
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createPowerFx, FX, FX_CAPACITY, FxPool, powerView} from '../src/ui/bennyRunPowerFx';
import {mountBennyRunActivity} from '../src/ui/BennyRunActivity';

/** A 2D context that answers everything and draws nothing (happy-dom has none): so that the run's frames are really drawn. */
function fakeCanvas() {
  const gradient = {addColorStop: () => undefined};
  const k2d = new Proxy({} as Record<string | symbol, unknown>, {
    get: (target, name) => name in target ? target[name] : name === 'createRadialGradient' || name === 'createLinearGradient' || name === 'createPattern' ? () => gradient
      : name === 'measureText' ? () => ({width: 10}) : name === 'getTransform' ? () => ({a: 1, b: 0, c: 0, d: 1, e: 0, f: 0}) : () => undefined,
    set: (target, name, value) => { target[name] = value; return true; },
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) => kind === '2d' ? k2d : null) as never);
}

describe('« Benny Rampage »: the powers seen on Benny (30 Nov. 2026)', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('keeps its particles in a pool of fixed size, never growing it', () => {
    const pool = new FxPool();
    const arrays = [pool.x, pool.y, pool.vx, pool.vy, pool.born, pool.life, pool.r, pool.grow, pool.fall, pool.kind];
    for (let i = 0; i < FX_CAPACITY * 6; i++) pool.spawn(FX.ember, i, i, 0, 0, 1000, 500, 4);
    expect(pool.capacity).toBe(FX_CAPACITY); expect(pool.alive(1100)).toBe(FX_CAPACITY);
    for (const a of arrays) expect(a.length).toBe(FX_CAPACITY);
    // The newest ones are kept (the oldest slots reused), and they die out.
    expect(Math.max(...pool.x)).toBe(FX_CAPACITY * 6 - 1); expect(pool.alive(1600)).toBe(0);
    pool.clear(); expect(pool.alive(1100)).toBe(0);
  });

  it('bursts the bubble where it was drawn, into droplets, and the dash and magnet starts stay in the pool', () => {
    const fx = createPowerFx(), view = powerView(), c = {} as CanvasRenderingContext2D;
    Object.assign(view, {power: 'bubble', since: 5000, left: 9000, x: 200, feet: 300, s: 50});
    fx.front(c, view, 1000, 1 / 60);
    fx.pop(1000); expect(fx.pool.alive(1050)).toBeGreaterThanOrEqual(12);
    let drops = 0; for (let i = 0; i < fx.pool.capacity; i++) if (fx.pool.kind[i] === FX.drop && fx.pool.life[i] > 0) drops++;
    expect(drops).toBeGreaterThan(8);
    // Once burst, a second burst does nothing (the bubble is gone).
    const before = fx.pool.alive(1050); fx.pop(1000); expect(fx.pool.alive(1050)).toBe(before);
    for (let i = 0; i < 50; i++) { fx.start('dash', view, 2000 + i); fx.start('magnet', view, 2000 + i); }
    expect(fx.pool.alive(2100)).toBeLessThanOrEqual(FX_CAPACITY);
    fx.reset(); expect(fx.pool.alive(2100)).toBe(0);
  });

  describe('on the run’s screen', () => {
    let now = 1000; const frames: (() => void)[] = [];
    beforeEach(() => {
      Object.defineProperty(window, 'innerWidth', {value: 390, configurable: true}); Object.defineProperty(window, 'innerHeight', {value: 844, configurable: true});
      vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']}); now = 1000; frames.length = 0;
    });
    afterEach(() => { document.body.innerHTML = ''; vi.useRealTimers(); });
    function mount(sounds: [string, number][]) {
      const activity = mountBennyRunActivity(document.body, {opening: false, clock: () => now, frame: step => frames.push(step), best: () => 50, sound: (kind, pitch = 1) => sounds.push([kind, pitch])});
      activity.open(); document.querySelector<HTMLElement>('[data-benny-run-start]')!.click();
      const step = (ms: number) => { for (let t = 0; t < ms; t += 16) { now += 16; vi.advanceTimersByTime(16); const pending = frames.splice(0); for (const f of pending) f(); } };
      return {activity, step};
    }

    it('has no laboratory handle in the normal game', () => {
      const {activity} = mount([]);
      expect((window as unknown as {__bennyRun?: unknown}).__bennyRun).toBeUndefined();
      activity.dispose();
    });

    it('bursts the bubble with a little pop when it shields Benny from a bump, and draws every power without a fault', () => {
      fakeCanvas();
      const sounds: [string, number][] = [], {activity, step} = mount(sounds); step(100);
      const g = activity.game!; expect(g.tutorial).toBeNull();
      g.entities = [{id: 9001, kind: 'power', lane: g.lane, z: g.distance + 1.5, power: 'bubble'}]; step(400);
      expect(g.active?.power).toBe('bubble'); expect(sounds.some(([kind, pitch]) => kind === 'dodge' && pitch === 1.6)).toBe(false);
      g.entities = [{id: 9002, kind: 'pillar', lane: g.lane, z: g.distance + 2}]; step(400);
      expect(g.active).toBeNull(); expect(g.lastBumpAt).toBeNull();
      expect(sounds.some(([kind, pitch]) => kind === 'dodge' && pitch === 1.6)).toBe(true);
      // The dash (with its shake and its whoosh) and the magnet, drawn for a while, with coins pulled from the other lanes.
      g.entities = [{id: 9003, kind: 'power', lane: g.lane, z: g.distance + 1.5, power: 'dash'}]; step(300);
      expect(g.active?.power).toBe('dash'); expect(sounds.some(([kind]) => kind === 'whoosh')).toBe(true); step(600);
      g.entities = [{id: 9004, kind: 'power', lane: g.lane, z: g.distance + 1.5, power: 'magnet'}]; step(300);
      expect(g.active?.power).toBe('magnet');
      const other = g.lane === 0 ? 1 : 0;
      for (let i = 0; i < 6; i++) g.entities.push({id: 9100 + i, kind: 'coin', lane: other, z: g.distance + 4 + i * 2});
      step(1200); expect(g.coins).toBeGreaterThan(0);
      activity.dispose();
    });
  });
});
