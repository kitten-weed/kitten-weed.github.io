/*
 * Cute hand-drawn splat decals + paw stamps. Textures are painted once on
 * canvases and reused by every decal so stepped-on people leave a mark that
 * costs almost nothing.
 */
import * as THREE from 'three';

export const SPLAT_COUNT = 6;

const PALETTES = [
  { base: '#ff4b3a', dark: '#b3261b', gloss: '#ffd2c8', cheek: '#ffb3a6' },
  { base: '#ff7aa8', dark: '#b83463', gloss: '#ffe0ec', cheek: '#ffd0df' },
  { base: '#ffb23e', dark: '#b56c10', gloss: '#ffe9c4', cheek: '#ffdcae' },
  { base: '#8f7bff', dark: '#4b3ab0', gloss: '#e2dcff', cheek: '#d2c8ff' },
  { base: '#5fd6c8', dark: '#237f76', gloss: '#d6fff9', cheek: '#b8f4ec' },
  { base: '#fff0c2', dark: '#b3934a', gloss: '#ffffff', cheek: '#ffe2a8' },
];

const cache = new Map();
let splatTex = null;
let pawTex = null;

function blob(x, cx, cy, r, wob, seed) {
  x.beginPath();
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + wob * Math.sin(a * 3 + seed) * 0.5 + wob * Math.sin(a * 5 + seed * 2.3) * 0.28);
    const px = cx + Math.cos(a) * rr;
    const py = cy + Math.sin(a) * rr;
    if (i === 0) x.moveTo(px, py);
    else x.lineTo(px, py);
  }
  x.closePath();
}

function drawSplat(index) {
  const p = PALETTES[index % PALETTES.length];
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const x = c.getContext('2d');
  const cx = 256, cy = 256;
  const ink = '#0a0a12';

  // outer ink + dark rim for the chunky sticker look
  x.fillStyle = p.dark;
  blob(x, cx + 4, cy + 8, 158, 0.26, index + 1); x.fill();
  x.fillStyle = p.base;
  blob(x, cx, cy, 150, 0.28, index + 1); x.fill();

  // satellite blobs and droplets
  const drops = [
    [-150, -70, 42], [146, -96, 34], [132, 122, 46], [-132, 128, 30],
    [-40, -170, 24], [52, 176, 28], [-190, 24, 22], [186, 30, 20],
  ];
  for (let i = 0; i < drops.length; i++) {
    const [dx, dy, r] = drops[i];
    const jx = dx + Math.sin(index * 2.1 + i) * 14;
    const jy = dy + Math.cos(index * 1.7 + i) * 12;
    x.fillStyle = p.dark;
    blob(x, cx + jx + 3, cy + jy + 5, r, 0.3, i + index); x.fill();
    x.fillStyle = p.base;
    blob(x, cx + jx, cy + jy, r, 0.32, i + index); x.fill();
  }
  // tiny extra specks
  for (let i = 0; i < 9; i++) {
    const a = index * 1.3 + i * 2.4;
    const rr = 120 + ((i * 47 + index * 31) % 95);
    x.beginPath();
    x.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 9 + (i % 3) * 4, 0, Math.PI * 2);
    x.fillStyle = p.base;
    x.fill();
  }

  // thick ink outline around the main blob
  x.strokeStyle = ink;
  x.lineWidth = 10;
  blob(x, cx, cy, 146, 0.28, index + 1); x.stroke();

  // gloss highlight
  x.fillStyle = p.gloss;
  x.globalAlpha = 0.85;
  x.beginPath();
  x.ellipse(cx - 66, cy - 74, 44, 22, -0.55, 0, Math.PI * 2);
  x.fill();
  x.globalAlpha = 1;

  // cute little face: X eyes, tiny mouth, blush
  x.strokeStyle = ink;
  x.lineWidth = 11;
  x.lineCap = 'round';
  const ey = cy - 14;
  for (const sx of [-1, 1]) {
    const ex = cx + sx * 48;
    x.beginPath();
    x.moveTo(ex - 15, ey - 15); x.lineTo(ex + 15, ey + 15);
    x.moveTo(ex + 15, ey - 15); x.lineTo(ex - 15, ey + 15);
    x.stroke();
  }
  x.fillStyle = p.cheek;
  x.beginPath(); x.ellipse(cx - 88, cy + 28, 20, 12, 0, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.ellipse(cx + 88, cy + 28, 20, 12, 0, 0, Math.PI * 2); x.fill();
  // mouth: tiny wobbly line with tongue
  x.strokeStyle = ink;
  x.lineWidth = 9;
  x.beginPath();
  x.moveTo(cx - 22, cy + 34);
  x.quadraticCurveTo(cx - 11, cy + 48, cx, cy + 34);
  x.quadraticCurveTo(cx + 11, cy + 48, cx + 22, cy + 34);
  x.stroke();
  x.fillStyle = '#ff8fa3';
  x.beginPath();
  x.ellipse(cx + 4, cy + 48, 13, 10, 0.3, 0, Math.PI * 2);
  x.fill();
  x.strokeStyle = ink;
  x.lineWidth = 5;
  x.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

function drawPaw() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const x = c.getContext('2d');
  const ink = '#0a0a12';
  const cream = '#fff2da';
  const red = '#ff4b3a';
  const cx = 256, cy = 284;

  const pad = (px, py, rx, ry, rot) => {
    // ink rim
    x.fillStyle = ink;
    x.beginPath(); x.ellipse(px + 4, py + 8, rx + 12, ry + 12, rot, 0, Math.PI * 2); x.fill();
    // red rim
    x.fillStyle = red;
    x.beginPath(); x.ellipse(px, py, rx + 7, ry + 7, rot, 0, Math.PI * 2); x.fill();
    // cream pad
    x.fillStyle = cream;
    x.beginPath(); x.ellipse(px, py, rx, ry, rot, 0, Math.PI * 2); x.fill();
  };

  // main pad
  pad(cx, cy, 86, 70, 0);
  // toe beans
  const toes = [
    [-118, -96, 38, 46, -0.5],
    [-42, -152, 38, 48, -0.2],
    [42, -152, 38, 48, 0.2],
    [118, -96, 38, 46, 0.5],
  ];
  for (const [dx, dy, rx, ry, rot] of toes) pad(cx + dx, cy + dy, rx, ry, rot);

  // little shine marks
  x.fillStyle = 'rgba(255,255,255,0.8)';
  x.beginPath(); x.ellipse(cx - 34, cy - 22, 22, 12, -0.4, 0, Math.PI * 2); x.fill();
  for (const [dx, dy] of [[-118, -96], [-42, -152], [42, -152], [118, -96]]) {
    x.beginPath(); x.ellipse(cx + dx - 10, cy + dy - 14, 10, 6, -0.4, 0, Math.PI * 2); x.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

export function getSplatTexture(index = 0) {
  const i = Math.abs(index | 0) % SPLAT_COUNT;
  if (!splatTex) {
    splatTex = [];
    for (let k = 0; k < SPLAT_COUNT; k++) splatTex.push(drawSplat(k));
  }
  return splatTex[i];
}

export function getPawTexture() {
  if (!pawTex) pawTex = drawPaw();
  return pawTex;
}
