import {describe, expect, it} from 'vitest';
import {advanceBennyRun, BENNY_RUN as C, DECOR_MOMENTS, hiddenAfter, holeAt, inAir, layRunMoment, RUN_MOMENTS, runInput, runnableAt, startBennyRun, takeRunEvents, waterAt,
  type BennyRun, type DecorMoment, type RunEntity, type RunKind} from '../src/simulation/bennyRun';
import {itAll} from './cases';

/**
 * The meadow's decor (owner, 30 Nov. 2026): hay bales rolling down towards Benny, fords across the road, and five big moments made only
 * of decor (« Mettre autant de créatures mais mettre de vrais moments avec uniquement du décor »).
 */

/** A run with nothing laid out by chance (as in tests/benny-run.test.ts): the test places what it needs, `ahead` metres ahead of Benny. */
function quiet(seed = 7): BennyRun {
  const g = startBennyRun(0, seed); g.entities = []; g.fords = []; g.pits = []; g.holes = []; g.bridges = []; g.moments = []; g.ledges = []; g.platforms = []; g.nextSpawnZ = Infinity; g.nextSettingAt = Infinity; g.nextChallengeAt = Infinity; g.calmTo = 0;
  for (const w of g.walls) w.runnable = true; g.wallsTo = {left: 1e9, right: 1e9}; g.walls.push({side: 'left', from: 0, to: 1e9, runnable: true}, {side: 'right', from: 0, to: 1e9, runnable: true});
  return g;
}
const place = (g: BennyRun, kind: RunKind, lane: number, ahead: number, extra: Partial<RunEntity> = {}) => {
  const e: RunEntity = {id: g.nextId++, kind, lane, z: g.distance + ahead, ...extra}; g.entities.push(e); return e;
};
const run = (g: BennyRun, ms: number) => advanceBennyRun(g, g.at + ms);
const FOES = new Set<RunKind>(['dragonnet', 'chest', 'ember', 'flyer']);
const until = (g: BennyRun, done: () => boolean) => { for (let i = 0; i < 5000 && !done() && !g.over; i++) run(g, C.step); };

describe('hay bales rolling down the meadow', () => {
  it('jumped: unharmed; met on the ground: a bump of the decor', () => {
    const g = quiet(); run(g, C.introMs);
    const bale = place(g, 'fireball', 1, 50, {bale: true});
    until(g, () => bale.z - g.distance < 3); expect(bale.rolling).toBe(true);
    runInput(g, g.at, 'up'); run(g, 800);
    expect(g.lastBumpAt).toBeNull(); expect(g.hits).toEqual({decor: 0, creature: 0, lapin: 0});
    place(g, 'fireball', 1, 20, {bale: true}); run(g, 1500);
    expect(takeRunEvents(g).find(e => e.type === 'bump')).toMatchObject({cause: 'decor', entity: {bale: true}});
    expect(g.hits).toEqual({decor: 1, creature: 0, lapin: 0});
  });
  it('a step aside lets it roll past', () => {
    const g = quiet(); run(g, C.introMs);
    const bale = place(g, 'fireball', 1, 40, {bale: true});
    until(g, () => bale.z - g.distance < 8); runInput(g, g.at, 'left'); run(g, 1500);
    expect(g.lastBumpAt).toBeNull();
  });
  itAll(['dash', 'bubble'] as const)('bursts into straw when the %s meets it, without a bump', power => {
    const g = quiet(); run(g, C.introMs); g.active = {power, until: Infinity};
    const bale = place(g, 'fireball', 1, 30, {bale: true}); run(g, 2500);
    const events = takeRunEvents(g);
    expect(events).toContainEqual({type: 'burst', entity: bale});
    expect(g.entities).not.toContain(bale); expect(g.lastBumpAt).toBeNull(); expect(g.hits).toEqual({decor: 0, creature: 0, lapin: 0});
  });
  it('a fireball, a snowball or a cart never bursts', () => {
    const g = quiet(); run(g, C.introMs); g.active = {power: 'dash', until: Infinity};
    place(g, 'fireball', 1, 30); run(g, 2500);
    expect(takeRunEvents(g).some(e => e.type === 'burst')).toBe(false);
  });
});

