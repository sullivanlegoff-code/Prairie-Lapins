/**
 * An imperfect automatic player for « Benny Rampage » (30 Nov. 2026), to measure what ends the runs: the road's decor or its
 * creatures (the owner wants runs lost to the decor far more often than to the creatures). Not a test by itself: the balance test
 * (tests/benny-run-balance.test.ts) plays it over fixed seeds.
 *
 * Each step of the rules (1000/120 ms) the bot reads the run (things on the road, gaps, pits, walls) only up to `lookMs` of running
 * ahead. Each thing is noticed when it comes into that view and can be answered only after a reaction time drawn around
 * `reactMs` (± `reactSpread`); `missChance` of the things are answered badly (half forgotten, half answered `lateMs` too late);
 * a creature is struck (a lane change towards it, or a roll into it) `strikeChance` of the time, otherwise left alone. It jumps
 * barriers, rolling balls (hay bales too) and short gaps, rolls under beams, steps aside from pillars, carts and pits, runs up a wall
 * before a row of three pillars or a long gap, and picks up only what lies in its way. The water of a ford is a pit in each lane without
 * stones (it goes to the stones, else jumps), the water between two stones a gap to jump. Its own draw is seeded: a seed plays the same run.
 * The rabbits of the island (1 Dec. 2026): Phoenix's feathers and Feu's flames are jumped like barriers; a helper (Volant, Dadi) is
 * gone to `guestChance` of the time (the edge lane beside it, when it is safe), otherwise left alone.
 */
import {isRunGuestTrap} from '../src/config/bennyRunGuests';
import {advanceBennyRun, BENNY_RUN as C, floorHeight, holeAt, inAir, ledgeHeight, pitAt, reach, runInput, runnableAt, sliding, startBennyRun, waterAt,
  type BennyRun, type HitCause, type RunEntity, type RunFoe, type RunEvent, type RunInput, RUN_FOES} from '../src/simulation/bennyRun';

export interface BotOptions {
  /** The longest run played (ms of game time). */
  maxMs: number;
  /** How far ahead the bot looks, in time of running. */
  lookMs: number;
  /** Reaction time: mean, spread (one standard deviation) and floor. */
  reactMs: number; reactSpread: number; reactMin: number;
  /** Share of things answered badly (half forgotten, half `lateMs` late). */
  missChance: number; lateMs: number;
  /** Share of creatures the bot goes to strike. */
  strikeChance: number;
  /** Share of the helpers (Volant, Dadi) the bot goes to. */
  guestChance: number;
  /** The shortest time between two gestures. */
  gestureGapMs: number;
  /** The bot's own seed is the run's seed mixed with this. */
  botSalt: number;
  /** For a closer look: called with the run and its events after each step and each gesture. */
  trace?: (g: BennyRun, events: RunEvent[]) => void;
}
export const BOT_DEFAULTS: BotOptions = {
  maxMs: 300_000, lookMs: 1100, reactMs: 250, reactSpread: 80, reactMin: 120, missChance: .08, lateMs: 300, strikeChance: .85, guestChance: .5, gestureGapMs: 90, botSalt: 0x5eed,
};

export interface BotResult {
  metres: number; ms: number; hits: Record<HitCause, number>; endCause: HitCause | null;
  /** Whether the run ended by a fall (a gap, a pit or a ford), a decor end. */
  fell: boolean;
  /** Creatures on the road met (each one), decor obstacles met (a row of the same kind across the road counts once, hay bales too; a
   *  gap, a pit or a ford once, the bridge's two pits once), and the metres of road past the calm start lying in stretches of 25 m or more with neither. */
  foes: number; decorThings: number; emptyMetres: number;
  /** The road past the calm start (m), what `emptyMetres` is a share of. */
  roadMetres: number;
  /** The big moments Benny reached, by kind. */
  moments: Record<string, number>;
  /** The rabbits of the island that showed, in order: who, when (ms of game time), on which side, and how it ended (a helper:
   *  `helped` or `missed`; a trap: `trap` once it fell). */
  guests: {species: string; at: number; pace: number; side: string; state: string}[];
  /** The run's time past the calm start (ms): the pace of the speed ramp. */
  pace: number;
}

