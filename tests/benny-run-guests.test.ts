import {describe, expect, it} from 'vitest';
import {RUN_GUESTS} from '../src/config/bennyRunGuests';
import ART from '../src/config/bennyRunArt.json';
import {advanceBennyRun, BENNY_RUN as C, lanesAt, layRunGuest, powerActive, runInput, startBennyRun, takeRunEvents,
  type BennyRun, type RunEntity, type RunEvent, type RunGuest, type RunKind} from '../src/simulation/bennyRun';
import {playBot} from './benny-run-bot';

/**
 * The rabbits of the island on the road of Benny Rampage (owner, 1 Dec. 2026): « Les lapins phoenix et Feu doivent aider dragon.
 * Les lapins Vol et Dadi doivent aider Benny. » ; « Plusieurs fois par course mais c'est assez rare [...] Environ une apparition en
 * moyenne toutes les 2 minutes mais pas de chrono ». After his iPhone test (2 Dec. 2026): Dadi runs with Benny for 15 s, his speaker's
 * waves beating the creatures; Phoenix and Feu attack three times, each announced earlier.
 */

/** A run with nothing laid out by chance (as in tests/benny-run-decor.test.ts), runnable walls on both sides all along. */
function quiet(seed = 7): BennyRun {
  const g = startBennyRun(0, seed); g.entities = []; g.fords = []; g.pits = []; g.holes = []; g.bridges = []; g.moments = []; g.ledges = []; g.platforms = []; g.nextSpawnZ = Infinity; g.nextSettingAt = Infinity; g.nextChallengeAt = Infinity; g.calmTo = 0;
  g.nextGuestAt = Infinity;
  for (const w of g.walls) w.runnable = true; g.wallsTo = {left: 1e9, right: 1e9}; g.walls.push({side: 'left', from: 0, to: 1e9, runnable: true}, {side: 'right', from: 0, to: 1e9, runnable: true});
  return g;
}
const place = (g: BennyRun, kind: RunKind, lane: number, z: number, extra: Partial<RunEntity> = {}) => {
  const e: RunEntity = {id: g.nextId++, kind, lane, z, ...extra}; g.entities.push(e); return e;
};
const run = (g: BennyRun, ms: number) => advanceBennyRun(g, g.at + ms);
const until = (g: BennyRun, done: () => boolean) => { for (let i = 0; i < 20_000 && !done() && !g.over; i++) run(g, C.step); };
/** A guest laid 20 m ahead of Benny (past the Dragon's opening). */
function withGuest(species: string, seed = 7): {g: BennyRun; q: RunGuest} {
  const g = quiet(seed); run(g, C.introMs);
  layRunGuest(g, species as RunGuest['species'], g.distance + 20);
  return {g, q: g.guest!};
}

interface Seen {species: string; at: number; pace: number; side: string; from: number; to: number}
/**
 * A whole run the road's way, Benny out of harm's reach (flying all along, put back each step: nothing on the road reaches her) and
 * making no gesture: the rabbits come as the road lays them. Calls `check` at each new stretch of a rabbit, when it is laid.
 */
function untouchable(seed: number, ms: number, check?: (g: BennyRun) => void, tutorial = false): {g: BennyRun; seen: Seen[]; events: RunEvent[]} {
  const g = startBennyRun(0, seed, 3, tutorial), seen: Seen[] = [], events: RunEvent[] = [];
  let last: RunGuest | null = null;
  while (!g.over && g.at < ms) {
    if (!powerActive(g, 'flight')) g.active = {power: 'flight', until: Infinity};
    advanceBennyRun(g, g.at + C.step);
    if (g.guest && g.guest !== last) { last = g.guest; check?.(g); }
    for (const ev of takeRunEvents(g)) {
      if (ev.type.startsWith('guest')) events.push(ev);
      if (ev.type === 'guestArrive') seen.push({species: ev.guest.species, at: g.at, pace: g.at - g.paceFrom, side: ev.guest.side, from: ev.guest.from, to: ev.guest.to});
    }
  }
  return {g, seen, events};
}
const SEEDS = Array.from({length: 40}, (_, i) => 3000 + i * 7919);

