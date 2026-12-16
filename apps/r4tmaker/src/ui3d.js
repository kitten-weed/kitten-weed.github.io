import * as THREE from 'three';
import { COLOR_CHANNELS, PALETTES } from './materials.js';
import { SMALL_TITLE, BIG_TITLE, BIG_TITLE_WIDTH, BUTTON_ART } from './title-art.js';

// DOM-free 3D interface: canvas-painted, extruded 3D labels, 8-bit pixel icons,
// ASCII title art and ready-to-wire SAVE / COPY / PASTE word buttons, rendered
// in their own ortho scene on top of the styled picture.
const FONT = '"Pixelify Sans", "Courier New", monospace';

const LEFT = ['look', 'hair', 'top', 'bottom', 'hands', 'shoes', 'accessory', 'eyes', 'mouth', 'body', 'pose'];
const RIGHT = ['room', 'fx', 'palette', 'pattern'];
const CHANNEL_IDS = COLOR_CHANNELS.map((c) => 'c_' + c.id);
const PROPORTION_IDS = ['height', 'legs', 'arms', 'handSize', 'headSize', 'width'];
const PROPORTION_NAMES = { height: 'HEIGHT', legs: 'LEGS', arms: 'ARMS', handSize: 'HANDS', headSize: 'HEAD', width: 'WIDTH' };
const DEFAULT_PALETTE = PALETTES[0];

// 8-bit selector icons: 11x11 bitmaps ('#' = primary pixel, '+' = accent pixel).
const ICONS = {
  look: [
    '.....#.....',
    '.....#.....',
    '....###....',
    '....###....',
    '.##+++++##.',
    '###+++++###',
    '.##+++++##.',
    '....###....',
    '....###....',
    '.....#.....',
    '.....#.....',
  ],
  hair: [
    '...#####...',
    '..#######..',
    '.#########.',
    '###########',
    '###.###.###',
    '##.......##',
    '##.......##',
    '##.......##',
    '##.......##',
    '.##.....##.',
    '...........',
  ],
  top: [
    '.....#.....',
    '####.#.####',
    '###########',
    '##.......##',
    '##.......##',
    '##.......##',
    '##.......##',
    '##.......##',
    '##.......##',
    '...........',
    '...........',
  ],
  bottom: [
    '...........',
    '...........',
    '###########',
    '###########',
    '.#########.',
    '.#########.',
    '..#######..',
    '..#######..',
    '.#########.',
    '.#########.',
    '...........',
  ],
  hands: [
    '...###.....',
    '..#####....',
    '..#####....',
    '..#####....',
    '..########.',
    '..#########',
    '..#########',
    '..########.',
    '..#######..',
    '..######...',
    '...........',
  ],
  shoes: [
    '...........',
    '....###....',
    '...#####...',
    '..######...',
    '..########.',
    '.##########',
    '###########',
    '###########',
    '...........',
    '...........',
    '...........',
  ],
  accessory: [
    '...........',
    '...........',
    '##.......##',
    '####...####',
    '###########',
    '..#######..',
    '###########',
    '####...####',
    '##.......##',
    '...........',
    '...........',
  ],
  eyes: [
    '...........',
    '...........',
    '...#####...',
    '.##.....##.',
    '#...###...#',
    '#..#####..#',
    '#...###...#',
    '.##.....##.',
    '...#####...',
    '...........',
    '...........',
  ],
  mouth: [
    '...........',
    '...........',
    '...........',
    '..##...##..',
    '.####.####.',
    '###########',
    '.#########.',
    '..#######..',
    '...#####...',
    '...........',
    '...........',
  ],
  body: [
    '.....#.....',
    '.....#.....',
    '....###....',
    '....###....',
    '...#####...',
    '..#######..',
    '..#######..',
    '..#######..',
    '...#####...',
    '...........',
    '...........',
  ],
  pose: [
    '.....#.....',
    '.....#..#..',
    '..#..#..#..',
    '...#.#.#...',
    '....###....',
    '.....#.....',
    '....###....',
    '...#...#...',
    '...#...#...',
    '..#.....#..',
    '...........',
  ],
  room: [
    '###########',
    '#.........#',
    '#..#......#',
    '#.###.....#',
    '#..#..#...#',
    '#....#.#..#',
    '#...#...#.#',
    '#..#.....##',
    '###########',
    '...........',
    '...........',
  ],
  set: [
    '...........',
    '####...####',
    '#..#...#..#',
    '#..#...#..#',
    '####...####',
    '...........',
    '####...####',
    '#..#...#..#',
    '#..#...#..#',
    '####...####',
    '...........',
  ],
  fx: [
    '.....#.....',
    '....###....',
    '...#####...',
    '..##+++##..',
    '.###+++###.',
    '###########',
    '.###+++###.',
    '..##+++##..',
    '...#####...',
    '....###....',
    '.....#.....',
  ],
  palette: [
    '..#####....',
    '.#######...',
    '###...###..',
    '##..+..##..',
    '##.....##..',
    '###....###.',
    '.###..###..',
    '..#####....',
    '...........',
    '...........',
    '...........',
  ],
  pattern: [
    '###...###..',
    '###...###..',
    '###...###..',
    '...........',
    '...###...##',
    '...###...##',
    '...###...##',
    '...........',
    '###...###..',
    '###...###..',
    '###...###..',
  ],
  ctarget: [
    '....###....',
    '..##...##..',
    '.#..###..#.',
    '#..#####..#',
    '#..##+##..#',
    '#..#####..#',
    '.#..###..#.',
    '..##...##..',
    '....###....',
    '...........',
    '...........',
  ],
};

