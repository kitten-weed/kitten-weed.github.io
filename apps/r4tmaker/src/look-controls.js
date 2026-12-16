/*
 * look-controls.js - look/shader/palette/part controls, presets and randomize/reset actions.
 */
import * as THREE from 'three';
import { PART_GROUPS, POSE_STYLES, DEFAULT_CONFIG, PROPORTIONS, clampProportion } from './doll.js';
import { BODY_TONES, PALETTES, PATTERNS, SHADER_MODES, styleRoom, COLOR_TARGETS, COLOR_CHANNELS, COLOR_SWATCHES } from './materials.js';
import { ROOMS } from './rooms.js';
import { app, $, isUnlocked } from './app-context.js';
import { toast, updateYawZoom } from './stage-render.js';
import { loadRoom } from './room-controller.js';
import { queuePersist, saveCharacter, copyShareLink, pasteCharacter } from './character-session.js';
const { state, LOOK_PRESETS, RU } = app;

// ---------- look / shader / palette ----------
function applyLookUI(silent = false) {
  const mode = SHADER_MODES[state.styleIndex];
  const room = ROOMS[state.roomIndex];
  app.doll.applyLook(state.styleIndex, state.paletteIndex);
  if (app.roomManager) app.roomManager.setStyleTint(mode.id);
  state.styled = styleRoom(room, mode.id);
  const stage = $('#stage');
  if (stage) {
    stage.dataset.shader = mode.id;
    if (!silent) {
      stage.classList.remove('fx-swap');
      void stage.offsetWidth;
      stage.classList.add('fx-swap');
    }
  }
  refreshUI();
}

function markLookPreset(id) {
  state.activePreset = id;
  refreshUI();
}

function applyPreset(preset, opts = {}) {
  if (!preset) return false;
  if (!isUnlocked('costume', preset.id)) {
    if (!opts.silent) toast(`LOCKED COSTUME / ${preset.name}`, 'error');
    return false;
  }
  const pi = Math.max(0, PALETTES.findIndex((p) => p.id === preset.palette));
  const si = Math.max(0, SHADER_MODES.findIndex((m) => m.id === preset.style));
  state.styleIndex = si;
  state.paletteIndex = pi;
  state.colorTargetIdx = 0;
  app.doll.clearColorOverrides();
  app.doll.config = { ...DEFAULT_CONFIG, ...preset.config };
  app.doll.tone = BODY_TONES.find((t) => t.id === app.doll.config.body) || BODY_TONES[0];
  app.doll.setPose(preset.pose);
  app.doll.rebuild();
  applyLookUI(true);
  markLookPreset(preset.id);
  // Every archetype is a complete staged look: its own room set as well as pose, outfit and FX.
  const roomIdx = preset.room ? ROOMS.findIndex((r) => r.id === preset.room) : -1;
  if (roomIdx >= 0 && roomIdx !== state.roomIndex) loadRoom(roomIdx);
  if (!opts.silent) toast(`LOOK / ${preset.name}`);
  return true;
}

function cycleShader(dir) {
  const options = SHADER_MODES.map((m, idx) => ({ id: m.id, idx })).filter((o) => isUnlocked('shader', o.id));
  if (!options.length) return;
  let pos = options.findIndex((o) => o.idx === state.styleIndex);
  if (pos < 0) pos = dir > 0 ? -1 : 0;
  const next = options[(pos + dir + options.length) % options.length];
  if (!next || next.idx === state.styleIndex) return;
  state.styleIndex = next.idx;
  applyLookUI();
}

function cyclePalette(dir) {
  const options = PALETTES.map((p, idx) => ({ id: p.id, idx })).filter((o) => isUnlocked('color', o.id));
  if (!options.length) return;
  let pos = options.findIndex((o) => o.idx === state.paletteIndex);
  if (pos < 0) pos = dir > 0 ? -1 : 0;
  const next = options[(pos + dir + options.length) % options.length];
  if (!next || next.idx === state.paletteIndex) return;
  state.paletteIndex = next.idx;
  applyLookUI();
}

function setPalette(i) {
  const idx = ((i % PALETTES.length) + PALETTES.length) % PALETTES.length;
  if (!isUnlocked('color', PALETTES[idx].id)) return false;
  state.paletteIndex = idx;
  applyLookUI();
  return true;
}

// ---------- character parts ----------
function cyclePart(groupId, dir) {
  const def = PART_GROUPS.find((g) => g.id === groupId);
  if (!def) return;
  const before = app.doll.config[groupId];
  if (groupId === 'accessory' && RU) {
    const allowed = def.items.filter((it) => isUnlocked('accessory', it.id));
    if (!allowed.length) return;
    const cur = allowed.findIndex((it) => it.id === before);
    const start = cur < 0 ? (dir > 0 ? -1 : 0) : cur;
    const next = allowed[(start + dir + allowed.length) % allowed.length];
    if (!next || next.id === before) return;
    app.doll.setPart(groupId, next.id);
  } else {
    app.doll.cyclePart(groupId, dir);
    if (app.doll.config[groupId] === before) return;
  }
  if (groupId === 'body') {
    app.doll.tone = BODY_TONES.find((t) => t.id === app.doll.config.body) || BODY_TONES[0];
    applyLookUI(true);
  }
  markLookPreset(null);
}

