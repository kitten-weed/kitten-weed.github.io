/*
 * app-context.js - shared state, DOM helpers and scene references for R4TMAKER.
 *
 * One mutable app object is the single context shared by the controller
 * modules. Modules import { app } and never keep private copies of the scene,
 * doll, room manager, post FX or UI3D references. state stays one object for
 * the lifetime of the page, so modules may alias it with `const { state } = app`.
 *
 * Legacy rules:
 *   - Character saves go through RatCharacter.encode/decode/sanitize only.
 *   - Unlock state is read live from RatUnlocks; never cache it here.
 *   - allowPersist=false protects a #rat= shared-link preview from overwriting
 *     the saved rat until the user edits, saves or pastes.
 */
export const $ = (sel) => document.querySelector(sel);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const app = {
  RC: null,
  RU: null,
  state: {
    roomIndex: 0,
    styleIndex: 1,
    paletteIndex: 0,
    viewYaw: -0.22,
    zoom: 1,
    fitDist: 6.9,
    turntable: false,
    rig: false,
    drawerOpen: false,
    catalogOpen: false,
    drawerRoom: null,
    drawerQuery: '',
    featuredSlug: null,
    activePreset: 'v5-hero',
    styled: null,
    colorTargetIdx: 0,
    patternIdx: 0,
  },
  LOOK_PRESETS: null,
  STORE_KEY: null,
  allowPersist: true,
  indexData: null,
  scene: null,
  camera: null,
  renderer: null,
  doll: null,
  roomManager: null,
  turntable: null,
  postfx: null,
  ui3d: null,
  clock: null,
  roomCounts: new Map(),
  roomShort: {},
};

const RC = window.RatCharacter || null;
if (!RC) throw new Error('Shared rat-character.js must load before the r4tmaker app');
app.RC = RC;
app.RU = window.RatUnlocks || null;
// Feature-first archetypes: one shared list drives r4tmaker and the games.
app.LOOK_PRESETS = RC.LOOK_PRESETS;
// The whole character fits in one short code kept in localStorage and the URL hash.
app.STORE_KEY = RC.STORE_KEY;

export function isUnlocked(category, id) {
  return !app.RU || app.RU.isUnlocked(category, id);
}

export function prettySlug(slug) {
  return slug
    .replace(/-[0-9a-f]{6}$/, '')
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