const isFoe = (e: RunEntity) => e.kind === 'flyer' || RUN_FOES.includes(e.kind as RunFoe);
const DECOR = ['barrier', 'beam', 'pillar', 'fireball'] as const;
const isDecor = (e: RunEntity) => (DECOR as readonly string[]).includes(e.kind);
/** Short gaps and pits are jumped; longer ones are gone round (a pit) or crossed on the walls (a gap). */
const JUMPABLE = 6.5;

function botRandom(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

type Need = 'jump' | 'roll' | 'avoid' | 'wall' | 'strike';
interface Threat {key: string; lane: number | null; t: number; need: Need; z: number; e?: RunEntity}

export function playBot(seed: number, opts: Partial<BotOptions> = {}): BotResult {
  const o = {...BOT_DEFAULTS, ...opts};
  const rnd = botRandom(seed ^ o.botSalt);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const g = startBennyRun(0, seed);
  /** What the bot has noticed: when it can answer it, whether it forgot it, whether it strikes it (a creature). */
  const seen = new Map<string, {ready: number; forget: boolean; strike: boolean}>();
  /** For the measures: every decor thing and creature laid past the calm start, by id (its last place), and the gaps and pits. */
  const things = new Map<number, {foe: boolean; row: string; z: number}>();
  const gaps = new Map<string, {from: number; to: number}>();
  const moments = new Map<number, string>();
  const guests: BotResult['guests'] = [];
  /** Where each rabbit of the island waited or laid its trap, by the start of its stretch. */
  const guestPlaces = new Map<number, [number, number]>();
  /** Whether the bot goes to the helper that showed at this distance (drawn once for each). */
  const goes = new Map<number, boolean>();
  let lastGesture = -Infinity;

  const notice = (key: string, foe = false) => {
    let n = seen.get(key);
    if (!n) {
      const bad = rnd() < o.missChance, forget = bad && rnd() < .5;
      const ready = g.at + Math.max(o.reactMin, o.reactMs + o.reactSpread * gauss()) + (bad && !forget ? o.lateMs : 0);
      n = {ready, forget, strike: foe && rnd() < o.strikeChance};
      seen.set(key, n);
    }
    return n;
  };
  const known = (key: string) => { const n = seen.get(key); return !!n && !n.forget && g.at >= n.ready; };
  const rollSpeed = (e: RunEntity) => e.kind === 'fireball' ? (e.cart ? C.cartSpeed : C.fireSpeed) : 0;
  const timeTo = (z: number, e?: RunEntity) => (z - g.distance) / Math.max(1, g.speed + (e ? rollSpeed(e) : 0));

  /** Everything in view, noticed, with what it needs. */
  function threats(): Threat[] {
    const out: Threat[] = [];
    for (const e of g.entities) {
      if (e.sky || e.lane < 0 || e.lane >= g.lanes) continue;
      const t = timeTo(e.z, e); if (t * 1000 > o.lookMs || t < -.1) continue;
      let need: Need | null = null;
      // (A chest thrown on by a first blow flies ahead: it is answered once it lies still again, dazed.)
      if (isFoe(e)) need = e.knock ? null : 'strike';
      else if (e.kind === 'barrier' || e.kind === 'feather' || e.kind === 'flame') need = 'jump';
      else if (e.kind === 'fireball') need = e.cart ? 'avoid' : 'jump';
      else if (e.kind === 'beam') need = 'roll';
      else if (e.kind === 'pillar') need = 'avoid';
      if (!need) continue;
      const key = `e${e.id}`; notice(key, need === 'strike');
      out.push({key, lane: e.lane, t, need, z: e.z, e});
    }
    for (const h of g.holes) {
      const t = timeTo(h.from); if (t * 1000 > o.lookMs || h.to < g.distance) continue;
      const key = `h${h.from}`; notice(key);
      out.push({key, lane: null, t, need: h.to - h.from <= JUMPABLE ? 'jump' : 'wall', z: h.from});
    }
    for (const p of g.pits) {
      if (!p.open) continue;
      const t = timeTo(p.from); if (t * 1000 > o.lookMs || p.to < g.distance) continue;
      const key = `p${p.lane}:${p.from}`; notice(key);
      out.push({key, lane: p.lane, t, need: p.to - p.from <= JUMPABLE && p.from > g.distance ? 'jump' : 'avoid', z: p.from});
    }
    // A ford: its water in each lane without stones, gone round to the stones (else jumped, like a pit that cannot be gone round);
    // the water between two stones, jumped.
    for (const f of g.fords) {
      const t = timeTo(f.from); if (t * 1000 > o.lookMs || f.to < g.distance) continue;
      for (let lane = 0; lane < g.lanes; lane++) {
        if (!f.stones.includes(lane)) { const key = `f${f.from}:${lane}`; notice(key); out.push({key, lane, t, need: 'avoid', z: f.from}); }
        else if (f.jump && f.jump.to > g.distance) { const key = `j${f.from}:${lane}`; notice(key); out.push({key, lane, t: timeTo(f.jump.from), need: 'jump', z: f.jump.from}); }
      }
    }
    return out.filter(x => known(x.key)).sort((a, b) => a.t - b.t);
  }

  const inLane = (x: Threat, lane: number) => x.lane === null || x.lane === lane;
  const springBefore = (lane: number, t: number) => g.entities.some(e => e.kind === 'spring' && e.lane === lane && timeTo(e.z) >= 0 && timeTo(e.z) < t && t - timeTo(e.z) < 1.2);
  /** Whether Benny may step into `lane` now: on the road, not blocked by a step, no pit under her feet there, and nothing that must
   *  be gone round in it from now to `until` s (unless a springboard comes first). */
  function laneSafe(list: Threat[], lane: number, until: number): boolean {
    if (lane < 0 || lane >= g.lanes) return false;
    if (!inAir(g) && ledgeHeight(g, lane, g.distance) - floorHeight(g) > C.stepMax) return false;
    if (pitAt(g, lane, g.distance) || waterAt(g, lane, g.distance)) return false;
    return !list.some(x => x.lane === lane && (x.need === 'avoid' || (x.need === 'jump' && !['barrier', 'fireball', 'feather', 'flame'].includes(x.e?.kind ?? '') && x.t < .15)) && x.t <= until && !springBefore(lane, x.t))
      && !g.pits.some(p => p.open && p.lane === lane && p.from - g.distance < 2 && p.to > g.distance)
      && !g.fords.some(f => !f.stones.includes(lane) && f.from - g.distance < 2 && f.to > g.distance);
  }
  const press = (input: RunInput) => { runInput(g, g.at, input); lastGesture = g.at; };

  function decide(): void {
    if (g.over || g.at - lastGesture < o.gestureGapMs) return;
    const list = threats();
    // Falling into a gap or a pit just now: jump from its edge (if it was seen in time).
    if (g.fallFrom !== null) { if ((holeAt(g) || pitAt(g) || waterAt(g)) && list.some(x => x.t < .1 && (x.lane === null || x.lane === g.lane))) press('up'); return; }
    if (g.wall || g.raised || g.overVoid) return;
    const lane = g.lane, mine = list.filter(x => inLane(x, lane) && x.t >= -.05);
    const first = mine.find(x => x.need !== 'strike' || seen.get(x.key)!.strike);
    // A creature in the next lane, within the wand's reach: go and strike it (if the lane is safe to step into).
    const urgent = first && first.t < .35 && first.need !== 'strike';
    if (!urgent && !inAir(g)) {
      const foe = list.find(x => x.need === 'strike' && x.lane !== null && Math.abs(x.lane - lane) === 1 && seen.get(x.key)!.strike && x.z - g.distance <= reach(g) && x.z - g.distance > -C.hitHalf);
      if (foe && laneSafe(list, foe.lane!, .6)) { press(foe.lane! < lane ? 'left' : 'right'); return; }
    }
    // A helper waiting beside the road: the bot goes to it `guestChance` of the time, into the edge lane beside it when that is safe.
    const q = g.guest;
    if (q && q.state === 'waiting' && !urgent && !inAir(g)) {
      if (!goes.has(q.from)) goes.set(q.from, rnd() < o.guestChance);
      const want = q.side === 'left' ? 0 : g.lanes - 1;
      if (goes.get(q.from) && lane !== want && q.z > g.distance) { const next = lane + Math.sign(want - lane); if (laneSafe(list, next, .6)) { press(want < lane ? 'left' : 'right'); return; } }
    }
    if (!first) return;
    const t = first.t;
    switch (first.need) {
      case 'jump':
        // Short gaps are jumped at their edge; barriers and balls a little before.
        if (inAir(g)) return;
        if (first.e ? t <= .3 : t <= .12) press('up');
        return;
      case 'roll': case 'strike':
        if (inAir(g)) return;
        if (sliding(g) && g.slideUntil - g.at > t * 1000 + 60) return;
        if (t <= (first.need === 'roll' ? .3 : .22)) press('down');
        return;
      case 'avoid': case 'wall': {
        if (t > (first.need === 'wall' ? .9 : .7)) return;
        // Step aside into a lane free of it (the one with less in it), else up a wall, else jump what can be jumped.
        if (first.need === 'avoid') {
          const ways = [lane - 1, lane + 1].filter(l => laneSafe(list, l, t + .6));
          if (ways.length) {
            const calm = (l: number) => list.filter(x => x.lane === l).length;
            ways.sort((a, b) => calm(a) - calm(b) || rnd() - .5);
            press(ways[0] < lane ? 'left' : 'right'); return;
          }
        }
        const edge = lane === 0 ? 'left' : lane === g.lanes - 1 ? 'right' : null;
        if (edge && runnableAt(g, edge, g.distance)) { press(edge); return; }
        const towards = (['left', 'right'] as const).filter(s => runnableAt(g, s, g.distance + g.speed * t));
        if (towards.length && !edge) { const s = towards[lane < g.lanes / 2 ? 0 : towards.length - 1]; if (laneSafe(list, lane + (s === 'left' ? -1 : 1), t + .2) || t < .5) { press(s); return; } }
        if (edge && towards.length) { const other = edge === 'left' ? 'right' : 'left'; if (towards.includes(other)) { press(other); return; } }
        if (first.need === 'avoid' && first.lane !== null && first.e === undefined && t <= .12 && !inAir(g)) press('up');
        return;
      }
    }
  }

  function record(): void {
    for (const e of g.entities) {
      if (!isFoe(e) && !isDecor(e)) continue;
      const r = things.get(e.id);
      if (r) { r.z = e.z; continue; }
      if (e.z < g.calmTo) continue;
      things.set(e.id, {foe: isFoe(e), row: `${e.kind}${e.cart ? 'c' : ''}:${Math.round(e.z * 10)}`, z: e.z});
    }
    for (const h of g.holes) gaps.set(`h${h.from}`, {from: h.from, to: h.to});
    for (const p of g.pits) gaps.set(`p${p.from}`, {from: p.from, to: p.to});
    for (const f of g.fords) gaps.set(`f${f.from}`, {from: f.from, to: f.to});
    // (A rabbit's stretch once it has shown, its three attacks if a trap, and the road Dadi runs beside her, his waves beating what
    // comes: places taken, 2 Dec. 2026.)
    if (g.guest && g.guest.state !== 'ahead') guestPlaces.set(g.guest.from, [g.guest.from, isRunGuestTrap(g.guest.effect) ? g.guest.to : g.guest.z]);
    if (g.escort) { const r = guestPlaces.get(-g.escort.since); guestPlaces.set(-g.escort.since, [r ? r[0] : g.distance, g.distance]); }
    for (const m of g.moments) moments.set(m.from, m.kind);
  }
  /** The rabbits of the island, from the run's events. */
  function follow(events: RunEvent[]): void {
    for (const ev of events) {
      if (ev.type === 'guestArrive') guests.push({species: ev.guest.species, at: g.at, pace: g.at - g.paceFrom, side: ev.guest.side, state: ev.guest.state});
      else if ((ev.type === 'guestHelp' || ev.type === 'guestMissed' || ev.type === 'guestTrap') && guests.length) guests[guests.length - 1].state = ev.guest.state;
    }
  }

  record();
  while (!g.over && g.at < o.maxMs) {
    advanceBennyRun(g, g.at + C.step); o.trace?.(g, g.events); follow(g.events); g.events = [];
    record(); decide(); o.trace?.(g, g.events); follow(g.events); g.events = [];
  }

  const end = g.distance;
  const met = [...things.values()].filter(r => r.z <= end + 1);
  const rows = new Set(met.filter(r => !r.foe).map(r => r.row));
  const holesMet = [...gaps.entries()].filter(([, v]) => v.from <= end);
  // (A rabbit of the island is something met too, apart from the decor and the creatures: its place on the road counts as taken.)
  const guestsMet = [...guestPlaces.values()].filter(([from]) => from <= end).map(([from, to]) => [from, Math.min(to, end)] as [number, number]);
  const occupied: [number, number][] = [...met.map(r => [r.z, r.z] as [number, number]), ...holesMet.map(([, v]) => [v.from, Math.min(v.to, end)] as [number, number]), ...guestsMet].sort((a, b) => a[0] - b[0]);
  let emptyMetres = 0, cursor = g.calmTo;
  for (const [from, to] of occupied) { if (from - cursor >= 25) emptyMetres += from - cursor; cursor = Math.max(cursor, to); }
  if (end - cursor >= 25) emptyMetres += end - cursor;
  return {
    metres: Math.floor(end), ms: Math.round(g.at - g.startedAt), hits: {...g.hits}, endCause: g.endCause, fell: g.over && g.fallFrom !== null,
    foes: met.filter(r => r.foe).length, decorThings: rows.size + holesMet.length, emptyMetres: Math.round(emptyMetres), roadMetres: Math.max(0, Math.round(end - g.calmTo)),
    moments: [...moments.entries()].filter(([from]) => from <= end).reduce<Record<string, number>>((n, [, kind]) => ({...n, [kind]: (n[kind] ?? 0) + 1}), {}),
    guests, pace: Math.round(g.at - g.paceFrom),
  };
}

export interface BalanceReport {
  runs: number;
  /** Runs lost to the decor (of which by a fall), to a creature, and still going at `maxMs`. */
  lostDecor: number; lostFalls: number; lostCreature: number; alive: number;
  /** Runs lost to a trap of the rabbits of the island (Phoenix, Feu), apart from the decor and the creatures. */
  lostLapin: number;
  /** The share of the lost runs lost to the decor (0 to 1). */
  decorShare: number;
  hitsDecor: number; hitsCreature: number; hitsLapin: number;
  /** Creatures and decor met per kilometre of road past the calm start. */
  foesPerKm: number; decorPerKm: number;
  /** The share of the road (past the calm start) in stretches of 25 m or more with nothing to meet. */
  emptyShare: number;
  medianSeconds: number; medianMetres: number;
}
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0; };
const round = (x: number, d = 2) => Math.round(x * 10 ** d) / 10 ** d;

