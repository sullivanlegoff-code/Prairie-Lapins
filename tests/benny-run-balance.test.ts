import {describe, expect, it} from 'vitest';
import {advanceBennyRun, BENNY_RUN as C, hitCause, startBennyRun, takeRunEvents, type BennyRun, type RunEntity, type RunKind} from '../src/simulation/bennyRun';
import {balanceReport, playBot} from './benny-run-bot';

/** A run with nothing laid out by chance (as in tests/benny-run.test.ts): the test places what it needs, `z` metres ahead of Benny. */
function quiet(seed = 7): BennyRun {
  const g = startBennyRun(0, seed); g.entities = []; g.nextSpawnZ = Infinity; g.nextSettingAt = Infinity; g.nextChallengeAt = Infinity; g.calmTo = 0;
  return g;
}
const place = (g: BennyRun, kind: RunKind, lane: number, ahead: number, extra: Partial<RunEntity> = {}) => {
  const e: RunEntity = {id: g.nextId++, kind, lane, z: g.distance + ahead, ...extra}; g.entities.push(e); return e;
};
const run = (g: BennyRun, ms: number) => advanceBennyRun(g, g.at + ms);

/** What ends the runs, the decor or the creatures (30 Nov. 2026: the owner wants them lost to the decor far more often). */
describe('Benny Rampage: what deals the bumps', () => {
  it('tells the creatures from the decor, a fall being decor', () => {
    for (const kind of ['dragonnet', 'chest', 'ember', 'flyer'] as const) expect(hitCause({id: 1, kind, lane: 0, z: 0})).toBe('creature');
    for (const kind of ['barrier', 'beam', 'pillar', 'fireball', 'hole', 'pot'] as const) expect(hitCause({id: 1, kind, lane: 0, z: 0})).toBe('decor');
    expect(hitCause({id: 1, kind: 'fireball', lane: 0, z: 0, cart: true})).toBe('decor');
    expect(hitCause({id: 1, kind: 'barrier', lane: 0, z: 0, rock: 'down'})).toBe('decor');
  });
  it('counts a barrier run into as a decor bump, a creature passed as a creature bump, and names what caught her', () => {
    const g = quiet(); expect(g).toMatchObject({hits: {decor: 0, creature: 0, lapin: 0}, endCause: null});
    place(g, 'barrier', 1, 3); run(g, 1000);
    expect(takeRunEvents(g).find(e => e.type === 'bump')).toMatchObject({cause: 'decor'});
    expect(g.hits).toEqual({decor: 1, creature: 0, lapin: 0});
    // A creature in the next lane, passed without striking it once her 5 s of invincibility are over: it strikes back, and the
    // Dragon (still near) catches her.
    run(g, C.invincibleMs); place(g, 'dragonnet', 0, 5); run(g, 1000);
    expect(g.hits).toEqual({decor: 1, creature: 1, lapin: 0});
    expect(g.over).toBe(true); expect(g.endCause).toBe('creature');
    expect(takeRunEvents(g).find(e => e.type === 'caught')).toMatchObject({cause: 'creature'});
  });
  it('does not count a bump the bubble takes', () => {
    const g = quiet(); g.active = {power: 'bubble', until: Infinity};
    place(g, 'pillar', 1, 3); run(g, 1000);
    expect(g.hits).toEqual({decor: 0, creature: 0, lapin: 0}); expect(g.lastBumpAt).toBeNull();
  });
  it('does not count the bumps of the tutorial', () => {
    const g = startBennyRun(0, 7, 3, true); g.calmTo = 0; g.tutorial!.waiting = false;
    place(g, 'pillar', 1, 3); run(g, 1000);
    expect(g.hits).toEqual({decor: 0, creature: 0, lapin: 0}); expect(g.over).toBe(false);
  });
  it('ends a fall into a gap as a decor end, without a bump', () => {
    const g = quiet(); g.holes.push({from: g.distance + 3, to: g.distance + 40});
    run(g, 3000);
    expect(g.over).toBe(true); expect(g.endCause).toBe('decor'); expect(g.hits).toEqual({decor: 0, creature: 0, lapin: 0});
    expect(takeRunEvents(g).find(e => e.type === 'caught')).toMatchObject({cause: 'decor', entity: {kind: 'hole'}, into: 'void'});
  });
  it('lets the bot replay a seed the same way', () => {
    expect(playBot(11, {maxMs: 30_000})).toEqual(playBot(11, {maxMs: 30_000}));
  });
});

