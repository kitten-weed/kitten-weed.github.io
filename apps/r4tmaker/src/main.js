/*
 * R4TMAKER application controller (entry and boot orchestrator).
 *
 * Boots the 3D stage, binds the shared RatCharacter tables (saved under
 * localStorage 'fpe.character.v1' / #rat= links), gates cosmetics through the
 * shared RatUnlocks catalog, and wires the feature modules:
 *   app-context.js       shared state + scene refs + DOM helpers
 *   character-session.js RAT1 save/share code and applyCharacter
 *   look-controls.js     look, shader, palette, part, preset and action logic
 *   room-controller.js   room navigation and featured-prop notices
 *   drawer-ui.js         prop drawer search/list
 *   catalog-ui.js        unlock CATALOG dialog
 *   input-controller.js  resize, pointer orbit/zoom, keyboard shortcuts
 *   stage-render.js      camera framing, toast, render loop, PNG export
 *
 * Legacy rules:
 *   - Character saves go through RatCharacter.encode/decode/sanitize only.
 *   - Unlock state is read live from RatUnlocks; never cache it in this file.
 *   - Keep state.persist explicit: allowPersist=false protects a shared-link
 *     preview from overwriting the saved rat until the user edits or saves.
 */
import * as THREE from 'three';
import { FPEDoll } from './doll.js';
import { ROOMS, RoomManager } from './rooms.js';
import { PostFX } from './postfx.js';
import { UI3D } from './ui3d.js';
import { app, $ } from './app-context.js';
import { handleRoomInfo, loadRoom } from './room-controller.js';
import { applyLookUI, handleUIAction } from './look-controls.js';
import { applyCharacter, readStoredCode, readSavedCode } from './character-session.js';
import { buildMinimalUI } from './drawer-ui.js';
import { setupCatalog } from './catalog-ui.js';
import { resize, setupInput } from './input-controller.js';
import { animate } from './stage-render.js';

// Read-only helper for browser diagnostics/smoke: point from a rendered UI3D control.
export function ui3dControlPoint(id, dir = 1) {
  if (!app.ui3d) throw new Error('R4TMAKER UI3D is not booted');
  return app.ui3d.controlPoint(id, dir);
}

// Only props hand-placed in ROOMS are curated. Everything else stays hidden.
const CURATED_SLUGS = new Set();
for (const room of ROOMS) {
  for (const p of room.props || []) if (p?.slug) CURATED_SLUGS.add(p.slug);
}

async function boot() {
  if (app.RU && app.RU.refresh) app.RU.refresh({ silent: true });
  const indexResp = await fetch('./data/polyfork-index.json');
  const rawIndex = await indexResp.json();
  const curatedProps = (rawIndex.props || []).filter((p) => CURATED_SLUGS.has(p.slug));
  app.indexData = { ...rawIndex, total: curatedProps.length, props: curatedProps };
  for (const room of ROOMS) {
    app.roomCounts.set(room.id, curatedProps.filter((p) => p.room === room.id).length);
    app.roomShort[room.id] = room.name.split(' / ')[0].replace('HOMEROOM 1-B', 'HOMEROOM').replace('RESTRICTED STACKS', 'LIBRARY');
    room.short = app.roomShort[room.id];
  }

  const stage = $('#stage');
  const canvas = $('#scene');

  app.renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  app.renderer.setClearColor(0x000000, 0);
  app.renderer.outputColorSpace = THREE.SRGBColorSpace;
  app.renderer.toneMapping = THREE.NoToneMapping;

  app.scene = new THREE.Scene();
  app.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 140);

  const ambient = new THREE.AmbientLight('#ffffff', 0.95);
  const key = new THREE.DirectionalLight('#fff1dc', 1.2);
  key.position.set(3.8, 7.5, 5.5);
  const rim = new THREE.DirectionalLight('#ffcf4a', 0.55);
  rim.position.set(-4.5, 3.5, -4);
  app.scene.add(ambient, key, rim);

  app.turntable = new THREE.Group();
  app.turntable.name = 'turntable';
  app.scene.add(app.turntable);

  app.doll = new FPEDoll();
  app.turntable.add(app.doll.root);

  app.roomManager = new RoomManager({
    scene: app.scene,
    ambient,
    key,
    rim,
    index: app.indexData,
    onInfo: handleRoomInfo,
  });
  app.roomManager.setModelHeight(app.doll.height);
  app.postfx = new PostFX(app.renderer);
  app.ui3d = new UI3D(app.renderer, { act: handleUIAction });

  buildMinimalUI();
  setupCatalog();
  await app.roomManager.initFonts();
  await (document.fonts?.ready || Promise.resolve()).catch(() => {});
  app.ui3d?.invalidate();

  app.clock = new THREE.Clock();
  setupInput();
  applyLookUI(true);
  app.allowPersist = false;
  const stored = readStoredCode();
  let loaded = false;
  if (stored.code) loaded = applyCharacter(stored.code, { silent: true });
  if (loaded) {
    app.allowPersist = !stored.fromHash;
  } else {
    const saved = readSavedCode();
    if (saved && applyCharacter(saved, { silent: true })) {
      app.allowPersist = true;
    } else {
      // One shared default look for every app.
      applyCharacter(app.RC.defaultData(), { silent: true });
      loadRoom(0);
      app.allowPersist = true;
    }
  }
  resize();
  new ResizeObserver(resize).observe(stage);
  window.addEventListener('resize', resize);

  animate();
  $('#boot')?.classList.add('hidden');
}

boot().catch((err) => {
  console.error(err);
  const bootEl = $('#boot');
  if (bootEl) {
    bootEl.classList.remove('hidden');
    bootEl.innerHTML = `<div class="boot-inner"><div class="boot-kicker">BOOT ERROR</div><div class="boot-title">COULD NOT START THE LAB</div><div class="boot-msg">${String(err.message || err)}</div></div>`;
  }
});
