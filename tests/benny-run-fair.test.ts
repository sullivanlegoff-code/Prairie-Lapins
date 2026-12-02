/**
 * « Benny Rampage », the owner's iPhone test of 2 Dec. 2026: nothing hidden behind a barrier to roll under, room around the fords and
 * always a lane of stones across them, the hay bales bigger, launched from farther and still jumped.
 */
import {describe, expect, it} from 'vitest';
import {advanceBennyRun, BENNY_RUN as C, DECOR_MOMENTS, fordRoom, hiddenAfter, isDanger, layRunMoment, runInput, startBennyRun, takeRunEvents,
  type RunEntity} from '../src/simulation/bennyRun';
import {BALE_GROW, BENNY_SIZE, FAR, hazeAt} from '../src/ui/bennyRunLook';

/** Something that can bump Benny or make her fall, where she meets it (from `from` to `to` m; a thing: one point). */
interface Met {what: string; from: number; to: number}
/** A log to roll under, where she passed under it and how fast. */
interface Log {z: number; speed: number}
interface Ford {from: number; to: number; speed: number; stones: number[]; jump: boolean}

/**
 * Runs a seed's road with Benny unharmed (no bump nor fall counts, no power), noting where she meets everything that can harm her, the
 * logs she passes under and the fords she crosses, with her speed then. `moments`: a big moment whenever one fits (all of them, at all
 * speeds), not every 30 to 45 s.
 */
function ghostRun(seed: number, ms: number, moments = false) {
  const g = startBennyRun(0, seed), met: Met[] = [], logs: Log[] = [], fords = new Map<number, Ford>();
  const watched = new Map<number, RunEntity>(), seenGaps = new Set<string>(), done = new Set<number>(), momentKinds = new Set<string>();
  const gaps: {key: string; from: number; to: number}[] = [];
  const end = () => g.at >= ms;
  while (!end()) {
    const before = g.distance;
    g.entities = g.entities.filter(e => e.kind !== 'power');
    for (const e of g.entities) if (isDanger(e) && !e.knock && !done.has(e.id)) { done.add(e.id); watched.set(e.id, e); }
    advanceBennyRun(g, g.at + C.step); takeRunEvents(g);
    g.over = false; g.fallFrom = null; g.fellInto = null; g.lastBumpAt = null; g.stumbleUntil = 0; g.active = null;
    if (moments) g.nextMomentAt = 0;
    for (const m of g.moments) if (m.from <= g.distance) momentKinds.add(m.kind);
    // Met: gone, or reached (a chest thrown on by a blow is left out: it was struck already).
    for (const [id, e] of watched) {
      if (e.knock) { watched.delete(id); continue; }
      const gone = !g.entities.includes(e);
      if (gone || e.z - g.distance <= C.hitHalf) {
        watched.delete(id);
        if (e.kind === 'beam' && e.z > before - 1) logs.push({z: e.z, speed: g.speed});
        met.push({what: `${e.kind}${e.bale ? ' (botte)' : e.rock ? ' (pierre)' : ''} #${id}`, from: e.z, to: e.z});
      }
    }
    for (const h of g.holes) { const key = `h${h.from}`; if (!seenGaps.has(key)) { seenGaps.add(key); gaps.push({key, from: h.from, to: h.to}); } }
    for (const p of g.pits) { const key = `p${p.lane}:${p.from}`; if (!seenGaps.has(key)) { seenGaps.add(key); gaps.push({key, from: p.from, to: p.to}); } }
    for (const f of g.fords) {
      if (!seenGaps.has(`f${f.from}`)) { seenGaps.add(`f${f.from}`); gaps.push({key: `f${f.from}`, from: f.from, to: f.to}); }
      if (!fords.has(f.from) && g.distance >= f.from) fords.set(f.from, {from: f.from, to: f.to, speed: g.speed, stones: [...f.stones], jump: !!f.jump});
    }
  }
  const reached = gaps.filter(x => x.from <= g.distance).map(x => ({what: x.key, from: x.from, to: x.to}));
  return {g, met: [...met, ...reached], logs, fords: [...fords.values()], momentKinds};
}

/** The tunnels: a log less than `tunnelStep` m after another one is passed in the same roll. */
function lastOfTunnels(logs: Log[]): Log[] {
  const sorted = [...logs].sort((a, b) => a.z - b.z);
  return sorted.filter((l, i) => !(i + 1 < sorted.length && sorted[i + 1].z - l.z <= C.tunnelStep + 1e-6));
}
const inTunnel = (logs: Log[], m: Met) => m.what.startsWith('beam') && logs.some(l => m.from - l.z > 1e-6 && m.from - l.z <= C.tunnelStep + 1e-6);

