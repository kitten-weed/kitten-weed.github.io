/*
 * ST0MP // SMASH SHIFT - boot, render loop, input and UI.
 * Scene + camera + real FPEDoll rat live here. Game rules live in sim.js.
 */
import * as THREE from 'three';
import { FPEDoll, DEFAULT_PROPORTIONS } from '../../r4tmaker/src/doll.js';
import { loadAtlas } from './atlas.js';
import { St0mpSim } from './sim.js';
import { createCityWorld } from './city.js';
import { loadGame, writeGame, applyCityResult, cityUnlocked, atlasCount, totalStars } from './save.js';
import { PERKS, mutationById } from './draft.js';
import { SoundEngine } from './audio.js';
import { playMapClearCutscene } from './cutscene.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (n) => Math.round(n).toLocaleString('en-US');

const RC = window.RatCharacter;
const audio = new SoundEngine();

// ============================================================
// DOM handles
// ============================================================
const canvas = $('gl');
const titleScreen = $('title-screen');
const cityScreen = $('city-screen');
const perksScreen = $('perks-screen');
const atlasScreen = $('atlas-screen');
const draftScreen = $('draft-screen');
const pauseScreen = $('pause-screen');
const endScreen = $('end-screen');
const hud = $('hud');
const banners = $('banners');
const hudHint = $('hud-hint');
const damageFlash = $('damage-flash');
const cutsceneCanvas = $('cutscene');
const qteLayer = $('qte-layer');
const cityGrid = $('city-grid');
const draftCards = $('draft-cards');
const draftKicker = $('draft-kicker');
const rerollCostEl = $('reroll-cost');
const draftBrain = $('draft-brain');
const btnReroll = $('btn-reroll');
const btnSkip = $('btn-skip');
const perksList = $('perks-list');
const atlasList = $('atlas-list');
const atlasSummary = $('atlas-summary');
const abilities = Array.from(document.querySelectorAll('.ability'));

// ============================================================
// Renderer, scene, lights, styles
// ============================================================
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.32;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080b16);
scene.fog = new THREE.Fog(0x0c1220, 32, 90);

const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 220);
camera.position.set(0, 12, 20);

const hemi = new THREE.HemisphereLight(0xb4c6f4, 0x241a24, 1.15);
scene.add(hemi);
const moonLight = new THREE.DirectionalLight(0xe4ebff, 1.95);
moonLight.position.set(16, 24, 12);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
moonLight.shadow.camera.near = 1;
moonLight.shadow.camera.far = 75;
moonLight.shadow.camera.left = -28;
moonLight.shadow.camera.right = 28;
moonLight.shadow.camera.top = 28;
moonLight.shadow.camera.bottom = -28;
moonLight.shadow.bias = -0.0006;
scene.add(moonLight);
const rimLight = new THREE.PointLight(0xff5544, 7, 19, 1.7);
rimLight.position.set(0, 4, -14);
scene.add(rimLight);
const ratGlow = new THREE.PointLight(0xff4433, 5.5, 10, 1.8);
scene.add(ratGlow);

const styles = (() => {
  const mk = (key, color, opts = {}) => {
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.74,
      metalness: opts.metalness ?? 0.08,
      flatShading: true,
      emissive: opts.emissive ?? 0x000000,
      emissiveIntensity: opts.emissiveIntensity ?? 0,
    });
    return {
      key, material,
      edgeColor: opts.edgeColor ?? 0xf2eee6,
      edgeOpacity: opts.edgeOpacity ?? 0.72,
      style: {
        material, edge: opts.edge ?? 0xf2eee6, edgeOpacity: opts.edgeOpacity ?? 0.72,
        castShadow: opts.castShadow !== false, edges: opts.edges !== false,
      },
    };
  };
  const block = [
    mk('block-slate', 0x3d4560, { roughness: 0.82, metalness: 0.06, edge: 0xdfe4f2, edgeColor: 0xdfe4f2, edgeOpacity: 0.42 }),
    mk('block-bone', 0xd8d0c2, { roughness: 0.86, metalness: 0.04, edge: 0xf2eee6, edgeColor: 0xf2eee6, edgeOpacity: 0.5 }),
    mk('block-ember', 0x5a3940, { roughness: 0.78, metalness: 0.1, edge: 0xff8a72, edgeColor: 0xff8a72, edgeOpacity: 0.42 }),
  ];
  const civ = mk('civ', 0xffefcf, { roughness: 0.9, metalness: 0, edge: 0x0b0a0e, edgeColor: 0x0b0a0e, edgeOpacity: 0.55, castShadow: false });
  const threat = mk('threat', 0xd93226, { roughness: 0.55, metalness: 0.25, edge: 0xffd6c8, edgeColor: 0xffd6c8, edgeOpacity: 0.8, emissive: 0x3a0c08, emissiveIntensity: 0.55 });
  const boss = mk('boss', 0x7d1514, { roughness: 0.5, metalness: 0.3, edge: 0xffcf4a, edgeColor: 0xffcf4a, edgeOpacity: 0.9, emissive: 0x4a0a06, emissiveIntensity: 0.7 });
  const set = mk('set', 0x6a7088, { roughness: 0.86, metalness: 0.04, edge: 0xcdd3e8, edgeColor: 0xcdd3e8, edgeOpacity: 0.36, castShadow: false });
  function applyCity(accentHex) {
    const c = new THREE.Color(accentHex || '#ffcf4a');
    set.material.color.copy(c).multiplyScalar(0.5).lerp(new THREE.Color(0x737a94), 0.5);
    set.material.emissive.copy(c).multiplyScalar(0.12);
  }
  return { block, civ, threat, boss, set, applyCity };
})();

// ============================================================
// The saved FPEDoll rat, macro scale
// ============================================================
const ratRoot = new THREE.Group();
const ratModel = new THREE.Group();
ratRoot.add(ratModel);
scene.add(ratRoot);
const ratRing = new THREE.Mesh(
  new THREE.RingGeometry(0.75, 0.92, 48),
  new THREE.MeshBasicMaterial({ color: 0xff3b2f, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
);
ratRing.rotation.x = -Math.PI / 2;
ratRing.position.y = 0.04;
scene.add(ratRing);

let fpeDoll = null;
let savedFace = { eyes: 'normal', mouth: 'none' };
let currentMood = 'idle';

function applyRatLook(data) {
  if (!fpeDoll || !data || !RC) return;
  fpeDoll.config = { ...RC.DEFAULT_CONFIG, ...(data.cfg || {}) };
  fpeDoll.tone = RC.BODY_TONES.find((t) => t.id === fpeDoll.config.body) || RC.BODY_TONES[0];
  const styleIndex = Math.max(0, RC.SHADER_IDS.indexOf(data.fx));
  const paletteIndex = Math.max(0, RC.PALETTES.findIndex((p) => p.id === data.pal));
  fpeDoll.colors = JSON.parse(JSON.stringify(data.colors || {}));
  fpeDoll.proportions = { ...DEFAULT_PROPORTIONS, ...(data.props || {}) };
  fpeDoll.setPose(data.pose || 'stand');
  fpeDoll.applyLook(styleIndex, paletteIndex);
  fpeDoll.setPattern(Math.max(0, RC.PATTERN_IDS.indexOf(data.pat)));
  fpeDoll.rebuild();
  fpeDoll.refreshFace(true);
  fpeDoll.setRigVisible(false);
  savedFace = { eyes: fpeDoll.config.eyes, mouth: fpeDoll.config.mouth };
  currentMood = 'idle';
}

function initRat() {
  if (!RC) return;
  try {
    fpeDoll = new FPEDoll();
    ratModel.add(fpeDoll.root);
    applyRatLook(RC.resolve(RC.load()).data);
    RC.subscribe((look) => {
      if (look && look.data) applyRatLook(look.data);
    });
  } catch (err) {
    console.warn('FPEDoll failed', err);
    fpeDoll = null;
    // simple fallback silhouette so the city still has a star
    const mat = new THREE.MeshStandardMaterial({ color: 0x1b1d26, roughness: 0.7, flatShading: true });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.1, 4, 8), mat);
    body.position.y = 1.2; body.castShadow = true;
    ratModel.add(body);
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), mat);
    head.position.set(0, 2.05, 0.25); head.castShadow = true;
    ratModel.add(head);
  }
  ratModel.scale.setScalar(1.48);
}

function setMood(mood) {
  if (mood === currentMood || !fpeDoll || !RC) return;
  currentMood = mood;
  if (mood === 'roar') {
    fpeDoll.config.eyes = 'enojado';
    fpeDoll.config.mouth = 'open';
  } else {
    fpeDoll.config.eyes = savedFace.eyes;
    fpeDoll.config.mouth = savedFace.mouth;
  }
  fpeDoll.refreshFace(true);
}