describe('Benny Rampage: the table of the rabbits of the island', () => {
  it('has the four rabbits, their camps, effects, lines and painted atlases', () => {
    expect(RUN_GUESTS.map(r => [r.species, r.camp, r.effect, r.line])).toEqual([
      ['volant', 'benny', 'carry', 'Je suis là Benny !'],
      ['dadi', 'benny', 'bassWave', "C'est Dadi on t'a dit"],
      ['phoenix', 'dragon', 'featherDrop', 'Benny, rends le trésor !'],
      ['feu', 'dragon', 'flameLine', 'FLOUF FLOUF FLOUF'],
    ]);
    for (const r of RUN_GUESTS) { expect(r.atlas).toBe(`invite-${r.species}`); expect(ART).toHaveProperty(r.atlas); expect(r.weight).toBe(1); }
  });
});

describe('Benny Rampage: when the rabbits of the island come', () => {
  it('replays the same comings from the same seed', () => {
    const a = untouchable(4242, 360_000).seen, b = untouchable(4242, 360_000).seen;
    expect(a.length).toBeGreaterThan(0); expect(b).toEqual(a);
  }, 120_000);
  it('never during the calm start, the tutorial, a big moment (those of decor too) or a wide hall; a stretch of coins only', () => {
    let checked = 0;
    for (const seed of SEEDS.slice(0, 12)) {
      const {seen} = untouchable(seed, 360_000, g => {
        const q = g.guest!; checked++;
        expect(q.state).toBe('ahead'); expect(g.tutorial).toBeNull();
        expect(q.from).toBeGreaterThanOrEqual(g.calmTo + C.firstAt); expect(q.to - q.from).toBeGreaterThanOrEqual(C.guestLen - 1e-6);
        expect(g.at - g.paceFrom).toBeGreaterThanOrEqual(C.guestFirstMs);
        for (let z = q.from; z <= q.to; z += 5) expect(lanesAt(g, z)).toBe(3); expect(g.zones.some(w => w.to > q.from && w.from < q.to)).toBe(false);
        expect(g.moments.some(m => m.to > q.from && m.from < q.to)).toBe(false);
        for (const list of [g.holes, g.pits, g.fords, g.ledges, g.platforms]) expect(list.some(h => h.to > q.from && h.from < q.to)).toBe(false);
        const inside = g.entities.filter(e => e.z >= q.from && e.z <= q.to && !e.sky);
        expect(inside.length).toBeGreaterThan(0);
        expect(inside.filter(e => !['coin', 'wallCoin', 'heart', 'power'].includes(e.kind))).toEqual([]);
      });
      // Shown only into the run (the calm start and at least `guestFirstMs` of the ramp behind).
      for (const s of seen) expect(s.pace).toBeGreaterThanOrEqual(C.guestFirstMs);
    }
    expect(checked).toBeGreaterThan(20);
  }, 300_000);
  it('waits for the end of the tutorial', () => {
    // Flying all along, Benny never passes the tutorial's steps: it goes on, and no rabbit ever comes.
    const {g, seen} = untouchable(77, 180_000, undefined, true);
    expect(g.tutorial).not.toBeNull(); expect(seen).toEqual([]); expect(g.guest).toBeNull();
  }, 120_000);
  it('comes about every 80 s (50 % more often than every two minutes), never regular, never the same rabbit twice running', () => {
    const gaps: number[] = []; let none = 0, total = 0;
    const firsts: number[] = [];
    for (const seed of SEEDS) {
      const {seen} = untouchable(seed, 360_000);
      total += seen.length; if (!seen.length) none++; else firsts.push(seen[0].pace);
      for (let i = 1; i < seen.length; i++) { gaps.push(seen[i].at - seen[i - 1].at); expect(seen[i].species).not.toBe(seen[i - 1].species); }
    }
    const mean = gaps.reduce((n, x) => n + x, 0) / gaps.length / 1000;
    const spread = Math.sqrt(gaps.reduce((n, x) => n + (x / 1000 - mean) ** 2, 0) / gaps.length);
    console.log(`Lapins de l'île, ${SEEDS.length} courses de 6 min sans coup : ${total} apparitions, intervalle moyen ${mean.toFixed(1)} s (écart type ${spread.toFixed(1)} s, de ${Math.min(...gaps) / 1000} à ${Math.max(...gaps) / 1000} s), premier à ${Math.min(...firsts) / 1000} s de rythme au plus tôt, ${none} course(s) sans lapin`);
    expect(mean).toBeGreaterThanOrEqual(65); expect(mean).toBeLessThanOrEqual(95);
    // Not a clock: the gaps spread widely.
    expect(spread).toBeGreaterThan(20);
    // (Measured from when each shows, laid some way ahead: a second short at most.)
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(C.guestGapMs - 1000);
    // No set place for the first one (owner, 2 Dec. 2026: « pas un ordre défini ou à des endroits définis »): it shows from 15 s to
    // a minute into the pace, spread out.
    expect(Math.max(...firsts) - Math.min(...firsts)).toBeGreaterThan(25_000);
  }, 600_000);
  it('comes in any order: each of the four can come first, and each can follow each of the others', () => {
    const first = new Set<string>(), pairs = new Set<string>();
    for (const seed of SEEDS) {
      const {seen} = untouchable(seed, 360_000);
      if (seen.length) first.add(seen[0].species);
      for (let i = 1; i < seen.length; i++) pairs.add(`${seen[i - 1].species}>${seen[i].species}`);
    }
    expect([...first].sort()).toEqual(['dadi', 'feu', 'phoenix', 'volant']);
    // (12 orders of two: any of the four, then any of the three others.)
    expect(pairs.size).toBe(12);
  }, 600_000);
  it('with the automatic player: none in a run of less than 15 s of pace, never the same twice running', () => {
    let short = 0, guests = 0, helped = 0, missed = 0, withGuest = 0;
    const kinds: Record<string, number> = {};
    for (const seed of SEEDS) {
      const r = playBot(seed, {maxMs: 360_000});
      guests += r.guests.length; if (r.guests.length) withGuest++;
      for (const q of r.guests) { kinds[q.species] = (kinds[q.species] ?? 0) + 1; if (q.state === 'helped') helped++; if (q.state === 'missed') missed++; }
      for (let i = 1; i < r.guests.length; i++) expect(r.guests[i].species).not.toBe(r.guests[i - 1].species);
      // A rabbit shows at least `guestFirstMs` into the pace (which starts after the calm start): a shorter run sees none.
      if (r.pace < C.guestFirstMs) { short++; expect(r.guests).toEqual([]); }
      for (const q of r.guests) expect(q.pace).toBeGreaterThanOrEqual(C.guestFirstMs - 500);
    }
    console.log(`Joueur automatique, ${SEEDS.length} courses (6 min au plus) : ${guests} lapins dans ${withGuest} courses, ${short} courses de moins de 15 s de rythme, aides prises ${helped}, manquées ${missed}, par lapin ${JSON.stringify(kinds)}`);
    expect(short).toBeGreaterThan(0);
  }, 600_000);
});