/** How far into the ramp (ms, past its end for the overtime) the base speed is `speed`. */
function rampMsFor(speed: number): number {
  if (speed > C.speedMax) return C.speedRampMs + (speed - C.speedMax) / C.overtimeSpeed * C.overtimeMs;
  return C.speedRampMs * (1 - (1 - (speed - C.speedStart) / (C.speedMax - C.speedStart)) ** (1 / C.speedEase));
}

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8].map(i => 1000 + i * 7919);
const roads = [...SEEDS.map(seed => ghostRun(seed, 300_000)), ...SEEDS.slice(0, 4).map(seed => ghostRun(seed + 1, 300_000, true))];

describe('Benny Rampage: nothing hidden behind a barrier to roll under (2 Dec. 2026)', () => {
  it('leaves `hiddenMs` of running (`hiddenMin` m at least) past every log and arch with nothing that can harm her, in every lane, at every speed', () => {
    let logsSeen = 0, fastest = 0, checked = 0;
    for (const {met, logs} of roads) {
      for (const log of lastOfTunnels(logs)) {
        logsSeen++; fastest = Math.max(fastest, log.speed);
        const room = hiddenAfter(log.speed);
        // (On the log's own line, beside it, is not past it: a log, a fence and a pot side by side.)
        const near = met.filter(m => m.to > log.z + .05 && m.from < log.z + room - 1e-6 && !inTunnel(logs, m));
        expect(near, `après la poutre à ${log.z.toFixed(1)} m (${log.speed.toFixed(1)} m/s, ${room.toFixed(1)} m)`).toEqual([]);
        checked++;
      }
    }
    expect(logsSeen).toBeGreaterThan(100); expect(checked).toBe(logsSeen);
    // From the start speed to past the ramp.
    expect(fastest).toBeGreaterThan(C.speedMax + 1);
    // About 1 s at any speed, at least 15 m.
    expect(hiddenAfter(C.speedStart)).toBe(C.hiddenMin); expect(hiddenAfter(30)).toBeCloseTo(30);
    expect(C.hiddenMs).toBeGreaterThanOrEqual(900);
  });
  it('the big moments with a log (the ruins’ arch, the steeplechase) leave that room too, at the start speed and past the ramp', () => {
    for (const kind of ['ruins', 'steeple'] as const) for (const speed of [C.speedStart, C.speedMax, 30]) for (const seed of [1, 2, 3]) {
      const g = startBennyRun(0, seed); g.entities = []; g.calmTo = 0; g.speed = speed; const z = g.distance + 40, first = g.nextId;
      layRunMoment(g, kind, z);
      const things = g.entities.filter(e => e.id >= first), beams = things.filter(e => e.kind === 'beam');
      for (const b of beams) {
        const after = things.filter(e => isDanger(e) && e.z > b.z + .01 && e.z < b.z + hiddenAfter(speed) - 1e-6 && !(e.kind === 'beam' && e.z - b.z <= C.tunnelStep));
        expect(after, `${kind} ${speed} m/s`).toEqual([]);
        expect(g.holes.filter(h => h.to > b.z && h.from <= b.z + hiddenAfter(speed))).toEqual([]);
      }
    }
  });
});

describe('Benny Rampage: the fords (2 Dec. 2026)', () => {
  it('always leaves a lane of stones solid from one bank to the other', () => {
    const fords = roads.flatMap(r => r.fords);
    expect(fords.length).toBeGreaterThan(40);
    for (const f of fords) { expect(f.stones.length).toBeGreaterThanOrEqual(1); expect(f.stones.length).toBeLessThan(3); expect(f.jump).toBe(false); }
    // The river's three fords too, at any speed.
    for (const speed of [C.speedStart, C.speedMax]) for (const seed of [1, 2, 3, 4]) {
      const g = startBennyRun(0, seed); g.entities = []; g.calmTo = 0; g.speed = speed; layRunMoment(g, 'river', g.distance + 40);
      expect(g.fords).toHaveLength(3);
      for (const f of g.fords) { expect(f.jump).toBeUndefined(); expect(f.stones.length).toBeGreaterThanOrEqual(1); }
    }
  });
  it('leaves `fordClearMs` of running (`fordClearMin` m at least) before and after each ford with nothing else that can harm her', () => {
    let count = 0;
    for (const {met, fords} of roads) for (const f of fords) {
      const room = fordRoom(f.speed), key = `f${f.from}`;
      const near = met.filter(m => m.what !== key && m.to > f.from - room + 1e-6 && m.from < f.to + room - 1e-6);
      expect(near, `autour du gué ${f.from.toFixed(1)}–${f.to.toFixed(1)} m (${f.speed.toFixed(1)} m/s, ${room.toFixed(1)} m)`).toEqual([]);
      count++;
    }
    expect(count).toBeGreaterThan(40);
    expect(fordRoom(C.speedStart)).toBe(C.fordClearMin); expect(fordRoom(24)).toBeCloseTo(24);
  });
});

