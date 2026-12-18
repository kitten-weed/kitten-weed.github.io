#!/usr/bin/env node
import { readdir, readFile } from 'node:fs/promises';
import { extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import { buildRatDoll, RAT_DOLL_PATH } from './build-rat-doll.mjs';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

const SCRIPT_DIRS = ['scripts', 'apps'];
const SKIP_DIRS = new Set(['vendor', 'assets', 'downloads', 'node_modules', '.git', 'polyfork']);
const HTML_FILES = [
  'index.html',
  'apps/r4tmaker/index.html',
  'apps/ratrng/index.html',
  'apps/br3w/index.html',
  'apps/f4ll/index.html',
  'apps/b3ll/index.html',
  'apps/st0mp/index.html',
];
const JSON_FILES = ['apps/r4tmaker/data/polyfork-index.json'];

async function walk(dir, out = []) {
  let entries;
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return out; }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      await walk(join(dir, entry.name), out);
    } else if (entry.isFile()) {
      out.push(join(dir, entry.name));
    }
  }
  return out;
}

const failures = [];
let scriptsChecked = 0, inlineChecked = 0, jsonChecked = 0, consistencyChecked = 0;
function consistencyCheck(ok, message) {
  consistencyChecked++;
  if (!ok) failures.push(`consistency: ${message}`);
}

for (const dir of SCRIPT_DIRS) {
  for (const file of await walk(join(ROOT, dir))) {
    const ext = extname(file);
    if (ext !== '.js' && ext !== '.mjs') continue;
    scriptsChecked++;
    const res = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    if (res.status !== 0) failures.push(`syntax ${relative(ROOT, file)}\n${(res.stderr || '').trim()}`);
  }
}

for (const rel of HTML_FILES) {
  let html;
  try { html = await readFile(join(ROOT, rel), 'utf8'); } catch { continue; }
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let match, index = 0;
  while ((match = re.exec(html))) {
    const attrs = match[1] || '', code = match[2] || '';
    index++;
    if (/\bsrc\s*=/.test(attrs)) continue;
    if (/\btype\s*=\s*["'](?:importmap|application\/json|module)["']/.test(attrs)) continue;
    if (!code.trim()) continue;
    inlineChecked++;
    try { new vm.Script(code, { filename: `${rel}#inline-${index}` }); }
    catch (err) { failures.push(`inline ${rel}#${index}: ${err.message}`); }
  }
}

for (const rel of JSON_FILES) {
  try { JSON.parse(await readFile(join(ROOT, rel), 'utf8')); jsonChecked++; }
  catch (err) { failures.push(`json ${rel}: ${err.message}`); }
}

// Generated rat-doll.js matches r4tmaker engine sources
let generatedDoll = null;
try { generatedDoll = buildRatDoll(ROOT); }
catch (err) { consistencyCheck(false, `rat-doll generator failed: ${err.message}`); }
if (generatedDoll != null) {
  const currentDoll = await readFile(join(ROOT, RAT_DOLL_PATH), 'utf8').catch(() => null);
  consistencyCheck(currentDoll === generatedDoll, `${RAT_DOLL_PATH} drifts from apps/r4tmaker/src/; run npm run build:rat-doll`);
}

// RATRNG palette + canonical rarity bands
const ratrngHtml = await readFile(join(ROOT, 'apps/ratrng/index.html'), 'utf8').catch(() => '');
const ratrngMain = await readFile(join(ROOT, 'apps/ratrng/rat-rng-main.js'), 'utf8').catch(() => '');
consistencyCheck(
  ratrngHtml.includes('<script src="./rat-palettes.js"></script>') &&
    ratrngHtml.includes('<script src="./rat-rng-main.js"></script>') &&
    ratrngHtml.indexOf('../shared/rat-character.js') < ratrngHtml.indexOf('./rat-palettes.js') &&
    ratrngHtml.indexOf('./rat-palettes.js') < ratrngHtml.indexOf('./rat-rng-main.js') &&
    ratrngMain.includes('const PALETTES = window.RatRngPalettes;') &&
    !/const PALETTES = \[/.test(ratrngMain),
  'RATRNG must load rat-palettes.js before rat-rng-main.js and derive PALETTES',
);
consistencyCheck(
  ratrngMain.includes('const RARITY_BANDS = window.RatUnlockCatalog.RATRNG_BANDS;') &&
    !/const RARITY_BANDS = \[/.test(ratrngMain),
  'RATRNG must read RATRNG_BANDS from shared rat-unlocks.js',
);

// Single shared rat-unlocks.js loaded on hub + all 4 rat apps
const unlockPages = [
  ['index.html', './apps/shared/'],
  ['apps/r4tmaker/index.html', '../shared/'],
  ['apps/ratrng/index.html', '../shared/'],
  ['apps/br3w/index.html', '../shared/'],
  ['apps/f4ll/index.html', '../shared/'],
  ['apps/st0mp/index.html', '../shared/'],
];
for (const [rel, base] of unlockPages) {
  const html = await readFile(join(ROOT, rel), 'utf8').catch(() => '');
  consistencyCheck(html.includes(`<script src="${base}rat-unlocks.js"></script>`), `${rel} must load ${base}rat-unlocks.js`);
}

// RATRNG service worker precache matches actual assets
const ratrngSw = await readFile(join(ROOT, 'apps/ratrng/sw.js'), 'utf8').catch(() => '');
consistencyCheck(
  ratrngSw.includes("'./rat-palettes.js'") &&
    ratrngSw.includes("'./rat-rng-main.js'") &&
    ratrngSw.includes("'../shared/rat-unlocks.js'") &&
    ratrngSw.includes("'../shared/vendor/three-r128/three.min.js'"),
  'RATRNG sw.js ASSETS must precache rat-palettes.js, rat-rng-main.js, rat-unlocks.js, and shared three.min.js',
);

// R4TMAKER reads shared tables
const forkMaterials = await readFile(join(ROOT, 'apps/r4tmaker/src/materials.js'), 'utf8').catch(() => '');
const forkFace = await readFile(join(ROOT, 'apps/r4tmaker/src/face.js'), 'utf8').catch(() => '');
const forkDoll = await readFile(join(ROOT, 'apps/r4tmaker/src/doll.js'), 'utf8').catch(() => '');
consistencyCheck(
  forkMaterials.includes('export const PALETTES = RC.PALETTES;') &&
    forkFace.includes('export const EYE_STYLES = RC.PART_ITEMS.eyes;') &&
    forkDoll.includes('export const POSE_STYLES = RC.POSE_STYLES;'),
  'r4tmaker engine modules must read character tables from shared rat-character.js',
);

if (failures.length) {
  console.error(`CHECK FAILED (${failures.length})`);
  for (const line of failures) console.error(`- ${line}`);
  process.exit(1);
}
console.log(`CHECK OK: ${scriptsChecked} scripts, ${inlineChecked} inline blocks, ${jsonChecked} JSON files, ${consistencyChecked} consistency checks`);
