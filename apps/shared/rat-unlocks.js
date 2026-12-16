/*
 * rat-unlocks.js - shared R4TMAKER unlock catalog, save adapters, toast & store.
 *
 * Exposes window.RatUnlocks and window.RatUnlockCatalog (frozen contracts).
 * Storage key: localStorage['stayawake.rat-unlocks.v1']
 * Read-only game saves: fall_glitch_v9_best, br3w_v1_5, ratrng_5250_v13
 */
(function (root) {
  'use strict';

  const RATRNG_BANDS = [
    { name: 'COMMON',      tier: 0, minOdds: 2,         maxOdds: 12,         count: 900, sellBase: 2 },
    { name: 'UNCOMMON',    tier: 1, minOdds: 16,        maxOdds: 64,         count: 800, sellBase: 7 },
    { name: 'RARE',        tier: 2, minOdds: 80,        maxOdds: 384,        count: 700, sellBase: 26 },
    { name: 'SUPER',       tier: 2, minOdds: 512,       maxOdds: 2048,       count: 600, sellBase: 95 },
    { name: 'EPIC',        tier: 3, minOdds: 3000,      maxOdds: 12000,      count: 500, sellBase: 360 },
    { name: 'MYTHIC',      tier: 3, minOdds: 16384,     maxOdds: 65536,      count: 420, sellBase: 1400 },
    { name: 'LEGENDARY',   tier: 4, minOdds: 100000,    maxOdds: 500000,     count: 350, sellBase: 5800 },
    { name: 'CELESTIAL',   tier: 4, minOdds: 1000000,   maxOdds: 5000000,    count: 280, sellBase: 24000 },
    { name: 'AKASHIC',     tier: 5, minOdds: 10000000,  maxOdds: 25000000,   count: 220, sellBase: 95000 },
    { name: '5D_GOD',      tier: 5, minOdds: 50000000,  maxOdds: 100000000,  count: 180, sellBase: 400000 },
    { name: 'SINGULARITY', tier: 5, minOdds: 150000000, maxOdds: 300000000,  count: 120, sellBase: 1600000 },
    { name: 'UNSTITCHED',  tier: 5, minOdds: 400000000, maxOdds: 600000000,  count: 85,  sellBase: 6400000 },
    { name: 'PATAPHYSIC',  tier: 5, minOdds: 700000000, maxOdds: 900000000,  count: 65,  sellBase: 25000000 },
    { name: 'EXCEPTION',   tier: 5, minOdds: 950000000, maxOdds: 1000000000, count: 30,  sellBase: 99999999 },
  ];

  function ratrngOddsForTagId(id) {
    const m = /^t_(\d+)$/.exec(String(id || ''));
    if (!m) return 0;
    let idx = Number(m[1]);
    if (!Number.isFinite(idx) || idx < 0) return 0;
    for (const band of RATRNG_BANDS) {
      if (idx < band.count) {
        if (band.count <= 1) return band.minOdds;
        const frac = idx / (band.count - 1);
        return Math.max(2, Math.round(Math.exp(Math.log(band.minOdds) + frac * (Math.log(band.maxOdds) - Math.log(band.minOdds)))));
      }
      idx -= band.count;
    }
    return 0;
  }

  const RARITIES = {
    starter:   { label: 'STARTER',    color: '#9ba2b3', rank: 0 },
    common:    { label: 'COMMON',     color: '#8ee6c0', rank: 1 },
    rare:      { label: 'RARE',       color: '#5bc0ff', rank: 2 },
    epic:      { label: 'EPIC',       color: '#b07cff', rank: 3 },
    legendary: { label: 'LEGENDARY',  color: '#f5c542', rank: 4 },
    mythic:    { label: 'MYTHIC',     color: '#ff5d7a', rank: 5 },
    ultra:     { label: 'ULTRA RARE', color: '#ff2a55', rank: 6 },
  };

  const CATEGORIES = [
    { id: 'costume',   label: 'COSTUMES',    desc: 'FULL ARCHETYPE LOOKS' },
    { id: 'accessory', label: 'ACCESSORIES', desc: 'HEAD + HAIR EXTRAS' },
    { id: 'color',     label: 'COLORS',      desc: 'PALETTE THEMES' },
    { id: 'shader',    label: 'SHADERS',     desc: 'FINISH + STAGE STYLES' },
  ];

  const GAME_LABELS = { br3w: 'BR3W', f4ll: 'F4LL', ratrng: 'RATRNG' };

  const COSTUME_PARTS = {
    'v5-hero':     { color: 'mono',     shader: 'clay',      accessory: 'none' },
    'velvet-moe':  { color: 'plush',    shader: 'plushie',   accessory: 'bow' },
    'neon-idol':   { color: 'candy',    shader: 'psx',       accessory: 'halo' },
    'goth-doll':   { color: 'void0',    shader: 'halftone',  accessory: 'horns' },
    'cozy-bunny':  { color: 'latte',    shader: 'cozy',      accessory: 'bunny' },
    'paper-saint': { color: 'paper',    shader: 'paper',     accessory: 'halo' },
    'blueprint-x': { color: 'nite',     shader: 'blueprint', accessory: 'star-clip' },
    'crt-ghost':   { color: 'phosphor', shader: 'crt',       accessory: 'cat-ears' },
  };

  const STARTERS = {
    costume: ['v5-hero'],
    accessory: ['none'],
    color: ['mono', 'paper'],
    shader: ['plushie', 'clay'],
  };

  const met = (game, key) => ({ game, key });

  const ITEMS = [
    // COSTUMES
    { category: 'costume', id: 'v5-hero', name: 'V5 HERO', rarity: 'starter', game: null,
      how: 'Unlocked from the start.', swatch: ['#30333e', '#f4f6fa', '#ff1e38'] },
    { category: 'costume', id: 'velvet-moe', name: 'VELVET MOE', rarity: 'epic', game: 'br3w',
      needs: [{ ...met('br3w', 'relics'), label: 'RELICS', target: 2 }],
      how: 'Own 2 relics in BR3W.', swatch: ['#ffbed0', '#6b3a52', '#ff6fa5'] },
    { category: 'costume', id: 'blueprint-x', name: 'BLUEPRINT X', rarity: 'epic', game: 'f4ll',
      needs: [{ ...met('f4ll', 'score'), label: 'RUN SCORE', target: 40000 }],
      how: 'Score 40,000 in one F4LL run.', swatch: ['#0a4464', '#7fe7ff', '#e3fdff'] },
    { category: 'costume', id: 'cozy-bunny', name: 'COZY BUNNY', rarity: 'epic', game: 'br3w',
      needs: [{ ...met('br3w', 'relics'), label: 'RELICS', target: 4 }],
      how: 'Own 4 relics in BR3W.', swatch: ['#ffe7c4', '#ffc987', '#ff7a4d'] },
    { category: 'costume', id: 'paper-saint', name: 'PAPER SAINT', rarity: 'legendary', game: 'f4ll',
      needs: [{ ...met('f4ll', 'score'), label: 'RUN SCORE', target: 90000 }],
      how: 'Score 90,000 in one F4LL run.', swatch: ['#f3eee3', '#b9b2a3', '#ff2f47'] },
    { category: 'costume', id: 'neon-idol', name: 'NEON IDOL', rarity: 'legendary', game: 'f4ll',
      needs: [{ ...met('f4ll', 'score'), label: 'RUN SCORE', target: 100000 }],
      how: 'Score 100,000 in one F4LL run.', swatch: ['#ffbed0', '#a0f6ff', '#8cf5ff'] },
    { category: 'costume', id: 'goth-doll', name: 'GOTH DOLL', rarity: 'mythic', game: 'ratrng',
      needs: [
        { ...met('ratrng', 'hardClears'), label: 'HARD CLEARS', target: 5 },
        { ...met('ratrng', 'odds'), label: 'RAREST TAG', target: 65536, fmt: 'odds' },
      ],
      how: 'Clear HARD >>HACK 5 times and pull a 1/65,536+ tag in RATRNG.',
      swatch: ['#16161a', '#ffffff', '#ff0033'] },
    { category: 'costume', id: 'crt-ghost', name: 'CRT GHOST', rarity: 'ultra', game: 'ratrng',
      needs: [
        { ...met('ratrng', 'ascensions'), label: '5D REBOOTS', target: 1 },
        { ...met('ratrng', 'odds'), label: 'RAREST TAG', target: 1000000, fmt: 'odds' },
      ],
      how: 'Complete a 5D Reboot and pull a 1/1,000,000+ tag in RATRNG.',
      swatch: ['#041a10', '#2aff8a', '#f0c050'] },

    // ACCESSORIES
    { category: 'accessory', id: 'none', name: 'NO ACCESSORY', rarity: 'starter', game: null,
      how: 'Unlocked from the start.', glyph: '—' },
    { category: 'accessory', id: 'bow', name: 'RIBBON BOW', rarity: 'common', game: 'br3w',
      needs: [{ ...met('br3w', 'runCoin'), label: 'RUN CR', target: 400, fmt: 'cr' }],
      how: 'Earn 400 CR in one BR3W run.', glyph: '∞' },
    { category: 'accessory', id: 'star-clip', name: 'STAR CLIP', rarity: 'common', game: 'f4ll',
      needs: [{ ...met('f4ll', 'score'), label: 'RUN SCORE', target: 5000 }],
      how: 'Score 5,000 in one F4LL run.', glyph: '★' },
    { category: 'accessory', id: 'bunny', name: 'PLUSH BUNNY', rarity: 'rare', game: 'br3w',
      needs: [{ ...met('br3w', 'act'), label: 'BR3W ACT', target: 2, fmt: 'act' }],
      how: 'Reach ACT III in BR3W.', glyph: '∪' },
    { category: 'accessory', id: 'halo', name: 'HALO', rarity: 'epic', game: 'f4ll',
      needs: [{ ...met('f4ll', 'score'), label: 'RUN SCORE', target: 50000 }],
      how: 'Score 50,000 in one F4LL run.', glyph: '◎' },
    { category: 'accessory', id: 'horns', name: 'DEMON HORNS', rarity: 'legendary', game: 'ratrng',
      needs: [{ ...met('ratrng', 'hardClears'), label: 'HARD CLEARS', target: 3 }],
      how: 'Clear HARD >>HACK 3 times in RATRNG.', glyph: 'V' },
    { category: 'accessory', id: 'cat-ears', name: 'CAT EARS', rarity: 'mythic', game: 'ratrng',
      needs: [{ ...met('ratrng', 'odds'), label: 'RAREST TAG', target: 1000000, fmt: 'odds' }],
      how: 'Pull a 1/1,000,000+ tag in RATRNG.', glyph: '^' },

    // COLORS
    { category: 'color', id: 'mono', name: 'MONO+RED', rarity: 'starter', game: null,
      how: 'Unlocked from the start.', swatch: ['#0a0b0e', '#a1a8b8', '#f4f6fa', '#ff1e38'] },
    { category: 'color', id: 'paper', name: 'PAPER+RED', rarity: 'starter', game: null,
      how: 'Unlocked from the start.', swatch: ['#16171c', '#b9b2a3', '#f3eee3', '#ff2f47'] },
    { category: 'color', id: 'plush', name: 'PLUSH PINK', rarity: 'rare', game: 'br3w',
      needs: [{ ...met('br3w', 'act'), label: 'BR3W ACT', target: 1, fmt: 'act' }],
      how: 'Reach ACT II in BR3W.', swatch: ['#2a1822', '#ffd1e3', '#ffe4ee', '#ff6fa5'] },
    { category: 'color', id: 'nite', name: 'PSX NITE', rarity: 'rare', game: 'f4ll',
      needs: [{ ...met('f4ll', 'score'), label: 'RUN SCORE', target: 15000 }],
      how: 'Score 15,000 in one F4LL run.', swatch: ['#0b0d24', '#7fe7ff', '#e9e6ff', '#ff4f9a'] },
    { category: 'color', id: 'latte', name: 'COZY LATTE', rarity: 'epic', game: 'br3w',
      needs: [{ ...met('br3w', 'runCoin'), label: 'RUN CR', target: 15000, fmt: 'cr' }],
      how: 'Earn 15,000 CR in one BR3W run.', swatch: ['#2a1a10', '#ffc987', '#ffe7c4', '#ff7a4d'] },
    { category: 'color', id: 'b3ll', name: 'B3LL.HEX', rarity: 'epic', game: 'br3w',
      needs: [{ ...met('br3w', 'seals'), label: 'SEALS EARNED', target: 1 }],
      how: 'Complete a Midnight Reset in BR3W.', swatch: ['#120a1d', '#7ff0ff', '#f4b4e6', '#ff7ae5'] },
    { category: 'color', id: 'candy', name: '5D.AURA', rarity: 'epic', game: 'f4ll',
      needs: [{ ...met('f4ll', 'score'), label: 'RUN SCORE', target: 65000 }],
      how: 'Score 65,000 in one F4LL run.', swatch: ['#150d1a', '#a0f6ff', '#ffbed0', '#8cf5ff'] },
    { category: 'color', id: 'phosphor', name: 'PHOSPHOR.GLOW', rarity: 'epic', game: 'ratrng',
      needs: [
        { ...met('ratrng', 'chests'), label: 'CHESTS OPENED', target: 250 },
        { ...met('ratrng', 'odds'), label: 'RAREST TAG', target: 16384, fmt: 'odds' },
      ],
      how: 'Open 250 chests and pull a 1/16,384+ tag in RATRNG.', swatch: ['#090d14', '#00ffff', '#f0c050', '#00ff9c'] },
    { category: 'color', id: 'kitten', name: 'KITTEN.W', rarity: 'epic', game: 'ratrng',
      needs: [
        { ...met('ratrng', 'unique'), label: 'UNIQUE TAGS', target: 100 },
        { ...met('ratrng', 'odds'), label: 'RAREST TAG', target: 8192, fmt: 'odds' },
      ],
      how: 'Discover 100 unique tags and pull a 1/8,192+ tag in RATRNG.', swatch: ['#140912', '#ff9ce3', '#ffd6f6', '#ff4da6'] },
    { category: 'color', id: 'sakura', name: 'SAKURA STATIC', rarity: 'epic', game: 'ratrng',
      needs: [{ ...met('ratrng', 'odds'), label: 'RAREST TAG', target: 16384, fmt: 'odds' }],
      how: 'Pull a 1/16,384+ tag in RATRNG.', swatch: ['#1f1220', '#ffb7d5', '#fff0f5', '#ff3d7f'] },
    { category: 'color', id: 'liberos', name: 'LIBEROS', rarity: 'legendary', game: 'f4ll',
      needs: [{ ...met('f4ll', 'score'), label: 'RUN SCORE', target: 80000 }],
      how: 'Score 80,000 in one F4LL run.', swatch: ['#07110c', '#62f5a6', '#c6ffdd', '#39ff88'] },
    { category: 'color', id: 'void0', name: 'VOID.000', rarity: 'legendary', game: 'ratrng',
      needs: [{ ...met('ratrng', 'odds'), label: 'RAREST TAG', target: 65536, fmt: 'odds' }],
      how: 'Pull a 1/65,536+ tag in RATRNG.', swatch: ['#000000', '#ff1e38', '#ffffff', '#ff0033'] },

    // SHADERS
    { category: 'shader', id: 'plushie', name: 'PLUSHIE', rarity: 'starter', game: null,
      how: 'Unlocked from the start.', glyph: '≋' },
    { category: 'shader', id: 'clay', name: 'V5 HERO CLAY', rarity: 'starter', game: null,
      how: 'Unlocked from the start.', glyph: '◆' },
    { category: 'shader', id: 'cozy', name: 'COZY GOLD', rarity: 'rare', game: 'br3w',
      needs: [{ ...met('br3w', 'upgrades'), label: 'BLUEPRINT LEVELS', target: 10 }],
      how: 'Buy 10 blueprint levels in BR3W.', glyph: '◉' },
    { category: 'shader', id: 'psx', name: 'PSX 32-BIT', rarity: 'rare', game: 'f4ll',
      needs: [{ ...met('f4ll', 'speed'), label: 'MAX SPEED', target: 650, unit: 'KM/H' }],
      how: 'Reach 650 KM/H in one F4LL run.', glyph: '▦' },
    { category: 'shader', id: 'paper', name: 'PAPER CUT', rarity: 'epic', game: 'br3w',
      needs: [{ ...met('br3w', 'upgrades'), label: 'BLUEPRINT LEVELS', target: 30 }],
      how: 'Buy 30 blueprint levels in BR3W.', glyph: '▤' },
    { category: 'shader', id: 'blueprint', name: 'BLUEPRINT', rarity: 'epic', game: 'f4ll',
      needs: [{ ...met('f4ll', 'score'), label: 'RUN SCORE', target: 30000 }],
      how: 'Score 30,000 in one F4LL run.', glyph: '▣' },
    { category: 'shader', id: 'graphite', name: 'GRAPHITE', rarity: 'epic', game: 'br3w',
      needs: [{ ...met('br3w', 'act'), label: 'BR3W ACT', target: 3, fmt: 'act' }],
      how: 'Reach ACT IV in BR3W.', glyph: '╱' },
    { category: 'shader', id: 'halftone', name: 'HALFTONE', rarity: 'epic', game: 'ratrng',
      needs: [
        { ...met('ratrng', 'distance'), label: 'DISTANCE', target: 3000, unit: 'm' },
        { ...met('ratrng', 'odds'), label: 'RAREST TAG', target: 16384, fmt: 'odds' },
      ],
      how: 'Reach 3,000m total distance and pull a 1/16,384+ tag in RATRNG.', glyph: '◐' },
    { category: 'shader', id: 'crt', name: 'CRT.CSS', rarity: 'legendary', game: 'ratrng',
      needs: [{ ...met('ratrng', 'ascensions'), label: '5D REBOOTS', target: 1 }],
      how: 'Complete a 5D Reboot in RATRNG.', glyph: '▥' },
  ];

  const ITEM_BY_KEY = {};
  for (const item of ITEMS) ITEM_BY_KEY[item.category + ':' + item.id] = item;

  const COSTUME_GRANT_MAP = {};
  for (const [cid, parts] of Object.entries(COSTUME_PARTS)) {
    for (const cat of ['color', 'shader', 'accessory']) {
      const key = cat + ':' + parts[cat];
      if (!COSTUME_GRANT_MAP[key]) COSTUME_GRANT_MAP[key] = [];
      COSTUME_GRANT_MAP[key].push(cid);
    }
  }

  root.RatUnlockCatalog = {
    RATRNG_BANDS, ratrngOddsForTagId, RARITIES, CATEGORIES, GAME_LABELS,
    ITEMS, COSTUME_PARTS, STARTERS, ITEM_BY_KEY, COSTUME_GRANT_MAP,
  };

  // ---------- store ----------
  const STORE_KEY = 'stayawake.rat-unlocks.v1';
  const STORE_VERSION = 1;
  const GAMES = ['ratrng', 'br3w', 'f4ll'];
  const RAW_KEYS = ['fall_glitch_v9_best', 'br3w_v1_5', 'ratrng_5250_v13'];

  function blankStore() {
    const peaks = {};
    for (const game of GAMES) peaks[game] = {};
    return { v: STORE_VERSION, unlocked: {}, peaks, updated: 0 };
  }

  function parseStore(raw) {
    const out = blankStore();
    let obj = null;
    if (typeof raw === 'string') {
      try { obj = JSON.parse(raw); } catch (e) { obj = null; }
    } else if (raw && typeof raw === 'object') obj = raw;
    if (!obj || typeof obj !== 'object') return out;
    if (obj.unlocked && typeof obj.unlocked === 'object') {
      for (const k of Object.keys(obj.unlocked)) {
        if (!ITEM_BY_KEY[k]) continue;
        const stamp = Number(obj.unlocked[k]);
        out.unlocked[k] = Number.isFinite(stamp) && stamp > 0 ? stamp : 1;
      }
    }
    for (const game of GAMES) {
      const src = obj.peaks && obj.peaks[game];
      if (!src || typeof src !== 'object') continue;
      for (const k of Object.keys(src)) {
        const v = Number(src[k]);
        if (Number.isFinite(v) && v >= 0) out.peaks[game][k] = v;
      }
    }
    out.updated = Number(obj.updated) || 0;
    return out;
  }

  function loadStore() {
    try { return root.localStorage ? parseStore(root.localStorage.getItem(STORE_KEY)) : blankStore(); }
    catch (e) { return blankStore(); }
  }

  let store = loadStore();
  let booted = false;
  let styleInjected = false;
  const listeners = [];

  function persist() {
    store.updated = Date.now();
    try { if (root.localStorage) root.localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) {}
  }

  function getSnapshot() {
    return {
      unlocked: Object.assign({}, store.unlocked),
      peaks: JSON.parse(JSON.stringify(store.peaks)),
      updated: store.updated,
    };
  }

  function emit() {
    const snap = getSnapshot();
    for (const fn of listeners.slice()) { try { fn(snap); } catch (e) {} }
    try {
      if (typeof root.dispatchEvent === 'function' && typeof root.CustomEvent === 'function') {
        root.dispatchEvent(new root.CustomEvent('ratunlocks:change', { detail: snap }));
      }
    } catch (e) {}
  }

  function getPeak(game, key) {
    const g = store.peaks && store.peaks[game];
    const v = g ? Number(g[key]) : 0;
    return Number.isFinite(v) ? v : 0;
  }

  function mergePeak(game, key, value) {
    if (!GAMES.includes(game)) return false;
    const v = Number(value);
    if (!Number.isFinite(v) || v < 0) return false;
    if (!store.peaks[game]) store.peaks[game] = {};
    if (v > getPeak(game, key)) { store.peaks[game][key] = v; return true; }
    return false;
  }

  // ---------- save adapters ----------
  function sumLevels(lvls) {
    let total = 0;
    if (lvls && typeof lvls === 'object') {
      for (const k of Object.keys(lvls)) total += Math.max(0, Number(lvls[k]) || 0);
    }
    return total;
  }

  function countOwned(items) {
    let total = 0;
    if (items && typeof items === 'object') {
      for (const k of Object.keys(items)) if (items[k]) total++;
    }
    return total;
  }

  const SAVE_ADAPTERS = [
    ['fall_glitch_v9_best', (f) => {
      let c = false;
      if (mergePeak('f4ll', 'score', f.score)) c = true;
      if (mergePeak('f4ll', 'speed', f.speed)) c = true;
      return c;
    }],
    ['br3w_v1_5', (b) => {
      let c = false;
      if (mergePeak('br3w', 'runCoin', Math.floor(Number(b.runCoin) || 0))) c = true;
      if (mergePeak('br3w', 'act', Number(b.act) || 0)) c = true;
      if (mergePeak('br3w', 'seals', Math.floor(Number(b.seals) || 0))) c = true;
      if (mergePeak('br3w', 'upgrades', sumLevels(b.lvls))) c = true;
      if (mergePeak('br3w', 'relics', countOwned(b.relics))) c = true;
      return c;
    }],
    ['ratrng_5250_v13', (r) => {
      let c = false;
      if (mergePeak('ratrng', 'distance', Math.floor(Number(r.distance) || 0))) c = true;
      if (mergePeak('ratrng', 'chests', Math.floor(Number(r.chestsOpened) || 0))) c = true;
      if (mergePeak('ratrng', 'unique', r.discovered && typeof r.discovered === 'object' ? Object.keys(r.discovered).length : 0)) c = true;
      if (mergePeak('ratrng', 'hardClears', (r.legClears && Number(r.legClears.hard)) || 0)) c = true;
      if (mergePeak('ratrng', 'ascensions', Math.floor(Number(r.ascensions) || 0))) c = true;
      const rareOdds = Number(r.rarestOdds) > 0 ? Number(r.rarestOdds) : ratrngOddsForTagId(r.rarestId);
      if (mergePeak('ratrng', 'odds', Math.floor(rareOdds || 0))) c = true;
      return c;
    }],
  ];

  function seedFromSaves() {
    try {
      const ls = root.localStorage;
      if (!ls) return false;
      let changed = false;
      for (const [key, adapt] of SAVE_ADAPTERS) {
        const raw = ls.getItem(key);
        if (!raw) continue;
        try {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && adapt(parsed)) changed = true;
        } catch (e) { /* skip malformed save */ }
      }
      return changed;
    } catch (e) { return false; }
  }

  // ---------- toast ----------
  function announce(items) {
    const doc = root.document;
    if (!doc || !doc.body || !items || !items.length) return;
    if (!styleInjected) {
      styleInjected = true;
      const st = doc.createElement('style');
      st.id = 'rat-unlocks-style';
      st.textContent =
        '#rat-unlock-toast{position:fixed;left:50%;bottom:18px;transform:translate(-50%,18px);opacity:0;' +
        'z-index:99999;pointer-events:none;padding:9px 16px 8px;border:1px solid var(--ru, #f5c542);' +
        'background:rgba(7,8,12,.94);color:#f4f6fa;font:700 11px/1.4 "Press Start 2P",ui-monospace,monospace;' +
        'letter-spacing:.08em;text-align:center;box-shadow:0 10px 34px rgba(0,0,0,.6),0 0 20px color-mix(in srgb,var(--ru,#f5c542) 32%,transparent);' +
        'transition:opacity .2s ease,transform .2s ease;max-width:92vw;}' +
        '#rat-unlock-toast.show{opacity:1;transform:translate(-50%,0);}' +
        '#rat-unlock-toast b{display:block;margin-bottom:2px;color:var(--ru,#f5c542);font-size:9px;letter-spacing:.14em;}' +
        '#rat-unlock-toast span{font:400 18px/1.1 "VT323",ui-monospace,monospace;letter-spacing:.06em;}';
      doc.head.appendChild(st);
    }
    const first = items[0];
    const rarity = RARITIES[first.rarity] || RARITIES.common;
    const names = items.slice(0, 2).map((it) => it.name).join(' + ') + (items.length > 2 ? ' +' + (items.length - 2) + ' MORE' : '');
    const el = doc.createElement('div');
    el.id = 'rat-unlock-toast';
    el.style.setProperty('--ru', rarity.color);
    el.innerHTML = '<b>CATALOG UNLOCK // ' + rarity.label + '</b><span>' + names + '</span>';
    doc.body.appendChild(el);
    root.requestAnimationFrame(() => el.classList.add('show'));
    root.setTimeout(() => {
      el.classList.remove('show');
      root.setTimeout(() => el.remove(), 320);
    }, 3800);
  }

  // ---------- evaluation ----------
  function unlockedVia(category, id) {
    if (STARTERS[category] && STARTERS[category].indexOf(id) >= 0) return { type: 'starter' };
    const key = category + ':' + id;
    if (store.unlocked[key]) return { type: 'direct' };
    if (category !== 'costume') {
      const grants = COSTUME_GRANT_MAP[key] || [];
      for (const cid of grants) {
        if (store.unlocked['costume:' + cid]) {
          const c = ITEM_BY_KEY['costume:' + cid];
          return { type: 'costume', id: cid, name: c ? c.name : cid.toUpperCase() };
        }
      }
    }
    return null;
  }

  function isUnlocked(category, id) { return !!unlockedVia(category, id); }

  function evaluateUnlocks() {
    const newly = [];
    for (const item of ITEMS) {
      if (item.rarity === 'starter') continue;
      const key = item.category + ':' + item.id;
      if (store.unlocked[key]) continue;
      if (item.needs && item.needs.length && item.needs.every((n) => getPeak(n.game, n.key) >= n.target)) {
        store.unlocked[key] = Date.now();
        newly.push(item);
      }
    }
    return newly;
  }

  function commit(game, metrics, opts) {
    const wasBooted = booted;
    const silent = !!(opts && opts.silent);
    let changed = seedFromSaves();
    if (game && metrics && typeof metrics === 'object') {
      for (const key of Object.keys(metrics)) {
        if (mergePeak(game, key, metrics[key])) changed = true;
      }
    }
    const newly = evaluateUnlocks();
    if (newly.length) changed = true;
    if (changed) persist();
    if (newly.length && !silent && wasBooted) announce(newly);
    booted = true;
    if (changed) emit();
    return { newly, summary: getSummary() };
  }

  function refresh(opts = {}) { return commit(null, null, opts); }
  function report(game, metrics, opts = {}) {
    return (!game || !metrics || typeof metrics !== 'object') ? commit(null, null, opts) : commit(game, metrics, opts);
  }

  function fmtNum(n) { return Math.round(Number(n) || 0).toLocaleString('en-US'); }
  const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  function roman(i) { return ROMAN[Math.max(0, Math.min(ROMAN.length - 1, i))] || String(i); }

  function needValueText(value, need) {
    if (need.fmt === 'odds') return value > 0 ? '1/' + fmtNum(value) : '—';
    if (need.fmt === 'cr') return fmtNum(value) + ' CR';
    if (need.fmt === 'act') return 'ACT ' + roman(Math.round(value) + 1);
    return fmtNum(value) + (need.unit ? ' ' + need.unit : '');
  }

  function itemProgress(item) {
    if (!item.needs) return [];
    return item.needs.map((need) => {
      const cur = getPeak(need.game, need.key);
      return {
        label: need.label, key: need.key, cur, target: need.target, done: cur >= need.target,
        curText: needValueText(cur, need), targetText: needValueText(need.target, need),
      };
    });
  }

  function getSummary() {
    let unlocked = 0, unlockables = 0;
    for (const item of ITEMS) {
      if (isUnlocked(item.category, item.id)) unlocked++;
      if (item.rarity !== 'starter') unlockables++;
    }
    const starterCount = ITEMS.length - unlockables;
    return {
      total: ITEMS.length, unlocked, unlockables,
      unlockedFromGames: unlocked - starterCount, remaining: ITEMS.length - unlocked,
    };
  }

  function getHighscores() {
    return {
      ratrng: { score: Math.floor(getPeak('ratrng', 'distance')), unit: 'm', bestOdds: getPeak('ratrng', 'odds') },
      br3w: { score: Math.floor(getPeak('br3w', 'runCoin')), unit: ' CR', seals: Math.floor(getPeak('br3w', 'seals')) },
      f4ll: { score: Math.floor(getPeak('f4ll', 'score')), unit: '', speed: Math.floor(getPeak('f4ll', 'speed')) },
    };
  }

  function highscoreLine() {
    const hs = getHighscores();
    const n = (v) => (v > 0 ? fmtNum(v) : '—');
    return 'HI // RATRNG ' + n(hs.ratrng.score) + 'm · BR3W ' + n(hs.br3w.score) + 'cr · F4LL ' + n(hs.f4ll.score);
  }

  function sanitizeCharacterData(data) {
    if (!data || typeof data !== 'object') return data;
    let out = data;
    const copy = () => { if (out === data) out = JSON.parse(JSON.stringify(data)); };
    if (out.look && ITEM_BY_KEY['costume:' + out.look] && !isUnlocked('costume', out.look)) { copy(); out.look = null; }
    if (out.cfg && out.cfg.accessory && !isUnlocked('accessory', out.cfg.accessory)) { copy(); out.cfg.accessory = 'none'; }
    if (out.fx && !isUnlocked('shader', out.fx)) { copy(); out.fx = 'clay'; }
    if (out.pal && !isUnlocked('color', out.pal)) { copy(); out.pal = 'mono'; }
    return out;
  }

  function subscribe(fn) {
    if (typeof fn !== 'function') return function () {};
    listeners.push(fn);
    return function () { const i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); };
  }

  try {
    root.addEventListener('storage', (e) => {
      if (e.key === STORE_KEY) {
        store = parseStore(e.newValue);
        emit();
      } else if (e.key === null || RAW_KEYS.indexOf(e.key) >= 0) {
        const before = JSON.stringify({ u: store.unlocked, p: store.peaks });
        seedFromSaves();
        evaluateUnlocks();
        persist();
        if (JSON.stringify({ u: store.unlocked, p: store.peaks }) !== before) emit();
      }
    });
  } catch (e) {}

  seedFromSaves();
  evaluateUnlocks();
  persist();
  booted = true;

  function rarityRank(r) { return (RARITIES[r] || RARITIES.common).rank; }

  const api = {
    STORE_KEY, RARITIES, CATEGORIES, GAME_LABELS, ITEMS, COSTUME_PARTS, STARTERS,
    refresh, report, subscribe, isUnlocked, unlockedVia, itemProgress, getSummary,
    getHighscores, highscoreLine, sanitizeCharacterData, fmtNum, rarityRank,
    getPeak, ratrngOddsForTagId,
  };

  root.RatUnlocks = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