export function balanceReport(seeds: readonly number[], opts: Partial<BotOptions> = {}): BalanceReport & {results: BotResult[]} {
  const results = seeds.map(s => playBot(s, opts));
  // (Per kilometre of road past the calm start, since 1 Dec. 2026: its 150 m hold no creature and no decor on purpose, and counted
  // in, they made the road seem emptier than it is.)
  const road = results.reduce((n, r) => n + r.roadMetres, 0), km = road / 1000;
  const lostDecor = results.filter(r => r.endCause === 'decor').length, lostCreature = results.filter(r => r.endCause === 'creature').length;
  return {
    runs: results.length, lostDecor, lostFalls: results.filter(r => r.fell).length, lostCreature, lostLapin: results.filter(r => r.endCause === 'lapin').length, alive: results.filter(r => r.endCause === null).length,
    decorShare: lostDecor + lostCreature ? round(lostDecor / (lostDecor + lostCreature)) : 0,
    hitsDecor: results.reduce((n, r) => n + r.hits.decor, 0), hitsCreature: results.reduce((n, r) => n + r.hits.creature, 0), hitsLapin: results.reduce((n, r) => n + r.hits.lapin, 0),
    foesPerKm: km ? round(results.reduce((n, r) => n + r.foes, 0) / km, 1) : 0, decorPerKm: km ? round(results.reduce((n, r) => n + r.decorThings, 0) / km, 1) : 0,
    emptyShare: road ? round(results.reduce((n, r) => n + r.emptyMetres, 0) / road) : 0,
    medianSeconds: round(median(results.map(r => r.ms / 1000)), 1), medianMetres: Math.round(median(results.map(r => r.metres))),
    results,
  };
}