function readableColor(hex) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  if (hsl.l < 0.34) return '#' + c.lerp(new THREE.Color('#ffffff'), 0.62).getHexString();
  return hex;
}

function refreshUI() {
  if (!app.ui3d) return;
  const preset = LOOK_PRESETS.find((p) => p.id === state.activePreset);
  const itemName = (gid) => PART_GROUPS.find((g) => g.id === gid)?.items.find((it) => it.id === app.doll.config[gid])?.name || '';
  const room = ROOMS[state.roomIndex];
  const mode = SHADER_MODES[state.styleIndex];
  const pal = PALETTES[state.paletteIndex];
  app.ui3d.setTheme(pal, mode.id);
  app.ui3d.setProportions(app.doll.proportions);
  app.ui3d.set('look', preset ? preset.name : 'CUSTOM');
  ['hair', 'top', 'bottom', 'hands', 'shoes', 'accessory', 'eyes', 'mouth', 'body'].forEach((gid) => {
    app.ui3d.set(gid, itemName(gid));
  });
  app.ui3d.set('pose', app.doll.poseName);
  app.ui3d.set('room', room.name);
  app.ui3d.set('fx', mode.name);
  app.ui3d.set('palette', pal.name);
  app.ui3d.set('pattern', (PATTERNS[state.patternIdx] || PATTERNS[0]).name);
  const target = COLOR_TARGETS[state.colorTargetIdx] || COLOR_TARGETS[0];
  app.ui3d.set('ctarget', target.name);
  for (const c of COLOR_CHANNELS) {
    const cur = app.doll.colors[target.id]?.[c.id] || app.doll.colors.overall?.[c.id] || null;
    const fallback = c.id === 'eye' || c.id === 'primary' ? pal.g
      : c.id === 'eyeshadow' || c.id === 'accent' ? pal.r
        : pal.a;
    app.ui3d.set('c_' + c.id, `${c.name}${cur ? ' ' + cur.toUpperCase() : ''}`, { color: readableColor(cur || fallback) });
  }
  queuePersist();
}

function cycleProportion(id, dir) {
  app.doll.cycleProportion(id, dir);
  app.doll.react(dir);
  if (app.roomManager) app.roomManager.setModelHeight(app.doll.height);
  refreshUI();
}

function randomProportions() {
  const roll = (id, lo, hi) => clampProportion(id, lo + Math.random() * (hi - lo));
  app.doll.proportions = {
    height: roll('height', 0.9, 1.15),
    legs: roll('legs', 0.85, 1.2),
    arms: roll('arms', 0.85, 1.15),
    handSize: roll('handSize', 0.8, 1.3),
    headSize: roll('headSize', 0.88, 1.16),
    width: roll('width', 0.88, 1.14),
  };
}

function cyclePose(dir) {
  const idx = POSE_STYLES.findIndex((p) => p.id === app.doll.pose);
  app.doll.setPose(POSE_STYLES[(idx + dir + POSE_STYLES.length) % POSE_STYLES.length].id);
  markLookPreset(null);
}

function cyclePreset(dir) {
  const pool = LOOK_PRESETS.filter((p) => isUnlocked('costume', p.id));
  if (!pool.length) return;
  let idx = pool.findIndex((p) => p.id === state.activePreset);
  if (idx < 0) idx = dir > 0 ? -1 : 0;
  const next = pool[(idx + dir + pool.length) % pool.length];
  if (!next || next.id === state.activePreset) return;
  applyPreset(next);
}

function cycleColorTarget(dir) {
  state.colorTargetIdx = (state.colorTargetIdx + dir + COLOR_TARGETS.length) % COLOR_TARGETS.length;
  refreshUI();
}

function cycleColorChannel(channelId, dir) {
  const target = COLOR_TARGETS[state.colorTargetIdx] || COLOR_TARGETS[0];
  const cur = app.doll.colors[target.id]?.[channelId] || null;
  const ring = [null, ...COLOR_SWATCHES];
  const idx = ring.indexOf(cur);
  const next = ring[(idx + dir + ring.length) % ring.length];
  app.doll.setColorOverride(target.id, channelId, next);
  markLookPreset(null);
}

function handleUIAction(id, dir) {
  app.allowPersist = true;
  if (id === 'look') { cyclePreset(dir); return; }
  if (id === 'pose') { cyclePose(dir); return; }
  if (PART_GROUPS.some((g) => g.id === id)) { cyclePart(id, dir); return; }
  if (PROPORTIONS.some((p) => p.id === id)) { cycleProportion(id, dir); return; }
  if (id === 'room') { loadRoom(state.roomIndex + dir); return; }
  if (id === 'fx') { cycleShader(dir); return; }
  if (id === 'palette') { cyclePalette(dir); return; }
  if (id === 'pattern') { cyclePattern(dir); return; }
  if (id === 'save') { saveCharacter(); return; }
  if (id === 'copy') { copyShareLink(); return; }
  if (id === 'paste') { pasteCharacter(); return; }
  if (id === 'ctarget') { cycleColorTarget(dir); return; }
  if (id.startsWith('c_')) cycleColorChannel(id.slice(2), dir);
}

