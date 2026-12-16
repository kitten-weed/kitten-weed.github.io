/*
 * drawer-ui.js - prop search, room pills, prop list rendering and stageFeatured wiring.
 */
import { ROOMS } from './rooms.js';
import { app, $, prettySlug } from './app-context.js';
import { closeCatalog } from './catalog-ui.js';
const { state, roomCounts } = app;

function buildMinimalUI() {
  const search = $('#prop-search');
  if (search) {
    search.placeholder = `SEARCH ${app.indexData.props.length} CURATED PROPS...`;
    search.addEventListener('input', () => {
      state.drawerQuery = search.value.trim().toLowerCase();
      renderDrawerList();
    });
  }
  $('#search-clear')?.addEventListener('click', () => {
    if (search) search.value = '';
    state.drawerQuery = '';
    renderDrawerList();
  });
  if (!state.drawerRoom) state.drawerRoom = ROOMS[0].id;
  const pills = $('#room-pills');
  if (pills) {
    for (const room of ROOMS) {
      const b = document.createElement('button');
      b.className = 'room-pill';
      b.dataset.room = room.id;
      b.textContent = `${room.short.toUpperCase()} ${roomCounts.get(room.id) || 0}`;
      b.style.setProperty('--pill-accent', room.accent);
      pills.appendChild(b);
    }
    pills.addEventListener('click', (e) => {
      const pill = e.target.closest('.room-pill');
      if (!pill) return;
      state.drawerRoom = pill.dataset.room;
      renderDrawerPills();
      renderDrawerList();
      const list = $('#prop-list');
      if (list) list.scrollTop = 0;
    });
  }
  $('#prop-list')?.addEventListener('click', async (e) => {
    const item = e.target.closest('.prop-item');
    if (!item) return;
    const slug = item.dataset.slug;
    closeDrawer();
    await app.roomManager.stageFeatured(slug);
  });
  $('#drawer-close')?.addEventListener('click', closeDrawer);
  $('#drawer-scrim')?.addEventListener('click', closeDrawer);
  renderDrawerPills();
}

// ---------- drawer ----------
let drawerReturnFocus = null;

function openDrawer() {
  if (state.catalogOpen) closeCatalog();
  drawerReturnFocus = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
  state.drawerOpen = true;
  state.drawerRoom = ROOMS[state.roomIndex].id;
  renderDrawerPills();
  renderDrawerList();
  $('#drawer').classList.add('open');
  $('#drawer').setAttribute('aria-hidden', 'false');
  $('#drawer-scrim').classList.add('show');
  setTimeout(() => $('#prop-search')?.focus(), 180);
}

function closeDrawer() {
  if (!state.drawerOpen) return;
  state.drawerOpen = false;
  $('#drawer').classList.remove('open');
  $('#drawer').setAttribute('aria-hidden', 'true');
  $('#drawer-scrim').classList.remove('show');
  const previous = drawerReturnFocus;
  drawerReturnFocus = null;
  // Move focus out of the hidden search before restoring the previous control.
  if (document.activeElement && document.activeElement.closest && document.activeElement.closest('#drawer')) {
    document.activeElement.blur?.();
  }
  if (previous && document.contains(previous)) previous.focus?.({ preventScroll: true });
}

function renderDrawerPills() {
  document.querySelectorAll('.room-pill').forEach((p) => {
    p.classList.toggle('active', p.dataset.room === state.drawerRoom);
  });
}

function filteredProps() {
  const q = state.drawerQuery;
  const room = state.drawerRoom;
  return app.indexData.props.filter((p) => {
    if (p.room !== room) return false;
    if (q) {
      const hay = `${p.slug} ${p.room} ${p.role || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderDrawerList() {
  const listEl = $('#prop-list');
  const all = filteredProps();
  const limit = 180;
  const shown = all.slice(0, limit);
  const foot = $('#drawer-foot-text');
  const count = $('#drawer-count');
  if (count) count.textContent = all.length.toLocaleString();
  if (foot) {
    foot.textContent = `SHOWING ${shown.length} / ${all.length} · CLICK ANY ROW TO STAGE IT`;
  }
  if (!shown.length) {
    listEl.innerHTML = `<div class="prop-empty">NO PROPS MATCH “${state.drawerQuery.toUpperCase()}”.<br><span>TRY A ROOM PILL OR ANOTHER WORD.</span></div>`;
    return;
  }
  listEl.innerHTML = shown.map((p) => {
    const role = p.role || 'prop';
    const dims = p.dims ? p.dims.map((d) => (d >= 10 ? d.toFixed(0) : d.toFixed(1))).join('×') : '?';
    const roomName = ROOMS.find((r) => r.id === p.room)?.short || p.room;
    const active = state.featuredSlug === p.slug ? ' is-featured' : '';
    const roomAccent = ROOMS.find((r) => r.id === p.room)?.accent || '#ff1e38';
    return `<div class="prop-item${active}" data-slug="${p.slug}" tabindex="0" role="button" aria-label="Stage ${prettySlug(p.slug)}">
      <div class="prop-rail" style="background:${roomAccent}"></div>
      <div class="prop-info">
        <div class="prop-name">${prettySlug(p.slug)}</div>
        <div class="prop-meta"><span class="prop-room">${roomName.toUpperCase()}</span><span>${role.toUpperCase()}</span><span>${dims}M</span></div>
      </div>
      <button class="stage-btn" type="button" tabindex="-1">STAGE</button>
    </div>`;
  }).join('');
  listEl.querySelectorAll('.prop-item').forEach((el) => {
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        el.click();
      }
    });
  });
}

function updateDrawerSelection() {
  document.querySelectorAll('.prop-item').forEach((el) => {
    el.classList.toggle('is-featured', el.dataset.slug === state.featuredSlug);
  });
}

export { buildMinimalUI, openDrawer, closeDrawer, renderDrawerPills, filteredProps, renderDrawerList, updateDrawerSelection };
