/*
 * Tiny speech bubbles above civilians. Canvas textures are cached per line so a
 * crowd of 40 tiny people stays cheap. Sprites always face the camera.
 */
import * as THREE from 'three';

export const PANIC_LINES = [
  'dont eat me!!!', 'your paws are soft uwu', 'not the tail!!!', 'please dont step on me',
  'mom!!!', 'we are just little guys', 'oh no the toe!!!', 'my sandwich!!!',
  'i live here!!!', 'mercy pls uwu', 'tiny but loud!!!', 'run run run!!!',
  'nice claws??', 'dont squish me!!!', 'aaaaa!!!', 'i have tiny plans!!!',
  'the paw is coming!!!', 'no no no no!!!', 'take my wallet!!!', 'i taste bad!!',
  'dont eat me!!!', 'your paws are soft uwu', 'dont eat me!!!', 'your paws are soft uwu',
];

export const ALERT_LINES = ['?!', '!!!', 'eep!!', 'oh no', 'big!!'];

export const RELIEF_LINES = ['phew...', 'im ok!!', 'was that a rat?', 'that was close', 'ok ok ok'];

export const IDLE_LINES = [
  'la la la', 'nice evening', 'where is the bus', 'tiny day today', 'just vibes',
  'i like this street', 'hmm... snack?', 'walk walk walk', 'cute city uwu', 'is that a big rat?',
];

export const FAINT_LINES = ['too loud!!!', 'my ears uwu', 'the sound!!!', '...wow'];

export const FLIRT_LINES = [
  'aww hi there snacks~', 'im so hungry!!!', 'aww look at you, tiny~', 'come here, little snack~',
  'i could eat you right up~', 'hey cuties~', 'you smell like lunch~', 'snack time!!!',
  'aww dont run~', 'so small, so tasty~', 'let me taste you~', 'hi hi hi snacks~',
  'im gonna gobble you up~', 'one little bite~?', 'aww you are blushing~', 'such a tiny snack~',
  'get in my tummy~', 'pretty little morsels~', 'aww come to mama~', 'shh, snack time~',
  'im starving!!!', 'aww you fit in my paw~', 'tiny crunch~', 'aww, my favourite meal~',
];

const cache = new Map();
const ratCache = new Map();
const TEX_W = 512;
const TEX_H = 128;

function drawBubble(text, accent) {
  const c = document.createElement('canvas');
  c.width = TEX_W; c.height = TEX_H;
  const x = c.getContext('2d');
  const bg = '#fff7e8';
  const ink = '#0a0a12';
  const pad = 12;
  const r = 34;
  const bodyBottom = TEX_H - pad - 10;
  const path = () => {
    x.beginPath();
    x.moveTo(pad + r, pad);
    x.lineTo(TEX_W - pad - r, pad);
    x.quadraticCurveTo(TEX_W - pad, pad, TEX_W - pad, pad + r);
    x.lineTo(TEX_W - pad, bodyBottom - r);
    x.quadraticCurveTo(TEX_W - pad, bodyBottom, TEX_W - pad - r, bodyBottom);
    x.lineTo(TEX_W * 0.54, bodyBottom);
    x.lineTo(TEX_W * 0.48, bodyBottom + 12);
    x.lineTo(TEX_W * 0.43, bodyBottom);
    x.lineTo(pad + r, bodyBottom);
    x.quadraticCurveTo(pad, bodyBottom, pad, bodyBottom - r);
    x.lineTo(pad, pad + r);
    x.quadraticCurveTo(pad, pad, pad + r, pad);
    x.closePath();
  };
  // drop lip
  x.save();
  x.translate(0, 7);
  path();
  x.fillStyle = ink;
  x.fill();
  x.restore();
  // body
  path();
  x.fillStyle = bg;
  x.fill();
  x.lineWidth = 7;
  x.strokeStyle = ink;
  x.stroke();
  // text fits inside
  const maxW = TEX_W - 76;
  let size = 48;
  const family = '"Pixelify Sans", "Trebuchet MS", sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  do {
    x.font = `700 ${size}px ${family}`;
    if (x.measureText(text).width <= maxW) break;
    size -= 2;
  } while (size > 24);
  x.fillStyle = ink;
  x.fillText(text, TEX_W / 2, TEX_H / 2 - 6);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

function textureFor(text) {
  const key = String(text || '...');
  if (!cache.has(key)) cache.set(key, drawBubble(key, '#ff4b3a'));
  return cache.get(key);
}

export function createBubbleSprite() {
  const material = new THREE.SpriteMaterial({
    map: textureFor('...'),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: true,
    sizeAttenuation: true,
  });
  const sprite = new THREE.Sprite(material);
  sprite.visible = false;
  sprite.userData.bubbleW = 1.0;
  sprite.userData.bubbleH = 0.25;
  sprite.scale.set(1.0, 0.25, 1);
  sprite.renderOrder = 5;
  return sprite;
}