function randomizeCharacter() {
  app.allowPersist = true;
  randomProportions();
  // Half of all rolls land on a curated archetype so the result always has a strong identity.
  const unlockedPresets = LOOK_PRESETS.filter((p) => isUnlocked('costume', p.id));
  if (Math.random() < 0.55 && unlockedPresets.length) {
    const pool = unlockedPresets.filter((p) => p.id !== state.activePreset);
    applyPreset(pool[Math.floor(Math.random() * pool.length)] || unlockedPresets[0]);
    if (app.roomManager) app.roomManager.setModelHeight(app.doll.height);
    return;
  }
  const theme = (list, weights) => {
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < list.length; i++) {
      r -= weights[i];
      if (r <= 0) return list[i].id;
    }
    return list[list.length - 1].id;
  };
  const cfg = {
    body: theme(BODY_TONES, [5, 2, 1, 1.5, 1.2, 1.5]),
    eyes: theme(PART_GROUPS[1].items, PART_GROUPS[1].items.map((_, i) => (i === 0 ? 2 : 1))),
    mouth: theme(PART_GROUPS[2].items, PART_GROUPS[2].items.map((_, i) => (i === 0 ? 2 : 1))),
    hair: theme(PART_GROUPS[3].items, PART_GROUPS[3].items.map((_, i) => (i === 0 ? 2.2 : 1))),
    top: theme(PART_GROUPS[4].items, PART_GROUPS[4].items.map((_, i) => (i === 0 ? 2 : 1))),
    bottom: theme(PART_GROUPS[5].items, PART_GROUPS[5].items.map((_, i) => (i === 0 ? 2 : 1))),
    hands: theme(PART_GROUPS[6].items, PART_GROUPS[6].items.map((_, i) => (i === 0 ? 2 : 1))),
    shoes: theme(PART_GROUPS[7].items, PART_GROUPS[7].items.map((_, i) => (i === 0 ? 1.5 : 1))),
    accessory: (() => {
      const items = PART_GROUPS[8].items.filter((it) => isUnlocked('accessory', it.id));
      return theme(items.length ? items : [PART_GROUPS[8].items[0]], items.map((_, i) => (i === 0 ? 2 : 1)));
    })(),
  };
  app.doll.setConfig(cfg);
  app.doll.tone = BODY_TONES.find((t) => t.id === cfg.body) || BODY_TONES[0];
  if (app.roomManager) app.roomManager.setModelHeight(app.doll.height);
  const pose = POSE_STYLES[Math.floor(Math.random() * POSE_STYLES.length)].id;
  app.doll.setPose(pose);
  const shaderPool = SHADER_MODES.map((m, idx) => ({ id: m.id, idx })).filter((o) => isUnlocked('shader', o.id));
  const palettePool = PALETTES.map((p, idx) => ({ id: p.id, idx })).filter((o) => isUnlocked('color', o.id));
  state.styleIndex = shaderPool.length ? shaderPool[Math.floor(Math.random() * shaderPool.length)].idx : 1;
  state.paletteIndex = palettePool.length ? palettePool[Math.floor(Math.random() * palettePool.length)].idx : 0;
  state.colorTargetIdx = 0;
  app.doll.clearColorOverrides();
  applyLookUI(true);
  markLookPreset(null);
  toast('RANDOMIZED / NEW DOLL');
}

function resetAll() {
  state.styleIndex = 1;
  state.paletteIndex = 0;
  state.viewYaw = -0.22;
  state.zoom = 1;
  state.turntable = false;
  state.rig = false;
  app.doll.setRigVisible(false);
  state.colorTargetIdx = 0;
  app.doll.clearColorOverrides();
  app.doll.config = { ...DEFAULT_CONFIG };
  app.doll.tone = BODY_TONES[0];
  app.doll.resetProportions(true);
  state.patternIdx = 0;
  app.doll.setPose('stand');
  app.doll.applyLook(state.styleIndex, state.paletteIndex);
  app.doll.setPattern(0);
  app.doll.rebuild();
  app.doll.refreshFace(true);
  if (app.roomManager) app.roomManager.setModelHeight(app.doll.height);
  applyLookUI(true);
  updateYawZoom();
  markLookPreset('v5-hero');
  loadRoom(0);
  toast('RESET / V5 HERO DEFAULTS');
}


function cyclePattern(dir) {
  state.patternIdx = (state.patternIdx + dir + PATTERNS.length) % PATTERNS.length;
  if (app.doll) app.doll.setPattern(state.patternIdx);
  refreshUI();
}

export { applyLookUI, markLookPreset, applyPreset, cycleShader, cyclePalette, setPalette, cyclePart, readableColor, refreshUI, cycleProportion, randomProportions, cyclePose, cyclePreset, cycleColorTarget, cycleColorChannel, handleUIAction, randomizeCharacter, resetAll, cyclePattern };