// ============================================================
// Game state
// ============================================================
let atlas = null;
let game = { profile: null, run: null };
let profile = null;
let selectedCity = 'street';
let mode = 'TITLE'; // TITLE | PLAY | DRAFT | PAUSE | END | CUTSCENE
let sim = null;
let cutscene = null;
let attract = null;
let cityScreenFromEnd = false;
let lastResult = null;
let draftState = null;
let runStartedAt = 0;

const keys = new Set();
const STOMP_DUR = 0.42, SWEEP_DUR = 0.52, ROAR_DUR = 0.96, FLINCH_DUR = 0.36;
const ratAnim = {
  stompT: 0, sweepT: 0, roarT: 0, flinchT: 0,
  runPhase: 0, moveBlend: 0, bank: 0, lastStep: 0,
  squash: 0, squashV: 0, camKick: 0, camKickV: 0, mountEnv: 0,
};
let ratYaw = -0.45;
let bodyRampage = false;
let intro = 0;
let cameraShake = 0;
let attractT = 0;
let clockT = 0;
let saveClock = 0;
let hintTimer = 14;
let hudAcc = 0;
let lastFrame = performance.now();
let bodyPlaying = null;

// ============================================================
// UI helpers
// ============================================================
function showBanner(kicker, title, tone = '') {
  if (!banners) return;
  const el = document.createElement('div');
  el.className = `banner ${tone || ''}`.trim();
  const k = document.createElement('div'); k.className = 'b-kicker'; k.textContent = kicker || '';
  const t = document.createElement('div'); t.className = 'b-title'; t.textContent = title || '';
  el.append(k, t);
  banners.appendChild(el);
  while (banners.children.length > 3) banners.firstChild.remove();
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 430);
  }, 2100);
}

function triggerFlash(cls) {
  if (!damageFlash) return;
  damageFlash.classList.remove('hit', 'heal');
  void damageFlash.offsetWidth;
  damageFlash.classList.add(cls);
}

function hideOverlays() {
  for (const el of [titleScreen, cityScreen, perksScreen, atlasScreen, draftScreen, pauseScreen, endScreen]) {
    if (el) el.classList.add('hidden');
  }
}

function updateTitleUI() {
  if (!profile || !atlas) return;
  const startBtn = $('btn-start');
  startBtn.querySelector('.btn-label').textContent = 'CLOCK IN';
  const resumeBtn = $('btn-resume');
  if (game.run && atlas.cityById.has(game.run.cityId)) {
    resumeBtn.classList.remove('hidden');
    resumeBtn.textContent = 'RESUME';
  } else {
    resumeBtn.classList.add('hidden');
  }
}

function buildCityGrid() {
  if (!cityGrid) return;
  cityGrid.innerHTML = '';
  atlas.cities.forEach((c, idx) => {
    const unlocked = cityUnlocked(profile, atlas.cityOrder, c.id);
    const stars = profile.stars[c.id] || 0;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `city-tile${c.id === selectedCity ? ' selected' : ''}${unlocked ? '' : ' locked'}`;
    btn.style.setProperty('--accent', c.accent || '#ffcf4a');
    btn.disabled = !unlocked;
    const num = document.createElement('span'); num.className = 'ct-num';
    num.textContent = `${String(c.number).padStart(2, '0')} // ${c.roomCount} MODELS`;
    const name = document.createElement('span'); name.className = 'ct-name'; name.textContent = c.name;
    const tag = document.createElement('span'); tag.className = 'ct-tag'; tag.textContent = c.tag;
    btn.append(num, name, tag);
    if (unlocked) {
      const st = document.createElement('span'); st.className = 'ct-stars';
      st.innerHTML = `${'★'.repeat(stars)}<span class="off">${'☆'.repeat(3 - stars)}</span>`;
      btn.append(st);
    } else {
      const prev = atlas.cities[idx - 1];
      const lock = document.createElement('span'); lock.className = 'ct-lock';
      lock.textContent = `LOCKED // BEAT ${prev ? prev.name : 'PREVIOUS'}`;
      btn.append(lock);
    }
    btn.addEventListener('click', () => {
      if (!unlocked) return;
      selectedCity = c.id;
      profile.lastCity = c.id;
      writeGame(profile, game.run);
      cityScreen.classList.add('hidden');
      cityScreenFromEnd = false;
      endScreen.classList.add('hidden');
      startGame(c.id, false);
    });
    cityGrid.appendChild(btn);
  });
  const nightBtn = $('btn-night');
  if (nightBtn) {
    if (!profile.nightUnlocked) {
      nightBtn.textContent = 'NIGHT MODE: LOCKED';
      nightBtn.disabled = true;
      nightBtn.classList.remove('primary');
    } else {
      nightBtn.disabled = false;
      nightBtn.textContent = `NIGHT MODE: ${profile.nightMode ? 'ON' : 'OFF'}`;
      nightBtn.classList.toggle('primary', profile.nightMode);
    }
  }
}

function openCities(fromEnd = false) {
  cityScreenFromEnd = fromEnd;
  if (fromEnd) endScreen.classList.add('hidden');
  buildCityGrid();
  cityScreen.classList.remove('hidden');
}

function buildPerks() {
  if (!perksList) return;
  $('perks-overtime').textContent = fmt(profile.overtime);
  perksList.innerHTML = '';
  for (const p of PERKS) {
    const owned = profile.perks.includes(p.id);
    const row = document.createElement('div'); row.className = 'perk-row';
    const info = document.createElement('div'); info.className = 'perk-info';
    const name = document.createElement('div'); name.className = 'perk-name'; name.textContent = p.name;
    const desc = document.createElement('div'); desc.className = 'perk-desc'; desc.textContent = p.desc;
    info.append(name, desc);
    const cost = document.createElement('div'); cost.className = 'perk-cost'; cost.textContent = `${p.cost} OVT`;
    const btn = document.createElement('button'); btn.type = 'button';
    if (owned) {
      btn.className = 'btn small owned'; btn.textContent = 'OWNED'; btn.disabled = true;
    } else {
      btn.className = 'btn small';
      btn.textContent = 'BUY';
      btn.disabled = profile.overtime < p.cost;
      btn.addEventListener('click', () => {
        if (profile.perks.includes(p.id) || profile.overtime < p.cost) return;
        profile.overtime -= p.cost;
        profile.perks.push(p.id);
        writeGame(profile, game.run);
        audio.play('draft');
        buildPerks();
        updateTitleUI();
      });
    }
    row.append(info, cost, btn);
    perksList.appendChild(row);
  }
}

function openPerks() {
  buildPerks();
  perksScreen.classList.remove('hidden');
}

function buildAtlasScreen() {
  const count = atlasCount(profile);
  $('atlas-count').textContent = String(count).padStart(3, '0');
  const visited = Object.keys(profile.stars).length;
  atlasSummary.innerHTML = `<span><b>${count}</b> FILES OPENED</span><span><b>${visited}</b> / 20 CITIES VISITED</span><span><b>${totalStars(profile)}</b> / 60 STARS</span><span><b>${profile.wins}</b> WINS</span>`;
  atlasList.innerHTML = '';
  const entries = Object.entries(profile.atlas).sort((a, b) => b[1] - a[1]);
  if (!entries.length) {
    const empty = document.createElement('div'); empty.className = 'atlas-empty';
    empty.textContent = 'No files yet. Flatten a block, stomp a civilian or break a threat. The catalogue opens one model at a time.';
    atlasList.appendChild(empty);
  }
  const grid = document.createElement('div'); grid.className = 'atlas-grid';
  const addRow = (title, room, right, locked) => {
    const row = document.createElement('div'); row.className = locked ? 'atlas-row locked' : 'atlas-row';
    const left = document.createElement('span'); left.className = 'ar-title'; left.textContent = title;
    const mid = document.createElement('span'); mid.className = 'ar-room'; mid.textContent = room;
    const val = document.createElement('b'); val.textContent = right;
    row.append(left, mid, val);
    grid.appendChild(row);
  };
  for (const [slug, n] of entries.slice(0, 180)) {
    const info = atlas.info(slug);
    addRow(info.title || slug, info.room, `×${n}`, false);
  }
  // Sealed slots keep the shelf full while the catalogue is still small.
  const sealed = entries.length === 0 ? 9 : Math.max(0, 12 - entries.length);
  for (let i = 0; i < sealed; i++) addRow('? ? ? ? ? ?', 'SEALED', '--', true);
  atlasList.appendChild(grid);
}

function openAtlas() {
  buildAtlasScreen();
  atlasScreen.classList.remove('hidden');
}

