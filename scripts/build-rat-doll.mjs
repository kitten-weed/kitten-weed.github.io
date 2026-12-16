#!/usr/bin/env node
/*
 * Generate the classic-script RATRNG/BR3W engine port from the single-source
 * R4TMAKER engine modules.
 *
 * Single source (edit these only):
 *   apps/r4tmaker/src/materials.js
 *   apps/r4tmaker/src/face.js
 *   apps/r4tmaker/src/doll.js
 * Generated copy (never edit by hand):
 *   apps/shared/rat-doll.js
 *
 * The generator applies only the classic-script / Three r128 adaptations:
 *   - wrap the three ES modules in one IIFE that exposes window.RatDoll;
 *   - turn table re-exports into local aliases from window.RatCharacter;
 *   - remove `export` keywords;
 *   - drop the r180 `#include <colorspace_fragment>` lines;
 *   - guard the r180 `SRGBColorSpace` texture assignment for r128.
 *
 * Usage:
 *   node scripts/build-rat-doll.mjs          # rewrite the generated copy
 *   node scripts/build-rat-doll.mjs --check  # fail if the copy is stale/drifted
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const RAT_DOLL_PATH = 'apps/shared/rat-doll.js';

const SOURCES = {
  materials: 'apps/r4tmaker/src/materials.js',
  face: 'apps/r4tmaker/src/face.js',
  doll: 'apps/r4tmaker/src/doll.js',
};

const BANNER = `/* rat-doll.js — classic-script port of r4tmaker's FPEDoll model + wiring.
   Generated from r4tmaker src/materials.js, src/face.js and src/doll.js.
   Uses global THREE (r128-compatible: colorspace_fragment includes removed, SRGB guarded).
   Load AFTER rat-character.js and THREE; exposes window.RatDoll. */