function tint(hex, amt) {
  const c = new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), amt);
  return '#' + c.getHexString();
}

function shade(hex, amt) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(1 - amt);
  return '#' + c.getHexString();
}

function mixHex(a, b, t) {
  return '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
}

function drawFaux3D(ctx, text, cx, cy, px, color, opts = {}) {
  const depth = Math.max(1, Math.round(opts.depth ?? px * 0.1));
  const shadow = Math.max(1, Math.round(opts.shadow ?? px * 0.14));
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Soft stacked drop shadow.
  ctx.fillStyle = opts.shadowColor || 'rgba(0,0,0,0.5)';
  for (let i = shadow; i >= 1; i--) ctx.fillText(text, cx + i * 1.15, cy + i * 1.4);
  // Extruded side wall.
  const sideA = shade(color, 0.62);
  const sideB = shade(color, 0.78);
  for (let i = depth; i >= 1; i--) {
    ctx.fillStyle = i > depth * 0.55 ? sideB : sideA;
    ctx.fillText(text, cx + i * 0.4, cy + i);
  }
  // Lit front face.
  const grad = ctx.createLinearGradient(0, cy - px * 0.58, 0, cy + px * 0.58);
  grad.addColorStop(0, tint(color, 0.42));
  grad.addColorStop(0.45, color);
  grad.addColorStop(1, shade(color, 0.16));
  ctx.fillStyle = grad;
  ctx.fillText(text, cx, cy);
  ctx.restore();
}

function paintPlane(canvas, text, opts = {}) {
  const res = 2;
  const weight = opts.weight ?? 700;
  const font = opts.font || FONT;
  const color = opts.color || '#f4f6fa';
  const pad = opts.pad ?? 14;
  const letterSpacing = opts.letterSpacing || 0;
  let size = opts.size ?? 24;
  const measure = (sz) => {
    const ctx = canvas.getContext('2d');
    ctx.font = `${weight} ${sz * res}px ${font}`;
    if (letterSpacing && 'letterSpacing' in ctx) ctx.letterSpacing = `${letterSpacing * res}px`;
    return ctx.measureText(text).width / res;
  };
  let tw = measure(size);
  const maxW = opts.maxW || 0;
  if (maxW && tw + pad * 2 > maxW) {
    size = Math.max(9, size * (maxW - pad * 2) / tw);
    tw = measure(size);
  }
  const depth = opts.depth ?? size * 0.1;
  const shadow = opts.shadow ?? size * 0.14;
  const extra = Math.max(depth, shadow) * 2 + 14;
  const w = Math.ceil(tw + pad * 2 + extra);
  const h = Math.ceil(size * 1.35 + pad * 2 + extra);
  canvas.width = Math.max(4, Math.ceil(w * res));
  canvas.height = Math.max(4, Math.ceil(h * res));
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = `${weight} ${size * res}px ${font}`;
  if (letterSpacing && 'letterSpacing' in ctx) ctx.letterSpacing = `${letterSpacing * res}px`;
  drawFaux3D(ctx, text, canvas.width / 2, canvas.height / 2, size * res, color, {
    depth: depth * res,
    shadow: shadow * res,
  });
  return { w, h };
}

