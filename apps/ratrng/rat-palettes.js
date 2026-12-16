/*
 * rat-palettes.js - RATRNG stage palette table built from the shared character
 * table (stayawake/apps/shared/rat-character.js) plus an explicit, minimal
 * legacy delta.
 *
 * Intentional RATRNG differences:
 *   - ORDER keeps RATRNG's save-index order (state.paletteIdx indexes this list).
 *   - `warm` / AMBER.SH exists only in RATRNG's stage list (legacy slot 1).
 *   - `candy` / 5D.AURA uses the darker RATRNG stage mid colour #301d38.
 * All other colours/names come from RatCharacter.PALETTES. Do not add a copy of
 * the shared table here; add shared colours to rat-character.js instead.
 *
 * Classic script; load after ../shared/rat-character.js. Exposes
 * window.RatRngPalettes (array).
 */
(function (global) {
  'use strict';
  const RC = global.RatCharacter;
  if (!RC) throw new Error('rat-palettes.js needs shared rat-character.js first');

  const ORDER = ['mono', 'warm', 'phosphor', 'b3ll', 'candy', 'liberos', 'kitten', 'void0'];
  const OVERRIDES = {
    warm: { name: 'AMBER.SH', g: '#0e0c10', m: '#2c2620', a: '#f2d388', s: '#d8d2c6', r: '#ffb347' },
    candy: { m: '#301d38' },
  };
  const byId = new Map(RC.PALETTES.map((palette) => [palette.id, palette]));

  const palettes = ORDER.map((id) => {
    const base = byId.get(id) || OVERRIDES[id];
    if (!base) throw new Error('rat-palettes.js: unknown shared palette ' + id);
    return Object.assign({ id }, base, OVERRIDES[id] || {});
  });

  global.RatRngPalettes = palettes;
})(typeof window !== 'undefined' ? window : globalThis);
