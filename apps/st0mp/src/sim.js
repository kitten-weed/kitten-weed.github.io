/*
 * ST0MP simulation: city clock, player abilities, passive civilians, threat tiers,
 * pickups, mutation draft and The General. No DOM here; main.js drives input,
 * rendering and UI through hooks.
 */
import * as THREE from 'three';
import { createCityWorld, ARENA_HALF } from './city.js';
import { attachModel } from '../../shared/polyfork-loader.js';
import { computeStats, growthNeeded, rollDraft, mutationById, rerollCost } from './draft.js';
import { recordAtlas } from './save.js';
import { createBubbleSprite, setBubbleText, pickLine, PANIC_LINES, IDLE_LINES, FAINT_LINES, ALERT_LINES, RELIEF_LINES, FLIRT_LINES, createRatBubbleSprite, setRatBubbleText } from './bubbles.js';
import { getSplatTexture, getPawTexture, SPLAT_COUNT } from './splats.js';

export const MAX_CIVS = 40;
const TIER_NAMES = ['PATROLS', 'ARMOR', 'AIR RAIDS', 'BOMBERS'];
const TAU = Math.PI * 2;

const THREATS = {
  patrol: { name: 'PATROL CRUISER', hp: 30, speed: 2.7, radius: 0.85, stop: 6.0, height: 1.18, air: false },
  halftrack: { name: 'ARMOURED HALF TRACK', hp: 62, speed: 2.05, radius: 0.98, stop: 7.0, height: 1.55, air: false },
  tank: { name: 'MEDIUM TANK', hp: 98, speed: 1.35, radius: 1.12, stop: 9.0, height: 1.72, air: false },
  turret: { name: 'DEFENSE TURRET', hp: 82, speed: 0, radius: 0.9, stop: 0, height: 1.25, air: false },
  helicopter: { name: 'AIR AMBULANCE HELICOPTER', hp: 78, speed: 0, radius: 1.05, stop: 0, height: 1.95, air: true, alt: 3.1 },
  fighter: { name: 'SINGLE ENGINE FIGHTER', hp: 58, speed: 9.6, radius: 1.2, stop: 0, height: 2.15, air: true, alt: 4.3 },
  bomber: { name: 'HEAVY BOMBER', hp: 118, speed: 4.7, radius: 1.7, stop: 0, height: 2.75, air: true, alt: 5.5 },
  boss: { name: 'THE GENERAL', hp: 1050, speed: 0.95, radius: 2.4, stop: 7.6, height: 4.2, air: false, boss: true },
};
const SPAWN_POOLS = {
  1: ['patrol', 'patrol', 'patrol'],
  2: ['halftrack', 'tank', 'turret', 'tank'],
  3: ['helicopter', 'tank', 'helicopter', 'fighter', 'turret'],
  4: ['bomber', 'helicopter', 'fighter', 'halftrack', 'bomber', 'tank'],
};
const TIER_LIMITS = [0, 2, 4, 5, 6];
const SPAWN_DELAY = [0, 10, 8.5, 7.5, 6.5];
// building mount rhythm QTE
const QTE_KEYS = [' ', 'f', 'e'];
const QTE_BEATS = 3;
const QTE_FIRST = 0.95;
const QTE_GAP = 0.66;
const QTE_TAIL = 0.34;
const QTE_PERFECT = 0.1;
const QTE_GOOD = 0.26;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (rng, a, b) => a + rng() * (b - a);

