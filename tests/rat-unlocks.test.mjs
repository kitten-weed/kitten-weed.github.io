import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, createEnv, createFakeDocument, plain } from './helpers/shared-env.mjs';

const F4LL_SAVE = 'fall_glitch_v9_best';
const BR3W_SAVE = 'br3w_v1_5';
const RATRNG_SAVE = 'ratrng_5250_v13';
const STORE_KEY = 'stayawake.rat-unlocks.v1';

test('catalog has 36 unique entries: 6 starters and 10 unlocks per game', () => {
  const env = createEnv();
  const RU = env.window.RatUnlocks;
  assert.equal(RU.ITEMS.length, 36);
  const keys = RU.ITEMS.map((it) => `${it.category}:${it.id}`);
  assert.equal(new Set(keys).size, 36);

  const starters = RU.ITEMS.filter((it) => it.rarity === 'starter');
  assert.equal(starters.length, 6);
  for (const cat of RU.CATEGORIES) {
    const expected = RU.STARTERS[cat.id] || [];
    const actual = starters.filter((it) => it.category === cat.id).map((it) => it.id);
    assert.deepEqual(actual.sort(), expected.slice().sort(), `starters for ${cat.id}`);
  }

  for (const game of Object.keys(RU.GAME_LABELS)) {
    const items = RU.ITEMS.filter((it) => it.game === game);
    assert.equal(items.length, 10, `${game} should own 10 catalog items`);
    for (const it of items) {
      assert.notEqual(it.rarity, 'starter');
      assert.ok(Array.isArray(it.needs) && it.needs.length > 0, `${game}:${it.id} needs thresholds`);
      for (const need of it.needs) {
        assert.equal(need.game, game, `${game}:${it.id} threshold uses own save`);
        assert.ok(Number.isFinite(need.target) && need.target > 0);
      }
    }
  }

  for (const item of RU.ITEMS) {
    if (item.rarity === 'starter') assert.ok(!item.needs || item.needs.length === 0);
    else assert.ok(item.how, `${item.id} has help text`);
  }
  const catalogNames = RU.ITEMS.map((it) => it.name);
  assert.equal(new Set(catalogNames).size, catalogNames.length, 'display names are unique');
});

test('starter items are always unlocked; direct and costume-granted unlocks work', () => {
  const env = createEnv();
  const RU = env.window.RatUnlocks;
  assert.deepEqual(plain(RU.unlockedVia('costume', 'v5-hero')), { type: 'starter' });
  assert.deepEqual(plain(RU.unlockedVia('accessory', 'none')), { type: 'starter' });
  assert.equal(RU.unlockedVia('accessory', 'bow'), null);
  assert.equal(RU.isUnlocked('accessory', 'horns'), false);

  const res = RU.report('br3w', { relics: 2 });
  assert.deepEqual(plain(res.newly.map((it) => it.id)), ['velvet-moe']);
  assert.equal(RU.isUnlocked('costume', 'velvet-moe'), true);
  const via = RU.unlockedVia('accessory', 'bow');
  assert.equal(via.type, 'costume');
  assert.equal(via.id, 'velvet-moe');
  assert.equal(via.name, 'VELVET MOE');
  assert.equal(RU.isUnlocked('color', 'plush'), true);
  assert.equal(RU.isUnlocked('shader', 'plushie'), true);
  assert.equal(RU.isUnlocked('accessory', 'bunny'), false);
});

test('report announces new unlocks once, honors silent, and renders one toast', () => {
  const { doc } = createFakeDocument();
  const env = createEnv({ character: false, document: doc });
  const RU = env.window.RatUnlocks;

  const first = RU.report('f4ll', { score: 5000, speed: 650 });
  assert.deepEqual(plain(first.newly.map((it) => it.name)), ['STAR CLIP', 'PSX 32-BIT']);
  const toasts = () => doc.body.children.filter((el) => el.id === 'rat-unlock-toast');
  assert.equal(toasts().length, 1);
  assert.match(toasts()[0].innerHTML, /CATALOG UNLOCK \/\/ COMMON/);
  assert.match(toasts()[0].innerHTML, /STAR CLIP \+ PSX 32-BIT/);
  assert.equal(doc.head.children.filter((el) => el.id === 'rat-unlocks-style').length, 1);

  // Crossing an already unlocked threshold does not show another toast.
  RU.report('f4ll', { score: 5100 });
  assert.equal(toasts().length, 1);

  // Silent reports still commit and return newly, but show no toast.
  const silent = RU.report('br3w', { runCoin: 400 }, { silent: true });
  assert.deepEqual(plain(silent.newly.map((it) => it.id)), ['bow']);
  assert.equal(RU.isUnlocked('accessory', 'bow'), true);
  assert.equal(toasts().length, 1);
});

