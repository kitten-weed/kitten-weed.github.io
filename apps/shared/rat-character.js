/*
 * rat-character.js - shared R4TMAKER rat character contract.
 *
 * Classic browser script (no build step, no imports) that exposes
 * window.RatCharacter, loaded before game code in all four apps. It holds the
 * single source of truth for character tables, the RAT1 save codec and resolve().
 *
 * Save format (localStorage key 'fpe.character.v1', or a #rat= link):
 *   RAT1.<base64url(JSON)> where JSON is {
 *     v: 1, cfg: { body, eyes, mouth, hair, top, bottom, hands, shoes, accessory },
 *     fx: shader id, pal: palette id, room: room id, pose: pose id,
 *     look: preset id | null, pat: pattern id,
 *     colors: { slot: { channel: '#rrggbb' } },
 *     props: { height, legs, arms, handSize, headSize, width }
 *   }
 * decode(raw) accepts a RAT1 code, a #rat= / ?rat= link or an already parsed
 * object; it returns null unless the object has v === 1, and runs sanitize().
 * sanitize(raw) accepts any object and repairs known fields: unknown part ids
 * fall back to the saved look preset (or V5 HERO defaults), unknown FX becomes
 * 'plushie', unknown palette becomes 'mono', colours must be #rrggbb, and
 * proportions are clamped/snapped to their step. It leaves 'room' and unknown
 * 'look' strings untouched; RatUnlocks.sanitizeCharacterData() gates those.
 * Legacy rule: keep field names, ids and STORE_KEY stable. Add fields with safe
 * defaults; never recycle an id for a different part or palette.
 *
 * Tables (keep in sync with stayawake/apps/r4tmaker/src/materials.js; r4tmaker
 * imports these shared tables and the standalone prototype reads LOOK_PRESETS
 * and STORE_KEY from window.RatCharacter) are: PALETTES, BODY_TONES,
 * PART_IDS/PART_ITEMS, LOOK_PRESETS, SHADER_MODES, PATTERNS, POSE_STYLES,
 * COLOR_TARGETS/COLOR_CHANNELS/SWATCHES, PROPORTIONS.
 *
 * Lock gating: resolve() asks window.RatUnlocks.sanitizeCharacterData() to
 * strip locked cosmetics before building colours/traits. Without RatUnlocks the
 * raw character still resolves, which keeps offline/standalone use working.
 *
 * Public API:
 *   Tables/constants: STORE_KEY, PALETTES, BODY_TONES, DEFAULT_CONFIG, PART_IDS,
 *     PART_ITEMS, LOOK_PRESETS, LOOK_CONFIGS, SHADER_MODES, SHADER_IDS,
 *     PATTERNS, PATTERN_IDS, POSE_STYLES, POSE_IDS, COLOR_TARGETS,
 *     COLOR_CHANNELS, COLOR_CHANNEL_IDS, COLOR_SLOTS, COLOR_SWATCHES,
 *     PROPORTIONS, PROP_LIMITS, FALLBACK_LOOK
 *   Codec/helpers: encode(data), decode(raw), sanitize(raw), defaultData(),
 *     loadRaw(), load(), resolve(input), subscribe(fn),
 *     mixHex(a, b, t), darkenHex(hex, amount), lightenHex(hex, amount)
 */
