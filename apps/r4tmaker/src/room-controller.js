/*
 * room-controller.js - room navigation, CSS room variables and featured-prop notices.
 */
import { SHADER_MODES, styleRoom } from './materials.js';
import { ROOMS } from './rooms.js';
import { app, prettySlug } from './app-context.js';
import { toast } from './stage-render.js';
import { refreshUI } from './look-controls.js';
import { updateDrawerSelection } from './drawer-ui.js';
const { state, roomShort } = app;

// ---------- room loading ----------
function handleRoomInfo(info) {
  if (info.featured) {
    if (info.featuredFailed) {
      toast(`COULD NOT STAGE ${prettySlug(info.featured)}`, 'error');
    } else {
      state.featuredSlug = info.featured;
      toast(`STAGED / ${prettySlug(info.featured)}`);
      updateDrawerSelection();
    }
  }
}

async function loadRoom(i) {
  state.roomIndex = (i + ROOMS.length) % ROOMS.length;
  state.featuredSlug = null;
  const room = ROOMS[state.roomIndex];
  room.short = roomShort[room.id] || room.name;
  applyRoomVars(room);
  state.styled = styleRoom(room, SHADER_MODES[state.styleIndex].id);
  refreshUI();
  await app.roomManager.load(state.roomIndex);
  refreshUI();
}

function applyRoomVars(room) {
  const root = document.documentElement;
  root.style.setProperty('--room-accent', room.accent);
  root.style.setProperty('--room-bg', room.bg);
  root.style.setProperty('--room-bg2', room.bg2);
  root.style.setProperty('--room-floor', room.floor);
  root.style.setProperty('--room-grid', room.grid);
  root.style.setProperty('--room-ink', room.ink);
  root.style.setProperty('--room-muted', room.muted);
}

export { handleRoomInfo, loadRoom, applyRoomVars };
