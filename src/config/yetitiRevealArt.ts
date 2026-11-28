import show from './yetitiReveal.json';

/**
 * Yetiti's first appearance (owner, 28 November 2026: « une animation pour l'obtention de Yetiti. L'animation doit être de grande
 * ampleur », concept A « La grande tempête » chosen on the painted board output/imagegen/yetiti-apparition-v1/, ignored by Git).
 * Paintings made with the image model, prepared by scripts/prepare-yetiti-reveal.mjs: the storm and the aurora night edge to edge,
 * and, cut out of flat magenta, a gust of blizzard, a burst of snow, one yeti footprint and six snowflakes. Yetiti itself is always its
 * approved drawing: the shadow in the storm is that drawing darkened, never a new picture.
 */
export interface YetitiRevealArt {url: string; width: number; height: number}
type Name = keyof typeof show;
const art = (name: Name): YetitiRevealArt => ({url: `${import.meta.env.BASE_URL}assets/effects/yetiti/${name}.png`, ...show[name]});
export const YETITI_ID = 'yetiti';
export const YETITI_FX = {
  storm: art('storm'), aurora: art('aurora'), gust: art('gust'), burst: art('burst'), footprint: art('footprint'),
  flakes: [art('flake-1'), art('flake-2'), art('flake-3'), art('flake-4'), art('flake-5'), art('flake-6')],
} as const;
/** Where Yetiti's eyes are in its drawing (fractions of the 448 × 710 picture): they glow in the storm's shadow. */
export const YETITI_EYES = [{x: .56, y: .205}, {x: .735, y: .197}] as const;
