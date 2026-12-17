// Every slide rolls its own look: drawing style, colour scheme, a finish, and
// the way it arrives on screen. Now and then it rolls a molart painting
// instead (see painter.js).

import { STYLES, COLORS, MOLART_ODDS } from './config.js';

const pick = (list, rng = Math.random) => list[Math.floor(rng() * list.length)];

// Styles a random roll may land on. Tube is left out: py2Dmol draws it as a
// thick trace that fills the frame, which read as a glitch when it came up at
// random. It is still one tap away on the style chip.
const ROLL_STYLES = STYLES.filter(s => s !== 'tube');

// Finishes are tweaks applied on top of a style's own defaults (py2Dmol resets
// those on every setStyle, so a finish is re-applied after it). Only the
// properties py2Dmol's own sliders write are touched.
export const FINISHES = {
  classic: { label: 'classic' },
  flat: { label: 'flat', outlineMode: 'none', shadow: false },
  chunky: { label: 'chunky', widthScale: 1.6 },
  slim: { label: 'slim', widthScale: 0.6 },
  inked: { label: 'inked', outlineMode: 'full', outlineWidth: 3, shadow: false },
  moody: { label: 'moody', shadowStrength: 1 },
};

// The ways a structure can arrive. All are rotations, scales and moves in the
// plane of the screen: none mirrors the picture, which would flip the
// handedness of every helix.
export const ENTRANCES = ['spin', 'zoom', 'drop', 'pop', 'swirl', 'rise'];

// molart styles left out of the draw. 'normal' is molart's plain scientific
// cartoon, which py2Dmol already covers. Molecular-surface styles are slow to
// build, so they are only drawn for smaller structures.
const MOLART_SKIP = new Set(['normal']);
const MOLART_SURFACE = new Set(['surface', 'frosted']);
// Measured on a laptop GPU: ~9 s for Frosted on 574 residues, against 0.3–2 s
// for the ribbon styles. Phones are slower still.
const SURFACE_MAX_RESIDUES = 250;

/** A molart style id, or null when the structure should not be painted. */
export function molartStyle(styles, residues, rng = Math.random, not = null) {
  const ok = styles.filter(s => !MOLART_SKIP.has(s.id) && s.id !== not
    && (!MOLART_SURFACE.has(s.id) || (residues || Infinity) <= SURFACE_MAX_RESIDUES));
  return ok.length ? pick(ok, rng) : null;
}

/** The look every slide gets while randomisation is off: the chips' choice, no finish, no entrance. */
export function fixedLook({ style, color }) {
  return { style, color, finish: 'classic', entrance: null };
}

/** A fresh py2Dmol look. `keep` pins fields (used when the reader changes one by hand). */
export function randomLook(keep = {}, rng = Math.random) {
  return {
    style: pick(ROLL_STYLES, rng),
    color: pick(COLORS, rng),
    finish: pick(Object.keys(FINISHES), rng),
    entrance: pick(ENTRANCES, rng),
    ...keep,
  };
}

/** Whether this slide rolls a molart painting. */
export function rollsMolart(rng = Math.random) {
  return rng() < MOLART_ODDS;
}
