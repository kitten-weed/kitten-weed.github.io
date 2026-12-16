import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, createEnv, plain } from './helpers/shared-env.mjs';

test('defaultData and FALLBACK_LOOK describe the V5 HERO starter look', () => {
  const env = createEnv();
  const RC = env.window.RatCharacter;
  const data = RC.defaultData();
  assert.equal(data.v, 1);
  assert.equal(data.look, 'v5-hero');
  assert.equal(data.fx, 'clay');
  assert.equal(data.pal, 'mono');
  assert.equal(data.room, 'homeroom');
  assert.equal(data.pose, 'stand');
  assert.equal(data.pat, 'none');
  assert.deepEqual(data.cfg, RC.DEFAULT_CONFIG);
  for (const prop of RC.PROPORTIONS) assert.equal(data.props[prop.id], 1);
  assert.equal(RC.FALLBACK_LOOK.version, 1);
  assert.equal(RC.FALLBACK_LOOK.traits.look, 'v5-hero');
  assert.equal(RC.FALLBACK_LOOK.traits.palette, 'mono');
  assert.equal(RC.FALLBACK_LOOK.traits.fx, 'clay');
});

test('encode/decode round-trips RAT1 codes and accepts #rat= links', () => {
  const env = createEnv();
  const RC = env.window.RatCharacter;
  const data = {
    v: 1,
    cfg: { body: 'paper', eyes: 'enamorado', mouth: 'open', hair: 'long', top: 'hoodie', bottom: 'culottes', hands: 'robot', shoes: 'skate', accessory: 'bow' },
    fx: 'psx',
    pal: 'plush',
    room: 'bedroom',
    pose: 'look',
    look: 'velvet-moe',
    pat: 'check',
    colors: { top: { primary: '#AABBCC' }, face: { eye: '#FF1E38' } },
    props: { height: 1.05, legs: 1.25, arms: 1.2, handSize: 1.2, headSize: 1.04, width: 1 },
  };
  const code = RC.encode(data);
  assert.match(code, /^RAT1\.[A-Za-z0-9_-]+$/);
  const decoded = RC.decode(code);
  assert.deepEqual(plain(decoded.cfg), data.cfg);
  assert.equal(decoded.fx, 'psx');
  assert.equal(decoded.pal, 'plush');
  assert.equal(decoded.look, 'velvet-moe');
  assert.equal(decoded.room, 'bedroom');
  assert.equal(decoded.pose, 'look');
  assert.equal(decoded.pat, 'check');
  assert.deepEqual(plain(decoded.colors), { top: { primary: '#aabbcc' }, face: { eye: '#ff1e38' } });
  assert.deepEqual(plain(decoded.props), data.props);

  assert.deepEqual(plain(RC.decode(`http://localhost/apps/r4tmaker/#rat=${code}`)), plain(decoded));
  assert.deepEqual(plain(RC.decode(`?foo=1&rat=${encodeURIComponent(code)}`)), plain(decoded));
  assert.equal(RC.decode('RAT1.not-valid-base64!'), null);
  assert.equal(RC.decode('RAT2.abc'), null);
  assert.equal(RC.decode(''), null);
  assert.equal(RC.decode(null), null);
  assert.equal(RC.decode({ v: 2 }), null);
});

test('sanitize repairs unknown parts, colours, poses, patterns and proportions', () => {
  const env = createEnv();
  const RC = env.window.RatCharacter;
  const dirty = {
    v: 1,
    look: 'goth-doll',
    cfg: { body: 'nope', eyes: 'star', mouth: 'missing', hair: 'hime', top: 'blazer', bottom: 'long-skirt', hands: 'claws', shoes: 'boot', accessory: 'horns', extra: 'drop' },
    fx: 'unknown-fx',
    pal: 'nope',
    room: 42,
    pose: 'moonwalk',
    pat: 'dots',
    colors: {
      hair: { primary: '#ABCDEF', secondary: 'red', bad: '#123456' },
      unknownSlot: { primary: '#ffffff' },
    },
    props: { height: 99, legs: 0.1, handSize: 1.24, width: 'wide' },
  };
  const clean = RC.sanitize(dirty);
  assert.equal(clean.cfg.body, 'ink', 'falls back to look preset body');
  assert.equal(clean.cfg.eyes, 'star');
  assert.equal(clean.cfg.mouth, 'flat', 'falls back to look preset mouth');
  assert.equal(clean.cfg.extra, undefined);
  assert.equal(clean.fx, 'plushie', 'unknown shader falls back to first shader');
  assert.equal(clean.pal, 'mono');
  assert.equal(clean.room, 'homeroom');
  assert.equal(clean.pose, 'stand');
  assert.equal(clean.pat, 'none');
  assert.deepEqual(plain(clean.colors), { hair: { primary: '#abcdef' } });
  assert.equal(clean.props.height, 1.25);
  assert.equal(clean.props.legs, 0.75);
  assert.equal(clean.props.handSize, 1.2);
  assert.equal(clean.props.width, 1);
});