export function setBubbleText(sprite, text) {
  if (!sprite) return;
  const t = String(text || '...');
  const map = textureFor(t);
  if (sprite.material.map !== map) {
    sprite.material.map = map;
    sprite.material.needsUpdate = true;
  }
  const w = Math.max(0.86, Math.min(1.95, 0.72 + t.length * 0.068));
  const h = w * 0.25;
  sprite.userData.bubbleW = w;
  sprite.userData.bubbleH = h;
  sprite.scale.set(w, h, 1);
}

export function pickLine(rng, lines, avoid) {
  if (!lines || !lines.length) return '...';
  for (let i = 0; i < 6; i++) {
    const line = lines[Math.floor(rng() * lines.length) % lines.length];
    if (line !== avoid) return line;
  }
  return lines[0];
}

// ---------- big flirty rat bubble ----------
const RAT_W = 1024;
const RAT_H = 256;

function drawRatBubble(text) {
  const c = document.createElement('canvas');
  c.width = RAT_W; c.height = RAT_H;
  const x = c.getContext('2d');
  const bg = '#fff7e8';
  const ink = '#0a0a12';
  const pad = 16;
  const r = 58;
  const bottom = RAT_H - pad - 22;
  const path = () => {
    x.beginPath();
    x.moveTo(pad + r, pad);
    x.lineTo(RAT_W - pad - r, pad);
    x.quadraticCurveTo(RAT_W - pad, pad, RAT_W - pad, pad + r);
    x.lineTo(RAT_W - pad, bottom - r);
    x.quadraticCurveTo(RAT_W - pad, bottom, RAT_W - pad - r, bottom);
    x.lineTo(RAT_W * 0.56, bottom);
    x.lineTo(RAT_W * 0.5, bottom + 26);
    x.lineTo(RAT_W * 0.44, bottom);
    x.lineTo(pad + r, bottom);
    x.quadraticCurveTo(pad, bottom, pad, bottom - r);
    x.lineTo(pad, pad + r);
    x.quadraticCurveTo(pad, pad, pad + r, pad);
    x.closePath();
  };
  // red drop lip
  x.save();
  x.translate(0, 12);
  path();
  x.fillStyle = '#ff4b3a';
  x.fill();
  x.restore();
  // ink rim + cream body
  path();
  x.fillStyle = ink;
  x.fill();
  x.save();
  x.translate(0, -5);
  path();
  x.fillStyle = bg;
  x.fill();
  x.restore();
  // hand-drawn heart primitive in the corner
  x.save();
  x.translate(86, 84);
  x.fillStyle = '#ff4b3a';
  x.strokeStyle = ink;
  x.lineWidth = 7;
  x.beginPath();
  x.moveTo(0, 26);
  x.bezierCurveTo(-44, -8, -22, -40, 0, -16);
  x.bezierCurveTo(22, -40, 44, -8, 0, 26);
  x.closePath();
  x.fill();
  x.stroke();
  x.restore();
  // text fits inside
  const maxW = RAT_W - 190;
  let size = 96;
  const family = '"Pixelify Sans", "Trebuchet MS", sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  do {
    x.font = `700 ${size}px ${family}`;
    if (x.measureText(text).width <= maxW) break;
    size -= 3;
  } while (size > 44);
  x.fillStyle = ink;
  x.fillText(text, RAT_W / 2 + 26, RAT_H / 2 - 12);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

function ratTextureFor(text) {
  const key = String(text || '...');
  if (!ratCache.has(key)) ratCache.set(key, drawRatBubble(key));
  return ratCache.get(key);
}

export function createRatBubbleSprite() {
  const material = new THREE.SpriteMaterial({
    map: ratTextureFor('...'),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: false,
    sizeAttenuation: true,
  });
  const sprite = new THREE.Sprite(material);
  sprite.visible = false;
  sprite.userData.bubbleW = 3.0;
  sprite.userData.bubbleH = 0.75;
  sprite.scale.set(3.0, 0.75, 1);
  sprite.renderOrder = 8;
  return sprite;
}

export function setRatBubbleText(sprite, text) {
  if (!sprite) return;
  const t = String(text || '...');
  const map = ratTextureFor(t);
  if (sprite.material.map !== map) {
    sprite.material.map = map;
    sprite.material.needsUpdate = true;
  }
  const w = Math.max(2.3, Math.min(4.4, 1.7 + t.length * 0.125));
  const h = w * 0.25;
  sprite.userData.bubbleW = w;
  sprite.userData.bubbleH = h;
  sprite.scale.set(w, h, 1);
}