// ============================================================
// Draft, pause, end screens
// ============================================================
function renderDraft(data) {
  draftState = data;
  mode = 'DRAFT';
  draftKicker.textContent = `GROWTH LV ${String(data.level).padStart(2, '0')}`;
  rerollCostEl.textContent = `${data.rerollCost} BRAIN`;
  draftBrain.textContent = `BRAIN ${String(Math.floor(data.brain)).padStart(3, '0')}`;
  btnReroll.disabled = data.brain < data.rerollCost;
  draftCards.innerHTML = '';
  data.cards.forEach((m, idx) => {
    const lvl = data.mutations[m.id] || 0;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'card';
    const top = document.createElement('div'); top.className = 'card-top';
    const key = document.createElement('span'); key.textContent = `0${idx + 1} // ${m.tag}`;
    const glyph = document.createElement('span'); glyph.className = 'card-glyph'; glyph.textContent = m.glyph;
    top.append(key, glyph);
    const h3 = document.createElement('h3'); h3.textContent = m.name;
    const p = document.createElement('p'); p.textContent = m.desc;
    const pips = document.createElement('div'); pips.className = 'card-pips';
    for (let i = 0; i < m.max; i++) {
      const pip = document.createElement('i');
      if (i < lvl) pip.className = 'on';
      pips.appendChild(pip);
    }
    const lv = document.createElement('div'); lv.className = 'card-level';
    lv.textContent = `LEVEL ${lvl} → ${Math.min(m.max, lvl + 1)} / ${m.max}`;
    btn.append(top, h3, p, pips, lv);
    btn.addEventListener('click', () => {
      if (sim && sim.state === 'DRAFT') sim.chooseMutation(m.id);
    });
    draftCards.appendChild(btn);
  });
  draftScreen.classList.remove('hidden');
}

function hideDraft() {
  draftScreen.classList.add('hidden');
  draftState = null;
  if (mode === 'DRAFT') mode = 'PLAY';
}

function togglePause() {
  if (mode === 'PLAY' && sim) {
    mode = 'PAUSE';
    pauseScreen.classList.remove('hidden');
    keys.clear();
  } else if (mode === 'PAUSE') {
    mode = 'PLAY';
    pauseScreen.classList.add('hidden');
    lastFrame = performance.now();
  }
}

function finishRun(result) {
  if (mode === 'END') return;
  mode = 'END';
  lastResult = result;
  hideDraft();
  pauseScreen.classList.add('hidden');
  hud.classList.add('hidden');
  applyCityResult(profile, result);
  game.run = null;
  writeGame(profile, null);
  audio.play(result.win ? 'win' : 'lose');

  const city = atlas.getCity(result.cityId);
  $('end-kicker').textContent = `CITY ${String(result.cityNumber).padStart(2, '0')} // ${city.name} // ${result.reason}`;
  const title = $('end-title');
  title.textContent = result.win ? 'CLOCKED OUT' : 'SEDATED';
  title.className = result.win ? 'win' : '';
  let starsHtml = '';
  for (let i = 0; i < 3; i++) {
    starsHtml += i < result.stars ? '★ ' : '<span class="off">☆</span> ';
  }
  $('end-stars').innerHTML = starsHtml.trim();
  $('end-line').textContent = result.win
    ? `The General is down. ${result.flattened}% of ${city.name} is flat.`
    : `The army put the rat to sleep. ${result.flattened}% of ${city.name} is flat.`;
  const statsData = [
    [`${result.flattened}%`, 'FLATTENED'],
    [`${result.fur} / ${result.maxFur}`, 'FUR LEFT'],
    [`${result.brain}`, 'BRAIN'],
    [`LV ${result.level}`, 'GROWTH'],
    [`${result.stats.civs}`, 'CIVILIANS'],
    [`${result.stats.blocks}`, 'BLOCKS DOWN'],
    [`${result.stats.threats}`, 'THREATS'],
    [`+${result.newAtlas}`, 'NEW ATLAS'],
    [`+${result.overtime}`, 'OVERTIME'],
  ];
  const statsEl = $('end-stats');
  statsEl.innerHTML = '';
  for (const [val, label] of statsData) {
    const d = document.createElement('div'); d.className = 'stat';
    const b = document.createElement('b'); b.textContent = val;
    const s = document.createElement('span'); s.textContent = label;
    d.append(b, s); statsEl.appendChild(d);
  }
  const nextIdx = atlas.cityOrder.indexOf(result.cityId) + 1;
  const nextId = atlas.cityOrder[nextIdx];
  const nextBtn = $('btn-next-city');
  const nextOk = !!nextId && result.win && cityUnlocked(profile, atlas.cityOrder, nextId);
  if (nextOk) {
    const nc = atlas.getCity(nextId);
    nextBtn.classList.remove('hidden');
    nextBtn.textContent = `NEXT CITY // ${nc.name} →`;
  } else {
    nextBtn.classList.add('hidden');
  }
  endScreen.classList.remove('hidden');
  updateTitleUI();
}

// ============================================================
// Game start / return to title
// ============================================================
function cancelCutscene() {
  if (cutscene) { cutscene.cancel(); cutscene = null; }
  if (cutsceneCanvas) cutsceneCanvas.classList.add('hidden');
}

function handleMapClear(result) {
  if (mode === 'END' || mode === 'CUTSCENE') return;
  mode = 'CUTSCENE';
  keys.clear();
  hideDraft();
  pauseScreen.classList.add('hidden');
  hud.classList.add('hidden');
  $('boss-bar').classList.add('hidden');
  applyCityResult(profile, result);
  game.run = null;
  writeGame(profile, null);
  const fromCity = atlas.getCity(result.cityId);
  const nextIdx = (atlas.cityOrder.indexOf(result.cityId) + 1) % atlas.cityOrder.length;
  const nextId = atlas.cityOrder[nextIdx];
  const toCity = atlas.getCity(nextId);
  const nextMap = (result.mapNumber || 1) + 1;
  if (cutsceneCanvas) cutsceneCanvas.classList.remove('hidden');
  cutscene = playMapClearCutscene({
    canvas: cutsceneCanvas,
    fromCity, toCity, mapNumber: nextMap, audio,
    onDone: () => {
      cutscene = null;
      if (cutsceneCanvas) cutsceneCanvas.classList.add('hidden');
      startGame(nextId, false, nextMap, { fromCutscene: true });
    },
  });
}

// Where the rat struts on the title screen (shared by buildAttract and updateCamera).
const ATTRACT_RAT = { x: 0.8, z: 6.4 };
const PORTRAIT_ASPECT = 0.85;

function buildAttract() {
  cancelCutscene();
  if (sim) { sim.cleanup(); sim = null; }
  if (attract) { if (attract.world && attract.world.cleanup) attract.world.cleanup(); attract = null; }
  const cityDef = atlas.getCity(selectedCity);
  styles.applyCity(cityDef.accent);
  const world = createCityWorld({ scene, cityDef, atlas, styles, seed: 101 + (cityDef.number || 1) * 977 });
  world.setProgress(0.08);
  attract = { world, cityDef };
  ratRoot.visible = true;
  ratRoot.position.set(ATTRACT_RAT.x, 0, ATTRACT_RAT.z);
  ratYaw = -0.45;
  ratModel.rotation.set(0, ratYaw, 0);
  ratModel.position.y = 0;
  ratModel.scale.setScalar(1.48);
  ratRing.visible = true;
  ratRing.position.set(ATTRACT_RAT.x, 0.04, ATTRACT_RAT.z);
  ratGlow.position.set(ATTRACT_RAT.x, 2.2, ATTRACT_RAT.z);
  attractT = 0;
}