test('resolve maps saved override colours and the CRT / BLUEPRINT FX maps', () => {
  const env = createEnv({ unlocks: false });
  const RC = env.window.RatCharacter;
  const base = RC.defaultData();
  const defaultResolved = RC.resolve(base);
  assert.equal(defaultResolved.colors.fur, RC.FALLBACK_LOOK.colors.fur);
  assert.equal(defaultResolved.traits.palette, 'mono');
  assert.equal(defaultResolved.traits.fx, 'clay');

  const custom = {
    ...base,
    colors: { hair: { primary: '#112233' }, face: { eye: '#445566' }, overall: { accent: '#778899' } },
  };
  const resolved = RC.resolve(custom);
  assert.equal(resolved.colors.hair, '#112233');
  assert.equal(resolved.colors.eye, '#445566');
  assert.equal(resolved.colors.accent, '#778899');

  const crt = RC.resolve({ ...base, fx: 'crt', pal: 'phosphor' });
  assert.equal(crt.colors.skin, '#1b4c30', 'crt map uses its fixed green body palette');
  assert.equal(crt.colors.paletteSignal, '#00ffff');
  const blueprint = RC.resolve({ ...base, fx: 'blueprint' });
  assert.equal(blueprint.colors.skin, '#0f4b68');
  assert.equal(blueprint.colors.face, '#a9f7ff');
});

test('shared tables are self-consistent and palette names never collide with shader names', () => {
  const env = createEnv();
  const RC = env.window.RatCharacter;
  const RU = env.window.RatUnlocks;

  assert.deepEqual(plain(RC.PART_IDS.body), plain(RC.BODY_TONES.map((t) => t.id)));
  for (const [group, ids] of Object.entries(RC.PART_IDS)) {
    assert.deepEqual(plain(RC.PART_ITEMS[group].map((it) => it.id)), plain(ids), `${group} items match PART_IDS`);
    assert.equal(new Set(ids).size, ids.length, `${group} ids unique`);
  }

  const paletteNames = plain(RC.PALETTES.map((p) => p.name));
  const shaderNames = plain(RC.SHADER_MODES.map((m) => m.name));
  assert.equal(new Set(paletteNames).size, paletteNames.length);
  assert.equal(new Set(shaderNames).size, shaderNames.length);
  assert.deepEqual(paletteNames.filter((name) => shaderNames.includes(name)), [], 'no duplicate display name');
  assert.ok(paletteNames.includes('PHOSPHOR.GLOW'));
  assert.ok(shaderNames.includes('CRT.CSS'));
  assert.ok(!paletteNames.includes('CRT.CSS'));

  const catalogIds = (category) => new Set(RU.ITEMS.filter((it) => it.category === category).map((it) => it.id));
  const colors = catalogIds('color');
  const shaders = catalogIds('shader');
  const accessories = catalogIds('accessory');
  const costumes = catalogIds('costume');
  for (const p of RC.PALETTES) assert.ok(colors.has(p.id), `palette ${p.id} is in catalog`);
  for (const s of RC.SHADER_MODES) assert.ok(shaders.has(s.id), `shader ${s.id} is in catalog`);
  for (const a of RC.PART_IDS.accessory) assert.ok(accessories.has(a), `accessory ${a} is in catalog`);
  for (const preset of RC.LOOK_PRESETS) {
    assert.ok(costumes.has(preset.id), `preset ${preset.id} is in catalog`);
    assert.ok(colors.has(preset.palette), `preset ${preset.id} palette valid`);
    assert.ok(shaders.has(preset.style), `preset ${preset.id} style valid`);
    assert.ok(accessories.has(preset.config.accessory), `preset ${preset.id} accessory valid`);
    assert.ok(RC.PART_IDS.body.includes(preset.config.body), `preset ${preset.id} body valid`);
  }
  for (const parts of Object.values(RU.COSTUME_PARTS)) {
    assert.ok(colors.has(parts.color));
    assert.ok(shaders.has(parts.shader));
    assert.ok(accessories.has(parts.accessory));
  }
});