describe('Benny Rampage: Volant carries Benny', () => {
  it('passed beside it: carried 4 s over everything, nothing touches her, then she lands', () => {
    const {g, q} = withGuest('volant');
    const edge = q.side === 'left' ? 0 : 2;
    runInput(g, g.at, q.side); expect(g.lane).toBe(edge);
    until(g, () => g.distance >= q.from); expect(q.state).toBe('waiting');
    expect(takeRunEvents(g).find(e => e.type === 'guestArrive')).toMatchObject({line: 'Je suis là Benny !', guest: {species: 'volant'}});
    // Pillars across the road just past it.
    for (const l of [0, 1, 2]) place(g, 'pillar', l, q.z + 25);
    until(g, () => q.state !== 'waiting');
    expect(q.state).toBe('helped'); expect(powerActive(g, 'flight')).toBe(true);
    expect(g.carry).toMatchObject({species: 'volant'}); expect(g.carry!.until - g.at).toBeGreaterThan(C.guestCarryMs - 50);
    expect(takeRunEvents(g).some(e => e.type === 'guestHelp')).toBe(true);
    run(g, C.guestCarryMs - 200); expect(g.carry).not.toBeNull(); expect(g.lastBumpAt).toBeNull();
    run(g, 2000); expect(g.carry).toBeNull(); expect(powerActive(g, 'flight')).toBe(false);
    expect(g.lastBumpAt).toBeNull(); expect(g.hits).toEqual({decor: 0, creature: 0, lapin: 0});
  });
  it('also from the wall of its side, jumping or not', () => {
    const {g, q} = withGuest('volant');
    runInput(g, g.at, q.side); runInput(g, g.at, q.side); expect(g.wall?.side).toBe(q.side);
    g.wall!.until = Infinity;
    until(g, () => q.state === 'helped' || q.state === 'missed'); expect(q.state).toBe('helped'); expect(g.wall).toBeNull();
    const h = withGuest('volant', 9), edge = h.q.side === 'left' ? 0 : 2;
    runInput(h.g, h.g.at, h.q.side); expect(h.g.lane).toBe(edge);
    until(h.g, () => h.q.z - h.g.distance < 3); runInput(h.g, h.g.at, 'up');
    until(h.g, () => h.q.state !== 'waiting'); expect(h.q.state).toBe('helped');
  });
  it('passed far from it: missed, it stays behind, no help', () => {
    const {g, q} = withGuest('volant');
    runInput(g, g.at, q.side === 'left' ? 'right' : 'left');
    until(g, () => q.state !== 'waiting' && q.state !== 'ahead');
    expect(q.state).toBe('missed'); expect(g.carry).toBeNull(); expect(powerActive(g, 'flight')).toBe(false);
    expect(takeRunEvents(g).some(e => e.type === 'guestMissed')).toBe(true);
  });
  it('an Envol under way is made longer', () => {
    const {g, q} = withGuest('volant');
    runInput(g, g.at, q.side);
    until(g, () => q.z - g.distance < 4); g.active = {power: 'flight', until: g.at + 500};
    until(g, () => q.state !== 'waiting'); expect(q.state).toBe('helped');
    expect(g.active!.until - g.at).toBeGreaterThan(C.guestCarryMs - 50);
  });
});