/* ---------- 8-bit icon painter ---------- */
function paintIcon(canvas, grid, colors) {
  const cell = 8;
  const pad = 2;
  const n = 11;
  const dim = (n + pad * 2) * cell;
  canvas.width = dim;
  canvas.height = dim;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, dim, dim);
  for (let pass = 0; pass < 2; pass++) {
    for (let r = 0; r < n; r++) {
      const row = grid[r] || '';
      for (let c = 0; c < n; c++) {
        const ch = row[c];
        if (ch !== '#' && ch !== '+') continue;
        const x = (c + pad) * cell;
        const y = (r + pad) * cell;
        if (pass === 0) {
          ctx.fillStyle = colors.shadow;
          ctx.fillRect(x + cell * 0.85, y + cell * 1.05, cell, cell);
        } else {
          ctx.fillStyle = ch === '#' ? colors.light : colors.accent;
          ctx.fillRect(x, y, cell, cell);
        }
      }
    }
  }
  return { w: dim, h: dim };
}

/* ---------- ASCII / block-art painters ---------- */
function drawGlyph(ctx, ch, x, y, cw, chH, color) {
  ctx.fillStyle = color;
  const hw = cw * 0.5;
  const hh = chH * 0.5;
  if (ch === '█') { ctx.fillRect(x, y, cw, chH); return; }
  if (ch === '▀') { ctx.fillRect(x, y, cw, hh); return; }
  if (ch === '▄') { ctx.fillRect(x, y + hh, cw, hh); return; }
  if (ch === '▌') { ctx.fillRect(x, y, hw, chH); return; }
  if (ch === '▐') { ctx.fillRect(x + hw, y, hw, chH); return; }
  if (ch === '▓' || ch === '▒' || ch === '░') {
    const prev = ctx.globalAlpha;
    ctx.globalAlpha = prev * (ch === '▓' ? 0.84 : ch === '▒' ? 0.6 : 0.36);
    ctx.fillRect(x, y, cw, chH);
    ctx.globalAlpha = prev;
    return;
  }
  const s = Math.max(1.1, Math.min(cw, chH) * (ch === '·' ? 0.22 : 0.27));
  ctx.fillRect(x + cw / 2 - s / 2, y + chH / 2 - s / 2, s, s);
}