export class St0mpSim {
  constructor({ scene, cityDef, atlas, styles, profile, savedRun = null, nightMode = null, hooks = {}, audio = null, mapNumber = null }) {
    this.scene = scene;
    this.cityDef = cityDef;
    this.mapNumber = Math.max(1, Math.floor(mapNumber || (savedRun && savedRun.mapNumber) || 1));
    this.atlas = atlas;
    this.styles = styles;
    this.profile = profile;
    this.hooks = hooks;
    this.audio = audio;
    this.perks = Array.isArray(profile.perks) ? profile.perks.slice() : [];
    this.cityIndex = atlas.cityOrder.indexOf(cityDef.id);
    this.nightMode = nightMode !== null ? !!nightMode : !!(savedRun && savedRun.nightMode);
    this.maxFurPenalty = this.nightMode ? 3 : 0;

    this.seed = savedRun ? savedRun.seed : ((Date.now() & 0x7fffffff) || 1);
    this.rng = mulberry32(this.seed);

    this.state = 'PLAY';
    this.time = 0;
    this.elapsed = 0;
    this.tier = 0;
    this.property = 0;
    this.goal = 1;
    this.clearPending = false;
    this.clearT = 0;
    this.bossSpawned = false;
    this.spawnTimer = 1.2;
    this.spawnCycle = 0;
    this.snackTimer = 0;
    this.civSpawnTimer = 0;
    this.invuln = 0;
    this.rampageT = 0;
    this.rampage = 0;
    this.cd = { stomp: 0, sweep: 0, roar: 0 };
    this.secondWindUsed = false;
    this.newAtlas = 0;

    this.mutations = savedRun && savedRun.mutations ? { ...savedRun.mutations } : {};
    if (!savedRun && this.perks.includes('quick-start')) {
      const first = rollDraft(this.mutations, 1, this.rng);
      if (first[0]) this.mutations[first[0].id] = 1;
    }
    this.level = savedRun ? savedRun.level : 1;
    this.growth = savedRun ? savedRun.growth : 0;
    this.brain = savedRun ? savedRun.brain : 0;
    this.pendingDrafts = 0;
    this.draftRerolls = 0;
    this.currentDraft = null;

    this.stats = computeStats(this.mutations, this.perks, false);
    this.stats.maxFur = Math.max(4, this.stats.maxFur - this.maxFurPenalty);
    this.fur = savedRun ? Math.min(savedRun.fur, this.stats.maxFur) : this.stats.maxFur;
    if (savedRun) this.rampage = savedRun.rampage || 0;
    this.statsLog = savedRun && savedRun.stats ? { civs: 0, blocks: 0, threats: 0, bossDown: false, ...savedRun.stats } : { civs: 0, blocks: 0, threats: 0, bossDown: false };
    if (savedRun) this.time = Math.max(0, savedRun.time || 0);

    this.ratPos = new THREE.Vector3(0, 0, 7.5);
    this.activeBubbles = 0;
    this.stepDustT = 0;
    this.bumpCd = 0;
    this.ratMount = null;
    this.mountCount = 0;
    this.mountQteId = 0;
    this.mountCd = 0;
    this.ratLift = 0;
    this.ratBubbleT = 0;
    this.ratBubbleDur = 2.6;
    this.ratBubbleCool = 2.2;
    this.ratBubbleText = '';

    // ---------- world + entity roots ----------
    this.world = createCityWorld({ scene, cityDef, atlas, styles, seed: this.seed });
    this.entityRoot = new THREE.Group();
    this.world.root.add(this.entityRoot);
    this._restoreBlocks(savedRun);
    this.goal = Math.max(1, this.world.blocks.reduce((sum, b) => sum + (b.value || 0), 0));
    this.property = this.world.blocks.reduce((sum, b) => sum + (b.destroyed ? (b.value || 0) : 0), 0);

    // big flirty rat speech bubble
    this.ratBubble = createRatBubbleSprite();
    this.entityRoot.add(this.ratBubble);


    // ---------- shared FX resources ----------
    this.geo = {
      blood: new THREE.OctahedronGeometry(0.115, 0),
      brain: new THREE.BoxGeometry(0.15, 0.15, 0.15),
      snack: new THREE.IcosahedronGeometry(0.14, 0),
      bullet: new THREE.SphereGeometry(0.16, 10, 8),
      ring: new THREE.RingGeometry(0.88, 1, 56),
      marker: new THREE.RingGeometry(0.82, 1, 40),
      fill: new THREE.CircleGeometry(1, 32),
      particle: new THREE.BoxGeometry(0.09, 0.09, 0.09),
      shadow: new THREE.CircleGeometry(0.24, 12),
      splat: new THREE.PlaneGeometry(1, 1),
    };
    this.mat = {
      blood: new THREE.MeshBasicMaterial({ color: 0xff4234 }),
      brain: new THREE.MeshBasicMaterial({ color: 0xffcf4a }),
      snack: new THREE.MeshBasicMaterial({ color: 0x7dffb2 }),
      bullet: new THREE.MeshBasicMaterial({ color: 0xffe14a }),
      shadow: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.36, depthWrite: false }),
    };
    this.particleMats = new Map();
    this.pickups = [];
    this.splats = [];
    this.threats = [];
    this.civs = [];
    this.bullets = [];
    this.telegraphs = [];
    this.effects = [];
    this.snacks = [];
    this.snackRespawns = [];
    this.nextThreatId = 1;
    this.boss = null;

    // smash through the intro brick wall on every map start
    if (this.world.smashIntroWall) this.world.smashIntroWall(-1);
    this._burst(0, 0.8, 5.15, 0xd8d2c6, 18, 3.8);
    this._burst(0, 0.5, 5.15, 0xc4553c, 10, 3.0);
    this.hooks.onShake && this.hooks.onShake(0.5);
    this.audio && this.audio.play('collapse');

    this._rollCivPool();
    this._spawnInitialCivilians();
    this._spawnInitialSnacks();
    this._refreshStats();
    if (this.fur > this.stats.maxFur) this.fur = this.stats.maxFur;

    this._onTier(1);
  }

  // =========================================================
  // Setup helpers
  // =========================================================
  _restoreBlocks(savedRun) {
    const blocks = this.world.blocks;
    if (savedRun && Array.isArray(savedRun.blocks) && savedRun.blocks.length === blocks.length) {
      for (let i = 0; i < blocks.length; i++) {
        const s = savedRun.blocks[i];
        if (!s) continue;
        const b = blocks[i];
        b.maxHp = s.maxHp || b.maxHp;
        b.hp = clamp(s.hp, 0, b.maxHp);
        if (s.destroyed) {
          b.destroyed = true;
          b.hp = 0;
          b.collapseT = 0.999;
        }
      }
      this.world.update(1);
    }
  }

  _rollCivPool() {
    this.civPool = [];
    const defs = this.cityDef.civs || [];
    if (!defs.length) return;
    for (let i = 0; i < MAX_CIVS; i++) this.civPool.push(defs[i % defs.length]);
  }

  _resolveBlockCollision(pos, radius) {
    let hit = null;
    for (let pass = 0; pass < 2; pass++) {
      for (const b of this.world.blocks) {
        if (b.destroyed) continue;
        let dx = pos.x - b.x, dz = pos.z - b.z;
        const rr = b.radius + radius;
        let d = Math.hypot(dx, dz);
        if (d < rr) {
          if (d < 0.001) { dx = 0; dz = 1; d = 1; }
          const push = rr - d;
          pos.x += (dx / d) * push;
          pos.z += (dz / d) * push;
          if (!hit) hit = { b };
        }
      }
    }
    return hit;
  }

  _hitsBlock(x, z, pad = 0.2) {
    for (const b of this.world.blocks) {
      if (b.destroyed) continue;
      if (Math.hypot(x - b.x, z - b.z) < b.radius + pad) return b;
    }
    return null;
  }

  _freeSpot(awayFromRat = 2.4, minCiv = 0.9) {
    for (let tries = 0; tries < 140; tries++) {
      const x = rand(this.rng, -17.0, 17.0);
      const z = rand(this.rng, -16.5, 16.5);
      if (Math.hypot(x - this.ratPos.x, z - this.ratPos.z) < awayFromRat) continue;
      if (this._hitsBlock(x, z, 0.62)) continue;
      if (this.civs.some((c) => Math.hypot(x - c.pos.x, z - c.pos.z) < minCiv)) continue;
      return { x, z };
    }
    return { x: rand(this.rng, -1.1, 1.1), z: rand(this.rng, -15, 14) };
  }

  _spawnInitialCivilians() {
    for (let i = 0; i < MAX_CIVS; i++) {
      const spot = this._freeSpot(2.6, 0.5);
      this._spawnCivilian(spot.x, spot.z);
    }
  }

  _spawnCivilian(x, z) {
    if (!this.civPool.length) return;
    for (let attempts = 0; attempts < 5; attempts++) {
      const data = this.civPool[Math.floor(this.rng() * this.civPool.length)];
      const group = new THREE.Group();
      const px = x !== undefined ? x : rand(this.rng, -17, 17);
      const pz = z !== undefined ? z : rand(this.rng, -17, 17);
      group.position.set(px, 0, pz);
      group.rotation.y = rand(this.rng, 0, TAU);
      this.entityRoot.add(group);
      const shadow = new THREE.Mesh(this.geo.shadow, this.mat.shadow);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.022;
      group.add(shadow);
      const slot = new THREE.Group();
      group.add(slot);
      const height = rand(this.rng, 0.36, 0.48);
      const style = this.styles.civ;
      attachModel(slot, data.slug, {
        styleKey: style.key, style: style.style, height, castShadow: false,
        buildFallback: () => this._fallbackFigure(style, height),
      });
      const bubble = createBubbleSprite();
      bubble.position.set(0, height + 0.34, 0);
      group.add(bubble);
      const angle = rand(this.rng, 0, TAU);
      const yaw0 = rand(this.rng, 0, TAU);
      this.civs.push({
        group, slot, shadow, bubble, slug: data.slug, pos: new THREE.Vector3(px, 0, pz),
        dir: new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle)),
        yaw: yaw0, heading: yaw0, state: 'walk', timer: rand(this.rng, 0.8, 3.2),
        stateT: 0, stateDur: 1, pendingAlert: -1, calmT: 0, dangerCache: null,
        speed: rand(this.rng, 1.0, 1.75), fleeSpeed: rand(this.rng, 3.4, 4.25),
        senseR: rand(this.rng, 5.2, 6.8), turnBias: this.rng() < 0.5 ? 1 : -1,
        lookT: rand(this.rng, 0.6, 1.6), lookBack: 0, stumbleT: 0, sprintT: 0, freezeCd: 0,
        faint: 0, squish: 0, launch: null, height, bob: rand(this.rng, 0, TAU), runPhase: rand(this.rng, 0, TAU),
        bubbleT: 0, bubbleDur: 2, bubbleCool: rand(this.rng, 0.25, 1.8), bubbleText: '',
      });
      return;
    }
  }

  _fallbackFigure(style, height) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.33, height * 0.72, 6), style.material);
    body.position.y = height * 0.36; g.add(body);
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(height * 0.22, 0), style.material);
    head.position.y = height * 0.86; g.add(head);
    return g;
  }

  _fallbackThreat(style, def) {
    const g = new THREE.Group();
    const h = Math.min(def.height, 1.4);
    const body = new THREE.Mesh(new THREE.BoxGeometry(def.radius * 1.3, h * 0.46, def.radius * 1.8), style.material);
    body.position.y = h * 0.3; g.add(body);
    const top = new THREE.Mesh(new THREE.BoxGeometry(def.radius * 0.8, h * 0.28, def.radius * 0.9), style.material);
    top.position.y = h * 0.62; g.add(top);
    if (def.air) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(def.height * 1.5, 0.05, 0.22), style.material);
      wing.position.y = h * 0.42; g.add(wing);
    }
    return g;
  }

  _spawnInitialSnacks() {
    for (let i = 0; i < 5; i++) {
      const spot = this._freeSpot(4.0, 0.9);
      this._spawnSnack(spot.x, spot.z);
    }
  }

  _spawnSnack(x, z) {
    if (this.nightMode) return;
    if (this.snacks.length >= 6) return;
    const mesh = new THREE.Mesh(this.geo.snack, this.mat.snack);
    mesh.position.set(x, 0.3, z);
    this.entityRoot.add(mesh);
    this.snacks.push({ mesh, x, z, amount: this.rng() < 0.45 ? 2 : 1, phase: rand(this.rng, 0, TAU) });
  }

  // =========================================================
  // Stats and draft
  // =========================================================
  _refreshStats() {
    const wasRamp = this.rampageT > 0;
    this.stats = computeStats(this.mutations, this.perks, wasRamp);
    this.stats.maxFur = Math.max(4, this.stats.maxFur - this.maxFurPenalty);
    if (this.fur > this.stats.maxFur) this.fur = this.stats.maxFur;
  }

  propertyProgress() {
    return clamp(this.property / Math.max(1, this.goal), 0, 1);
  }

  _tierFor() {
    const p = this.propertyProgress();
    let t = 1 + Math.floor((this.mapNumber - 1) / 2);
    if (p >= 0.4) t++;
    if (p >= 0.7) t++;
    if (p >= 0.88) t++;
    return clamp(t, 1, 4);
  }

  _gainGrowth(amount) {
    this.growth += amount;
    let leveled = false;
    while (this.growth >= growthNeeded(this.level)) {
      this.growth -= growthNeeded(this.level);
      this.level++;
      this.pendingDrafts++;
      leveled = true;
    }
    if (leveled && this.state === 'PLAY') this._openDraft();
  }

  _openDraft() {
    this.state = 'DRAFT';
    this.draftRerolls = 0;
    this.currentDraft = rollDraft(this.mutations, 3, this.rng);
    this.audio && this.audio.play('levelup');
    this.hooks.onDraft && this.hooks.onDraft({
      level: this.level, cards: this.currentDraft, rerollCost: rerollCost(0),
      brain: this.brain, mutations: this.mutations,
    });
  }

  _emitDraft() {
    this.hooks.onDraft && this.hooks.onDraft({
      level: this.level, cards: this.currentDraft, rerollCost: rerollCost(this.draftRerolls),
      brain: this.brain, mutations: this.mutations,
    });
  }

  chooseMutation(id) {
    if (this.state !== 'DRAFT') return false;
    const m = mutationById(id);
    if (!m || !this.currentDraft.some((c) => c.id === id)) return false;
    if ((this.mutations[id] || 0) >= m.max) return false;
    this.mutations[id] = (this.mutations[id] || 0) + 1;
    this._refreshStats();
    if (id === 'thick-hide') this.fur = Math.min(this.stats.maxFur, this.fur + 1);
    this.audio && this.audio.play('draft');
    this.pendingDrafts = Math.max(0, this.pendingDrafts - 1);
    this._afterDraft();
    return true;
  }

  rerollDraft() {
    if (this.state !== 'DRAFT') return false;
    const cost = rerollCost(this.draftRerolls);
    if (this.brain < cost) return false;
    this.brain -= cost;
    this.draftRerolls++;
    this.currentDraft = rollDraft(this.mutations, 3, this.rng);
    this.audio && this.audio.play('click');
    this._emitDraft();
    return true;
  }

  skipDraft() {
    if (this.state !== 'DRAFT') return false;
    this.brain += 5;
    this.pendingDrafts = Math.max(0, this.pendingDrafts - 1);
    this.audio && this.audio.play('skip');
    this._afterDraft();
    return true;
  }

  _afterDraft() {
    if (this.pendingDrafts > 0) {
      this._openDraft();
      return;
    }
    this.currentDraft = null;
    this.state = 'PLAY';
    this._refreshStats();
    this.hooks.onDraftEnd && this.hooks.onDraftEnd();
  }

  // =========================================================
  // Abilities
  // =========================================================
  tryStomp() {
    if (this.state !== 'PLAY' || this.cd.stomp > 0) return false;
    const s = this.stats;
    this.cd.stomp = s.stompCd;
    const x = this.ratPos.x, z = this.ratPos.z;
    const r = s.stompRadius;
    this.audio && this.audio.play('stomp');
    this.hooks.onStomp && this.hooks.onStomp();
    this.hooks.onShake && this.hooks.onShake(0.55);
    this._ring(x, z, 0.4, r * 1.05, 0.42, 0xff5a48);
    this._burst(x, 0.25, z, 0xfff0d8, 10, 3.2);
    this._addPaw(x, z, this.moveDir || 0);

    for (const b of this.world.blocks) {
      if (b.destroyed) continue;
      if (Math.hypot(b.x - x, b.z - z) <= r + b.radius) {
        this._damageBlock(b, s.stompDmg * s.blockDmg, 'stomp');
      }
    }
    for (const t of this.threats.slice()) {
      if (t.dead) continue;
      const d = Math.hypot(t.pos.x - x, t.pos.z - z);
      if (!t.air && d <= r + t.radius) this._damageThreat(t, s.stompDmg * 1.05, 'stomp');
    }
    if (s.shockwave > 0) {
      this._ring(x, z, r * 0.75, r * 1.3, 0.34, 0xffcf4a);
      for (const t of this.threats.slice()) {
        if (t.dead) continue;
        const d = Math.hypot(t.pos.x - x, t.pos.z - z);
        if (!t.air && d <= (r + 0.8) + t.radius) this._damageThreat(t, s.stompDmg * 0.2 * s.shockwave, 'shockwave');
      }
    }
    this._stompCivilians(x, z, r, 5.6, 1, 1, Math.max(1.3, r * 0.44));
    this._scareBubbles(x, z, r * 2.4, PANIC_LINES, 0.72);
    this._tryMount(x, z, r);
    return true;
  }

  trySweep() {
    if (this.state !== 'PLAY' || this.cd.sweep > 0) return false;
    const s = this.stats;
    this.cd.sweep = s.sweepCd;
    const x = this.ratPos.x, z = this.ratPos.z;
    const r = s.sweepRadius;
    this.audio && this.audio.play('sweep');
    this.hooks.onSweep && this.hooks.onSweep();
    this.hooks.onShake && this.hooks.onShake(0.32);
    this._ring(x, z, r * 0.35, r * 1.04, 0.38, 0xffcf4a);
    this._ring(x, z, r * 0.75, r * 1.18, 0.5, 0xff4636);

    for (const b of this.world.blocks) {
      if (b.destroyed) continue;
      if (Math.hypot(b.x - x, b.z - z) <= r + b.radius) {
        this._damageBlock(b, s.sweepDmg * s.blockDmg, 'sweep');
      }
    }
    for (const t of this.threats.slice()) {
      if (t.dead) continue;
      const d = Math.hypot(t.pos.x - x, t.pos.z - z);
      if (!t.air && d <= r + t.radius) this._damageThreat(t, s.sweepDmg, 'sweep');
      else if (t.air && d <= r + t.radius * 0.7 && t.pos.y <= s.sweepAirHeight) {
        this._damageThreat(t, s.sweepDmg * 1.1, 'sweep');
      }
    }
    this._stompCivilians(x, z, r, 3.2, 1, 0.55);
    this._scareBubbles(x, z, r * 1.55, PANIC_LINES, 0.5);
    this._tryMount(x, z, r);
    return true;
  }

  tryRoar() {
    if (this.state !== 'PLAY' || this.cd.roar > 0) return false;
    const s = this.stats;
    this.cd.roar = s.roarCd;
    const x = this.ratPos.x, z = this.ratPos.z;
    const r = s.roarRadius;
    this.audio && this.audio.play('roar');
    this.hooks.onRoar && this.hooks.onRoar();
    this.hooks.onShake && this.hooks.onShake(0.8);
    this._ring(x, z, 0.8, r * 1.05, 0.62, 0xfff1e0);
    this._ring(x, z, 1.2, r * 1.28, 0.82, 0xff4033);
    this._burst(x, 1.2, z, 0xff5a48, 16, 5.0);

    for (const b of this.world.blocks) {
      if (b.destroyed) continue;
      if (Math.hypot(b.x - x, b.z - z) <= r + b.radius) this._damageBlock(b, s.roarBlockDmg, 'roar');
    }
    for (const t of this.threats.slice()) {
      if (t.dead) continue;
      const d = Math.hypot(t.pos.x - x, t.pos.z - z);
      if (d <= r + t.radius * 0.5) {
        const stun = t.type === 'boss' ? Math.min(1.2, s.roarStun * 0.32) : s.roarStun;
        t.stun = Math.max(t.stun, stun);
        this._damageThreat(t, t.type === 'boss' ? 14 : 16, 'roar');
      }
    }
    // roar clears incoming shells and makes the crowd faint
    for (const b of this.bullets) {
      if (Math.hypot(b.mesh.position.x - x, b.mesh.position.z - z) <= r) b.dead = true;
    }
    for (const c of this.civs) {
      if (c.launch || c.squish > 0) continue;
      if (Math.hypot(c.pos.x - x, c.pos.z - z) <= r) {
        c.faint = Math.max(c.faint, 2.6);
        c.state = 'faint';
        this._showBubble(c, pickLine(this.rng, FAINT_LINES, c.bubbleText), 1.5, true);
      }
    }
    this._scareBubbles(x, z, r * 1.7, PANIC_LINES, 0.35);
    return true;
  }

  // =========================================================
  // Building mount: straddle/ride or smack a nearby block.
  // Each mount is a small rhythm QTE: key prompts hover in around
  // the block, press them on the beat for a damage bonus, and a
  // perfect beat sends a big blast through the block and its neighbours.
  // =========================================================
  _tryMount(x, z, range) {
    if (this.ratMount || this.mountCd > 0) return;
    const reach = Math.min(range, 1.5);
    let best = null, bestD = 1e9;
    for (const b of this.world.blocks) {
      if (b.destroyed || b.collapseT > 0) continue;
      const d = Math.hypot(b.x - x, b.z - z) - b.radius;
      if (d <= reach && d < bestD) { bestD = d; best = b; }
    }
    if (!best) return;
    const mode = this.mountCount % 2 === 0 ? 'ride' : 'smack';
    this.mountCount++;
    const yaw = Math.atan2(best.x - x, best.z - z);
    const beats = [];
    let prevKey = '';
    for (let i = 0; i < QTE_BEATS; i++) {
      let key = QTE_KEYS[Math.floor(this.rng() * QTE_KEYS.length)];
      if (key === prevKey) key = QTE_KEYS[(QTE_KEYS.indexOf(key) + 1) % QTE_KEYS.length];
      prevKey = key;
      beats.push({
        key,
        hitAt: QTE_FIRST + i * QTE_GAP,
        state: 'pending',
        offset: (this.mountCount * 1.7 + i * 2.15) % TAU,
      });
    }
    const last = QTE_FIRST + (QTE_BEATS - 1) * QTE_GAP;
    this.mountQteId++;
    this.ratMount = {
      id: this.mountQteId, block: best, mode, t: 0, yaw, beats,
      dur: last + QTE_TAIL, grade: '', gradeKey: '', gradeT: 0,
      perfects: 0, goods: 0, misses: 0,
    };
    if (this.ratBubbleT <= 0.2) this._showRatBubble(pickLine(this.rng, FLIRT_LINES, this.ratBubbleText), 2.6);
  }

  // Player pressed a key during a mount QTE. Returns true when the press is used.
  qtePress(rawKey) {
    if (!this.ratMount || this.state !== 'PLAY') return false;
    const m = this.ratMount;
    const key = (rawKey === ' ' || rawKey === 'spacebar' || rawKey === 'space') ? ' ' : String(rawKey || '').toLowerCase();
    let beat = null;
    for (const b of m.beats) {
      if (b.state !== 'pending') continue;
      if (m.t <= b.hitAt + QTE_GOOD) { beat = b; break; }
    }
    if (!beat) return false;
    if (beat.key !== key) {
      // mashing a wrong key inside the window costs the beat
      if (m.t >= beat.hitAt - QTE_GOOD) { this._resolveQteBeat(beat, 'miss'); return true; }
      return false;
    }
    const d = Math.abs(m.t - beat.hitAt);
    const grade = d <= QTE_PERFECT ? 'perfect' : d <= QTE_GOOD ? 'good' : 'miss';
    this._resolveQteBeat(beat, grade);
    return true;
  }

  _resolveQteBeat(beat, grade) {
    if (beat.state !== 'pending') return;
    const m = this.ratMount;
    if (!m) return;
    beat.state = grade;
    m.grade = grade; m.gradeKey = beat.key; m.gradeT = 0.62;
    if (grade === 'perfect') m.perfects++;
    else if (grade === 'good') m.goods++;
    else m.misses++;
    const b = m.block;
    if (!b || b.destroyed) return;
    const mult = grade === 'perfect' ? 2.6 : grade === 'good' ? 1.6 : 1;
    const base = (m.mode === 'ride' ? 10 : 14) * this.stats.blockDmg;
    this._damageBlock(b, base * mult, m.mode === 'ride' ? 'ride' : 'smack');
    this.world.nudgeBlock && this.world.nudgeBlock(b, this.ratPos.x, this.ratPos.z, grade === 'perfect' ? 0.85 : grade === 'good' ? 0.55 : 0.3);
    this._burst(b.x + rand(this.rng, -0.5, 0.5), b.height * 0.6, b.z + rand(this.rng, -0.5, 0.5), grade === 'perfect' ? 0xffe27a : 0xd8d2c6, grade === 'perfect' ? 16 : 5, grade === 'perfect' ? 5.5 : 2.2);
    this.audio && this.audio.play(grade === 'perfect' ? 'explode' : m.mode === 'ride' ? 'stomp' : 'sweep', { pitch: rand(this.rng, 0.85, 1.15) });
    if (grade === 'perfect') {
      this._qteBlast(b);
    } else {
      this.hooks.onShake && this.hooks.onShake(grade === 'good' ? 0.36 : 0.2);
    }
    if (m.mode === 'smack' || grade !== 'miss') this._scareBubbles(b.x, b.z, 4.0, PANIC_LINES, 0.5);
  }

  _qteBlast(b) {
    const x = b.x, z = b.z;
    this.audio && this.audio.play('explode', { pitch: 1.2 });
    this.hooks.onShake && this.hooks.onShake(1.05);
    this._ring(x, z, 0.8, 5.8, 0.72, 0xffcf4a);
    this._ring(x, z, 0.4, 4.2, 0.5, 0xff5a48);
    this._ring(x, z, 0.2, 2.6, 0.36, 0xfff1e0);
    this._burst(x, Math.min(2.4, b.height * 0.55), z, 0xffe27a, 30, 8.0);
    this._burst(x, 0.5, z, 0xff5a48, 18, 6.2);
    this._burst(x, 0.2, z, 0xfff1e0, 12, 4.4);
    const radius = 4.2;
    for (const nb of this.world.blocks) {
      if (nb === b || nb.destroyed) continue;
      if (Math.hypot(nb.x - x, nb.z - z) <= radius + nb.radius) {
        this._damageBlock(nb, 14 * this.stats.blockDmg, 'blast');
      }
    }
    for (const t of this.threats.slice()) {
      if (t.dead) continue;
      if (Math.hypot(t.pos.x - x, t.pos.z - z) <= radius + t.radius) this._damageThreat(t, 22, 'blast');
    }
    this._stompCivilians(x, z, radius, 7.2, 2, 0.8, 1.1);
    this._scareBubbles(x, z, radius * 1.6, PANIC_LINES, 0.75);
  }

  // Snapshot of the active mount QTE for the DOM overlay in main.js.
  getQte() {
    const m = this.ratMount;
    if (!m) return null;
    const b = m.block;
    return {
      id: m.id, mode: m.mode, t: m.t, dur: m.dur,
      grade: m.grade, gradeKey: m.gradeKey, gradeT: m.gradeT,
      perfects: m.perfects, goods: m.goods, misses: m.misses,
      block: { x: b.x, z: b.z, height: b.height, radius: b.radius },
      beats: m.beats.map((be) => ({ key: be.key, hitAt: be.hitAt, state: be.state, offset: be.offset })),
    };
  }

  _updateMount(dt) {
    const m = this.ratMount;
    if (!m) {
      this.mountCd = Math.max(0, this.mountCd - dt);
      this.ratLift = Math.max(0, this.ratLift - dt * 3.2);
      return;
    }
    const b = m.block;
    if (b.destroyed || b.collapseT > 0) { this.ratMount = null; this.mountCd = 2.2; return; }
    m.t += dt;
    if (m.gradeT > 0) m.gradeT = Math.max(0, m.gradeT - dt);
    const lift = m.mode === 'ride' ? b.height * 0.78 : 0;
    this.ratLift = THREE.MathUtils.lerp(this.ratLift, lift, Math.min(1, dt * 7));
    if (m.mode === 'ride') {
      this.ratPos.x = THREE.MathUtils.lerp(this.ratPos.x, b.x, Math.min(1, dt * 6));
      this.ratPos.z = THREE.MathUtils.lerp(this.ratPos.z, b.z, Math.min(1, dt * 6));
    } else {
      const px = b.x - Math.sin(m.yaw) * (b.radius + 0.75);
      const pz = b.z - Math.cos(m.yaw) * (b.radius + 0.75);
      this.ratPos.x = THREE.MathUtils.lerp(this.ratPos.x, px, Math.min(1, dt * 6));
      this.ratPos.z = THREE.MathUtils.lerp(this.ratPos.z, pz, Math.min(1, dt * 6));
    }
    this.moveDir = m.yaw;
    // an unpressed beat past its window is a miss
    for (const beat of m.beats) {
      if (beat.state === 'pending' && m.t > beat.hitAt + QTE_GOOD) this._resolveQteBeat(beat, 'miss');
    }
    if (this.ratMount === m && m.t >= m.dur) {
      this.ratMount = null;
      this.mountCd = 2.4;
      if (m.mode === 'ride') this.hooks.onShake && this.hooks.onShake(0.3);
    }
  }

  _showRatBubble(text, dur = 2.6) {
    if (!this.ratBubble || !text) return;
    setRatBubbleText(this.ratBubble, text);
    this.ratBubbleText = text;
    this.ratBubbleDur = Math.max(1.0, dur);
    this.ratBubbleT = this.ratBubbleDur;
    this.ratBubble.visible = true;
    this.ratBubble.material.opacity = 0;
  }

  _updateRatBubble(dt) {
    const s = this.ratBubble;
    if (!s) return;
    if (this.ratBubbleT > 0) {
      this.ratBubbleT -= dt;
      const k = clamp(1 - this.ratBubbleT / this.ratBubbleDur, 0, 1);
      const fadeIn = Math.min(1, k * 8);
      const fadeOut = Math.min(1, this.ratBubbleT * 3.5);
      const pop = 1 + Math.sin(Math.min(1, k * 4) * Math.PI) * 0.14;
      const w = s.userData.bubbleW || 3.0;
      const h = s.userData.bubbleH || 0.75;
      s.material.opacity = Math.max(0, Math.min(1, fadeIn * fadeOut));
      s.scale.set(w * pop, h * pop, 1);
      s.position.set(this.ratPos.x, this.ratLift + 3.35 + Math.sin(this.elapsed * 4.5) * 0.04 + (1 - fadeIn) * 0.12, this.ratPos.z);
      if (this.ratBubbleT <= 0) {
        s.visible = false;
        this.ratBubbleT = 0;
        this.ratBubbleCool = rand(this.rng, 6.0, 9.0);
      }
    } else {
      this.ratBubbleCool -= dt;
      if (this.ratBubbleCool <= 0 && this.state === 'PLAY') {
        let near = 0;
        for (const c of this.civs) {
          if (c.launch || c.squish > 0) continue;
          if (Math.hypot(c.pos.x - this.ratPos.x, c.pos.z - this.ratPos.z) < 7.5) near++;
        }
        if (near > 0) this._showRatBubble(pickLine(this.rng, FLIRT_LINES, this.ratBubbleText), rand(this.rng, 2.2, 3.0));
        this.ratBubbleCool = rand(this.rng, 6.0, 9.0);
      }
    }
  }

  tryRampage() {
    if (this.state !== 'PLAY' || this.rampageT > 0 || this.rampage < 99.5) return false;
    this.rampage = 0;
    this.rampageT = this.stats.rampageDuration;
    this._refreshStats();
    this.audio && this.audio.play('rampage');
    this.hooks.onRampage && this.hooks.onRampage(true);
    this.hooks.onBanner && this.hooks.onBanner('RAMPAGE', 'EIGHT SECONDS OF BAD NEWS', 'red');
    this.hooks.onShake && this.hooks.onShake(0.9);
    this._ring(this.ratPos.x, this.ratPos.z, 1, 8, 0.8, 0xff3023);
    this._scareBubbles(this.ratPos.x, this.ratPos.z, 16, PANIC_LINES, 0.35);
    return true;
  }

  _stompCivilians(x, z, r, launchSpeed, bloodBase, chance = 1, squishR = 0) {
    for (const c of this.civs) {
      if (c.launch || c.squish > 0 || c.faint > 0) continue;
      const d = Math.hypot(c.pos.x - x, c.pos.z - z);
      if (d > r) continue;
      if (chance < 1 && this.rng() > chance) continue;
      if (d <= squishR) { this._squishCivilian(c); continue; }
      this._launchCivilian(c, x, z, launchSpeed, bloodBase);
    }
  }

  _squishCivilian(c) {
    if (!c || c.launch || c.squish > 0 || c.faint > 0) return;
    this._hideBubble(c);
    c.squish = 1.1;
    c.state = 'squish';
    c.shadow.visible = false;
    this._addSplat(c.pos.x, c.pos.z, rand(this.rng, 0.74, 1.04));
    this._burst(c.pos.x, 0.14, c.pos.z, 0xffefcf, 5, 1.6);
    this._burst(c.pos.x, 0.1, c.pos.z, 0xff5a48, 3, 1.2);
    this.statsLog.civs++;
    const s = this.stats;
    const count = Math.round(2.2 * s.bloodMult * (this.rng() < 0.35 ? 2 : 1));
    for (let i = 0; i < Math.max(2, count); i++) {
      this._spawnPickup('blood', c.pos.x + rand(this.rng, -0.22, 0.22), 0.5, c.pos.z + rand(this.rng, -0.22, 0.22));
    }
    this._discover(c.slug);
    this.rampage = Math.min(100, this.rampage + 1.0 * s.rampageFill);
    this.audio && this.audio.play('pop', { pitch: rand(this.rng, 0.7, 1.1) });
    this.hooks.onSquish && this.hooks.onSquish();
  }

  _launchCivilian(c, fromX, fromZ, speed, bloodBase) {
    this._hideBubble(c);
    const a = Math.atan2(c.pos.x - fromX, c.pos.z - fromZ);
    const h = rand(this.rng, 0.75, 1.25);
    c.launch = {
      vx: Math.sin(a) * speed * h,
      vz: Math.cos(a) * speed * h,
      vy: rand(this.rng, 4.0, 5.6),
      spinX: rand(this.rng, -7, 7), spinZ: rand(this.rng, -7, 7), yawSpin: rand(this.rng, -6, 6),
    };
    c.y = 0; c.faint = 0; c.shadow.visible = false;
    this.statsLog.civs++;
    const s = this.stats;
    const count = Math.round(bloodBase * s.bloodMult * (this.rng() < 0.35 ? 2 : 1));
    for (let i = 0; i < Math.max(1, count); i++) {
      this._spawnPickup('blood', c.pos.x + rand(this.rng, -0.25, 0.25), 0.55, c.pos.z + rand(this.rng, -0.25, 0.25));
    }
    if (this._discover(c.slug)) { /* atlas tick */ }
    this.rampage = Math.min(100, this.rampage + 0.85 * s.rampageFill);
    this.audio && this.audio.play('pop', { pitch: rand(this.rng, 0.85, 1.3) });
  }

  // =========================================================
  // Damage, pickups, atlas
  // =========================================================
  _discover(slug) {
    if (!slug) return false;
    if (recordAtlas(this.profile, slug)) {
      this.newAtlas++;
      this.hooks.onDiscover && this.hooks.onDiscover(this.newAtlas);
      return true;
    }
    return false;
  }

  // =========================================================
  // Civilian speech bubbles
  // =========================================================
  _showBubble(c, text, dur, force = false) {
    if (!c || !c.bubble || !text) return false;
    if (c.bubbleT > 0.3 && !force) return false;
    if (c.bubbleT <= 0) {
      if (this.activeBubbles >= 22) return false;
      this.activeBubbles++;
    }
    setBubbleText(c.bubble, text);
    c.bubbleText = text;
    c.bubbleDur = Math.max(0.6, dur);
    c.bubbleT = c.bubbleDur;
    c.bubble.visible = true;
    c.bubble.material.opacity = 0;
    return true;
  }

  _hideBubble(c) {
    if (!c || !c.bubble) return;
    if (c.bubbleT > 0) this.activeBubbles = Math.max(0, this.activeBubbles - 1);
    c.bubbleT = 0;
    c.bubble.visible = false;
  }

  _scareBubbles(x, z, r, lines, chance = 0.6) {
    for (const c of this.civs) {
      if (c.launch || c.squish > 0) continue;
      const d = Math.hypot(c.pos.x - x, c.pos.z - z);
      if (d > r) continue;
      const near = 1 - d / Math.max(0.01, r);
      if (this.rng() < 0.35 + near * 0.5) this._panicCivilian(c, 0.04 + (d / r) * 0.38);
      if (this.rng() > chance) continue;
      this._showBubble(c, pickLine(this.rng, lines || PANIC_LINES, c.bubbleText), rand(this.rng, 1.4, 2.4), true);
    }
  }

  _panicCivilian(c, delay = 0.1) {
    if (!c || c.launch || c.squish > 0 || c.faint > 0) return;
    if (c.state === 'flee' || c.state === 'alert' || c.state === 'freeze') return;
    const d = delay <= 0 ? 0.01 : delay;
    if (c.pendingAlert < 0 || d < c.pendingAlert) c.pendingAlert = d;
  }

  _startleCivilian(c) {
    if (!c || c.launch || c.squish > 0 || c.faint > 0) return;
    if (c.state === 'flee' || c.state === 'alert' || c.state === 'freeze') return;
    c.state = 'alert';
    c.stateDur = rand(this.rng, 0.28, 0.42);
    c.stateT = c.stateDur;
    c.pendingAlert = -1;
    if (c.bubbleT <= 0) this._showBubble(c, pickLine(this.rng, ALERT_LINES, c.bubbleText), rand(this.rng, 0.8, 1.2), true);
    this._burst(c.pos.x, 0.06, c.pos.z, 0xfff0d8, 2, 0.8);
  }

  _damageBlock(b, dmg, source) {
    if (b.destroyed) return;
    this.world.hitBlock && this.world.hitBlock(b, dmg, this.ratPos.x, this.ratPos.z);
    // shockwave: neighbours wobble too, and nearby people scream
    for (const nb of this.world.blocks) {
      if (nb === b || nb.destroyed) continue;
      if (Math.hypot(nb.x - b.x, nb.z - b.z) < 4.2) {
        this.world.nudgeBlock && this.world.nudgeBlock(nb, b.x, b.z, 0.16);
      }
    }
    if (this.rng() < 0.5) this._scareBubbles(b.x, b.z, 3.4, PANIC_LINES, 0.55);
    b.hp -= dmg;
    // small gold chips on every hit
    if (this.rng() < 0.5) this._spawnPickup('brain', b.x + rand(this.rng, -0.9, 0.9), rand(this.rng, 0.6, b.height * 0.7), b.z + rand(this.rng, -0.9, 0.9), { pop: true });
    this._burst(b.x + rand(this.rng, -0.8, 0.8), Math.min(1.8, b.height * 0.45), b.z + rand(this.rng, -0.8, 0.8), source === 'roar' ? 0xffe6c8 : 0xd8d2c6, 3, 2.4);
    if (b.hp <= 0) {
      b.hp = 0;
      b.destroyed = true;
      b.collapseT = 0.0001;
      this.statsLog.blocks++;
      this.rampage = Math.min(100, this.rampage + 12 * this.stats.rampageFill);
      this.audio && this.audio.play('collapse');
      this.hooks.onShake && this.hooks.onShake(0.82);
      this._burst(b.x, 0.7, b.z, 0xd8d2c6, 22, 4.8);
      this._burst(b.x, Math.min(2.2, b.height * 0.5), b.z, 0xffe2c4, 10, 3.4);
      this._ring(b.x, b.z, 0.6, 3.6, 0.65, 0xffcf4a);
      this._scareBubbles(b.x, b.z, 4.6, PANIC_LINES, 0.65);
      // collapse shockwave rocks the surrounding blocks
      for (const nb of this.world.blocks) {
        if (nb === b || nb.destroyed) continue;
        if (Math.hypot(nb.x - b.x, nb.z - b.z) < 4.8) {
          this.world.nudgeBlock && this.world.nudgeBlock(nb, b.x, b.z, 0.34);
        }
      }
      const n = Math.max(2, Math.round(rand(this.rng, 4, 7) * this.stats.brainMult));
      for (let i = 0; i < n; i++) this._spawnPickup('brain', b.x + rand(this.rng, -0.8, 0.8), rand(this.rng, 0.8, 1.9), b.z + rand(this.rng, -0.8, 0.8));
      this._discover(b.slug);
      this.property = Math.min(this.goal, this.property + (b.value || 0));
      this._maybeClear();
    }
  }

  _maybeClear() {
    if (this.clearPending || this.state !== 'PLAY') return;
    if (this.property < this.goal) return;
    if (this.boss && !this.boss.dead) return;
    this.clearPending = true;
    this.clearT = 1.15;
  }

  _damageThreat(t, dmg, source) {
    if (t.dead) return;
    t.hp -= dmg;
    t.hitFlash = 0.12;
    if (t.hp <= 0) this._killThreat(t);
  }

  _killThreat(t) {
    if (t.dead) return;
    t.dead = true;
    this.entityRoot.remove(t.group);
    const s = this.stats;
    this.statsLog.threats++;
    this.rampage = Math.min(100, this.rampage + (t.type === 'boss' ? 0 : 7 * s.rampageFill));
    this.audio && this.audio.play('explode', { boss: t.type === 'boss' });
    this.hooks.onShake && this.hooks.onShake(t.type === 'boss' ? 1.3 : 0.45);
    this._burst(t.pos.x, t.pos.y + 0.5, t.pos.z, 0xff5a48, t.type === 'boss' ? 34 : 14, t.type === 'boss' ? 8 : 4.5);
    this._ring(t.pos.x, t.pos.z, 0.5, t.type === 'boss' ? 7 : 2.8, 0.55, 0xffcf4a);
    const n = t.type === 'boss' ? 16 : Math.max(2, Math.round(rand(this.rng, 3, 5) * s.brainMult));
    for (let i = 0; i < n; i++) this._spawnPickup('brain', t.pos.x + rand(this.rng, -0.7, 0.7), Math.max(0.5, t.pos.y + 0.5), t.pos.z + rand(this.rng, -0.7, 0.7));
    this._discover(t.slug);
    if (t.type === 'boss') {
      this.boss = null;
      this.statsLog.bossDown = true;
      this.hooks.onBossEnd && this.hooks.onBossEnd();
      this.brain += 30;
      this.fur = Math.min(this.stats.maxFur, this.fur + 2);
      this.rampage = Math.min(100, this.rampage + 30);
      this.hooks.onHeal && this.hooks.onHeal(2);
      this.hooks.onBanner && this.hooks.onBanner('THE GENERAL DOWN', '+30 BRAIN  +2 FUR', 'gold');
      this._maybeClear();
    }
  }

  _spawnPickup(kind, x, y, z, opts = {}) {
    if (this.pickups.length > 220) {
      const old = this.pickups.shift();
      if (old.mesh.parent) old.mesh.parent.remove(old.mesh);
    }
    const mesh = new THREE.Mesh(this.geo[kind], this.mat[kind]);
    mesh.position.set(x, y, z);
    this.entityRoot.add(mesh);
    const a = rand(this.rng, 0, TAU);
    const sp = opts.pop ? rand(this.rng, 0.5, 1.6) : rand(this.rng, 1.0, 2.6);
    this.pickups.push({
      kind, mesh, pos: mesh.position, age: 0,
      vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: opts.pop ? rand(this.rng, 1.2, 2.5) : rand(this.rng, 2.2, 4.2),
      amount: kind === 'brain' ? 1 : rand(this.rng, 1, 2), rest: false,
    });
  }

  _collectPickup(p) {
    const s = this.stats;
    if (p.kind === 'blood') {
      this._gainGrowth(p.amount * s.bloodMult);
      this.audio && this.audio.play('blood');
    } else if (p.kind === 'brain') {
      this.brain += p.amount * s.brainMult;
      this.audio && this.audio.play('brain');
    } else if (p.kind === 'snack') {
      const heal = p.amount + (s.snackHeal - 1);
      this.fur = Math.min(s.maxFur, this.fur + heal);
      this.audio && this.audio.play('snack');
      this.hooks.onHeal && this.hooks.onHeal(heal);
    }
  }

  takeDamage(n) {
    if (this.state !== 'PLAY' || this.invuln > 0) return;
    if (this.stats.secondWind > 0 && !this.secondWindUsed) {
      this.secondWindUsed = true;
      this.fur = Math.min(this.stats.maxFur, 1 + this.stats.secondWind);
      this.invuln = 0.9;
      this.audio && this.audio.play('levelup');
      this.hooks.onBanner && this.hooks.onBanner('SECOND WIND', 'BACK ON YOUR FEET', 'gold');
      this.hooks.onDamage && this.hooks.onDamage(0, true);
      return;
    }
    this.fur -= n;
    this.invuln = 0.8;
    this.audio && this.audio.play('hurt');
    this.hooks.onDamage && this.hooks.onDamage(n, false);
    this.hooks.onShake && this.hooks.onShake(0.5);
    if (this.fur <= 0) {
      this.fur = 0;
      this._finish(false);
    }
  }

  _finish(win) {
    if (this.state === 'END') return;
    this.state = 'END';
    const flat = Math.round(this.world.flattenedPercent());
    const stars = (win ? 1 : 0) + (flat >= 50 ? 1 : 0) + (flat >= 75 ? 1 : 0);
    const overtime = Math.max(0, Math.round(flat * 0.5 + this.fur * 6 + stars * 40 + (win ? 120 : 0) + this.newAtlas * 1 + Math.min(150, this.statsLog.civs * 0.2)));
    const result = {
      cityId: this.cityDef.id, cityNumber: this.cityDef.number, cityName: this.cityDef.name,
      mapNumber: this.mapNumber,
      win, reason: win ? 'MAP CLEARED' : 'SEDATED',
      flattened: flat, stars, overtime, fur: this.fur, maxFur: this.stats.maxFur, brain: Math.round(this.brain),
      level: this.level, time: this.time,
      stats: { ...this.statsLog },
      newAtlas: this.newAtlas, atlasTotal: Object.keys(this.profile.atlas).length,
      nightMode: this.nightMode,
    };
    this.hooks.onEnd && this.hooks.onEnd(result);
  }

  _completeMap() {
    if (this.state !== 'PLAY') return;
    this.state = 'CLEAR';
    this.audio && this.audio.play('win');
    const stars = 3;
    const overtime = Math.max(0, Math.round(100 * 0.5 + this.fur * 6 + stars * 40 + 120 + this.newAtlas * 1 + Math.min(150, this.statsLog.civs * 0.2)));
    const result = {
      cityId: this.cityDef.id, cityNumber: this.cityDef.number, cityName: this.cityDef.name,
      mapNumber: this.mapNumber,
      win: true, reason: 'MAP CLEARED', stars, overtime,
      property: Math.round(this.property), goal: Math.round(this.goal),
      flattened: 100, fur: this.fur, maxFur: this.stats.maxFur, brain: Math.round(this.brain),
      level: this.level, time: this.time,
      stats: { ...this.statsLog },
      newAtlas: this.newAtlas, atlasTotal: Object.keys(this.profile.atlas).length,
      nightMode: this.nightMode,
    };
    this.hooks.onMapClear && this.hooks.onMapClear(result);
  }

  // =========================================================
  // Spawning threats
  // =========================================================
  _spawnThreat(typeId) {
    const def = THREATS[typeId];
    const data = this.atlas.getThreat(typeId);
    if (!def || !data) return null;
    if (typeId !== 'boss' && this.threats.length >= 10) return null;
    const hpScale = typeId === 'boss' ? 1 + 0.14 * (this.mapNumber - 1) : 1 + 0.07 * (this.mapNumber - 1);
    const speedScale = 1 + Math.min(0.35, 0.025 * (this.mapNumber - 1));
    const group = new THREE.Group();
    const slot = new THREE.Group();
    group.add(slot);
    this.entityRoot.add(group);
    const style = typeId === 'boss' ? this.styles.boss : this.styles.threat;
    attachModel(slot, data.slug, {
      styleKey: style.key, style: style.style, height: def.height,
      buildFallback: () => this._fallbackThreat(style, def),
    });

    let x = 0, z = 0;
    if (typeId === 'turret') {
      for (let k = 0; k < 14; k++) {
        const a = rand(this.rng, 0, TAU);
        const rad = rand(this.rng, 12.0, 16.5);
        x = clamp(Math.cos(a) * rad, -16.5, 16.5);
        z = clamp(Math.sin(a) * rad, -15.5, 15.5);
        if (Math.hypot(x - this.ratPos.x, z - this.ratPos.z) < 9) continue;
        if (this._hitsBlock(x, z, def.radius + 0.5)) continue;
        break;
      }
    } else if (typeId === 'boss') {
      x = 0; z = -15.5;
    } else if (def.air && (typeId === 'fighter' || typeId === 'bomber')) {
      const a = rand(this.rng, 0, TAU);
      x = this.ratPos.x - Math.cos(a) * 23; z = this.ratPos.z - Math.sin(a) * 23;
      const t = {
        id: this.nextThreatId++, type: typeId, name: def.name, slug: data.slug, group, slot,
        pos: new THREE.Vector3(x, def.alt, z), hp: Math.round(def.hp * hpScale), maxHp: Math.round(def.hp * hpScale), radius: def.radius,
        air: true, alt: def.alt, speed: def.speed * speedScale, stun: 0, dead: false, hitFlash: 0,
        dirX: Math.cos(a), dirZ: Math.sin(a), traveled: 0, dropped: false, dropCount: 0,
        fireT: 0, burst: 0, burstT: 0, baseYaw: Math.atan2(Math.cos(a), Math.sin(a)),
      };
      this.threats.push(t);
      return t;
    } else if (def.air) {
      const a = rand(this.rng, 0, TAU);
      x = clamp(this.ratPos.x + Math.cos(a) * 12, -15, 15);
      z = clamp(this.ratPos.z + Math.sin(a) * 12, -14, 14);
    } else {
      const side = Math.floor(this.rng() * 4);
      const pad = rand(this.rng, 17.0, 18.6);
      if (side === 0) { x = -pad; z = rand(this.rng, -16, 16); }
      else if (side === 1) { x = pad; z = rand(this.rng, -16, 16); }
      else if (side === 2) { x = rand(this.rng, -16, 16); z = -pad; }
      else { x = rand(this.rng, -16, 16); z = pad; }
    }

    const t = {
      id: this.nextThreatId++, type: typeId, name: def.name, slug: data.slug, group, slot,
      pos: new THREE.Vector3(x, def.air ? def.alt : 0, z),
      hp: Math.round(def.hp * hpScale), maxHp: Math.round(def.hp * hpScale), radius: def.radius,
      air: !!def.air, alt: def.alt || 0, speed: def.speed * speedScale, stop: def.stop, stun: 0, dead: false,
      hitFlash: 0, fireT: rand(this.rng, 0.8, 1.8), burst: 0, burstT: 0, yaw: 0,
      orbitA: rand(this.rng, 0, TAU), attack: 0, attackT: 0, summonT: 6, bumpCd: 0,
    };
    if (def.air) t.pos.y = def.alt;
    this.threats.push(t);
    return t;
  }

  _spawnBoss() {
    if (this.bossSpawned) return;
    this.bossSpawned = true;
    const boss = this._spawnThreat('boss');
    this.boss = boss;
    this.audio && this.audio.play('tier');
    this.hooks.onBanner && this.hooks.onBanner('THE GENERAL', 'BOSS INBOUND', 'boss');
    this.hooks.onBossStart && this.hooks.onBossStart(boss);
    this.spawnTimer = 12;
  }

  _onTier(tier) {
    this.tier = tier;
    if (tier >= 1 && tier <= 4) {
      this.hooks.onTier && this.hooks.onTier(tier);
      this.hooks.onBanner && this.hooks.onBanner(`TIER ${tier} / 04`, TIER_NAMES[tier - 1], tier === 4 ? 'red' : '');
      this.audio && this.audio.play('tier');
      this.spawnTimer = Math.min(this.spawnTimer, 1.4);
    }
  }

  // =========================================================
  // Main update
  // =========================================================
  update(dt, input) {
    if (this.state !== 'PLAY') return;
    dt = Math.min(0.05, dt);
    this.elapsed += dt;

    this.time += dt;
    // Endless maps: tier follows map number and property progress.
    const nextTier = this._tierFor();
    if (nextTier !== this.tier) this._onTier(nextTier);
    if (!this.bossSpawned && this.propertyProgress() >= 0.8) this._spawnBoss();
    this._updateMount(dt);
    this._updateRatBubble(dt);

    // Cooldowns / invulnerability / rampage
    for (const k of Object.keys(this.cd)) this.cd[k] = Math.max(0, this.cd[k] - dt);
    if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - dt);
    this.bumpCd = Math.max(0, this.bumpCd - dt);
    if (this.rampageT > 0) {
      this.rampageT = Math.max(0, this.rampageT - dt);
      if (this.rampageT === 0) {
        this._refreshStats();
        this.hooks.onRampage && this.hooks.onRampage(false);
      }
    }

    // Rat movement (locked while straddling or smacking a building)
    let mx = input ? input.mx || 0 : 0;
    let mz = input ? input.mz || 0 : 0;
    const len = this.ratMount ? 0 : Math.hypot(mx, mz);
    this.moving = len > 0.05;
    if (len > 1) { mx /= len; mz /= len; }
    if (len > 0.05) {
      const sp = this.stats.speed * Math.min(1, len);
      this.ratPos.x = clamp(this.ratPos.x + mx * sp * dt, -ARENA_HALF, ARENA_HALF);
      this.ratPos.z = clamp(this.ratPos.z + mz * sp * dt, -ARENA_HALF, ARENA_HALF);
      this.moveDir = Math.atan2(mx, mz);
    }
    // rampage trample: walking over tiny people squashes them
    if (this.rampageT > 0 && this.moving) {
      for (const c of this.civs) {
        if (c.launch || c.squish > 0 || c.faint > 0) continue;
        if (Math.hypot(c.pos.x - this.ratPos.x, c.pos.z - this.ratPos.z) < 0.95) this._squishCivilian(c);
      }
    }
    // solid buildings: slide out of standing blocks and nudge them
    const bump = (this.ratMount || this.ratLift > 0.4) ? null : this._resolveBlockCollision(this.ratPos, 0.5);
    if (bump) {
      if (this.bumpCd <= 0) {
        this.bumpCd = 0.3;
        this.world.nudgeBlock && this.world.nudgeBlock(bump.b, this.ratPos.x, this.ratPos.z, 0.34);
        this.hooks.onShake && this.hooks.onShake(0.1);
        this._burst(this.ratPos.x, 0.12, this.ratPos.z, 0xd5dbee, 2, 0.9);
      }
    }
    if (this.moving) {
      this.stepDustT -= dt;
      if (this.stepDustT <= 0) {
        this.stepDustT = 0.115;
        this._burst(this.ratPos.x - mx * 0.4, 0.07, this.ratPos.z - mz * 0.4, 0xcbd3ea, 1, 0.45);
      }
    } else {
      this.stepDustT = 0;
    }

    this.world.update(dt, this.ratPos);
    this._updateSpawner(dt);
    this._updateCivilians(dt);
    this._updateThreats(dt);
    if (this.state !== 'PLAY') return;
    this._updateBullets(dt);
    this._updateTelegraphs(dt);
    this._updatePickups(dt);
    if (this.state !== 'PLAY') return;
    this._updateSnacks(dt);
    this._updateEffects(dt);
    this._updateDecals(dt);
    // keep threat array clean
    if (this.threats.some((t) => t.dead)) this.threats = this.threats.filter((t) => !t.dead);

    // map clear: short beat, then the cutscene
    if (this.clearPending) {
      this.clearT -= dt;
      if (this.clearT <= 0) this._completeMap();
    }
  }

  _updateSpawner(dt) {
    if (this.clearPending) return;
    if (this.boss && !this.boss.dead) return;
    if (this.tier < 1 || this.tier > 4) return;
    const max = Math.min(10, TIER_LIMITS[this.tier] + Math.min(4, Math.floor((this.mapNumber - 1) / 2)));
    const active = this.threats.filter((t) => !t.dead).length;
    this.spawnTimer -= dt;
    if (active < max && this.spawnTimer <= 0 && this.elapsed > 1.5) {
      const pool = SPAWN_POOLS[this.tier];
      const type = pool[this.spawnCycle % pool.length];
      this.spawnCycle++;
      if (type === 'turret' && this.elapsed < 30) {
        // keep the first seconds friendly to new players
        this._spawnThreat('patrol');
      } else {
        this._spawnThreat(type);
      }
      const delay = Math.max(2.4, SPAWN_DELAY[this.tier] * Math.pow(0.93, this.mapNumber - 1) / (this.nightMode ? 1.22 : 1));
      this.spawnTimer = delay * rand(this.rng, 0.85, 1.12);
    }
  }

  _civDanger(x, z) {
    let fx = 0, fz = 0, threat = false;
    const rx = this.ratPos.x, rz = this.ratPos.z;
    const dx = x - rx, dz = z - rz;
    const d = Math.hypot(dx, dz) || 0.001;
    if (d < 9.5) {
      const w = 1 / (0.7 + d * d * 0.32);
      fx += (dx / d) * w * 9;
      fz += (dz / d) * w * 9;
    }
    for (const t of this.threats) {
      if (t.dead) continue;
      const tx = x - t.pos.x, tz = z - t.pos.z;
      const td = Math.hypot(tx, tz) || 0.001;
      const r0 = t.air ? t.radius + 2.0 : t.radius + (t.type === 'boss' ? 4.5 : 2.4);
      if (td < r0) {
        const w = (1 - td / r0) * (t.type === 'boss' ? 3.2 : 2.2);
        fx += (tx / td) * w;
        fz += (tz / td) * w;
        if (!t.air) threat = true;
      }
    }
    for (const tg of this.telegraphs) {
      const tx = x - tg.x, tz = z - tg.z;
      const td = Math.hypot(tx, tz) || 0.001;
      const r0 = tg.radius + 1.5;
      if (td < r0) {
        const w = (1 - td / r0) * 3.4;
        fx += (tx / td) * w;
        fz += (tz / td) * w;
        threat = true;
      }
    }
    for (const b of this.world.blocks) {
      if (b.collapseT <= 0 || b.collapseT >= 1) continue;
      const tx = x - b.x, tz = z - b.z;
      const td = Math.hypot(tx, tz) || 0.001;
      const r0 = b.radius + 1.8;
      if (td < r0) {
        const w = (1 - td / r0) * 2.4;
        fx += (tx / td) * w;
        fz += (tz / td) * w;
        threat = true;
      }
    }
    return { fx, fz, threat };
  }

  _pickCivDir(c, gx, gz) {
    const base = Math.atan2(gx, gz);
    if (!Number.isFinite(base)) return c.heading;
    const blocks = this.world.blocks;
    const civs = this.civs;
    const offsets = [0, 0.42, -0.42, 0.9, -0.9, 1.45, -1.45];
    let bestA = base, bestScore = -1e9;
    for (let k = 0; k < offsets.length; k++) {
      const off = offsets[k];
      const a = base + off;
      const cx = Math.sin(a), cz = Math.cos(a);
      let score = -Math.abs(off) * 0.55;
      const nx = c.pos.x + cx * 0.95;
      const nz = c.pos.z + cz * 0.95;
      if (Math.abs(nx) > 17.8 || Math.abs(nz) > 17.3) score -= 8;
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (b.destroyed) continue;
        const bd = Math.hypot(nx - b.x, nz - b.z);
        if (bd < b.radius + 0.36) { score -= 10; break; }
        if (bd < b.radius + 0.8) score -= 1.4;
      }
      for (let i = 0; i < civs.length; i++) {
        const o = civs[i];
        if (o === c || o.launch || o.squish > 0 || o.faint > 0) continue;
        const od = Math.hypot(nx - o.pos.x, nz - o.pos.z);
        if (od < 0.62) score -= (0.62 - od) * 4;
      }
      if (score > bestScore) { bestScore = score; bestA = a; }
    }
    return bestA;
  }

  _updateCivilians(dt) {
    const rx = this.ratPos.x, rz = this.ratPos.z;
    for (let i = this.civs.length - 1; i >= 0; i--) {
      const c = this.civs[i];
      // speech bubble pop / fade for every civilian state
      if (c.bubbleT > 0) {
        c.bubbleT -= dt;
        const k = clamp(1 - c.bubbleT / c.bubbleDur, 0, 1);
        const fadeIn = Math.min(1, k * 9);
        const fadeOut = Math.min(1, c.bubbleT * 4.5);
        const pop = 1 + Math.sin(Math.min(1, k * 5) * Math.PI) * 0.16;
        const w = c.bubble.userData.bubbleW || 1.0;
        const h = c.bubble.userData.bubbleH || 0.25;
        c.bubble.material.opacity = Math.max(0, Math.min(1, fadeIn * fadeOut));
        c.bubble.scale.set(w * pop, h * pop, 1);
        c.bubble.position.y = c.height + 0.35 + Math.sin(this.elapsed * 5 + c.bob) * 0.025 + (1 - fadeIn) * 0.08;
        if (c.bubbleT <= 0) {
          c.bubble.visible = false;
          c.bubbleT = 0;
          this.activeBubbles = Math.max(0, this.activeBubbles - 1);
        }
      }

      // squashed flat by a paw
      if (c.squish > 0) {
        c.squish -= dt;
        const k = clamp(1 - c.squish / 1.1, 0, 1);
        const flatten = Math.min(1, k * 9);
        const bounce = Math.sin(Math.min(1, k * 5.5) * Math.PI) * 0.1;
        c.group.position.set(c.pos.x, 0.02, c.pos.z);
        c.group.rotation.set(0, c.yaw, 0);
        c.slot.position.y = 0.025 + bounce;
        c.slot.rotation.set(0, Math.sin(k * 32) * 0.55 * (1 - k), 0);
        c.slot.scale.set(1 + flatten * 0.85, Math.max(0.1, 1 - flatten * 0.9), 1 + flatten * 0.35);
        c.slot.visible = k < 0.86;
        if (c.squish <= 0) {
          this.entityRoot.remove(c.group);
          this.civs.splice(i, 1);
          this._burst(c.pos.x, 0.1, c.pos.z, 0xffefcf, 4, 1.2);
          continue;
        }
        continue;
      }

      // launched into the air by a stomp or sweep
      if (c.launch) {
        const L = c.launch;
        c.pos.x += L.vx * dt;
        c.pos.z += L.vz * dt;
        c.y += L.vy * dt;
        L.vy -= 14 * dt;
        c.pos.x = clamp(c.pos.x, -19, 19);
        c.pos.z = clamp(c.pos.z, -19, 19);
        c.group.position.set(c.pos.x, c.y, c.pos.z);
        c.group.rotation.x += L.spinX * dt;
        c.group.rotation.z += L.spinZ * dt;
        c.group.rotation.y += L.yawSpin * dt;
        if (c.y <= 0 && L.vy < 0) {
          this._addSplat(c.pos.x, c.pos.z, rand(this.rng, 0.6, 0.88));
          this.entityRoot.remove(c.group);
          this.civs.splice(i, 1);
          this._burst(c.pos.x, 0.15, c.pos.z, 0xffefcf, 6, 2.2);
          this._burst(c.pos.x, 0.12, c.pos.z, 0xff5a48, 3, 1.4);
          continue;
        }
        continue;
      }

      // fainted from a roar
      if (c.faint > 0) {
        c.faint -= dt;
        c.group.rotation.z = THREE.MathUtils.lerp(c.group.rotation.z, 1.45, dt * 10);
        c.group.position.y = THREE.MathUtils.lerp(c.group.position.y, 0.02, dt * 10);
        c.slot.position.y = 0;
        c.slot.rotation.set(0, 0, 0);
        c.slot.scale.set(1, 1, 1);
        c.shadow.scale.setScalar(1);
        if (c.faint <= 0) {
          c.state = 'walk';
          c.timer = rand(this.rng, 0.8, 2.2);
          c.group.rotation.z = 0;
          c.group.position.y = 0;
        }
        continue;
      }

      const dx = c.pos.x - rx, dz = c.pos.z - rz;
      const dist = Math.hypot(dx, dz) || 0.001;
      // contagion: see a panicking neighbour and join in
      if (c.state !== 'flee' && c.state !== 'alert' && c.state !== 'freeze' && c.pendingAlert < 0) {
        if (dist < c.senseR) {
          this._panicCivilian(c, dist < 1.8 ? 0.01 : rand(this.rng, 0.04, 0.22));
        } else {
          for (let j = 0; j < this.civs.length; j++) {
            const o = this.civs[j];
            if (o === c || o.launch || o.squish > 0) continue;
            if (o.state !== 'flee' && o.state !== 'alert' && o.state !== 'freeze') continue;
            if (Math.hypot(c.pos.x - o.pos.x, c.pos.z - o.pos.z) < 2.3) {
              this._panicCivilian(c, rand(this.rng, 0.08, 0.32));
              break;
            }
          }
        }
      }
      if (c.pendingAlert >= 0) {
        c.pendingAlert -= dt;
        if (c.pendingAlert <= 0) this._startleCivilian(c);
      }
      c.freezeCd = Math.max(0, c.freezeCd - dt);
      c.sprintT = Math.max(0, c.sprintT - dt);

      let sp = 0;
      let movingCiv = false;

      if (c.state === 'alert') {
        c.stateT -= dt;
        if (c.stateT <= 0) {
          c.state = 'flee';
          c.calmT = 0.9;
          c.turnBias = this.rng() < 0.5 ? 1 : -1;
          if (c.bubbleT <= 0.2 && this.rng() < 0.75) {
            this._showBubble(c, pickLine(this.rng, PANIC_LINES, c.bubbleText), rand(this.rng, 1.3, 2.2), true);
          }
          c.dangerCache = this._civDanger(c.pos.x, c.pos.z);
        }
      } else if (c.state === 'freeze') {
        c.stateT -= dt;
        if (c.stateT <= 0) {
          c.state = 'flee';
          c.calmT = 0.9;
          c.sprintT = 0.85;
          c.dangerCache = this._civDanger(c.pos.x, c.pos.z);
        }
      } else {
        const fleeing = c.state === 'flee';
        if (fleeing) {
          const dg = this._civDanger(c.pos.x, c.pos.z);
          c.dangerCache = dg;
          const calm = dist > c.senseR + 2.0 && !dg.threat;
          c.calmT = calm ? c.calmT - dt : 0.8;
          if (c.calmT <= 0) {
            c.state = 'walk';
            c.timer = rand(this.rng, 1.2, 2.6);
            if (this.rng() < 0.3) this._showBubble(c, pickLine(this.rng, RELIEF_LINES, c.bubbleText), rand(this.rng, 1.2, 1.9));
          } else if (dist < 1.3 && c.freezeCd <= 0 && this.rng() < dt * 3.2) {
            // deer in the headlights
            c.state = 'freeze';
            c.stateDur = rand(this.rng, 0.26, 0.4);
            c.stateT = c.stateDur;
            c.freezeCd = 4.5;
            if (c.bubbleT <= 0) this._showBubble(c, pickLine(this.rng, ALERT_LINES, c.bubbleText), 0.9, true);
          }
        }
        if (c.state === 'flee') {
          const dg = c.dangerCache || this._civDanger(c.pos.x, c.pos.z);
          let gx = dg.fx, gz = dg.fz;
          let gl = Math.hypot(gx, gz);
          if (gl < 0.05) { gx = dx / dist; gz = dz / dist; gl = 1; }
          gx /= gl; gz /= gl;
          // curve around the danger instead of running straight into a wall
          const tx = -gz * c.turnBias * 0.42;
          const tz = gx * c.turnBias * 0.42;
          // friend separation
          let sx = 0, sz = 0;
          for (let j = 0; j < this.civs.length; j++) {
            const o = this.civs[j];
            if (o === c || o.launch || o.squish > 0) continue;
            const ox = c.pos.x - o.pos.x, oz = c.pos.z - o.pos.z;
            const od = Math.hypot(ox, oz);
            if (od > 0.001 && od < 0.75) { sx += (ox / od) * (0.75 - od); sz += (oz / od) * (0.75 - od); }
          }
          const targetA = this._pickCivDir(c, gx + tx + sx * 1.2, gz + tz + sz * 1.2);
          let dyaw = targetA - c.heading;
          while (dyaw > Math.PI) dyaw -= TAU;
          while (dyaw < -Math.PI) dyaw += TAU;
          c.heading += clamp(dyaw, -9.5 * dt, 9.5 * dt);
          sp = c.fleeSpeed * (c.sprintT > 0 ? 1.16 : 1);
          movingCiv = true;
          c.timer = 1.2;
          c.bubbleCool -= dt;
          if (c.bubbleT <= 0 && c.bubbleCool <= 0) {
            if (this.activeBubbles < 20) {
              this._showBubble(c, pickLine(this.rng, PANIC_LINES, c.bubbleText), rand(this.rng, 1.3, 2.2), true);
            }
            c.bubbleCool = rand(this.rng, 0.45, 1.5);
          }
        } else if (c.state === 'walk') {
          c.timer -= dt;
          if (c.timer <= 0) {
            const a = rand(this.rng, 0, TAU);
            c.dir.set(Math.cos(a), 0, Math.sin(a));
            c.heading = Math.atan2(c.dir.x, c.dir.z);
            c.timer = rand(this.rng, 1.2, 3.6);
            if (this.rng() < 0.2) c.speed = rand(this.rng, 1.0, 1.75);
          }
          const gx = c.dir.x, gz = c.dir.z;
          if (this._hitsBlock(c.pos.x + gx * 0.8, c.pos.z + gz * 0.8, 0.26)) {
            const targetA = this._pickCivDir(c, gx, gz);
            let dyaw = targetA - c.heading;
            while (dyaw > Math.PI) dyaw -= TAU;
            while (dyaw < -Math.PI) dyaw += TAU;
            c.heading += clamp(dyaw, -6 * dt, 6 * dt);
            c.dir.set(Math.sin(c.heading), 0, Math.cos(c.heading));
            c.timer = Math.min(c.timer, 1.2);
          } else {
            c.heading = Math.atan2(gx, gz);
          }
          sp = c.speed;
          movingCiv = true;
          c.bubbleCool -= dt;
          if (c.bubbleT <= 0 && c.bubbleCool <= 0) {
            if (dist < 18 && this.activeBubbles < 12 && this.rng() < 0.6) {
              this._showBubble(c, pickLine(this.rng, IDLE_LINES, c.bubbleText), rand(this.rng, 1.6, 2.5));
            }
            c.bubbleCool = rand(this.rng, 2.0, 5.2);
          }
        }
      }

      // move along heading, slide off walls, stumble on blocks
      if (c.stumbleT > 0) c.stumbleT = Math.max(0, c.stumbleT - dt);
      if (sp > 0) {
        const sx = Math.sin(c.heading), sz = Math.cos(c.heading);
        let nx = c.pos.x + sx * sp * dt;
        let nz = c.pos.z + sz * sp * dt;
        const blocked = this._hitsBlock(nx, nz, 0.24);
        if (Math.abs(nx) > 17.8) { nx = clamp(nx, -17.8, 17.8); if (c.state === 'flee') c.turnBias *= -1; }
        if (Math.abs(nz) > 17.3) { nz = clamp(nz, -17.3, 17.3); if (c.state === 'flee') c.turnBias *= -1; }
        if (blocked) {
          if (c.stumbleT <= 0) c.stumbleT = 0.42;
          // urgent sidestep so nobody gets stuck on a corner
          c.heading += (this.rng() < 0.5 ? 1 : -1) * (Math.PI / 2);
          if (c.state === 'flee' && c.bubbleT <= 0 && c.bubbleCool <= 0.3) {
            this._showBubble(c, pickLine(this.rng, PANIC_LINES, c.bubbleText), rand(this.rng, 1.2, 2.0), true);
            c.bubbleCool = rand(this.rng, 0.8, 1.6);
          }
        } else {
          c.pos.x = nx;
          c.pos.z = nz;
        }
        c.dir.set(Math.sin(c.heading), 0, Math.cos(c.heading));
      }

      const targetYaw = c.heading;
      let dYaw = targetYaw - c.yaw;
      while (dYaw > Math.PI) dYaw -= TAU;
      while (dYaw < -Math.PI) dYaw += TAU;
      c.yaw += dYaw * Math.min(1, dt * 12);
      c.group.position.set(c.pos.x, 0, c.pos.z);
      c.group.rotation.set(0, c.yaw, 0);

      // ---- civilian animation ----
      let hop = 0, lean = 0, roll = 0, yawOff = 0, scaleX = 1, scaleY = 1;
      if (c.state === 'alert') {
        const k = clamp(1 - c.stateT / Math.max(0.01, c.stateDur), 0, 1);
        const j = Math.sin(k * Math.PI);
        hop = j * 0.26;
        scaleX = 1 - j * 0.07;
        scaleY = 1 + j * 0.14;
        roll = Math.sin(k * Math.PI * 2) * 0.16;
        lean = -j * 0.2;
      } else if (c.state === 'freeze') {
        const k = clamp(1 - c.stateT / Math.max(0.01, c.stateDur), 0, 1);
        const tr = Math.sin(this.elapsed * 54 + c.bob * 3) * 0.11 * (1 - k * 0.4);
        roll = tr;
        hop = Math.abs(tr) * 0.06;
        yawOff = Math.sin(this.elapsed * 40 + c.bob) * 0.16;
        scaleY = 1 + Math.sin(this.elapsed * 54) * 0.03;
      } else if (c.state === 'flee' && movingCiv) {
        const sprint = c.sprintT > 0 ? 1.2 : 1;
        c.runPhase += dt * 24 * sprint * (c.stumbleT > 0 ? 0.55 : 1);
        const stride = Math.sin(c.runPhase);
        const stride2 = Math.sin(c.runPhase * 2);
        hop = Math.abs(stride2) * 0.08 * sprint;
        lean = 0.22 + stride2 * 0.09;
        roll = stride * 0.24;
        scaleX = 1 + stride2 * 0.055;
        scaleY = 1 - Math.abs(stride) * 0.065;
        yawOff = stride * 0.14;
        // quick look back at the rat over the shoulder
        c.lookT -= dt;
        if (c.lookT <= 0) { c.lookT = rand(this.rng, 1.6, 3.4); c.lookBack = rand(this.rng, 0.35, 0.62); }
        c.lookBack = Math.max(0, c.lookBack - dt * 1.7);
        const lookW = clamp(c.lookBack / 0.24, 0, 1);
        if (lookW > 0.01) {
          let rel = Math.atan2(rx - c.pos.x, rz - c.pos.z) - c.yaw;
          while (rel > Math.PI) rel -= TAU;
          while (rel < -Math.PI) rel += TAU;
          yawOff += clamp(rel, -1.15, 1.15) * lookW;
        }
      } else if (movingCiv) {
        c.runPhase += dt * (c.speed > 1.4 ? 13.5 : 11);
        const stride = Math.sin(c.runPhase);
        const stride2 = Math.sin(c.runPhase * 2);
        hop = Math.abs(stride2) * 0.03;
        lean = 0.05 + stride2 * 0.04;
        roll = stride * 0.09;
        scaleY = 1 - Math.abs(stride) * 0.028;
      } else {
        scaleY = 1 + Math.sin(this.elapsed * 2 + c.bob) * 0.02;
      }
      if (c.stumbleT > 0) {
        const sk = c.stumbleT / 0.42;
        lean += Math.sin(c.stumbleT * 28) * 0.3 * sk;
        roll += Math.sin(c.stumbleT * 22) * 0.42 * sk;
        hop += Math.abs(Math.sin(c.stumbleT * 16)) * 0.08 * sk;
      }
      c.slot.position.y = hop;
      c.slot.rotation.set(lean, yawOff, roll);
      c.slot.scale.set(scaleX, scaleY, scaleX);
      c.shadow.scale.setScalar(clamp(1 - hop * 2.2, 0.6, 1));
    }

    // keep the tiny crowd full while the city stands
    if (this.civs.length < MAX_CIVS && this.state === 'PLAY') {
      this.civSpawnTimer -= dt;
      if (this.civSpawnTimer <= 0) {
        const spot = this._freeSpot(4.5, 0.65);
        this._spawnCivilian(spot.x, spot.z);
        this.civSpawnTimer = 0.75;
      }
    }
  }

  _updateThreats(dt) {
    const rx = this.ratPos.x, rz = this.ratPos.z;
    for (const t of this.threats) {
      if (t.dead) continue;
      if (this.state !== 'PLAY') return;
      if (t.stun > 0) {
        t.stun = Math.max(0, t.stun - dt);
        t.group.position.set(t.pos.x, t.pos.y + Math.sin(this.elapsed * 30) * 0.03, t.pos.z);
        t.group.rotation.z = Math.sin(this.elapsed * 18) * 0.09;
        continue;
      }
      t.group.rotation.z = THREE.MathUtils.lerp(t.group.rotation.z, 0, dt * 10);
      if (t.hitFlash > 0) t.hitFlash -= dt;
      t.bumpCd = Math.max(0, (t.bumpCd || 0) - dt);

      if (t.type === 'fighter' || t.type === 'bomber') {
        const sp = t.speed * (this.nightMode ? 1.1 : 1);
        t.pos.x += t.dirX * sp * dt;
        t.pos.z += t.dirZ * sp * dt;
        t.traveled += sp * dt;
        t.group.position.set(t.pos.x, t.pos.y, t.pos.z);
        t.group.rotation.y = Math.atan2(t.dirX, t.dirZ);
        if (!t.dropped && t.traveled > 14) {
          t.dropped = true;
          this._dropBombs(t);
        }
        if (t.traveled > 48 || Math.abs(t.pos.x) > 25 || Math.abs(t.pos.z) > 25) {
          t.dead = true;
          this.entityRoot.remove(t.group);
        }
        continue;
      }

      if (t.type === 'helicopter') {
        t.orbitA += dt * 0.78;
        const tx = clamp(rx + Math.cos(t.orbitA) * 6.6, -18, 18);
        const tz = clamp(rz + Math.sin(t.orbitA) * 6.6, -17.5, 17.5);
        t.pos.x = THREE.MathUtils.lerp(t.pos.x, tx, Math.min(1, dt * 2.2));
        t.pos.z = THREE.MathUtils.lerp(t.pos.z, tz, Math.min(1, dt * 2.2));
        t.pos.y = t.alt + Math.sin(this.elapsed * 2.2 + t.orbitA) * 0.16;
        t.group.position.copy(t.pos);
        t.group.rotation.y += dt * 0.35;
        t.group.rotation.z = Math.sin(this.elapsed * 2.1) * 0.04;
        t.fireT -= dt;
        if (t.fireT <= 0) {
          t.fireT = 2.5;
          t.burst = 4;
          t.burstT = 0;
        }
        if (t.burst > 0) {
          t.burstT -= dt;
          if (t.burstT <= 0) {
            t.burst--;
            t.burstT = 0.12;
            this._fireBullet(t.pos.x, t.pos.y - 0.2, t.pos.z, rx + rand(this.rng, -0.6, 0.6), 0.9, rz + rand(this.rng, -0.6, 0.6), 12.5, 1);
          }
        }
        continue;
      }

      // ground units + boss
      const dx = rx - t.pos.x, dz = rz - t.pos.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const stop = t.type === 'turret' ? 0 : t.stop;
      if (t.type !== 'turret') {
        const speed = t.speed * (this.nightMode ? 1.12 : 1);
        if (dist > stop) {
          const step = Math.min(speed * dt, dist - stop);
          t.pos.x = clamp(t.pos.x + (dx / dist) * step, -18.2, 18.2);
          t.pos.z = clamp(t.pos.z + (dz / dist) * step, -17.8, 17.8);
        }
        const yaw = Math.atan2(dx, dz);
        t.yaw = yaw;
        t.group.rotation.y = yaw;
      } else {
        t.yaw = Math.atan2(dx, dz);
        t.group.rotation.y = t.yaw;
      }
      if (t.type !== 'turret') {
        const hit = this._resolveBlockCollision(t.pos, t.radius * 0.55);
        if (hit && t.bumpCd <= 0) {
          t.bumpCd = t.type === 'boss' ? 0.55 : 0.9;
          this.world.nudgeBlock && this.world.nudgeBlock(hit.b, t.pos.x, t.pos.z, t.type === 'boss' ? 0.55 : 0.28);
          this.hooks.onShake && this.hooks.onShake(t.type === 'boss' ? 0.16 : 0.06);
        }
      }
      t.group.position.set(t.pos.x, t.pos.y + Math.sin(this.elapsed * 9 + t.id) * (t.speed > 0 ? 0.012 : 0), t.pos.z);

      t.fireT -= dt;
      if (t.type === 'patrol') {
        if (t.fireT <= 0 && dist < 16) {
          t.fireT = 2.2;
          this._fireBullet(t.pos.x, 0.55, t.pos.z, rx + rand(this.rng, -0.62, 0.62), 0.85, rz + rand(this.rng, -0.62, 0.62), 10.0, 1);
        }
      } else if (t.type === 'halftrack') {
        if (t.fireT <= 0 && dist < 17) {
          t.fireT = 2.8;
          t.burst = 3;
          t.burstT = 0;
        }
        if (t.burst > 0) {
          t.burstT -= dt;
          if (t.burstT <= 0) {
            t.burst--;
            t.burstT = 0.13;
            this._fireBullet(t.pos.x, 0.6, t.pos.z, rx + rand(this.rng, -0.85, 0.85), 0.9, rz + rand(this.rng, -0.85, 0.85), 9.5, 1);
          }
        }
      } else if (t.type === 'tank') {
        if (t.fireT <= 0 && dist < 22) {
          t.fireT = 4.4;
          this._addTelegraph(rx, rz, 1.6, 1.05, 2, 0xff5a3c);
          this.audio && this.audio.play('shell');
        }
      } else if (t.type === 'turret') {
        if (t.fireT <= 0 && dist < 28) {
          t.fireT = 4.0;
          this._addTelegraph(rx, rz, 1.5, 1.05, 2, 0xff5a3c);
          this.audio && this.audio.play('shell');
        }
      } else if (t.type === 'boss') {
        t.summonT -= dt;
        if (t.summonT <= 0) {
          t.summonT = 17;
          const active = this.threats.filter((x) => !x.dead && x.type !== 'boss').length;
          if (active < 7) {
            for (let k = 0; k < 2; k++) {
              const p = this._spawnThreat('patrol');
              if (p) {
                p.pos.x = clamp(t.pos.x + rand(this.rng, -3, 3), -17, 17);
                p.pos.z = clamp(t.pos.z + rand(this.rng, -3, 3), -16, 16);
              }
            }
          }
        }
        if (t.fireT <= 0) {
          if (t.attack === 0) {
            t.attack = 1;
            t.fireT = 3.9;
            // wide barrage around the rat with one safe lane
            const lane = rand(this.rng, 0, TAU);
            for (let k = 0; k < 8; k++) {
              const a = k / 8 * TAU;
              if (Math.cos(a - lane) > 0.7) continue;
              const rr = rand(this.rng, 1.6, 6.2);
              this._addTelegraph(clamp(rx + Math.cos(a) * rr, -18.5, 18.5), clamp(rz + Math.sin(a) * rr, -18, 18), 1.9, 1.02 + k * 0.025, 2, 0xff3b2f);
            }
            this.audio && this.audio.play('shell');
          } else {
            t.attack = 0;
            t.fireT = 4.4;
            t.burst = 6;
            t.burstT = 0;
          }
        }
        if (t.burst > 0) {
          t.burstT -= dt;
          if (t.burstT <= 0) {
            t.burst--;
            t.burstT = 0.1;
            this._fireBullet(t.pos.x, 0.9, t.pos.z, rx + rand(this.rng, -0.9, 0.9), 0.9, rz + rand(this.rng, -0.9, 0.9), 11.5, 1);
          }
        }
      }
    }
  }

  _dropBombs(t) {
    const rx = this.ratPos.x, rz = this.ratPos.z;
    if (t.type === 'fighter') {
      this._addTelegraph(clamp(rx, -18, 18), clamp(rz, -17.5, 17.5), 1.5, 0.72, 2, 0xff5a3c);
      this.audio && this.audio.play('shell');
    } else {
      for (let i = -1; i <= 1; i++) {
        const perpX = -t.dirZ, perpZ = t.dirX;
        this._addTelegraph(
          clamp(rx + perpX * i * 1.8, -18, 18), clamp(rz + perpZ * i * 1.8, -17.5, 17.5),
          1.55, 0.9 + Math.abs(i) * 0.12, 2, 0xff5a3c,
        );
      }
      this.audio && this.audio.play('shell');
    }
  }

  // =========================================================
  // Projectiles, telegraphs, pickups, snacks, effects
  // =========================================================
  _fireBullet(x, y, z, tx, ty, tz, speed, dmg) {
    const dir = new THREE.Vector3(tx - x, ty - y, tz - z);
    if (dir.lengthSq() < 0.0001) dir.set(0, 0, 1);
    dir.normalize();
    const mesh = new THREE.Mesh(this.geo.bullet, this.mat.bullet);
    mesh.position.set(x, y, z);
    this.entityRoot.add(mesh);
    this.bullets.push({ mesh, vx: dir.x * speed, vy: dir.y * speed, vz: dir.z * speed, dmg, life: 3.0, dead: false });
  }

  _updateBullets(dt) {
    for (const b of this.bullets) {
      if (b.dead) continue;
      b.life -= dt;
      const p = b.mesh.position;
      p.x += b.vx * dt; p.y += b.vy * dt; p.z += b.vz * dt;
      if (p.x < -26 || p.x > 26 || p.z < -26 || p.z > 26 || b.life <= 0) { b.dead = true; continue; }
      if (Math.hypot(p.x - this.ratPos.x, p.z - this.ratPos.z) < 0.58 && p.y > 0.1 && p.y < 2.6) {
        b.dead = true;
        this.takeDamage(b.dmg);
      }
    }
    if (this.bullets.some((b) => b.dead)) {
      for (const b of this.bullets) if (b.dead && b.mesh.parent) b.mesh.parent.remove(b.mesh);
      this.bullets = this.bullets.filter((b) => !b.dead);
    }
  }

  _addTelegraph(x, z, radius, delay, dmg, color = 0xff5a3c) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
    const mesh = new THREE.Mesh(this.geo.marker, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.scale.setScalar(radius);
    mesh.position.set(x, 0.05, z);
    const fillMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false });
    const fill = new THREE.Mesh(this.geo.fill, fillMat);
    fill.rotation.x = -Math.PI / 2;
    fill.scale.setScalar(radius * 0.82);
    fill.position.set(x, 0.047, z);
    this.entityRoot.add(mesh, fill);
    this.telegraphs.push({ x, z, radius, timer: delay, maxTimer: delay, dmg, mesh, mat, fill, fillMat, color });
  }

  _updateTelegraphs(dt) {
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const t = this.telegraphs[i];
      t.timer -= dt;
      const k = clamp(t.timer / t.maxTimer, 0, 1);
      t.mat.opacity = 0.5 + 0.45 * Math.abs(Math.sin(this.elapsed * 18));
      t.fillMat.opacity = 0.05 + 0.16 * (1 - k);
      const s = t.radius * (0.86 + 0.14 * k);
      t.fill.scale.setScalar(s * 0.8);
      t.mesh.scale.setScalar(t.radius);
      if (t.timer <= 0) {
        this.entityRoot.remove(t.mesh, t.fill);
        t.mat.dispose(); t.fillMat.dispose();
        this.telegraphs.splice(i, 1);
        this._ring(t.x, t.z, 0.3, t.radius * 1.25, 0.4, t.color);
        this._burst(t.x, 0.2, t.z, 0xff6a4a, 10, 3.8);
        this.audio && this.audio.play('boom');
        this.hooks.onShake && this.hooks.onShake(0.34);
        if (Math.hypot(this.ratPos.x - t.x, this.ratPos.z - t.z) <= t.radius + 0.3) this.takeDamage(t.dmg);
      }
    }
  }

  _updatePickups(dt) {
    const s = this.stats;
    const rx = this.ratPos.x, rz = this.ratPos.z;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.age += dt;
      const pos = p.pos;
      if (!p.rest) {
        p.vy -= 13 * dt;
        pos.x += p.vx * dt; pos.y += p.vy * dt; pos.z += p.vz * dt;
        if (pos.y <= 0.18) {
          pos.y = 0.18;
          if (p.vy < -1.2) { p.vy = -p.vy * 0.35; p.vx *= 0.55; p.vz *= 0.55; }
          else { p.vy = 0; p.vx *= 0.7; p.vz *= 0.7; p.rest = true; }
        }
      }
      const dx = rx - pos.x, dz = rz - pos.z;
      const d = Math.hypot(dx, dz);
      if (p.age > 0.35 && d < s.magnet && this.state === 'PLAY') {
        const pull = 10.5 * (1 - d / s.magnet) + 3;
        const dn = d || 0.001;
        pos.x += (dx / dn) * pull * dt;
        pos.z += (dz / dn) * pull * dt;
        pos.y = THREE.MathUtils.lerp(pos.y, 0.7, Math.min(1, dt * 4));
        p.rest = false; p.vy = 0;
      }
      p.mesh.position.copy(pos);
      p.mesh.rotation.y += dt * 3.2;
      p.mesh.rotation.x += dt * 1.4;
      const pulse = 1 + Math.sin(this.elapsed * 6 + i) * 0.12;
      p.mesh.scale.setScalar(pulse);
      if (d < 0.8) {
        this._collectPickup(p);
        this.entityRoot.remove(p.mesh);
        this.pickups.splice(i, 1);
        if (this.state !== 'PLAY') return;
        continue;
      }
      if (p.age > 16) {
        this.entityRoot.remove(p.mesh);
        this.pickups.splice(i, 1);
      }
    }
  }

  _updateSnacks(dt) {
    for (let i = this.snacks.length - 1; i >= 0; i--) {
      const s = this.snacks[i];
      s.mesh.position.y = 0.32 + Math.sin(this.elapsed * 3 + s.phase) * 0.08;
      s.mesh.rotation.y += dt * 1.6;
      const d = Math.hypot(this.ratPos.x - s.x, this.ratPos.z - s.z);
      if (d < 0.9) {
        const heal = s.amount + (this.stats.snackHeal - 1);
        this.fur = Math.min(this.stats.maxFur, this.fur + heal);
        this.audio && this.audio.play('snack');
        this.hooks.onHeal && this.hooks.onHeal(heal);
        this._burst(s.x, 0.3, s.z, 0x7dffb2, 7, 2.2);
        this.entityRoot.remove(s.mesh);
        this.snacks.splice(i, 1);
        if (!this.nightMode) this.snackRespawns.push(20 + this.rng() * 10);
      }
    }
    if (!this.nightMode && this.snacks.length < 5 && this.snackRespawns.length) {
      for (let i = this.snackRespawns.length - 1; i >= 0; i--) {
        this.snackRespawns[i] -= dt;
        if (this.snackRespawns[i] <= 0) {
          this.snackRespawns.splice(i, 1);
          const spot = this._freeSpot(4.5, 0.55);
          this._spawnSnack(spot.x, spot.z);
        }
      }
    }
  }

  _addSplat(x, z, size = 0.6) {
    const tex = getSplatTexture(Math.floor(this.rng() * SPLAT_COUNT));
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false });
    const mesh = new THREE.Mesh(this.geo.splat, mat);
    mesh.rotation.set(-Math.PI / 2, 0, rand(this.rng, -0.55, 0.55));
    mesh.position.set(x, 0.036 + this.splats.length * 0.0002, z);
    mesh.scale.setScalar(0.001);
    this.entityRoot.add(mesh);
    this.splats.push({ mesh, mat, age: 0, life: rand(this.rng, 18, 26), size });
    if (this.splats.length > 80) {
      const old = this.splats.shift();
      this.entityRoot.remove(old.mesh);
      old.mat.dispose();
    }
  }

  _addPaw(x, z, yaw = 0) {
    const mat = new THREE.MeshBasicMaterial({ map: getPawTexture(), transparent: true, opacity: 0, depthWrite: false });
    const mesh = new THREE.Mesh(this.geo.splat, mat);
    const side = yaw + (this.rng() < 0.5 ? 0.4 : -0.4);
    mesh.rotation.set(-Math.PI / 2, 0, yaw + Math.PI);
    mesh.position.set(x + Math.sin(side) * 0.95, 0.04 + this.splats.length * 0.0002, z + Math.cos(side) * 0.95);
    mesh.scale.setScalar(0.001);
    this.entityRoot.add(mesh);
    this.splats.push({ mesh, mat, age: 0, life: 26, size: 1.7 });
    if (this.splats.length > 80) {
      const old = this.splats.shift();
      this.entityRoot.remove(old.mesh);
      old.mat.dispose();
    }
  }

  _updateDecals(dt) {
    for (let i = this.splats.length - 1; i >= 0; i--) {
      const s = this.splats[i];
      s.age += dt;
      const grow = clamp(s.age / 0.22, 0, 1);
      const ease = 1 - Math.pow(1 - grow, 3);
      const over = 1 + Math.sin(grow * Math.PI) * 0.24;
      s.mesh.scale.setScalar(Math.max(0.001, s.size * ease * over));
      const fade = clamp((s.life - s.age) / 3.2, 0, 1);
      s.mat.opacity = Math.min(1, s.age * 14) * fade * 0.96;
      if (s.age >= s.life) {
        this.entityRoot.remove(s.mesh);
        s.mat.dispose();
        this.splats.splice(i, 1);
      }
    }
  }

  _ring(x, z, r0, r1, life, color) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.86, side: THREE.DoubleSide, depthWrite: false });
    const mesh = new THREE.Mesh(this.geo.ring, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.065, z);
    mesh.scale.setScalar(r0);
    this.entityRoot.add(mesh);
    this.effects.push({ kind: 'ring', mesh, mat, age: 0, life, r0, r1 });
  }

  _burst(x, y, z, color, count, speed) {
    const key = color;
    if (!this.particleMats.has(key)) this.particleMats.set(key, new THREE.MeshBasicMaterial({ color }));
    const mat = this.particleMats.get(key);
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.geo.particle, mat);
      mesh.position.set(x, y, z);
      const a = rand(this.rng, 0, TAU);
      const el = rand(this.rng, 0.25, 1.3);
      const sp = rand(this.rng, speed * 0.35, speed);
      this.entityRoot.add(mesh);
      this.effects.push({
        kind: 'particle', mesh, age: 0, life: rand(this.rng, 0.45, 0.95),
        vx: Math.cos(a) * sp, vy: el * sp, vz: Math.sin(a) * sp,
        s: rand(this.rng, 0.6, 1.7), spin: rand(this.rng, -8, 8),
      });
    }
  }

  _updateEffects(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i];
      e.age += dt;
      const k = clamp(e.age / e.life, 0, 1);
      if (e.kind === 'ring') {
        e.mesh.scale.setScalar(THREE.MathUtils.lerp(e.r0, e.r1, 1 - Math.pow(1 - k, 2)));
        e.mat.opacity = 0.86 * Math.pow(1 - k, 1.6);
      } else {
        e.vy -= 10 * dt;
        e.mesh.position.x += e.vx * dt;
        e.mesh.position.y += e.vy * dt;
        e.mesh.position.z += e.vz * dt;
        if (e.mesh.position.y < 0.05) { e.mesh.position.y = 0.05; e.vy *= -0.35; e.vx *= 0.7; e.vz *= 0.7; }
        e.mesh.rotation.x += e.spin * dt;
        e.mesh.rotation.y += e.spin * 0.7 * dt;
        e.mesh.scale.setScalar(e.s * (1 - k * 0.65));
      }
      if (e.age >= e.life) {
        this.entityRoot.remove(e.mesh);
        if (e.kind === 'ring') e.mat.dispose();
        this.effects.splice(i, 1);
      }
    }
  }

  // =========================================================
  // HUD snapshot + save snapshot + cleanup
  // =========================================================
  getHud() {
    const phase = this.boss && !this.boss.dead ? 'THE GENERAL' : TIER_NAMES[Math.max(0, this.tier - 1)] || 'PATROLS';
    return {
      state: this.state,
      cityName: this.cityDef.name,
      cityNumber: this.cityDef.number,
      cityTitle: this.cityDef.title,
      tag: this.nightMode ? 'NIGHT SHIFT' : this.cityDef.tag,
      mapNumber: this.mapNumber,
      property: Math.round(this.property),
      goal: Math.round(this.goal),
      propertyPct: this.propertyProgress(),
      time: this.time,
      phase,
      tier: this.tier,
      bossSpawned: this.bossSpawned,
      bossHp: this.boss && !this.boss.dead ? Math.max(0, this.boss.hp) : 0,
      bossMaxHp: this.boss ? this.boss.maxHp : 0,
      fur: Math.max(0, this.fur),
      maxFur: this.stats.maxFur,
      growth: this.growth,
      growthNeed: growthNeeded(this.level),
      level: this.level,
      brain: Math.floor(this.brain),
      flattened: this.propertyProgress() * 100,
      rampage: this.rampage,
      rampageT: this.rampageT,
      rampageMax: this.stats.rampageDuration,
      rampageReady: this.rampage >= 99.5 && this.rampageT <= 0,
      cd: { ...this.cd },
      cdMax: { stomp: this.stats.stompCd, sweep: this.stats.sweepCd, roar: this.stats.roarCd },
      atlasNew: this.newAtlas,
      atlasTotal: Object.keys(this.profile.atlas).length,
      nightMode: this.nightMode,
      moving: this.moving,
      ratPos: this.ratPos,
      moveDir: this.moveDir,
      ratLift: this.ratLift,
      ratMount: this.ratMount ? { mode: this.ratMount.mode, t: this.ratMount.t, dur: this.ratMount.dur } : null,
      qte: this.getQte(),
    };
  }

  getSnapshot() {
    return {
      v: 1,
      cityId: this.cityDef.id,
      mapNumber: this.mapNumber,
      property: this.property,
      goal: this.goal,
      time: this.time,
      fur: this.fur,
      maxFur: this.stats.maxFur,
      growth: this.growth,
      level: this.level,
      brain: this.brain,
      rampage: this.rampage,
      mutations: { ...this.mutations },
      stats: { ...this.statsLog },
      blocks: this.world.blocks.map((b) => ({ hp: b.hp, maxHp: b.maxHp, destroyed: b.destroyed })),
      seed: this.seed,
      savedAt: Date.now(),
      nightMode: this.nightMode,
    };
  }

  cleanup() {
    if (this.world) this.world.cleanup();
  }
}
