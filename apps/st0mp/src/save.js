/*
 * ST0MP save adapter. Key: st0mp_smash_v1. Never rename the key.
 * Shape: { v: 1, profile: {...}, run: {...}|null }
 */
export const SAVE_KEY = 'st0mp_smash_v1';

export function defaultProfile() {
  return {
    v: 1,
    overtime: 0,
    stars: {},
    best: {},
    atlas: {},
    perks: [],
    lastCity: 'street',
    wins: 0,
    runs: 0,
    totalFlattened: 0,
    nightUnlocked: false,
    nightMode: false,
  };
}

function num(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function sanitizeProfile(raw) {
  const p = defaultProfile();
  if (!raw || typeof raw !== 'object') return p;
  p.overtime = Math.max(0, Math.floor(num(raw.overtime)));
  p.runs = Math.max(0, Math.floor(num(raw.runs)));
  p.wins = Math.max(0, Math.floor(num(raw.wins)));
  p.totalFlattened = Math.max(0, Math.floor(num(raw.totalFlattened)));
  p.nightUnlocked = !!raw.nightUnlocked;
  p.nightMode = !!raw.nightMode && p.nightUnlocked;
  p.lastCity = typeof raw.lastCity === 'string' ? raw.lastCity : 'street';
  if (raw.stars && typeof raw.stars === 'object') {
    for (const k of Object.keys(raw.stars)) p.stars[k] = Math.max(0, Math.min(3, Math.floor(num(raw.stars[k]))));
  }
  if (raw.best && typeof raw.best === 'object') {
    for (const k of Object.keys(raw.best)) {
      const b = raw.best[k];
      if (!b || typeof b !== 'object') continue;
      p.best[k] = {
        flattened: Math.max(0, Math.min(100, Math.round(num(b.flattened)))),
        fur: Math.max(0, Math.floor(num(b.fur))),
        brain: Math.max(0, Math.floor(num(b.brain))),
        overtime: Math.max(0, Math.floor(num(b.overtime))),
      };
    }
  }
  if (raw.atlas && typeof raw.atlas === 'object') {
    for (const k of Object.keys(raw.atlas)) {
      const n = Math.floor(num(raw.atlas[k]));
      if (n > 0) p.atlas[k] = n;
    }
  }
  if (Array.isArray(raw.perks)) {
    p.perks = [...new Set(raw.perks.filter((x) => typeof x === 'string'))];
  }
  return p;
}

function sanitizeRun(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.cityId !== 'string') return null;
  if (raw.v !== 1) return null;
  const blocks = Array.isArray(raw.blocks) ? raw.blocks.map((b) => ({
    hp: Math.max(0, num(b && b.hp)),
    maxHp: Math.max(1, num(b && b.maxHp, 1)),
    destroyed: !!(b && b.destroyed),
  })) : [];
  return {
    v: 1,
    cityId: raw.cityId,
    mapNumber: Math.max(1, Math.floor(num(raw.mapNumber, 1))),
    time: Math.max(0, num(raw.time)),
    fur: Math.max(0, Math.floor(num(raw.fur, 10))),
    maxFur: Math.max(1, Math.floor(num(raw.maxFur, 10))),
    growth: Math.max(0, num(raw.growth)),
    level: Math.max(1, Math.floor(num(raw.level, 1))),
    brain: Math.max(0, Math.floor(num(raw.brain))),
    rampage: Math.max(0, Math.min(100, num(raw.rampage))),
    mutations: raw.mutations && typeof raw.mutations === 'object' ? { ...raw.mutations } : {},
    stats: { civs: 0, blocks: 0, threats: 0, bossDown: false, ...(raw.stats || {}) },
    blocks,
    seed: Math.floor(num(raw.seed, 1)) || 1,
    savedAt: Math.floor(num(raw.savedAt, Date.now())),
    nightMode: !!raw.nightMode,
  };
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { profile: defaultProfile(), run: null };
    const parsed = JSON.parse(raw);
    return { profile: sanitizeProfile(parsed && parsed.profile), run: sanitizeRun(parsed && parsed.run) };
  } catch (_) {
    return { profile: defaultProfile(), run: null };
  }
}

export function writeGame(profile, run) {
  try {
    const payload = { v: 1, profile, run: run ? sanitizeRun(run) : null };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    return true;
  } catch (_) {
    return false;
  }
}

export function recordAtlas(profile, slug) {
  if (!slug) return false;
  const cur = profile.atlas[slug] || 0;
  profile.atlas[slug] = cur + 1;
  return cur === 0;
}

export function atlasCount(profile) {
  return Object.keys(profile.atlas || {}).length;
}

export function totalStars(profile) {
  return Object.values(profile.stars || {}).reduce((a, b) => a + b, 0);
}

export function cityUnlocked(profile, cityOrder, cityId) {
  const idx = cityOrder.indexOf(cityId);
  if (idx <= 0) return true;
  const prev = cityOrder[idx - 1];
  return (profile.stars[prev] || 0) >= 1;
}

export function applyCityResult(profile, result) {
  const cityId = result.cityId;
  const stars = Math.max(0, Math.min(3, result.stars | 0));
  profile.runs++;
  if (result.win) profile.wins++;
  profile.totalFlattened += Math.max(0, Math.round(result.flattened));
  profile.stars[cityId] = Math.max(profile.stars[cityId] || 0, stars);
  const best = profile.best[cityId] || { flattened: 0, fur: 0, brain: 0, overtime: 0 };
  profile.best[cityId] = {
    flattened: Math.max(best.flattened, Math.round(result.flattened)),
    fur: Math.max(best.fur, Math.round(result.fur)),
    brain: Math.max(best.brain, Math.round(result.brain)),
    overtime: Math.max(best.overtime, Math.round(result.overtime)),
  };
  profile.overtime += Math.max(0, Math.round(result.overtime));
  profile.lastCity = cityId;
  if (cityId === 'bedroom' && result.win) profile.nightUnlocked = true;
  return profile;
}