test('peaks are high-water marks, validated, persisted, and survive reload', () => {
  const env = createEnv();
  const RU = env.window.RatUnlocks;

  RU.report('ratrng', { distance: 1200, hardClears: 2 });
  RU.report('ratrng', { distance: 900, hardClears: -5, bogus: 'x' });
  assert.equal(RU.getPeak('ratrng', 'distance'), 1200);
  assert.equal(RU.getPeak('ratrng', 'hardClears'), 2);
  assert.equal(RU.getPeak('ratrng', 'bogus'), 0);
  assert.equal(RU.isUnlocked('accessory', 'horns'), false);

  RU.report('ratrng', { hardClears: 3 });
  assert.equal(RU.isUnlocked('accessory', 'horns'), true);
  const saved = env.getStoredJSON(STORE_KEY);
  assert.equal(saved.v, 1);
  assert.ok(saved.unlocked['accessory:horns'] > 0);
  assert.equal(saved.peaks.ratrng.hardClears, 3);

  const reloaded = createEnv({ storage: { [STORE_KEY]: saved }, character: false });
  const RU2 = reloaded.window.RatUnlocks;
  assert.equal(RU2.isUnlocked('accessory', 'horns'), true);
  assert.equal(RU2.getPeak('ratrng', 'distance'), 1200);
  RU2.report('ratrng', { distance: 100 });
  assert.equal(RU2.getPeak('ratrng', 'distance'), 1200);
});

test('malformed or unknown store records are sanitized', () => {
  const env = createEnv({
    character: false,
    storage: {
      [STORE_KEY]: {
        v: 99,
        unlocked: { 'accessory:horns': 'not-a-date', 'unknown:item': 1, 'color:plush': -5 },
        peaks: { ratrng: { distance: 500, hardClears: -2, odds: 'nan' }, ghost: { score: 10 } },
        updated: 'x',
      },
    },
  });
  const RU = env.window.RatUnlocks;
  assert.equal(RU.getPeak('ratrng', 'distance'), 500);
  assert.equal(RU.getPeak('ratrng', 'hardClears'), 0);
  assert.equal(RU.getPeak('ratrng', 'odds'), 0);
  assert.equal(RU.isUnlocked('accessory', 'horns'), true);
  assert.equal(RU.isUnlocked('color', 'plush'), true);
  const saved = env.getStoredJSON(STORE_KEY);
  assert.equal(saved.v, 1);
  assert.ok(saved.unlocked['accessory:horns'] > 0);
  assert.ok(saved.unlocked['color:plush'] > 0);
  assert.equal(saved.unlocked['unknown:item'], undefined);
  assert.equal(saved.peaks.ghost, undefined);

  const broken = createEnv({ character: false, storage: { [STORE_KEY]: '{bad json' } });
  const RU2 = broken.window.RatUnlocks;
  assert.equal(RU2.getSummary().unlocked, 6);
  assert.equal(RU2.isUnlocked('costume', 'v5-hero'), true);
});

