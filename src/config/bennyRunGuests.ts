import type {SpeciesId} from './species';

/**
 * Benny Rampage: rabbits of the island who show up on the road now and then (owner, 1 Dec. 2026: « Les lapins phoenix et Feu doivent
 * aider dragon. Les lapins Vol et Dadi doivent aider Benny. » ; « Plusieurs fois par course mais c'est assez rare »). Always there,
 * whether or not the player owns them. The rules are in src/simulation/bennyRun.ts (`guestDue`, `layGuest`, `followGuest`); this
 * table only says who comes: adding a rabbit later is one more row, with one of the existing effects.
 *
 * - `camp`: whom it helps, Benny or the Dragon (then it is a trap).
 * - `effect`: `carry` (Volant flies Benny over everything for a while), `bassWave` (Dadi runs beside her for 15 s, the waves of his
 *   speaker beating the creatures ahead: 2 Dec. 2026), `featherDrop` (Phoenix drops fire feathers in one or two lanes, three times),
 *   `flameLine` (Feu draws a line of low flames across the whole road, to jump, three times).
 * - `line`: what it says on arriving, word for word from the owner.
 * - `atlas`: its painted atlas in src/config/bennyRunArt.json.
 * - `weight`: its share of the draw within its camp.
 */
export type RunGuestCamp = 'benny' | 'dragon';
export type RunGuestEffect = 'carry' | 'bassWave' | 'featherDrop' | 'flameLine';
export interface RunGuestRow {
  species: SpeciesId;
  camp: RunGuestCamp;
  effect: RunGuestEffect;
  line: string;
  atlas: string;
  weight: number;
}

export const RUN_GUESTS: readonly RunGuestRow[] = [
  {species: 'volant', camp: 'benny', effect: 'carry', line: 'Je suis là Benny !', atlas: 'invite-volant', weight: 1},
  {species: 'dadi', camp: 'benny', effect: 'bassWave', line: "C'est Dadi on t'a dit", atlas: 'invite-dadi', weight: 1},
  {species: 'phoenix', camp: 'dragon', effect: 'featherDrop', line: 'Benny, rends le trésor !', atlas: 'invite-phoenix', weight: 1},
  {species: 'feu', camp: 'dragon', effect: 'flameLine', line: 'FLOUF FLOUF FLOUF', atlas: 'invite-feu', weight: 1},
];

/** The helpers wait beside the road for Benny to come by; the traps come from behind and lay what she must avoid. */
export const isRunGuestTrap = (effect: RunGuestEffect) => effect === 'featherDrop' || effect === 'flameLine';