function paintTitleArt(canvas, narrow, maxW, theme) {
  const res = 2;
  const pad = 10;
  const cols = BIG_TITLE_WIDTH;
  const bigCell = maxW / cols;
  const bigCellH = bigCell * 1.92;
  const bigH = bigCellH * BIG_TITLE.length;
  const smallCols = Math.max(...SMALL_TITLE.map((r) => r.length));
  const smallW = maxW * (narrow ? 0.62 : 0.52);
  const sCell = smallW / smallCols;
  const sCellH = sCell * 1.92;
  const smallH = sCellH * SMALL_TITLE.length;
  const gap = narrow ? 5 : 9;
  const w = maxW + pad * 2;
  const h = smallH + gap + bigH + pad * 2;
  canvas.width = Math.ceil(w * res);
  canvas.height = Math.ceil(h * res);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(res, 0, 0, res, 0, 0);
  ctx.clearRect(0, 0, w, h);

  // Small '#' ASCII header on top.
  const sOffX = pad + (maxW - smallW) / 2;
  const sq = sCell * 0.9;
  const sPadY = (sCellH - sq) / 2;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  for (let r = 0; r < SMALL_TITLE.length; r++) {
    const row = SMALL_TITLE[r];
    for (let c = 0; c < row.length; c++) {
      if (row[c] === '#') {
        ctx.fillRect(sOffX + c * sCell + sCell * 0.2, pad + r * sCellH + sPadY + sCell * 0.34, sq, sq);
      }
    }
  }
  const sg = ctx.createLinearGradient(sOffX, 0, sOffX + smallW, 0);
  sg.addColorStop(0, theme.cyan);
  sg.addColorStop(0.5, theme.light);
  sg.addColorStop(1, theme.cyan);
  ctx.fillStyle = sg;
  for (let r = 0; r < SMALL_TITLE.length; r++) {
    const row = SMALL_TITLE[r];
    for (let c = 0; c < row.length; c++) {
      if (row[c] === '#') ctx.fillRect(sOffX + c * sCell, pad + r * sCellH + sPadY, sq, sq);
    }
  }

  // Large ANSI block-art title below.
  const bigX = pad;
  const bigY = pad + smallH + gap;
  const shX = Math.max(1.2, bigCell * 0.24);
  const shY = Math.max(1.5, bigCellH * 0.22);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  for (let r = 0; r < BIG_TITLE.length; r++) {
    const row = BIG_TITLE[r];
    const chars = [...row.chars];
    for (let c = 0; c < chars.length; c++) {
      const hasInk = chars[c] !== ' ' && row.fg[c] !== 'x' && row.fg[c] !== '.';
      const hasBg = row.bg[c] !== '.';
      if (hasInk || hasBg) ctx.fillRect(bigX + c * bigCell + shX, bigY + r * bigCellH + shY, bigCell, bigCellH);
    }
  }
  for (let r = 0; r < BIG_TITLE.length; r++) {
    const row = BIG_TITLE[r];
    const chars = [...row.chars];
    const y = bigY + r * bigCellH;
    for (let c = 0; c < chars.length; c++) {
      const x = bigX + c * bigCell;
      const bgk = row.bg[c];
      if (bgk !== '.') {
        ctx.fillStyle = theme.tokens['bg_' + bgk] || theme.tokens.D;
        ctx.fillRect(x, y, bigCell, bigCellH);
      }
      const ch = chars[c];
      const fgk = row.fg[c];
      if (ch !== ' ' && fgk !== 'x' && fgk !== '.') {
        drawGlyph(ctx, ch, x, y, bigCell, bigCellH, theme.tokens[fgk] || theme.tokens.W);
      }
    }
  }
  return { w, h };
}

function paintWordArt(canvas, rows, cell, theme) {
  const cols = rows[0].length;
  const nr = rows.length;
  const res = 2;
  const pad = 4;
  const w = cols * cell + pad * 2;
  const h = nr * cell + pad * 2;
  canvas.width = Math.ceil(w * res);
  canvas.height = Math.ceil(h * res);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(res, 0, 0, res, 0, 0);
  ctx.clearRect(0, 0, w, h);
  // Drop shadow pass.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  const sx = cell * 0.3;
  const sy = cell * 0.42;
  for (let r = 0; r < nr; r++) {
    for (let c = 0; c < cols; c++) {
      if (rows[r][c] === '#') ctx.fillRect(pad + c * cell + sx, pad + r * cell + sy, cell, cell);
    }
  }
  const grad = ctx.createLinearGradient(0, pad, 0, pad + nr * cell);
  grad.addColorStop(0, tint(theme.light, 0.32));
  grad.addColorStop(0.6, theme.light);
  grad.addColorStop(1, theme.cyan);
  ctx.fillStyle = grad;
  for (let r = 0; r < nr; r++) {
    for (let c = 0; c < cols; c++) {
      if (rows[r][c] === '#') ctx.fillRect(pad + c * cell, pad + r * cell, cell, cell);
    }
  }
  return { w, h };
}