function startGame(cityId, resume = false, mapNumber = null, opts = {}) {
  if (!atlas || !profile) return;
  audio.init();
  cancelCutscene();
  if (attract) { if (attract.world && attract.world.cleanup) attract.world.cleanup(); attract = null; }
  if (sim) { sim.cleanup(); sim = null; }
  hideOverlays();
  const cityDef = atlas.getCity(cityId);
  selectedCity = cityDef.id;
  profile.lastCity = cityDef.id;
  styles.applyCity(cityDef.accent);
  const saved = resume && game.run && game.run.cityId === cityId ? game.run : null;
  const mapNum = Math.max(1, Math.floor(mapNumber || (saved && saved.mapNumber) || 1));
  mode = 'PLAY';
  const hooks = {
    onBanner: showBanner,
    onShake: (amount) => { cameraShake = Math.max(cameraShake, amount); },
    onDamage: (n, secondWind) => { triggerFlash(n > 0 ? 'hit' : 'heal'); if (n > 0) ratAnim.flinchT = FLINCH_DUR; },
    onHeal: () => triggerFlash('heal'),
    onDraft: (data) => renderDraft(data),
    onDraftEnd: () => {
      hideDraft();
      if (sim) {
        game.run = sim.getSnapshot();
        writeGame(profile, game.run);
      }
    },
    onEnd: (result) => finishRun(result),
    onMapClear: (result) => handleMapClear(result),
    onTier: () => {},
    onBossStart: () => $('boss-bar').classList.remove('hidden'),
    onBossEnd: () => $('boss-bar').classList.add('hidden'),
    onStomp: () => { ratAnim.stompT = STOMP_DUR; ratAnim.camKickV += 1.4; },
    onSweep: () => { ratAnim.sweepT = SWEEP_DUR; ratAnim.camKickV += 0.5; },
    onRoar: () => { ratAnim.roarT = ROAR_DUR; ratAnim.camKickV -= 1.1; },
    onRampage: (on) => { if (on) cameraShake = Math.max(cameraShake, 0.85); },
    onSquish: () => { ratAnim.camKickV += 0.35; },
    onDiscover: () => {},
  };
  sim = new St0mpSim({
    scene, cityDef, atlas, styles, profile,
    savedRun: saved,
    nightMode: saved ? null : profile.nightMode,
    hooks, audio,
    mapNumber: mapNum,
  });
  game.run = null;
  writeGame(profile, null);
  titleScreen.classList.add('hidden');
  endScreen.classList.add('hidden');
  draftScreen.classList.add('hidden');
  pauseScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  if (hudHint) hudHint.classList.remove('out');
  hintTimer = 14;
  intro = opts.fromCutscene ? 0.25 : 1;
  cameraShake = 0;
  saveClock = 0;
  hudAcc = 0;
  lastFrame = performance.now();
  runStartedAt = performance.now();
  camera.position.set(sim.ratPos.x + 3, 4.4, sim.ratPos.z + 11.0);
  $('boss-bar').classList.add('hidden');
  updateHud(1);
}

function goTitle(keepRun = false) {
  cancelCutscene();
  if (!keepRun && sim && mode !== 'END') {
    // leaving a run: snapshot it so RESUME stays available
    if (sim.state === 'PLAY' || sim.state === 'DRAFT') {
      game.run = sim.getSnapshot();
      writeGame(profile, game.run);
    }
  }
  hideOverlays();
  hud.classList.add('hidden');
  mode = 'TITLE';
  if (atlas && profile) {
    selectedCity = profile.lastCity && atlas.cityById.has(profile.lastCity) ? profile.lastCity : selectedCity;
    buildAttract();
    updateTitleUI();
    titleScreen.classList.remove('hidden');
  }
  lastFrame = performance.now();
}

// ============================================================
// Input
// ============================================================
const MOVE_KEYS = {
  w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down',
  a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right',
};

function doAbility(name) {
  if (!sim || mode !== 'PLAY') return;
  if (name === 'stomp') sim.tryStomp();
  else if (name === 'sweep') sim.trySweep();
  else if (name === 'roar') sim.tryRoar();
  else if (name === 'rampage') sim.tryRampage();
}

function toggleMute() {
  const m = audio.toggleMuted();
  const b = $('hud-mute');
  if (b) b.classList.toggle('muted', m);
}

window.addEventListener('keydown', (e) => {
  audio.init();
  const k = e.key.toLowerCase();
  if (e.repeat) {
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    return;
  }
  if (mode === 'TITLE') {
    if (k === 'enter' || k === ' ') {
      e.preventDefault();
      if (game.run && atlas.cityById.has(game.run.cityId)) startGame(game.run.cityId, true);
      else startGame(selectedCity, false);
    }
    return;
  }
  if (mode === 'DRAFT') {
    if (k === '1' || k === '2' || k === '3') {
      const card = draftState && draftState.cards[Number(k) - 1];
      if (card && sim) sim.chooseMutation(card.id);
    }
    return;
  }
  if (mode === 'PAUSE') {
    if (k === 'escape' || k === 'p') togglePause();
    return;
  }
  if (mode === 'END') {
    if (k === 'enter') {
      const nextIdx = atlas.cityOrder.indexOf(lastResult.cityId) + 1;
      const nextId = atlas.cityOrder[nextIdx];
      if (nextId && cityUnlocked(profile, atlas.cityOrder, nextId)) startGame(nextId, false);
    }
    if (k === 'escape') goTitle();
    return;
  }
  if (mode === 'PLAY') {
    if (sim && sim.ratMount && sim.qtePress(k)) {
      e.preventDefault();
      return;
    }
    if (MOVE_KEYS[k]) {
      keys.add(MOVE_KEYS[k]);
      e.preventDefault();
    } else if (k === ' ' || k === 'spacebar') {
      doAbility('stomp');
      e.preventDefault();
    } else if (k === 'f') {
      doAbility('sweep');
    } else if (k === 'e') {
      doAbility('roar');
    } else if (k === 'r') {
      doAbility('rampage');
    } else if (k === 'escape' || k === 'p') {
      togglePause();
    } else if (k === 'm') {
      toggleMute();
    }
  }
});

window.addEventListener('keyup', (e) => {
  const m = MOVE_KEYS[e.key.toLowerCase()];
  if (m) keys.delete(m);
});
window.addEventListener('blur', () => keys.clear());
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'PLAY') togglePause();
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  audio.init();
  if (mode !== 'PLAY') return;
  if (e.button === 0) doAbility('stomp');
  else if (e.button === 2) {
    e.preventDefault();
    doAbility('sweep');
  }
});

// ability chips are clickable too
for (const el of abilities) {
  el.addEventListener('click', () => {
    const ab = el.dataset.ab;
    if (mode === 'PAUSE' || mode === 'DRAFT') return;
    doAbility(ab);
  });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      doAbility(el.dataset.ab);
    }
  });
}

// touch controls
document.querySelectorAll('#touch-ui [data-move]').forEach((btn) => {
  const dir = btn.dataset.move;
  const down = (e) => { e.preventDefault(); audio.init(); keys.add(dir); };
  const up = (e) => { e.preventDefault(); keys.delete(dir); };
  btn.addEventListener('pointerdown', down);
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointercancel', up);
  btn.addEventListener('pointerleave', up);
});
document.querySelectorAll('#touch-ui [data-touch-act]').forEach((btn) => {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); audio.init();
    doAbility(btn.dataset.touchAct);
  });
});

// title + overlays
$('btn-start').addEventListener('click', () => { audio.init(); startGame(selectedCity, false); });
$('btn-resume').addEventListener('click', () => {
  audio.init();
  if (game.run && atlas.cityById.has(game.run.cityId)) startGame(game.run.cityId, true);
});
$('btn-cities').addEventListener('click', () => { audio.init(); audio.play('click'); openCities(false); });
$('btn-perks').addEventListener('click', () => { audio.init(); audio.play('click'); openPerks(); });
$('btn-atlas').addEventListener('click', () => { audio.init(); audio.play('click'); openAtlas(); });
document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.play('click');
    const id = btn.dataset.close;
    const el = $(id);
    if (el) el.classList.add('hidden');
    if (id === 'city-screen' && cityScreenFromEnd) {
      cityScreenFromEnd = false;
      endScreen.classList.remove('hidden');
    }
  });
});
$('btn-night').addEventListener('click', () => {
  if (!profile.nightUnlocked) return;
  profile.nightMode = !profile.nightMode;
  writeGame(profile, game.run);
  audio.play('click');
  buildCityGrid();
  updateTitleUI();
});
$('hud-pause').addEventListener('click', () => togglePause());
$('hud-mute').addEventListener('click', () => toggleMute());
$('btn-resume-run').addEventListener('click', () => togglePause());
$('btn-restart-run').addEventListener('click', () => {
  const cityId = lastResult && lastResult.cityId ? lastResult.cityId : selectedCity;
  startGame(cityId, false);
});
$('btn-quit-run').addEventListener('click', () => {
  pauseScreen.classList.add('hidden');
  goTitle(false);
});
$('btn-next-city').addEventListener('click', () => {
  if (!lastResult) return;
  const nextIdx = atlas.cityOrder.indexOf(lastResult.cityId) + 1;
  const nextId = atlas.cityOrder[nextIdx];
  if (nextId && cityUnlocked(profile, atlas.cityOrder, nextId)) startGame(nextId, false);
});
$('btn-replay').addEventListener('click', () => {
  if (lastResult) startGame(lastResult.cityId, false);
});
$('btn-end-cities').addEventListener('click', () => { audio.play('click'); openCities(true); });
$('btn-end-title').addEventListener('click', () => goTitle());
$('btn-reroll').addEventListener('click', () => { if (sim && sim.state === 'DRAFT') sim.rerollDraft(); });
$('btn-skip').addEventListener('click', () => { if (sim && sim.state === 'DRAFT') sim.skipDraft(); });