describe('fords', () => {
  const ford = (g: BennyRun, ahead: number, stones: number[], jump?: [number, number]) => {
    const from = g.distance + ahead, f = {from, to: from + 5, stones, ...(jump ? {jump: {from: from + jump[0], to: from + jump[1]}} : {})};
    g.fords.push(f); return f;
  };
  it('is crossed on its stones unharmed', () => {
    const g = quiet(); run(g, C.introMs); ford(g, 10, [1]);
    run(g, 2000); expect(g.over).toBe(false); expect(g.fallFrom).toBeNull();
  });
  it('into the water on foot: a splash, the fall and the end of the run, by the decor', () => {
    const g = quiet(); run(g, C.introMs); const f = ford(g, 10, [0]);
    run(g, 1500); const events = takeRunEvents(g).map(e => e.type);
    expect(events).toContain('splash'); expect(events).toContain('fall');
    run(g, C.fallMs + 50); expect(g.over).toBe(true); expect(g.endCause).toBe('decor'); expect(g.hits).toEqual({decor: 0, creature: 0, lapin: 0});
    // (The end scene is told she fell into the water, not into the void.)
    expect(takeRunEvents(g).find(e => e.type === 'caught')).toMatchObject({entity: {kind: 'hole'}, into: 'water'});
    expect(waterAt(g, 1, f.from + 1)).toBe(f); expect(waterAt(g, 0, f.from + 1)).toBeUndefined();
  });
  it('is jumped from the bank, unharmed (its water never longer than a jump at the start speed)', () => {
    expect(C.fordLen[1] + 1).toBeLessThanOrEqual(C.speedStart * C.jumpMs / 1000);
    const g = quiet(); const f = ford(g, 10, [0]); f.to = f.from + C.fordLen[1];
    until(g, () => f.from - g.distance < .8); runInput(g, g.at, 'up'); run(g, 2000);
    expect(g.over).toBe(false); expect(g.fallFrom).toBeNull();
  });
  it('a jump just too late at the bank still counts, as at a gap', () => {
    const g = quiet(); run(g, C.introMs); const f = ford(g, 10, [0]);
    until(g, () => g.distance >= f.from); expect(g.fallFrom).not.toBeNull();
    runInput(g, g.at, 'up'); expect(g.fallFrom).toBeNull(); expect(inAir(g)).toBe(true);
  });
  itAll(['wall', 'flight', 'dash'] as const)('no fall into it on a wall, flying or charging: %s', how => {
    const g = quiet(); run(g, C.introMs); g.lane = 0;
    if (how === 'wall') { runInput(g, g.at, 'left'); expect(g.wall).not.toBeNull(); } else g.active = {power: how, until: Infinity};
    ford(g, 4, [2]); run(g, 1200);
    expect(g.fallFrom).toBeNull(); expect(g.over).toBe(false);
  });
  it('the water between two stones of the last ford is jumped in the stones’ lane too', () => {
    const g = quiet(); run(g, C.introMs); const f = ford(g, 10, [1], [2, 4]);
    expect(waterAt(g, 1, f.from + 1)).toBeUndefined(); expect(waterAt(g, 1, f.from + 3)).toBe(f);
    run(g, 1500); expect(g.fallFrom).not.toBeNull();
    const h = quiet(); run(h, C.introMs); const k = ford(h, 10, [1], [2, 4]);
    until(h, () => k.from + 2 - h.distance < .8); runInput(h, h.at, 'up'); run(h, 1500);
    expect(h.fallFrom).toBeNull(); expect(h.over).toBe(false);
  });
});

/** Reads the road of a run without playing it (Benny cannot be hurt, carried past gaps and fords); every thing laid is noted once. */
function readRoad(seed: number, ms: number) {
  const g = startBennyRun(0, seed), seen = new Map<number, RunEntity>(), moments = new Map<number, {kind: string; from: number; to: number}>();
  const fords = new Map<number, BennyRun['fords'][number]>(), pits: BennyRun['pits'] = [], holes: BennyRun['holes'] = [];
  for (let t = 100; t <= ms; t += 100) {
    g.over = false; g.fallFrom = null; g.lastBumpAt = null; advanceBennyRun(g, t); takeRunEvents(g);
    const gap = holeAt(g) ?? waterAt(g); if (gap) g.distance = gap.to;
    for (const e of g.entities) if (!seen.has(e.id) && !e.knock && !e.rolling) seen.set(e.id, {...e});
    for (const m of g.moments) if (!moments.has(m.from)) moments.set(m.from, {...m});
    for (const f of g.fords) fords.set(f.from, f);
    for (const p of g.pits) if (!pits.some(o => o.from === p.from && o.lane === p.lane)) pits.push({...p});
    for (const h of g.holes) if (!holes.some(o => o.from === h.from)) holes.push({...h});
  }
  return {g, things: [...seen.values()], moments: [...moments.values()], fords: [...fords.values()], pits, holes};
}