class Label {
  constructor(parent, z = 0) {
    this.canvas = document.createElement('canvas');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.minFilter = THREE.LinearFilter;
    this.tex.magFilter = THREE.LinearFilter;
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthTest: false, depthWrite: false });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = z;
    parent.add(this.mesh);
    this.w = 10;
    this.h = 10;
    this.key = '';
    this.text = '';
    this.baseW = 10;
    this.baseH = 10;
  }

  apply(cv, w, h) {
    this.canvas = cv;
    this.w = w;
    this.h = h;
    this.baseW = w;
    this.baseH = h;
    this.mesh.userData.baseScale = [w, h];
    // Swap in a brand-new texture so the GPU always gets the new pixels.
    this.tex.dispose();
    this.tex = new THREE.CanvasTexture(cv);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.minFilter = THREE.LinearFilter;
    this.tex.magFilter = THREE.LinearFilter;
    this.tex.needsUpdate = true;
    this.mat.map = this.tex;
    this.mat.needsUpdate = true;
    this.mesh.scale.set(w, h, 1);
  }

  set(text, opts = {}) {
    this.text = text;
    const key = text + '|' + JSON.stringify(opts);
    if (key === this.key) return this;
    this.key = key;
    // Paint on a fresh canvas so no pixels from the previous label survive.
    const cv = document.createElement('canvas');
    const { w, h } = paintPlane(cv, text, opts);
    this.apply(cv, w, h);
    return this;
  }

  setArt(key, painter) {
    if (key === this.key) return this;
    this.key = key;
    const cv = document.createElement('canvas');
    const { w, h } = painter(cv);
    this.apply(cv, w, h);
    return this;
  }
}

class Icon extends Label {
  setIcon(grid, size, colors, key) {
    if (key === this.key) return this;
    this.key = key;
    const cv = document.createElement('canvas');
    paintIcon(cv, grid, colors);
    this.apply(cv, size, size);
    return this;
  }
}