describe('Benny Rampage: Dadi runs beside Benny (owner, 2 Dec. 2026)', () => {
  it('joins her as he shows: he runs with her 15 s, a wave of bass every second striking the creatures and pots ahead, never the decor', () => {
    const {g, q} = withGuest('dadi');
    until(g, () => g.distance >= q.from);
    // (She did not have to come by him: he joins her at once, his first wave with him.)
    const shown = takeRunEvents(g);
    expect(shown.find(e => e.type === 'guestArrive')).toMatchObject({line: "C'est Dadi on t'a dit"});
    expect(q.state).toBe('helped'); expect(g.escort).toMatchObject({species: 'dadi'});
    expect(shown.some(e => e.type === 'guestHelp')).toBe(true);
    const since = g.at, first = shown.filter(e => e.type === 'guestWave').length; expect(first).toBe(1);
    // Creatures and pots laid ahead as she runs on: each struck by a wave before she reaches it; a barrier stays.
    // (The barrier in a lane away from hers: the waves pass it by.)
    const struck: RunEntity[] = [], fence = place(g, 'barrier', g.lane === 0 ? 2 : 0, g.distance + 20);
    let waves = first, left = false, fenceStruck = false, fenceThere = false;
    while (g.at - since < C.guestEscortMs + 500 && !g.over) {
      if (Math.round((g.at - since) / C.step) % 240 === 0) {
        for (const [kind, lane] of [['dragonnet', 0], ['pot', 1], ['ember', 2]] as const) struck.push(place(g, kind, lane, g.distance + C.guestWaveReach - 2));
      }
      run(g, C.step);
      for (const e of takeRunEvents(g)) {
        if (e.type === 'guestWave') waves++;
        if (e.type === 'guestLeave') left = true;
        if (e.type === 'strike') { expect(e.by).toBe('bass'); if (e.entity === fence) fenceStruck = true; }
      }
      if (fence.z - g.distance > 0 && fence.z - g.distance < 3) fenceThere = g.entities.includes(fence);
    }
    expect(fenceStruck).toBe(false); expect(fenceThere).toBe(true);
    expect(waves).toBe(C.guestEscortMs / C.guestWaveEvery); expect(left).toBe(true); expect(g.escort).toBeNull();
    // Every creature and pot laid while he ran with her was struck by a wave (none reached her), their points and coins hers.
    const during = struck.filter(e => e.z < g.distance - 5);
    expect(during.length).toBeGreaterThan(10);
    for (const e of during) expect(g.entities).not.toContain(e);
    expect(g.foes).toBeGreaterThan(5); expect(g.pots).toBeGreaterThan(3); expect(g.lastBumpAt).toBeNull();
  });
  it('comes to her in the lane farthest from his side too: never missed (owner, 2 Dec. 2026: « Je veux que Dadi coure avec nous »)', () => {
    const {g, q} = withGuest('dadi');
    runInput(g, g.at, q.side === 'left' ? 'right' : 'left');
    until(g, () => g.distance >= q.from);
    expect(q.state).toBe('helped'); expect(g.escort).not.toBeNull();
    run(g, 3000); expect(takeRunEvents(g).some(e => e.type === 'guestMissed')).toBe(false);
  });
  it('beats a creature that has come right up to her between two waves: it never bumps her while he runs with her', () => {
    const {g, q} = withGuest('dadi');
    until(g, () => g.distance >= q.from); takeRunEvents(g);
    // Just after a wave, a creature dropped 3 m ahead in her lane, then one beside her.
    const foe = place(g, 'ember', g.lane, g.distance + 3); run(g, 600);
    const events = takeRunEvents(g);
    expect(events.find(e => e.type === 'strike' && e.entity === foe)).toMatchObject({by: 'bass'});
    expect(events.some(e => e.type === 'bump')).toBe(false); expect(g.lastBumpAt).toBeNull();
  });
  it('no other rabbit comes while he runs with her', () => {
    const {g, q} = withGuest('dadi');
    until(g, () => q.state === 'helped');
    g.nextGuestAt = 0; g.nextSpawnZ = g.distance + 10;
    run(g, C.guestEscortMs - 1000); expect(g.escort).not.toBeNull(); expect(g.guest === null || g.guest === q).toBe(true);
  });
});

