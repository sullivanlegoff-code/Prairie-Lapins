// @vitest-environment happy-dom
// Yetiti's first appearance (owner, 28 November 2026: « une animation pour l'obtention de Yetiti. L'animation doit être de grande
// ampleur », concept A « La grande tempête »): played the first time a Yetiti is obtained, replayed from its sheet.
import html from '../index.html?raw';
// @ts-expect-error -- the browser tsconfig has no Node types; Vitest runs this file in Node.
import {existsSync, readFileSync} from 'node:fs';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {itAll} from './cases';
import {YETITI_EYES, YETITI_FX} from '../src/config/yetitiRevealArt';
import {showYetitiReveal} from '../src/ui/yetitiReveal';
import {GameController} from '../src/application/GameController';
import {GameUI} from '../src/ui/GameUI';
import {PreferenceStore} from '../src/ui/preferences';
import type {MeadowScene} from '../src/display/MeadowScene';
import {encodeGame} from '../src/simulation';
import {SAVE_KEY, type SaveStorage} from '../src/persistence/storage';
import {establishHistoricalLevelRights} from '../src/simulation/levelRights';
import type {GameState} from '../src/state/types';
import {previousStart} from './regression-start';
import twins from '../src/config/webpTwins.json';

const text = {title: 'Nouvelle découverte !', name: 'Yetiti', details: 'Neige · Paille · Épique', button: 'Bienvenue dans la prairie'};
const publicFile = (url: string) => 'public/' + url.replace(/^.*?assets\//, 'assets/');
const pngSize = (bytes: Uint8Array) => { const v = new DataView(bytes.buffer, bytes.byteOffset); return [v.getUint32(16), v.getUint32(20)]; };
const reducedMotion = (reduce: boolean) => vi.stubGlobal('matchMedia', (query: string) => ({matches: reduce && query.includes('reduce'), media: query, addEventListener() {}, removeEventListener() {}}));

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
});
afterEach(() => { document.querySelectorAll('dialog').forEach(d => d.remove()); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('Yetiti appearance pictures', () => {
  const all = [YETITI_FX.storm, YETITI_FX.aurora, YETITI_FX.gust, YETITI_FX.burst, YETITI_FX.footprint, ...YETITI_FX.flakes];
  itAll(all.map(art => [art.url, art] as const))('%s is a painting of its declared size with a light WebP twin', (_url, art) => {
    const file = publicFile(art.url); expect(existsSync(file)).toBe(true);
    expect(pngSize(readFileSync(file))).toEqual([art.width, art.height]);
    expect(twins as string[]).toContain(file.slice('public/'.length));
    expect(readFileSync(file.replace(/\.png$/, '.webp')).length).toBeLessThan(500_000);
  });
  it('keeps six snowflakes, and the eyes inside Yetiti’s face', () => {
    expect(YETITI_FX.flakes).toHaveLength(6);
    for (const eye of YETITI_EYES) { expect(eye.x).toBeGreaterThan(.4); expect(eye.x).toBeLessThan(.85); expect(eye.y).toBeLessThan(.3); }
  });
});

describe('Yetiti first appearance', () => {
  it('opens on the storm, the gusts, the shadow and its footprints, then Yetiti bursts out under the aurora with its Epic words', () => {
    reducedMotion(false); let closed = 0;
    const dialog = showYetitiReveal(text, () => closed++);
    expect(dialog.open).toBe(true); expect(dialog.classList.contains('yetiti-reveal')).toBe(true); expect(dialog.classList.contains('is-final')).toBe(false);
    expect(dialog.querySelector('.yr-storm-sky')!.getAttribute('src')).toMatch(/effects\/yetiti\/storm\.(webp|png)$/);
    expect(dialog.querySelector('.yr-aurora-sky')!.getAttribute('src')).toMatch(/effects\/yetiti\/aurora\.(webp|png)$/);
    expect(dialog.querySelectorAll('.yr-gust')).toHaveLength(4); expect(dialog.querySelectorAll('.yr-print')).toHaveLength(4);
    expect(dialog.querySelectorAll('.yr-blow').length).toBeGreaterThan(20); expect(dialog.querySelectorAll('.yr-thrown').length).toBeGreaterThan(10);
    expect(dialog.querySelectorAll('.yr-fall').length).toBeGreaterThan(10); expect(dialog.querySelector('.yr-burst')).not.toBeNull();
    // The footprints come nearer: each one lower and larger than the one before.
    const prints = [...dialog.querySelectorAll<HTMLElement>('.yr-print')], at = (p: HTMLElement, v: string) => parseFloat(p.style.getPropertyValue(v));
    prints.forEach((p, k) => { if (k) { expect(at(p, '--py')).toBeGreaterThan(at(prints[k - 1], '--py')); expect(at(p, '--ps')).toBeGreaterThan(at(prints[k - 1], '--ps')); } });
    // The shadow is Yetiti's own approved drawing, never a new picture, with its two eyes.
    const drawing = dialog.querySelector<HTMLImageElement>('.yr-rabbit')!;
    expect(drawing.alt).toBe('Yetiti'); expect(drawing.getAttribute('src')).toMatch(/rabbits\/yetiti\/yetiti-v1\.(webp|png)$/);
    expect(dialog.querySelector('.yr-shadow-body')!.getAttribute('src')).toBe(drawing.getAttribute('src'));
    expect(dialog.querySelectorAll('.yr-shadow .yr-eye')).toHaveLength(2);
    // Never the evolution's drawing or name (owner's rule: evolutions stay a surprise).
    expect(dialog.innerHTML).not.toContain('yetiti-v2'); expect(dialog.textContent).not.toContain('Aura');
    expect(dialog.querySelector('.yr-badge')!.textContent).toBe('Épique'); expect(dialog.textContent).not.toContain('Légendaire');
    expect(dialog.getAttribute('aria-labelledby')).toBe('yetiti-reveal-title'); expect(dialog.querySelector('#yetiti-reveal-title')!.textContent).toBe('Nouvelle découverte !');
    for (const layer of dialog.querySelectorAll('.yr-storm, .yr-aurora, .yr-gusts, .yr-blizzard, .yr-prints, .yr-shadow, .yr-flash, .yr-snowfall, .yr-throw'))
      expect(layer.getAttribute('aria-hidden')).toBe('true');
    const button = [...dialog.querySelectorAll('button')].find(b => b.textContent === 'Bienvenue dans la prairie')!;
    expect(document.activeElement).toBe(button);
    dialog.querySelector<HTMLElement>('.yr-storm')!.click(); expect(dialog.classList.contains('is-final')).toBe(true); expect(dialog.open).toBe(true);
    button.click(); expect(closed).toBe(1); expect(document.querySelector('dialog.yetiti-reveal')).toBeNull();
    button.click(); expect(closed).toBe(1);
  });
  it('goes straight to the calm end with reduced motion, where things only fade in', () => {
    reducedMotion(true);
    const dialog = showYetitiReveal(text);
    expect(dialog.classList.contains('is-final')).toBe(true);
    const css = readFileSync('src/display/yetiti-reveal.css', 'utf8') as string, reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    const block = reduced.slice(0, reduced.indexOf('\n}\n'));
    expect(block).toContain('.yr-yetiti'); expect(block).toContain('.yr-aurora');
    for (const name of block.matchAll(/animation: (yr-[\w-]+)/g)) expect(name[1]).toBe('yr-fade-in');
    dialog.dispatchEvent(new Event('cancel', {cancelable: true}));
    expect(document.querySelector('dialog.yetiti-reveal')).toBeNull();
  });
  it('the calm end hides the storm and keeps the aurora night, Yetiti and the words', () => {
    const css = readFileSync('src/display/yetiti-reveal.css', 'utf8') as string;
    const hidden = css.match(/\.yetiti-reveal\.is-final :is\(([^)]*)\) \{ display: none; \}/)![1];
    for (const part of ['.yr-storm', '.yr-gusts', '.yr-blizzard', '.yr-prints', '.yr-shadow']) expect(hidden).toContain(part);
    for (const part of ['.yr-aurora', '.yr-yetiti', '.yr-text']) expect(hidden).not.toContain(part);
    // The dialog styles of the menus leave this full-screen dialog alone, like the legendaries' and Benny's.
    for (const file of ['src/display/menus.css', 'src/display/ui-kit.css']) expect(readFileSync(file, 'utf8') as string).toContain(':not(.yetiti-reveal)');
    expect(readFileSync('src/main.ts', 'utf8') as string).toContain("import './display/yetiti-reveal.css';");
  });
});

describe('Yetiti in the game', () => {
  const cleanups: (() => void)[] = [];
  beforeEach(() => {
    document.body.innerHTML = html.match(/<body>([\s\S]*)<\/body>/)![1].replace(/<script[\s\S]*?<\/script>/g, '');
    document.getElementById('app')!.inert = false; document.getElementById('loading-screen')!.hidden = true;
    localStorage.clear(); reducedMotion(false);
    vi.stubGlobal('requestAnimationFrame', () => 0); vi.stubGlobal('cancelAnimationFrame', () => {});
  });
  afterEach(() => { for (const cleanup of cleanups.splice(0).reverse()) cleanup(); });
  /** A ready Yetiti in the nursery; `known`: the player already has had one. */
  function game(known: boolean): GameState {
    const s = previousStart(0), nursery = s.buildings.find(b => b.kind === 'nursery')!;
    nursery.nursery = {capacity: 3, babies: [{slot: 0, birth: {id: 'birth-6', species: 'yetiti', guaranteed: false, reservedDiscovery: false}, startedAt: 0, readyAt: 0}]};
    s.missions.events.welcome = 1; s.nextId = 9; if (known) s.discovered.push('yetiti');
    return s;
  }
  function setup(initial: GameState) {
    establishHistoricalLevelRights(initial);
    const data = new Map<string, string>([[SAVE_KEY, encodeGame(initial)]]);
    const storage: SaveStorage = {scope: 'normal', getItem: key => data.get(key) ?? null, setItem: (key, value) => { data.set(key, value); }};
    const controller = new GameController(storage, () => 0, () => .65);
    const scene = new Proxy({}, {get: () => vi.fn()}) as unknown as MeadowScene;
    const prefs = new PreferenceStore('test-yetiti'); prefs.set({muted: true, tutorial: false});
    const ui = new GameUI(controller, scene, () => 0, prefs);
    cleanups.push(() => { ui.dispose(); controller.dispose(); });
    return ui;
  }
  const reception = () => document.getElementById('reception-dialog') as HTMLDialogElement;

  it('plays the storm when the first Yetiti is ready in the nursery, with the reception choices at its end', () => {
    const ui = setup(game(false));
    ui.select({kind: 'nurseryBaby', id: 'birth-6'});
    expect(reception().open).toBe(false);
    const show = document.querySelector<HTMLDialogElement>('dialog.yetiti-reveal.reception-show')!;
    expect(show).not.toBeNull(); expect(show.open).toBe(true); expect(show.dataset.birthId).toBe('birth-6');
    expect(show.textContent).toContain('Ton lapereau est prêt !'); expect(show.querySelector('.reveal-new')!.textContent).toBe('Nouvelle espèce');
    show.click(); expect(show.querySelector('[data-reception="welcome"]')!.textContent).toBe('Accueillir');
    expect(document.querySelector('dialog.legendary-reveal, dialog.benny-reveal')).toBeNull();
  });
  it('keeps the usual reception card once the player already has had a Yetiti', () => {
    const ui = setup(game(true));
    ui.select({kind: 'nurseryBaby', id: 'birth-6'});
    expect(reception().open).toBe(true); expect(document.querySelector('dialog.yetiti-reveal')).toBeNull();
  });
  it('plays it on discovery (a Yetiti from the Christmas market) and replays it from its sheet', () => {
    const ui = setup(game(true));
    (ui as unknown as {discovery(species: string): void}).discovery('yetiti');
    const reveal = document.querySelector<HTMLDialogElement>('dialog.yetiti-reveal')!;
    expect(reveal).not.toBeNull(); expect(reveal.textContent).toContain('Nouvelle découverte !'); expect(reveal.textContent).toContain('Épique');
    expect([...document.querySelectorAll<HTMLDialogElement>('dialog')].filter(d => d.open && d !== reveal)).toHaveLength(0);
    [...reveal.querySelectorAll('button')].find(b => b.textContent === 'Bienvenue dans la prairie')!.click();
    expect(document.querySelector('dialog.yetiti-reveal')).toBeNull();
    ui.open({kind: 'species', species: 'yetiti'});
    const replay = document.querySelector<HTMLButtonElement>('#panel-content [data-replay-reveal="yetiti"]')!;
    expect(replay.textContent).toBe('Revoir l’apparition'); replay.click();
    expect(document.querySelector('dialog.yetiti-reveal')).not.toBeNull();
  });
});