export class UI3D {
  constructor(renderer, handlers, options = {}) {
    this.renderer = renderer;
    this.handlers = handlers;
    this.right = Array.isArray(options.rightControls) ? options.rightControls.slice() : RIGHT.slice();
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-720, 720, 450, -450, 0.1, 30);
    this.camera.position.z = 10;
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.selectors = {};
    this.buttons = {};
    this.clickables = [];
    this.ray = new THREE.Raycaster();
    this.ptr = new THREE.Vector2();
    this._pickVec = new THREE.Vector3();
    this._pickScreen = { x: 0, y: 0 };
    this.hovered = null;
    this.width = 1;
    this.height = 1;
    this.ready = false;
    this.narrow = false;
    this.W = 1440;
    this.H = 900;
    this.top = 450;
    this.themeKey = '';
    this.theme = this.makeTheme(DEFAULT_PALETTE, 'clay');
    this.proportions = {};
    this.propValues = {};
    this.build();
    const el = renderer.domElement;
    el.addEventListener('pointermove', (e) => this.onMove(e));
    el.addEventListener('pointerleave', () => this.setHover(null));
  }

  makeTheme(pal, styleId) {
    const p = pal || DEFAULT_PALETTE;
    const light = mixHex(p.a, '#ffffff', 0.06);
    const cyan = mixHex(p.s, p.a, 0.2);
    const tokens = {
      W: light,
      C: cyan,
      T: mixHex(p.s, p.g, 0.4),
      B: mixHex(p.s, p.a, 0.52),
      G: mixHex(p.a, p.g, 0.42),
      D: mixHex(p.s, p.g, 0.74),
      bg_t: mixHex(p.s, p.g, 0.6),
      bg_d: mixHex(p.s, p.g, 0.84),
      x: mixHex(p.s, p.g, 0.4),
    };
    return {
      key: `${p.id || ''}|${styleId || ''}`,
      light,
      cyan,
      accent: mixHex(p.r, p.a, 0.22),
      teal: tokens.T,
      ink: p.g,
      track: mixHex(p.a, p.g, 0.55),
      tokens,
      icon: { light, accent: mixHex(p.r, p.a, 0.28), shadow: 'rgba(0,0,0,0.5)' },
    };
  }

  setTheme(pal, styleId) {
    const t = this.makeTheme(pal, styleId);
    if (t.key === this.themeKey) return;
    this.themeKey = t.key;
    this.theme = t;
    if (this.ready) this.repaintAll();
  }

  build() {
    this.title = new Label(this.root, 6);
    const addSel = (id, hasIcon) => {
      const g = new THREE.Group();
      this.root.add(g);
      const l = new Label(g, 5);
      const r = new Label(g, 5);
      const lab = new Label(g, 5);
      l.set('<', { size: 40, weight: 700, depth: 4, shadow: 5, pad: 8 });
      r.set('>', { size: 40, weight: 700, depth: 4, shadow: 5, pad: 8 });
      l.mesh.userData.click = { id, dir: -1 };
      r.mesh.userData.click = { id, dir: 1 };
      lab.mesh.userData.click = { id, dir: 1 };
      l.mesh.position.set(-38, 0, 0);
      r.mesh.position.set(38, 0, 0);
      lab.mesh.position.set(0, -34, 0);
      this.clickables.push(l.mesh, r.mesh, lab.mesh);
      let ico = null;
      if (hasIcon) {
        ico = new Icon(g, 5);
        ico.mesh.position.set(0, 0, 0);
        ico.mesh.userData.click = { id, dir: 1 };
        ico.mesh.userData.hoverScale = 1.18;
        this.clickables.push(ico.mesh);
      }
      this.selectors[id] = { id, g, l, r, lab, ico };
    };
    for (const id of [...LEFT, ...this.right, 'ctarget']) addSel(id, true);
    for (const id of CHANNEL_IDS) addSel(id, false);

    // Large ASCII word buttons (wired to save / copy / paste).
    for (const id of ['save', 'copy', 'paste']) {
      const b = new Label(this.root, 5);
      b.mesh.userData.click = { id, dir: 1 };
      b.mesh.userData.hoverScale = 1.14;
      this.clickables.push(b.mesh);
      this.buttons[id] = b;
    }

    // Bone arrows: clickable < > pairs that adjust each proportion bone.
    for (const id of PROPORTION_IDS) {
      const g = new THREE.Group();
      this.root.add(g);
      const l = new Label(g, 5);
      const r = new Label(g, 5);
      const lab = new Label(g, 5);
      const arrowOpts = { size: 34, weight: 700, depth: 3, shadow: 4, pad: 4 };
      l.set('<', arrowOpts);
      r.set('>', arrowOpts);
      l.mesh.userData.click = { id, dir: -1 };
      r.mesh.userData.click = { id, dir: 1 };
      l.mesh.userData.hoverScale = 1.22;
      r.mesh.userData.hoverScale = 1.22;
      this.clickables.push(l.mesh, r.mesh);
      this.proportions[id] = { g, l, r, lab };
    }
  }

  invalidate() {
    this.title.key = '';
    for (const sel of Object.values(this.selectors)) {
      sel.lab.key = '';
      if (sel.ico) sel.ico.key = '';
    }
    for (const b of Object.values(this.buttons)) b.key = '';
    for (const row of Object.values(this.proportions)) row.lab.key = '';
    if (this.ready) this.repaintAll();
  }

  set(id, text, opts) {
    const sel = this.selectors[id];
    if (!sel) return;
    const isChannel = id.startsWith('c_');
    sel.lab.set(text, {
      size: this.labelSize || 15,
      weight: 700,
      color: opts?.color || this.theme.light,
      depth: 2,
      shadow: 3,
      pad: 8,
      maxW: isChannel ? (this.channelMaxW || 170) : (this.narrow ? 200 : 260),
    });
  }

  layout(w, h) {
    this.width = w;
    this.height = h;
    const narrow = w < 900;
    this.narrow = narrow;
    const scale = narrow ? Math.min(w / 700, h / 820) : Math.min(w / 1440, h / 860);
    const W = w / scale;
    const H = h / scale;
    this.W = W;
    this.H = H;
    this.camera.left = -W / 2;
    this.camera.right = W / 2;
    this.camera.top = H / 2;
    this.camera.bottom = -H / 2;
    this.camera.updateProjectionMatrix();

    const top = H / 2;
    const bottom = -H / 2;
    this.top = top;
    this.labelSize = narrow ? 13 : 15;

    // Columns.
    const colX = W / 2 - (narrow ? 118 : 158);
    const leftX = -colX;
    const leftStep = narrow ? 74 : 62;
    const leftStart = top - (narrow ? 250 : 150);
    LEFT.forEach((id, i) => {
      this.selectors[id].g.position.set(leftX, leftStart - i * leftStep, 0);
    });
    const rightStep = narrow ? 88 : 74;
    const rightStart = top - (narrow ? 250 : 240);
    this.right.forEach((id, i) => {
      this.selectors[id].g.position.set(colX, rightStart - i * rightStep, 0);
    });
    const patternY = rightStart - (this.right.length - 1) * rightStep;

    // ASCII word buttons under the right column.
    const btnStep = narrow ? 66 : 64;
    const btnY0 = patternY - 86;
    ['save', 'copy', 'paste'].forEach((id, i) => {
      this.buttons[id].mesh.position.set(colX, btnY0 - i * btnStep, 0);
    });

    // Bone arrows: beside the doll on desktop, centered above it on narrow screens.
    const arrowGap = narrow ? 50 : 62;
    PROPORTION_IDS.forEach((id, i) => {
      const row = this.proportions[id];
      if (!row) return;
      row.l.mesh.position.set(-arrowGap, 0, 0);
      row.r.mesh.position.set(arrowGap, 0, 0);
      if (narrow) row.g.position.set(0, top - 208 - i * 44, 0);
      else row.g.position.set(330, 130 - i * 52, 0);
    });

    // Bottom colour bar.
    if (narrow) {
      this.channelMaxW = W * 0.30 - 16;
      this.selectors.ctarget.g.position.set(0, bottom + 232, 0);
      const xs = [-W * 0.30, 0, W * 0.30];
      const ys = [bottom + 148, bottom + 84];
      CHANNEL_IDS.forEach((id, i) => {
        this.selectors[id].g.position.set(xs[i % 3], ys[Math.floor(i / 3)], 0);
      });
    } else {
      this.selectors.ctarget.g.position.set(-W / 2 + 150, bottom + 86, 0);
      const startX = -W / 2 + 340;
      const gap = (W - 440) / 6;
      this.channelMaxW = gap - 18;
      CHANNEL_IDS.forEach((id, i) => {
        this.selectors[id].g.position.set(startX + i * gap, bottom + 86, 0);
      });
    }

    this.ready = true;
    this.repaintAll();
  }

  repaintAll() {
    if (!this.ready) return;
    const narrow = this.narrow;
    // Title: small '#' ASCII header above the big ANSI block-art logo.
    const maxW = narrow ? Math.min(this.W - 24, 640) : Math.min(820, this.W - 360);
    this.title.setArt(`title:${this.themeKey}:${narrow}:${maxW.toFixed(1)}`, (cv) => paintTitleArt(cv, narrow, maxW, this.theme));
    this.title.mesh.position.set(0, this.top - 10 - this.title.baseH / 2, 0);

    // 8-bit selector icons.
    const iconSize = narrow ? 26 : 30;
    for (const id of [...LEFT, ...this.right, 'ctarget']) {
      const sel = this.selectors[id];
      const grid = ICONS[id] || ICONS.look;
      sel.ico.setIcon(grid, iconSize, this.theme.icon, `ico:${this.themeKey}:${iconSize}:${id}`);
    }

    // ASCII word buttons.
    const cell = narrow ? 6.2 : 5.0;
    for (const [id, rows] of Object.entries(BUTTON_ART)) {
      this.buttons[id].setArt(`word:${this.themeKey}:${cell}:${id}`, (cv) => paintWordArt(cv, rows, cell, this.theme));
    }

    // Bone proportion labels.
    this.paintProportions();
  }

  setProportions(values) {
    this.propValues = { ...(values || {}) };
    this.paintProportions();
  }

  paintProportions() {
    if (!this.ready) return;
    for (const id of PROPORTION_IDS) {
      const row = this.proportions[id];
      if (!row) continue;
      const raw = Number(this.propValues[id]);
      const v = Number.isFinite(raw) ? raw : 1;
      row.lab.set(`${PROPORTION_NAMES[id]} ${v.toFixed(2)}`, {
        size: this.narrow ? 12 : 13,
        weight: 700,
        color: this.theme.light,
        depth: 2,
        shadow: 3,
        pad: 6,
      });
    }
  }

  _worldToScreen(world, rect, out) {
    world.project(this.camera);
    out.x = rect.left + (world.x + 1) * 0.5 * rect.width;
    out.y = rect.top + (1 - world.y) * 0.5 * rect.height;
    return out;
  }

  pickAt(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    this.ptr.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ptr.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.scene.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);
    this.ray.setFromCamera(this.ptr, this.camera);
    const hits = this.ray.intersectObjects(this.clickables, false);
    if (!hits.length) return null;
    // Label planes overlap between rows. Pick the hit mesh whose rendered
    // center is nearest the pointer so an adjacent label never steals a click.
    let best = null;
    let bestDist = Infinity;
    const world = this._pickVec;
    const screen = this._pickScreen;
    for (const hit of hits) {
      hit.object.getWorldPosition(world);
      this._worldToScreen(world, rect, screen);
      const dist = (screen.x - clientX) ** 2 + (screen.y - clientY) ** 2;
      if (dist < bestDist) {
        bestDist = dist;
        best = hit.object;
      }
    }
    return best;
  }

  pick(e) {
    return this.pickAt(e.clientX, e.clientY);
  }

  // Screen-space center of a real rendered selector control. Throws if that
  // point is not an unambiguous hit for the control (clear failure for smoke).
  controlPoint(id, dir = 1) {
    const normalizedDir = Math.sign(dir || 1);
    const sel = this.selectors[id];
    if (!sel) throw new Error(`UI3D control "${id}" does not exist`);
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) throw new Error('UI3D canvas has no rendered size');
    this.scene.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);
    const mesh = normalizedDir < 0 ? sel.l.mesh : sel.r.mesh;
    mesh.getWorldPosition(this._pickVec);
    const screen = this._worldToScreen(this._pickVec, rect, this._pickScreen);
    const hit = this.pickAt(screen.x, screen.y);
    const click = hit?.userData?.click;
    if (!click || click.id !== id || click.dir !== normalizedDir) {
      throw new Error(
        `UI3D control "${id}" (${normalizedDir}) cannot be hit at (${screen.x.toFixed(1)}, ${screen.y.toFixed(1)}); ` +
        `hit ${click ? `${click.id}:${click.dir}` : 'nothing'}`,
      );
    }
    return { id, dir: normalizedDir, x: screen.x, y: screen.y };
  }

  click(e) {
    const obj = this.pick(e);
    const c = obj && obj.userData.click;
    if (!c) return false;
    this.handlers.act(c.id, c.dir);
    return true;
  }

  onMove(e) {
    if (e.buttons) return;
    this.setHover(this.pick(e));
  }

  setHover(obj) {
    if (obj === this.hovered) return;
    if (this.hovered && !this.hovered.userData.noHover) {
      this.hovered.scale.set(this._baseScale(this.hovered), this._baseScale(this.hovered, true), 1);
    }
    this.hovered = obj;
    const el = this.renderer.domElement;
    if (obj) {
      if (!obj.userData.noHover) {
        const s = obj.userData.hoverScale || 1.22;
        obj.scale.set(this._baseScale(obj) * s, this._baseScale(obj, true) * s, 1);
      }
      el.style.cursor = 'pointer';
    } else {
      el.style.cursor = '';
    }
  }

  _baseScale(mesh, y = false) {
    // Labels keep their base size in userData when first hovered.
    let base = mesh.userData.baseScale;
    if (!base) {
      base = [mesh.scale.x, mesh.scale.y];
      mesh.userData.baseScale = base;
    }
    return y ? base[1] : base[0];
  }

  render() {
    const r = this.renderer;
    const prevAuto = r.autoClear;
    r.autoClear = false;
    r.setRenderTarget(null);
    r.clearDepth();
    r.render(this.scene, this.camera);
    r.autoClear = prevAuto;
  }
}
