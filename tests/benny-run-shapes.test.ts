import {describe, expect, it} from 'vitest';
import {advanceBennyRun, BENNY_RUN as C, holeAt, ledgeHeight, startBennyRun, type BennyRun} from '../src/simulation/bennyRun';
import {BENNY_SIZE, FAR, GROW, NEAR, OBSTACLE_HIGH, WALL_CUE_FROM, fullPillarRow, stairCuts, standHeight} from '../src/ui/bennyRunLook';

/** A run with nothing on the road, to lay things out by hand. */
const bare = (): BennyRun => { const g = startBennyRun(0, 3); g.entities = []; g.ledges = []; g.platforms = []; return g; };

describe('« Benny Rampage »: the stairs, the obstacles and the rows of pillars as drawn (30 Nov. 2026)', () => {
  it('cuts stairs into flat treads at their true height, every step edge fixed on the road, wherever the camera is', () => {
    const g = bare(), top = 1.2, steps = Math.round(top / C.stairRise), run = steps * C.stairTread;
    const l = {lane: 1, from: 100, to: 100 + 2 * run + 10, top}; g.ledges = [l];
    const edges: number[] = []; for (let j = 0; j <= steps; j++) edges.push(l.from + j * C.stairTread, l.to - j * C.stairTread);
    const out: number[] = [];
    // On the way, climbing, on top, coming down, off it: the cuts are never counted from the camera any more.
    for (const d of [70, 95.3, 101.17, 104.77, 108.05, 111.13, 113.9, 117.31]) {
      const from = Math.max(NEAR, l.from - d), to = Math.min(FAR, l.to - d);
      const zs = stairCuts(l, d, from, to, out);
      expect(zs[0]).toBe(from); expect(zs[zs.length - 1]).toBeCloseTo(to, 9);
      for (let i = 1; i < zs.length; i++) expect(zs[i]).toBeGreaterThan(zs[i - 1]);
      // Every edge of a step on the screen is a cut…
      for (const e of edges) if (e - d > from + 1e-6 && e - d < to - 1e-6) expect(zs.some(z => Math.abs(z + d - e) < 1e-6)).toBe(true);
      // …so each piece is one tread: the same height from one end to the other.
      for (let i = 0; i + 1 < zs.length; i++) expect(ledgeHeight(g, l.lane, d + zs[i] + 1e-4)).toBe(ledgeHeight(g, l.lane, d + zs[i + 1] - 1e-4));
    }
    expect(stairCuts(l, 300, 1, 1, out)).toEqual([]);
  });
  it('draws the fence under a jump and down to the road, the log under a gable far over a jump, the pillar too tall to jump yet under a bounce', () => {
    const fence = OBSTACLE_HIGH.barrier * GROW.barrier! * 1.15, gable = OBSTACLE_HIGH.beamRoof * GROW.beam!, jumpTop = C.jumpHeight + BENNY_SIZE;
    expect(fence).toBeGreaterThan(C.clearHeight); expect(fence).toBeLessThan(C.jumpHeight);
    expect(OBSTACLE_HIGH.beamUnder).toBeGreaterThan(C.clearHeight); expect(gable).toBeGreaterThan(jumpTop + .5); expect(gable).toBeLessThan(C.springHeight);
    expect(OBSTACLE_HIGH.pillar).toBeGreaterThan(jumpTop + 1.5); expect(OBSTACLE_HIGH.pillar).toBeLessThan(C.springHeight);
  });
  it('stands a coin laid over a platform or a mid wall at its own height, not twice as high', () => {
    expect(standHeight(C.platformHeight, C.platformHeight + .5, 0)).toBeCloseTo(C.platformHeight + .5);
    expect(standHeight(1.6, 2.1, 0)).toBeCloseTo(2.1);
    expect(standHeight(0, 1.5, 0)).toBe(1.5);
    expect(standHeight(C.platformHeight, undefined, .5)).toBeCloseTo(C.platformHeight + .5);
    expect(standHeight(0, undefined, 1.1)).toBe(1.1);
  });
  it('finds the nearest row of pillars barring the whole road ahead, not a row with a way through', () => {
    const g = bare(), z = g.distance + 30, pillar = (lane: number, at: number, id: number) => g.entities.push({id, kind: 'pillar', lane, z: at});
    for (let lane = 0; lane < g.lanes; lane++) pillar(lane, z, 1 + lane);
    expect(fullPillarRow(g)).toBe(z);
    pillar(0, z - 10, 10); pillar(1, z - 10, 11); // A row with a lane free, nearer: not this one.
    expect(fullPillarRow(g)).toBe(z);
    for (let lane = 0; lane < g.lanes; lane++) pillar(lane, z + 12, 20 + lane); // A farther full row: the nearer one first.
    expect(fullPillarRow(g)).toBe(z);
    g.entities = g.entities.filter(e => e.id !== 2);
    expect(fullPillarRow(g)).toBe(z + 12);
    expect(fullPillarRow(g, 30)).toBe(-1); // Out of sight still.
  });
  it('always has a wall to run on, lit, beside a row of pillars across the road', () => {
    let rows = 0;
    for (const seed of [5, 11, 99]) {
      const g = startBennyRun(0, seed), seen = new Set<number>();
      for (let t = 0; t < 180_000; t += 250) {
        const row = fullPillarRow(g, WALL_CUE_FROM);
        if (row >= 0 && !seen.has(row)) {
          seen.add(row); rows++;
          // The wall the screen lights up: runnable, not the void, along the last metres before the row.
          expect(g.walls.some(w => w.runnable && !w.void && w.from <= row && w.to > row - 22)).toBe(true);
        }
        // (Benny passes everything unharmed, carried over the gaps: only the layout is checked, as in benny-run.test.ts.)
        g.entities = g.entities.filter(e => e.z > g.distance + 20);
        advanceBennyRun(g, t); g.lastBumpAt = null; g.fallFrom = null; g.over = false; g.pits = g.pits.filter(p => !p.open); const gap = holeAt(g); if (gap) g.distance = gap.to;
      }
    }
    expect(rows).toBeGreaterThan(0);
  });
});
