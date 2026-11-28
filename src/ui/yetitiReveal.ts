import {YETITI_EYES, YETITI_FX as FX, YETITI_ID} from '../config/yetitiRevealArt';
import {rabbitArt} from '../config/rabbitArt';
import {revealEnd, type RevealText} from './legendaryReveal';
import {preferWebp} from '../display/webpTwins';
import {prefersReducedMotion} from '../display/reducedMotion';

/**
 * Yetiti's first appearance (owner, 28 November 2026: « une animation pour l'obtention de Yetiti. L'animation doit être de grande
 * ampleur »), concept A « La grande tempête » of the painted board: a huge blizzard rises and sweeps the whole screen; a giant furry
 * shadow shows through it, its eyes glowing, while great footprints come towards the player in the snow; then Yetiti bursts out of
 * the storm in an explosion of snow that drives the blizzard away at once and throws snowflakes at the player; the sky clears into a
 * starry night under a great aurora, where Yetiti stays, breathing, while snow falls slowly, and the words come one after the other.
 * Only played the first time a player gets a Yetiti (and replayed from its sheet on request). A tap skips to the calm end; with
 * reduced motion the end only fades in. Purely visual: the dialog is created here and removed when it closes.
 */
/** The calm end is reached at the latest here, once the words have come. */
const END_MS = 9_000;
const GUSTS = 4, STORM_FLAKES = 34, PRINTS = 4, THROWN = 18, FALLING = 16;

const rand = (seed: number) => { const x = Math.sin(seed * 57.3 + 2.9) * 43758.5453; return x - Math.floor(x); };
const url = (art: {url: string}) => preferWebp(art.url);
function image(src: string, className: string): HTMLImageElement {
  const img = document.createElement('img'); img.src = src; img.alt = ''; img.className = className; img.draggable = false; img.decoding = 'async'; return img;
}
function layer(className: string, children: Element[] = []): HTMLDivElement {
  const div = document.createElement('div'); div.className = className; div.setAttribute('aria-hidden', 'true'); div.append(...children); return div;
}
const flake = (k: number) => url(FX.flakes[k % FX.flakes.length]);
/** Snowflakes on their own beat: position, delay, duration, sway, size and spin as CSS variables. */
function flakes(className: string, count: number, seed: number): HTMLImageElement[] {
  return Array.from({length: count}, (_, k) => {
    const piece = image(flake(k + seed), className), r = (n: number) => rand(seed + k * 13 + n);
    piece.style.setProperty('--x', `${(r(1) * 104 - 2).toFixed(1)}%`); piece.style.setProperty('--y', `${(r(2) * 100).toFixed(1)}%`);
    piece.style.setProperty('--d', `${(r(3) * 1.8).toFixed(2)}s`); piece.style.setProperty('--t', `${(.7 + r(4) * .8).toFixed(2)}s`);
    piece.style.setProperty('--dx', `${((r(5) * 2 - 1) * 8).toFixed(1)}vw`); piece.style.setProperty('--s', (.5 + r(6) * 1).toFixed(2));
    piece.style.setProperty('--r', `${Math.round((r(7) * 2 - 1) * 260)}deg`);
    return piece;
  });
}
/** The flakes the burst throws at the player, all around Yetiti. */
function thrown(): HTMLImageElement[] {
  return Array.from({length: THROWN}, (_, k) => {
    const piece = image(flake(k), 'yr-thrown'), angle = Math.PI * 2 * (k / THROWN + rand(k + 5) * .04), far = 34 + rand(k + 9) * 40;
    piece.style.setProperty('--sx', `${(Math.cos(angle) * far * 1.3).toFixed(1)}dvh`); piece.style.setProperty('--sy', `${(Math.sin(angle) * far).toFixed(1)}dvh`);
    piece.style.setProperty('--d', `${(rand(k + 21) * .18).toFixed(2)}s`); piece.style.setProperty('--s', (.8 + rand(k + 33) * 1.6).toFixed(2));
    piece.style.setProperty('--r', `${Math.round((rand(k + 41) * 2 - 1) * 300)}deg`);
    return piece;
  });
}
/** The footprints coming towards the player: left, right, left, right, each one nearer and larger. */
function prints(): HTMLImageElement[] {
  return Array.from({length: PRINTS}, (_, k) => {
    const piece = image(url(FX.footprint), 'yr-print'); piece.style.setProperty('--k', String(k));
    piece.style.setProperty('--px', `${(k % 2 ? 56 : 44) + (k % 2 ? 1 : -1) * k * 2}%`); piece.style.setProperty('--py', `${66 + k * 8}%`);
    piece.style.setProperty('--ps', (.45 + k * .32).toFixed(2));
    return piece;
  });
}
/** The giant shadow in the storm: Yetiti's own drawing, darkened and blurred, with its two eyes glowing. */
function shadow(drawing: string): HTMLElement {
  const eyes = YETITI_EYES.map((eye, k) => {
    const glow = document.createElement('span'); glow.className = `yr-eye yr-eye-${k}`;
    glow.style.left = `${(eye.x * 100).toFixed(1)}%`; glow.style.top = `${(eye.y * 100).toFixed(1)}%`; return glow;
  });
  return layer('yr-shadow', [image(drawing, 'yr-shadow-body'), ...eyes]);
}

