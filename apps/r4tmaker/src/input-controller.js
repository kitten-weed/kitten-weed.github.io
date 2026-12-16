/*
 * input-controller.js - resize, pointer orbit/zoom and keyboard shortcuts.
 */
import * as THREE from 'three';
import { app, $, clamp } from './app-context.js';
import { toast, exportPNG, updateYawZoom } from './stage-render.js';
import { closeCatalog, toggleCatalog } from './catalog-ui.js';
import { closeDrawer, openDrawer } from './drawer-ui.js';
import { cycleShader, randomizeCharacter } from './look-controls.js';
import { copyShareLink } from './character-session.js';
import { loadRoom } from './room-controller.js';
const { state } = app;

function resize() {
  const stage = $('#stage');
  const canvas = $('#scene');
  if (!stage || !canvas) return;
  const w = Math.max(1, Math.round(stage.clientWidth));
  const h = Math.max(1, Math.round(stage.clientHeight));
  app.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  app.renderer.setSize(w, h, false);
  const aspect = w / h;
  app.camera.aspect = aspect;
  const tan = Math.tan(THREE.MathUtils.degToRad(app.camera.fov / 2));
  const neededH = 4.5 / (2 * tan);
  const neededW = (aspect < 0.95 ? 3.45 : 5.0) / (2 * tan * aspect);
  state.fitDist = Math.max(neededH, neededW);
  app.camera.clearViewOffset();
  app.camera.aspect = aspect;
  updateYawZoom();
  app.camera.updateProjectionMatrix();
  if (app.postfx) app.postfx.resize();
  app.ui3d?.layout(w, h);
}


function setupInput() {
  const canvas = $('#scene');
  const stage = $('#stage');
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let startYaw = 0;

  canvas.addEventListener('pointerdown', (e) => {
    if (app.ui3d && app.ui3d.click(e)) return;
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    startYaw = state.viewYaw;
    canvas.setPointerCapture?.(e.pointerId);
    stage.classList.add('dragging');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    state.viewYaw = clamp(startYaw + dx * 0.0085, -Math.PI, Math.PI);
    updateYawZoom();
  });
  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    try { canvas.releasePointerCapture?.(e.pointerId); } catch (err) { /* noop */ }
    stage.classList.remove('dragging');
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('dblclick', () => {
    state.viewYaw = -0.22;
    state.zoom = 1;
    updateYawZoom();
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    state.zoom = clamp(state.zoom + e.deltaY * 0.0009, 0.78, 1.35);
    updateYawZoom();
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (state.catalogOpen) {
      if (e.key === 'Escape' || e.key === 'b' || e.key === 'B') { e.preventDefault(); closeCatalog(); return; }
      if (e.key === 'Tab') {
        const closeBtn = $('#catalog-close');
        const body = $('#catalog-body');
        const ring = [closeBtn, body].filter(Boolean);
        if (ring.length) {
          e.preventDefault();
          const i = ring.indexOf(document.activeElement);
          const next = ring[(i + (e.shiftKey ? -1 : 1) + ring.length) % ring.length];
          next.focus({ preventScroll: true });
        }
      }
      return;
    }
    // Escape closes the drawer even while its search input has focus.
    if (e.key === 'Escape' && state.drawerOpen) { closeDrawer(); return; }
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'b' || e.key === 'B') { toggleCatalog(); return; }
    if (e.key === '[') { app.allowPersist = true; cycleShader(-1); e.preventDefault(); return; }
    if (e.key === ']') { app.allowPersist = true; cycleShader(1); e.preventDefault(); return; }
    if (e.key === ' ' || e.code === 'Space') {
      if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
      e.preventDefault();
      state.turntable = !state.turntable;
      toast(state.turntable ? 'TURNTABLE / ON' : 'TURNTABLE / OFF');
      return;
    }
    if (e.key === 'r' || e.key === 'R') { randomizeCharacter(); return; }
    if (e.key === 'c' || e.key === 'C') { copyShareLink(); return; }
    if (e.key === 'p' || e.key === 'P') { exportPNG(); return; }
    if (e.key === 'i' || e.key === 'I') { openDrawer(); return; }
    if (e.key === 't' || e.key === 'T') {
      state.turntable = !state.turntable;
      toast(state.turntable ? 'TURNTABLE / ON' : 'TURNTABLE / OFF');
      return;
    }
    if (e.key === 'x' || e.key === 'X') {
      state.rig = !state.rig;
      app.doll.setRigVisible(state.rig);
      toast(state.rig ? 'RIG X-RAY / ON' : 'RIG X-RAY / OFF');
      return;
    }
    if (e.key === 'ArrowLeft' && !state.drawerOpen) { app.allowPersist = true; loadRoom(state.roomIndex - 1); return; }
    if (e.key === 'ArrowRight' && !state.drawerOpen) { app.allowPersist = true; loadRoom(state.roomIndex + 1); return; }
  });
}

export { resize, setupInput };