describe('Benny Rampage: the hay bales (2 Dec. 2026)', () => {
  it('start rolling farther, out of the fog', () => {
    expect(C.baleFrom).toBeGreaterThanOrEqual(60); expect(C.baleFrom).toBeGreaterThan(C.fireFrom);
    // Clear enough to be seen coming (the fog thickens from 40 m, white at 115 m; things come out of it from 90 m).
    expect(C.baleFrom).toBeLessThan(FAR - 15); expect(hazeAt(C.baleFrom)).toBeLessThan(.3);
    const g = startBennyRun(0, 7); g.entities = []; g.nextSpawnZ = Infinity; g.calmTo = 0; g.nextMomentAt = Infinity; g.nextGuestAt = Infinity;
    const bale: RunEntity = {id: 999, kind: 'fireball', lane: 0, z: g.distance + C.baleFrom + 5, bale: true}; g.entities.push(bale);
    while (bale.z - g.distance > C.baleFrom + .5) advanceBennyRun(g, g.at + C.step);
    expect(bale.rolling).toBeFalsy(); advanceBennyRun(g, g.at + 200); expect(bale.rolling).toBe(true);
  });
  it('are drawn bigger and are still jumped, whenever the jump is taken in the last 0.3 s, at any speed', () => {
    expect(BALE_GROW).toBeGreaterThanOrEqual(1.25);
    // The bale drawn: a ball's 1.3 m (src/ui/BennyRunActivity.ts) × its painted box (1.08) × BALE_GROW, about 1.8 m. At the top of her
    // jump, Benny (drawn 2 m tall) has most of her body over it: her middle at least 0.4 m over its top.
    const drawn = 1.3 * 1.08 * BALE_GROW;
    expect(C.jumpHeight + BENNY_SIZE / 2).toBeGreaterThan(drawn + .4);
    for (const speed of [C.speedStart, 17, C.speedMax, C.speedMax + C.overtimeSpeed * C.overtimeMax]) for (const before of [.05, .15, .3]) {
      const g = startBennyRun(0, 7); g.entities = []; g.nextSpawnZ = Infinity; g.calmTo = 0; g.nextMomentAt = Infinity; g.nextGuestAt = Infinity;
      advanceBennyRun(g, C.introMs);
      // At that speed, a bale rolling towards her that she meets in 1.2 s; she jumps `before` s before meeting it.
      g.paceFrom = g.at - rampMsFor(speed); advanceBennyRun(g, g.at + C.step); expect(g.speed).toBeCloseTo(speed, 1);
      const bale: RunEntity = {id: 999, kind: 'fireball', lane: g.lane, z: g.distance + C.hitHalf + (speed + C.fireSpeed) * 1.2, bale: true, rolling: true}; g.entities.push(bale);
      // (At a fixed speed: the ramp held where it gives that speed.)
      const hold = () => { g.paceFrom = g.at + C.step - rampMsFor(speed); };
      let jumped = false;
      while (!g.over && g.entities.includes(bale)) {
        hold();
        const t = (bale.z - g.distance - C.hitHalf) / (speed + C.fireSpeed);
        if (!jumped && t <= before) { runInput(g, g.at, 'up'); jumped = true; }
        advanceBennyRun(g, g.at + C.step);
        if (g.distance > bale.z + 2) break;
      }
      const events = takeRunEvents(g);
      expect(events.some(e => e.type === 'bump'), `${speed} m/s, saut ${before} s avant`).toBe(false);
      expect(g.hits.decor).toBe(0);
    }
  });
});

describe('Benny Rampage: the five moments of decor are still laid (2 Dec. 2026)', () => {
  it('all five come in the ghost runs', () => {
    const kinds = new Set(roads.flatMap(r => [...r.momentKinds]));
    for (const kind of DECOR_MOMENTS) expect(kinds.has(kind), kind).toBe(true);
  });
});