test('raw game saves seed peaks and unlock items on boot without toasts', () => {
  const env = createEnv({
    character: false,
    storage: {
      [F4LL_SAVE]: { score: 5000, speed: 650 },
      [BR3W_SAVE]: { runCoin: 400, act: 1, seals: 0, lvls: { a: 6, b: 4 }, relics: { one: true, two: true } },
      [RATRNG_SAVE]: {
        distance: 3000,
        chestsOpened: 250,
        rarestId: 't_3919',
        legClears: { easy: 0, med: 0, hard: 3 },
        ascensions: 1,
        discovered: Object.fromEntries(Array.from({ length: 100 }, (_, i) => [`t_${i}`, 1])),
      },
    },
  });
  const RU = env.window.RatUnlocks;
  assert.equal(RU.getPeak('f4ll', 'score'), 5000);
  assert.equal(RU.getPeak('f4ll', 'speed'), 650);
  assert.equal(RU.getPeak('br3w', 'upgrades'), 10);
  assert.equal(RU.getPeak('br3w', 'relics'), 2);
  assert.equal(RU.getPeak('ratrng', 'odds'), 65536);
  assert.equal(RU.getPeak('ratrng', 'unique'), 100);
  assert.equal(RU.getPeak('ratrng', 'hardClears'), 3);

  const unlocked = RU.ITEMS.filter((it) => it.rarity !== 'starter' && RU.isUnlocked(it.category, it.id)).map((it) => it.category + ':' + it.id);
  for (const key of [
    'accessory:star-clip', 'shader:psx',
    'accessory:bow', 'costume:velvet-moe', 'color:plush', 'shader:cozy',
    'accessory:horns', 'color:phosphor', 'color:kitten', 'color:sakura', 'color:void0', 'shader:halftone', 'shader:crt',
  ]) {
    assert.ok(unlocked.includes(key), `${key} should seed from raw saves`);
  }
  assert.ok(!unlocked.includes('accessory:cat-ears'));
  assert.ok(!unlocked.includes('costume:goth-doll'));
  assert.ok(!unlocked.includes('costume:crt-ghost'));
  assert.equal(RU.getSummary().unlockedFromGames, unlocked.length);
});

test('one malformed game save does not block seeding other games', () => {
  const env = createEnv({
    character: false,
    storage: {
      [BR3W_SAVE]: '{broken json',
      [F4LL_SAVE]: { score: 5000, speed: 650 },
    },
  });
  const RU = env.window.RatUnlocks;
  assert.equal(RU.isUnlocked('accessory', 'star-clip'), true);
  assert.equal(RU.isUnlocked('shader', 'psx'), true);
  assert.equal(RU.getPeak('br3w', 'runCoin'), 0);
});

test('subscribe(), ratunlocks:change and storage events keep tabs in sync', () => {
  const env = createEnv({ character: false });
  const RU = env.window.RatUnlocks;
  const seen = [];
  const off = RU.subscribe((snapshot) => seen.push({ unlocked: Object.keys(snapshot.unlocked).length, score: snapshot.peaks.f4ll.score }));
  const windowEvents = [];
  env.window.addEventListener('ratunlocks:change', (event) => windowEvents.push(event.detail));

  RU.report('f4ll', { score: 5000, speed: 650 });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].score, 5000);
  assert.equal(windowEvents.length, 1);
  assert.equal(windowEvents[0].peaks.f4ll.speed, 650);
  assert.ok(windowEvents[0].unlocked['accessory:star-clip'] > 0);

  off();
  RU.report('f4ll', { score: 5200 });
  assert.equal(seen.length, 1, 'unsubscribe removes the listener');
  assert.equal(windowEvents.length, 2);

  // Another tab updates the shared store: parse it and notify listeners.
  const saved = env.getStoredJSON(STORE_KEY);
  saved.unlocked['accessory:horns'] = 12345;
  env.dispatchStorage(STORE_KEY, JSON.stringify(saved));
  assert.equal(RU.isUnlocked('accessory', 'horns'), true);
  assert.equal(windowEvents.length, 3);

  // Another tab writes a raw game save: seed it silently from the storage key.
  env.window.localStorage.setItem('fall_glitch_v9_best', JSON.stringify({ score: 9000, speed: 800 }));
  env.dispatchStorage('fall_glitch_v9_best', JSON.stringify({ score: 9000, speed: 800 }));
  assert.equal(RU.getPeak('f4ll', 'score'), 9000);
  assert.equal(RU.getPeak('f4ll', 'speed'), 800);
  assert.equal(windowEvents.length, 4);

  env.dispatchStorage('unrelated_key', 'x');
  assert.equal(windowEvents.length, 4, 'unrelated storage keys are ignored');
});

test('horns follow HARD clears: 2 is locked, 3 unlocks', () => {
  const env = createEnv();
  const RU = env.window.RatUnlocks;
  assert.equal(RU.report('ratrng', { hardClears: 2 }).newly.length, 0);
  assert.equal(RU.isUnlocked('accessory', 'horns'), false);
  const res = RU.report('ratrng', { hardClears: 3 });
  assert.deepEqual(plain(res.newly.map((it) => it.id)), ['horns']);
  assert.equal(RU.isUnlocked('accessory', 'horns'), true);
});

