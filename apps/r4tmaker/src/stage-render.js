/*
 * stage-render.js - camera framing helper, toast, 3D scene render and PNG export.
 * Keeps the frame loop and DOM toast out of the main controller.
 */
import { SHADER_MODES, styleRoom, updateShaderTime } from './materials.js';
import { ROOMS } from './rooms.js';
import { app, $ } from './app-context.js';
const { state } = app;
let elapsed = 0;

// ---------- input ----------
function updateYawZoom() {
  if (!app.camera) return;
  app.camera.position.set(0, 1.97, state.fitDist * state.zoom);
  app.camera.lookAt(0, 1.45, 0);
}

// ---------- export & toast ----------
function toast(msg, kind = '') {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.dataset.kind = kind;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 2300);
}

function renderScene() {
  if (!app.renderer || !app.scene || !app.camera) return;
  const mode = SHADER_MODES[state.styleIndex] || SHADER_MODES[1];
  const room = ROOMS[state.roomIndex];
  const styled = state.styled || styleRoom(room, mode.id);
  if (app.postfx) {
    app.postfx.render(app.scene, app.camera, {
      styleIndex: state.styleIndex,
      time: elapsed,
      accent: styled.accent,
      bg1: styled.bg,
      bg2: styled.bg2,
      clearColor: styled.bg,
    });
  } else {
    app.renderer.render(app.scene, app.camera);
  }
}

function exportPNG() {
  try {
    renderScene();
    const src = app.renderer.domElement;
    const out = document.createElement('canvas');
    out.width = src.width;
    out.height = src.height;
    const x = out.getContext('2d');
    const room = ROOMS[state.roomIndex];
    const g = x.createRadialGradient(out.width * 0.58, out.height * 0.42, 10, out.width * 0.58, out.height * 0.42, Math.max(out.width, out.height) * 0.72);
    g.addColorStop(0, room.bg2);
    g.addColorStop(0.65, room.bg);
    g.addColorStop(1, '#050608');
    x.fillStyle = g;
    x.fillRect(0, 0, out.width, out.height);
    x.drawImage(src, 0, 0);
    out.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `fpe-doll-${room.id}-${Date.now()}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      toast('PNG SAVED / SCENE EXPORTED');
    }, 'image/png');
  } catch (err) {
    console.warn(err);
    toast('PNG EXPORT FAILED', 'error');
  }
}

// ---------- loop ----------
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(app.clock.getDelta(), 0.05);
  elapsed += dt;
  updateShaderTime(elapsed);
  app.doll.update(elapsed, dt);
  if (app.roomManager) app.roomManager.update(elapsed);
  const auto = state.turntable ? Math.sin(elapsed * 0.55) * 0.62 : 0;
  app.turntable.rotation.y = state.viewYaw + auto;
  renderScene();
  if (app.ui3d) app.ui3d.render();
}

export { toast, renderScene, exportPNG, animate, updateYawZoom };
