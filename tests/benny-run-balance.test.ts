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
    const g = quiet(); expect(g).toMatchObject({hits: {decor: 0, creature: 0}, endCause: null});
    place(g, 'barrier', 1, 3); run(g, 1000);
    expect(takeRunEvents(g).find(e => e.type === 'bump')).toMatchObject({cause: 'decor'});
    expect(g.hits).toEqual({decor: 1, creature: 0});
    // A creature in the next lane, passed without striking it: it strikes back, and the Dragon (still near) catches her.
    place(g, 'dragonnet', 0, 5); run(g, 1000);
    expect(g.hits).toEqual({decor: 1, creature: 1});
    expect(g.over).toBe(true); expect(g.endCause).toBe('creature');
    expect(takeRunEvents(g).find(e => e.type === 'caught')).toMatchObject({cause: 'creature'});
  });
  it('does not count a bump the bubble takes', () => {
    const g = quiet(); g.active = {power: 'bubble', until: Infinity};
    place(g, 'pillar', 1, 3); run(g, 1000);
    expect(g.hits).toEqual({decor: 0, creature: 0}); expect(g.lastBumpAt).toBeNull();
  });
  it('does not count the bumps of the tutorial', () => {
    const g = startBennyRun(0, 7, 3, true); g.calmTo = 0; g.tutorial!.waiting = false;
    place(g, 'pillar', 1, 3); run(g, 1000);
    expect(g.hits).toEqual({decor: 0, creature: 0}); expect(g.over).toBe(false);
  });
  it('ends a fall into a gap as a decor end, without a bump', () => {
    const g = quiet(); g.holes.push({from: g.distance + 3, to: g.distance + 40});
    run(g, 3000);
    expect(g.over).toBe(true); expect(g.endCause).toBe('decor'); expect(g.hits).toEqual({decor: 0, creature: 0});
    expect(takeRunEvents(g).find(e => e.type === 'caught')).toMatchObject({cause: 'decor', entity: {kind: 'hole'}});
  });
  it('lets the bot replay a seed the same way', () => {
    expect(playBot(11, {maxMs: 30_000})).toEqual(playBot(11, {maxMs: 30_000}));
  });
});

/**
 * The measure: the bot over fixed seeds (40, or `RAMPAGE_MESURE` of them), the report printed (docs/rampage-decor-mesures.md keeps
 * them). Only its consistency is checked here; the aim (more runs lost to the decor) comes with the new decor.
 */
describe('Benny Rampage: balance measure', () => {
  // (Read through `globalThis`: the project's types leave out Node's.)
  const count = Number((globalThis as {process?: {env: Record<string, string | undefined>}}).process?.env.RAMPAGE_MESURE) || 40;
  it(`plays ${count} runs and reports what ends them`, () => {
    const seeds = Array.from({length: count}, (_, i) => 1000 + i * 7919);
    const {results, ...report} = balanceReport(seeds);
    console.log(`Benny Rampage, ${count} parties du joueur automatique`);
    console.table(report);
    expect(report.runs).toBe(count);
    expect(report.lostDecor + report.lostCreature + report.alive).toBe(count);
    expect(report.lostFalls).toBeLessThanOrEqual(report.lostDecor);
    expect(report.hitsDecor).toBe(results.reduce((n, r) => n + r.hits.decor, 0));
    for (const r of results) {
      expect(r.ms).toBeLessThanOrEqual(300_000 + C.step);
      expect(r.endCause === null).toBe(r.ms >= 300_000);
      expect(r.emptyMetres).toBeLessThanOrEqual(r.roadMetres);
    }
    expect(report.decorShare).toBeGreaterThanOrEqual(0); expect(report.decorShare).toBeLessThanOrEqual(1);
    expect(report.emptyShare).toBeGreaterThanOrEqual(0); expect(report.emptyShare).toBeLessThanOrEqual(1);
  }, 600_000);
});