describe('the meadow’s traps and big moments of decor', () => {
  const roads = [11, 12, 13, 14, 15, 16, 17, 18].map(seed => readRoad(seed * 7919, 240_000));
  it('lays fords with one or two lanes of stones, never none nor all', () => {
    const fords = roads.flatMap(r => r.fords);
    expect(fords.length).toBeGreaterThan(20);
    for (const f of fords) { expect(f.stones.length).toBeGreaterThanOrEqual(1); expect(f.stones.length).toBeLessThan(3); expect(f.to - f.from).toBeLessThanOrEqual(C.fordLen[1] + 1e-9); }
  });
  it('lays hay bales in the meadow, and no gust, geyser, fireball or snowball there (refused or kept for the other worlds)', () => {
    const things = roads.flatMap(r => r.things);
    expect(things.filter(e => e.bale).length).toBeGreaterThan(50);
    expect(things.filter(e => e.kind === 'fireball' && !e.bale && !e.cart)).toHaveLength(0);
    expect(things.filter(e => e.geyser || e.snow)).toHaveLength(0);
    for (const r of roads) { expect(r.g.setting).toBe('grotte'); expect(r.g.gusts).toHaveLength(0); }
  });
  it('lays nothing but coins in the calm start, and no big moment there', () => {
    for (const r of roads) {
      expect(r.things.filter(e => e.z < C.calmLen).every(e => e.kind === 'coin' || e.kind === 'wallCoin')).toBe(true);
      expect(r.moments.every(m => m.from >= C.calmLen)).toBe(true);
      expect([...r.fords, ...r.pits, ...r.holes].every(f => f.from >= C.calmLen)).toBe(true);
    }
  });
  it('draws the five moments of decor more often than the older ones (past the first, a rain of coins)', () => {
    const later = roads.flatMap(r => r.moments.slice(1).map(m => m.kind));
    const decor = later.filter(k => (DECOR_MOMENTS as readonly string[]).includes(k)).length;
    expect(decor).toBeGreaterThan(later.length - decor);
    for (const kind of DECOR_MOMENTS) expect(later).toContain(kind);
    expect(RUN_MOMENTS[0]).toBe('coinRain');
    for (const r of roads) expect(r.moments[0]?.kind).toBe('coinRain');
  });
  it('lays no creature inside a moment of decor', () => {
    for (const r of roads) for (const m of r.moments) if ((DECOR_MOMENTS as readonly string[]).includes(m.kind)) {
      expect(r.things.filter(e => FOES.has(e.kind) && e.z >= m.from && e.z <= m.to), `${m.kind} at ${m.from}`).toHaveLength(0);
    }
  });
});

/** One big moment laid on an empty road from 40 m ahead, as the game lays them. */
function laid(kind: DecorMoment, seed: number, speed: number = C.speedStart) {
  const g = quiet(seed); g.speed = speed; const before = g.nextId, z = g.distance + 40;
  const end = layRunMoment(g, kind, z);
  return {g, z, end, things: g.entities.filter(e => e.id >= before)};
}
const CASES = DECOR_MOMENTS.flatMap(kind => [1, 2, 3, 4, 5, 6].flatMap(seed => ([C.speedStart, C.speedMax] as number[]).map(speed => [kind, seed, speed] as const)));