/** Opens Yetiti's appearance; `onClose` runs once when the player closes it (button or Escape). */
export function showYetitiReveal(text: RevealText, onClose: () => void = () => {}): HTMLDialogElement {
  const dialog = document.createElement('dialog');
  dialog.className = 'yetiti-reveal'; dialog.dataset.species = YETITI_ID; dialog.dataset.rarity = 'epic';
  dialog.setAttribute('aria-labelledby', 'yetiti-reveal-title');
  const drawing = preferWebp(rabbitArt(YETITI_ID)?.url ?? '');
  const storm = layer('yr-storm', [image(url(FX.storm), 'yr-sky yr-storm-sky')]);
  const aurora = layer('yr-aurora', [image(url(FX.aurora), 'yr-sky yr-aurora-sky'), image(url(FX.aurora), 'yr-sky yr-aurora-glow')]);
  const gusts = layer('yr-gusts', Array.from({length: GUSTS}, (_, k) => { const gust = image(url(FX.gust), 'yr-gust'); gust.style.setProperty('--k', String(k)); return gust; }));
  const blizzard = layer('yr-blizzard', flakes('yr-blow', STORM_FLAKES, 3));
  const rabbit = image(drawing, 'yr-rabbit'); rabbit.alt = text.name;
  const yetiti = document.createElement('div'); yetiti.className = 'yr-yetiti';
  const body = document.createElement('div'); body.className = 'yr-body'; body.append(rabbit);
  yetiti.append(image(url(FX.burst), 'yr-burst'), body);
  yetiti.firstElementChild!.setAttribute('aria-hidden', 'true');
  const hero = document.createElement('div'); hero.className = 'yr-hero'; hero.append(yetiti, layer('yr-throw', thrown()));
  const words = document.createElement('div'); words.className = 'yr-text';
  const title = document.createElement('h2'); title.id = 'yetiti-reveal-title'; title.textContent = text.title;
  const name = document.createElement('h3'); name.textContent = text.name;
  const badge = document.createElement('p'); badge.className = 'yr-badge'; badge.textContent = 'Épique';
  const details = document.createElement('p'); details.className = 'yr-details'; details.textContent = text.details;
  words.append(title, name, badge, details);
  // The shadow and the footprints come above the gusts, so they stay seen through the storm.
  dialog.append(aurora, storm, gusts, shadow(drawing), layer('yr-prints', prints()), blizzard, layer('yr-flash'), hero, layer('yr-snowfall', flakes('yr-fall', FALLING, 71)), words);

  const finish = () => { dialog.classList.add('is-final'); window.clearTimeout(timer); };
  const reduced = prefersReducedMotion();
  const timer = window.setTimeout(finish, END_MS);
  let closed = false, started = false;
  const close = () => { if (closed) return; closed = true; window.clearTimeout(timer); if (dialog.open) dialog.close(); dialog.remove(); onClose(); };
  // A tap anywhere but a button jumps to the calm end; the button closes.
  const button = revealEnd(dialog, words, text, finish, close);
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('close', close);
  document.body.append(dialog);
  if (reduced) finish();
  dialog.showModal(); button.focus({preventScroll: true});
  // The storm starts once its sky, the gust and Yetiti are ready (at most a short wait), so nothing flashes in empty.
  const ready = [...dialog.querySelectorAll<HTMLImageElement>('.yr-storm-sky, .yr-gust, .yr-rabbit')]
    .map(img => img.complete || typeof img.decode !== 'function' ? Promise.resolve() : img.decode().catch(() => {}));
  Promise.race([Promise.all(ready), new Promise(resolve => window.setTimeout(resolve, 1500))]).then(() => {
    if (started) return; started = true; dialog.classList.add('is-playing');
  });
  return dialog;
}