/** Benny kept out of harm's reach (flying, nothing touches her) while a trap's three attacks come: for each, how long she had from its
 *  announcement until she reached it (s), and where it was. */
function attacksOf(species: 'phoenix' | 'feu', seed: number): {lead: number[]; zs: number[]; lanes: number[][]; q: RunGuest; g: BennyRun} {
  const {g, q} = withGuest(species, seed), lead: number[] = [], zs: number[] = [], lanes: number[][] = [];
  g.active = {power: 'flight', until: Infinity};
  let told = -1, toldAt = 0, z = 0;
  until(g, () => {
    if (q.attack !== undefined && q.attack !== told) { told = q.attack; toldAt = g.at; z = q.z; zs.push(q.z); lanes.push([...q.lanes!]); }
    if (told > lead.length && g.distance >= z) lead.push((g.at - toldAt) / 1000);
    return q.state === 'passed' && lead.length === told;
  });
  return {lead, zs, lanes, q, g};
}

describe('Benny Rampage: Phoenix\'s fire feathers, three attacks (owner, 2 Dec. 2026)', () => {
  it('three attacks, each never in the three lanes, announced well ahead, falling halfway', () => {
    const counts = new Set<number>(), leads: number[] = [];
    for (let seed = 1; seed <= 20; seed++) {
      const {g, q} = withGuest('phoenix', seed);
      until(g, () => q.state !== 'ahead');
      expect(q.state).toBe('warning'); expect(q.attack).toBe(1);
      expect(takeRunEvents(g).find(e => e.type === 'guestArrive')).toMatchObject({line: 'Benny, rends le trésor !'});
      const r = attacksOf('phoenix', seed);
      expect(r.lead.length).toBe(C.guestAttacks); leads.push(...r.lead);
      for (const l of r.lanes) { expect(l.length).toBeGreaterThanOrEqual(1); expect(l.length).toBeLessThan(3); counts.add(l.length); }
      // Spaced: one after the other along the road, inside the rabbit's stretch.
      for (let i = 1; i < r.zs.length; i++) expect(r.zs[i] - r.zs[i - 1]).toBeGreaterThan(25);
      for (const z of r.zs) expect(z).toBeLessThanOrEqual(r.q.to);
    }
    expect([...counts].sort()).toEqual([1, 2]);
    console.log(`Phoenix : ${leads.length} attaques, temps pour réagir de l'annonce à la plume ${Math.min(...leads).toFixed(2)} à ${Math.max(...leads).toFixed(2)} s (moyenne ${(leads.reduce((n, x) => n + x, 0) / leads.length).toFixed(2)} s ; 2,4 s avant le 2 déc.)`);
    expect(Math.min(...leads)).toBeGreaterThanOrEqual(C.guestAttackLead - .15);
  });
  it('each jumped or gone round: nothing', () => {
    // Jumped, each time.
    let {g, q} = withGuest('phoenix');
    for (let k = 1; k <= C.guestAttacks; k++) { until(g, () => q.attack === k); const z = q.z; until(g, () => z - g.distance < 3); runInput(g, g.at, 'up'); run(g, 300); }
    until(g, () => q.state === 'passed'); expect(g.lastBumpAt).toBeNull();
    // Gone round, each time: into a lane without a feather.
    ({g, q} = withGuest('phoenix'));
    for (let k = 1; k <= C.guestAttacks; k++) {
      until(g, () => q.attack === k && q.state === 'trap');
      const free = [0, 1, 2].find(l => !q.lanes!.includes(l))!, z = q.z;
      while (g.lane !== free) runInput(g, g.at, free < g.lane ? 'left' : 'right');
      until(g, () => g.distance > z + 1);
    }
    until(g, () => q.state === 'passed'); expect(g.lastBumpAt).toBeNull();
  });
  it('met on the ground: a bump of a rabbit (she still has a life), the next ones gone through while she is invincible (5 s)', () => {
    const {g, q} = withGuest('phoenix');
    until(g, () => g.hits.lapin > 0);
    expect(g.hits).toEqual({decor: 0, creature: 0, lapin: 1});
    expect(takeRunEvents(g).find(e => e.type === 'bump')).toMatchObject({cause: 'lapin', entity: {kind: 'feather'}});
    expect(g.over).toBe(false);
    // (His next attacks come about 2 s apart: within her 5 s of invincibility, since 2 Dec. 2026 evening.)
    until(g, () => g.over || q.state === 'passed');
    expect(g.over).toBe(false); expect(g.hits.lapin).toBe(1); expect(takeRunEvents(g).some(e => e.type === 'spared')).toBe(true);
  });
  it('passed on a wall, flying or charging: nothing', () => {
    for (const how of ['wall', 'flight', 'dash'] as const) {
      const {g, q} = withGuest('phoenix');
      until(g, () => q.state === 'warning');
      if (how === 'wall') { while (g.lane > 0) runInput(g, g.at, 'left'); runInput(g, g.at, 'left'); g.wall!.until = Infinity; }
      else g.active = {power: how, until: Infinity};
      until(g, () => q.state === 'passed'); expect(g.lastBumpAt).toBeNull();
    }
  });
});