(function (root) {
  'use strict';

  const STORE_KEY = 'fpe.character.v1';

  // Keep these tables in sync with stayawake/apps/r4tmaker/src/materials.js.
  const PALETTES = [
    { id: 'mono', name: 'MONO+RED', g: '#0a0b0e', m: '#282c34', a: '#f4f6fa', s: '#a1a8b8', r: '#ff1e38' },
    { id: 'paper', name: 'PAPER+RED', g: '#16171c', m: '#4b4d57', a: '#f3eee3', s: '#b9b2a3', r: '#ff2f47' },
    { id: 'candy', name: '5D.AURA', g: '#150d1a', m: '#3a2545', a: '#ffbed0', s: '#a0f6ff', r: '#8cf5ff' },
    { id: 'phosphor', name: 'PHOSPHOR.GLOW', g: '#090d14', m: '#182430', a: '#f0c050', s: '#00ffff', r: '#00ff9c' },
    { id: 'b3ll', name: 'B3LL.HEX', g: '#120a1d', m: '#2a1c3d', a: '#f4b4e6', s: '#7ff0ff', r: '#ff7ae5' },
    { id: 'liberos', name: 'LIBEROS', g: '#07110c', m: '#14291e', a: '#c6ffdd', s: '#62f5a6', r: '#39ff88' },
    { id: 'kitten', name: 'KITTEN.W', g: '#140912', m: '#2e1429', a: '#ffd6f6', s: '#ff9ce3', r: '#ff4da6' },
    { id: 'void0', name: 'VOID.000', g: '#000000', m: '#16161a', a: '#ffffff', s: '#ff1e38', r: '#ff0033' },
    { id: 'plush', name: 'PLUSH PINK', g: '#2a1822', m: '#6b3a52', a: '#ffe4ee', s: '#ffd1e3', r: '#ff6fa5' },
    { id: 'latte', name: 'COZY LATTE', g: '#2a1a10', m: '#6b4630', a: '#ffe7c4', s: '#ffc987', r: '#ff7a4d' },
    { id: 'nite', name: 'PSX NITE', g: '#0b0d24', m: '#2c3166', a: '#e9e6ff', s: '#7fe7ff', r: '#ff4f9a' },
    { id: 'sakura', name: 'SAKURA STATIC', g: '#1f1220', m: '#4b2a48', a: '#fff0f5', s: '#ffb7d5', r: '#ff3d7f' },
  ];

  const BODY_TONES = [
    { id: 'code', name: 'LIVING CODE', dark: true, matrix: true, skin: '#0b0c11', ink: '#f4f6fa', cheek: '#ff1e38' },
    { id: 'paper', name: 'PAPER', dark: false, skin: '#f2eadb', ink: '#17181d', cheek: '#ff3b52' },
    { id: 'ash', name: 'ASH', dark: false, skin: '#c9c4ba', ink: '#15161a', cheek: '#ff3b52' },
    { id: 'rose', name: 'ROSE PAPER', dark: false, skin: '#f3c8ce', ink: '#1b1418', cheek: '#ff3b52' },
    { id: 'mint', name: 'MINT PAPER', dark: false, skin: '#cfe6d7', ink: '#122018', cheek: '#ff3b52' },
    { id: 'ink', name: 'INK', dark: true, matrix: false, skin: '#191b22', ink: '#f4f6fa', cheek: '#ff1e38' },
  ];

  const DEFAULT_CONFIG = {
    body: 'code',
    eyes: 'normal',
    mouth: 'none',
    hair: 'rat-bob',
    top: 'tank',
    bottom: 'skirt',
    hands: 'claws',
    shoes: 'none',
    accessory: 'none',
  };

  const PART_IDS = {
    body: ['code', 'paper', 'ash', 'rose', 'mint', 'ink'],
    eyes: ['normal', 'feliz', 'enojado', 'triste', 'asustado', 'somnoliento', 'mareado', 'travieso', 'enamorado', 'verguenza', 'star', 'blink'],
    mouth: ['none', 'smile', 'fang', 'open', 'cat', 'wavy', 'flat', 'frown'],
    hair: ['rat-bob', 'bob', 'hime', 'mop', 'pony', 'buns', 'long', 'spiky'],
    top: ['tank', 'blouse', 'hoodie', 'cardigan', 'vest', 'blazer'],
    bottom: ['skirt', 'shorts', 'trousers', 'long-skirt', 'pinafore', 'culottes'],
    hands: ['claws', 'round', 'boxy', 'sharp', 'baby', 'paw', 'robot', 'slender', 'burnt'],
    shoes: ['none', 'mary-jane', 'sneaker', 'boot', 'loafer', 'skate'],
    accessory: ['none', 'bunny', 'bow', 'star-clip', 'horns', 'halo', 'cat-ears'],
  };

  // One shared look preset table: r4tmaker UI, save/load and all games read this.
  const LOOK_PRESETS = [
    {
      id: 'v5-hero', name: 'V5 HERO', tag: 'THE ORIGINAL SILHOUETTE', pose: 'stand', palette: 'mono', style: 'clay', room: 'homeroom',
      swatch: ['#30333e', '#f4f6fa', '#ff1e38'],
      config: { body: 'code', eyes: 'normal', mouth: 'none', hair: 'rat-bob', top: 'tank', bottom: 'skirt', hands: 'claws', shoes: 'none', accessory: 'none' },
    },
    {
      id: 'velvet-moe', name: 'VELVET MOE', tag: 'SOFT / ALLURING / SAKURA', pose: 'look', palette: 'plush', style: 'plushie', room: 'bedroom',
      swatch: ['#ffbed0', '#6b3a52', '#ff6fa5'],
      config: { body: 'paper', eyes: 'enamorado', mouth: 'smile', hair: 'buns', top: 'blouse', bottom: 'culottes', hands: 'slender', shoes: 'mary-jane', accessory: 'bow' },
    },
    {
      id: 'neon-idol', name: 'NEON IDOL', tag: 'STAGE LIGHT / 32-BIT POP', pose: 'peace', palette: 'candy', style: 'psx', room: 'arcade',
      swatch: ['#ffbed0', '#a0f6ff', '#8cf5ff'],
      config: { body: 'code', eyes: 'star', mouth: 'fang', hair: 'pony', top: 'tank', bottom: 'skirt', hands: 'slender', shoes: 'skate', accessory: 'halo' },
    },
    {
      id: 'goth-doll', name: 'GOTH DOLL', tag: 'CRIMSON / INK / COMIC', pose: 'sass', palette: 'void0', style: 'halftone', room: 'shrine',
      swatch: ['#16161a', '#ffffff', '#ff0033'],
      config: { body: 'ink', eyes: 'travieso', mouth: 'flat', hair: 'hime', top: 'blazer', bottom: 'long-skirt', hands: 'claws', shoes: 'boot', accessory: 'horns' },
    },
    {
      id: 'cozy-bunny', name: 'COZY BUNNY', tag: 'LATE NIGHT / WARM HAZE', pose: 'shy', palette: 'latte', style: 'cozy', room: 'kitchen',
      swatch: ['#ffe7c4', '#ffc987', '#ff7a4d'],
      config: { body: 'rose', eyes: 'somnoliento', mouth: 'cat', hair: 'mop', top: 'hoodie', bottom: 'shorts', hands: 'paw', shoes: 'loafer', accessory: 'bunny' },
    },
    {
      id: 'paper-saint', name: 'PAPER SAINT', tag: 'FOLDED / PURE / QUIET', pose: 'pray', palette: 'paper', style: 'paper', room: 'library',
      swatch: ['#f3eee3', '#b9b2a3', '#ff2f47'],
      config: { body: 'paper', eyes: 'feliz', mouth: 'none', hair: 'bob', top: 'vest', bottom: 'pinafore', hands: 'round', shoes: 'mary-jane', accessory: 'halo' },
    },
    {
      id: 'blueprint-x', name: 'BLUEPRINT X', tag: 'SCHEMATIC / ZERO-G', pose: 'point', palette: 'nite', style: 'blueprint', room: 'space',
      swatch: ['#0a4464', '#7fe7ff', '#e3fdff'],
      config: { body: 'code', eyes: 'normal', mouth: 'none', hair: 'spiky', top: 'tank', bottom: 'skirt', hands: 'robot', shoes: 'boot', accessory: 'star-clip' },
    },
    {
      id: 'crt-ghost', name: 'CRT GHOST', tag: 'SIGNAL LOST / PHOSPHOR', pose: 'wave', palette: 'phosphor', style: 'crt', room: 'studio',
      swatch: ['#041a10', '#2aff8a', '#f0c050'],
      config: { body: 'code', eyes: 'mareado', mouth: 'wavy', hair: 'long', top: 'cardigan', bottom: 'shorts', hands: 'robot', shoes: 'sneaker', accessory: 'cat-ears' },
    },
  ];
  const LOOK_CONFIGS = Object.fromEntries(LOOK_PRESETS.map((p) => [p.id, p.config]));

  const PART_ITEMS = {
    body: BODY_TONES.map((t) => ({ id: t.id, name: t.name })),
    eyes: [
      { id: 'normal', name: 'NORMAL' }, { id: 'feliz', name: 'FELIZ' }, { id: 'enojado', name: 'ENOJADO' },
      { id: 'triste', name: 'TRISTE' }, { id: 'asustado', name: 'ASUSTADO' }, { id: 'somnoliento', name: 'SOMNOLIENTO' },
      { id: 'mareado', name: 'MAREADO' }, { id: 'travieso', name: 'TRAVIESO' }, { id: 'enamorado', name: 'ENAMORADO' },
      { id: 'verguenza', name: 'VERGÜENZA' }, { id: 'star', name: 'STARSTRUCK' }, { id: 'blink', name: 'BLINK' },
    ],
    mouth: [
      { id: 'none', name: 'NONE' }, { id: 'smile', name: 'SMILE' }, { id: 'fang', name: 'FANG' }, { id: 'open', name: 'OPEN' },
      { id: 'cat', name: 'CAT :3' }, { id: 'wavy', name: 'WAVY' }, { id: 'flat', name: 'FLAT' }, { id: 'frown', name: 'FROWN' },
    ],
    hair: [
      { id: 'rat-bob', name: 'V5 SPIKE MANE' }, { id: 'bob', name: 'SLICK BOB' }, { id: 'hime', name: 'HIME CUT' }, { id: 'mop', name: 'NEET MOP' },
      { id: 'pony', name: 'HIGH PONY' }, { id: 'buns', name: 'DOUBLE BUNS' }, { id: 'long', name: 'LONG DRAIN' }, { id: 'spiky', name: 'SPIKE CROWN' },
    ],
    top: [
      { id: 'tank', name: 'V-NECK VEST' }, { id: 'blouse', name: 'PAPER BLOUSE' }, { id: 'hoodie', name: 'CODE HOODIE' },
      { id: 'cardigan', name: 'NEET CARDIGAN' }, { id: 'vest', name: 'SWEATER VEST' }, { id: 'blazer', name: 'RED TIE BLAZER' },
    ],
    bottom: [
      { id: 'skirt', name: 'WIREFRAME SKIRT' }, { id: 'shorts', name: 'CUFFED SHORTS' }, { id: 'trousers', name: 'LOOSE TROUSERS' },
      { id: 'long-skirt', name: 'LONG SKIRT' }, { id: 'pinafore', name: 'PINAFORE' }, { id: 'culottes', name: 'CULOTTES' },
    ],
    hands: [
      { id: 'claws', name: '3-CLAW GLOVES' }, { id: 'round', name: 'ROUND' }, { id: 'boxy', name: 'BOXY' }, { id: 'sharp', name: 'SHARP' },
      { id: 'baby', name: 'BABY' }, { id: 'paw', name: 'ANIMAL PAW' }, { id: 'robot', name: 'ROBOT' }, { id: 'slender', name: 'SLENDER' }, { id: 'burnt', name: 'BURNT' },
    ],
    shoes: [
      { id: 'none', name: 'NONE / WRAPPED' }, { id: 'mary-jane', name: 'MARY JANE' }, { id: 'sneaker', name: 'SNEAKER' },
      { id: 'boot', name: 'PLATFORM BOOT' }, { id: 'loafer', name: 'LOAFER' }, { id: 'skate', name: 'ROLLER SKATE' },
    ],
    accessory: [
      { id: 'none', name: 'NO ACCESSORY' }, { id: 'bunny', name: 'PLUSH BUNNY' }, { id: 'bow', name: 'RIBBON BOW' }, { id: 'star-clip', name: 'STAR CLIP' },
      { id: 'horns', name: 'DEMON HORNS' }, { id: 'halo', name: 'HALO' }, { id: 'cat-ears', name: 'CAT EARS' },
    ],
  };

  const SHADER_MODES = [
    { id: 'plushie', name: 'PLUSHIE', short: 'PLUSH', note: 'felt fuzz / velvet rim / soft bloom' },
    { id: 'clay', name: 'V5 HERO CLAY', short: 'CLAY', note: 'ratrng v6.0.3 hero paper-doll clay' },
    { id: 'psx', name: 'PSX 32-BIT', short: 'PSX', note: 'low-res pixels / vertex snap / dither' },
    { id: 'cozy', name: 'COZY GOLD', short: 'COZY', note: 'golden hour / bokeh / warm haze' },
    { id: 'paper', name: 'PAPER CUT', short: 'PAPER', note: 'ink outline / fibre grain' },
    { id: 'halftone', name: 'HALFTONE', short: 'HALF', note: 'ben-day dots / comic ink' },
    { id: 'graphite', name: 'GRAPHITE', short: 'GRAPH', note: 'pencil hatch / paper tooth' },
    { id: 'blueprint', name: 'BLUEPRINT', short: 'BLUE', note: 'cyanotype schematic / grid' },
    { id: 'crt', name: 'CRT.CSS', short: 'CRT', note: 'phosphor scanline terminal' },
  ];
  const SHADER_IDS = SHADER_MODES.map((m) => m.id);

  const PATTERNS = [
    { id: 'none', name: 'NONE' },
    { id: 'stripe', name: 'STRIPE' },
    { id: 'dot', name: 'DOT' },
    { id: 'check', name: 'CHECK' },
  ];
  const PATTERN_IDS = PATTERNS.map((p) => p.id);

  const POSE_STYLES = [
    { id: 'stand', name: 'STAND' }, { id: 'look', name: 'LOOK' }, { id: 'wave', name: 'WAVE' }, { id: 'peace', name: 'PEACE' },
    { id: 'point', name: 'POINT' }, { id: 'sass', name: 'SASS' }, { id: 'shy', name: 'SHY' }, { id: 'pray', name: 'PRAY' },
  ];
  const POSE_IDS = POSE_STYLES.map((p) => p.id);

  const COLOR_TARGETS = [
    { id: 'overall', name: 'ALL' }, { id: 'hair', name: 'HAIR' }, { id: 'top', name: 'TOP' }, { id: 'bottom', name: 'BOTTOM' },
    { id: 'hands', name: 'HANDS' }, { id: 'shoes', name: 'SHOES' }, { id: 'accessory', name: 'ACC' }, { id: 'face', name: 'FACE' },
  ];
  const COLOR_CHANNELS = [
    { id: 'primary', name: 'PRIMARY' }, { id: 'secondary', name: 'SECONDARY' }, { id: 'accent', name: 'ACCENT' },
    { id: 'outline', name: 'OUTLINE' }, { id: 'eye', name: 'EYE' }, { id: 'eyeshadow', name: 'EYESHADOW' },
  ];
  const COLOR_SLOTS = COLOR_TARGETS.map((t) => t.id);
  const COLOR_CHANNEL_IDS = COLOR_CHANNELS.map((c) => c.id);
  const COLOR_SWATCHES = [
    '#ff1e38', '#ff4da6', '#ff6fa5', '#ff8a5c', '#f0c050', '#39ff88',
    '#00ff9c', '#8cf5ff', '#4f7dff', '#b07cff', '#f4f6fa', '#0a0b0e',
  ];

  const PROPORTIONS = [
    { id: 'height', name: 'HEIGHT', min: 0.8, max: 1.25, step: 0.05, def: 1 },
    { id: 'legs', name: 'LEG LENGTH', min: 0.75, max: 1.3, step: 0.05, def: 1 },
    { id: 'arms', name: 'ARM LENGTH', min: 0.75, max: 1.3, step: 0.05, def: 1 },
    { id: 'handSize', name: 'HAND SIZE', min: 0.6, max: 1.3, step: 0.1, def: 1 },
    { id: 'headSize', name: 'HEAD SIZE', min: 0.82, max: 1.22, step: 0.04, def: 1 },
    { id: 'width', name: 'BODY WIDTH', min: 0.8, max: 1.25, step: 0.05, def: 1 },
  ];
  const PROP_LIMITS = Object.fromEntries(PROPORTIONS.map((p) => [p.id, [p.min, p.max, p.step]]));

  // ---------- tiny colour helpers ----------
  function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return { r: 0, g: 0, b: 0 };
    const n = parseInt(m[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function rgbToHex(r, g, b) {
    const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    return '#' + c(r) + c(g) + c(b);
  }
  function mixHex(a, b, t) {
    const ca = hexToRgb(a), cb = hexToRgb(b);
    return rgbToHex(ca.r + (cb.r - ca.r) * t, ca.g + (cb.g - ca.g) * t, ca.b + (cb.b - ca.b) * t);
  }
  function darkenHex(hex, amount) {
    const c = hexToRgb(hex), f = 1 - amount;
    return rgbToHex(c.r * f, c.g * f, c.b * f);
  }
  function lightenHex(hex, amount) {
    return mixHex(hex, '#ffffff', amount);
  }
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return { h, s, l };
  }
  function hslToRgb(h, s, l) {
    if (s === 0) { const v = Math.round(l * 255); return { r: v, g: v, b: v }; }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const hue = (t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return { r: Math.round(hue(h + 1 / 3) * 255), g: Math.round(hue(h) * 255), b: Math.round(hue(h - 1 / 3) * 255) };
  }
  function reTone(hex, opts = {}) {
    const { sMul = 1, lAdd = 0, lMul = 1, hShift = 0, toward = null, towardAmt = 0 } = opts;
    const c = hexToRgb(hex);
    const hsl = rgbToHsl(c.r, c.g, c.b);
    const rgb = hslToRgb((hsl.h + hShift + 1) % 1, Math.min(1, Math.max(0, hsl.s * sMul)), Math.min(0.98, Math.max(0.015, hsl.l * lMul + lAdd)));
    let out = rgbToHex(rgb.r, rgb.g, rgb.b);
    if (toward && towardAmt > 0) out = mixHex(out, toward, towardAmt);
    return out;
  }

  // ---------- RAT1 code codec (base64url JSON, stable v1 envelope) ----------
  function b64urlEncode(text) {
    const bytes = new TextEncoder().encode(text);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64urlDecode(code) {
    const norm = code.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(norm + '='.repeat((4 - (norm.length % 4)) % 4));
    const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  function encode(data) {
    return 'RAT1.' + b64urlEncode(JSON.stringify(data));
  }

  // Repair an untrusted character object into the canonical v1 shape. Every app
  // and the shared unlock sanitizer run through this before rendering.
  function sanitize(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const preset = LOOK_CONFIGS[src.look] || null;
    const fallback = preset || DEFAULT_CONFIG;
    const cfg = {};
    for (const g of Object.keys(PART_IDS)) {
      const want = src.cfg && src.cfg[g];
      cfg[g] = PART_IDS[g].indexOf(want) >= 0 ? want : (fallback[g] || DEFAULT_CONFIG[g]);
    }
    const fx = SHADER_IDS.indexOf(src.fx) >= 0 ? src.fx : 'plushie';
    const pal = PALETTES.some((p) => p.id === src.pal) ? src.pal : 'mono';
    const colors = {};
    if (src.colors && typeof src.colors === 'object') {
      for (const slot of COLOR_SLOTS) {
        const chans = src.colors[slot];
        if (!chans || typeof chans !== 'object') continue;
        const clean = {};
        for (const ch of COLOR_CHANNEL_IDS) {
          const hex = chans[ch];
          if (typeof hex === 'string' && /^#[0-9a-f]{6}$/i.test(hex)) clean[ch] = hex.toLowerCase();
        }
        if (Object.keys(clean).length) colors[slot] = clean;
      }
    }
    const props = {};
    for (const id of Object.keys(PROP_LIMITS)) {
      const lim = PROP_LIMITS[id];
      let v = src.props && src.props[id] != null ? Number(src.props[id]) : 1;
      if (!Number.isFinite(v)) v = 1;
      v = Math.round(v / lim[2]) * lim[2];
      v = Math.max(lim[0], Math.min(lim[1], v));
      props[id] = Number(v.toFixed(3));
    }
    return {
      v: 1,
      cfg,
      fx,
      pal,
      room: typeof src.room === 'string' ? src.room : 'homeroom',
      pose: POSE_IDS.indexOf(src.pose) >= 0 ? src.pose : 'stand',
      look: typeof src.look === 'string' ? src.look : null,
      pat: PATTERN_IDS.indexOf(src.pat) >= 0 ? src.pat : 'none',
      colors,
      props,
    };
  }

  // Accept a RAT1 code, a URL containing #rat= or ?rat=, or an already parsed
  // object. Returns sanitized v1 data, or null when the input is not valid.
  function decode(raw) {
    if (raw && typeof raw === 'object') {
      return raw.v === 1 ? sanitize(raw) : null;
    }
    if (!raw || typeof raw !== 'string') return null;
    let code = raw.trim();
    const m = /[#?&]rat=([^&\s]+)/.exec(code);
    if (m) code = m[1];
    try { code = decodeURIComponent(code); } catch (e) { /* keep raw */ }
    if (code.indexOf('RAT1.') !== 0) return null;
    try {
      const data = JSON.parse(b64urlDecode(code.slice(5)));
      return data && data.v === 1 ? sanitize(data) : null;
    } catch (e) {
      return null;
    }
  }

  function defaultData() {
    return sanitize({ v: 1, cfg: { ...DEFAULT_CONFIG }, fx: 'clay', pal: 'mono', room: 'homeroom', pose: 'stand', look: 'v5-hero', colors: {}, props: {} });
  }

  function loadRaw() {
    try {
      return root.localStorage ? root.localStorage.getItem(STORE_KEY) : null;
    } catch (e) {
      return null;
    }
  }

  function load() {
    return decode(loadRaw()) || defaultData();
  }

  // ---------- resolve one saved rat into game-ready colours + traits ----------
  // Order: sanitize input -> RatCharacter tables -> RatUnlocks lock gate ->
  // palette/FX colour map (mirrors r4tmaker buildColorMap) -> per-slot overrides.
  // Returns a stable look record consumed by ratrng, br3w and f4ll.
  function buildColorMap(fx, palette, tone) {
    const blue = {
      ink: ["#052235", "#02131f"], paper: ["#1a6a8c", "#0f4864"], mid: ["#124d68", "#0a3144"], signal: ["#7ff2ff", "#2a93b1"],
      body: ["#0f4b68", "#092d40"], head: ["#0a3046", "#061e2d"], skin: ["#a9f7ff", "#57b3c6"],
      solidAccent: ["#a9f7ff", "#a9f7ff"], solidSignal: ["#7ff2ff", "#7ff2ff"], solidInk: ["#041b2b", "#041b2b"], solidRed: ["#ff7592", "#ff7592"],
    };
    const crt = {
      ink: ["#07130c", "#030a06"], paper: ["#d6ffb8", "#7fc98f"], mid: ["#2f7a4d", "#194a2d"], signal: ["#ff4860", "#b91e36"],
      body: ["#1b4c30", "#0e2d1c"], head: ["#0b2416", "#06160d"], skin: ["#c8ffb0", "#7fc98f"],
      solidAccent: ["#c8ffb0", "#c8ffb0"], solidSignal: ["#52ffb0", "#52ffb0"], solidInk: ["#05170d", "#05170d"], solidRed: ["#ff4c63", "#ff4c63"],
    };
    if (fx === "blueprint") return blue;
    if (fx === "crt") return crt;
    const headBase = tone.dark ? palette.g : tone.skin;
    const inkBase = fx === "clay" ? ["#30333e", "#15171d"] : [palette.g, darkenHex(palette.g, 0.55)];
    let map = {
      ink: inkBase,
      paper: [palette.a, darkenHex(palette.a, 0.36)],
      mid: fx === "clay" ? ["#3c4050", "#252833"] : [palette.m, darkenHex(palette.m, 0.45)],
      skin: tone.dark ? [palette.a, darkenHex(palette.a, 0.30)] : [tone.skin, darkenHex(tone.skin, 0.22)],
      signal: [palette.r, darkenHex(palette.r, 0.46)],
      body: tone.dark ? inkBase : [tone.skin, darkenHex(tone.skin, 0.46)],
      head: headBase ? [headBase, darkenHex(headBase, 0.46)] : inkBase,
      solidAccent: [palette.a, palette.a],
      solidSignal: [palette.s, palette.s],
      solidInk: [palette.g, palette.g],
      solidRed: [palette.r, palette.r],
    };
    if (fx === "plushie") {
      const p = (pair, lAdd = 0.035) => pair.map((h) => reTone(h, { sMul: 0.88, lAdd, toward: "#ffd9e6", towardAmt: 0.10 }));
      map = Object.fromEntries(Object.entries(map).map(([k, v]) => [k, p(v, k === "ink" ? 0.0 : 0.035)]));
      map.ink = tone.dark ? ["#3a2b3c", "#221a27"] : ["#2d2030", "#1b141e"];
      map.body = tone.dark ? ["#3a2b3c", "#221a27"] : p(map.body, 0.02);
      map.head = p(map.head, 0.03);
      map.signal = [mixHex(palette.r, "#ff9fc9", 0.45), mixHex(darkenHex(palette.r, 0.38), "#7a3c5e", 0.5)];
    } else if (fx === "psx") {
      const p = (pair) => pair.map((h) => reTone(h, { sMul: 1.12, lMul: 1.05, toward: "#2a2f7a", towardAmt: 0.08 }));
      map = Object.fromEntries(Object.entries(map).map(([k, v]) => [k, p(v)]));
      map.ink = tone.dark ? ["#232858", "#101332"] : ["#1c2044", "#0d1028"];
      map.body = tone.dark ? ["#232858", "#101332"] : p(map.body);
      map.signal = [mixHex(palette.r, "#ff4f9a", 0.35), darkenHex(palette.r, 0.5)];
    } else if (fx === "cozy") {
      const p = (pair) => pair.map((h) => reTone(h, { sMul: 0.9, lAdd: 0.025, toward: "#ffb066", towardAmt: 0.14 }));
      map = Object.fromEntries(Object.entries(map).map(([k, v]) => [k, p(v)]));
      map.ink = tone.dark ? ["#3a2a22", "#211712"] : ["#33221a", "#1e1410"];
      map.body = tone.dark ? ["#3a2a22", "#211712"] : p(map.body);
      map.head = p(map.head);
    } else if (fx === "graphite") {
      const g = (pair) => pair.map((h) => reTone(h, { sMul: 0.22, lMul: 0.95, toward: "#d8cdb8", towardAmt: 0.12 }));
      map = Object.fromEntries(Object.entries(map).map(([k, v]) => [k, g(v)]));
      map.ink = tone.dark ? ["#3b3631", "#23201d"] : ["#26221e", "#14110f"];
      map.paper = ["#f0e9dc", "#c7bfae"];
      map.body = tone.dark ? ["#3b3631", "#23201d"] : g(map.body);
      map.signal = ["#b84a3c", "#7c2f26"];
      map.solidRed = ["#b84a3c", "#b84a3c"];
      map.solidAccent = ["#efe9dc", "#efe9dc"];
    } else if (fx === "halftone") {
      const p = (pair) => pair.map((h) => reTone(h, { sMul: 1.15, lMul: 0.92, toward: "#ff8a4a", towardAmt: 0.05 }));
      map = Object.fromEntries(Object.entries(map).map(([k, v]) => [k, p(v)]));
      map.ink = tone.dark ? ["#2d2c3a", "#16161f"] : ["#24222c", "#14131a"];
      map.body = tone.dark ? ["#2d2c3a", "#16161f"] : p(map.body);
    } else if (fx === "paper") {
      const p = (pair) => pair.map((h) => reTone(h, { sMul: 0.95, toward: "#fff3e0", towardAmt: 0.08 }));
      map = Object.fromEntries(Object.entries(map).map(([k, v]) => [k, p(v)]));
      map.ink = tone.dark ? ["#2e2d35", "#17161b"] : map.ink;
    }
    return map;
  }

  function resolve(input) {
    let data;
    if (input == null) data = load();
    else if (typeof input === 'string') data = decode(input) || defaultData();
    else data = sanitize(input);
    if (root.RatUnlocks && typeof root.RatUnlocks.sanitizeCharacterData === 'function') {
      try { data = root.RatUnlocks.sanitizeCharacterData(data); } catch (e) { /* keep raw data */ }
    }

    const palette = PALETTES.find((p) => p.id === data.pal) || PALETTES[0];
    const tone = BODY_TONES.find((t) => t.id === data.cfg.body) || BODY_TONES[0];
    const fx = data.fx || 'clay';

    const map = buildColorMap(fx, palette, tone);

    const inkBase = map.ink[0];
    const paperBase = map.paper[0];
    const signalBase = map.signal[0];
    const solidAccent = map.solidAccent[0];
    const solidRed = map.solidRed[0];
    const furBase = map.body[0];
    const faceBase = fx === 'blueprint' || fx === 'crt' ? map.solidAccent[0] : palette.a;

    const chan = (slot, ch) => {
      const s = data.colors[slot];
      if (s && s[ch]) return s[ch];
      const o = data.colors.overall;
      return o && o[ch] ? o[ch] : null;
    };

    const hair = chan('hair', 'primary') || map.ink[0];
    const outfit = chan('top', 'primary') || map.ink[0];
    const trim = chan('top', 'secondary') || map.paper[0];
    const topAccent = chan('top', 'accent') || map.signal[0];
    const bottom = chan('bottom', 'primary') || map.ink[0];
    const bottomTrim = chan('bottom', 'secondary') || map.paper[0];
    const bottomAccent = chan('bottom', 'accent') || map.signal[0];
    const glove = chan('hands', 'primary') || map.ink[0];
    const gloveAccent = chan('hands', 'accent') || map.signal[0];
    const boot = chan('shoes', 'primary') || map.ink[0];
    const bootTrim = chan('shoes', 'accent') || map.signal[0];
    const bootSecondary = chan('shoes', 'secondary') || map.paper[0];
    const accessory = chan('accessory', 'primary') || map.ink[0];
    const accessoryTrim = chan('accessory', 'secondary') || map.paper[0];
    const accessoryAccent = chan('accessory', 'accent') || map.signal[0];
    const accent = chan('overall', 'accent') || map.signal[0];
    const earInner = chan('hair', 'accent') || map.signal[0];
    const eye = chan('face', 'eye') || palette.r;
    const eyeShadow = chan('face', 'eyeshadow') || palette.r;
    const outlineLight = chan('overall', 'outline') || map.solidAccent[0];
    const outlineDark = chan('overall', 'outline') || map.solidInk[0];
    const outlineSignal = chan('overall', 'outline') || map.solidRed[0];

    const colors = {
      hair,
      hairShade: darkenHex(hair, 0.42),
      hairUnder: chan('hair', 'secondary') || lightenHex(hair, 0.16),
      face: faceBase,
      faceShade: darkenHex(faceBase, 0.26),
      skin: furBase,
      fur: furBase,
      furShade: darkenHex(furBase, 0.42),
      outfit,
      outfitShade: darkenHex(outfit, 0.42),
      trim,
      trimShade: darkenHex(trim, 0.32),
      topAccent,
      topAccentShade: darkenHex(topAccent, 0.42),
      bottom,
      bottomShade: darkenHex(bottom, 0.42),
      bottomTrim,
      bottomAccent,
      bottomAccentShade: darkenHex(bottomAccent, 0.42),
      glove,
      gloveShade: darkenHex(glove, 0.42),
      gloveAccent,
      boot,
      bootShade: darkenHex(boot, 0.42),
      bootTrim,
      bootSecondary,
      accessory,
      accessoryTrim,
      accessoryAccent,
      accent,
      accentShade: darkenHex(accent, 0.42),
      earInner,
      eye,
      eyeShadow,
      outlineLight,
      outlineDark,
      outlineSignal,
      paletteGround: palette.g,
      paletteMid: palette.m,
      paletteAccent: palette.a,
      paletteSignal: palette.s,
      paletteRed: palette.r,
    };

    const traits = {
      ...data.cfg,
      fx,
      palette: data.pal,
      room: data.room,
      pose: data.pose,
      pattern: data.pat || 'none',
      look: data.look || null,
    };

    return {
      version: 1,
      key: JSON.stringify(data),
      data,
      traits,
      props: { ...data.props },
      colors,
      palette,
      tone,
    };
  }

  function subscribe(fn) {
    if (typeof fn !== 'function' || !root.addEventListener) return function () {};
    const handler = (e) => {
      if (e.key !== null && e.key !== STORE_KEY) return;
      fn(resolve(loadRaw()));
    };
    root.addEventListener('storage', handler);
    return () => root.removeEventListener('storage', handler);
  }

  // One shared fallback look for every app (V5 HERO, clay, mono, stand).
  const FALLBACK_LOOK = resolve(defaultData());

  const api = {
    STORE_KEY,
    PALETTES,
    BODY_TONES,
    DEFAULT_CONFIG,
    PART_IDS,
    PART_ITEMS,
    LOOK_PRESETS,
    LOOK_CONFIGS,
    SHADER_MODES,
    SHADER_IDS,
    PATTERNS,
    PATTERN_IDS,
    POSE_STYLES,
    POSE_IDS,
    COLOR_TARGETS,
    COLOR_CHANNELS,
    COLOR_CHANNEL_IDS,
    COLOR_SLOTS,
    COLOR_SWATCHES,
    PROPORTIONS,
    PROP_LIMITS,
    FALLBACK_LOOK,
    encode,
    decode,
    sanitize,
    defaultData,
    loadRaw,
    load,
    resolve,
    subscribe,
    mixHex,
    darkenHex,
    lightenHex,
    buildColorMap,
  };

  root.RatCharacter = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