// ============================================================
// HUD + rat + camera per frame
// ============================================================
let furPipCount = -1;
function updateHud(dt) {
  if (!sim || mode === 'TITLE' || mode === 'END') return;
  hudAcc += dt;
  if (hudAcc < 0.055 && dt < 0.5) return;
  hudAcc = 0;
  const h = sim.getHud();
  $('hud-map').textContent = `MAP ${String(h.mapNumber).padStart(2, '0')}`;
  $('hud-city-num').textContent = String(h.cityNumber).padStart(2, '0');
  $('hud-city-name').textContent = h.cityName;
  const tagEl = $('hud-city-tag');
  if (tagEl) tagEl.textContent = h.tag;
  $('hud-phase').textContent = h.phase;
  $('hud-prop').textContent = `$${fmt(h.property)}`;
  $('hud-goal').textContent = `/ $${fmt(h.goal)}`;
  $('hud-prop-fill').style.width = `${clamp(h.propertyPct * 100, 0, 100)}%`;
  $('hud-fur').textContent = `${Math.ceil(h.fur)}/${h.maxFur}`;
  const pipBox = $('hud-fur-pips');
  if (furPipCount !== h.maxFur) {
    furPipCount = h.maxFur;
    pipBox.innerHTML = '';
    for (let i = 0; i < h.maxFur; i++) {
      const p = document.createElement('i');
      p.className = 'pip';
      pipBox.appendChild(p);
    }
  }
  const pips = pipBox.children;
  for (let i = 0; i < pips.length; i++) pips[i].className = i < Math.ceil(h.fur) ? 'pip' : 'pip off';
  const atlasEl = $('hud-atlas');
  if (atlasEl) atlasEl.textContent = String(h.atlasTotal).padStart(3, '0');
  $('hud-level').textContent = String(h.level).padStart(2, '0');
  $('hud-brain').textContent = String(Math.floor(h.brain)).padStart(3, '0');
  $('hud-growth-fill').style.width = `${clamp((h.growth / h.growthNeed) * 100, 0, 100)}%`;
  $('hud-rampage-fill').style.width = `${clamp(h.rampage, 0, 100)}%`;
  const rampHint = $('hud-rampage-hint');
  const rampActive = h.rampageT > 0;
  if (rampActive) {
    rampHint.textContent = `${Math.max(0, h.rampageT).toFixed(1)}s`;
    rampHint.className = 'active';
  } else if (h.rampageReady) {
    rampHint.textContent = 'R!';
    rampHint.className = 'ready';
  } else {
    rampHint.textContent = '';
    rampHint.className = '';
  }
  for (const el of abilities) {
    const ab = el.dataset.ab;
    if (ab === 'rampage') {
      el.classList.toggle('rampage-ready', h.rampageReady);
      el.classList.toggle('active', rampActive);
      el.style.setProperty('--cd', '0%');
      el.querySelector('.cd').style.height = '0%';
      continue;
    }
    const cur = h.cd[ab] || 0;
    const max = h.cdMax[ab] || 1;
    const ratio = clamp(cur / max, 0, 1);
    el.querySelector('.cd').style.height = `${Math.round(ratio * 100)}%`;
    el.classList.toggle('ready', ratio <= 0);
  }
  const bossBar = $('boss-bar');
  if (h.bossSpawned && h.bossMaxHp > 0 && h.bossHp > 0) {
    bossBar.classList.remove('hidden');
    $('boss-fill').style.width = `${clamp((h.bossHp / h.bossMaxHp) * 100, 0, 100)}%`;
  } else {
    bossBar.classList.add('hidden');
  }
}

