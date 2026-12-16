(() => {
  'use strict';

  // Shared R4TMAKER rat: the saved character drives the shop rat-witch colours, parts and proportions.
  const RC = window.RatCharacter || null;
  const RD = window.RatDoll || null;
  // One shared fallback look for every app.
  const FALLBACK_LOOK = RC ? RC.FALLBACK_LOOK : null;
  let ratLook = RC ? RC.resolve(RC.load()) : FALLBACK_LOOK;

  // =========================================================================
  // 1. ACTS, QUANTUM FUNCTIONS, 220 BLUEPRINT NODES, PERKS & RELICS (ZERO EMOJIS)
  // =========================================================================
  const ACTS = [
    { name: 'ACT I',   sub: 'QUIET COUNTER',   repReq: 0,    toast: '' },
    { name: 'ACT II',  sub: 'CHARM RACK',      repReq: 60,   toast: 'ACT II // CHARM UNLOCKED (+1 SLOT, x1.35)' },
    { name: 'ACT III', sub: 'VOID SHELF',      repReq: 240,  toast: 'ACT III // RELIC & VIP EIGENSTATES (x1.85)' },
    { name: 'ACT IV',  sub: 'MIDNIGHT HOURS',  repReq: 750,  toast: 'ACT IV // CHARTER UNLOCKED (x2.6)' },
    { name: 'ACT V',   sub: 'ASTRAL ARCADE',   repReq: 2400, toast: 'ACT V // EXTENDED RNG SURGE & x4.0 VALUE' }
  ];

  const QUANTUM_FUNCS = [
    { glyph: 'Ψ(x)',  tag: 'WAVEFUNC',  color: '#7dd3c8', shape: 'torus' },
    { glyph: '∫dx',   tag: 'INTEGRAL',  color: '#e07a9a', shape: 'octa'  },
    { glyph: '∇xE',   tag: 'CURL OP',   color: '#c4b5fd', shape: 'knot'  },
    { glyph: 'λx.x',  tag: 'LAMBDA',    color: '#7dd3fc', shape: 'icosa' },
    { glyph: '<φ|ψ>', tag: 'BRA-KET',   color: '#f0abfc', shape: 'torus' },
    { glyph: 'hw',    tag: 'QUANTA',    color: '#86efac', shape: 'octa'  },
    { glyph: 'd/dt',  tag: 'PARTIAL',   color: '#fdba74', shape: 'knot'  },
    { glyph: 'e^iπ',  tag: 'EULER ID',  color: '#a5b4fc', shape: 'icosa' },
    { glyph: 'Σinf',  tag: 'SERIES',    color: '#5eead4', shape: 'octa'  },
    { glyph: '∮B.dl', tag: 'FLUX LOOP', color: '#fda4af', shape: 'torus' }
  ];
  const VIP_FUNCS = [
    { glyph: '<0|Ψ|1>', tag: 'EIGEN-VIP', color: '#facc15', shape: 'knot'  },
    { glyph: 'ζ(s)=0',  tag: 'ZETA-VIP',  color: '#facc15', shape: 'icosa' },
    { glyph: '∇2Ψ=0',   tag: 'LAPLACE',   color: '#facc15', shape: 'torus' }
  ];

  const ETHER_TOKENS = [
    '0x7F', '3.14159', '∫e^-x2', 'λx.xx', 'Ψ(t)', '1/137', '∇xB',
    'e^iπ+1', 'ζ(s)', 'hw', 'Σinf', '0.618', '42', '2^16', 'dL/dq',
    '<0|1>', '0xCAFE', 'det(A)', 'sqrt(-1)', '∮dl', '7.283', 'σ_z'
  ];

  const BRANCHES = [
    { key: 'planter',   label: 'PLANTER',   icon: 'PL', color: '#86efac', angle: -Math.PI * 0.90, eff: 'reagRate'  },
    { key: 'cauldron',  label: 'CAULDRON',  icon: 'CL', color: '#e07a9a', angle: -Math.PI * 0.70, eff: 'brewPow'   },
    { key: 'shelves',   label: 'SHELVES',   icon: 'SH', color: '#f2c97d', angle: -Math.PI * 0.50, eff: 'capBoost'  },
    { key: 'counter',   label: 'COUNTER',   icon: 'CT', color: '#fdba74', angle: -Math.PI * 0.30, eff: 'saleMult'  },
    { key: 'elixirs',   label: 'ELIXIRS',   icon: 'EL', color: '#fda4af', angle: -Math.PI * 0.10, eff: 'elixVal'   },
    { key: 'charms',    label: 'CHARMS',    icon: 'CH', color: '#7dd3c8', angle:  Math.PI * 0.10, eff: 'chrmVal'   },
    { key: 'relics',    label: 'RELICS',    icon: 'RL', color: '#c4b5fd', angle:  Math.PI * 0.30, eff: 'relcVal'   },
    { key: 'familiars', label: 'FAMILIARS', icon: 'FM', color: '#f0abfc', angle:  Math.PI * 0.50, eff: 'autoWork'  },
    { key: 'signage',   label: 'SIGNAGE',   icon: 'SG', color: '#7dd3fc', angle:  Math.PI * 0.70, eff: 'custFlow'  },
    { key: 'wireframe', label: 'AETHER',    icon: 'AE', color: '#a5b4fc', angle:  Math.PI * 0.90, eff: 'globalMul' }
  ];

  const TIER_NAMES = [
    'OAK TRAY','TALLOW LAMP','CHALK SIGIL','COPPER COIL','AMBER GLASS','CEDAR RACK',
    'PRISM JAR','BRASS BELL','QUARTZ LENS','SILVER STILL','DUSK LANTERN','ALEMBIC ORB',
    'MOON ARCH','COBALT VASE','AETHER RAIL','PHASE CORE','CHIME BELL','TWILIGHT WING',
    'OPAL RACK','CLOCKWORK MILL','VOID MONOLITH','ASTRAL MATRIX'
  ];

  const NODES = [];
  const NODE_MAP = {};
  const CX = 2000, CY = 2000;
  BRANCHES.forEach((b, bIdx) => {
    for (let t = 0; t < 22; t++) {
      const id = `${b.key}_${t}`;
      const r = 190 + t * 78;
      const ang = b.angle + Math.sin(t * 0.62) * 0.085;
      const n = {
        id, bIdx, bKey: b.key, tier: t,
        x: Math.round(CX + Math.cos(ang) * r),
        y: Math.round(CY + Math.sin(ang) * r),
        name: `${b.label} ${TIER_NAMES[t]}`,
        icon: b.icon, color: b.color, eff: b.eff,
        val: +(Math.pow(1.18, t) * (t % 5 === 4 ? 1.8 : 1.0)).toFixed(2),
        baseCost: Math.round((25 + bIdx * 18) * Math.pow(1.62, t)),
        mult: 1.48, maxLvl: 5,
        req: t === 0 ? [] : [`${b.key}_${t - 1}`]
      };
      NODES.push(n);
      NODE_MAP[id] = n;
    }
  });

  const PERKS = Array.from({ length: 60 }, (_, i) => {
    const kinds = ['saleMult', 'brewSpeed', 'reagYield', 'rushPow', 'discount', 'vipRate'];
    const labels = ['SALE VALUE', 'BREW SPEED', 'HARVEST YIELD', 'RNG MULT', 'MERCHANT DISCOUNT', 'VIP CHANCE'];
    const k = i % kinds.length;
    const tier = Math.floor(i / kinds.length) + 1;
    return {
      id: `perk_${i}`, name: `CHARTER ${labels[k]} ${tier}`, kind: kinds[k],
      amt: k === 4 ? 0.04 : (k === 5 ? 0.03 : 0.25 * tier),
      cost: Math.max(1, Math.floor(Math.pow(1.32, i)))
    };
  });

  const RELICS = [
    { id: 'r_twin',  name: 'TWIN COUNTER',   eff: '+1 MAX FUNCTION SLOT',    cost: 1 },
    { id: 'r_hot',   name: 'PERMA-SIMMER',   eff: 'CAULDRON TEMP FLOOR 65%', cost: 2 },
    { id: 'r_hq',    name: 'PRISM BOTTLE',   eff: '+35% HQ CRAFT CHANCE',    cost: 3 },
    { id: 'r_cat',   name: 'FAST VOID CAT',  eff: 'AUTO-SERVE 2x FASTER',    cost: 4 },
    { id: 'r_vip',   name: 'GOLD SIGNAGE',   eff: 'VIP EIGENSTATES PAY 4x',  cost: 5 },
    { id: 'r_rush',  name: 'OVERCLOCK RNG',  eff: 'RNG SURGE 3.5x POWER',    cost: 6 },
    { id: 'r_shelf', name: 'POCKET SPACE',   eff: '2x ALL SHELF CAPACITIES', cost: 8 },
    { id: 'r_combo', name: 'DUAL ORDER',     eff: 'STREAK CAP x4.0',         cost: 10 },
    { id: 'r_disc',  name: 'VOID BARGAIN',   eff: '40% OFF ALL BLUEPRINTS',  cost: 12 },
    { id: 'r_apex',  name: '4D CROWN',       eff: '4x GLOBAL SHOP VALUE',    cost: 16 }
  ];

  // =========================================================================
  // 2. GAME STATE
  // =========================================================================
  const SAVE_KEY = 'br3w_v1_5';
  const state = {
    started: false,
    tutStep: 0, // 0=harvest, 1=brew, 2=serve, 3=done
    coin: 0, runCoin: 0, rep: 0, seals: 0, act: 0,
    reagents: 4,
    stock: { elixir: 1, charm: 0, relic: 0 },
    hqStock: { elixir: 0, charm: 0, relic: 0 },
    activeRecipe: 'elixir',
    temp: 22, rushCharge: 0, rushLeft: 0, rngPulseCd: 0, streak: 0,
    buyMode: 1, psxSnap: true, crtOn: true, camMode: 'iso', expr: 'smug', muted: false,
    lvls: {}, perks: {}, relics: {},
    customers: [], nextCustId: 1, custSpawnTimer: 3.0,
    autoBrewAcc: 0, autoServeAcc: 0, coinPerSecSmooth: 0, recentSales: [],
    // 4D Merchant enters like a normal customer (state: 'away' | 'waiting' | 'exploded')
    merchantPhase: 'away',
    merchantTimer: 125.0,
    merchantZ: 3.8,
    merchantX: 1.45,
    merchantExplodeBlend: 0.0,
    merchantFirstTriggered: false
  };

  let hasSavedGame = false;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      hasSavedGame = true;
      Object.assign(state, {
        tutStep: typeof s.tutStep === 'number' ? s.tutStep : 3,
        coin: s.coin || 0, runCoin: s.runCoin || 0, rep: s.rep || 0,
        seals: s.seals || 0, act: s.act || 0,
        reagents: typeof s.reagents === 'number' ? s.reagents : 4,
        stock: s.stock || { elixir: 1, charm: 0, relic: 0 },
        hqStock: s.hqStock || { elixir: 0, charm: 0, relic: 0 },
        activeRecipe: s.activeRecipe || 'elixir',
        lvls: s.lvls || {}, perks: s.perks || {}, relics: s.relics || {},
        merchantFirstTriggered: !!s.merchantFirstTriggered
      });
    }
  } catch (e) {}
  if (hasSavedGame) document.getElementById('btn-enter-shop').textContent = '[ CONTINUE ]';

  function reportUnlocks(opts) {
    if (!window.RatUnlocks) return;
    try {
      let relicCount = 0;
      for (const k in state.relics) if (state.relics[k]) relicCount++;
      window.RatUnlocks.report('br3w', {
        runCoin: Math.floor(state.runCoin || 0),
        act: Number(state.act) || 0,
        upgrades: totalUpgradeLevels(),
        relics: relicCount,
        seals: Math.floor(state.seals || 0),
      }, opts || {});
    } catch (e) {}
  }

  // =========================================================================
  // 3. SHOP FORMULAS (LARGER COLLECT + SLOW, GRADUAL LONG-ARC PROGRESSION)
  // =========================================================================
  function sumBranch(bKey) {
    let total = 0;
    for (let t = 0; t < 22; t++) {
      const lvl = state.lvls[`${bKey}_${t}`] || 0;
      if (lvl > 0) total += lvl * NODE_MAP[`${bKey}_${t}`].val;
    }
    return total;
  }
  function countOwnedNodes() { let c = 0; for (const k in state.lvls) if (state.lvls[k] > 0) c++; return c; }
  function totalUpgradeLevels() { let c = 0; for (const k in state.lvls) c += (state.lvls[k] || 0); return c; }
  function sumPerk(kind) { let s = 0; PERKS.forEach(p => { if (state.perks[p.id] && p.kind === kind) s += p.amt; }); return s; }
  function hasRelic(id) { return !!state.relics[id]; }
  function getDiscount() {
    return Math.max(0.15, (1 - Math.min(0.45, sumPerk('discount'))) * (hasRelic('r_disc') ? 0.6 : 1.0));
  }
  function nodeCost(n) {
    return Math.max(1, Math.floor(n.baseCost * Math.pow(n.mult, state.lvls[n.id] || 0) * getDiscount()));
  }
  function isUnlocked(n) { return n.req.length === 0 || n.req.every(r => (state.lvls[r] || 0) > 0); }
  function getCaps() {
    const shelfBonus = Math.floor(sumBranch('shelves') * 1.25);
    const mult = hasRelic('r_shelf') ? 2 : 1;
    return {
      reagents: (18 + shelfBonus * 3) * mult,
      elixir: (6 + shelfBonus) * mult,
      charm: (5 + Math.floor(shelfBonus * 0.75)) * mult,
      relic: (4 + Math.floor(shelfBonus * 0.55)) * mult
    };
  }
  function getMaxQueue() {
    return Math.min(5, 2 + (state.act >= 1 ? 1 : 0) + (state.act >= 3 ? 1 : 0) + (hasRelic('r_twin') ? 1 : 0));
  }
  // Larger, meatier collect!
  function getHarvestYield() {
    return Math.max(3, Math.round((3 + sumBranch('planter') * 0.75) * (1 + sumPerk('reagYield'))));
  }
  function getPassiveReagRate() {
    return (0.08 + sumBranch('planter') * 0.16 + sumBranch('familiars') * 0.14) * (1 + sumPerk('reagYield')) * (state.rushLeft > 0 ? 1.6 : 1);
  }
  function getRecipeCost(rec) { return rec === 'elixir' ? 2 : (rec === 'charm' ? 5 : 12); }
  function isRecipeUnlocked(rec) {
    if (rec === 'elixir') return true;
    if (rec === 'charm') return state.act >= 1 || sumBranch('charms') > 0;
    if (rec === 'relic') return state.act >= 2 || sumBranch('relics') > 0;
    return false;
  }
  function inSweetSpot() { return state.temp >= 65 && state.temp <= 90; }
  function getHQChance() {
    return Math.min(0.92, 0.05 + Math.min(0.42, sumBranch('cauldron') * 0.012) + (inSweetSpot() ? 0.30 : 0) + (hasRelic('r_hq') ? 0.35 : 0));
  }
  function getStreakMult() { return Math.min(hasRelic('r_combo') ? 4.0 : 2.5, 1 + state.streak * 0.06); }
  function getGlobalShopMult() {
    const actMult = [1.0, 1.35, 1.85, 2.6, 4.0][state.act] || 1;
    const rushMult = state.rushLeft > 0 ? (hasRelic('r_rush') ? 3.5 : 2.2) + sumPerk('rushPow') : 1.0;
    return actMult * (1 + sumBranch('wireframe') * 0.22) * (1 + sumBranch('counter') * 0.12) * (1 + state.seals * 0.20) * (1 + sumPerk('saleMult')) * rushMult * (hasRelic('r_apex') ? 4.0 : 1.0);
  }
  function getItemValue(rec, isHQ = false) {
    const base = rec === 'elixir' ? (4 + sumBranch('elixirs') * 1.8)
               : rec === 'charm'  ? (22 + sumBranch('charms') * 6.5)
               :                    (110 + sumBranch('relics') * 24.0);
    return Math.round(base * getGlobalShopMult() * (isHQ ? 1.75 : 1.0));
  }
  function pendingSeals() { return state.runCoin < 15000 ? 0 : Math.floor(Math.pow(state.runCoin / 15000, 0.48)); }
  function fmt(n) {
    if (n < 1000) return Math.floor(n).toString();
    const u = ['K','M','B','T','Qa','Qi']; let i = -1;
    while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
    return n.toFixed(n >= 100 ? 0 : 1) + u[i];
  }

  // =========================================================================
  // 4. SOFT WARM SYNTH AUDIO
  // =========================================================================
  let actx = null;
  function ensureAudio() {
    if (state.muted) return null;
    if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC(); }
    if (actx && actx.state === 'suspended') actx.resume();
    return actx;
  }
  function sfx(freq, dur = 0.12, type = 'triangle', vol = 0.028, slide = 1.0) {
    const c = ensureAudio(); if (!c) return;
    const osc = c.createOscillator(); const g = c.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slide !== 1.0) osc.frequency.exponentialRampToValueAtTime(freq * slide, c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0008, c.currentTime + dur);
    osc.connect(g); g.connect(c.destination); osc.start(); osc.stop(c.currentTime + dur);
  }
  function sfxCoin() { sfx(660, 0.09, 'sine', 0.026, 1.22); setTimeout(() => sfx(990, 0.14, 'triangle', 0.030, 1.01), 58); }
  function sfxBrew(hq) { sfx(hq ? 460 : 290, 0.14, 'triangle', 0.030, hq ? 1.42 : 1.14); }
  function sfxHarvest() { sfx(220, 0.09, 'triangle', 0.026, 1.38); setTimeout(() => sfx(330, 0.08, 'sine', 0.022, 1.15), 45); }
  function sfxUpgrade() { sfx(392, 0.09, 'triangle', 0.026); setTimeout(() => sfx(588, 0.14, 'sine', 0.028), 65); }
  function sfxMerchantExplode() { sfx(110, 0.45, 'sawtooth', 0.024, 0.55); setTimeout(() => sfx(554, 0.34, 'triangle', 0.030, 1.25), 90); }
  function sfxRng() { sfx(520, 0.10, 'triangle', 0.028, 1.35); setTimeout(() => sfx(780, 0.12, 'sine', 0.026, 1.2), 70); }

  // =========================================================================
  // 5. THREE.JS EFFICIENT PS1 BLOCKY RENDERER & SOFT COMFY SHADERS
  // =========================================================================
  const stage = document.getElementById('stage');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-7, 7, 5, -5, 0.1, 100);
  let camAngle = Math.PI * 0.25, targetCamAngle = Math.PI * 0.25;
  let camZoom = 1.0, targetCamZoom = 1.0;
  const DEFAULT_LOOK = new THREE.Vector3(0, 1.05, 0.95);
  const camLook = DEFAULT_LOOK.clone();

  function updateCamera() {
    const aspect = window.innerWidth / window.innerHeight;
    const view = 6.25 / camZoom;
    camera.left = -view * aspect; camera.right = view * aspect;
    camera.top = view; camera.bottom = -view;
    camera.updateProjectionMatrix();
    // Steeper cinematic downward angle, zoomed in closer on the witch, counter & storefront
    const r = 13.8;
    camera.position.set(camLook.x + Math.cos(camAngle) * r, camLook.y + 13.6, camLook.z + Math.sin(camAngle) * r);
    camera.lookAt(camLook);
  }
  // Raised light-shader text layer (shares exact 3D camera, sits above world & CRT)
  const textScene = new THREE.Scene();
  const textRenderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'low-power' });
  textRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  textRenderer.setClearColor(0x000000, 0);
  renderer.domElement.className = 'world-canvas';
  textRenderer.domElement.className = 'text-canvas';

  function makeLightTextMat(tex, opacity = 0.96) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uOpacity: { value: opacity },
        uLift: { value: 1.14 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uOpacity;
        uniform float uLift;
        varying vec2 vUv;
        void main() {
          vec4 c = texture2D(uMap, vUv);
          if (c.a < 0.02) discard;
          // Lighter pass: gentle luminance lift + whisper-light retro shimmer
          float scan = 0.97 + 0.03 * sin(gl_FragCoord.y * 1.35);
          vec3 col = min(vec3(1.0), (c.rgb * uLift + vec3(0.025, 0.02, 0.04)) * scan);
          gl_FragColor = vec4(col, c.a * uOpacity);
        }
      `,
      transparent: true,
      depthTest: false,
      depthWrite: false
    });
  }

  function resizeRenderer() {
    // Toned-down, smoother PS1 pass (1.25x smooth instead of 2.4x blocky crunch)
    const rw = Math.max(640, Math.round(window.innerWidth));
    const rh = Math.max(400, Math.round(window.innerHeight));
    renderer.setSize(rw, rh, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.imageRendering = 'pixelated';

    // Full-res crisp pixel-art text layer
    const tw = Math.max(640, Math.round(window.innerWidth));
    const th = Math.max(400, Math.round(window.innerHeight));
    textRenderer.setSize(tw, th, false);
    textRenderer.domElement.style.width = '100%';
    textRenderer.domElement.style.height = '100%';
    updateCamera();
  }
  resizeRenderer();
  stage.appendChild(renderer.domElement);
  stage.appendChild(textRenderer.domElement);

  const psxUniformsShared = { uSnap: { value: 420.0 }, uTime: { value: 0.0 }, uMerchant: { value: 0.0 } };

  function makePSXMat(baseHex, shadowHex, rimHex = 0x8ea8ff, rimAmt = 0.24) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uBase: { value: new THREE.Color(baseHex) },
        uShadow: { value: new THREE.Color(shadowHex) },
        uRim: { value: new THREE.Color(rimHex) },
        uRimAmt: { value: rimAmt },
        uGlow: { value: 0.0 },
        uGlowCol: { value: new THREE.Color(0x7dd3c8) },
        uSnap: psxUniformsShared.uSnap,
        uMerchant: psxUniformsShared.uMerchant,
        uLightDir: { value: new THREE.Vector3(0.50, 0.86, 0.52).normalize() }
      },
      vertexShader: `
        uniform float uSnap;
        varying vec3 vNormalW; varying vec3 vViewDir; varying float vDepth;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vec4 clip = projectionMatrix * mvPos;
          if (uSnap > 10.0) {
            vec2 grid = vec2(uSnap * 1.35, uSnap);
            clip.xy = floor(clip.xy / clip.w * grid + 0.5) / grid * clip.w;
          }
          gl_Position = clip;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(-mvPos.xyz);
          vDepth = clamp((-mvPos.z - 12.0) / 14.0, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uBase; uniform vec3 uShadow; uniform vec3 uRim;
        uniform float uRimAmt; uniform float uGlow; uniform vec3 uGlowCol; uniform float uMerchant; uniform vec3 uLightDir;
        varying vec3 vNormalW; varying vec3 vViewDir; varying float vDepth;
        float bayer4(vec2 p) {
          vec2 f = mod(floor(p), 4.0); int idx = int(f.y) * 4 + int(f.x); float m = 0.0;
          if (idx==0) m=0.0; else if (idx==1) m=8.0; else if (idx==2) m=2.0; else if (idx==3) m=10.0;
          else if (idx==4) m=12.0; else if (idx==5) m=4.0; else if (idx==6) m=14.0; else if (idx==7) m=6.0;
          else if (idx==8) m=3.0; else if (idx==9) m=11.0; else if (idx==10) m=1.0; else if (idx==11) m=9.0;
          else if (idx==12) m=15.0; else if (idx==13) m=7.0; else if (idx==14) m=13.0; else m=5.0;
          return (m / 16.0) - 0.5;
        }
        void main() {
          vec3 N = normalize(vNormalW);
          float ndl = dot(N, uLightDir) * 0.5 + 0.5;
          float b = bayer4(gl_FragCoord.xy);
          float wrap = smoothstep(0.08, 0.94, ndl);
          vec3 col = mix(uShadow, uBase, wrap);
          vec3 hemi = mix(vec3(0.22, 0.16, 0.17), vec3(0.16, 0.21, 0.34), N.y * 0.5 + 0.5);
          col = col * 0.88 + hemi * 0.22;
          float fres = pow(1.0 - max(0.0, dot(N, normalize(vViewDir))), 2.1);
          vec3 rimCol = mix(uRim, vec3(0.98, 0.82, 0.15), uMerchant * 0.65);
          col += rimCol * smoothstep(0.32, 0.94, fres) * (uRimAmt + uGlow * 0.55);
          col += uGlowCol * (uGlow * 0.34);
          vec3 fogCol = mix(vec3(0.095, 0.088, 0.175), vec3(0.022, 0.018, 0.030), uMerchant);
          col = mix(col, fogCol, vDepth * 0.35);
          col = floor(clamp(col + b * 0.012, 0.0, 1.0) * 72.0) / 72.0;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
  }

  const skyMat = new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: { uTime: psxUniformsShared.uTime, uMerchant: psxUniformsShared.uMerchant },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.999, 1.0); }`,
    fragmentShader: `
      uniform float uTime; uniform float uMerchant; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 bot = vec3(0.075, 0.068, 0.135);
        vec3 mid = vec3(0.105, 0.095, 0.195);
        vec3 top = vec3(0.065, 0.082, 0.165);
        vec3 col = mix(bot, mid, smoothstep(0.0, 0.55, vUv.y));
        col = mix(col, top, smoothstep(0.55, 1.0, vUv.y));
        float glow = exp(-length((vUv - vec2(0.5, 0.44)) * vec2(1.4, 1.8)) * 2.1);
        col += vec3(0.055, 0.075, 0.115) * glow;
        vec3 mCol = mix(vec3(0.012, 0.010, 0.018), vec3(0.065, 0.048, 0.012), glow);
        col = mix(col, mCol, uMerchant * 0.92);
        vec2 sc = vUv * vec2(58.0, 34.0); vec2 id = floor(sc); vec2 f = fract(sc) - 0.5;
        float h = hash(id);
        if (h > 0.972) {
          float tw = 0.55 + 0.45 * sin(uTime * 1.6 + h * 50.0);
          vec3 sCol = mix(vec3(0.85, 0.92, 1.0), vec3(0.98, 0.82, 0.18), uMerchant);
          col += sCol * smoothstep(0.24, 0.04, length(f)) * tw * 0.55;
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const skyQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyMat);
  skyQuad.frustumCulled = false; skyQuad.renderOrder = -10;
  scene.add(skyQuad);

  // Materials
  const matInk      = makePSXMat(0x2c2646, 0x161329, 0x8ea8ff, 0.24);
  const matIron     = makePSXMat(0x3a3452, 0x1d1930, 0xe8a87c, 0.26);
  const matCauldron = makePSXMat(0x3a3452, 0x1d1930, 0xf2c97d, 0.28);
  const matPlanter  = makePSXMat(0x4f3c5c, 0x291e33, 0x86efac, 0.26);
  const matShroomA  = makePSXMat(0xc95d7e, 0x6f2d45, 0x86efac, 0.30);
  const matShroomB  = makePSXMat(0x553d78, 0x2b1e42, 0x7dd3c8, 0.30);
  const matCounter  = makePSXMat(0x4f3c5c, 0x291e33, 0xe8a87c, 0.22);
  const matVoidHead = new THREE.MeshBasicMaterial({ color: 0x100d1f });
  const matPlum     = makePSXMat(0x553d78, 0x2b1e42, 0xc4b5fd, 0.28);
  const matPaper    = makePSXMat(0xebe4dc, 0xb7adc4, 0x93c5fd, 0.16);
  const matRibbon   = makePSXMat(0xc95d7e, 0x6f2d45, 0xf2c97d, 0.26);
  const matWood     = makePSXMat(0x4f3c5c, 0x291e33, 0xe8a87c, 0.22);
  const matLog      = makePSXMat(0x634032, 0x2f1d17, 0xf2c97d, 0.28);
  const matStone    = makePSXMat(0x322d4c, 0x1b172e, 0x7dd3c8, 0.18);
  const matGold     = makePSXMat(0xf2c97d, 0xa87c3e, 0xfff3d1, 0.28);
  const matRedWire  = new THREE.MeshBasicMaterial({ color: 0x8ea8ff, wireframe: true, transparent: true, opacity: 0.20 });
  const matMintWire = new THREE.MeshBasicMaterial({ color: 0x7dd3c8, wireframe: true, transparent: true, opacity: 0.34 });
  const matGoldWire = new THREE.MeshBasicMaterial({ color: 0xfacc15, wireframe: true, transparent: true, opacity: 0.44 });
  const matVioWire  = new THREE.MeshBasicMaterial({ color: 0xc4b5fd, wireframe: true, transparent: true, opacity: 0.32 });
  const matOutWhite = new THREE.MeshBasicMaterial({ color: 0x130f22, side: THREE.BackSide });
  const matOutRed   = new THREE.MeshBasicMaterial({ color: 0x2a2344, side: THREE.BackSide });

  matPlanter.uniforms.uGlowCol.value.setHex(0x86efac);
  matShroomA.uniforms.uGlowCol.value.setHex(0x86efac);
  matShroomB.uniforms.uGlowCol.value.setHex(0x86efac);
  matCauldron.uniforms.uGlowCol.value.setHex(0xfacc15);
  matCounter.uniforms.uGlowCol.value.setHex(0x7dd3c8);

  function addPart(parent, geo, mat, pos = [0,0,0], rot = null, outMode = 'white', outScale = 1.05) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    parent.add(m);
    if (outMode) {
      const om = new THREE.Mesh(geo, outMode === 'red' ? matOutRed : matOutWhite);
      om.scale.setScalar(outScale);
      m.add(om);
    }
    return m;
  }

  const interactables = [];
  function registerHit(mesh, kind, extra = null) {
    mesh.userData = { kind, extra };
    interactables.push(mesh);
  }

  // Helper: Large, crisp, NO-PANEL 3D text sprite
  const PIX_FONT = '"Silkscreen", "Courier New", monospace';
  const allPixelRedraws = [];

  function drawPixText(g, txt, x, y, sizePx, col, shadowOff = 4, align = 'center') {
    g.imageSmoothingEnabled = false;
    g.font = `700 ${sizePx}px ${PIX_FONT}`;
    g.textAlign = align;
    g.textBaseline = 'middle';
    // Crisp hard pixel-art drop shadow (no muddy blur)
    g.fillStyle = '#090714';
    g.fillText(txt, Math.round(x + shadowOff), Math.round(y + shadowOff));
    g.fillStyle = 'rgba(9, 7, 20, 0.55)';
    g.fillText(txt, Math.round(x + shadowOff * 0.5), Math.round(y + shadowOff * 1.35));
    g.fillStyle = col;
    g.fillText(txt, Math.round(x), Math.round(y));
  }

  function makeNoPanelTextSprite(initialText, colorHex, scaleX = 2.6, scaleY = 0.72) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 144;
    const g = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, opacity: 0.99 });
    const sp = new THREE.Sprite(mat);
    sp.renderOrder = 20;
    sp.scale.set(scaleX, scaleY, 1);
    let lastKey = '';
    let curTxt = initialText, curCol = colorHex;
    const render = (force = false) => {
      const key = curTxt + '|' + curCol;
      if (!force && key === lastKey) return;
      lastKey = key;
      g.clearRect(0, 0, 512, 144);
      drawPixText(g, curTxt, 256, 70, 52, curCol, 5, 'center');
      tex.needsUpdate = true;
    };
    sp.userData.setText = (txt, col = colorHex) => {
      curTxt = txt; curCol = col;
      render(false);
    };
    allPixelRedraws.push(() => render(true));
    render(true);
    return sp;
  }

  // =========================================================================
  // 6. FACELESS WITCH (EVENT-DRIVEN ASCII FACIAL EXPRESSIONS)
  // =========================================================================
  function makeGlyphTex(glyph, colorHex, fontSize = 152) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    const draw = () => {
      g.clearRect(0, 0, 256, 256);
      drawPixText(g, glyph, 128, 132, Math.round(fontSize * 0.78), colorHex, 8, 'center');
      t.needsUpdate = true;
    };
    allPixelRedraws.push(draw);
    draw();
    return t;
  }
  const EXPRS = {
    smug:  { L: makeGlyphTex('>', '#8ea8ff', 186), R: makeGlyphTex('<', '#8ea8ff', 186), M: makeGlyphTex('_', '#c4b5fd', 124) },
    happy: { L: makeGlyphTex('^', '#7dd3c8', 190), R: makeGlyphTex('^', '#7dd3c8', 190), M: makeGlyphTex('w', '#a5f3fc', 120) },
    cast:  { L: makeGlyphTex('*', '#f2c97d', 188), R: makeGlyphTex('*', '#f2c97d', 188), M: makeGlyphTex('o', '#fde68a', 112) },
    coin:  { L: makeGlyphTex('$', '#facc15', 182), R: makeGlyphTex('$', '#facc15', 182), M: makeGlyphTex('w', '#fde047', 118) }
  };
  const matEyeL = new THREE.MeshBasicMaterial({ map: EXPRS.smug.L, transparent: true, depthWrite: false });
  const matEyeR = new THREE.MeshBasicMaterial({ map: EXPRS.smug.R, transparent: true, depthWrite: false });
  const matMouth = new THREE.MeshBasicMaterial({ map: EXPRS.smug.M, transparent: true, depthWrite: false });

  // =========================================================================
  // 6B. 30-BONE RIGGED WITCH CATGIRL + CRISP PIXEL ATLAS & PS1 FLAT SHADER
  // =========================================================================
  const BONE_NAMES = [
    'root', 'hips', 'spine', 'chest', 'neck', 'head',
    'shoulderL', 'upperArmL', 'lowerArmL', 'handL',
    'shoulderR', 'upperArmR', 'lowerArmR', 'handR',
    'upperLegL', 'lowerLegL', 'footL',
    'upperLegR', 'lowerLegR', 'footR',
    'earL', 'earR', 'hairL', 'hairR', 'hairBack', 'headAcc',
    'tail1', 'tail2', 'tail3', 'tail4',
  ];
  const WB = {};
  BONE_NAMES.forEach((n, i) => (WB[n] = i));
  const HEAD_CY = 1.76, HEAD_RX = 0.48, HEAD_RY = 0.44, HEAD_RZ = 0.43;

  function createWitchSkeleton() {
    const bones = BONE_NAMES.map((name) => { const bn = new THREE.Bone(); bn.name = name; return bn; });
    function link(p, c, x, y, z) { bones[p].add(bones[c]); bones[c].position.set(x, y, z); }
    link(WB.root, WB.hips, 0, 0.82, 0);
    link(WB.hips, WB.spine, 0, 0.16, 0);
    link(WB.spine, WB.chest, 0, 0.16, 0);
    link(WB.chest, WB.neck, 0, 0.12, 0);
    link(WB.neck, WB.head, 0, 0.08, 0);
    link(WB.chest, WB.shoulderL, 0.16, 0.08, 0);
    link(WB.shoulderL, WB.upperArmL, 0.10, -0.02, 0);
    link(WB.upperArmL, WB.lowerArmL, 0.23, -0.17, 0.01);
    link(WB.lowerArmL, WB.handL, 0.22, -0.17, 0.02);
    link(WB.chest, WB.shoulderR, -0.16, 0.08, 0);
    link(WB.shoulderR, WB.upperArmR, -0.10, -0.02, 0);
    link(WB.upperArmR, WB.lowerArmR, -0.23, -0.17, 0.01);
    link(WB.lowerArmR, WB.handR, -0.22, -0.17, 0.02);
    link(WB.hips, WB.upperLegL, 0.135, -0.03, 0);
    link(WB.upperLegL, WB.lowerLegL, 0.040, -0.31, 0.01);
    link(WB.lowerLegL, WB.footL, 0.045, -0.36, 0.01);
    link(WB.hips, WB.upperLegR, -0.135, -0.03, 0);
    link(WB.upperLegR, WB.lowerLegR, -0.040, -0.31, 0.01);
    link(WB.lowerLegR, WB.footR, -0.045, -0.36, 0.01);
    link(WB.head, WB.earL, 0.30, 0.82, 0.02);
    link(WB.head, WB.earR, -0.30, 0.82, 0.02);
    link(WB.head, WB.hairL, 0.46, 0.34, 0.0);
    link(WB.head, WB.hairR, -0.46, 0.34, 0.0);
    link(WB.head, WB.hairBack, 0.0, 0.30, -0.44);
    link(WB.head, WB.headAcc, -0.08, 1.05, -0.06);
    link(WB.hips, WB.tail1, 0, -0.02, -0.20);
    link(WB.tail1, WB.tail2, 0, -0.06, -0.26);
    link(WB.tail2, WB.tail3, 0, 0.10, -0.24);
    link(WB.tail3, WB.tail4, 0, 0.20, -0.15);
    bones.forEach((bn) => { bn.userData.restPos = bn.position.clone(); bn.userData.restRot = bn.rotation.clone(); });
    return { bones, skeleton: new THREE.Skeleton(bones) };
  }

  class WitchSkinnedBuilder {
    constructor() {
      this.positions = []; this.colors = []; this.uvZones = [];
      this.skinIndices = []; this.skinWeights = []; this.indices = [];
      this.currentZone = 'cloth';
    }
    setZone(z) { this.currentZone = z; }
    addVertex(x, y, z, hexColor, weights) {
      const idx = this.positions.length / 3;
      this.positions.push(x, y, z);
      this.uvZones.push(this.currentZone);
      const c = new THREE.Color(hexColor);
      this.colors.push(c.r, c.g, c.b);
      const sorted = weights.filter((w) => w[1] > 0.0001).sort((a, b) => b[1] - a[1]).slice(0, 4);
      let sum = 0; for (let i = 0; i < sorted.length; i++) sum += sorted[i][1];
      if (sum <= 0) { sorted.push([0, 1]); sum = 1; }
      for (let i = 0; i < 4; i++) {
        this.skinIndices.push(i < sorted.length ? sorted[i][0] : 0);
        this.skinWeights.push(i < sorted.length ? sorted[i][1] / sum : 0);
      }
      return idx;
    }
    addTri(a, b, c) { this.indices.push(a, b, c); }
    addQuad(a, b, c, d) { this.indices.push(a, b, c, a, c, d); }
    addLoftRings(rings, hexOrFn, weightFn, capStart = true, capEnd = true) {
      const numRings = rings.length, N = rings[0].length, ringIndices = [];
      for (let r = 0; r < numRings; r++) {
        const t = numRings > 1 ? r / (numRings - 1) : 0, row = [];
        for (let i = 0; i < N; i++) {
          const p = rings[r][i];
          const col = typeof hexOrFn === 'function' ? hexOrFn(r, i, p, t) : hexOrFn;
          row.push(this.addVertex(p[0], p[1], p[2], col, weightFn(r, i, p, t)));
        }
        ringIndices.push(row);
      }
      for (let r = 0; r < numRings - 1; r++) {
        for (let i = 0; i < N; i++) {
          const next = (i + 1) % N;
          this.addQuad(ringIndices[r][i], ringIndices[r][next], ringIndices[r + 1][next], ringIndices[r + 1][i]);
        }
      }
      if (capStart && N >= 3) {
        const c = [0, 0, 0];
        for (let i = 0; i < N; i++) { c[0] += rings[0][i][0] / N; c[1] += rings[0][i][1] / N; c[2] += rings[0][i][2] / N; }
        const ci = this.addVertex(c[0], c[1], c[2], typeof hexOrFn === 'function' ? hexOrFn(0, 0, c, 0) : hexOrFn, weightFn(0, 0, c, 0));
        for (let i = 0; i < N; i++) this.addTri(ci, ringIndices[0][(i + 1) % N], ringIndices[0][i]);
      }
      if (capEnd && N >= 3) {
        const l = numRings - 1, c = [0, 0, 0];
        for (let i = 0; i < N; i++) { c[0] += rings[l][i][0] / N; c[1] += rings[l][i][1] / N; c[2] += rings[l][i][2] / N; }
        const ci = this.addVertex(c[0], c[1], c[2], typeof hexOrFn === 'function' ? hexOrFn(l, 0, c, 1) : hexOrFn, weightFn(l, 0, c, 1));
        for (let i = 0; i < N; i++) this.addTri(ci, ringIndices[l][i], ringIndices[l][(i + 1) % N]);
      }
    }
    static makeRing(cx, cy, cz, rx, rz, sides, angleOffset = 0, flattenFront = 0) {
      const pts = [];
      for (let i = 0; i < sides; i++) {
        const a = angleOffset + (i / sides) * Math.PI * 2;
        let z = cz + Math.sin(a) * rz;
        if (flattenFront > 0 && Math.sin(a) > 0) z -= Math.sin(a) * rz * flattenFront;
        pts.push([cx + Math.cos(a) * rx, cy, z]);
      }
      return pts;
    }
    addSpike(basePts, apex, hexColor, baseW, apexW) {
      const bi = basePts.map((p) => this.addVertex(p[0], p[1], p[2], hexColor, baseW));
      const ai = this.addVertex(apex[0], apex[1], apex[2], hexColor, apexW || baseW);
      for (let i = 0; i < basePts.length; i++) this.addTri(bi[i], bi[(i + 1) % basePts.length], ai);
      for (let i = 1; i < basePts.length - 1; i++) this.addTri(bi[0], bi[i + 1], bi[i]);
    }
    addPolyChunk(cx, cy, cz, rx, ry, rz, detail, hexColor, weights, rotY = 0) {
      const geo = new THREE.IcosahedronGeometry(1, detail);
      const pos = geo.attributes.position, cos = Math.cos(rotY), sin = Math.sin(rotY), m = [];
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i) * rx, y = pos.getY(i) * ry, z = pos.getZ(i) * rz;
        m.push(this.addVertex(cx + x * cos - z * sin, cy + y, cz + x * sin + z * cos, hexColor, weights));
      }
      if (geo.index) for (let i = 0; i < geo.index.count; i += 3) this.addTri(m[geo.index.getX(i)], m[geo.index.getX(i + 1)], m[geo.index.getX(i + 2)]);
      else for (let i = 0; i < pos.count; i += 3) this.addTri(m[i], m[i + 1], m[i + 2]);
      geo.dispose();
    }
    build() {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
      const uvs = new Float32Array((this.positions.length / 3) * 2);
      const pad = 0.02, span = 0.46;
      for (let i = 0; i < this.positions.length / 3; i++) {
        const px = this.positions[i * 3], py = this.positions[i * 3 + 1], pz = this.positions[i * 3 + 2];
        const zone = this.uvZones[i] || 'cloth';
        let lu = (Math.atan2(px, pz) / (Math.PI * 2) + 0.5) % 1.0; if (lu < 0) lu += 1.0;
        let lv = zone === 'hair' ? Math.max(0, Math.min(1, (py - 0.65) / 1.65)) : ((py * 0.65) % 1.0 + 1.0) % 1.0;
        if (zone === 'hair') lu = (lu * 2.0) % 1.0;
        let ox = 0.5, oy = 0.5;
        if (zone === 'hair') { ox = 0; oy = 0.5; }
        else if (zone === 'skin') { ox = 0; oy = 0; }
        else if (zone === 'metal') { ox = 0.5; oy = 0; }
        uvs[i * 2] = ox + pad + lu * span;
        uvs[i * 2 + 1] = oy + pad + lv * span;
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.skinIndices, 4));
      geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.skinWeights, 4));
      geo.setIndex(this.indices);
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      return geo;
    }
  }

  // Bright, flat, non-blurred hand-drawn 128x128 character atlas (zero blur/gradients)
  function createWitchCrispAtlas() {
    const S = 128, Q = 64, cvs = document.createElement('canvas');
    cvs.width = S; cvs.height = S;
    const ctx = cvs.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    // Q1: HAIR (bright flat hand-drawn vertical ink strands + crisp highlight band)
    ctx.fillStyle = '#ece6fa'; ctx.fillRect(0, 0, Q, Q);
    const locks = ['#e2daf7', '#f5f2ff', '#d6cbed', '#ffffff', '#e8e1fa'];
    for (let x = 0; x < Q; x += 2) { ctx.fillStyle = locks[(x >> 1) % locks.length]; ctx.fillRect(x, 0, 2, Q); }
    ctx.fillStyle = '#a494c7';
    for (let x = 3; x < Q; x += 6) ctx.fillRect(x, 0, 1, Q);
    ctx.fillStyle = '#ffffff';
    for (let x = 0; x < Q; x += 4) { const y = x % 8 === 0 ? 12 : 15; ctx.fillRect(x, y, 3, 6); ctx.fillRect(x + 1, y + 7, 2, 2); }
    ctx.fillStyle = '#c5b7e0'; ctx.fillRect(0, 0, Q, 5);
    // Q2: CLOTH (bright flat hand-drawn woven lines)
    ctx.fillStyle = '#f6f3fc'; ctx.fillRect(Q, 0, Q, Q);
    ctx.fillStyle = '#dfd8ed';
    for (let y = 0; y < Q; y += 6) ctx.fillRect(Q, y, Q, 1);
    for (let x = Q; x < S; x += 8) ctx.fillRect(x, 0, 1, Q);
    ctx.fillStyle = '#ffffff';
    for (let y = 3; y < Q; y += 12) for (let x = Q + ((y >> 2) % 2) * 4; x < S; x += 8) ctx.fillRect(x, y, 2, 1);
    // Q3: SKIN (pure bright flat porcelain)
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, Q, Q, Q);
    // Q4: METAL / BOOTS / BUCKLE (bright flat hand-drawn shine bands)
    ctx.fillStyle = '#ebe8f5'; ctx.fillRect(Q, Q, Q, Q);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(Q + 5, Q + 6, Q - 10, 10); ctx.fillRect(Q + 12, Q + 22, Q - 24, 5);
    ctx.fillStyle = '#c5bfd8'; ctx.fillRect(Q, Q + 46, Q, 18);

    const tex = new THREE.CanvasTexture(cvs);
    tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.generateMipmaps = false;
    tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  }

  const WITCH_ATLAS = createWitchCrispAtlas();
  const witchUniforms = {
    uTime: { value: 0 },
    uStepTime: { value: 0 },
    uLightDir: { value: new THREE.Vector3(0.45, 0.72, 0.55).normalize() },
    uMap: { value: WITCH_ATLAS },
  };
  const witchSkinnedVert = `
    varying vec2 vUv; varying vec3 vColor; varying vec3 vWorldNormal;
    #include <common>
    #include <skinning_pars_vertex>
    void main() {
      vUv = uv; vColor = color;
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
    }
  `;
  function createWitchPS1Mat() {
    return new THREE.ShaderMaterial({
      uniforms: { uMap: witchUniforms.uMap, uLightDir: witchUniforms.uLightDir },
      vertexShader: witchSkinnedVert,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform vec3 uLightDir;
        varying vec2 vUv; varying vec3 vColor; varying vec3 vWorldNormal;
        void main() {
          vec3 texCol = texture2D(uMap, vUv).rgb;
          float ndl = dot(normalize(vWorldNormal), normalize(uLightDir));
          float cel = ndl > 0.08 ? 1.18 : (ndl > -0.28 ? 1.04 : 0.90);
          gl_FragColor = vec4(vColor * texCol * cel, 1.0);
        }
      `,
      skinning: true, vertexColors: true, side: THREE.DoubleSide,
    });
  }
  function createWitchOutlineMat(colorHex = 0x080612) {
    return new THREE.ShaderMaterial({
      uniforms: { uOutlineColor: { value: new THREE.Color(colorHex) }, uOutlineWidth: { value: 0.025 }, uStepTime: witchUniforms.uStepTime },
      vertexShader: `
        uniform float uOutlineWidth; uniform float uStepTime;
        #include <common>
        #include <skinning_pars_vertex>
        float hash31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
        void main() {
          #include <beginnormal_vertex>
          #include <skinbase_vertex>
          #include <skinnormal_vertex>
          #include <begin_vertex>
          #include <skinning_vertex>
          float n1 = hash31(floor(position * 14.0) + vec3(uStepTime * 1.7));
          float n2 = hash31(floor(position * 14.0) + vec3(uStepTime * 2.9 + 17.3));
          transformed += normalize(objectNormal) * (uOutlineWidth * (0.8 + n1 * 0.5)) + vec3(n1 - 0.5, n2 - 0.5, (n1 - n2) * 0.5) * 0.008;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
        }
      `,
      fragmentShader: `uniform vec3 uOutlineColor; void main() { gl_FragColor = vec4(uOutlineColor, 1.0); }`,
      skinning: true, side: THREE.BackSide,
    });
  }

  // R4TMAKER FPEDoll (direct port via shared/rat-doll.js), same wiring as r4tmaker applyCharacter().
  let fpeDoll = null;
  function buildNewWitchModel(look) {
    const L = look || ratLook || FALLBACK_LOOK;
    const data = (L && L.data) || (RC ? RC.defaultData() : null);
    const group = new THREE.Group();
    group.name = 'br3wFpeDoll';
    if (!RD || !RC || !data) return { group, doll: null, basePelvisY: 1.04 };
    if (!fpeDoll) fpeDoll = new RD.FPEDoll();
    const doll = fpeDoll;
    doll.config = { ...RC.DEFAULT_CONFIG, ...(data.cfg || {}) };
    doll.tone = RC.BODY_TONES.find((t) => t.id === doll.config.body) || RC.BODY_TONES[0];
    const styleIndex = Math.max(0, RC.SHADER_IDS.indexOf(data.fx));
    const paletteIndex = Math.max(0, RC.PALETTES.findIndex((p) => p.id === data.pal));
    doll.colors = JSON.parse(JSON.stringify(data.colors || {}));
    doll.proportions = { ...RD.DEFAULT_PROPORTIONS, ...(data.props || {}) };
    doll.setPose(data.pose || 'stand');
    doll.applyLook(styleIndex, paletteIndex);
    doll.setPattern(Math.max(0, RC.PATTERN_IDS.indexOf(data.pat)));
    doll.rebuild();
    doll.refreshFace(true);
    doll.setRigVisible(false);
    group.add(doll.root);
    // Previous br3w protagonist group used 0.95 scale in the diorama.
    group.scale.setScalar(0.95);
    return { group, doll, basePelvisY: doll.J.body ? doll.J.body.position.y : 1.04 };
  }
  let witchRig = buildNewWitchModel(ratLook);
  const witchRoot = new THREE.Group();
  const witchBody = new THREE.Group();
  witchBody.add(witchRig.group);
  witchRoot.add(witchBody);
  // Safe proxy nodes for any legacy references
  const headGroup = new THREE.Group();
  const armL = new THREE.Group();
  const armR = new THREE.Group();
  const starCharm = new THREE.Group();
  witchRoot.position.set(0.0, 0.04, -1.25);
  scene.add(witchRoot);

  function rebuildWitch(nextLook) {
    ratLook = nextLook || (RC ? RC.resolve(RC.load()) : ratLook);
    if (witchRig && witchRig.group) witchBody.remove(witchRig.group);
    // Reuse fpeDoll: FPEDoll.rebuild() disposes old geometries; materials stay shared.
    witchRig = buildNewWitchModel(ratLook);
    witchBody.add(witchRig.group);
  }
  if (RC && RC.subscribe) {
    RC.subscribe((look) => {
      if (look && (!ratLook || look.key !== ratLook.key)) rebuildWitch(look);
    });
  }

  let lastWitchT = 0;
  function animateWitchRig(tSec, bounceVal) {
    const doll = witchRig && witchRig.doll;
    if (!doll) return;
    const dt = Math.min(0.05, Math.max(0.001, tSec - lastWitchT));
    lastWitchT = tSec;
    // r4tmaker update() drives shader time, saved pose, idle sway, blink, ears, mane and skirt.
    doll.update(tSec, dt);
    const J = doll.J;
    const swirl = tSec * 2.8 * (1.0 + (bounceVal || 0) * 0.8);
    if (J.body) J.body.position.y = (witchRig.basePelvisY || 1.04) + (bounceVal || 0) * 0.14;
    // Light alchemy stir on top of the saved pose.
    if (J.armR) J.armR.rotation.x += Math.sin(swirl) * 0.10;
    if (J.elbowR) J.elbowR.rotation.x += Math.cos(swirl) * 0.12;
    if (J.head) J.head.rotation.y += Math.sin(tSec * 0.9) * 0.08;
  }

  // =========================================================================
  // 7. DIORAMA FLOOR WITH BAKED-IN LEDGER (COINS, ACT, STOCK, BREWS/COLLECTS)
  // =========================================================================
  const shopGroup = new THREE.Group();
  scene.add(shopGroup);

  // Flat, non-blurred hand-drawn shop floor & wall textures (zero gradients/blur)
  function makeHandDrawnFloorTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.fillStyle = '#1b1830'; g.fillRect(0, 0, 128, 128);
    // Crisp flat hand-drawn flagstone seams (subtle, low visual noise)
    g.fillStyle = '#241f3d';
    g.fillRect(2, 2, 60, 60); g.fillRect(66, 2, 60, 60);
    g.fillRect(2, 66, 60, 60); g.fillRect(66, 66, 60, 60);
    g.fillStyle = '#2d274c';
    g.fillRect(6, 6, 18, 2); g.fillRect(72, 70, 22, 2);
    const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.generateMipmaps = false;
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 4);
    return t;
  }
  function makeHandDrawnWallTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.fillStyle = '#141126'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#1c1836';
    for (let y = 0; y < 128; y += 32) g.fillRect(0, y, 128, 2);
    g.fillStyle = '#211c3f';
    g.fillRect(8, 36, 48, 24); g.fillRect(70, 68, 48, 24);
    const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.generateMipmaps = false;
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2);
    return t;
  }
  const flatFloorMat = new THREE.MeshBasicMaterial({ map: makeHandDrawnFloorTex() });
  const flatWallMat  = new THREE.MeshBasicMaterial({ map: makeHandDrawnWallTex() });

  // Generous expanded store plinth (16.8 x 14.6) with wide open space for diegetic upgrades
  const shopPlinth = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.64, 14.6), flatFloorMat);
  shopPlinth.position.set(0, -0.34, 0.45);
  shopGroup.add(shopPlinth);
  const plinthEdge = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(16.84, 0.66, 14.64)),
    new THREE.LineBasicMaterial({ color: 0x7dd3c8, transparent: true, opacity: 0.55 })
  );
  plinthEdge.position.copy(shopPlinth.position);
  shopGroup.add(plinthEdge);
  const floorWire = new THREE.Group();
  floorWire.visible = false;
  shopGroup.add(floorWire);

  // =========================================================================
  // 7B. LARGE TRANSPARENT FOREGROUND DATA-STREAM HIGHWAY (PASS + ENTER)
  // =========================================================================
  function createNumericStreamTexture() {
    const cvs = document.createElement('canvas');
    cvs.width = 512; cvs.height = 160;
    const ctx = cvs.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    // Fully transparent background — only crisp hand-drawn numeric-shaded glyphs & subtle lane rules!
    ctx.clearRect(0, 0, 512, 160);
    ctx.fillStyle = 'rgba(125, 211, 200, 0.16)';
    for (let x = 0; x < 512; x += 28) ctx.fillRect(x, 79, 14, 2);
    const tokens = ['01', '3.14', '0x7F', '∑', '∞', '∂t', '0.618', '2.71', '1/0', 'f(x)', 'Ψ', '∇×E', '0011', 'e^iπ', 'Δx'];
    const rowY = [22, 50, 80, 110, 138];
    const rowShade = ['rgba(125,211,200,0.34)', 'rgba(165,180,252,0.58)', 'rgba(158,245,234,0.82)', 'rgba(196,181,253,0.58)', 'rgba(125,211,200,0.34)'];
    ctx.font = 'bold 15px monospace';
    ctx.textBaseline = 'middle';
    rowY.forEach((ry, ri) => {
      ctx.fillStyle = rowShade[ri];
      let x = (ri * 41) % 64;
      let ti = ri * 3;
      while (x < 512) {
        const tok = tokens[ti % tokens.length];
        ctx.fillText(tok, x, ry);
        x += 42 + (ti % 3) * 16;
        ti++;
      }
    });
    const tex = new THREE.CanvasTexture(cvs);
    tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.generateMipmaps = false;
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.8, 1);
    return tex;
  }

  function makeBr3wPixelFnSprite(sym, fgHex, borderHex) {
    const c = document.createElement('canvas'); c.width = 144; c.height = 60;
    const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 144, 60);
    ctx.fillStyle = 'rgba(11, 9, 24, 0.72)';
    ctx.fillRect(6, 8, 132, 44);
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 3;
    ctx.strokeRect(7, 9, 130, 42);
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = fgHex;
    ctx.fillText(sym, 72, 31);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.generateMipmaps = false;
    return tex;
  }

  const dataStreamGroup = new THREE.Group();
  shopGroup.add(dataStreamGroup);
  const numericStreamTex = createNumericStreamTexture();
  // Large transparent foreground highway in front of the expanded store
  const streamBelt = new THREE.Mesh(
    new THREE.PlaneGeometry(23.0, 2.65),
    new THREE.MeshBasicMaterial({ map: numericStreamTex, side: THREE.DoubleSide, transparent: true, opacity: 0.88, depthWrite: false })
  );
  streamBelt.rotation.x = -Math.PI / 2;
  streamBelt.position.set(0.0, 0.04, 8.45);
  dataStreamGroup.add(streamBelt);

  // Pure parallel transparent highway (no bars/rails): ambient passersby cruise straight past;
  // real customer functions spawn ON this parallel highway and turn into the store when they reach it!
  const br3wStreamFns = ['∞', 'E=mc²', 'B(t)', 'f(x)', 'Ψ(x)', '1/0', '∑n', '∂/∂t'].map((sym, idx) => {
    const isMint = idx % 2 === 0;
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeBr3wPixelFnSprite(sym, isMint ? '#7dd3c8' : '#c4b5fd', isMint ? '#7dd3c8' : '#8ea8ff'),
      transparent: true, depthWrite: false,
    }));
    spr.scale.set(1.12, 0.46, 1);
    spr.userData = { offset: idx / 8, laneZ: 7.75 + (idx % 3) * 0.68 };
    dataStreamGroup.add(spr);
    return spr;
  });

  // BAKED-IN DIORAMA FLOOR LEDGER (Front apron, zero DOM HUD!)
  // Expanded flat hand-drawn cutaway walls (generous room for diegetic upgrades)
  const backWallMesh = new THREE.Mesh(new THREE.BoxGeometry(16.6, 4.85, 0.26), flatWallMat);
  backWallMesh.position.set(0, 2.42, -6.65);
  shopGroup.add(backWallMesh);
  const leftWallMesh = new THREE.Mesh(new THREE.BoxGeometry(0.26, 4.85, 14.2), flatWallMat);
  leftWallMesh.position.set(-8.28, 2.42, 0.35);
  shopGroup.add(leftWallMesh);

  // Wall-Projected Hover Text Display (projected cleanly on Back Wall + Left Wall instead of floating room sprites)
  const hoverWallCvs = document.createElement('canvas');
  hoverWallCvs.width = 768; hoverWallCvs.height = 144;
  const hoverWallCtx = hoverWallCvs.getContext('2d');
  const hoverWallTex = new THREE.CanvasTexture(hoverWallCvs);
  hoverWallTex.magFilter = THREE.NearestFilter; hoverWallTex.minFilter = THREE.NearestFilter; hoverWallTex.generateMipmaps = false;
  const backWallHoverProj = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 1.25),
    new THREE.MeshBasicMaterial({ map: hoverWallTex, transparent: true, opacity: 0.96, depthWrite: false })
  );
  backWallHoverProj.position.set(0.0, 1.75, -6.48);
  shopGroup.add(backWallHoverProj);

  const leftWallHoverProj = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.05),
    new THREE.MeshBasicMaterial({ map: hoverWallTex, transparent: true, opacity: 0.92, depthWrite: false })
  );
  leftWallHoverProj.rotation.y = Math.PI / 2;
  leftWallHoverProj.position.set(-8.10, 2.45, 0.55);
  shopGroup.add(leftWallHoverProj);

  let _lastWallHoverKey = '';
  function drawWallHoverProjection(title, subtitle, colorHex) {
    const key = title + '|' + subtitle + '|' + colorHex;
    if (key === _lastWallHoverKey) return;
    _lastWallHoverKey = key;
    hoverWallCtx.clearRect(0, 0, 768, 144);
    if (!title) { hoverWallTex.needsUpdate = true; return; }
    hoverWallCtx.imageSmoothingEnabled = false;
    hoverWallCtx.fillStyle = 'rgba(10, 8, 22, 0.55)';
    hoverWallCtx.fillRect(16, 14, 736, 116);
    hoverWallCtx.strokeStyle = colorHex || '#7dd3c8';
    hoverWallCtx.lineWidth = 4;
    hoverWallCtx.strokeRect(18, 16, 732, 112);
    hoverWallCtx.font = '700 44px "Silkscreen", "Courier New", monospace';
    hoverWallCtx.textAlign = 'center'; hoverWallCtx.textBaseline = 'middle';
    hoverWallCtx.fillStyle = colorHex || '#7dd3c8';
    hoverWallCtx.fillText(title, 384, subtitle ? 56 : 74);
    if (subtitle) {
      hoverWallCtx.font = '700 22px "Silkscreen", "Courier New", monospace';
      hoverWallCtx.fillStyle = '#e6e2f5';
      hoverWallCtx.fillText(subtitle, 384, 102);
    }
    hoverWallTex.needsUpdate = true;
  }

  // 1. 3D BACK WALL HUD (CR, ACT, SHELF, RATE, STREAK behind the witch)
  const wallCanvas = document.createElement('canvas');
  wallCanvas.width = 1024; wallCanvas.height = 280;
  const wallCtx = wallCanvas.getContext('2d');
  const wallTex = new THREE.CanvasTexture(wallCanvas);
  wallTex.magFilter = THREE.NearestFilter; wallTex.minFilter = THREE.NearestFilter;
  const backWallHud = new THREE.Mesh(
    new THREE.PlaneGeometry(6.6, 1.80),
    makeLightTextMat(wallTex, 0.99)
  );
  backWallHud.position.set(0.0, 3.55, -6.46);
  backWallHud.renderOrder = 6;
  textScene.add(backWallHud);

  // 2. SHROOM PROJECTION ON THE SIDE OF THE MUSHROOMS
  const shroomSideCanvas = document.createElement('canvas');
  shroomSideCanvas.width = 512; shroomSideCanvas.height = 192;
  const shroomSideCtx = shroomSideCanvas.getContext('2d');
  const shroomSideTex = new THREE.CanvasTexture(shroomSideCanvas);
  shroomSideTex.magFilter = THREE.NearestFilter; shroomSideTex.minFilter = THREE.NearestFilter;
  const shroomSideTag = new THREE.Mesh(
    new THREE.PlaneGeometry(2.25, 0.84),
    makeLightTextMat(shroomSideTex, 0.99)
  );
  shroomSideTag.position.set(3.52, 0.88, 1.24);
  shroomSideTag.rotation.y = Math.PI * 0.22;
  shroomSideTag.renderOrder = 10;
  textScene.add(shroomSideTag);

  // 3. ELIXIR (+ CHARM / RELIC) PROJECTION ON THE SIDE OF THE POTION / CAULDRON
  const potionSideCanvas = document.createElement('canvas');
  potionSideCanvas.width = 512; potionSideCanvas.height = 256;
  const potionSideCtx = potionSideCanvas.getContext('2d');
  const potionSideTex = new THREE.CanvasTexture(potionSideCanvas);
  potionSideTex.magFilter = THREE.NearestFilter; potionSideTex.minFilter = THREE.NearestFilter;
  const potionSideTag = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 1.18),
    makeLightTextMat(potionSideTex, 0.99)
  );
  potionSideTag.position.set(-3.22, 1.05, 1.62);
  potionSideTag.rotation.y = Math.PI * 0.24;
  potionSideTag.renderOrder = 10;
  textScene.add(potionSideTag);

  let lastFloorHash = '';
  function drawFloorLedger(force = false) {
    const caps = getCaps();
    const owned = countOwnedNodes();
    const recLabel = state.activeRecipe.toUpperCase();
    const hash = [
      Math.floor(state.coin), Math.floor(state.coinPerSecSmooth), state.streak, state.act, state.rep, state.seals,
      Math.floor(state.reagents), caps.reagents, state.stock.elixir, caps.elixir, state.stock.charm, caps.charm,
      state.stock.relic, caps.relic, owned, recLabel, inSweetSpot() ? 1 : 0, getHarvestYield()
    ].join('|');
    if (!force && hash === lastFloorHash) return;
    lastFloorHash = hash;

    // A. Back Wall 3D Pixel-Art HUD (CR, ACT, SHELF)
    const wg = wallCtx;
    wg.clearRect(0, 0, 1024, 280);
    drawPixText(wg, `${fmt(state.coin)} CR`, 512, 74, 82, '#ffe09c', 6, 'center');
    const actStr = `${ACTS[state.act].name} // REP ${fmt(state.rep)}` + (state.seals > 0 ? ` // SEALS ${fmt(state.seals)}` : '');
    drawPixText(wg, actStr, 512, 166, 36, '#9eeae2', 4, 'center');
    const shelfStr = `SHELF ${owned}/220   +${fmt(state.coinPerSecSmooth)}/S   X${getStreakMult().toFixed(2)}`;
    drawPixText(wg, shelfStr, 512, 228, 30, '#ddd6fe', 4, 'center');
    wallTex.needsUpdate = true;

    // B. Shroom Projection beside the Mushrooms
    const sg = shroomSideCtx;
    sg.clearRect(0, 0, 512, 192);
    const lowShroom = state.reagents < getRecipeCost(state.activeRecipe);
    drawPixText(sg, 'SHROOM', 24, 54, 42, lowShroom ? '#fde047' : '#a7f3d0', 4, 'left');
    drawPixText(sg, `${Math.floor(state.reagents)}/${caps.reagents} (+${getHarvestYield()})`, 24, 122, 40, lowShroom ? '#fde047' : '#f8f5ff', 4, 'left');
    shroomSideTex.needsUpdate = true;

    // C. Elixir / Charm / Relic Projection beside the Cauldron
    const pg = potionSideCtx;
    pg.clearRect(0, 0, 512, 256);
    const hq = inSweetSpot();
    const elxMark = state.activeRecipe === 'elixir' ? '>' : ' ';
    drawPixText(pg, `${elxMark}ELIXIR ${state.stock.elixir}/${caps.elixir}`, 24, 56, 38, hq && state.activeRecipe === 'elixir' ? '#fde047' : '#f5a3bd', 4, 'left');
    let nextY = 122;
    if (isRecipeUnlocked('charm')) {
      const chMark = state.activeRecipe === 'charm' ? '>' : ' ';
      drawPixText(pg, `${chMark}CHARM ${state.stock.charm}/${caps.charm}`, 24, nextY, 34, hq && state.activeRecipe === 'charm' ? '#fde047' : '#9eeae2', 4, 'left');
      nextY += 60;
    }
    if (isRecipeUnlocked('relic')) {
      const rlMark = state.activeRecipe === 'relic' ? '>' : ' ';
      drawPixText(pg, `${rlMark}RELIC ${state.stock.relic}/${caps.relic}`, 24, nextY, 34, hq && state.activeRecipe === 'relic' ? '#fde047' : '#ddd6fe', 4, 'left');
      nextY += 60;
    }
    if (hq) {
      drawPixText(pg, '[HQ SWEET SPOT]', 24, Math.min(nextY, 214), 28, '#fde047', 4, 'left');
    } else if (!isRecipeUnlocked('charm')) {
      drawPixText(pg, `COST ${getRecipeCost(state.activeRecipe)} SHROOM`, 24, 124, 28, '#d4cce8', 4, 'left');
    }
    potionSideTex.needsUpdate = true;
  }
  allPixelRedraws.push(() => drawFloorLedger(true));

  // --- SHOP COUNTER ---
  const counterGrp = new THREE.Group(); counterGrp.position.set(0, 0.02, 0.45); shopGroup.add(counterGrp);
  addPart(counterGrp, new THREE.BoxGeometry(3.4, 0.96, 0.88), matCounter, [0, 0.48, 0], null, 'red', 1.02);
  addPart(counterGrp, new THREE.BoxGeometry(3.56, 0.12, 1.02), matPlum, [0, 0.98, 0], null, 'white', 1.02);
  const bellMesh = addPart(counterGrp, new THREE.ConeGeometry(0.16, 0.16, 7), matGold, [0.45, 1.12, 0.12], null, 'white', 1.09);
  const counterHit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.35, 1.3), new THREE.MeshBasicMaterial({ visible: false }));
  counterHit.position.set(-0.35, 0.7, 0); counterGrp.add(counterHit);
  registerHit(counterHit, 'serve');

  // --- 3D RNG EMITTER PEDESTAL ---
  // Crystal Chime moved prominently IN FRONT of the counter/storefront
  const rngGrp = new THREE.Group(); rngGrp.position.set(1.95, 0.04, 2.55); shopGroup.add(rngGrp);
  addPart(rngGrp, new THREE.CylinderGeometry(0.22, 0.34, 0.86, 6), matStone, [0, 0.43, 0], null, 'white', 1.04);
  addPart(rngGrp, new THREE.CylinderGeometry(0.26, 0.32, 0.16, 6), matIron, [0, 0.92, 0], null, 'white', 1.07);
  const rngCoreMat = makePSXMat(0x7dd3c8, 0x265c66, 0xfacc15, 0.35);
  rngCoreMat.uniforms.uGlowCol.value.setHex(0xfacc15);
  const rngCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), rngCoreMat);
  rngCrystal.position.set(0, 1.36, 0); rngGrp.add(rngCrystal);
  const rngRingMat = new THREE.MeshBasicMaterial({ color: 0x7dd3c8, side: THREE.DoubleSide, transparent: true, opacity: 0.75 });
  const rngRing = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.34, 16), rngRingMat);
  rngRing.rotation.x = -Math.PI / 2; rngRing.position.set(0, 1.08, 0); rngGrp.add(rngRing);
  const rngHit = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.98, 8), new THREE.MeshBasicMaterial({ visible: false }));
  rngHit.position.set(0, 1.25, 0); rngGrp.add(rngHit);
  registerHit(rngHit, 'rng');

  // --- 3 APOTHECARY CABINETS ---
  const shelfStockMeshes = { elixir: [], charm: [], relic: [] };
  const shelfUpgradeCurios = [];

  function buildShelf(x, y, z, rotY, titleColor, stockKey, maxVis) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY; shopGroup.add(g);
    addPart(g, new THREE.BoxGeometry(2.1, 2.15, 0.08), matInk, [0, 1.08, -0.20], null, null);
    addPart(g, new THREE.BoxGeometry(0.10, 2.15, 0.48), matWood, [-1.02, 1.08, 0], null, 'red', 1.03);
    addPart(g, new THREE.BoxGeometry(0.10, 2.15, 0.48), matWood, [ 1.02, 1.08, 0], null, 'red', 1.03);
    [0.08, 0.72, 1.36, 2.08].forEach(sy => addPart(g, new THREE.BoxGeometry(2.14, 0.09, 0.50), matWood, [0, sy, 0], null, null));
    const w = new THREE.Mesh(new THREE.BoxGeometry(2.18, 2.18, 0.52), new THREE.MeshBasicMaterial({ color: titleColor, wireframe: true, transparent: true, opacity: 0.22 }));
    w.position.set(0, 1.08, 0); g.add(w);

    const itemGeo = stockKey === 'elixir' ? new THREE.CylinderGeometry(0.08, 0.13, 0.30, 6)
                  : stockKey === 'charm'  ? new THREE.OctahedronGeometry(0.15, 0)
                  :                         new THREE.TorusKnotGeometry(0.12, 0.036, 20, 5);
    const itemMat = stockKey === 'elixir' ? makePSXMat(0xe07a9a, 0x7a344c, 0xf2c97d, 0.25)
                  : stockKey === 'charm'  ? matMintWire
                  :                         matVioWire;
    for (let i = 0; i < maxVis; i++) {
      const row = Math.floor(i / 4), col = i % 4;
      const m = new THREE.Mesh(itemGeo, itemMat);
      m.position.set(-0.66 + col * 0.44, 0.32 + row * 0.64, 0.10);
      m.visible = false; g.add(m); shelfStockMeshes[stockKey].push(m);
    }

    const curioGeos = [
      new THREE.CylinderGeometry(0.05, 0.12, 0.32, 6),
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.TorusGeometry(0.11, 0.035, 5, 10),
      new THREE.BoxGeometry(0.18, 0.24, 0.14),
      new THREE.ConeGeometry(0.12, 0.28, 5)
    ];
    const curioMats = [matRedWire, matMintWire, matGoldWire, matVioWire, new THREE.MeshBasicMaterial({ color: 0x86efac, wireframe: true, transparent: true, opacity: 0.38 })];
    const slotCoords = [
      [-0.72, 1.56, 0.02], [-0.24, 1.56, 0.02], [0.24, 1.56, 0.02], [0.72, 1.56, 0.02],
      [-0.75, 2.28, 0.00], [-0.25, 2.28, 0.00], [0.25, 2.28, 0.00], [0.75, 2.28, 0.00],
      [-0.45, 0.96, -0.08], [0.45, 0.96, -0.08]
    ];
    slotCoords.forEach(([cx, cy, cz], idx) => {
      const m = new THREE.Mesh(curioGeos[(idx + shelfUpgradeCurios.length) % curioGeos.length], curioMats[(idx + shelfUpgradeCurios.length) % curioMats.length]);
      m.position.set(cx, cy, cz); m.visible = false; g.add(m); shelfUpgradeCurios.push(m);
    });
  }
  buildShelf(-2.25, 0.02, -2.85, 0, 0xe07a9a, 'elixir', 8);
  buildShelf( 2.25, 0.02, -2.85, 0, 0x7dd3c8, 'charm',  8);
  buildShelf(-3.42, 0.02, -0.75, Math.PI / 2, 0xc4b5fd, 'relic', 8);

  const counterCurioPos = [[-1.42, 1.15, -0.15], [-0.85, 1.16, -0.22], [0.05, 1.16, -0.22], [0.85, 1.15, -0.22]];
  counterCurioPos.forEach(([cx, cy, cz], i) => {
    const m = new THREE.Mesh(
      i % 2 === 0 ? new THREE.CylinderGeometry(0.06, 0.11, 0.28, 6) : new THREE.OctahedronGeometry(0.13, 0),
      i % 2 === 0 ? matMintWire : matGoldWire
    );
    m.position.set(cx, cy, cz); m.visible = false; counterGrp.add(m); shelfUpgradeCurios.push(m);
  });

  // --- SCULPTED CAULDRON + VISUAL TEMP ---
  const cauldronGrp = new THREE.Group(); cauldronGrp.position.set(-4.85, 0.04, 1.55); shopGroup.add(cauldronGrp);

  addPart(cauldronGrp, new THREE.CylinderGeometry(0.07, 0.07, 1.05, 5), matLog, [0, 0.07, 0], [0, 0.4, Math.PI / 2], null);
  addPart(cauldronGrp, new THREE.CylinderGeometry(0.07, 0.07, 1.05, 5), matLog, [0, 0.07, 0], [0, -0.5, Math.PI / 2], null);
  const fireFlames = [];
  const flameMatA = new THREE.MeshBasicMaterial({ color: 0x6b7280, transparent: true, opacity: 0.78 });
  const flameMatB = new THREE.MeshBasicMaterial({ color: 0xf2c97d, wireframe: true, transparent: true, opacity: 0.65 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.36, 4), i % 2 === 0 ? flameMatA : flameMatB);
    fl.position.set(Math.cos(a) * 0.24, 0.18, Math.sin(a) * 0.24);
    cauldronGrp.add(fl);
    fireFlames.push(fl);
  }

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    addPart(cauldronGrp, new THREE.CylinderGeometry(0.09, 0.06, 0.26, 6), matCauldron, [Math.cos(a) * 0.42, 0.16, Math.sin(a) * 0.42], [Math.sin(a)*0.2, 0, -Math.cos(a)*0.2], 'white', 1.07);
  }
  addPart(cauldronGrp, new THREE.SphereGeometry(0.66, 10, 7, 0, Math.PI * 2, 0.55, Math.PI - 0.55), matCauldron, [0, 0.62, 0], null, 'white', 1.05);
  addPart(cauldronGrp, new THREE.CylinderGeometry(0.50, 0.57, 0.24, 10, 1, true), matCauldron, [0, 0.96, 0], null, 'white', 1.05);
  addPart(cauldronGrp, new THREE.TorusGeometry(0.52, 0.075, 6, 12), matCauldron, [0, 1.07, 0], [Math.PI / 2, 0, 0], 'red', 1.06);
  addPart(cauldronGrp, new THREE.TorusGeometry(0.14, 0.028, 5, 10), matCauldron, [-0.66, 0.72, 0], [0, Math.PI / 2, 0.25], 'white', 1.09);
  addPart(cauldronGrp, new THREE.TorusGeometry(0.14, 0.028, 5, 10), matCauldron, [ 0.66, 0.72, 0], [0, Math.PI / 2, -0.25], 'white', 1.09);

  const brothMat = new THREE.MeshBasicMaterial({ color: 0x6b5b95 });
  const brothDisk = new THREE.Mesh(new THREE.CircleGeometry(0.49, 10), brothMat);
  brothDisk.rotation.x = -Math.PI / 2; brothDisk.position.set(0, 1.01, 0); cauldronGrp.add(brothDisk);

  const sweetHaloMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.0 });
  const sweetHalo = new THREE.Mesh(new THREE.RingGeometry(0.60, 0.74, 16), sweetHaloMat);
  sweetHalo.rotation.x = -Math.PI / 2; sweetHalo.position.set(0, 1.12, 0); cauldronGrp.add(sweetHalo);

  addPart(cauldronGrp, new THREE.CylinderGeometry(0.032, 0.04, 0.95, 5), matWood, [0.22, 1.26, -0.10], [0.22, 0, -0.42], 'white', 1.10);

  const caulBubbles = [];
  const bubMat = new THREE.MeshBasicMaterial({ color: 0x7dd3c8, wireframe: true, transparent: true, opacity: 0.75 });
  for (let i = 0; i < 8; i++) {
    const b = new THREE.Mesh(new THREE.OctahedronGeometry(0.06 + (i % 3) * 0.025, 0), bubMat);
    b.position.set((Math.random() - 0.5) * 0.5, 1.05 + i * 0.12, (Math.random() - 0.5) * 0.5);
    cauldronGrp.add(b);
    caulBubbles.push({ mesh: b, phase: i * 0.85 });
  }
  const caulHit = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.5, 8), new THREE.MeshBasicMaterial({ visible: false }));
  caulHit.position.set(0, 0.74, 0); cauldronGrp.add(caulHit);
  registerHit(caulHit, 'brew');

  // --- LARGER INTERACTIVE SHROOM PLANTER ---
  const planterGrp = new THREE.Group(); planterGrp.position.set(5.05, 0.04, 1.05); shopGroup.add(planterGrp);
  addPart(planterGrp, new THREE.BoxGeometry(1.7, 0.56, 1.7), matPlanter, [0, 0.28, 0], null, 'red', 1.03);
  const shrooms = [];
  [[-0.45,0.56,-0.38],[0.40,0.56,-0.28],[0,0.56,0.16],[-0.40,0.56,0.44],[0.45,0.56,0.42],[0.02,0.56,-0.46]].forEach(([sx, sy, sz], i) => {
    const sg = new THREE.Group(); sg.position.set(sx, sy, sz);
    addPart(sg, new THREE.CylinderGeometry(0.06, 0.095, 0.34, 5), matPaper, [0, 0.17, 0], null, null);
    addPart(sg, new THREE.ConeGeometry(0.27, 0.26, 6), i % 2 === 0 ? matShroomA : matShroomB, [0, 0.38, 0], null, 'white', 1.07);
    planterGrp.add(sg); shrooms.push(sg);
  });
  const planterHit = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.5, 1.95), new THREE.MeshBasicMaterial({ visible: false }));
  planterHit.position.set(0, 0.72, 0); planterGrp.add(planterHit);
  registerHit(planterHit, 'harvest');

  // --- LARGE, NO-PANEL 3D WORLD TEXT SPRITES (RAISED LAYER) ---
  const lblHarvest3D = makeNoPanelTextSprite('HARVEST', '#a7f3d0', 2.8, 0.78);
  lblHarvest3D.position.set(2.55, 2.28, 0.95);
  textScene.add(lblHarvest3D);

  const lblBrew3D = makeNoPanelTextSprite('BREW', '#ffe09c', 2.5, 0.72);
  lblBrew3D.position.set(-2.35, 2.58, 1.35);
  textScene.add(lblBrew3D);

  const lblServe3D = makeNoPanelTextSprite('SERVE', '#9eeae2', 2.5, 0.72);
  lblServe3D.position.set(-0.20, 2.70, 1.35);
  textScene.add(lblServe3D);

  const lblRng3D = makeNoPanelTextSprite('RNG', '#c7d2fe', 2.0, 0.62);
  lblRng3D.position.set(1.42, 2.48, 0.76);
  textScene.add(lblRng3D);


  // =========================================================================
  // 7B. GROWABLE 3D UPGRADE STATIONS (ENVIRONMENT GROWS + NEW CLICKABLES!)
  // =========================================================================
  const stationBounces = { herb: 0, spore: 0, charm: 0, relic: 0, still: 0, cat: 0, bell: 0, aether: 0 };
  const stationCd = { aether: 0, bell: 0, cat: 0, still: 0 };
  const unlockedToastSent = {};

  // --- PLANTER 2: MOONHERB TERRARIUM (planter >= 1) ---
  const herbPlanterGrp = new THREE.Group();
  herbPlanterGrp.position.set(6.05, 0.04, -1.65);
  herbPlanterGrp.visible = false;
  shopGroup.add(herbPlanterGrp);
  addPart(herbPlanterGrp, new THREE.BoxGeometry(1.32, 0.50, 1.32), matPlanter, [0, 0.25, 0], null, 'mint', 1.03);
  const herbFronds = [];
  [[-0.32,0.50,-0.28],[0.30,0.50,-0.22],[0,0.50,0.06],[-0.28,0.50,0.32],[0.32,0.50,0.30]].forEach(([hx, hy, hz], i) => {
    const fg = new THREE.Group(); fg.position.set(hx, hy, hz);
    addPart(fg, new THREE.ConeGeometry(0.14, 0.48 + (i % 2) * 0.12, 5), matMintWire, [0, 0.24, 0], [0.12, i * 1.1, 0.14], null);
    addPart(fg, new THREE.OctahedronGeometry(0.11, 0), matShroomB, [0, 0.48, 0], null, 'white', 1.08);
    herbPlanterGrp.add(fg); herbFronds.push(fg);
  });
  const herbHit = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.45, 1.55), new THREE.MeshBasicMaterial({ visible: false }));
  herbHit.position.set(0, 0.70, 0); herbPlanterGrp.add(herbHit);
  registerHit(herbHit, 'harvest_herb');

  // --- PLANTER 3: STARSPORE CRYSTAL BED (planter >= 3) ---
  const sporePlanterGrp = new THREE.Group();
  sporePlanterGrp.position.set(6.05, 0.04, -4.35);
  sporePlanterGrp.visible = false;
  shopGroup.add(sporePlanterGrp);
  addPart(sporePlanterGrp, new THREE.CylinderGeometry(0.68, 0.78, 0.52, 6), matCauldron, [0, 0.26, 0], null, 'gold', 1.04);
  const sporeCrystals = [];
  [[-0.26,0.52,-0.18],[0.26,0.52,-0.16],[0,0.52,0.22],[0.02,0.52,-0.28]].forEach(([sx, sy, sz], i) => {
    const cg = new THREE.Group(); cg.position.set(sx, sy, sz);
    addPart(cg, new THREE.ConeGeometry(0.15, 0.58 + (i % 2) * 0.14, 4), i % 2 === 0 ? matGoldWire : matRedWire, [0, 0.29, 0], [0.08, i * 1.3, -0.08], null);
    addPart(cg, new THREE.IcosahedronGeometry(0.13, 0), matShroomA, [0, 0.56, 0], null, 'white', 1.07);
    sporePlanterGrp.add(cg); sporeCrystals.push(cg);
  });
  const sporeHit = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.5, 1.6), new THREE.MeshBasicMaterial({ visible: false }));
  sporeHit.position.set(0, 0.72, 0); sporePlanterGrp.add(sporeHit);
  registerHit(sporeHit, 'harvest_spore');

  // --- CHARM RACK: CLICKABLE TALISMAN CHIME LOOM (charms >= 1 || act >= 1) ---
  const charmRackGrp = new THREE.Group();
  charmRackGrp.position.set(3.45, 0.04, -4.85);
  charmRackGrp.visible = false;
  shopGroup.add(charmRackGrp);
  addPart(charmRackGrp, new THREE.BoxGeometry(0.10, 1.55, 0.10), matWood, [-0.52, 0.78, 0], null, 'white', 1.06);
  addPart(charmRackGrp, new THREE.BoxGeometry(0.10, 1.55, 0.10), matWood, [ 0.52, 0.78, 0], null, 'white', 1.06);
  addPart(charmRackGrp, new THREE.BoxGeometry(1.22, 0.10, 0.12), matWood, [0, 1.52, 0], null, 'gold', 1.05);
  const charmPendants = [];
  [-0.34, 0, 0.34, -0.17, 0.17].forEach((cx, i) => {
    const pg = new THREE.Group(); pg.position.set(cx, 1.46, i >= 3 ? 0.10 : 0);
    addPart(pg, new THREE.CylinderGeometry(0.012, 0.012, 0.42 + (i % 2) * 0.12, 4), matPaper, [0, -0.22, 0], null, null);
    addPart(pg, new THREE.OctahedronGeometry(0.15, 0), i % 2 === 0 ? matMintWire : matGoldWire, [0, -0.48 - (i % 2) * 0.10, 0], null, 'white', 1.06);
    charmRackGrp.add(pg); charmPendants.push(pg);
  });
  const charmHit = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.75, 0.95), new THREE.MeshBasicMaterial({ visible: false }));
  charmHit.position.set(0, 0.85, 0); charmRackGrp.add(charmHit);
  registerHit(charmHit, 'craft_charm');

  // --- RELIC PEDESTAL: CLICKABLE ASTRAL ANVIL (relics >= 1 || act >= 2) ---
  const relicPedGrp = new THREE.Group();
  relicPedGrp.position.set(-4.25, 0.04, -4.65);
  relicPedGrp.visible = false;
  shopGroup.add(relicPedGrp);
  addPart(relicPedGrp, new THREE.CylinderGeometry(0.42, 0.54, 0.82, 6), matCauldron, [0, 0.41, 0], null, 'white', 1.05);
  const relicOrb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), matRedWire);
  relicOrb.position.set(0, 1.24, 0); relicPedGrp.add(relicOrb);
  const relicRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 5, 14), matGoldWire);
  relicRing.position.set(0, 1.24, 0); relicPedGrp.add(relicRing);
  const relicHit = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 1.75, 8), new THREE.MeshBasicMaterial({ visible: false }));
  relicHit.position.set(0, 0.88, 0); relicPedGrp.add(relicHit);
  registerHit(relicHit, 'craft_relic');

  // --- CAULDRON ALEMBIC STILL: CLICKABLE HQ CONDENSER (cauldron >= 1) ---
  const stillGrp = new THREE.Group();
  stillGrp.position.set(-6.45, 0.04, -1.25);
  stillGrp.visible = false;
  shopGroup.add(stillGrp);
  addPart(stillGrp, new THREE.CylinderGeometry(0.32, 0.38, 0.56, 7), matWood, [0, 0.28, 0], null, 'gold', 1.05);
  addPart(stillGrp, new THREE.SphereGeometry(0.26, 8, 6), matGoldWire, [0, 0.78, 0], null, null);
  const stillCoil = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 5, 12), matMintWire);
  stillCoil.position.set(0, 1.18, 0); stillCoil.rotation.x = Math.PI / 2; stillGrp.add(stillCoil);
  const stillHit = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.6, 8), new THREE.MeshBasicMaterial({ visible: false }));
  stillHit.position.set(0, 0.78, 0); stillGrp.add(stillHit);
  registerHit(stillHit, 'condense');

  // --- SIGNAGE BELL POST: CLICKABLE VIP SUMMONER (signage >= 1) ---
  const signBellGrp = new THREE.Group();
  signBellGrp.position.set(-2.45, 0.04, 3.85);
  signBellGrp.visible = false;
  shopGroup.add(signBellGrp);
  addPart(signBellGrp, new THREE.CylinderGeometry(0.06, 0.08, 1.62, 5), matWood, [0, 0.81, 0], null, 'white', 1.06);
  addPart(signBellGrp, new THREE.BoxGeometry(0.64, 0.08, 0.08), matWood, [0.28, 1.56, 0], null, 'gold', 1.06);
  const signSwing = new THREE.Group(); signSwing.position.set(0.46, 1.52, 0); signBellGrp.add(signSwing);
  addPart(signSwing, new THREE.ConeGeometry(0.18, 0.28, 6), matGoldWire, [0, -0.22, 0], null, 'white', 1.08);
  addPart(signSwing, new THREE.BoxGeometry(0.42, 0.24, 0.06), matPlanter, [0, -0.52, 0], null, 'mint', 1.06);
  const signBellHit = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.75, 0.85), new THREE.MeshBasicMaterial({ visible: false }));
  signBellHit.position.set(0.24, 0.85, 0); signBellGrp.add(signBellHit);
  registerHit(signBellHit, 'ring_bell');

  // --- AETHER SPIRE: CLICKABLE CREDIT/RNG OBELISK (wireframe >= 1) ---
  const aetherSpireGrp = new THREE.Group();
  aetherSpireGrp.position.set(0.0, 0.04, -5.25);
  aetherSpireGrp.visible = false;
  shopGroup.add(aetherSpireGrp);
  addPart(aetherSpireGrp, new THREE.CylinderGeometry(0.32, 0.44, 0.36, 6), matCauldron, [0, 0.18, 0], null, 'mint', 1.05);
  const aetherCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), matMintWire);
  aetherCrystal.position.set(0, 1.02, 0); aetherSpireGrp.add(aetherCrystal);
  const aetherHalo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.028, 5, 16), matRedWire);
  aetherHalo.position.set(0, 1.02, 0); aetherSpireGrp.add(aetherHalo);
  const aetherHit = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.75, 8), new THREE.MeshBasicMaterial({ visible: false }));
  aetherHit.position.set(0, 0.88, 0); aetherSpireGrp.add(aetherHit);
  registerHit(aetherHit, 'pulse_aether');

  // --- SHELVES & COUNTER VISUAL GROWTH (LANTERNS + COIN STACKS) ---
  const shelfLanterns = [];
  [[-2.25, 2.38, -2.65], [2.25, 2.38, -2.65], [-3.15, 2.38, -0.75]].forEach(([lx, ly, lz]) => {
    const lg = new THREE.Group(); lg.position.set(lx, ly, lz); lg.visible = false;
    addPart(lg, new THREE.OctahedronGeometry(0.16, 0), matGoldWire, [0, 0, 0], null, 'white', 1.06);
    shopGroup.add(lg); shelfLanterns.push(lg);
  });
  const counterCoinStacks = [];
  [[0.45, 1.12, -0.10], [0.68, 1.12, 0.05], [0.92, 1.12, -0.08]].forEach(([cx, cy, cz], i) => {
    const cm = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.14 + i * 0.08, 8), matGoldWire);
    cm.position.set(cx, cy + i * 0.04, cz); cm.visible = false;
    counterGrp.add(cm); counterCoinStacks.push(cm);
  });

  // --- FAMILIAR WISP (familiars >= 3) ---
  const wispFamiliar = new THREE.Group();
  wispFamiliar.position.set(1.15, 1.85, 0.35);
  wispFamiliar.visible = false;
  shopGroup.add(wispFamiliar);
  addPart(wispFamiliar, new THREE.OctahedronGeometry(0.18, 0), matMintWire, [0, 0, 0], null, 'white', 1.08);
  addPart(wispFamiliar, new THREE.TorusGeometry(0.28, 0.025, 4, 12), matGoldWire, [0, 0, 0], [Math.PI / 2, 0, 0], null);

  // --- NO-PANEL 3D HOVER LABELS FOR GROWABLE STATIONS (RAISED TEXT LAYER) ---
  const lblHerb3D   = makeNoPanelTextSprite('HERB +1.4x', '#86efac', 2.4, 0.64); lblHerb3D.position.set(3.15, 2.02, -0.65); lblHerb3D.visible = false; textScene.add(lblHerb3D);
  const lblSpore3D  = makeNoPanelTextSprite('SPORE +2x',  '#fde047', 2.4, 0.64); lblSpore3D.position.set(3.15, 2.08, -2.10); lblSpore3D.visible = false; textScene.add(lblSpore3D);
  const lblCharm3D  = makeNoPanelTextSprite('CRAFT CHARM','#7dd3c8', 2.5, 0.66); lblCharm3D.position.set(1.95, 2.24, -1.70); lblCharm3D.visible = false; textScene.add(lblCharm3D);
  const lblRelic3D  = makeNoPanelTextSprite('FORGE RELIC','#c4b5fd', 2.5, 0.66); lblRelic3D.position.set(-2.45, 2.26, -1.55); lblRelic3D.visible = false; textScene.add(lblRelic3D);
  const lblStill3D  = makeNoPanelTextSprite('HQ STILL',   '#f2c97d', 2.3, 0.62); lblStill3D.position.set(-3.28, 2.06, 0.45); lblStill3D.visible = false; textScene.add(lblStill3D);
  const lblCat3D    = makeNoPanelTextSprite('PET CAT',    '#f0abfc', 2.1, 0.58); lblCat3D.position.set(-1.18, 2.02, 0.65); lblCat3D.visible = false; textScene.add(lblCat3D);
  const lblBell3D   = makeNoPanelTextSprite('RING BELL',  '#7dd3fc', 2.3, 0.62); lblBell3D.position.set(-1.25, 2.28, 2.38); lblBell3D.visible = false; textScene.add(lblBell3D);
  const lblAether3D = makeNoPanelTextSprite('AETHER',     '#a5b4fc', 2.2, 0.62); lblAether3D.position.set(0.0, 2.24, -2.55); lblAether3D.visible = false; textScene.add(lblAether3D);

  // Orbiting late-game orbs & Void Cat
  const shopUpgradeProps = [];
  for (let i = 0; i < 36; i++) {
    const ang = (i / 36) * Math.PI * 2;
    const rad = 4.65 + (i % 3) * 0.45;
    const geo = i % 3 === 0 ? new THREE.OctahedronGeometry(0.18, 0) : i % 3 === 1 ? new THREE.TetrahedronGeometry(0.20, 0) : new THREE.BoxGeometry(0.20, 0.20, 0.20);
    const m = new THREE.Mesh(geo, i % 3 === 0 ? matRedWire : (i % 3 === 1 ? matMintWire : matGoldWire));
    m.position.set(Math.cos(ang) * rad, 1.15 + (i % 5) * 0.45, Math.sin(ang) * rad);
    m.visible = false; scene.add(m); shopUpgradeProps.push(m);
  }

  const voidCat = new THREE.Group(); voidCat.position.set(-1.18, 1.06, 0.65); voidCat.visible = false; shopGroup.add(voidCat);
  addPart(voidCat, new THREE.BoxGeometry(0.32, 0.26, 0.36), matInk, [0, 0.13, 0], null, 'red', 1.08);
  addPart(voidCat, new THREE.ConeGeometry(0.08, 0.16, 4), matInk, [-0.10, 0.32, 0.10], null, 'white', 1.09);
  addPart(voidCat, new THREE.ConeGeometry(0.08, 0.16, 4), matInk, [ 0.10, 0.32, 0.10], null, 'white', 1.09);
  const voidCatHit = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.85, 0.75), new THREE.MeshBasicMaterial({ visible: false })); voidCatHit.position.set(0, 0.25, 0); voidCat.add(voidCatHit); registerHit(voidCatHit, 'pet_cat');

  // Soft Ambient Dusk Motes
  const moteCount = 80;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 11;
    motePos[i * 3 + 1] = 0.4 + Math.random() * 4.2;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 10;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motePts = new THREE.Points(moteGeo, new THREE.PointsMaterial({ color: 0x9bc4ff, size: 0.085, transparent: true, opacity: 0.42 }));
  scene.add(motePts);

  // =========================================================================
  // 8. 4D ENTITY SHOPKEEPER (ENTERS AS WEIRD CUSTOMER -> EXPLODES ON CLICK!)
  // =========================================================================
  const merchantCustomerGrp = new THREE.Group();
  merchantCustomerGrp.visible = false;
  scene.add(merchantCustomerGrp);

  // Pitch-black uncanny 4D core sitting at customer height
  const merchCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.46, 0),
    new THREE.MeshBasicMaterial({ color: 0x030206 })
  );
  merchCore.position.set(0, 1.05, 0);
  merchantCustomerGrp.add(merchCore);

  // True 4D Tesseract edges around the core
  const TESS_VERTS = [];
  for (let i = 0; i < 16; i++) {
    TESS_VERTS.push([(i & 1) ? 1 : -1, (i & 2) ? 1 : -1, (i & 4) ? 1 : -1, (i & 8) ? 1 : -1]);
  }
  const TESS_EDGES = [];
  for (let i = 0; i < 16; i++) {
    for (let b = 0; b < 4; b++) {
      const j = i ^ (1 << b);
      if (j > i) TESS_EDGES.push([i, j]);
    }
  }
  const tessPos = new Float32Array(TESS_EDGES.length * 2 * 3);
  const tessGeo = new THREE.BufferGeometry();
  tessGeo.setAttribute('position', new THREE.BufferAttribute(tessPos, 3));
  const tessLines = new THREE.LineSegments(
    tessGeo,
    new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.95 })
  );
  tessLines.position.set(0, 1.05, 0);
  merchantCustomerGrp.add(tessLines);

  function makeDollarTex(sym) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, 128, 128);
    drawPixText(g, sym, 64, 64, 68, '#fde047', 6, 'center');
    const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    return t;
  }
  const dollarTexA = makeDollarTex('$');
  const dollarTexB = makeDollarTex('$$');

  // Tight orbiting $ around the weird sitting customer
  const merchMiniDollars = [];
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dollarTexA, transparent: true }));
    sp.scale.set(0.42, 0.42, 1);
    merchantCustomerGrp.add(sp);
    merchMiniDollars.push({ sp, ang: (i / 6) * Math.PI * 2 });
  }

  // No-panel 3D label above the sitting 4D entity (raised layer)
  const lblMerch3D = makeNoPanelTextSprite('$ ??? $', '#fde047', 2.2, 0.62);
  lblMerch3D.position.set(0, 2.38, 0);
  lblMerch3D.visible = false;
  textScene.add(lblMerch3D);

  const merchHit = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.2, 1.3), new THREE.MeshBasicMaterial({ visible: false }));
  merchHit.position.set(0, 1.1, 0);
  merchantCustomerGrp.add(merchHit);
  registerHit(merchHit, 'merchant');

  // Store-encompassing explosion group (ONLY expands when you click the 4D customer!)
  const merchantExplosionGrp = new THREE.Group();
  merchantExplosionGrp.visible = false;
  scene.add(merchantExplosionGrp);

  const storeCage = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 5.4, 9.2),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, wireframe: true, transparent: true, opacity: 0.42 })
  );
  storeCage.position.set(0, 2.3, 0.6);
  merchantExplosionGrp.add(storeCage);

  const merchOrbitDollars = [];
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: i % 3 === 0 ? dollarTexB : dollarTexA, transparent: true }));
    sp.scale.set(0.95, 0.95, 1);
    merchantExplosionGrp.add(sp);
    merchOrbitDollars.push({ sp, ang: (i / 14) * Math.PI * 2, rad: 4.35, baseY: 1.1 + (i % 4) * 0.9 });
  }

  function updateTesseract(t, scaleMul) {
    const a = t * 0.85, b = t * 0.56;
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    const proj = TESS_VERTS.map(([x, y, z, w]) => {
      const x1 = x * ca - w * sa;
      const w1 = x * sa + w * ca;
      const z1 = z * cb - w1 * sb;
      const w2 = z * sb + w1 * cb;
      const d = 2.6 / (2.8 - w2);
      return [x1 * d * scaleMul, y * d * scaleMul, z1 * d * scaleMul];
    });
    let idx = 0;
    for (const [i, j] of TESS_EDGES) {
      const p1 = proj[i], p2 = proj[j];
      tessPos[idx++] = p1[0]; tessPos[idx++] = p1[1]; tessPos[idx++] = p1[2];
      tessPos[idx++] = p2[0]; tessPos[idx++] = p2[1]; tessPos[idx++] = p2[2];
    }
    tessGeo.attributes.position.needsUpdate = true;
  }

  // =========================================================================
  // 9. QUANTUM FUNCTION ASCII CUSTOMERS (ZERO EMOJIS)
  // =========================================================================
  const customerGroup = new THREE.Group();
  scene.add(customerGroup);
  const customerTextGroup = new THREE.Group();
  textScene.add(customerTextGroup);
  const custMeshes = new Map();

  function makeFuncSpriteTex(glyphText, colorHex, isVip) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 144;
    const g = c.getContext('2d');
    const col = isVip ? '#fde047' : colorHex;
    drawPixText(g, glyphText, 128, 72, glyphText.length > 5 ? 36 : 46, col, 4, 'center');
    const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    return t;
  }
  function makeOrderTagTex(codeText, isVip) {
    const c = document.createElement('canvas'); c.width = 260; c.height = 84;
    const g = c.getContext('2d');
    const col = isVip ? '#fde047' : '#f8f5ff';
    drawPixText(g, codeText, 130, 42, 30, col, 4, 'center');
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
    return tex;
  }

  function createCustomerMesh(cust) {
    const g = new THREE.Group();
    const wireMat = new THREE.MeshBasicMaterial({ color: cust.fn.color, wireframe: true, transparent: true, opacity: 0.78 });
    const coreGeo = cust.fn.shape === 'torus' ? new THREE.TorusGeometry(0.36, 0.11, 5, 10)
                  : cust.fn.shape === 'knot'  ? new THREE.TorusKnotGeometry(0.28, 0.08, 20, 5)
                  : cust.fn.shape === 'icosa' ? new THREE.IcosahedronGeometry(0.40, 0)
                  :                             new THREE.OctahedronGeometry(0.42, 0);
    const manifold = new THREE.Mesh(coreGeo, wireMat);
    manifold.position.set(0, 0.92, 0); g.add(manifold);

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.53, 12), new THREE.MeshBasicMaterial({ color: cust.fn.color, side: THREE.DoubleSide, transparent: true, opacity: 0.45 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.25, 0); g.add(ring);

    const tg = new THREE.Group();
    const glyphSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeFuncSpriteTex(cust.fn.glyph, cust.fn.color, cust.vip), transparent: true, depthTest: false, depthWrite: false }));
    glyphSp.position.set(0, 1.12, 0.15); glyphSp.scale.set(1.24, 0.72, 1); glyphSp.renderOrder = 14; tg.add(glyphSp);

    const tag = cust.want === 'elixir' ? '[ELIXIR]' : (cust.want === 'charm' ? '[CHARM]' : '[RELIC]');
    const orderSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeOrderTagTex(cust.vip ? `VIP ${tag}` : tag, cust.vip), transparent: true, depthTest: false, depthWrite: false }));
    orderSp.position.set(0, 2.12, 0); orderSp.scale.set(1.36, 0.50, 1); orderSp.renderOrder = 15; tg.add(orderSp);

    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.1, 1.0), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(0, 1.05, 0);
    hit.userData = { kind: 'customer', extra: cust.id };
    g.add(hit); interactables.push(hit);

    g.position.set(cust.slotX, 0.05, 3.6);
    tg.position.set(cust.slotX, 0.05, 3.6);
    customerGroup.add(g);
    customerTextGroup.add(tg);
    custMeshes.set(cust.id, { group: g, textGroup: tg, hit, manifold, ring });
  }

  function removeCustomerMesh(id) {
    const entry = custMeshes.get(id);
    if (!entry) return;
    customerGroup.remove(entry.group);
    if (entry.textGroup) customerTextGroup.remove(entry.textGroup);
    const idx = interactables.indexOf(entry.hit);
    if (idx >= 0) interactables.splice(idx, 1);
    custMeshes.delete(id);
  }

  function spawnCustomer() {
    const maxQ = getMaxQueue();
    if (state.customers.length >= maxQ) return;
    const pool = ['elixir'];
    if (isRecipeUnlocked('charm')) pool.push('charm');
    if (isRecipeUnlocked('relic')) pool.push('relic');
    const want = pool[Math.floor(Math.random() * pool.length)];
    const vipChance = 0.07 + sumPerk('vipRate') + (state.act >= 2 ? 0.08 : 0);
    const vip = Math.random() < vipChance;
    const fn = vip ? VIP_FUNCS[Math.floor(Math.random() * VIP_FUNCS.length)] : QUANTUM_FUNCS[Math.floor(Math.random() * QUANTUM_FUNCS.length)];
    const usedSlots = new Set(state.customers.map(c => c.slotIdx));
    let slotIdx = 0;
    while (usedSlots.has(slotIdx) && slotIdx < maxQ) slotIdx++;
    const slotX = (slotIdx - (maxQ - 1) / 2) * 1.25 - 0.35;
    const maxPat = 44 + sumBranch('signage') * 1.4;
    const cust = { id: state.nextCustId++, want, vip, fn, slotIdx, slotX, patience: maxPat, maxPat, x: -10.8, z: 8.45, onHighway: true };
    state.customers.push(cust);
    createCustomerMesh(cust);
  }

  // =========================================================================
  // 10. CORE ACTIONS, RNG ETHER STREAM, 4D MERCHANT ENTRY/EXPLOSION
  // =========================================================================
  const popupsEl = document.getElementById('popups');
  function projectToScreen(worldPos) {
    const v = worldPos.clone().project(camera);
    return {
      x: Math.round((v.x * 0.5 + 0.5) * window.innerWidth),
      y: Math.round((-v.y * 0.5 + 0.5) * window.innerHeight)
    };
  }
  function spawnPopup(text, worldPos, color = '#f2c97d') {
    const p = projectToScreen(worldPos);
    const el = document.createElement('div');
    el.className = 'pop'; el.textContent = text; el.style.color = color;
    el.style.left = `${p.x}px`; el.style.top = `${p.y}px`;
    popupsEl.appendChild(el);
    setTimeout(() => el.remove(), 920);
  }

  const etherParticles = [];
  function emitEtherBurst(count = 8, isSurge = false) {
    const origin = new THREE.Vector3();
    rngCrystal.getWorldPosition(origin);
    const p = projectToScreen(origin);
    for (let i = 0; i < count; i++) {
      const el = document.createElement('div');
      el.className = 'ether-num';
      const tok = Math.random() < 0.45
        ? ETHER_TOKENS[Math.floor(Math.random() * ETHER_TOKENS.length)]
        : (Math.random() < 0.5 ? String(Math.floor(Math.random() * 9999)) : (Math.random() * 99).toFixed(2));
      el.textContent = tok;
      el.style.color = isSurge ? (i % 2 === 0 ? '#facc15' : '#7dd3c8') : '#a5b4fc';
      popupsEl.appendChild(el);
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.4;
      const spd = (isSurge ? 170 : 115) + Math.random() * 140;
      etherParticles.push({
        el, x: p.x, y: p.y,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 45,
        life: 0, maxLife: (isSurge ? 1.45 : 1.05) + Math.random() * 0.5
      });
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('banner-toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  let exprResetTimer = null;
  function setExpr(key, tempMs = 0) {
    const e = EXPRS[key] || EXPRS.smug;
    matEyeL.map = e.L; matEyeR.map = e.R; matMouth.map = e.M;
    matEyeL.needsUpdate = matEyeR.needsUpdate = matMouth.needsUpdate = true;
    clearTimeout(exprResetTimer);
    if (tempMs > 0) exprResetTimer = setTimeout(() => setExpr(state.merchantPhase === 'exploded' ? 'coin' : (state.streak >= 4 ? 'happy' : 'smug'), 0), tempMs);
    else state.expr = key;
  }

  let witchBounce = 0;
  let planterBounce = 0;
  function doHarvest(fromClick = true) {
    const caps = getCaps();
    const added = Math.min(getHarvestYield(), caps.reagents - state.reagents);
    if (added <= 0) { if (fromClick) showToast('PLANTER FULL -- BREW AT CAULDRON'); return false; }
    state.reagents += added;
    if (fromClick) {
      sfxHarvest(); witchBounce = 0.24; planterBounce = 0.35; setExpr('happy', 550);
      spawnPopup(`+${added} SHROOM`, new THREE.Vector3(2.55, 1.45, 0.95), '#86efac');
      if (state.tutStep === 0) state.tutStep = 1;
    }
    return true;
  }

  function cycleRecipe() {
    const list = ['elixir'];
    if (isRecipeUnlocked('charm')) list.push('charm');
    if (isRecipeUnlocked('relic')) list.push('relic');
    const idx = (list.indexOf(state.activeRecipe) + 1) % list.length;
    state.activeRecipe = list[idx];
    showToast(`RECIPE // ${state.activeRecipe.toUpperCase()}`);
    drawFloorLedger();
  }

  function doBrew(fromClick = true) {
    const rec = state.activeRecipe, cost = getRecipeCost(rec), caps = getCaps();
    if (state.stock[rec] >= caps[rec]) { if (fromClick) showToast('SHELF FULL -- SERVE FUNCTIONS'); return false; }
    if (state.reagents < cost) { if (fromClick) showToast(`LOW SHROOM -- HARVEST (${cost} NEEDED)`); return false; }
    state.reagents -= cost;
    state.temp = Math.min(100, state.temp + (fromClick ? 14 : 5));
    const isHQ = Math.random() < getHQChance();
    state.stock[rec] += 1;
    if (isHQ) state.hqStock[rec] = Math.min(state.stock[rec], (state.hqStock[rec] || 0) + 1);
    if (inSweetSpot()) state.rushCharge = Math.min(100, state.rushCharge + (fromClick ? 6 : 1.5));
    if (fromClick) {
      sfxBrew(isHQ); witchBounce = 0.34; setExpr(isHQ ? 'cast' : 'happy', 680);
      const tag = rec.toUpperCase();
      spawnPopup(isHQ ? `HQ ${tag}` : `+1 ${tag}`, new THREE.Vector3(-2.35, 1.55, 1.35), isHQ ? '#facc15' : '#7dd3c8');
      if (state.tutStep === 1) state.tutStep = 2;
    }
    return true;
  }

  function serveCustomerById(id, fromClick = true) {
    const idx = state.customers.findIndex(c => c.id === id);
    if (idx < 0) return false;
    const c = state.customers[idx];
    if ((state.stock[c.want] || 0) <= 0) { if (fromClick) showToast(`BREW ${c.want.toUpperCase()} FIRST`); return false; }
    state.stock[c.want] -= 1;
    const usedHQ = (state.hqStock[c.want] || 0) > 0;
    if (usedHQ) state.hqStock[c.want] -= 1;

    state.streak += 1;
    const vipMult = c.vip ? (hasRelic('r_vip') ? 4.0 : 2.5) : 1.0;
    const payout = Math.round(getItemValue(c.want, usedHQ) * getStreakMult() * vipMult);
    const repGain = (c.want === 'elixir' ? 1 : c.want === 'charm' ? 3 : 8) * (c.vip ? 3 : 1);

    state.coin += payout; state.runCoin += payout; state.rep += repGain;
    state.rushCharge = Math.min(100, state.rushCharge + (c.vip ? 12 : 5));
    state.recentSales.push({ t: performance.now(), amt: payout });

    removeCustomerMesh(c.id);
    state.customers.splice(idx, 1);

    sfxCoin(); witchBounce = 0.42; setExpr('coin', 780);
    spawnPopup(`${c.fn.glyph} +${fmt(payout)} CR`, new THREE.Vector3(c.slotX, 1.85, 1.6), '#facc15');
    if (state.tutStep === 2) state.tutStep = 3;
    checkActProgression();
    if (!state.merchantFirstTriggered && state.coin >= 90 && state.merchantPhase === 'away') {
      state.merchantFirstTriggered = true;
      arriveMerchantCustomer();
    }
    return true;
  }

  function serveNextReady(fromClick = true) {
    const ready = state.customers.find(c => (state.stock[c.want] || 0) > 0);
    if (ready) return serveCustomerById(ready.id, fromClick);
    if (fromClick && state.customers.length > 0) showToast(`BREW ${state.customers[0].want.toUpperCase()} FOR ${state.customers[0].fn.glyph}`);
    return false;
  }

  function pressRngButton() {
    if (state.rushLeft > 0) { emitEtherBurst(8, true); sfxRng(); return; }
    if (state.rushCharge >= 100) {
      state.rushCharge = 0;
      state.rushLeft = state.act >= 4 ? 32 : 18;
      emitEtherBurst(22, true);
      sfxRng(); setExpr('cast', 2200);
      spawnCustomer();
      showToast('RNG SURGE // FUNCTIONS DRAWN FROM THE ETHER (x2.2)');
      return;
    }
    if (state.rngPulseCd > 0) return;
    state.rngPulseCd = 2.4;
    state.rushCharge = Math.min(100, state.rushCharge + 7);
    state.custSpawnTimer = Math.max(0.25, state.custSpawnTimer - 2.0);
    emitEtherBurst(7, false);
    sfxRng(); setExpr('cast', 480);
  }

  function doHarvestHerb() {
    const caps = getCaps();
    const added = Math.min(Math.ceil(getHarvestYield() * 1.4), caps.reagents - state.reagents);
    if (added <= 0) { showToast('PLANTERS FULL -- BREW AT CAULDRON'); return false; }
    state.reagents += added;
    state.temp = Math.min(92, state.temp + 8);
    sfxHarvest(); witchBounce = 0.26; stationBounces.herb = 0.42; setExpr('happy', 550);
    spawnPopup(`+${added} HERB`, new THREE.Vector3(3.15, 1.55, -0.65), '#86efac');
    if (state.tutStep === 0) state.tutStep = 1;
    return true;
  }

  function doHarvestSpore() {
    const caps = getCaps();
    const added = Math.min(Math.ceil(getHarvestYield() * 2.0), caps.reagents - state.reagents);
    if (added <= 0) { showToast('PLANTERS FULL -- BREW AT CAULDRON'); return false; }
    state.reagents += added;
    state.rushCharge = Math.min(100, state.rushCharge + 6);
    sfxHarvest(); witchBounce = 0.30; stationBounces.spore = 0.45; setExpr('cast', 600);
    spawnPopup(`+${added} SPORE`, new THREE.Vector3(3.15, 1.60, -2.10), '#fde047');
    if (state.tutStep === 0) state.tutStep = 1;
    return true;
  }

  function doCraftCharm() {
    const cost = getRecipeCost('charm'), caps = getCaps();
    stationBounces.charm = 0.48;
    if (state.stock.charm < caps.charm && state.reagents >= cost) {
      state.reagents -= cost;
      const isHQ = Math.random() < (getHQChance() + 0.12);
      state.stock.charm += 1;
      if (isHQ) state.hqStock.charm = Math.min(state.stock.charm, (state.hqStock.charm || 0) + 1);
      state.rushCharge = Math.min(100, state.rushCharge + 5);
      sfxBrew(isHQ); witchBounce = 0.32; setExpr(isHQ ? 'cast' : 'happy', 640);
      spawnPopup(isHQ ? 'HQ CHARM' : '+1 CHARM', new THREE.Vector3(1.95, 1.80, -1.70), isHQ ? '#facc15' : '#7dd3c8');
      if (state.tutStep === 1) state.tutStep = 2;
      return true;
    }
    const bonus = Math.min(3, caps.reagents - state.reagents);
    state.reagents += Math.max(0, bonus);
    state.rushCharge = Math.min(100, state.rushCharge + 8);
    sfxRng(); setExpr('happy', 480);
    spawnPopup(bonus > 0 ? `CHIME +${bonus}` : 'CHIME +8% RNG', new THREE.Vector3(1.95, 1.80, -1.70), '#7dd3c8');
    return true;
  }

  function doForgeRelic() {
    const cost = getRecipeCost('relic'), caps = getCaps();
    stationBounces.relic = 0.50;
    if (state.stock.relic < caps.relic && state.reagents >= cost) {
      state.reagents -= cost;
      const isHQ = Math.random() < (getHQChance() + 0.18);
      state.stock.relic += 1;
      if (isHQ) state.hqStock.relic = Math.min(state.stock.relic, (state.hqStock.relic || 0) + 1);
      state.rushCharge = Math.min(100, state.rushCharge + 8);
      sfxBrew(isHQ); witchBounce = 0.36; setExpr('cast', 720);
      spawnPopup(isHQ ? 'HQ RELIC' : '+1 RELIC', new THREE.Vector3(-2.45, 1.85, -1.55), isHQ ? '#facc15' : '#c4b5fd');
      return true;
    }
    state.rushCharge = Math.min(100, state.rushCharge + 12);
    const sparkCr = Math.max(5, Math.round(getItemValue('elixir', false) * 0.6));
    state.coin += sparkCr; state.runCoin += sparkCr;
    sfxRng(); setExpr('cast', 520);
    spawnPopup(`ASTRAL +${fmt(sparkCr)} CR`, new THREE.Vector3(-2.45, 1.85, -1.55), '#c4b5fd');
    return true;
  }

  function doCondenseStill() {
    if (stationCd.still > 0) { showToast(`STILL COOLING (${stationCd.still.toFixed(1)}S)`); return false; }
    stationCd.still = 2.0;
    stationBounces.still = 0.45;
    const caps = getCaps();
    if (state.stock.elixir < caps.elixir && state.reagents >= 2) {
      state.reagents -= 2;
      state.stock.elixir += 1;
      state.hqStock.elixir = Math.min(state.stock.elixir, (state.hqStock.elixir || 0) + 1);
      state.temp = 74;
      sfxBrew(true); witchBounce = 0.34; setExpr('cast', 700);
      spawnPopup('HQ DISTILL', new THREE.Vector3(-3.28, 1.65, 0.45), '#facc15');
      return true;
    }
    state.temp = 74;
    state.rushCharge = Math.min(100, state.rushCharge + 8);
    sfxRng(); setExpr('happy', 520);
    spawnPopup('TEMP SWEET 74%', new THREE.Vector3(-3.28, 1.65, 0.45), '#f2c97d');
    return true;
  }

  function doPetVoidCat() {
    if (stationCd.cat > 0) return false;
    stationCd.cat = 1.6;
    stationBounces.cat = 0.55;
    const harvested = doHarvest(false);
    const served = serveNextReady(false);
    sfxHarvest(); witchBounce = 0.25; setExpr('happy', 620);
    spawnPopup(served ? 'PURR // SERVED!' : (harvested ? 'PURR // +SHROOM' : 'PURR +6% RNG'), new THREE.Vector3(-1.18, 1.85, 0.65), '#f0abfc');
    if (!served && !harvested) state.rushCharge = Math.min(100, state.rushCharge + 6);
    return true;
  }

  function doRingShopBell() {
    if (stationCd.bell > 0) { showToast(`BELL ECHOING (${stationCd.bell.toFixed(1)}S)`); return false; }
    stationCd.bell = 2.5;
    stationBounces.bell = 0.65;
    state.rushCharge = Math.min(100, state.rushCharge + 5);
    const before = state.customers.length;
    spawnCustomer();
    sfxCoin(); witchBounce = 0.24; setExpr('happy', 520);
    spawnPopup(state.customers.length > before ? 'BELL // +CUSTOMER' : 'BELL // QUEUE FULL', new THREE.Vector3(-1.25, 1.95, 2.38), '#7dd3fc');
    return true;
  }

  function doPulseAether() {
    if (stationCd.aether > 0) { showToast(`SPIRE RECHARGING (${stationCd.aether.toFixed(1)}S)`); return false; }
    stationCd.aether = 2.5;
    stationBounces.aether = 0.55;
    const payout = Math.max(8, Math.round(getItemValue('elixir', false) * (1.4 + sumBranch('wireframe') * 0.25)));
    state.coin += payout; state.runCoin += payout;
    state.rushCharge = Math.min(100, state.rushCharge + 10);
    emitEtherBurst(10, true);
    sfxRng(); witchBounce = 0.30; setExpr('cast', 650);
    spawnPopup(`AETHER +${fmt(payout)} CR`, new THREE.Vector3(0.0, 1.85, -2.55), '#a5b4fc');
    return true;
  }


  // 4D Merchant enters quietly like a weird customer!
  function arriveMerchantCustomer() {
    if (state.merchantPhase !== 'away') return;
    state.merchantPhase = 'waiting';
    state.merchantZ = 3.8;
    state.merchantX = 1.48;
    state.merchantTimer = 32.0;
    merchantCustomerGrp.visible = true;
    merchantCustomerGrp.position.set(state.merchantX, 0.05, state.merchantZ);
  }

  // Clicking the weird 4D customer triggers the store-encompassing explosion + trade modal!
  function explodeMerchantAndTrade() {
    if (state.merchantPhase === 'away') return;
    if (state.merchantPhase === 'waiting') {
      state.merchantPhase = 'exploded';
      merchantExplosionGrp.visible = true;
      sfxMerchantExplode();
      setExpr('coin', 2400);
      emitEtherBurst(14, true);
    }
    openMerchantModal('wares');
  }

  function closeMerchantAndDepart() {
    merchantOverlay.classList.remove('open');
    state.merchantPhase = 'away';
    state.merchantTimer = 145.0 + Math.random() * 75.0;
    setExpr(state.streak >= 4 ? 'happy' : 'smug', 0);
  }

  function checkActProgression() {
    for (let i = ACTS.length - 1; i > state.act; i--) {
      if (state.rep >= ACTS[i].repReq) {
        state.act = i;
        sfxUpgrade();
        if (ACTS[i].toast) showToast(ACTS[i].toast);
        break;
      }
    }
  }

  // =========================================================================
  // 11. 4D MERCHANT UNIFIED MODAL (WARES + 220 BLUEPRINT + CHARTER)
  // =========================================================================
  const merchantOverlay = document.getElementById('merchant-overlay');
  function openMerchantModal(tab = 'wares') {
    merchantOverlay.classList.add('open');
    switchMerchantTab(tab);
  }
  function switchMerchantTab(tab) {
    [['mtab-wares','pane-wares','wares'], ['mtab-tree','pane-tree','tree'], ['mtab-charter','pane-charter','charter']].forEach(([bid, pid, k]) => {
      document.getElementById(bid).classList.toggle('active', k === tab);
      document.getElementById(pid).classList.toggle('active', k === tab);
    });
    document.getElementById('mtab-tree').textContent = `BLUEPRINT (${countOwnedNodes()}/220)`;
    if (tab === 'wares') renderWaresGrid();
    else if (tab === 'tree') {
      const vp = document.getElementById('tree-viewport');
      panX = vp.clientWidth / 2 - CX * treeScale; panY = vp.clientHeight / 2 - CY * treeScale;
      applyTreeTransform(); selectNode(selectedNodeId);
    } else renderAscension();
  }

  function buyNode(id, count = 1) {
    const n = NODE_MAP[id]; if (!n || !isUnlocked(n)) return false;
    let bought = 0; const target = count === 'max' ? n.maxLvl : count;
    while (bought < target && (state.lvls[id] || 0) < n.maxLvl) {
      const c = nodeCost(n); if (state.coin < c) break;
      state.coin -= c; state.lvls[id] = (state.lvls[id] || 0) + 1; bought++;
    }
    if (bought > 0) {
      sfxUpgrade(); setExpr('coin', 900);
      spawnPopup(`+${n.icon} UPGRADE`, new THREE.Vector3(0, 2.2, -2.5), '#7dd3c8');
      syncShop3D(); renderWaresGrid(); refreshTreeUI(); drawFloorLedger();
      document.getElementById('mtab-tree').textContent = `BLUEPRINT (${countOwnedNodes()}/220)`;
      return true;
    }
    return false;
  }

  function renderWaresGrid() {
    document.getElementById('wares-coin-lbl').textContent = `${fmt(state.coin)} CR AVAILABLE`;
    const grid = document.getElementById('wares-grid');
    const cands = NODES.filter(n => isUnlocked(n) && (state.lvls[n.id] || 0) < n.maxLvl)
      .sort((a, b) => nodeCost(a) - nodeCost(b)).slice(0, 12);
    grid.innerHTML = cands.map(n => {
      const cost = nodeCost(n), lvl = state.lvls[n.id] || 0, cant = state.coin < cost;
      return `<div class="upg-row ${cant ? 'cant' : ''}" data-nid="${n.id}">
        <div class="upg-left"><div class="upg-name">[${n.icon}] ${n.name} (${lvl}/${n.maxLvl})</div><div class="upg-eff">+${n.val} ${n.eff.toUpperCase()}</div></div>
        <div class="upg-cost">${fmt(cost)} CR</div></div>`;
    }).join('');
    grid.querySelectorAll('.upg-row').forEach(el => el.addEventListener('click', () => buyNode(el.dataset.nid, state.buyMode)));
  }

  let selectedNodeId = 'planter_0', panX = -1500, panY = -1650, treeScale = 0.65;
  const treeWorld = document.getElementById('tree-world');
  function applyTreeTransform() { treeWorld.style.transform = `translate(${panX}px, ${panY}px) scale(${treeScale})`; }

  function buildTreeOnce() {
    const pills = document.getElementById('branch-pills');
    BRANCHES.forEach((b, i) => {
      const btn = document.createElement('button');
      btn.className = 'chip-btn'; btn.textContent = `${b.icon} ${b.label}`; btn.style.borderColor = b.color;
      btn.addEventListener('click', () => {
        const first = NODES[i * 22]; const vp = document.getElementById('tree-viewport');
        panX = vp.clientWidth / 2 - first.x * treeScale; panY = vp.clientHeight / 2 - first.y * treeScale;
        applyTreeTransform(); selectNode(first.id);
      });
      pills.appendChild(btn);
    });
    const lines = [];
    NODES.forEach(n => n.req.forEach(r => { const p = NODE_MAP[r]; lines.push(`<line x1="${p.x}" y1="${p.y}" x2="${n.x}" y2="${n.y}" stroke="${n.color}" stroke-opacity="0.38" stroke-width="3"/>`); }));
    document.getElementById('tree-svg').innerHTML = lines.join('');
    const nodesEl = document.getElementById('tree-nodes');
    NODES.forEach(n => {
      const d = document.createElement('div');
      d.className = 't-node'; d.id = `tn-${n.id}`; d.style.left = `${n.x}px`; d.style.top = `${n.y}px`; d.textContent = n.icon;
      d.addEventListener('click', (e) => { e.stopPropagation(); selectNode(n.id); });
      d.addEventListener('dblclick', (e) => { e.stopPropagation(); buyNode(n.id, 1); selectNode(n.id); });
      nodesEl.appendChild(d);
    });
  }
  function selectNode(id) {
    selectedNodeId = id; const n = NODE_MAP[id]; if (!n) return;
    const lvl = state.lvls[id] || 0, cost = nodeCost(n);
    document.getElementById('insp-text').textContent = `${n.name} [LV ${lvl}/${n.maxLvl}] +${n.val} ${n.eff.toUpperCase()} // ${fmt(cost)} CR`;
    const btn = document.getElementById('btn-insp-buy');
    btn.disabled = !isUnlocked(n) || lvl >= n.maxLvl || state.coin < cost;
    btn.textContent = lvl >= n.maxLvl ? 'MAXED' : `BUY (${fmt(cost)} CR)`;
    refreshTreeUI();
  }
  function refreshTreeUI() {
    NODES.forEach(n => {
      const el = document.getElementById(`tn-${n.id}`); if (!el) return;
      const lvl = state.lvls[n.id] || 0, unl = isUnlocked(n), aff = unl && lvl < n.maxLvl && state.coin >= nodeCost(n);
      el.className = 't-node' + (unl ? ' unlocked' : '') + (lvl > 0 ? ' owned' : '') + (aff ? ' affordable' : '') + (selectedNodeId === n.id ? ' selected' : '');
    });
  }

  let ascTab = 'reset';
  function renderAscension() {
    const body = document.getElementById('asc-body'), pend = pendingSeals();
    if (ascTab === 'reset') {
      body.innerHTML = `<div style="font-size:11px;line-height:2;color:var(--bone)">
        <div>CURRENT SEALS: <span style="color:var(--gold)">${fmt(state.seals)}</span> (+${Math.round(state.seals * 20)}% SHOP VALUE)</div>
        <div>PENDING ON MIDNIGHT RESET: <span style="color:var(--mint)">+${fmt(pend)} SEALS</span> (REQUIRES 15K RUN CR)</div>
        <div style="margin-top:12px"><button class="chip-btn gold" style="padding:10px 16px" id="btn-do-reset" ${pend <= 0 ? 'disabled' : ''}>EXECUTE MIDNIGHT RESET (+${fmt(pend)} SEALS)</button></div>
      </div>`;
      const btn = document.getElementById('btn-do-reset');
      if (btn) btn.addEventListener('click', () => {
        if (pend <= 0) return;
        reportUnlocks();
        state.seals += pend; state.coin = 0; state.runCoin = 0; state.rep = 0; state.act = 0;
        state.reagents = 4; state.stock = { elixir: 1, charm: 0, relic: 0 }; state.hqStock = { elixir: 0, charm: 0, relic: 0 };
        state.lvls = {}; state.streak = 0; state.temp = hasRelic('r_hot') ? 65 : 22;
        state.customers.forEach(c => removeCustomerMesh(c.id)); state.customers = [];
        syncShop3D(); renderAscension(); renderWaresGrid(); drawFloorLedger();
        reportUnlocks();
        showToast(`MIDNIGHT RESET COMPLETE // +${fmt(pend)} SEALS`);
      });
    } else if (ascTab === 'perks') {
      body.innerHTML = `<div class="charter-grid">${PERKS.map(p => `<div class="charter-card ${state.perks[p.id] ? 'owned' : ''}" data-perk="${p.id}">
        <div class="c-title">${p.name}</div><div class="c-eff">+${Math.round(p.amt * 100)}% ${p.kind.toUpperCase()}</div>
        <div class="c-cost">${state.perks[p.id] ? 'OWNED' : `${fmt(p.cost)} SEALS`}</div></div>`).join('')}</div>`;
      body.querySelectorAll('[data-perk]').forEach(el => el.addEventListener('click', () => {
        const p = PERKS.find(x => x.id === el.dataset.perk);
        if (!p || state.perks[p.id] || state.seals < p.cost) return;
        state.seals -= p.cost; state.perks[p.id] = 1; sfxUpgrade(); renderAscension(); drawFloorLedger();
      }));
    } else {
      body.innerHTML = `<div class="charter-grid">${RELICS.map(r => `<div class="charter-card ${state.relics[r.id] ? 'owned' : ''}" data-relic="${r.id}">
        <div class="c-title">${r.name}</div><div class="c-eff">${r.eff}</div>
        <div class="c-cost">${state.relics[r.id] ? 'OWNED' : `${r.cost} SEALS`}</div></div>`).join('')}</div>`;
      body.querySelectorAll('[data-relic]').forEach(el => el.addEventListener('click', () => {
        const r = RELICS.find(x => x.id === el.dataset.relic);
        if (!r || state.relics[r.id] || state.seals < r.cost) return;
        state.seals -= r.cost; state.relics[r.id] = 1; sfxUpgrade(); renderAscension(); drawFloorLedger();
      }));
    }
  }

  function _notifyStation(key, msg, isNowVisible) {
    if (isNowVisible && !unlockedToastSent[key]) {
      unlockedToastSent[key] = true;
      if (state.started) showToast(msg);
    }
  }

  function syncShop3D() {
    ['elixir', 'charm', 'relic'].forEach(k => {
      const cnt = state.stock[k] || 0;
      shelfStockMeshes[k].forEach((m, i) => { m.visible = i < cnt; });
    });
    const totalLvls = totalUpgradeLevels();
    shelfUpgradeCurios.forEach((m, i) => { m.visible = i < totalLvls; });

    const pLvl = sumBranch('planter');
    const chLvl = sumBranch('charms');
    const rlLvl = sumBranch('relics');
    const caLvl = sumBranch('cauldron');
    const fmLvl = sumBranch('familiars');
    const sgLvl = sumBranch('signage');
    const aeLvl = sumBranch('wireframe');
    const shLvl = sumBranch('shelves');
    const ctLvl = sumBranch('counter');

    herbPlanterGrp.visible  = pLvl >= 1;
    sporePlanterGrp.visible = pLvl >= 3;
    charmRackGrp.visible    = chLvl >= 1 || state.act >= 1;
    charmPendants.forEach((p, i) => { p.visible = i < 3 || chLvl >= 3; });
    relicPedGrp.visible     = rlLvl >= 1 || state.act >= 2;
    stillGrp.visible        = caLvl >= 1;
    voidCat.visible         = fmLvl >= 1;
    wispFamiliar.visible    = fmLvl >= 3;
    signBellGrp.visible     = sgLvl >= 1;
    aetherSpireGrp.visible  = aeLvl >= 1;

    shelfLanterns.forEach((l, i) => { l.visible = shLvl >= (i + 1); });
    counterCoinStacks.forEach((c, i) => { c.visible = ctLvl >= (i + 1); });

    _notifyStation('herb',   'NEW PLANTER // MOONHERB BED SPROUTED (CLICK TO HARVEST)', herbPlanterGrp.visible);
    _notifyStation('spore',  'NEW PLANTER // STARSPORE BED SPROUTED (CLICK TO HARVEST)', sporePlanterGrp.visible);
    _notifyStation('charm',  'NEW STATION // CHARM RACK BUILT (CLICK TO CRAFT CHARMS)', charmRackGrp.visible);
    _notifyStation('relic',  'NEW STATION // RELIC PEDESTAL RAISED (CLICK TO FORGE)', relicPedGrp.visible);
    _notifyStation('still',  'NEW STATION // COPPER ALEMBIC STILL (CLICK FOR HQ DISTILL)', stillGrp.visible);
    _notifyStation('cat',    'NEW FAMILIAR // VOID CAT ARRIVED (CLICK TO PET)', voidCat.visible);
    _notifyStation('bell',   'NEW STATION // SHOP BELL HUNG (CLICK TO SUMMON)', signBellGrp.visible);
    _notifyStation('aether', 'NEW STATION // AETHER SPIRE RISEN (CLICK TO PULSE)', aetherSpireGrp.visible);

    const owned = countOwnedNodes();
    const outerVis = Math.max(0, Math.min(shopUpgradeProps.length, Math.floor((totalLvls - 6) / 2)));
    shopUpgradeProps.forEach((p, i) => { p.visible = i < outerVis || (owned > 15 && i < owned - 15); });
  }

  // =========================================================================
  // 12. INPUT, RAYCASTING & CONTEXTUAL 3D TEXT + MESH HIGHLIGHTS
  // =========================================================================
  const titleScreen = document.getElementById('title-screen');
  function enterShop() {
    if (state.started) return;
    state.started = true;
    titleScreen.classList.add('gone');
    setTimeout(() => titleScreen.classList.add('hidden'), 380);
    sfxUpgrade();
    drawFloorLedger();
  }
  document.getElementById('btn-enter-shop').addEventListener('click', enterShop);

  const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
  let dragging = false, dragMoved = false, lastX = 0, hoveredKind = null;

  stage.addEventListener('pointerdown', (e) => { dragging = true; dragMoved = false; lastX = e.clientX; });
  window.addEventListener('pointerup', () => { dragging = false; });
  stage.addEventListener('pointermove', (e) => {
    if (!state.started) return;
    if (dragging) {
      const dx = e.clientX - lastX; lastX = e.clientX;
      if (Math.abs(dx) > 2) dragMoved = true;
      camAngle -= dx * 0.0065; targetCamAngle = camAngle; updateCamera(); return;
    }
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const activeHits = interactables.filter(m => { if (m.userData.kind === 'merchant' && state.merchantPhase === 'away') return false; let p = m.parent; while (p) { if (p.visible === false) return false; p = p.parent; } return true; });
    const hits = raycaster.intersectObjects(activeHits, false);
    hoveredKind = hits.length > 0 ? hits[0].object.userData.kind : null;
    stage.style.cursor = hoveredKind ? 'pointer' : 'grab';
  });
  stage.addEventListener('click', (e) => {
    if (dragMoved || !state.started) return;
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const activeHits = interactables.filter(m => { if (m.userData.kind === 'merchant' && state.merchantPhase === 'away') return false; let p = m.parent; while (p) { if (p.visible === false) return false; p = p.parent; } return true; });
    const hits = raycaster.intersectObjects(activeHits, false);
    if (hits.length === 0) return;
    const d = hits[0].object.userData;
    if (d.kind === 'harvest') doHarvest(true);
    else if (d.kind === 'harvest_herb') doHarvestHerb();
    else if (d.kind === 'harvest_spore') doHarvestSpore();
    else if (d.kind === 'craft_charm') doCraftCharm();
    else if (d.kind === 'craft_relic') doForgeRelic();
    else if (d.kind === 'condense') doCondenseStill();
    else if (d.kind === 'pet_cat') doPetVoidCat();
    else if (d.kind === 'ring_bell') doRingShopBell();
    else if (d.kind === 'pulse_aether') doPulseAether();
    else if (d.kind === 'brew') doBrew(true);
    else if (d.kind === 'serve') serveNextReady(true);
    else if (d.kind === 'customer') serveCustomerById(d.extra, true);
    else if (d.kind === 'rng') pressRngButton();
    else if (d.kind === 'merchant') explodeMerchantAndTrade();
    syncShop3D();
    drawFloorLedger();
  });
  stage.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (state.started && hoveredKind === 'brew') cycleRecipe();
  });
  stage.addEventListener('wheel', (e) => {
    camZoom = Math.max(0.72, Math.min(1.55, camZoom - e.deltaY * 0.0007));
    targetCamZoom = camZoom; updateCamera();
  }, { passive: true });

  // Utility chips
  document.getElementById('btn-cam-iso').addEventListener('click', () => {
    state.camMode = 'iso'; camAngle = Math.PI * 0.25; targetCamAngle = camAngle; updateCamera();
    document.getElementById('btn-cam-iso').classList.add('active'); document.getElementById('btn-cam-turn').classList.remove('active');
  });
  document.getElementById('btn-cam-turn').addEventListener('click', () => {
    state.camMode = 'turn';
    document.getElementById('btn-cam-turn').classList.add('active'); document.getElementById('btn-cam-iso').classList.remove('active');
  });
  document.getElementById('btn-psx').addEventListener('click', (e) => {
    state.psxSnap = !state.psxSnap; psxUniformsShared.uSnap.value = state.psxSnap ? 420.0 : 0.0;
    resizeRenderer(); e.target.classList.toggle('active', state.psxSnap);
  });
  document.getElementById('btn-crt').addEventListener('click', (e) => {
    state.crtOn = !state.crtOn; document.getElementById('crt-overlay').classList.toggle('off', !state.crtOn);
    e.target.classList.toggle('active', state.crtOn);
  });
  document.getElementById('btn-mute').addEventListener('click', (e) => {
    state.muted = !state.muted; e.target.textContent = state.muted ? 'MUTE' : 'SFX';
  });

  // Merchant modal controls
  document.getElementById('mtab-wares').addEventListener('click', () => switchMerchantTab('wares'));
  document.getElementById('mtab-tree').addEventListener('click', () => switchMerchantTab('tree'));
  document.getElementById('mtab-charter').addEventListener('click', () => switchMerchantTab('charter'));
  document.getElementById('btn-close-merchant').addEventListener('click', closeMerchantAndDepart);
  [['btn-buy-1', 1], ['btn-buy-5', 5], ['btn-buy-max', 'max']].forEach(([id, val]) => {
    document.getElementById(id).addEventListener('click', () => {
      state.buyMode = val;
      ['btn-buy-1','btn-buy-5','btn-buy-max'].forEach(b => document.getElementById(b).classList.toggle('active', b === id));
    });
  });
  document.getElementById('btn-insp-buy').addEventListener('click', () => { buyNode(selectedNodeId, 1); selectNode(selectedNodeId); });
  document.getElementById('btn-tree-buy-next').addEventListener('click', () => {
    const next = NODES.filter(n => isUnlocked(n) && (state.lvls[n.id] || 0) < n.maxLvl && state.coin >= nodeCost(n)).sort((a, b) => nodeCost(a) - nodeCost(b))[0];
    if (next) { buyNode(next.id, 1); selectNode(next.id); }
  });
  document.getElementById('btn-zoom-in').addEventListener('click', () => { treeScale = Math.min(1.4, treeScale * 1.2); applyTreeTransform(); });
  document.getElementById('btn-zoom-out').addEventListener('click', () => { treeScale = Math.max(0.22, treeScale / 1.2); applyTreeTransform(); });
  document.getElementById('btn-zoom-fit').addEventListener('click', () => {
    const vp = document.getElementById('tree-viewport');
    treeScale = 0.28; panX = vp.clientWidth / 2 - CX * treeScale; panY = vp.clientHeight / 2 - CY * treeScale; applyTreeTransform();
  });
  const treeVp = document.getElementById('tree-viewport');
  let tDrag = false, tx0 = 0, ty0 = 0;
  treeVp.addEventListener('pointerdown', (e) => { tDrag = true; tx0 = e.clientX - panX; ty0 = e.clientY - panY; });
  window.addEventListener('pointermove', (e) => { if (tDrag) { panX = e.clientX - tx0; panY = e.clientY - ty0; applyTreeTransform(); } });
  window.addEventListener('pointerup', () => { tDrag = false; });

  [['tab-asc-reset','reset'], ['tab-asc-perks','perks'], ['tab-asc-relics','relics']].forEach(([id, key]) => {
    document.getElementById(id).addEventListener('click', () => {
      ascTab = key;
      ['tab-asc-reset','tab-asc-perks','tab-asc-relics'].forEach(t => document.getElementById(t).classList.toggle('active', t === id));
      renderAscension();
    });
  });

  window.addEventListener('keydown', (e) => {
    if (!state.started) {
      if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); enterShop(); }
      return;
    }
    if (e.code === 'Escape' && merchantOverlay.classList.contains('open')) { closeMerchantAndDepart(); return; }
    if (merchantOverlay.classList.contains('open')) return;
    if (e.code === 'Space') { e.preventDefault(); serveNextReady(true); syncShop3D(); drawFloorLedger(); }
    else if (e.key === '1' || e.key === 'h' || e.key === 'H') { doHarvest(true); syncShop3D(); drawFloorLedger(); }
    else if (e.key === '2' || e.key === 'b' || e.key === 'B') { doBrew(true); syncShop3D(); drawFloorLedger(); }
    else if (e.key === 'q' || e.key === 'Q') { cycleRecipe(); }
    else if (e.key === 'r' || e.key === 'R') { pressRngButton(); drawFloorLedger(); }
  });
  window.addEventListener('resize', resizeRenderer);

  // =========================================================================
  // 13. MAIN SIMULATION & RENDER LOOP
  // =========================================================================
  buildTreeOnce();
  spawnCustomer();
  syncShop3D();
  drawFloorLedger();
  reportUnlocks({ silent: true });

  let prev = performance.now(), lastLedgerTick = 0, saveAcc = 0, surgeEmitAcc = 0;

  function animate(now) {
    if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { allPixelRedraws.forEach(fn => fn()); });
  }
  window.__br3wQA = { state, syncShop3D, doHarvestHerb, doHarvestSpore, doCraftCharm, doForgeRelic, doCondenseStill, doPetVoidCat, doRingShopBell, doPulseAether, getVis: () => ({ herb: herbPlanterGrp.visible, spore: sporePlanterGrp.visible, charm: charmRackGrp.visible, relic: relicPedGrp.visible, still: stillGrp.visible, cat: voidCat.visible, wisp: wispFamiliar.visible, bell: signBellGrp.visible, aether: aetherSpireGrp.visible }) };
  requestAnimationFrame(animate);
    const dt = Math.min(0.1, (now - prev) / 1000);
    prev = now;
    const tSec = now * 0.001;
    psxUniformsShared.uTime.value = tSec;

    if (state.camMode === 'turn' && !dragging) {
      camAngle += dt * 0.22; targetCamAngle = camAngle; updateCamera();
    }

    if (state.started) {
      const caps = getCaps();
      state.reagents = Math.min(caps.reagents, state.reagents + getPassiveReagRate() * dt);
      state.temp = Math.max(hasRelic('r_hot') ? 65 : 18, state.temp - 3.4 * dt);
      if (state.rngPulseCd > 0) state.rngPulseCd = Math.max(0, state.rngPulseCd - dt);
      if (state.rushLeft > 0) {
        state.rushLeft = Math.max(0, state.rushLeft - dt);
        surgeEmitAcc += dt;
        if (surgeEmitAcc >= 0.36) { surgeEmitAcc = 0; emitEtherBurst(4, true); }
      }

      const fam = sumBranch('familiars');
      if (fam > 0) {
        state.autoBrewAcc += dt * (0.18 + fam * 0.09) * (1 + sumPerk('brewSpeed')) * (state.rushLeft > 0 ? 1.6 : 1);
        if (state.autoBrewAcc >= 1) { state.autoBrewAcc -= 1; doBrew(false); }
        state.autoServeAcc += dt * (0.18 + fam * 0.08) * (hasRelic('r_cat') ? 2.0 : 1.0) * (state.rushLeft > 0 ? 1.6 : 1);
        if (state.autoServeAcc >= 1) { state.autoServeAcc -= 1; serveNextReady(false); }
      }

      const flowRate = (1 + sumBranch('signage') * 0.055) * (state.rushLeft > 0 ? 1.75 : 1.0);
      state.custSpawnTimer -= dt * flowRate;
      if (state.custSpawnTimer <= 0) {
        spawnCustomer();
        state.custSpawnTimer = Math.max(2.4, 7.2 - state.act * 0.85);
      }
      for (let i = state.customers.length - 1; i >= 0; i--) {
        const c = state.customers[i];
        if (state.tutStep >= 3) c.patience -= dt;
        if (c.z > 1.75) c.z = Math.max(1.75, c.z - dt * 2.8);
        if (c.patience <= 0) {
          state.streak = 0; removeCustomerMesh(c.id); state.customers.splice(i, 1);
          showToast(`${c.fn.glyph} DECOHERED`);
        }
      }

      // 4D Merchant rotating arrival & patient waiting at counter
      if (state.tutStep >= 3 && state.merchantPhase !== 'exploded') {
        state.merchantTimer -= dt;
        if (state.merchantTimer <= 0) {
          if (state.merchantPhase === 'away') arriveMerchantCustomer();
          else if (state.merchantPhase === 'waiting') {
            state.merchantPhase = 'away';
            state.merchantTimer = 145.0 + Math.random() * 75.0;
          }
        }
      }
    }

    // 4D Merchant animation: sits like a weird customer -> explodes ONLY when clicked!
    if (state.merchantPhase === 'waiting' || state.merchantPhase === 'exploded') {
      merchantCustomerGrp.visible = true;
      if (state.merchantZ > 1.78) state.merchantZ = Math.max(1.78, state.merchantZ - dt * 2.1);
      merchantCustomerGrp.position.set(state.merchantX, 0.05, state.merchantZ);
      // Uncanny subtle twitch while sitting quietly at the counter
      merchCore.rotation.y = tSec * 1.4;
      merchCore.rotation.x = tSec * 0.9 + Math.sin(tSec * 7.0) * 0.08;
      updateTesseract(tSec, state.merchantPhase === 'exploded' ? 0.95 : 0.42);
      merchMiniDollars.forEach((d, i) => {
        const a = d.ang + tSec * 1.6;
        d.sp.position.set(Math.cos(a) * 0.68, 1.05 + Math.sin(tSec * 3.0 + i) * 0.22, Math.sin(a) * 0.68);
      });
      lblMerch3D.visible = (hoveredKind === 'merchant' || state.merchantPhase === 'waiting');
      lblMerch3D.userData.setText(hoveredKind === 'merchant' ? '$ TRADE $' : '$ ??? $', '#fde047');
      lblMerch3D.position.set(state.merchantX, 2.38 + Math.sin(tSec * 4.0) * 0.08, state.merchantZ);
    } else {
      merchantCustomerGrp.visible = false;
      lblMerch3D.visible = false;
    }

    const targetExp = state.merchantPhase === 'exploded' ? 1.0 : 0.0;
    state.merchantExplodeBlend += (targetExp - state.merchantExplodeBlend) * Math.min(1, dt * 4.5);
    psxUniformsShared.uMerchant.value = state.merchantExplodeBlend;
    if (state.merchantExplodeBlend > 0.01) {
      merchantExplosionGrp.visible = true;
      storeCage.scale.setScalar(0.12 + state.merchantExplodeBlend * 0.88);
      storeCage.rotation.y = Math.sin(tSec * 0.35) * 0.08;
      merchOrbitDollars.forEach((d, i) => {
        const a = d.ang + tSec * 0.65;
        const rad = d.rad * state.merchantExplodeBlend;
        d.sp.position.set(Math.cos(a) * rad, d.baseY + Math.sin(tSec * 2.2 + i) * 0.2, Math.sin(a) * rad);
        d.sp.material.opacity = state.merchantExplodeBlend;
      });
    } else {
      merchantExplosionGrp.visible = false;
    }

    // Contextual No-Panel 3D Text + Smart Mesh Highlighting
    const lowIngredients = state.reagents < getRecipeCost(state.activeRecipe);
    const readyCust = state.customers.find(c => (state.stock[c.want] || 0) > 0);
    const needBrew = !lowIngredients && state.customers.length > 0 && !readyCust;

    const showHarvest = state.started && (state.tutStep === 0 || lowIngredients || hoveredKind === 'harvest');
    const showBrew    = state.started && (state.tutStep === 1 || needBrew || inSweetSpot() || hoveredKind === 'brew');
    const showServe   = state.started && (state.tutStep === 2 || !!readyCust || hoveredKind === 'serve' || hoveredKind === 'customer');
    const showRng     = state.started && (state.rushCharge >= 100 || state.rushLeft > 0 || hoveredKind === 'rng');

    lblHarvest3D.visible = showHarvest;
    lblHarvest3D.position.y = 2.28 + Math.sin(tSec * 4.5) * 0.08;
    lblHarvest3D.userData.setText(state.tutStep === 0 ? '> HARVEST <' : 'HARVEST', lowIngredients || state.tutStep === 0 ? '#fde047' : '#a7f3d0');

    lblBrew3D.visible = showBrew;
    lblBrew3D.position.y = 2.58 + Math.sin(tSec * 4.2 + 1) * 0.08;
    lblBrew3D.userData.setText(state.tutStep === 1 ? '> BREW <' : (inSweetSpot() ? 'BREW [HQ]' : 'BREW'), inSweetSpot() || state.tutStep === 1 ? '#fde047' : '#ffe09c');

    lblServe3D.visible = showServe;
    lblServe3D.position.y = 2.70 + Math.sin(tSec * 4.2 + 2) * 0.08;
    lblServe3D.userData.setText(state.tutStep === 2 ? '> SERVE <' : 'SERVE', state.tutStep === 2 ? '#fde047' : '#9eeae2');

    lblRng3D.visible = showRng;
    lblRng3D.position.y = 2.48 + Math.sin(tSec * 5.0) * 0.07;
    lblRng3D.userData.setText(state.rushLeft > 0 ? `SURGE ${Math.ceil(state.rushLeft)}s` : (state.rushCharge >= 100 ? 'RNG READY' : `RNG ${Math.round(state.rushCharge)}%`), (state.rushCharge >= 100 || state.rushLeft > 0) ? '#fde047' : '#c7d2fe');

    const pulse = 0.55 + Math.sin(tSec * 6.0) * 0.25;
    const hGlow = (state.tutStep === 0 || lowIngredients || hoveredKind === 'harvest') ? pulse : 0.0;
    const bGlow = (state.tutStep === 1 || needBrew || hoveredKind === 'brew') ? pulse : 0.0;
    const sGlow = (state.tutStep === 2 || hoveredKind === 'serve' || hoveredKind === 'customer') ? pulse : 0.0;
    matPlanter.uniforms.uGlow.value = hGlow;
    matShroomA.uniforms.uGlow.value = hGlow;
    matShroomB.uniforms.uGlow.value = hGlow;
    matCauldron.uniforms.uGlow.value = bGlow;
    matCounter.uniforms.uGlow.value = sGlow;
    rngCoreMat.uniforms.uGlow.value = showRng ? pulse : 0.0;

    // Animate quantum customers: travel along the parallel highway first, then turn up into the store!
    state.customers.forEach(c => {
      if (typeof c.x !== 'number') c.x = c.slotX;
      if (c.onHighway) {
        c.x = Math.min(c.slotX, c.x + dt * 4.6);
        if (c.x >= c.slotX - 0.02) { c.x = c.slotX; c.onHighway = false; }
      } else if (c.z > 1.75) {
        c.z = Math.max(1.75, c.z - dt * 3.1);
      }
      const entry = custMeshes.get(c.id);
      if (!entry) return;
      entry.group.position.x = c.x;
      entry.group.position.z = c.z;
      if (entry.textGroup) entry.textGroup.position.set(c.x, 0.05, c.z);
      entry.manifold.rotation.y += dt * 1.4;
      entry.manifold.rotation.x += dt * 0.85;
      entry.manifold.position.y = 0.92 + Math.sin(now * 0.004 + c.id) * 0.10;
      entry.ring.rotation.z -= dt * 1.2;
    });

    // Ether number/function particles
    for (let i = etherParticles.length - 1; i >= 0; i--) {
      const p = etherParticles[i];
      p.life += dt;
      if (p.life >= p.maxLife) { p.el.remove(); etherParticles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 28 * dt;
      p.el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`;
      p.el.style.opacity = (1.0 - p.life / p.maxLife).toFixed(2);
    }

    // Rolling Coin/s
    const cutoff = now - 10000;
    while (state.recentSales.length > 0 && state.recentSales[0].t < cutoff) state.recentSales.shift();
    state.coinPerSecSmooth = state.recentSales.reduce((a, b) => a + b.amt, 0) / 10;

    // Witch & Shop Animations
    witchBounce = Math.max(0, witchBounce - dt * 1.8);
    planterBounce = Math.max(0, planterBounce - dt * 2.6);
    witchBody.position.y = Math.sin(now * 0.0032) * 0.045 + witchBounce * 0.24;
    const wtSec = now * 0.001;
    witchUniforms.uTime.value = wtSec;
    witchUniforms.uStepTime.value = Math.floor(wtSec * 6.0);
    animateWitchRig(wtSec, witchBounce);
    numericStreamTex.offset.x = -(wtSec * 0.28) % 1;
    for (let si = 0; si < br3wStreamFns.length; si++) {
      const spr = br3wStreamFns[si];
      const p = (wtSec * 0.13 + spr.userData.offset) % 1.0;
      spr.position.set(-11.2 + p * 22.4, 0.36 + Math.sin(wtSec * 2.4 + spr.userData.offset * 12) * 0.07, spr.userData.laneZ);
      spr.material.opacity = p < 0.08 ? p / 0.08 : p > 0.92 ? (1.0 - p) / 0.08 : 0.88;
    }
    bellMesh.rotation.y += dt * 0.8;

    const rngReady = state.rushCharge >= 100 || state.rushLeft > 0;
    rngCrystal.rotation.y += dt * (rngReady ? 3.8 : 1.1);
    rngCrystal.position.y = 1.36 + Math.sin(tSec * (rngReady ? 7.0 : 2.6)) * 0.07;
    rngRing.scale.setScalar(0.55 + (state.rushLeft > 0 ? 0.65 : (state.rushCharge / 100) * 0.55));
    rngRingMat.color.setHex(rngReady ? 0xfacc15 : 0x7dd3c8);

    // Visual Cauldron Temp
    const tempNorm = state.temp / 100;
    const isSweet = inSweetSpot();
    const isHot = state.temp > 90;
    brothMat.color.setHex(isSweet ? 0xfacc15 : (isHot ? 0xfda4af : (state.temp >= 40 ? 0xe07a9a : 0x5b4d82)));
    flameMatA.color.setHex(isSweet ? 0xfacc15 : (isHot ? 0xfda4af : (state.temp >= 40 ? 0xe89b60 : 0x4b4668)));
    sweetHaloMat.opacity = isSweet ? (0.55 + Math.sin(tSec * 8.0) * 0.25) : 0.0;
    sweetHalo.scale.setScalar(1.0 + Math.sin(tSec * 5.0) * 0.06);
    bubMat.color.setHex(isSweet ? 0xfacc15 : 0x7dd3c8);

    fireFlames.forEach((fl, i) => {
      const h = 0.35 + tempNorm * 1.15 + Math.sin(now * 0.015 + i * 1.7) * 0.25;
      fl.scale.set(0.7 + tempNorm * 0.45, h, 0.7 + tempNorm * 0.45);
      fl.rotation.y += dt * (1.2 + tempNorm * 3.0);
    });
    const bubSpd = 0.0007 + tempNorm * 0.0018;
    caulBubbles.forEach(b => {
      const t = ((now * bubSpd + b.phase) % 1.0);
      b.mesh.position.y = 1.02 + t * (0.45 + tempNorm * 0.55);
      b.mesh.scale.setScalar((0.7 + tempNorm * 0.5) * (1.0 - t * 0.65));
      b.mesh.rotation.y += dt * 2.0;
    });

    const caps = getCaps();
    shrooms.forEach((s, i) => {
      const sc = 0.78 + Math.min(0.45, (state.reagents / caps.reagents) * 0.45);
      const boost = (showHarvest ? (1.09 + Math.sin(tSec * 6) * 0.05) : 1.0) + planterBounce * 0.35;
      s.scale.setScalar((sc + Math.sin(now * 0.003 + i) * 0.03) * boost);
    });
    shelfUpgradeCurios.forEach((m, i) => { if (m.visible) m.rotation.y += dt * (0.4 + (i % 3) * 0.2); });
    shopUpgradeProps.forEach((p, i) => { if (p.visible) p.rotation.y += dt * (0.7 + (i % 3) * 0.25); });

    // Cooldowns, bounces & animations for growable 3D stations
    Object.keys(stationBounces).forEach(k => { stationBounces[k] = Math.max(0, stationBounces[k] - dt * 2.5); });
    Object.keys(stationCd).forEach(k => { stationCd[k] = Math.max(0, stationCd[k] - dt); });

    if (herbPlanterGrp.visible) {
      herbFronds.forEach((f, i) => {
        const sc = (0.92 + Math.sin(tSec * 2.4 + i) * 0.05) + stationBounces.herb * 0.35;
        f.scale.setScalar(sc);
        f.rotation.y += dt * 0.35;
      });
    }
    if (sporePlanterGrp.visible) {
      sporeCrystals.forEach((c, i) => {
        const sc = (0.94 + Math.sin(tSec * 3.0 + i * 1.2) * 0.06) + stationBounces.spore * 0.38;
        c.scale.setScalar(sc);
        c.rotation.y -= dt * 0.55;
      });
    }
    if (charmRackGrp.visible) {
      charmPendants.forEach((p, i) => {
        p.rotation.z = Math.sin(tSec * 2.8 + i * 1.1) * (0.12 + stationBounces.charm * 0.85);
        p.rotation.y += dt * (0.8 + stationBounces.charm * 4.0);
      });
    }
    if (relicPedGrp.visible) {
      relicOrb.rotation.y += dt * (1.2 + stationBounces.relic * 6.0);
      relicOrb.rotation.x += dt * 0.6;
      relicOrb.position.y = 1.24 + Math.sin(tSec * 2.6) * 0.08 + stationBounces.relic * 0.25;
      relicRing.rotation.x = tSec * 0.9;
      relicRing.rotation.y = tSec * 1.4;
    }
    if (stillGrp.visible) {
      stillCoil.rotation.z += dt * (1.5 + stationBounces.still * 5.0);
      stillCoil.position.y = 1.18 + Math.sin(tSec * 3.6) * 0.05 + stationBounces.still * 0.18;
    }
    if (voidCat.visible) {
      voidCat.position.y = 1.06 + Math.sin(tSec * 3.2) * 0.03 + stationBounces.cat * 0.32;
    }
    if (wispFamiliar.visible) {
      wispFamiliar.position.x = Math.cos(tSec * 0.9) * 1.45;
      wispFamiliar.position.z = -0.25 + Math.sin(tSec * 0.9) * 0.95;
      wispFamiliar.position.y = 1.92 + Math.sin(tSec * 3.5) * 0.14;
      wispFamiliar.rotation.y += dt * 2.0;
    }
    if (signBellGrp.visible) {
      signSwing.rotation.z = Math.sin(tSec * 3.2) * (0.08 + stationBounces.bell * 0.95);
    }
    if (aetherSpireGrp.visible) {
      aetherCrystal.rotation.y += dt * (1.5 + stationBounces.aether * 7.0);
      aetherCrystal.position.y = 1.02 + Math.sin(tSec * 3.0) * 0.08 + stationBounces.aether * 0.28;
      aetherHalo.rotation.x = tSec * 1.2;
      aetherHalo.rotation.z = -tSec * 1.0;
    }
    shelfLanterns.forEach((l, i) => { if (l.visible) { l.rotation.y += dt * 0.9; l.position.y = 2.38 + Math.sin(tSec * 2.2 + i) * 0.04; } });

    // Contextual raised 3D labels for unlocked stations (shown on hover, or planters when low on ingredients)
    lblHerb3D.visible   = state.started && herbPlanterGrp.visible  && (hoveredKind === 'harvest_herb' || lowIngredients);
    lblSpore3D.visible  = state.started && sporePlanterGrp.visible && (hoveredKind === 'harvest_spore' || lowIngredients);
    lblCharm3D.visible  = state.started && charmRackGrp.visible    && (hoveredKind === 'craft_charm');
    lblRelic3D.visible  = state.started && relicPedGrp.visible     && (hoveredKind === 'craft_relic');
    lblStill3D.visible  = state.started && stillGrp.visible        && (hoveredKind === 'condense');
    lblCat3D.visible    = state.started && voidCat.visible         && (hoveredKind === 'pet_cat');
    lblBell3D.visible   = state.started && signBellGrp.visible     && (hoveredKind === 'ring_bell');
    // Keep mid-room clean: hide floating hover sprites & project hover info onto shop walls instead
    lblHarvest3D.visible = false; lblBrew3D.visible = false; lblServe3D.visible = false; lblRng3D.visible = false;
    lblHerb3D.visible = false; lblSpore3D.visible = false; lblCharm3D.visible = false; lblRelic3D.visible = false;
    lblStill3D.visible = false; lblCat3D.visible = false; lblBell3D.visible = false; lblAether3D.visible = false;
    const HOVER_WALL_MAP = {
      harvest:       ['HARVEST',     'GATHER SHROOMS',      '#a7f3d0'],
      brew:          [inSweetSpot() ? 'BREW [HQ]' : 'BREW', 'STIR PARADOX CAULDRON', '#ffe047'],
      serve:         ['SERVE',       'HAND OVER POTION',    '#7dd3c8'],
      rng:           [state.rushLeft > 0 ? ('SURGE ' + Math.ceil(state.rushLeft) + 's') : 'RNG SURGE', 'ROLL QUANTUM MODIFIER', '#c7d2fe'],
      harvest_herb:  ['HERB +1.4x',  'HARVEST HERBS',       '#86efac'],
      harvest_spore: ['SPORE +2x',   'HARVEST SPORES',      '#fde047'],
      craft_charm:   ['CRAFT CHARM', 'CHARM RACK',          '#7dd3c8'],
      craft_relic:   ['FORGE RELIC', 'RELIC PEDESTAL',      '#c4b5fd'],
      condense:      ['HQ STILL',    'DISTILL ESSENCE',     '#f2c97d'],
      pet_cat:       ['PET CAT',     'VOID FAMILIAR :3',    '#f0abfc'],
      ring_bell:     ['RING BELL',   'SUMMON CUSTOMERS',    '#7dd3fc'],
      pulse_aether:  ['AETHER SPIRE','BOOST STREAM',        '#a5b4fc'],
      merchant:      ['$ TRADE $',   'PARADOX MERCHANT',    '#fde047'],
    };
    const hwEntry = hoveredKind ? HOVER_WALL_MAP[hoveredKind] : null;
    if (hwEntry) drawWallHoverProjection(hwEntry[0], hwEntry[1], hwEntry[2]);
    else drawWallHoverProjection('', '', '#7dd3c8');

    motePts.rotation.y += dt * 0.05;

    if (now - lastLedgerTick > 180) { lastLedgerTick = now; drawFloorLedger(); syncShop3D(); }
    saveAcc += dt;
    if (saveAcc >= 5) {
      saveAcc = 0;
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({
          tutStep: state.tutStep, coin: state.coin, runCoin: state.runCoin, rep: state.rep,
          seals: state.seals, act: state.act, reagents: state.reagents,
          stock: state.stock, hqStock: state.hqStock, activeRecipe: state.activeRecipe,
          lvls: state.lvls, perks: state.perks, relics: state.relics,
          merchantFirstTriggered: state.merchantFirstTriggered
        }));
      } catch (e) {}
      reportUnlocks();
    }
    renderer.render(scene, camera);
    textRenderer.render(textScene, camera);
  }
  requestAnimationFrame(animate);
})();