test('shared palette labels stay on PHOSPHOR.GLOW and stand-alone lab uses the shared source', () => {
  const shared = fs.readFileSync(path.join(ROOT, 'apps/shared/rat-character.js'), 'utf8');
  const lab = fs.readFileSync(path.join(ROOT, 'apps/r4tmaker/src/materials.js'), 'utf8');
  assert.match(shared, /id: 'phosphor', name: 'PHOSPHOR\.GLOW'/);
  assert.doesNotMatch(shared, /id: 'phosphor', name: 'CRT\.CSS'/);
  assert.match(lab, /export const PALETTES = RC\.PALETTES;/);
});

test('resolve strips locked clothing and keeps it after the unlock is earned', () => {
  const lockedEnv = createEnv({ character: false });
  lockedEnv.load('apps/shared/rat-character.js');
  const RC = lockedEnv.window.RatCharacter;
  const locked = RC.resolve({
    v: 1,
    look: 'goth-doll',
    cfg: { ...RC.DEFAULT_CONFIG, accessory: 'horns' },
    fx: 'crt',
    pal: 'phosphor',
  });
  assert.equal(locked.traits.look, null);
  assert.equal(locked.traits.accessory, 'none');
  assert.equal(locked.traits.fx, 'clay');
  assert.equal(locked.traits.palette, 'mono');

  const unlockedEnv = createEnv({ character: false });
  unlockedEnv.window.RatUnlocks.report('br3w', { relics: 2 }); // VELVET MOE
  unlockedEnv.window.RatUnlocks.report('ratrng', { hardClears: 3 }); // DEMON HORNS
  unlockedEnv.window.RatUnlocks.report('ratrng', { ascensions: 1 }); // CRT.CSS shader
  unlockedEnv.load('apps/shared/rat-character.js');
  const RC2 = unlockedEnv.window.RatCharacter;
  const kept = RC2.resolve({
    v: 1,
    look: 'goth-doll', // still locked as a costume
    cfg: { ...RC2.DEFAULT_CONFIG, accessory: 'horns' },
    fx: 'crt',
    pal: 'phosphor', // still locked palette
  });
  assert.equal(kept.traits.look, null);
  assert.equal(kept.traits.accessory, 'horns');
  assert.equal(kept.traits.fx, 'crt');
  assert.equal(kept.traits.palette, 'mono');
});

test('load() reads localStorage and subscribe() reacts to storage events', () => {
  const env = createEnv({ character: false, unlocks: false });
  env.load('apps/shared/rat-character.js');
  const RC = env.window.RatCharacter;
  assert.equal(RC.loadRaw(), null);
  assert.equal(RC.load().look, 'v5-hero');

  const custom = {
    ...RC.defaultData(),
    cfg: { ...RC.DEFAULT_CONFIG, hair: 'pony' },
    fx: 'paper',
    pal: 'paper',
    look: null,
  };
  const code = RC.encode(custom);
  env.storage.set(RC.STORE_KEY, code);

  const seen = [];
  const unsubscribe = RC.subscribe((resolved) => seen.push(resolved.traits.hair));
  env.dispatchStorage('unrelated', null);
  assert.deepEqual(seen, []);
  env.dispatchStorage(RC.STORE_KEY, code);
  assert.deepEqual(seen, ['pony']);
  assert.equal(RC.load().cfg.hair, 'pony');
  assert.equal(RC.resolve().traits.hair, 'pony');
  unsubscribe();
  env.dispatchStorage(RC.STORE_KEY, code);
  assert.deepEqual(seen, ['pony']);
});