function updateRat(dt, t) {
  let x = 0.8, z = 6.4, targetYaw = -0.45, moving = false;
  const inRun = sim && mode !== 'TITLE';
  if (inRun) {
    x = sim.ratPos.x; z = sim.ratPos.z;
    if (typeof sim.moveDir === 'number') targetYaw = sim.moveDir;
    else targetYaw = ratYaw;
    moving = !!sim.moving && mode === 'PLAY';
  }
  const lift = inRun && sim ? (sim.ratLift || 0) : 0;
  const mount = inRun && sim ? sim.ratMount : null;
  ratRoot.position.set(x, lift, z);
  let dYaw = targetYaw - ratYaw;
  while (dYaw > Math.PI) dYaw -= Math.PI * 2;
  while (dYaw < -Math.PI) dYaw += Math.PI * 2;
  if (moving || mount) ratYaw += dYaw * Math.min(1, dt * 11);
  const mountTarget = mount ? Math.min(1, mount.t * 8) * Math.min(1, (mount.dur - mount.t) * 6) : 0;
  ratAnim.mountEnv += (mountTarget - ratAnim.mountEnv) * Math.min(1, dt * 12);
  const mEnv = ratAnim.mountEnv;
  const rideEnv = mount && mount.mode === 'ride' ? mEnv : 0;
  const smackEnv = mount && mount.mode === 'smack' ? mEnv : 0;

  // ---- action timers ----
  const prevStomp = ratAnim.stompT;
  ratAnim.stompT = Math.max(0, ratAnim.stompT - dt);
  ratAnim.sweepT = Math.max(0, ratAnim.sweepT - dt);
  ratAnim.roarT = Math.max(0, ratAnim.roarT - dt);
  ratAnim.flinchT = Math.max(0, ratAnim.flinchT - dt);
  const SLAM_AT = 0.34;
  if (prevStomp > STOMP_DUR * (1 - SLAM_AT) && ratAnim.stompT <= STOMP_DUR * (1 - SLAM_AT)) {
    ratAnim.squashV += 3.1;
    cameraShake = Math.max(cameraShake, 0.32);
  }
  ratAnim.moveBlend += ((moving ? 1 : 0) - ratAnim.moveBlend) * Math.min(1, dt * 10);
  const mb = ratAnim.moveBlend;
  const ramp = inRun && sim.rampageT > 0;
  const speedNorm = inRun && sim ? clamp((sim.stats.speed || 5.6) / 5.6, 0.85, 1.75) : 1;
  const runRate = 11.2 * (0.9 + speedNorm * 0.28) * (ramp ? 1.22 : 1);
  if (moving) ratAnim.runPhase += dt * runRate;
  const stepIdx = Math.floor(ratAnim.runPhase / Math.PI);
  if (moving && stepIdx !== ratAnim.lastStep) {
    ratAnim.lastStep = stepIdx;
    ratAnim.squashV += (ramp ? 1.15 : 0.85) * mb;
  }

  // squash-and-stretch spring for weighty footfalls and impacts
  ratAnim.squashV += (-ratAnim.squash * 150 - ratAnim.squashV * 15) * dt;
  ratAnim.squash = clamp(ratAnim.squash + ratAnim.squashV * dt, -0.3, 0.3);
  ratAnim.camKickV += (-ratAnim.camKick * 90 - ratAnim.camKickV * 12) * dt;
  ratAnim.camKick = clamp(ratAnim.camKick + ratAnim.camKickV * dt, -1.2, 1.2);

  const turnTarget = clamp(dYaw, -0.8, 0.8) * (0.16 + 0.22 * mb);
  ratAnim.bank += (turnTarget - ratAnim.bank) * Math.min(1, dt * 8);

  if (fpeDoll) {
    try { fpeDoll.update(t, dt); } catch (_) {}
  }

  // ---- action envelopes ----
  const stompK = ratAnim.stompT > 0 ? 1 - ratAnim.stompT / STOMP_DUR : -1;
  const stompRaise = stompK >= 0 && stompK < SLAM_AT ? Math.pow(stompK / SLAM_AT, 0.7)
    : stompK >= SLAM_AT ? Math.max(0, 1 - (stompK - SLAM_AT) / 0.18) : 0;
  const stompSlam = stompK >= SLAM_AT ? Math.sin(clamp((stompK - SLAM_AT) / 0.66, 0, 1) * Math.PI) : 0;

  const sweepK = ratAnim.sweepT > 0 ? 1 - ratAnim.sweepT / SWEEP_DUR : -1;
  const sweepCoil = sweepK >= 0 && sweepK < 0.18 ? Math.sin((sweepK / 0.18) * Math.PI * 0.5)
    : sweepK >= 0.18 ? Math.max(0, 1 - (sweepK - 0.18) / 0.16) : 0;
  const sweepSpin = sweepK >= 0.14 ? (1 - Math.pow(1 - clamp((sweepK - 0.14) / 0.74, 0, 1), 2.1)) * Math.PI * 2 : 0;
  const sweepOut = sweepK >= 0.12 ? Math.sin(clamp((sweepK - 0.12) / 0.8, 0, 1) * Math.PI) : 0;
  const sweepWobble = sweepK > 0.86 ? Math.sin(((sweepK - 0.86) / 0.14) * Math.PI * 2.5) * (1 - sweepK) / 0.14 * 0.09 : 0;

  const roarK = ratAnim.roarT > 0 ? 1 - ratAnim.roarT / ROAR_DUR : -1;
  const roarIn = roarK >= 0 && roarK < 0.24 ? Math.sin((roarK / 0.24) * Math.PI * 0.5)
    : roarK >= 0.24 ? Math.max(0, 1 - (roarK - 0.24) / 0.1) : 0;
  const roarOut = roarK >= 0.24 ? (roarK < 0.32 ? (roarK - 0.24) / 0.08 : Math.max(0, 1 - (roarK - 0.32) / 0.68)) : 0;
  const roarWob = roarOut * Math.sin(t * 46) * 0.018;

  const flinchK = ratAnim.flinchT > 0 ? 1 - ratAnim.flinchT / FLINCH_DUR : -1;
  const flinch = flinchK >= 0 ? Math.sin(flinchK * Math.PI) : 0;

  // ---- root motion + scale ----
  const runWave = Math.sin(ratAnim.runPhase);
  const runWave2 = Math.sin(ratAnim.runPhase * 2);
  const amp = (0.8 + speedNorm * 0.28) * mb * (ramp ? 1.25 : 1);
  const idle = 1 - mb;
  const stepBob = Math.abs(runWave2) * (0.075 + 0.035 * speedNorm) * mb;
  let bob = stepBob + Math.sin(t * 1.6 + 0.5) * 0.022 * idle;
  let dy = Math.sin(t * 1.6) * 0.008 * idle;
  let dxz = 0;

  bob += stompRaise * 0.3 - stompSlam * 0.16;
  dy += stompRaise * 0.11 - stompSlam * 0.2;
  dxz += stompRaise * -0.05 + stompSlam * 0.17;

  bob -= sweepCoil * 0.08 + sweepOut * 0.1;
  dy -= sweepCoil * 0.06 + sweepOut * 0.05;
  dxz += sweepOut * 0.06;

  bob -= roarIn * 0.17;
  bob += roarOut * 0.2;
  dy += roarOut * 0.07 - roarIn * 0.09;
  dxz += roarOut * 0.07 + roarIn * 0.03;

  dxz += flinch * 0.05;

  // mount motion: bounce on the roof while riding, lunge while smacking
  bob += rideEnv * Math.abs(Math.sin(t * 9)) * 0.1;
  dy += rideEnv * Math.abs(Math.sin(t * 9)) * 0.04;
  dxz += smackEnv * Math.sin(t * 14) * 0.06;

  const sq = ratAnim.squash;
  const sy = 1 - sq * 0.5 + dy;
  const sxz = 1 + sq * 0.3 + dxz;
  const extraYaw = sweepSpin;

  // ---- bone-level animation layered over the FPEDoll rig ----
  const J = fpeDoll && fpeDoll.J;
  if (J) {
    // idle life: breathing, weight shift, curious look-around
    if (idle > 0.01) {
      const w = idle;
      if (J.torso) { J.torso.rotation.x += Math.sin(t * 1.6) * 0.035 * w; J.torso.rotation.z += Math.sin(t * 0.8 + 0.3) * 0.04 * w; }
      if (J.head) { J.head.rotation.y += Math.sin(t * 0.55 + 0.7) * 0.26 * w; J.head.rotation.z += Math.sin(t * 0.9) * 0.05 * w; J.head.rotation.x += Math.sin(t * 1.2) * 0.03 * w; }
      if (J.armL) J.armL.rotation.z += (Math.sin(t * 1.4) * 0.04 - 0.03) * w;
      if (J.armR) J.armR.rotation.z += (-Math.sin(t * 1.4 + 0.6) * 0.04 + 0.03) * w;
      if (J.elbowL) J.elbowL.rotation.x -= 0.12 * w;
      if (J.elbowR) J.elbowR.rotation.x -= 0.12 * w;
      if (J.legL) J.legL.rotation.z += Math.sin(t * 0.8) * 0.025 * w;
      if (J.legR) J.legR.rotation.z -= Math.sin(t * 0.8) * 0.025 * w;
    }

    // sprint cycle: legs, knees, ankles, counter-swinging arms, torso twist
    if (mb > 0.01) {
      const a = amp;
      if (J.legL) J.legL.rotation.x += runWave * 0.95 * a;
      if (J.legR) J.legR.rotation.x -= runWave * 0.95 * a;
      if (J.kneeL) J.kneeL.rotation.x += (0.12 + Math.max(0, runWave) * 1.05) * a;
      if (J.kneeR) J.kneeR.rotation.x += (0.12 + Math.max(0, -runWave) * 1.05) * a;
      if (J.ankleL) J.ankleL.rotation.x += (-runWave * 0.3 + 0.1) * a;
      if (J.ankleR) J.ankleR.rotation.x += (runWave * 0.3 + 0.1) * a;
      if (J.armL) {
        J.armL.rotation.x -= runWave * 0.85 * a;
        J.armL.rotation.z -= (0.12 + Math.abs(runWave) * 0.12) * a;
      }
      if (J.armR) {
        J.armR.rotation.x += runWave * 0.85 * a;
        J.armR.rotation.z += (0.12 + Math.abs(runWave) * 0.12) * a;
      }
      if (J.elbowL) J.elbowL.rotation.x -= (0.45 + Math.max(0, runWave) * 0.7) * a;
      if (J.elbowR) J.elbowR.rotation.x -= (0.45 + Math.max(0, -runWave) * 0.7) * a;
      if (J.wristL) J.wristL.rotation.x += runWave * 0.28 * a;
      if (J.wristR) J.wristR.rotation.x -= runWave * 0.28 * a;
      if (J.torso) {
        J.torso.rotation.x += (0.17 + Math.abs(runWave2) * 0.035) * a;
        J.torso.rotation.y += runWave * 0.18 * a;
        J.torso.rotation.z += runWave * 0.05 * a + ratAnim.bank * 0.45 * mb;
      }
      if (J.head) {
        J.head.rotation.x -= (0.12 + Math.abs(runWave2) * 0.03) * a;
        J.head.rotation.y -= runWave * 0.11 * a;
        J.head.rotation.z += -ratAnim.bank * 0.35 * mb + Math.sin(t * 2.2) * 0.025;
      }
      if (J.earL) J.earL.rotation.z += (Math.sin(ratAnim.runPhase * 2 + 0.5) * 0.16 + 0.06) * mb;
      if (J.earR) J.earR.rotation.z -= (Math.sin(ratAnim.runPhase * 2 + 1.1) * 0.16 + 0.06) * mb;
    }

    // stomp: arms overhead, tall rise, fast slam with crouch and head dip
    if (stompRaise > 0.001) {
      const r = stompRaise;
      if (J.armL) { J.armL.rotation.x -= r * 2.55; J.armL.rotation.z -= r * 0.45; }
      if (J.armR) { J.armR.rotation.x -= r * 2.55; J.armR.rotation.z += r * 0.45; }
      if (J.elbowL) J.elbowL.rotation.x += r * 0.35;
      if (J.elbowR) J.elbowR.rotation.x += r * 0.35;
      if (J.torso) J.torso.rotation.x -= r * 0.22;
      if (J.head) J.head.rotation.x -= r * 0.28;
      if (J.kneeL) J.kneeL.rotation.x -= r * 0.2;
      if (J.kneeR) J.kneeR.rotation.x -= r * 0.2;
    }
    if (stompSlam > 0.001) {
      const s = stompSlam;
      if (J.armL) { J.armL.rotation.x += s * 0.55; J.armL.rotation.z -= s * 0.4; }
      if (J.armR) { J.armR.rotation.x += s * 0.55; J.armR.rotation.z += s * 0.4; }
      if (J.torso) J.torso.rotation.x += s * 0.42;
      if (J.head) J.head.rotation.x += s * 0.26;
      if (J.kneeL) J.kneeL.rotation.x += s * 0.65;
      if (J.kneeR) J.kneeR.rotation.x += s * 0.65;
      if (J.legL) J.legL.rotation.x -= s * 0.5;
      if (J.legR) J.legR.rotation.x -= s * 0.5;
      if (J.earL) J.earL.rotation.x -= s * 0.35;
      if (J.earR) J.earR.rotation.x -= s * 0.35;
    }

    // sweep: coil down, throw both arms wide, one-leg spin, settle wobble
    if (sweepCoil + sweepOut > 0.001) {
      const c = sweepCoil, o = sweepOut;
      if (J.armL) J.armL.rotation.z += c * 0.5 - o * 1.45;
      if (J.armR) J.armR.rotation.z -= c * 0.5 - o * 1.45;
      if (J.armL) J.armL.rotation.x += c * 0.55 - o * 0.25;
      if (J.armR) J.armR.rotation.x += c * 0.55 - o * 0.25;
      if (J.torso) { J.torso.rotation.x += c * 0.32 - o * 0.12; J.torso.rotation.y += sweepSpin * 0.22 - o * 0.2; J.torso.rotation.z += sweepWobble * 0.6; }
      if (J.head) { J.head.rotation.y -= sweepSpin * 0.35; J.head.rotation.x += c * 0.2 - o * 0.1; }
      if (J.legL) J.legL.rotation.x += c * 0.3;
      if (J.kneeL) J.kneeL.rotation.x += c * 0.55 + o * 0.35;
      if (J.kneeR) J.kneeR.rotation.x += c * 0.55 + o * 0.35;
      if (J.legR) J.legR.rotation.x -= o * 0.5;
      if (J.kneeR) J.kneeR.rotation.x += o * 0.55;
      if (J.earL) J.earL.rotation.z -= o * 0.35;
      if (J.earR) J.earR.rotation.z += o * 0.35;
    }

    // roar: crouch inhale, chest-out blast, arms wide, head up, tremble
    if (roarIn + roarOut > 0.001) {
      const i = roarIn, o = roarOut;
      if (J.torso) { J.torso.rotation.x += i * 0.34 - o * 0.36; J.torso.rotation.z += roarWob; J.torso.rotation.y += Math.sin(t * 38) * 0.02 * o; }
      if (J.head) { J.head.rotation.x += i * 0.32 - o * 0.52; J.head.rotation.z += roarWob * 1.4; }
      if (J.armL) { J.armL.rotation.x += i * 0.5 - o * 0.55; J.armL.rotation.z -= i * 0.15 + o * 1.55; }
      if (J.armR) { J.armR.rotation.x += i * 0.5 - o * 0.55; J.armR.rotation.z += i * 0.15 + o * 1.55; }
      if (J.elbowL) J.elbowL.rotation.x -= o * 0.5;
      if (J.elbowR) J.elbowR.rotation.x -= o * 0.5;
      if (J.kneeL) J.kneeL.rotation.x += i * 0.55 - o * 0.15;
      if (J.kneeR) J.kneeR.rotation.x += i * 0.55 - o * 0.15;
      if (J.earL) J.earL.rotation.x -= o * 0.45;
      if (J.earR) J.earR.rotation.x -= o * 0.45;
    }

    // flinch on damage
    if (flinch > 0.001) {
      if (J.torso) { J.torso.rotation.x -= flinch * 0.34; J.torso.rotation.z += Math.sin(flinchK * 22) * 0.05; }
      if (J.head) J.head.rotation.x += flinch * 0.22;
      if (J.armL) J.armL.rotation.z -= flinch * 0.35;
      if (J.armR) J.armR.rotation.z += flinch * 0.35;
    }

    // ride: straddle the roof, legs wide, arms out for balance, bounce
    if (rideEnv > 0.001) {
      const r = rideEnv;
      if (J.legL) { J.legL.rotation.z += r * 0.85; J.legL.rotation.x -= r * 0.35; }
      if (J.legR) { J.legR.rotation.z -= r * 0.85; J.legR.rotation.x -= r * 0.35; }
      if (J.kneeL) J.kneeL.rotation.x += r * 0.95;
      if (J.kneeR) J.kneeR.rotation.x += r * 0.95;
      if (J.armL) { J.armL.rotation.z -= r * 1.15; J.armL.rotation.x -= r * 0.25; }
      if (J.armR) { J.armR.rotation.z += r * 1.15; J.armR.rotation.x -= r * 0.25; }
      if (J.elbowL) J.elbowL.rotation.x -= r * 0.35;
      if (J.elbowR) J.elbowR.rotation.x -= r * 0.35;
      if (J.torso) { J.torso.rotation.x += r * 0.24; J.torso.rotation.z += Math.sin(t * 9) * 0.06 * r; }
      if (J.head) { J.head.rotation.x -= r * 0.16; J.head.rotation.y += Math.sin(t * 4.5) * 0.18 * r; }
      if (J.earL) J.earL.rotation.z += Math.sin(t * 9 + 0.4) * 0.2 * r;
      if (J.earR) J.earR.rotation.z -= Math.sin(t * 9 + 1.0) * 0.2 * r;
    }

    // smack: wind up and swing both arms into the block
    if (smackEnv > 0.001) {
      const s = smackEnv;
      const swing = 0.5 + 0.5 * Math.sin(t * 14);
      if (J.armL) { J.armL.rotation.x -= s * (1.1 + swing * 1.5); J.armL.rotation.z -= s * 0.35; }
      if (J.armR) { J.armR.rotation.x -= s * (1.1 + swing * 1.5); J.armR.rotation.z += s * 0.35; }
      if (J.elbowL) J.elbowL.rotation.x += s * (0.3 + swing * 0.5);
      if (J.elbowR) J.elbowR.rotation.x += s * (0.3 + swing * 0.5);
      if (J.torso) { J.torso.rotation.x += s * (0.12 + swing * 0.34); J.torso.rotation.y += s * Math.sin(t * 14) * 0.34; }
      if (J.head) J.head.rotation.x += s * (0.08 + swing * 0.2);
      if (J.kneeL) J.kneeL.rotation.x += s * (0.25 + swing * 0.3);
      if (J.kneeR) J.kneeR.rotation.x += s * (0.25 + swing * 0.3);
      if (J.legL) J.legL.rotation.x -= s * 0.25;
      if (J.legR) J.legR.rotation.x -= s * 0.25;
    }
  }

  ratModel.position.y = bob;
  ratModel.rotation.set(0, ratYaw + extraYaw, ratAnim.bank + sweepWobble + flinch * 0.03);
  ratModel.scale.set(1.48 * sxz, 1.48 * sy, 1.48 * sxz);

  ratRing.position.set(x, 0.04, z);
  ratRing.scale.setScalar(1 + Math.sin(t * 4) * 0.06 + (ramp ? 0.38 : 0) + stompSlam * 0.35);
  ratRing.material.opacity = (ramp ? 0.9 : 0.52) * (1 - clamp(lift * 0.35, 0, 0.55));
  ratRing.material.color.setHex(ramp ? 0xffcf4a : 0xff3b2f);
  ratGlow.position.set(x, 2.2 + lift, z);
  ratGlow.color.setHex(ramp ? 0xffcf4a : 0xff4433);
  ratGlow.intensity = (ramp ? 9.5 : 5.5) + (moving ? 1.2 : 0) + stompSlam * 6;

  let mood = 'idle';
  if (ratAnim.roarT > 0 || ramp) mood = 'roar';
  setMood(mood);
}

