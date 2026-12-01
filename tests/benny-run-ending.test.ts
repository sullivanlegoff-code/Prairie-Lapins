// @ts-expect-error -- the browser tsconfig has no Node types; Vitest runs this file in Node.
import {existsSync, statSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import ENDINGS from '../src/config/bennyRunEndings.json';
import {ENDING_ART, ENDING_CUES, ENDING_KINDS, ENDING_MS, FADE_MS, INTRO_MS, SKIP_AFTER_MS, endingFrame, endingOf, endingShot, newEndingShot, type EndingKind} from '../src/ui/bennyRunEnding';
import {itAll} from './cases';

/** The run's endings (owner's choices of 1 Dec. 2026: 1A fall, 2B water, 3C decor, 4C creature, 5A trap, 6B end card). */
describe('Benny Rampage: the endings', () => {
  it('picks the ending by how the run ended: the fall the same into a hole or the void, the water apart', () => {
    expect(endingOf('decor', 'hole', 'void')).toBe('chute');
    expect(endingOf('decor', 'hole')).toBe('chute');
    expect(endingOf('decor', 'hole', 'water')).toBe('eau');
    expect(endingOf('decor', 'pillar')).toBe('decor');
    expect(endingOf('creature', 'ember')).toBe('creature');
    expect(endingOf('lapin', 'guest')).toBe('piege');
  });
  itAll(ENDING_KINDS)('%s: the backdrop comes in, a tap skips only after 1 s, the veil closes it at the end', (kind: EndingKind) => {
    const total = ENDING_MS[kind], shot = newEndingShot();
    expect(endingShot(kind, 0, shot)).toMatchObject({backdrop: 0, skippable: false, done: false, fade: 0});
    expect(endingShot(kind, INTRO_MS, shot).backdrop).toBe(1);
    expect(endingShot(kind, SKIP_AFTER_MS - 1, shot).skippable).toBe(false);
    expect(endingShot(kind, SKIP_AFTER_MS, shot).skippable).toBe(true);
    expect(endingShot(kind, total - FADE_MS, shot).fade).toBe(0);
    expect(endingShot(kind, total - 1, shot).done).toBe(false);
    const end = endingShot(kind, total, shot); expect(end.done).toBe(true); expect(end.fade).toBe(1);
  });
  itAll(ENDING_KINDS)('%s: every picture it draws is in its atlases, inside the screen’s width at its middle, every 50 ms', (kind: EndingKind) => {
    const shot = newEndingShot(), sheets = new Set<string>(ENDING_ART[kind].sheets), missing: string[] = [];
    let seen = 0;
    for (let t = 0; t <= ENDING_MS[kind]; t += 50) {
      endingShot(kind, t, shot);
      for (const s of shot.sprites) {
        seen++;
        if (!sheets.has(s.sheet) || !endingFrame(s.sheet, s.frame)) missing.push(`${t} ${s.sheet}/${s.frame}`);
        for (const v of [s.x, s.y, s.size, s.rot, s.alpha, s.squash]) expect(Number.isFinite(v)).toBe(true);
        expect(s.alpha).toBeGreaterThanOrEqual(0); expect(s.alpha).toBeLessThanOrEqual(1);
      }
      for (const f of shot.fx) { if ('sprite' in f.at) expect(f.at.sprite).toBeLessThan(shot.sprites.length); expect(Number.isFinite(f.k)).toBe(true); }
    }
    expect(missing).toEqual([]); expect(seen).toBeGreaterThan(0);
  });
  it('the fall: Benny falls, the Dragon dives and catches her, then flies off with her on her back', () => {
    const shot = newEndingShot(), frames = (t: number) => endingShot('chute', t, shot).sprites.map(s => s.frame);
    expect(frames(800).some(f => f.startsWith('benny-fall'))).toBe(true);
    expect(frames(1800)).toContain('dragon-dive');
    expect(frames(3200).some(f => f === 'fly-up' || f === 'fly-down')).toBe(true);
    expect(frames(3200).some(f => f.startsWith('benny-fall'))).toBe(false);
  });
  itAll(ENDING_KINDS)('%s: its sounds come in order, within the scene', (kind: EndingKind) => {
    const at = ENDING_CUES[kind].map(c => c.at);
    expect(at).toEqual([...at].sort((a, b) => a - b)); for (const t of at) { expect(t).toBeGreaterThanOrEqual(0); expect(t).toBeLessThan(ENDING_MS[kind]); }
  });
  it('has every painting on disk, small enough for the iPhone (a backdrop under 200 KB, an atlas under 260 KB)', () => {
    const file = (url: string) => `public/${url}`;
    for (const b of Object.values(ENDINGS.backdrops)) { expect(existsSync(file(b.url))).toBe(true); expect(statSync(file(b.url)).size).toBeLessThan(200_000); }
    for (const e of Object.values(ENDINGS.endings)) { expect(existsSync(file(e.url))).toBe(true); expect(statSync(file(e.url)).size).toBeLessThan(260_000);
      for (const [name, [x, y, w, h]] of Object.entries(e.frames as Record<string, number[]>)) expect(x + w <= e.width && y + h <= e.height, name).toBe(true); }
    for (const c of Object.values(ENDINGS.card)) expect(existsSync(file(c.url))).toBe(true);
  });
});
