import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRatDoll, RAT_DOLL_PATH } from '../scripts/build-rat-doll.mjs';
import { createEnv } from './helpers/shared-env.mjs';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

test('generated apps/shared/rat-doll.js matches r4tmaker engine sources byte-for-byte', () => {
  const generated = buildRatDoll(ROOT);
  const current = readFileSync(resolve(ROOT, RAT_DOLL_PATH), 'utf8');
  assert.equal(current, generated);
});

test('RATRNG palettes derive from shared RatCharacter.PALETTES with minimal legacy delta', () => {
  const env = createEnv({ loadUnlocks: false });
  env.load('apps/ratrng/rat-palettes.js');
  const shared = env.window.RatCharacter.PALETTES;
  const derived = env.window.RatRngPalettes;

  assert.ok(Array.isArray(derived) && derived.length === 8);
  assert.deepEqual(Array.from(derived, (p) => p.id), ['mono', 'warm', 'phosphor', 'b3ll', 'candy', 'liberos', 'kitten', 'void0']);

  const byId = new Map(shared.map((p) => [p.id, p]));
  for (const p of derived) {
    if (p.id === 'warm') {
      assert.equal(p.name, 'AMBER.SH');
      continue;
    }
    const base = byId.get(p.id);
    assert.ok(base, `missing shared palette ${p.id}`);
    assert.equal(p.name, base.name);
    assert.equal(p.g, base.g);
    assert.equal(p.a, base.a);
    assert.equal(p.s, base.s);
    assert.equal(p.r, base.r);
    assert.equal(p.m, p.id === 'candy' ? '#301d38' : base.m);
  }
});

test('catalog color/shader display names and swatches match shared RatCharacter tables', () => {
  const env = createEnv();
  const RC = env.window.RatCharacter;
  const RU = env.window.RatUnlocks;

  const palById = new Map(RC.PALETTES.map((p) => [p.id, p]));
  const fxById = new Map(RC.SHADER_MODES.map((m) => [m.id, m]));

  for (const item of RU.ITEMS) {
    if (item.category === 'color') {
      const p = palById.get(item.id);
      assert.ok(p, `unknown color ${item.id}`);
      assert.equal(item.name, p.name);
      assert.deepEqual(Array.from(item.swatch), [p.g, p.s, p.a, p.r]);
    } else if (item.category === 'shader') {
      const m = fxById.get(item.id);
      assert.ok(m, `unknown shader ${item.id}`);
      assert.equal(item.name, m.name);
    }
  }
});
