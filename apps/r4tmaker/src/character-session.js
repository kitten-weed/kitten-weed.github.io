/*
 * character-session.js - RAT1 encode/decode, persistence, share links and applyCharacter.
 * Unlock gating reads RatUnlocks live; allowPersist lives on the shared app context.
 */
import { PART_GROUPS, DEFAULT_PROPORTIONS } from './doll.js';
import { BODY_TONES, PALETTES, PATTERNS, SHADER_MODES, COLOR_CHANNELS } from './materials.js';
import { ROOMS } from './rooms.js';
import { app, isUnlocked } from './app-context.js';
import { toast } from './stage-render.js';
import { applyLookUI, markLookPreset, refreshUI } from './look-controls.js';
import { loadRoom } from './room-controller.js';
const { state, LOOK_PRESETS, STORE_KEY, RC, RU } = app;
let persistTimer = null;

// ---------- character save / share code ----------
// The whole character (parts, colours, proportions, pose, look, room) fits in
// one short code. It is kept in the URL hash and in localStorage.

// Save and load only through the shared character module.
function encodeCharacter() {
  const cfg = {};
  for (const g of PART_GROUPS) cfg[g.id] = app.doll.config[g.id];
  const colors = {};
  for (const [slot, chans] of Object.entries(app.doll.colors || {})) {
    if (!chans) continue;
    const clean = {};
    for (const c of COLOR_CHANNELS) if (chans[c.id]) clean[c.id] = chans[c.id];
    if (Object.keys(clean).length) colors[slot] = clean;
  }
  const data = {
    v: 1,
    cfg,
    fx: SHADER_MODES[state.styleIndex]?.id,
    pal: PALETTES[state.paletteIndex]?.id,
    room: ROOMS[state.roomIndex]?.id,
    pose: app.doll.pose,
    pat: PATTERNS[state.patternIdx]?.id || 'none',
    colors,
    props: { ...app.doll.proportions },
  };
  if (state.activePreset) data.look = state.activePreset;
  return RC.encode(RC.sanitize(data));
}

function decodeCharacter(raw) {
  return RC.decode(raw);
}

// A shared #rat= link is an import preview until the user changes something or presses SAVE,
// so opening a stale or invalid link never overwrites the saved rat.

function queuePersist() {
  if (!app.doll || !app.allowPersist) return;
  clearTimeout(persistTimer);
  persistTimer = setTimeout(persistCharacter, 220);
}

function persistCharacter(force = false) {
  if (!app.allowPersist && !force) return;
  app.allowPersist = true;
  try {
    const code = encodeCharacter();
    localStorage.setItem(STORE_KEY, code);
    const base = location.href.split('#')[0];
    history.replaceState(null, '', `${base}#rat=${code}`);
  } catch (e) {
    // Storage or history can be blocked; the lab still works.
  }
}

// Flush the pending save before the tab closes or hides, so the other apps always see the latest rat.
window.addEventListener('pagehide', () => persistCharacter());
window.addEventListener('beforeunload', () => persistCharacter());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') persistCharacter();
});

function readStoredCode() {
  const hash = location.hash || '';
  const m = /[#&]rat=([^&]+)/.exec(hash) || /[?&]rat=([^&]+)/.exec(location.search || '');
  if (m) return { code: m[1], fromHash: true };
  return { code: readSavedCode(), fromHash: false };
}

function readSavedCode() {
  try {
    return localStorage.getItem(STORE_KEY);
  } catch (e) {
    return null;
  }
}

function applyCharacter(raw, opts = {}) {
  // RC.decode sanitizes every field (parts, FX, palette, pattern, colours, proportions).
  let data = decodeCharacter(raw);
  if (!data) {
    if (!opts.silent) toast('BAD CHARACTER CODE', 'error');
    return false;
  }
  if (RU && RU.sanitizeCharacterData) data = RU.sanitizeCharacterData(data);
  const preset = LOOK_PRESETS.find((p) => p.id === data.look && isUnlocked('costume', p.id)) || null;
  app.doll.config = { ...data.cfg };
  app.doll.tone = BODY_TONES.find((t) => t.id === app.doll.config.body) || BODY_TONES[0];
  state.styleIndex = Math.max(0, SHADER_MODES.findIndex((m) => m.id === data.fx));
  state.paletteIndex = Math.max(0, PALETTES.findIndex((p) => p.id === data.pal));
  state.colorTargetIdx = 0;
  app.doll.colors = JSON.parse(JSON.stringify(data.colors || {}));
  app.doll.proportions = { ...DEFAULT_PROPORTIONS, ...data.props };
  state.patternIdx = Math.max(0, PATTERNS.findIndex((p) => p.id === data.pat));
  app.doll.setPose(data.pose);
  app.doll.applyLook(state.styleIndex, state.paletteIndex);
  app.doll.setPattern(state.patternIdx);
  app.doll.rebuild();
  app.doll.refreshFace(true);
  applyLookUI(true);
  markLookPreset(preset ? preset.id : null);
  if (app.roomManager) app.roomManager.setModelHeight(app.doll.height);
  const roomIdx = ROOMS.findIndex((r) => r.id === data.room);
  loadRoom(roomIdx >= 0 ? roomIdx : 0);
  if (!opts.silent) toast('CHARACTER LOADED');
  return true;
}


function saveCharacter() {
  persistCharacter(true);
  toast('SAVED / READY IN RATRNG + BR3W + F4LL');
}

async function pasteCharacter() {
  let raw = null;
  try { raw = await navigator.clipboard.readText(); } catch (e) { raw = null; }
  if (!raw || !decodeCharacter(raw)) {
    try { raw = window.prompt('PASTE A RAT CHARACTER CODE', raw || ''); } catch (e) { raw = null; }
  }
  if (!raw) { toast('PASTE CANCELLED', 'error'); return; }
  app.allowPersist = true;
  applyCharacter(raw);
}

async function copyShareLink() {
  persistCharacter(true);
  const url = `${location.href.split('#')[0]}#rat=${encodeCharacter()}`;
  let ok = false;
  try {
    await navigator.clipboard.writeText(url);
    ok = true;
  } catch (e) {
    try {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ok = document.execCommand('copy');
      ta.remove();
    } catch (e2) { ok = false; }
  }
  toast(ok ? 'LINK COPIED / CHARACTER + SCENE' : 'COPY FAILED', ok ? '' : 'error');
}

export { encodeCharacter, decodeCharacter, queuePersist, persistCharacter, readStoredCode, readSavedCode, applyCharacter, saveCharacter, pasteCharacter, copyShareLink };