(function (global) {
  'use strict';
  const THREE = global.THREE;
  const RC = global.RatCharacter;
  if (!THREE) throw new Error('rat-doll.js needs global THREE');
  if (!RC) throw new Error('rat-doll.js needs shared rat-character.js first');

`;

const DOLL_FOOTER = `
  global.RatDoll = {
    FPEDoll, drawFace, MAT, SHARED, fillMats, outlineMats, heroOutlineMats,
    makeThickPart, autoOutline, setPattern, applyLook, updateShaderTime, envTint, styleRoom,
    SHADER_MODES, PATTERNS, PALETTES, PROPORTIONS, DEFAULT_PROPORTIONS, clampProportion,
    HAIR_STYLES, TOP_STYLES, BOTTOM_STYLES, HAND_STYLES, SHOE_STYLES, ACCESSORY_STYLES,
    POSE_STYLES, DEFAULT_CONFIG, PART_GROUPS, EYE_STYLES, MOUTH_STYLES,
    FACE_VERT, FACE_FRAG
  };
})(typeof window !== 'undefined' ? window : globalThis);
`;

const RC_DECL = /^const RC = \(typeof window !== 'undefined' && window\.RatCharacter\) \|\| null;\nif \(!RC\) throw new Error\('Shared rat-character\.js must load before r4tmaker modules'\);\n/m;

function normalize(text) {
  return text.replace(/\r\n/g, '\n');
}

function fail(message) {
  throw new Error(`build-rat-doll: ${message}`);
}

function stripExports(code) {
  return code.replace(/^export /gm, '');
}

export function materialsSection(source) {
  let code = normalize(source);
  const start = "import * as THREE from 'three';\n\n// Character tables come from the shared character module (one source of truth).\nconst RC = (typeof window !== 'undefined' && window.RatCharacter) || null;\nif (!RC) throw new Error('Shared rat-character.js must load before r4tmaker modules');\n";
  if (!code.startsWith(start)) fail(`${SOURCES.materials} header changed; update scripts/build-rat-doll.mjs`);
  code = code.slice(start.length);
  const tableAliases = [
    ['PALETTES', 'PALETTES'],
    ['COLOR_TARGETS', 'COLOR_TARGETS'],
    ['COLOR_CHANNELS', 'COLOR_CHANNELS'],
    ['COLOR_SWATCHES', 'COLOR_SWATCHES'],
    ['BODY_TONES', 'BODY_TONES'],
    ['SHADER_MODES', 'SHADER_MODES'],
  ];
  const aliasBlock = [
    '// Character tables come from the shared character module (one source of truth).',
    ...tableAliases.map(([name, key]) => `const ${name} = RC.${key};`),
  ].join('\n');
  for (const [name] of tableAliases) {
    const line = `export const ${name} = RC.${name};\n`;
    if (!code.includes(line)) fail(`${SOURCES.materials} no longer exports ${name} from RC`);
  }
  // Collapse the consecutive RC table export lines into local aliases.
  const rcBlock = tableAliases.map(([name]) => `export const ${name} = RC.${name};\n`).join('');
  if (!code.startsWith(rcBlock)) fail(`${SOURCES.materials} table alias block changed; update scripts/build-rat-doll.mjs`);
  code = `${aliasBlock}\n${code.slice(rcBlock.length)}`;
  code = stripExports(code);
  code = code.replace(/^  #include <colorspace_fragment>\n/gm, '');
  return code;
}

export function faceSection(source) {
  let code = normalize(source);
  const before = code;
  code = code.replace(RC_DECL, '');
  if (code === before) fail(`${SOURCES.face} header changed; update scripts/build-rat-doll.mjs`);
  return stripExports(code);
}

export function dollSection(source) {
  let code = normalize(source);
  const importBlock = /^import \* as THREE from 'three';\n[\s\S]*?import \{ EYE_STYLES, MOUTH_STYLES, drawFace \} from '\.\/face\.js';\n\n/;
  if (!importBlock.test(code)) fail(`${SOURCES.doll} import block changed; update scripts/build-rat-doll.mjs`);
  code = code.replace(importBlock, '');
  const before = code;
  code = code.replace(RC_DECL, '');
  if (code === before) fail(`${SOURCES.doll} RC guard changed; update scripts/build-rat-doll.mjs`);
  code = stripExports(code);
  const srgb = '    this.faceTex.colorSpace = THREE.SRGBColorSpace;\n';
  if (!code.includes(srgb)) fail(`${SOURCES.doll} SRGB assignment changed; update scripts/build-rat-doll.mjs`);
  code = code.replace(srgb, '    if (THREE.SRGBColorSpace !== undefined) this.faceTex.colorSpace = THREE.SRGBColorSpace;\n');
  return code;
}

export function buildRatDoll(root = ROOT) {
  const read = (rel) => readFileSync(resolve(root, rel), 'utf8');
  const materials = materialsSection(read(SOURCES.materials));
  const face = faceSection(read(SOURCES.face));
  const doll = dollSection(read(SOURCES.doll));
  return (
    BANNER +
    '/* ===== materials.js ===== */\n' + materials + '\n' +
    '/* ===== face.js ===== */\n' + face + '\n' +
    '/* ===== doll.js ===== */\n' + doll +
    DOLL_FOOTER
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const target = resolve(ROOT, RAT_DOLL_PATH);
  const generated = buildRatDoll(ROOT);
  if (check) {
    const current = readFileSync(target, 'utf8');
    if (current !== generated) {
      console.error(`${RAT_DOLL_PATH} is out of date with the R4TMAKER engine sources.`);
      console.error('Run: npm run build:rat-doll');
      process.exit(1);
    }
    console.log(`RAT-DOLL OK: ${RAT_DOLL_PATH} matches r4tmaker/src/{materials,face,doll}.js`);
  } else {
    writeFileSync(target, generated);
    console.log(`Wrote ${RAT_DOLL_PATH} from r4tmaker engine sources`);
  }
}
