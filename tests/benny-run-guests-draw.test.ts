import {describe, expect, it} from 'vitest';
import screen from '../src/ui/BennyRunActivity.ts?raw';
import guestArtSource from '../src/ui/bennyRunGuestArt.ts?raw';
import RUN_ART from '../src/config/bennyRunArt.json';
import {RUN_GUESTS} from '../src/config/bennyRunGuests';
import {PAINTED, TAKE_OFF_MS, takeOffHeight} from '../src/ui/bennyRunLook';
import {GUEST_ATLASES, GUEST_FRAMES, GUEST_HEIGHT, guestSquare} from '../src/ui/bennyRunGuestArt';

/** « Benny Rampage »: the island's rabbits drawn in the run (1 Dec. 2026). */
const atlases = RUN_ART as unknown as Record<string, {frames: Record<string, number[]>}>;

describe('the island’s rabbits drawn in the run', () => {
  it('draws only pictures that are in each rabbit’s atlas', () => {
    for (const row of RUN_GUESTS) {
      const frames = GUEST_FRAMES[row.species as keyof typeof GUEST_FRAMES];
      expect(frames, row.species).toBeDefined();
      for (const list of Object.values(frames)) for (const frame of list) expect(atlases[row.atlas]?.frames[frame], `${row.atlas} ${frame}`).toBeDefined();
    }
    expect(GUEST_ATLASES).toEqual(['invite-volant', 'invite-dadi', 'invite-phoenix', 'invite-feu']);
  });
  it('loads their atlases on demand, when a rabbit is laid ahead, never with the run’s, and lets them go with the run', () => {
    for (const atlas of GUEST_ATLASES) expect(PAINTED as readonly string[]).not.toContain(atlas);
    expect(screen).toContain('const q = g.guest; if (q) guestArt.load(q.atlas);');
    expect(screen).toMatch(/releaseArt\(\): void \{[\s\S]*?guestArt\.release\(\);/);
  });
  it('says each rabbit’s own line from the table (never copied into the screen)', () => {
    for (const row of RUN_GUESTS) expect(screen + guestArtSource, row.line).not.toContain(row.line);
    expect(screen).toContain('speechBubble(c, q.line,');
    expect(RUN_GUESTS.map(r => r.line)).toEqual(['Je suis là Benny !', "C'est Dadi on t'a dit", 'Benny, rends le trésor !', 'FLOUF FLOUF FLOUF']);
  });
  it('sizes them as on the island next to Benny', () => {
    expect(GUEST_HEIGHT).toEqual({volant: 1, dadi: 1.05, phoenix: .92, feu: .7});
    // Feu is drawn smaller than Volant, Dadi a little taller (once each square's share is taken into account).
    expect(guestSquare('invite-feu', 'feu', 1) * .6).toBeLessThan(guestSquare('invite-volant', 'volant', 1) * .66);
    expect(guestSquare('invite-dadi', 'dadi', 1) * .89).toBeGreaterThan(guestSquare('invite-volant', 'volant', 1) * .66);
  });
  it('draws Volant carrying her, Dadi’s wave, the traps’ shadows before they fall, and no shapes in their place', () => {
    expect(screen).toContain("if (g.carry && guestArt.draw(c, 'invite-volant', GUEST_FRAMES.volant.carry[");
    expect(screen).toContain("guestArt.draw(c, 'invite-dadi', GUEST_FRAMES.dadi.wave[0]");
    expect(screen).toContain("case 'feather': case 'flame': return guestTrap(c, e, x, y, w, at);");
    expect(screen).toMatch(/feather: \{colour: '#[0-9a-f]+', w: FEATHER_WIDE, h: FEATHER_HIGH, label: 'saute'\}/);
  });
  it('takes Benny up with Volant from where she is, over the Envol’s take-off, never at once (both kept under the top bar)', () => {
    // From a wall (about 2.5 m) to the flight's height: still on the wall at the start, rising, never past the top, there at the end.
    expect(takeOffHeight(2.5, 6, 0)).toBe(2.5);
    let last = 2.5;
    for (let ms = 30; ms <= TAKE_OFF_MS; ms += 30) { const h = takeOffHeight(2.5, 6, ms); expect(h).toBeGreaterThanOrEqual(last); expect(h).toBeLessThanOrEqual(6); last = h; }
    expect(takeOffHeight(2.5, 6, TAKE_OFF_MS)).toBe(6); expect(takeOffHeight(2.5, 6, 5000)).toBe(6); expect(takeOffHeight(0, 6, 100)).toBeLessThan(4);
    // The screen starts it when Volant takes her, from her height as last drawn, and the flight's height follows it.
    expect(screen).toMatch(/case 'guestHelp':[\s\S]*?else \{ liftAt = g\.at; liftFrom = shownUp;/);
    expect(screen).toContain('liftAt > powerFrom ? takeOffHeight(liftFrom, runHeight(g), g.at - liftAt)');
    expect(screen).toContain('powerFrom = -1e9; liftAt = -1e9;');
  });
  it('gives the laboratory a rabbit to lay ahead, for captures', () => {
    expect(screen).toContain('guest(species: SpeciesId, ahead: number): number | null;');
    expect(screen).toContain('const end = layRunGuest(g, species, z);');
  });
});
