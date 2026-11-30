// @vitest-environment happy-dom
import {afterEach, describe, expect, it, vi} from 'vitest';

// The laboratory build (`npm run build:lab`): the run's screen gives automatic captures a handle on the run.
vi.mock('../src/config/runtime', async original => ({...await original<typeof import('../src/config/runtime')>(), LABORATORY_BUILD: true}));
const {mountBennyRunActivity} = await import('../src/ui/BennyRunActivity');
type Lab = import('../src/ui/BennyRunActivity').BennyRunLab;

describe('« Benny Rampage » in the laboratory', () => {
  afterEach(() => { document.body.innerHTML = ''; });

  it('exposes window.__bennyRun: the run, a power given at once, a thing set ahead; gone with the screen', () => {
    Object.defineProperty(window, 'innerWidth', {value: 390, configurable: true}); Object.defineProperty(window, 'innerHeight', {value: 844, configurable: true});
    let now = 1000; const sounds: string[] = [];
    const activity = mountBennyRunActivity(document.body, {clock: () => now, frame: () => 0, best: () => 50, sound: kind => sounds.push(kind)});
    const lab = (window as unknown as {__bennyRun?: Lab}).__bennyRun!;
    expect(lab).toBeDefined(); expect(lab.game()).toBeNull(); expect(lab.power('bubble')).toBe(false);
    activity.open(); document.querySelector<HTMLElement>('[data-benny-run-start]')!.click(); now += 50;
    const g = lab.game()!; expect(g).toBe(activity.game);
    expect(lab.power('dash')).toBe(true); expect(g.active?.power).toBe('dash');
    // Its start plays as for a power picked up: its word's sound and the dash's whoosh.
    expect(sounds).toContain('power'); expect(sounds).toContain('whoosh');
    const pillar = lab.place('pillar', 12)!; expect(g.entities).toContain(pillar); expect(pillar).toMatchObject({kind: 'pillar', lane: g.lane});
    expect(pillar.z - g.distance).toBeCloseTo(12, 6);
    activity.dispose(); expect((window as unknown as {__bennyRun?: Lab}).__bennyRun).toBeUndefined();
  });
});
