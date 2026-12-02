// @vitest-environment happy-dom
// Tapping the Antre du dragon on the island opens Benny Rampage straight on the cave (owner, 2 Dec. 2026); its panel stays reachable
// in the arrangement, to move the building, and for an island without Benny.
import {beforeEach, afterEach, expect, it, vi} from 'vitest';
import html from '../index.html?raw';
import {GameUI} from '../src/ui/GameUI';
import {GameController} from '../src/application/GameController';
import {PreferenceStore} from '../src/ui/preferences';
import {createGame, encodeGame} from '../src/simulation';
import {emptyBuilding} from '../src/state/initial';
import {SAVE_KEY} from '../src/persistence/storage';
import {cumulativeLevelXp} from '../src/simulation/progression';
import {buildingPlacementReason} from '../src/simulation/placement';
import type {GameState} from '../src/state/types';
import type {MeadowScene} from '../src/display/MeadowScene';

const cleanups: (() => void)[] = [];
beforeEach(() => {
  document.body.innerHTML = html.match(/<body>([\s\S]*)<\/body>/)![1].replace(/<script[\s\S]*?<\/script>/g, '');
  localStorage.clear(); vi.stubGlobal('requestAnimationFrame', () => 0); vi.stubGlobal('cancelAnimationFrame', () => {});
  HTMLDialogElement.prototype.showModal = function () { this.open = true; }; HTMLDialogElement.prototype.close = function () { this.open = false; };
});
afterEach(() => { cleanups.splice(0).reverse().forEach(f => f()); vi.unstubAllGlobals(); });

function mount(withBenny: boolean) {
  const s: GameState = createGame(0); s.pattes = 10_000; s.progression = {totalXp: cumulativeLevelXp(25), rewardedThroughLevel: 25};
  s.debris = [];
  const free = () => { for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) if (!buildingPlacementReason(s, x, y, undefined, 'lair')) return {x, y}; throw Error('No space'); };
  const c = free(); s.buildings.push(emptyBuilding('building-100', 'lair', c.x, c.y));
  if (withBenny) s.rabbits.push({id: 'rabbit-101', species: 'benny', affection: 1, enclosureId: s.rabbits[0]?.enclosureId ?? s.buildings[0].id});
  if (withBenny) s.discovered.push('benny');
  s.nextId = 102;
  const values = new Map([[SAVE_KEY, encodeGame(s)]]);
  const controller = new GameController({getItem: k => values.get(k) ?? null, setItem: (k, v) => { values.set(k, v); }}, () => 0);
  const scene = {setRabbitPurchase: vi.fn(), setExpansion: vi.fn(), setPlacement: vi.fn(), setArrangement: vi.fn(), setDecorationSelection: vi.fn(), setPhoto: vi.fn(), playPicnic: vi.fn(), reactToFeed: vi.fn(), recenter: vi.fn()} as unknown as MeadowScene;
  const prefs = new PreferenceStore('benny-lair-tap'); prefs.set({tutorial: false, muted: true});
  const ui = new GameUI(controller, scene, () => 0, prefs); cleanups.push(() => { ui.dispose(); controller.dispose(); });
  const run = {active: false, prepare: vi.fn(), open: vi.fn(), close: vi.fn(), dispose: vi.fn()};
  (ui as unknown as {bennyRun: typeof run}).bennyRun = run;
  return {ui, run};
}
const panelText = () => document.getElementById('panel-content')!.textContent ?? '';

it('opens Benny Rampage straight from a tap on the lair, without the old panel', () => {
  const {ui, run} = mount(true);
  ui.select({kind: 'building', id: 'building-100'});
  expect(run.open).toHaveBeenCalledTimes(1);
  expect(panelText()).not.toContain('Jouer à Benny Rampage');
});

it('keeps the lair’s panel without Benny on the island', () => {
  const {ui, run} = mount(false);
  ui.select({kind: 'building', id: 'building-100'});
  expect(run.open).not.toHaveBeenCalled();
});