function updateCamera(dt) {
  if (mode === 'TITLE' || !sim) {
    if (attract) {
      attractT += dt;
      const a = attractT * 0.038 + 0.35;
      if (camera.aspect < PORTRAIT_ASPECT) {
        // Portrait screens orbit the rat itself so she stays framed behind the logo.
        const r = 15.5;
        const target = new THREE.Vector3(ATTRACT_RAT.x + Math.sin(a) * r, 7.0 + Math.sin(attractT * 0.14) * 0.5, ATTRACT_RAT.z + Math.cos(a) * r);
        camera.position.lerp(target, Math.min(1, dt * 2.2));
        camera.lookAt(ATTRACT_RAT.x + 0.7, 2.2, ATTRACT_RAT.z - 0.4);
      } else {
        const r = 20.5;
        const target = new THREE.Vector3(Math.sin(a) * r, 8.2 + Math.sin(attractT * 0.14) * 0.7, Math.cos(a) * r + 1.5);
        camera.position.lerp(target, Math.min(1, dt * 2.2));
        camera.lookAt(1.8, 2.4, 1.8);
      }
      camera.fov = THREE.MathUtils.lerp(camera.fov, 41, Math.min(1, dt * 3));
      camera.updateProjectionMatrix();
      return;
    }
    return;
  }
  const px = sim.ratPos.x, pz = sim.ratPos.z;
  const ramp = sim.rampageT > 0;
  const movingCam = mode === 'PLAY' && sim.moving;
  const lift = sim.ratLift || 0;
  intro = Math.max(0, intro - dt);
  const kick = mode === 'PLAY' ? ratAnim.camKick : 0;
  const portrait = camera.aspect < PORTRAIT_ASPECT ? 1.24 : 1;
  const distScale = (1 + intro * 0.45 + (ramp ? 0.16 : 0) - kick * 0.11) * portrait;
  const camBob = movingCam ? Math.sin(clockT * 17) * 0.045 : 0;
  const target = new THREE.Vector3(px, 3.6 * distScale + camBob - kick * 0.5 + lift * 0.85, pz + 9.4 * distScale);
  camera.position.lerp(target, Math.min(1, dt * (intro > 0 ? 2.6 : 4.2)));
  camera.lookAt(px * 0.94, 3.9 + camBob * 0.5 + lift * 0.75, pz - 0.8);
  camera.fov = THREE.MathUtils.lerp(camera.fov, ramp ? 58 : movingCam ? 55 : 54, Math.min(1, dt * 3.5));
  if (ramp) cameraShake = Math.max(cameraShake, 0.13);
  camera.updateProjectionMatrix();
  if (cameraShake > 0.001) {
    camera.position.x += (Math.random() - 0.5) * cameraShake * 0.55;
    camera.position.y += (Math.random() - 0.5) * cameraShake * 0.42;
    camera.position.z += (Math.random() - 0.5) * cameraShake * 0.32;
    cameraShake = Math.max(0, cameraShake - dt * 2.8);
  } else {
    cameraShake = 0;
  }
}