test('RATRNG bands are canonical in shared catalog and seed odds', () => {
  const env = createEnv({ character: false });
  const Catalog = env.window.RatUnlockCatalog;
  const rows = plain(Catalog.RATRNG_BANDS).map((band) => [band.minOdds, band.maxOdds, band.count]);
  assert.deepEqual(rows, [
    [2, 12, 900], [16, 64, 800], [80, 384, 700], [512, 2048, 600],
    [3000, 12000, 500], [16384, 65536, 420], [100000, 500000, 350],
    [1000000, 5000000, 280], [10000000, 25000000, 220], [50000000, 100000000, 180],
    [150000000, 300000000, 120], [400000000, 600000000, 85],
    [700000000, 900000000, 65], [950000000, 1000000000, 30],
  ]);
  const main = fs.readFileSync(path.join(ROOT, 'apps/ratrng/rat-rng-main.js'), 'utf8');
  assert.match(main, /const RARITY_BANDS = window\.RatUnlockCatalog\.RATRNG_BANDS;/);
  assert.doesNotMatch(main, /const RARITY_BANDS = \[/, 'RATRNG must not copy the band table');

  const RU = env.window.RatUnlocks;
  assert.equal(RU.ratrngOddsForTagId('t_0'), 2);
  assert.equal(RU.ratrngOddsForTagId('t_899'), 12);
  assert.equal(RU.ratrngOddsForTagId('t_900'), 16);
  assert.equal(RU.ratrngOddsForTagId('t_3499'), 12000);
  assert.equal(RU.ratrngOddsForTagId('t_3500'), 16384);
  assert.equal(RU.ratrngOddsForTagId('t_3919'), 65536);
  assert.equal(RU.ratrngOddsForTagId('t_3920'), 100000);
  assert.equal(RU.ratrngOddsForTagId('t_4549'), 5000000);
  assert.equal(RU.ratrngOddsForTagId('t_9999'), 0);
  assert.equal(RU.ratrngOddsForTagId('bad'), 0);
  assert.equal(RU.ratrngOddsForTagId(null), 0);
});

test('sanitizeCharacterData strips locked cosmetics and keeps unlocked ones', () => {
  const env = createEnv();
  const RU = env.window.RatUnlocks;
  const original = {
    v: 1,
    look: 'velvet-moe',
    cfg: { body: 'paper', accessory: 'bow' },
    fx: 'psx',
    pal: 'plush',
  };
  const stripped = RU.sanitizeCharacterData(original);
  assert.equal(stripped.look, null);
  assert.equal(stripped.cfg.accessory, 'none');
  assert.equal(stripped.fx, 'clay');
  assert.equal(stripped.pal, 'mono');
  assert.equal(original.cfg.accessory, 'bow', 'input object is not mutated');
  assert.equal(original.look, 'velvet-moe');

  // Unlock the VELVET MOE costume: it grants bow + plush + plushie via COSTUME_PARTS.
  RU.report('br3w', { relics: 2 });
  const kept = RU.sanitizeCharacterData(original);
  assert.equal(kept.look, 'velvet-moe');
  assert.equal(kept.cfg.accessory, 'bow');
  assert.equal(kept.pal, 'plush');
  assert.equal(kept.fx, 'clay', 'psx is still locked');
  assert.equal(original.fx, 'psx', 'input object is not mutated');
});

test('high scores and the hub strip format use seeded peaks', () => {
  const env = createEnv();
  const RU = env.window.RatUnlocks;
  RU.report('ratrng', { distance: 1181 });
  RU.report('br3w', { runCoin: 414 });
  RU.report('f4ll', { score: 7963, speed: 794 });
  const scores = RU.getHighscores();
  assert.deepEqual(plain(scores), {
    ratrng: { score: 1181, unit: 'm', bestOdds: 0 },
    br3w: { score: 414, unit: ' CR', seals: 0 },
    f4ll: { score: 7963, unit: '', speed: 794 },
  });
  assert.equal(RU.highscoreLine(), 'HI // RATRNG 1,181m · BR3W 414cr · F4LL 7,963');
  assert.equal(RU.getSummary().total, 36);
});