/**
 * The measure: the bot over fixed seeds (200 since 2 Dec. 2026, were 40: their median swung by a fifth either way; or
 * `RAMPAGE_MESURE` of them), the report printed (docs/rampage-decor-mesures.md keeps them). The owner's aims of 2 Dec. 2026, after his
 * test on the iPhone (« le jeu est un peu trop dur. Il faut mettre un peu moins d'obstacles »), checked on the 200 seeds (the rules
 * and the bot are seeded: the same figures each time): 15 to 22 % fewer obstacles and creatures per kilometre than at e7564f2, not
 * more creatures, the decor still ending most runs (55 % at least), the empty road kept at 45 % at most (37 % before: the room left
 * past the logs and around the fords is empty road too), the runs longer (the median at least 5 % longer than 64.8 s).
 */
const BEFORE = {foesPerKm: 13.3, decorPerKm: 40.4, emptyShare: .37, medianSeconds: 64.8};
describe('Benny Rampage: balance measure', () => {
  // (Read through `globalThis`: the project's types leave out Node's.)
  const count = Number((globalThis as {process?: {env: Record<string, string | undefined>}}).process?.env.RAMPAGE_MESURE) || 200;
  it(`plays ${count} runs and reports what ends them`, () => {
    const seeds = Array.from({length: count}, (_, i) => 1000 + i * 7919);
    const {results, ...report} = balanceReport(seeds);
    console.log(`Benny Rampage, ${count} parties du joueur automatique`);
    console.table(report);
    // The big moments reached, by kind, over all the runs.
    const moments: Record<string, number> = {}; for (const r of results) for (const [kind, n] of Object.entries(r.moments)) moments[kind] = (moments[kind] ?? 0) + n;
    console.log('Grands moments atteints', JSON.stringify(moments));
    expect(report.runs).toBe(count);
    // (Since 1 Dec. 2026 a run may also be lost to a trap of the rabbits of the island, counted apart.)
    expect(report.lostDecor + report.lostCreature + report.lostLapin + report.alive).toBe(count);
    expect(report.lostFalls).toBeLessThanOrEqual(report.lostDecor);
    expect(report.hitsDecor).toBe(results.reduce((n, r) => n + r.hits.decor, 0));
    for (const r of results) {
      expect(r.ms).toBeLessThanOrEqual(300_000 + C.step);
      expect(r.endCause === null).toBe(r.ms >= 300_000);
      expect(r.emptyMetres).toBeLessThanOrEqual(r.roadMetres);
    }
    expect(report.decorShare).toBeGreaterThanOrEqual(0); expect(report.decorShare).toBeLessThanOrEqual(1);
    expect(report.emptyShare).toBeGreaterThanOrEqual(0); expect(report.emptyShare).toBeLessThanOrEqual(1);
    // The aims (owner, 2 Dec. 2026: « Il faut mettre un peu moins d'obstacles »), on the 200 seeds; a shorter measure only reports.
    // (Until 2 Dec. 2026, on 40 seeds: as many creatures per kilometre as on 30 Nov. (13 ± 8 %), the empty road at most 40 %, the
    //  decor at least half of the runs lost, the median at least 52 s.)
    if (count < 200) return;
    const fewer = 1 - (report.foesPerKm + report.decorPerKm) / (BEFORE.foesPerKm + BEFORE.decorPerKm);
    expect(fewer).toBeGreaterThanOrEqual(.15); expect(fewer).toBeLessThanOrEqual(.22);
    expect(report.foesPerKm).toBeLessThanOrEqual(BEFORE.foesPerKm);
    expect(report.decorShare).toBeGreaterThanOrEqual(.55);
    expect(report.emptyShare).toBeLessThanOrEqual(.45);
    expect(report.medianSeconds).toBeGreaterThanOrEqual(BEFORE.medianSeconds * 1.05);
  }, 600_000);
});