// ============================================================
// Mount QTE overlay (rhythm-style key prompts over the block)
// ============================================================
const QTE_KEY_LABEL = { ' ': 'SPC', f: 'F', e: 'E' };
let qteEls = { id: null, ring: null, feedback: null, prompts: [] };

function clearQteDom() {
  if (!qteLayer || qteLayer.classList.contains('hidden')) return;
  qteLayer.classList.add('hidden');
  qteLayer.innerHTML = '';
  qteEls = { id: null, ring: null, feedback: null, prompts: [] };
}

function updateQte() {
  const q = (mode === 'PLAY' && sim) ? sim.getQte() : null;
  if (!q || !qteLayer) { clearQteDom(); return; }
  if (qteEls.id !== q.id) {
    qteLayer.innerHTML = '';
    const ring = document.createElement('div');
    ring.className = 'qte-ring';
    const fb = document.createElement('div');
    fb.className = 'qte-feedback';
    qteLayer.append(ring, fb);
    const prompts = [];
    for (const b of q.beats) {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'qte-key';
      el.textContent = QTE_KEY_LABEL[b.key] || b.key.toUpperCase();
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (sim) sim.qtePress(b.key);
      });
      qteLayer.appendChild(el);
      prompts.push(el);
    }
    qteEls = { id: q.id, ring, feedback: fb, prompts };
  }
  qteLayer.classList.remove('hidden');
  camera.updateMatrixWorld();
  const v = new THREE.Vector3(q.block.x, Math.min(2.4, q.block.height * 0.55 + 0.4), q.block.z).project(camera);
  const W = window.innerWidth, H = window.innerHeight;
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const bottomPad = coarse ? 280 : 180;
  const cx = clamp((v.x * 0.5 + 0.5) * W, 84, W - 84);
  const cy = clamp((-v.y * 0.5 + 0.5) * H, 150, H - bottomPad);
  const { ring, feedback, prompts } = qteEls;
  ring.style.left = `${cx}px`;
  ring.style.top = `${cy}px`;
  ring.classList.toggle('hot', q.gradeT > 0 && q.grade === 'perfect');
  ring.classList.toggle('back', q.gradeT > 0 && q.grade === 'miss');
  feedback.style.left = `${cx}px`;
  feedback.style.top = `${cy - 92}px`;
  feedback.textContent = q.gradeT > 0 ? (q.grade === 'perfect' ? 'PERFECT!' : q.grade === 'good' ? 'GOOD!' : 'MISS') : '';
  feedback.className = `qte-feedback ${q.gradeT > 0 ? q.grade : ''}`;
  feedback.style.opacity = q.gradeT > 0 ? String(clamp(q.gradeT / 0.24, 0, 1)) : '0';
  const APPROACH = 0.85;
  for (let i = 0; i < q.beats.length; i++) {
    const b = q.beats[i];
    const el = prompts[i];
    const until = b.hitAt - q.t;
    if (until > APPROACH || (b.state !== 'pending' && until < -0.26)) {
      el.style.opacity = '0';
      el.style.pointerEvents = 'none';
      continue;
    }
    const k = clamp(until / APPROACH, 0, 1);
    const orbitR = k * 150 + Math.sin(q.t * 5.2 + b.offset) * 10 * k;
    const ang = b.offset + q.t * 1.35;
    const px = cx + Math.cos(ang) * orbitR * 1.35;
    const py = cy + Math.sin(ang) * orbitR * 0.72 - 8;
    el.style.left = `${px}px`;
    el.style.top = `${py}px`;
    el.style.opacity = '1';
    el.style.pointerEvents = 'auto';
    const scale = 0.7 + k * 0.36 + (Math.abs(until) <= 0.1 && b.state === 'pending' ? 0.12 : 0);
    el.style.transform = `translate(-50%, -50%) scale(${scale.toFixed(3)}) rotate(${(Math.sin(q.t * 4 + b.offset) * 6 * k).toFixed(2)}deg)`;
    el.classList.toggle('in-window', b.state === 'pending' && Math.abs(until) <= 0.26);
    el.classList.toggle('sweet', b.state === 'pending' && Math.abs(until) <= 0.1);
    el.classList.toggle('hit-perfect', b.state === 'perfect');
    el.classList.toggle('hit-good', b.state === 'good');
    el.classList.toggle('hit-miss', b.state === 'miss');
  }
}

// ============================================================
// Main loop
// ============================================================
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now;
  clockT += dt;

  if (mode === 'PLAY' && sim) {
    let mx = 0, mz = 0;
    if (keys.has('up')) mz -= 1;
    if (keys.has('down')) mz += 1;
    if (keys.has('left')) mx -= 1;
    if (keys.has('right')) mx += 1;
    sim.update(dt, { mx, mz });
    if (mode === 'PLAY' && sim) {
      saveClock += dt;
      if (saveClock >= 15) {
        saveClock = 0;
        if (sim.state === 'PLAY') {
          game.run = sim.getSnapshot();
          writeGame(profile, game.run);
        }
      }
      if (hintTimer > 0) {
        hintTimer -= dt;
        if (hintTimer <= 0 && hudHint) hudHint.classList.add('out');
      }
    }
  }

  if (attract) {
    attract.world.update(dt);
    attract.world.setProgress(0.08);
  } else if (sim) {
    const pp = sim.propertyProgress ? sim.propertyProgress() : 0.5;
    sim.world.setProgress(mode === 'TITLE' ? 0.08 : 0.08 + 0.92 * clamp(pp, 0, 1));
  }
  const playingNow = mode === 'PLAY';
  if (playingNow !== bodyPlaying) {
    bodyPlaying = playingNow;
    document.body.classList.toggle('playing', playingNow);
  }
  const rampNow = playingNow && !!sim && sim.rampageT > 0;
  if (rampNow !== bodyRampage) {
    bodyRampage = rampNow;
    document.body.classList.toggle('rampage', rampNow);
  }
  updateRat(dt, clockT);
  updateCamera(dt);
  updateQte();
  updateHud(dt);
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
});

window.addEventListener('beforeunload', () => {
  if (sim && profile && (mode === 'PLAY' || mode === 'DRAFT' || mode === 'PAUSE') && sim.state !== 'END') {
    try { writeGame(profile, sim.getSnapshot()); } catch (_) {}
  }
});

// ============================================================
// Boot
// ============================================================
async function boot() {
  game = loadGame();
  profile = game.profile;
  try {
    atlas = await loadAtlas();
  } catch (err) {
    console.error('ST0MP atlas load failed', err);
    document.body.innerHTML = '<div style="padding:40px;font-family:monospace;color:#f2eee6">ST0MP could not load its atlas. Serve the app over HTTP.</div>';
    return;
  }
  if (!atlas.cityById.has(selectedCity)) selectedCity = 'street';
  if (profile.lastCity && atlas.cityById.has(profile.lastCity)) {
    const unlocked = cityUnlocked(profile, atlas.cityOrder, profile.lastCity);
    if (unlocked) selectedCity = profile.lastCity;
  }
  if (game.run && !atlas.cityById.has(game.run.cityId)) game.run = null;
  if (profile.nightMode && !profile.nightUnlocked) profile.nightMode = false;

  initRat();
  buildAttract();
  updateTitleUI();
  titleScreen.classList.remove('hidden');
  requestAnimationFrame(animate);

  window.ST0MP = {
    get mode() { return mode; },
    get sim() { return sim; },
    get profile() { return profile; },
    atlas,
    startCity: (id, map) => startGame(id, false, map || 1),
    hud: () => (sim ? sim.getHud() : null),
    snapshot: () => (sim ? sim.getSnapshot() : null),
    debug: () => ({ mode, world: sim ? sim.world : attract ? attract.world : null, sim, rat: { fpeDoll, ratModel, J: fpeDoll ? fpeDoll.J : null, ratYaw, ratAnim } }),
  };
}

boot();