describe('the five big moments of decor', () => {
  itAll(CASES)('%s (seed %s, %s m/s): only decor, always a way through', (kind, seed, speed) => {
    const {g, z, end, things} = laid(kind, seed, speed);
    expect(things.filter(e => FOES.has(e.kind))).toHaveLength(0);
    expect(g.moments.at(-1)).toEqual({kind, from: z, to: end});
    expect(end).toBeGreaterThan(z + 40);
    // A row of three pillars has both walls runnable around it (the way on); any other row leaves a lane without a thing to go round.
    const rows = new Map<number, RunEntity[]>(); for (const e of things) if (e.lane >= 0 && e.lane < g.lanes && e.kind !== 'coin') rows.set(e.z, [...(rows.get(e.z) ?? []), e]);
    for (const [rz, row] of rows) {
      const pillars = new Set(row.filter(e => e.kind === 'pillar').map(e => e.lane));
      if (pillars.size === g.lanes) for (const side of ['left', 'right'] as const) for (const at of [rz - 25, rz, rz + 5]) expect(runnableAt(g, side, at)).toBe(true);
      else expect(pillars.size).toBeLessThan(g.lanes);
    }
    // Never the three lanes of a plank bridge given way at one place, and each ford has its stones.
    for (const p of g.pits) expect(g.pits.filter(o => o !== p && o.from < p.to && p.from < o.to).length).toBeLessThan(g.lanes - 1);
    for (const f of g.fords) { expect(f.stones.length).toBeGreaterThanOrEqual(1); expect(f.stones.length).toBeLessThan(g.lanes); }
    // Every gap and every stretch of water is short enough to jump.
    for (const h of g.holes) expect(h.to - h.from).toBeLessThanOrEqual(C.speedStart * C.jumpMs / 1000 - 1);
    for (const f of g.fords) expect(f.to - f.from).toBeLessThanOrEqual(C.speedStart * C.jumpMs / 1000 - 1);
  });
  it('the hill of bales: bales alone, then by two, then a row of three, and two bales with a fence at the end', () => {
    const {things} = laid('hayHill', 3);
    const rows = new Map<number, RunEntity[]>(); for (const e of things) if (e.kind !== 'coin') rows.set(Math.round(e.z * 10), [...(rows.get(Math.round(e.z * 10)) ?? []), e]);
    const sizes = [...rows.values()].map(r => r.length);
    expect(sizes.slice(0, 3)).toEqual([1, 1, 1]); expect(sizes.slice(3, 5)).toEqual([2, 2]); expect(sizes[5]).toBe(3);
    expect(things.filter(e => e.kind === 'barrier')).toHaveLength(1);
    expect(things.filter(e => e.kind === 'fireball').every(e => e.bale)).toBe(true);
  });
  it('the river: three fords, the stones in another lane each time, solid all across (no more water to jump, 2 Dec. 2026), a pot on each islet', () => {
    const {g, things} = laid('river', 5);
    expect(g.fords).toHaveLength(3);
    expect(new Set(g.fords.map(f => f.stones[0])).size).toBe(3);
    expect(g.fords.map(f => !!f.jump)).toEqual([false, false, false]);
    expect(things.filter(e => e.kind === 'pot')).toHaveLength(2);
  });
  it('the ruins: falling stones, rows of pillars with the way through moving over, a row of three past a ruined wall, a low arch', () => {
    const {g, things} = laid('ruins', 4);
    expect(things.filter(e => e.rock).length).toBe(2);
    expect(things.filter(e => e.kind !== 'coin' && e.kind !== 'wallCoin').every(e => e.ruin)).toBe(true);
    expect(things.filter(e => e.kind === 'beam')).toHaveLength(3);
    expect(g.walls.some(w => w.ruin && w.runnable)).toBe(true);
  });
  it('the plank bridge: planks giving way ahead and holes to jump, the bridge known to the drawing', () => {
    const {g, z, end} = laid('plankBridge', 6);
    expect(g.bridges).toEqual([{from: z, to: end}]);
    expect(g.pits.length).toBeGreaterThanOrEqual(5); expect(g.pits.every(p => !p.open)).toBe(true);
    expect(g.holes).toHaveLength(2);
  });
  it('the steeplechase: fences and logs across the road, closer and closer (past a log, never closer than the room to see what comes), then a fence and a short hole', () => {
    const {g, things} = laid('steeple', 2, C.speedMax);
    const rows = [...new Set(things.filter(e => e.kind === 'barrier' || e.kind === 'beam').map(e => e.z))].sort((a, b) => a - b);
    expect(rows).toHaveLength(5);
    const gaps = rows.slice(1).map((r, i) => r - rows[i]);
    // (Since 2 Dec. 2026, past each log, at least `hiddenMs` of running: nothing hidden behind its gable.)
    expect(gaps[2]).toBeLessThanOrEqual(gaps[0]); for (const i of [1, 3]) expect(gaps[i]).toBeGreaterThanOrEqual(hiddenAfter(C.speedMax) - 1e-9);
    expect(g.holes).toHaveLength(1); expect(g.holes[0].from).toBeGreaterThan(rows[4]);
  });
});
