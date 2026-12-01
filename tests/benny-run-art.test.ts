import {describe, expect, it} from 'vitest';
// @ts-expect-error -- the browser tsconfig has no Node types; Vitest runs this file in Node.
import {statSync} from 'node:fs';
import screen from '../src/ui/BennyRunActivity.ts?raw';
import look from '../src/ui/bennyRunLook.ts?raw';

// The screen and its tables (split on 23 Nov. 2026, lot 2.8): read as one.
const source = `${screen}
${look}`;
import RUN_ART from '../src/config/bennyRunArt.json';

/** « Benny Rampage »: every painting the run's renderer asks for is in its atlas, and each atlas file is there. */
const files = Object.keys(import.meta.glob('../public/assets/benny-run/*.webp')).map(path => path.replace('../public/', ''));
const atlases = RUN_ART as Record<string, {image: string; size: number; frames: Record<string, number[]>}>;

describe('the run’s painted atlases', () => {
  it('has a file for every atlas, and every frame in it', () => {
    for (const [name, atlas] of Object.entries(atlases)) {
      expect(files, name).toContain(atlas.image);
      expect(Object.keys(atlas.frames).length, name).toBeGreaterThan(0);
    }
  });
  it('holds every frame the renderer draws by name', () => {
    const asked = [...source.matchAll(/(?:paint|fitted)\(c, '([\w-]+)', '([\w-]+)'/g)].map(m => [m[1], m[2]]);
    expect(asked.length).toBeGreaterThan(8);
    for (const [name, frame] of asked) expect(atlases[name]?.frames[frame], `${name} ${frame}`).toBeDefined();
  });
  it('gives the chest its states (and its damaged look after a first blow), all drawn at the shut chest’s size', () => {
    expect(Object.keys(atlases.chests.frames)).toEqual(['intact', 'knocked', 'broken', 'damaged']);
    const sizes = Object.values(atlases.chests.frames).map(f => f.slice(2).join());
    expect(new Set(sizes).size).toBe(1);
  });
  it('gives each creature a picture for the moment it is struck', () => {
    for (const frame of ['dragonnet-hit', 'ember-smoke', 'flyer-hit', 'dragonnet-awake']) expect(atlases.creatures.frames[frame], frame).toBeDefined();
    for (const world of ['creatures-lave', 'creatures-neige'] as const) expect(Object.keys(atlases[world].frames), world).toEqual(Object.keys(atlases.creatures.frames));
    expect(source).toContain("vanishing !== null ? 'flyer-hit'");
  });
  it('paints the obstacles in volume (springboard, two boulders, the cart from the front, the two arrows) and the effects', () => {
    expect(Object.keys(atlases.obstacles.frames)).toEqual(['spring', 'rock-round', 'cart-front', 'arrow-up', 'arrow-down', 'rock-wide']);
    expect(Object.keys(atlases.eclats.frames)).toEqual(['pot-1', 'pot-2', 'pot-3', 'pot-4', 'gold-1', 'gold-2', 'wood', 'stone', 'dust-big', 'dust-small', 'spark', 'star']);
    for (const name of ['obstacles', 'eclats']) for (const frame of Object.values(atlases[name].frames)) expect(frame.length, name).toBe(4);
  });
  it('paints the track with its five textures and the sky in WebP, all light', () => {
    for (const name of ['decor-planches', 'decor-herbe', 'decor-falaise', 'decor-dalles', 'decor-dalles-lave', 'decor-dalles-neige', 'decor-socle-framboise', 'decor-corps-creme', 'decor-corps-ocre', 'decor-lave-pierre', 'decor-lave-sol', 'decor-neige-pierre', 'decor-neige-sol', 'decor-lave-socle-sombre', 'decor-lave-corps-basalte', 'decor-lave-corps-roche', 'decor-neige-socle-bois', 'decor-neige-corps-pierre', 'decor-neige-corps-roche', 'decor-bord', 'decor-bord-lave', 'decor-bord-neige', 'decor-arche-prairie', 'decor-arche-lave', 'decor-arche-neige']) {
      expect(files, name).toContain(`assets/benny-run/${name}.webp`);
      expect(source).toContain(`'${name}'`);
    }
    for (const name of ['fond-ciel-lave', 'fond-ciel-neige']) {
      expect(files, name).toContain(`assets/benny-run/${name}.webp`);
      expect(source).toContain(`assets/benny-run/${name}.webp`);
    }
  });
  it('paints the meadow’s decor of 30 Nov. 2026 (bale, bridge, ruins, ford) from the owner’s picks, light enough for the iPhone', () => {
    expect(Object.keys(atlases.foin.frames)).toEqual(['roll-1', 'roll-2', 'roll-3', 'roll-4', 'burst', 'dust']);
    expect(Object.keys(atlases.pont.frames)).toEqual(['deck', 'fall-1', 'fall-2', 'fall-3', 'post']);
    expect(Object.keys(atlases.ruines.frames)).toEqual(['pillar', 'rock-air', 'rock-down', 'arch']);
    expect(Object.keys(atlases.gue.frames)).toEqual(['stone-1', 'stone-2', 'stone-3', 'splash-1', 'splash-2', 'splash-3', 'splash-4']);
    // The bridge's and the ford's pictures share one square each: one scale from one picture to the next.
    for (const name of ['pont', 'gue']) expect(new Set(Object.values(atlases[name].frames).map(f => f.slice(2).join())).size, name).toBe(1);
    // The water (a tile), the ford's two banks and the ruined wall to run on: encoded, asked for by the screen.
    for (const name of ['decor-eau', 'gue-berge-pres', 'gue-berge-loin', 'ruines-mur']) { expect(files, name).toContain(`assets/benny-run/${name}.webp`); expect(source).toContain(`'${name}'`); }
    for (const name of ['foin', 'pont', 'ruines', 'gue', 'decor-eau', 'gue-berge-pres', 'gue-berge-loin', 'ruines-mur']) expect(statSync(`public/assets/benny-run/${name}.webp`).size, name).toBeLessThan(120_000);
    // The bale is drawn as a bale, never as a ball of fire, and has its own hint.
    expect(source).toContain('if (e.bale) return hayBale(');
    expect(source).toContain("e.bale ? ['bale'] : e.kind === 'fireball' ? ['fire']");
  });
  it('paints the island’s rabbits who come into the run (owner’s picks of 1 Dec. 2026), each in one square, light enough for the iPhone', () => {
    expect(Object.keys(atlases['invite-volant'].frames)).toEqual(['wait-1', 'wait-2', 'carry-1', 'carry-2']);
    expect(Object.keys(atlases['invite-dadi'].frames)).toEqual(['wait-1', 'wait-2', 'boom', 'wave']);
    expect(Object.keys(atlases['invite-phoenix'].frames)).toEqual(['fly-1', 'fly-2', 'turn', 'feather-1', 'feather-2']);
    expect(Object.keys(atlases['invite-feu'].frames)).toEqual(['run-1', 'run-2', 'cross-1', 'cross-2', 'flame-1', 'flame-2']);
    for (const name of ['invite-volant', 'invite-dadi', 'invite-phoenix', 'invite-feu']) {
      // One scale from one picture to the next (the rabbit never changes size), and a small file.
      expect(new Set(Object.values(atlases[name].frames).map(f => f.slice(2).join())).size, name).toBe(1);
      expect(statSync(`public/assets/benny-run/${name}.webp`).size, name).toBeLessThan(80_000);
    }
  });
  it('runs under the day sky of « Le vol de Benny » over the meadow, no more among the floating isles (owner, 21 Nov. 2026)', () => {
    expect(source).toContain('assets/benny-envol/fond-envol.webp');
    expect(source).not.toContain("'fond-ciel'");
  });
});
