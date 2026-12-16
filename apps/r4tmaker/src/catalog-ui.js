/*
 * catalog-ui.js - unlock CATALOG dialog, card rendering and focus restore.
 */
import { app, $ } from './app-context.js';
import { closeDrawer } from './drawer-ui.js';
const { state, RU } = app;

// ---------- catalog book + unlock panel ----------
function escHtml(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}

function updateCatalogBadge() {
  const el = $('#catalog-book-count');
  const count = $('#catalog-count');
  if (!RU) {
    if (el) el.textContent = '—';
    return;
  }
  const sum = RU.getSummary();
  const txt = `${sum.unlocked}/${sum.total}`;
  if (el) el.textContent = txt;
  if (count) count.textContent = txt;
}

function renderCatalog() {
  const body = $('#catalog-body');
  if (!body) return;
  if (!RU) {
    body.innerHTML = '<div class="catalog-section"><div class="catalog-section-head"><span>CATALOG UNAVAILABLE</span></div></div>';
    return;
  }
  updateCatalogBadge();
  const scores = $('#catalog-scores');
  if (scores) scores.textContent = RU.highscoreLine();

  const rarityOrder = (it) => (RU.RARITIES[it.rarity] ? RU.RARITIES[it.rarity].rank : 0);
  let html = '';
  for (const cat of RU.CATEGORIES) {
    const items = RU.ITEMS.filter((it) => it.category === cat.id).slice().sort((a, b) => rarityOrder(a) - rarityOrder(b));
    const have = items.filter((it) => RU.isUnlocked(it.category, it.id)).length;
    html += `<section class="catalog-section">
      <div class="catalog-section-head"><h3>${escHtml(cat.label)}</h3><span>${have}/${items.length} · ${escHtml(cat.desc)}</span></div>
      <div class="catalog-grid">`;
    for (const it of items) {
      const unlocked = RU.isUnlocked(it.category, it.id);
      const via = RU.unlockedVia(it.category, it.id);
      const rarity = RU.RARITIES[it.rarity] || RU.RARITIES.common;
      const source = it.game ? (RU.GAME_LABELS[it.game] || String(it.game).toUpperCase()) : 'STARTER';
      let preview = '';
      if (it.swatch && it.swatch.length) {
        preview = `<span class="ci-preview"><span class="ci-swatch">${it.swatch.map((c) => `<i style="background:${escHtml(c)}"></i>`).join('')}</span></span>`;
      } else {
        preview = `<span class="ci-preview"><span class="ci-glyph">${escHtml(it.glyph || '?')}</span></span>`;
      }
      let status = 'LOCKED';
      if (unlocked) {
        if (via && via.type === 'starter') status = 'UNLOCKED · STARTER';
        else if (via && via.type === 'costume') status = `UNLOCKED · VIA ${via.name}`;
        else status = 'UNLOCKED';
      }
      let progHtml = '';
      if (!unlocked) {
        const prog = RU.itemProgress(it);
        if (prog.length) {
          progHtml = `<div class="ci-progress">${prog.map((pr) => `<b>${escHtml(pr.label)}</b> ${escHtml(pr.curText)} / ${escHtml(pr.targetText)}`).join(' · ')}</div>`;
        }
      }
      html += `<article class="catalog-card ${unlocked ? 'unlocked' : 'locked'}" style="--rarity:${escHtml(rarity.color)}">
        <div class="ci-top"><span class="ci-source">${escHtml(source)}</span><span class="ci-rarity">${escHtml(rarity.label)}</span></div>
        <div class="ci-main">${preview}<div><div class="ci-name">${escHtml(it.name)}</div><span class="ci-status">${escHtml(status)}</span></div></div>
        <div class="ci-how">${escHtml(it.how)}</div>${progHtml}
      </article>`;
    }
    html += '</div></section>';
  }
  body.innerHTML = html;
}

let catalogReturnFocus = null;

function openCatalog() {
  if (state.catalogOpen) return;
  if (state.drawerOpen) closeDrawer();
  catalogReturnFocus = $('#btn-catalog') || document.activeElement;
  state.catalogOpen = true;
  if (RU && RU.refresh) RU.refresh({ silent: true });
  renderCatalog();
  const panel = $('#catalog');
  const scrim = $('#catalog-scrim');
  const book = $('#btn-catalog');
  if (panel) {
    panel.inert = false;
    panel.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
  }
  if (scrim) scrim.classList.add('show');
  if (book) book.setAttribute('aria-expanded', 'true');
  const body = $('#catalog-body');
  if (body) body.scrollTop = 0;
  ($('#catalog-close') || panel)?.focus({ preventScroll: true });
}

function closeCatalog() {
  if (!state.catalogOpen) return;
  state.catalogOpen = false;
  const panel = $('#catalog');
  const scrim = $('#catalog-scrim');
  const book = $('#btn-catalog');
  if (panel) {
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    panel.inert = true;
  }
  if (scrim) scrim.classList.remove('show');
  if (book) book.setAttribute('aria-expanded', 'false');
  const target = catalogReturnFocus && document.contains(catalogReturnFocus) ? catalogReturnFocus : book;
  catalogReturnFocus = null;
  target?.focus?.({ preventScroll: true });
}

function toggleCatalog() {
  if (state.catalogOpen) closeCatalog();
  else openCatalog();
}

function setupCatalog() {
  const book = $('#btn-catalog');
  const panel = $('#catalog');
  const scrim = $('#catalog-scrim');
  if (!book || !panel || !scrim) return;
  book.addEventListener('click', toggleCatalog);
  $('#catalog-close')?.addEventListener('click', closeCatalog);
  scrim.addEventListener('click', closeCatalog);
  updateCatalogBadge();
  if (RU && RU.subscribe) {
    RU.subscribe(() => {
      if (state.catalogOpen) renderCatalog();
      else updateCatalogBadge();
    });
  }
}

export { escHtml, updateCatalogBadge, renderCatalog, openCatalog, closeCatalog, toggleCatalog, setupCatalog };