describe('Benny Rampage: Feu\'s lines of flames, three attacks (owner, 2 Dec. 2026)', () => {
  it('three lines across the whole road, each announced well ahead; jumped: nothing; on the ground: a bump of a rabbit, then invincible', () => {
    let {g, q} = withGuest('feu');
    until(g, () => q.state !== 'ahead');
    expect(takeRunEvents(g).find(e => e.type === 'guestArrive')).toMatchObject({line: 'FLOUF FLOUF FLOUF'});
    expect(q.lanes).toEqual([0, 1, 2]);
    expect(g.entities.filter(e => e.kind === 'flame').map(e => e.lane).sort()).toEqual([0, 1, 2]);
    const leads: number[] = [];
    for (let seed = 1; seed <= 10; seed++) { const r = attacksOf('feu', seed); expect(r.lead.length).toBe(C.guestAttacks); leads.push(...r.lead); for (const l of r.lanes) expect(l).toEqual([0, 1, 2]); }
    console.log(`Feu : ${leads.length} attaques, temps pour réagir de l'annonce aux flammes ${Math.min(...leads).toFixed(2)} à ${Math.max(...leads).toFixed(2)} s (2,5 s avant le 2 déc.)`);
    expect(Math.min(...leads)).toBeGreaterThanOrEqual(C.guestAttackLead - .15);
    // Jumped, each line.
    for (let k = 1; k <= C.guestAttacks; k++) { until(g, () => q.attack === k); const z = q.z; until(g, () => z - g.distance < 3); runInput(g, g.at, 'up'); run(g, 300); }
    until(g, () => q.state === 'passed'); expect(g.lastBumpAt).toBeNull(); expect(g.dodges).toBe(C.guestAttacks);
    // On the ground: the first line costs a life, the second ends the run.
    ({g, q} = withGuest('feu'));
    until(g, () => g.hits.lapin > 0);
    expect(g.hits).toEqual({decor: 0, creature: 0, lapin: 1}); expect(g.over).toBe(false);
    expect(takeRunEvents(g).find(e => e.type === 'bump')).toMatchObject({cause: 'lapin', entity: {kind: 'flame', guest: 'feu'}});
    // (Her next two lines within her 5 s of invincibility: gone through.)
    until(g, () => g.over || q.state === 'passed'); expect(g.over).toBe(false); expect(g.hits.lapin).toBe(1);
  });
});
