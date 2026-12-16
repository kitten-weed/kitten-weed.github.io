/* rat-doll.js — classic-script port of r4tmaker's FPEDoll model + wiring.
   Generated from r4tmaker src/materials.js, src/face.js and src/doll.js.
   Uses global THREE (r128-compatible: colorspace_fragment includes removed, SRGB guarded).
   Load AFTER rat-character.js and THREE; exposes window.RatDoll. */
(function (global) {
  'use strict';
  const THREE = global.THREE;
  const RC = global.RatCharacter;
  if (!THREE) throw new Error('rat-doll.js needs global THREE');
  if (!RC) throw new Error('rat-doll.js needs shared rat-character.js first');

/* ===== materials.js ===== */
// Character tables come from the shared character module (one source of truth).
const PALETTES = RC.PALETTES;
const COLOR_TARGETS = RC.COLOR_TARGETS;
const COLOR_CHANNELS = RC.COLOR_CHANNELS;
const COLOR_SWATCHES = RC.COLOR_SWATCHES;
const BODY_TONES = RC.BODY_TONES;
const SHADER_MODES = RC.SHADER_MODES;

const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));

function mixHex(a, b, t) {
  const ca = new THREE.Color(a);
  const cb = new THREE.Color(b);
  const out = ca.lerp(cb, t);
  return '#' + out.getHexString();
}

function darken(hex, amount = 0.42) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s * 0.92, Math.max(0.015, hsl.l * (1 - amount)));
  return '#' + c.getHexString();
}

function reTone(hex, { sMul = 1, lAdd = 0, lMul = 1, hShift = 0, toward = null, towardAmt = 0 } = {}) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL((hsl.h + hShift + 1) % 1, Math.min(1, Math.max(0, hsl.s * sMul)), Math.min(0.98, Math.max(0.015, hsl.l * lMul + lAdd)));
  if (toward && towardAmt > 0) c.lerp(new THREE.Color(toward), towardAmt);
  return '#' + c.getHexString();
}

// Two-tone pattern overlay for primary-colour fills.
const PATTERNS = RC.PATTERNS;

const SHARED = {
  uStyle: { value: 1 },
  uTime: { value: 0 },
  uPattern: { value: 0 },
  uRim: { value: new THREE.Color('#f4f6fa') },
  uAccent: { value: new THREE.Color('#a1a8b8') },
  uRoomAccent: { value: new THREE.Color('#ffcf4a') },
  uRoomBg: { value: new THREE.Color('#192621') },
  uFogColor: { value: new THREE.Color('#192621') },
  uFogNear: { value: 8.2 },
  uFogFar: { value: 29 },
};

/* =====================================================================
   DOLL FILL / OUTLINE / FACE SHADERS
   ===================================================================== */

const FILL_VERT = /* glsl */ `
varying vec3 vN;
varying vec3 vW;
varying vec2 vUv;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const FILL_FRAG = /* glsl */ `
uniform vec3 uBase;
uniform vec3 uShade;
uniform float uStyle;
uniform float uTime;
uniform float uUnlit;
uniform float uMatrix;
uniform float uPattern;
uniform float uPatMask;
uniform float uSpatter;
uniform vec3 uAccent;
uniform vec3 uRim;
varying vec3 vN;
varying vec3 vW;
varying vec2 vUv;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);
  vec3 L = normalize(vec3(-0.38, 0.78, 0.55));
  float ndl = dot(N, L) * 0.5 + 0.5;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.0);
  vec2 fc = gl_FragCoord.xy;
  vec3 col;

  if (uStyle < 0.5) {
    // 00 PLUSHIE: felt wrap lighting, woven fibre fuzz, velvet sheen and pile rim.
    float wrap = clamp(dot(N, L) * 0.42 + 0.56, 0.0, 1.0);
    float fuzz = hash21(floor(vW.xy * 128.0) + floor(vW.z * 92.0)) - 0.5;
    float fibre = sin(vW.y * 150.0 + sin(vW.x * 38.0) * 2.2) * 0.5 + 0.5;
    float weave = sin(vW.x * 205.0) * sin(vW.y * 195.0) + sin(vW.z * 180.0) * sin(vW.y * 170.0);
    vec3 pastel = mix(uBase, uRim, 0.16);
    col = mix(uShade, pastel, smoothstep(0.04, 0.96, wrap));
    col += fuzz * 0.06 + (fibre - 0.5) * 0.03 + weave * 0.012;
    col = mix(col, uRim, pow(1.0 - max(dot(N, V), 0.0), 1.3) * 0.46);
    float sheen = pow(max(dot(N, normalize(L + V)), 0.0), 18.0);
    col += uRim * sheen * 0.12;
    col += vec3(0.05, 0.028, 0.035) * wrap;
  } else if (uStyle < 1.5) {
    // 01 V5 HERO CLAY: stepped clay shading, dither, crisp cel rim and a soft spec.
    float stepT = floor(uTime * 8.0);
    float dither = step(0.5, fract(sin(dot(floor(fc * 0.5) + stepT, vec2(12.9898, 78.233))) * 43758.5453));
    float q = floor(ndl * 5.0) / 5.0;
    col = mix(uShade, uBase, smoothstep(0.08, 0.86, mix(ndl, q, 0.68)));
    col *= 0.94 + 0.08 * dither;
    col = mix(col, uRim, fres * 0.34);
    col += uRim * pow(max(dot(N, normalize(L + V)), 0.0), 26.0) * 0.16;
  } else if (uStyle < 2.5) {
    // 02 PSX 32-BIT: hard 4-step vertex light, quantised saturation, crunch dither.
    float band = floor(clamp(ndl, 0.0, 0.999) * 4.0) / 4.0;
    col = mix(uShade, uBase, smoothstep(0.04, 0.88, band));
    col = mix(col, uRim, step(0.78, ndl) * 0.26 + fres * 0.22);
    col = floor(col * 20.0 + 0.5) / 20.0;
    col += (hash21(floor(fc * 0.5)) - 0.5) * 0.03;
  } else if (uStyle < 3.5) {
    // 03 COZY GOLD: soft golden wrap light with warm bounce and dust glow.
    float wrap = smoothstep(0.0, 1.0, ndl * 0.86 + 0.14);
    col = mix(uShade, uBase, wrap);
    col = mix(col, uBase * vec3(1.09, 0.99, 0.85), 0.34);
    col += vec3(0.09, 0.048, 0.012) * fres;
    col += vec3(0.11, 0.06, 0.02) * smoothstep(0.35, 0.95, ndl) * 0.5;
    col += (hash21(floor(vW.xy * 85.0)) - 0.5) * 0.022;
  } else if (uStyle < 4.5) {
    // 04 PAPER CUT: flat matte bands, paper fibre, cut-paper white rim.
    float bands = smoothstep(0.32, 0.37, ndl) * 0.42 + smoothstep(0.62, 0.68, ndl) * 0.58;
    col = mix(uShade, uBase, bands);
    float grain = (hash21(floor(vW.xy * 78.0) + floor(vW.z * 34.0)) - 0.5) * 0.06;
    col += grain;
    col *= mix(0.88, 1.0, smoothstep(0.0, 0.3, ndl));
    col = mix(col, uShade * 0.9, smoothstep(0.7, 1.0, fres) * 0.3);
    col = mix(col, uRim, smoothstep(0.72, 0.98, fres) * 0.42);
  } else if (uStyle < 5.5) {
    // 05 HALFTONE: offset Ben-Day dots for shadow plus light-side paper dots.
    vec2 g = fc * 0.34;
    vec2 cell = fract(g) - 0.5;
    float dotR = length(cell + vec2(0.08, -0.06) * step(1.0, mod(floor(g.x) + floor(g.y), 2.0)));
    float tone = smoothstep(0.05, 0.95, ndl);
    float radius = mix(0.6, 0.05, tone);
    float mask = 1.0 - smoothstep(radius - 0.06, radius + 0.06, dotR);
    col = mix(uShade, uBase, mask);
    float hdot = 1.0 - smoothstep(0.08, 0.2, length(fract(g + 0.5) - 0.5));
    col = mix(col, uRim, hdot * smoothstep(0.78, 0.98, ndl) * 0.22);
    col = mix(col, uRim, smoothstep(0.72, 1.0, fres) * 0.32);
  } else if (uStyle < 6.5) {
    // 06 GRAPHITE: layered pencil cross-hatch on warm paper.
    float tone = smoothstep(0.22, 0.8, ndl);
    float hatchA = step(0.5, fract((fc.x + fc.y) * 0.19));
    float hatchB = step(0.5, fract((fc.x - fc.y) * 0.23));
    float hatchC = step(0.55, fract((fc.x * 0.6 + fc.y * 1.4) * 0.16));
    col = mix(uShade * 0.8, uBase, tone);
    col = mix(col, col * (0.78 + 0.22 * hatchA), (1.0 - tone) * 0.52);
    col = mix(col, col * (0.86 + 0.14 * hatchB), (1.0 - tone) * 0.34);
    col = mix(col, col * (0.9 + 0.1 * hatchC), (1.0 - tone) * 0.22);
    col += (hash21(fc) - 0.5) * 0.05;
  } else if (uStyle < 7.5) {
    // 07 BLUEPRINT: cyanotype grid, fresnel edge, rising scan band.
    vec2 bg = abs(fract(vW.xy * 0.55) - 0.5);
    float grid = smoothstep(0.455, 0.5, max(bg.x, bg.y));
    col = mix(uBase * 0.38, uBase, smoothstep(0.18, 0.9, ndl));
    col = mix(col, uRim, grid * 0.42);
    col = mix(col, uAccent, fres * 0.48);
    float sweep = smoothstep(0.06, 0.0, abs(fract(vW.y * 0.42 - uTime * 0.16) - 0.5));
    col += uAccent * sweep * 0.2;
    col += vec3(0.015, 0.045, 0.06) * step(0.5, fract(fc.y * 0.25));
  } else {
    // 08 CRT.CSS: phosphor scanlines, rolling bright bar and tracking glitches.
    float scan = 0.74 + 0.26 * sin(fc.y * 2.356 + uTime * 4.0);
    col = mix(uShade, uBase, smoothstep(0.16, 0.84, ndl));
    col = mix(col, uAccent, fres * 0.5);
    col *= scan;
    col += uAccent * smoothstep(0.08, 0.0, abs(fract(vW.y * 0.28 - uTime * 0.25) - 0.5)) * 0.22;
    float gl = step(0.93, hash21(vec2(floor(uTime * 9.0), floor(vUv.y * 26.0))));
    col = mix(col, col * vec3(0.5, 1.4, 0.82) + vec3(0.0, 0.12, 0.04), gl * 0.32);
    col += uRim * 0.05 * hash21(fc + floor(uTime * 12.0));
  }

  // TWO-TONE PATTERN: overlay a darker second tone of the primary fill.
  if (uPattern > 0.5 && uPatMask > 0.5) {
    float pat = 0.0;
    if (uPattern < 1.5) {
      pat = smoothstep(-0.15, 0.15, sin((vW.x * 0.9 + vW.y) * 44.0));
    } else if (uPattern < 2.5) {
      vec2 dp = vW.xy * 12.0;
      dp.x += 0.5 * step(1.0, mod(floor(dp.y), 2.0));
      pat = 1.0 - smoothstep(0.18, 0.27, length(fract(dp) - 0.5));
    } else {
      pat = mod(floor(vW.x * 10.0) + floor(vW.y * 10.0), 2.0);
    }
    vec3 tone2 = col * 0.62 + uShade * 0.14;
    col = mix(col, tone2, pat * 0.9);
  }

  if (uMatrix > 0.5 && uStyle < 7.5) {
    vec2 g = floor(vUv * vec2(24.0, 38.0));
    float bit = step(0.52, hash21(g));
    float band = step(0.5, fract(vUv.y * 38.0));
    vec3 mcol = mix(uShade, uAccent, bit * 0.92);
    mcol = mix(mcol, uBase, band * 0.12);
    float shade = 0.74 + 0.34 * ndl;
    col = mcol * shade;
    col = mix(col, uRim, fres * 0.18);
  }

  // ASCII SPATTER: sparse code-glyph patches flickering across clothing + accessories.
  if (uSpatter > 0.5) {
    vec3 sp = vW * vec3(21.0, 25.0, 21.0);
    vec3 cell = floor(sp);
    float seed = hash21(cell.xy + cell.z * 17.13);
    float tick = floor(uTime * 1.35 + seed * 11.0);
    float on = step(0.9, hash21(cell.xz + vec2(tick * 3.1, cell.y * 0.7)));
    vec2 lp = fract(sp.xy);
    float bits = step(0.2, lp.x) * step(lp.x, 0.8) * step(0.22, lp.y) * step(lp.y, 0.78);
    float sub = step(0.5, hash21(cell.zy + tick));
    vec3 scol = mix(uAccent, uBase, sub * 0.5);
    col = mix(col, col * 0.78, on * 0.3);
    col = mix(col, scol, on * bits * (0.55 + 0.4 * ndl));
  }
  if (uUnlit > 0.5) col = uBase;
  gl_FragColor = vec4(col, 1.0);
}
`;

const OUTLINE_VERT = /* glsl */ `
uniform float uTime;
uniform float uWidth;
uniform float uStyle;
void main() {
  float wob = 0.0;
  if (uStyle < 0.5) {
    // plushie: soft organic breathing seam.
    wob = sin(position.y * 17.0 + uTime * 2.1) * 0.075 + sin(position.x * 29.0 + uTime * 1.3) * 0.035;
  } else if (uStyle > 0.5 && uStyle < 1.5) {
    wob = sin(position.x * 11.0 + position.y * 13.0 + floor(uTime * 8.0) * 2.1) * 0.12;
  } else if (uStyle > 1.5 && uStyle < 2.5) {
    wob = sin(position.y * 48.0 + position.x * 9.0) * 0.07;
  } else if (uStyle > 6.5 && uStyle < 7.5) {
    wob = sin(position.y * 24.0 + uTime * 1.4) * 0.035;
  }
  vec3 p = position + normal * (uWidth * (1.0 + wob));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const OUTLINE_FRAG = /* glsl */ `
uniform vec3 uColor;
void main() {
  gl_FragColor = vec4(uColor, 1.0);
}
`;

// v6.0.3 rat-v3-world V5 hero outline: pulsing back-face extrusion with a
// cool silver -> ice gradient baked from world height.
const HERO_OUTLINE_VERT = /* glsl */ `
uniform float uTime;
uniform float uWidth;
uniform float uStyle;
varying float vRimY;
void main() {
  float pulse = 1.0 + sin(uTime * 2.2) * 0.04;
  if (uStyle < 0.5) pulse = 1.0 + sin(uTime * 1.7) * 0.07;
  if (uStyle > 2.5 && uStyle < 3.5) pulse = 1.0 + sin(uTime * 1.25) * 0.06;
  vec3 pos = position + normal * (uWidth * pulse);
  vec4 wp = modelMatrix * vec4(pos, 1.0);
  vRimY = clamp(wp.y * 0.30, 0.0, 1.0);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const HERO_OUTLINE_FRAG = /* glsl */ `
uniform vec3 uLower;
uniform vec3 uUpper;
varying float vRimY;
void main() {
  vec3 col = mix(uLower, uUpper, vRimY);
  gl_FragColor = vec4(col, 1.0);
}
`;

const FACE_VERT = /* glsl */ `
uniform float uTime;
uniform float uStyle;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 pos = position;
  if (uStyle > 0.5 && uStyle < 1.5) {
    float boil = floor(uTime * 7.5);
    pos.x += sin(uv.y * 9.0 + uTime * 3.8) * 0.007 + sin(uv.y * 17.0 + boil * 2.1) * 0.003;
    pos.y += cos(uv.x * 8.0 + uTime * 3.2) * 0.007 + cos(uv.x * 15.0 + boil * 1.7) * 0.003;
  } else if (uStyle < 0.5) {
    // plushie: tiny soft bob.
    pos.y += sin(uTime * 1.4) * 0.012;
    pos.x += sin(uTime * 0.9) * 0.006;
  } else if (uStyle > 6.5 && uStyle < 7.5) {
    // blueprint: slide scan module.
    pos.x += floor(sin(uTime * 2.4) * 3.0) * 0.004;
  }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

const FACE_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform float uTime;
uniform float uStyle;
varying vec2 vUv;
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
void main() {
  vec2 uv = vUv;
  if (uStyle > 0.5 && uStyle < 1.5) {
    float stepT = floor(uTime * 8.0);
    uv += vec2(
      sin(vUv.y * 20.0 + uTime * 4.2) * 0.0035 + sin(vUv.y * 42.0 + stepT * 3.7) * 0.0018,
      cos(vUv.x * 16.0 + uTime * 3.7) * 0.0035 + cos(vUv.x * 38.0 + stepT * 2.9) * 0.0018
    );
  } else if (uStyle > 1.5 && uStyle < 2.5) {
    // psx: quantised uv for a chunky 32-bit face.
    uv = (floor(uv * vec2(96.0, 96.0)) + 0.5) / vec2(96.0, 96.0);
  } else if (uStyle > 5.5 && uStyle < 6.5) {
    // graphite: slight pencil wobble.
    uv += (vec2(hash21(floor(vUv * 90.0)), hash21(floor(vUv * 90.0) + 3.7)) - 0.5) * 0.004;
  }
  vec4 col = texture2D(uMap, uv);
  if (col.a < 0.06) discard;
  if (uStyle < 0.5) {
    col.rgb = mix(col.rgb, vec3(1.0, 0.94, 0.96), 0.08);
  } else if (uStyle > 2.5 && uStyle < 3.5) {
    col.rgb *= vec3(1.05, 0.99, 0.9);
  } else if (uStyle > 5.5 && uStyle < 6.5) {
    float lum = dot(col.rgb, vec3(0.299, 0.587, 0.114));
    col.rgb = mix(vec3(lum), col.rgb, 0.45) * vec3(1.02, 0.99, 0.93);
  } else if (uStyle > 6.5 && uStyle < 7.5) {
    float scan = 0.78 + 0.22 * sin(gl_FragCoord.y * 2.2 + uTime * 3.0);
    col.rgb = col.rgb * vec3(0.55, 0.92, 1.0) * scan;
  } else if (uStyle > 7.5) {
    float scan = 0.8 + 0.2 * sin(gl_FragCoord.y * 2.356 + uTime * 4.0);
    col.rgb *= scan;
  }
  gl_FragColor = vec4(col.rgb, col.a);
}
`;

function finishMat(mat, slot) {
  mat.userData = { slot, fill: true };
  return mat;
}

const fillMats = [];
const outlineMats = [];
const heroOutlineMats = [];

function makeHeroOutline(slot, width) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: SHARED.uTime,
      uStyle: SHARED.uStyle,
      uWidth: { value: width },
      uLower: { value: new THREE.Color('#e6d9e6') },
      uUpper: { value: new THREE.Color('#f7fcff') },
    },
    vertexShader: HERO_OUTLINE_VERT,
    fragmentShader: HERO_OUTLINE_FRAG,
    side: THREE.BackSide,
  });
  mat.userData = { slot, heroOutline: true, baseWidth: width };
  heroOutlineMats.push(mat);
  return mat;
}

function makeFill(slot, unlit = false, matrix = false) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uBase: { value: new THREE.Color('#ffffff') },
      uShade: { value: new THREE.Color('#777777') },
      uStyle: SHARED.uStyle,
      uTime: SHARED.uTime,
      uAccent: SHARED.uAccent,
      uRim: SHARED.uRim,
      uUnlit: { value: unlit ? 1 : 0 },
      uMatrix: { value: matrix ? 1 : 0 },
      uPattern: SHARED.uPattern,
      uPatMask: { value: 0 },
      uSpatter: { value: 0 },
    },
    vertexShader: FILL_VERT,
    fragmentShader: FILL_FRAG,
  });
  fillMats.push(mat);
  return finishMat(mat, slot);
}

function makeOutline(slot, width, unlit = false) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: SHARED.uTime,
      uStyle: SHARED.uStyle,
      uWidth: { value: width },
      uColor: { value: new THREE.Color('#111111') },
    },
    vertexShader: OUTLINE_VERT,
    fragmentShader: OUTLINE_FRAG,
    side: THREE.BackSide,
  });
  mat.userData = { slot, outline: true, baseWidth: width };
  outlineMats.push(mat);
  return mat;
}

const MAT = {
  ink: makeFill('ink'),
  paper: makeFill('paper'),
  mid: makeFill('mid'),
  skin: makeFill('skin'),
  signal: makeFill('signal'),
  body: makeFill('body', false, true),
  head: makeFill('head'),
  solidAccent: makeFill('solidAccent', true),
  solidSignal: makeFill('solidSignal', true),
  solidInk: makeFill('solidInk', true),
  solidRed: makeFill('solidRed', true),
  outlineLight: makeOutline('outlineLight', 0.036),
  outlineDark: makeOutline('outlineDark', 0.034),
  outlineSignal: makeOutline('outlineSignal', 0.036),
  // v6.0.3 V5 hero silhouette: bold pulsing white outline + dark slate inner line.
  heroOutW: makeHeroOutline('heroOutW', 0.049),
  heroOutS: makeHeroOutline('heroOutW', 0.028),
  heroOutB: makeHeroOutline('heroOutB', 0.038),
  heroWire: new THREE.MeshBasicMaterial({ color: '#eef3ff', wireframe: true, transparent: true, opacity: 0.92 }),
  lineAccent: new THREE.LineBasicMaterial({ color: '#a1a8b8' }),
  lineSignal: new THREE.LineBasicMaterial({ color: '#ff1e38' }),
  wireSignal: new THREE.MeshBasicMaterial({ color: '#a1a8b8', wireframe: true, transparent: true, opacity: 0.34 }),
  wireRed: new THREE.MeshBasicMaterial({ color: '#ff1e38', wireframe: true, transparent: true, opacity: 0.45 }),
};

function autoOutline(fillMat) {
  const slot = fillMat.userData.slot;
  if (slot === 'signal') return MAT.outlineSignal;
  if (slot === 'ink' || slot === 'solidInk') return MAT.outlineLight;
  return MAT.outlineDark;
}

function makeThickPart(geo, fillMat, outMat, addWire = false) {
  const g = new THREE.Group();
  const fill = new THREE.Mesh(geo, fillMat);
  fill.frustumCulled = false;
  g.add(fill);
  if (outMat) {
    const out = new THREE.Mesh(geo, outMat);
    out.frustumCulled = false;
    g.add(out);
  }
  if (addWire) {
    const w = new THREE.Mesh(geo, MAT.wireSignal);
    w.scale.setScalar(1.012);
    g.add(w);
  }
  return g;
}

/* =====================================================================
   PROP SHADER (Polyfork assets: vertex-coloured + optional textures)
   ===================================================================== */

const PROP_VERT = /* glsl */ `
uniform float uStyle;
uniform float uTime;
uniform float uSeed;
varying vec3 vN;
varying vec3 vW;
varying vec2 vUv;
varying vec3 vVcol;
varying float vFogDepth;
void main() {
  vec3 p = position;
  #ifdef USE_VCOLOR
    vVcol = color;
  #else
    vVcol = vec3(1.0);
  #endif
  vUv = uv;
  if (uStyle < 0.5) {
    // plushie: puffed felt silhouette with a slow breathing wobble.
    float f = sin(p.y * 29.0 + uSeed * 40.0 + uTime * 1.5) * 0.5 + 0.5;
    p += normal * (0.004 + f * 0.009);
  }
  if (uStyle > 1.5 && uStyle < 2.5) {
    // psx: snap vertices to a virtual 320x240 grid in clip space.
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    vec2 grid = vec2(160.0, 120.0);
    clip.xy = (floor(clip.xy / clip.w * grid + 0.5) / grid) * clip.w;
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vW = wp.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    vFogDepth = -(viewMatrix * wp).z;
    gl_Position = clip;
    return;
  }
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vW = wp.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vFogDepth = -(viewMatrix * wp).z;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const PROP_FRAG = /* glsl */ `
uniform vec3 uBase;
uniform vec3 uEmissive;
uniform float uStyle;
uniform float uTime;
uniform vec3 uRim;
uniform vec3 uAccent;
uniform vec3 uRoomAccent;
uniform vec3 uRoomBg;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
uniform float uOpacity;
uniform float uSeed;
#ifdef USE_PROP_MAP
uniform sampler2D uMap;
#endif
varying vec3 vN;
varying vec3 vW;
varying vec2 vUv;
varying vec3 vVcol;
varying float vFogDepth;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec3 albedo = uBase;
  #ifdef USE_VCOLOR
    albedo *= vVcol;
  #endif
  float texA = 1.0;
  #ifdef USE_PROP_MAP
    vec4 tex = texture2D(uMap, vUv);
    albedo *= tex.rgb;
    texA = tex.a;
  #endif
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vW);
  vec3 L = normalize(vec3(-0.38, 0.78, 0.55));
  float ndl = dot(N, L) * 0.5 + 0.5;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.0);
  float lum = dot(albedo, vec3(0.299, 0.587, 0.114));
  vec3 col;

  if (uStyle < 0.5) {
    // 00 PLUSHIE: felt wrap, woven fibre fuzz, velvet sheen, tall pile rim.
    float wrap = clamp(ndl * 0.62 + 0.36, 0.0, 1.0);
    vec3 pastel = mix(albedo, vec3(1.0, 0.93, 0.96), 0.1);
    col = mix(pastel * vec3(0.56, 0.44, 0.54), pastel, smoothstep(0.0, 0.95, wrap));
    float fuzz = hash21(floor(vW.xy * 118.0) + floor(vW.z * 86.0) + uSeed) - 0.5;
    float fibre = sin(vW.y * 140.0 + sin(vW.x * 33.0) * 2.0) * 0.5 + 0.5;
    float weave = sin(vW.x * 185.0 + uSeed * 6.0) * sin(vW.z * 165.0) + sin(vW.y * 175.0) * sin(vW.x * 145.0);
    col += fuzz * 0.07 + (fibre - 0.5) * 0.03 + weave * 0.012;
    col = mix(col, vec3(1.0, 0.9, 0.94), pow(1.0 - max(dot(N, V), 0.0), 1.35) * 0.34);
    col += vec3(1.0, 0.9, 0.95) * pow(max(dot(N, normalize(L + V)), 0.0), 14.0) * 0.12;
    col += vec3(0.045, 0.02, 0.03) * wrap;
  } else if (uStyle < 1.5) {
    // 01 V5 HERO CLAY: stepped cel shading, crisp rim, soft spec, paper grain.
    float q = floor(ndl * 4.0) / 4.0;
    col = mix(albedo * 0.5, albedo, smoothstep(0.06, 0.9, mix(ndl, q, 0.72)));
    col = mix(col, mix(albedo, uRim, 0.5), fres * 0.32);
    col += mix(albedo, uRim, 0.7) * pow(max(dot(N, normalize(L + V)), 0.0), 22.0) * 0.2;
    float stepT = floor(uTime * 7.0);
    col *= 0.96 + 0.05 * step(0.5, hash21(gl_FragCoord.xy * 0.5 + stepT));
  } else if (uStyle < 2.5) {
    // 02 PSX 32-BIT: 4-step light, crushed saturation, palette crunch to 5 bits.
    float band = floor(clamp(ndl, 0.0, 0.999) * 4.0) / 4.0;
    col = mix(albedo * 0.44, albedo, smoothstep(0.03, 0.86, band));
    col = mix(col, albedo * 1.2, step(0.84, ndl) * 0.36);
    float g = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(vec3(g), col, 1.22);
    col = floor(col * 14.0 + 0.5) / 14.0;
    col += (hash21(floor(gl_FragCoord.xy * 0.5)) - 0.5) * 0.04;
  } else if (uStyle < 3.5) {
    // 03 COZY GOLD: soft apricot bounce, powder highlight, warm velvet, dust motes.
    float wrap = smoothstep(0.0, 1.0, ndl * 0.88 + 0.12);
    col = mix(albedo * vec3(0.54, 0.4, 0.32), albedo, wrap);
    col *= vec3(1.08, 0.975, 0.83);
    col += vec3(0.13, 0.075, 0.025) * fres * (0.45 + 0.3 * sin(uTime * 1.3 + uSeed * 6.28));
    col += vec3(0.028, 0.015, 0.004) * wrap;
    float mote = step(0.9965, hash21(floor(vW.xy * 9.0) + floor(uTime * 0.6)));
    col += vec3(1.0, 0.78, 0.42) * mote * 0.7;
  } else if (uStyle < 4.5) {
    // 04 PAPER CUT: flat bands, layered fibre grain, white cut-paper rim.
    float bands = smoothstep(0.32, 0.38, ndl) * 0.42 + smoothstep(0.62, 0.68, ndl) * 0.58;
    col = mix(albedo * 0.52, albedo, bands);
    col += (hash21(floor(vW.xy * 72.0) + floor(vW.z * 31.0)) - 0.5) * 0.06;
    col += (hash21(floor(vW.yz * 160.0)) - 0.5) * 0.025;
    col = mix(col, uRim, smoothstep(0.66, 0.94, fres) * 0.5);
  } else if (uStyle < 5.5) {
    // 05 HALFTONE: bold Ben-Day shadow dots plus light-side paper dots.
    vec2 g = gl_FragCoord.xy * 0.32;
    vec2 cell = fract(g) - 0.5;
    float dotR = length(cell + vec2(0.08, -0.06) * step(1.0, mod(floor(g.x) + floor(g.y), 2.0)));
    float tone = smoothstep(0.08, 0.94, ndl);
    float radius = mix(0.6, 0.05, tone);
    float mask = 1.0 - smoothstep(radius - 0.07, radius + 0.07, dotR);
    col = mix(albedo * 0.18, albedo * 1.14, mask);
    float hdot = 1.0 - smoothstep(0.08, 0.22, length(fract(g + 0.5) - 0.5));
    col = mix(col, min(albedo * 1.3 + 0.06, vec3(1.0)), hdot * smoothstep(0.76, 0.98, ndl) * 0.28);
    col = mix(col, uRim, smoothstep(0.76, 1.0, fres) * 0.26);
  } else if (uStyle < 6.5) {
    // 06 GRAPHITE: desaturated pencil cross-hatch on warm toothy paper.
    vec3 grey = vec3(dot(albedo, vec3(0.3, 0.59, 0.11)));
    albedo = mix(grey, albedo, 0.18) * vec3(1.02, 0.985, 0.92);
    float tone = smoothstep(0.2, 0.84, ndl);
    float hatchA = step(0.5, fract((gl_FragCoord.x + gl_FragCoord.y) * 0.18));
    float hatchB = step(0.5, fract((gl_FragCoord.x - gl_FragCoord.y) * 0.22));
    float hatchC = step(0.55, fract((gl_FragCoord.x * 0.6 + gl_FragCoord.y * 1.4) * 0.16));
    col = mix(albedo * 0.4, albedo, tone);
    col = mix(col, col * (0.76 + 0.24 * hatchA), (1.0 - tone) * 0.58);
    col = mix(col, col * (0.84 + 0.16 * hatchB), (1.0 - tone) * 0.36);
    col = mix(col, col * (0.9 + 0.1 * hatchC), (1.0 - tone) * 0.24);
    col += (hash21(gl_FragCoord.xy) - 0.5) * 0.055;
    col += (hash21(floor(vW.xy * 24.0)) - 0.5) * 0.04;
  } else if (uStyle < 7.5) {
    // 07 BLUEPRINT: cyanotype schematic, grid, bright edge work and scan sweep.
    float d = clamp(ndl * 0.85 + 0.15, 0.0, 1.0);
    vec3 paperC = vec3(0.24, 0.62, 0.82);
    vec3 inkC = vec3(0.82, 0.97, 1.0);
    col = mix(vec3(0.015, 0.10, 0.17), paperC, 0.28 + d * 0.42);
    col = mix(col, inkC, smoothstep(0.55, 0.72, ndl) * 0.35 * (0.4 + lum));
    col = mix(col, inkC, fres * 0.82);
    vec2 g = abs(fract(vW.xy * 1.6) - 0.5);
    vec2 gz = abs(fract(vW.zy * 1.6) - 0.5);
    float grid = max(smoothstep(0.46, 0.5, g.x) + smoothstep(0.46, 0.5, g.y), smoothstep(0.46, 0.5, gz.x) + smoothstep(0.46, 0.5, gz.y));
    col = mix(col, inkC, clamp(grid, 0.0, 1.0) * 0.3);
    float sweep = smoothstep(0.05, 0.0, abs(fract(vW.y * 0.3 - uTime * 0.12) - 0.5));
    col += vec3(0.55, 0.95, 1.0) * sweep * 0.2;
  } else {
    // 08 CRT.CSS: phosphor terminal, scan bands, rolling glow, tracking glitches.
    vec3 greenish = vec3(lum * 0.64, lum, lum * 0.72);
    col = mix(albedo * 0.46, greenish + albedo * 0.3, smoothstep(0.1, 0.9, ndl));
    float scan = 0.7 + 0.3 * sin(gl_FragCoord.y * 2.25 + uTime * 4.5);
    col *= scan;
    col = mix(col, vec3(0.35, 1.0, 0.62), fres * 0.46);
    col += vec3(0.25, 0.9, 0.55) * smoothstep(0.08, 0.0, abs(fract(vW.y * 0.26 + uTime * 0.22) - 0.5)) * 0.24;
    float tear = step(0.92, hash21(vec2(floor(uTime * 8.0), floor(vUv.y * 30.0))));
    col += vec3(0.1, 0.4, 0.2) * tear * 0.35;
    col += vec3(0.02, 0.06, 0.03) * hash21(gl_FragCoord.xy + floor(uTime * 14.0));
  }

  // Emissive parts glow through every filter.
  vec3 em = uEmissive;
  if (uStyle > 6.5 && uStyle < 7.5) em = vec3(dot(em, vec3(0.33)) * 0.7, dot(em, vec3(0.33)) * 1.25, dot(em, vec3(0.33)) * 1.5);
  else if (uStyle > 7.5) em = vec3(em.g * 0.55 + em.r * 0.2, em.g * 1.15, em.b * 0.65 + em.g * 0.2);
  col += em * (0.55 + 0.35 * smoothstep(0.3, 0.95, ndl));

  float fog = smoothstep(uFogNear, uFogFar, vFogDepth);
  col = mix(col, uFogColor, fog);

  float alpha = uOpacity * texA;
  if (alpha < 0.06) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

function makePropMaterial(src, seed = 0.5) {
  const hasVColor = !!(src.vertexColors || src.vertexColors === true);
  const hasMap = !!src.map;
  const uniforms = {
    uBase: { value: src.color ? src.color.clone() : new THREE.Color(1, 1, 1) },
    uEmissive: { value: src.emissive ? src.emissive.clone().multiplyScalar(Math.min(1, src.emissiveIntensity ?? 1)) : new THREE.Color(0, 0, 0) },
    uHasMap: { value: hasMap ? 1 : 0 },
    uStyle: SHARED.uStyle,
    uTime: SHARED.uTime,
    uRim: SHARED.uRim,
    uAccent: SHARED.uAccent,
    uRoomAccent: SHARED.uRoomAccent,
    uRoomBg: SHARED.uRoomBg,
    uFogColor: SHARED.uFogColor,
    uFogNear: SHARED.uFogNear,
    uFogFar: SHARED.uFogFar,
    uOpacity: { value: src.opacity ?? 1 },
    uSeed: { value: seed },
  };
  if (hasMap) uniforms.uMap = { value: src.map };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: PROP_VERT,
    fragmentShader: PROP_FRAG,
    defines: {
      ...(hasVColor ? { USE_VCOLOR: 1 } : {}),
      ...(hasMap ? { USE_PROP_MAP: 1 } : {}),
    },
    side: src.side ?? THREE.FrontSide,
    transparent: !!src.transparent,
    depthWrite: src.depthWrite !== false,
    alphaTest: src.alphaTest || 0,
    vertexColors: hasVColor,
  });
  mat.userData = { prop: true, from: src.name || 'prop' };
  return mat;
}

/** Replace every opaque prop material under root with the shared style-aware shader. */
function stylizeProp(root, seed = 0.5) {
  if (!root || !root.traverse) return 0;
  let count = 0;
  const cache = new Map();
  root.traverse((obj) => {
    if (!obj.isMesh || obj.userData.isShadow) return;
    if (!obj.material) return;
    const convert = (m) => {
      if (!m || m.isShaderMaterial) return m;
      if (m.userData && m.userData.prop) return m;
      if (m.userData && m.userData.isShadow) return m;
      // CRT screens / emissive panels keep working through the same shader.
      const key = m.uuid || m;
      if (!cache.has(key)) cache.set(key, makePropMaterial(m, seed + count * 0.137));
      count++;
      return cache.get(key);
    };
    if (Array.isArray(obj.material)) obj.material = obj.material.map(convert);
    else obj.material = convert(obj.material);
  });
  return count;
}

/* =====================================================================
   COLOUR SYNC + STYLE ENVIRONMENT
   ===================================================================== */

const buildColorMap = RC.buildColorMap;

function setPattern(index) {
  SHARED.uPattern.value = Math.max(0, Math.min(PATTERNS.length - 1, Math.round(Number(index) || 0)));
}

function applyLook({ styleIndex, paletteIndex, tone, env = false }) {
  const style = SHADER_MODES[styleIndex] || SHADER_MODES[1];
  const pal = PALETTES[paletteIndex] || PALETTES[0];
  SHARED.uStyle.value = styleIndex;
  const colors = buildColorMap(style.id, pal, tone);
  const id = style.id;

  for (const mat of fillMats) {
    const slot = mat.userData.slot;
    const pair = colors[slot] || [pal.a, pal.m];
    mat.uniforms.uBase.value.set(pair[0]);
    mat.uniforms.uShade.value.set(pair[1]);
    if (mat.uniforms.uMatrix) {
      mat.uniforms.uMatrix.value = slot === 'body' && tone.matrix ? 1 : 0;
    }
    if (mat.uniforms.uPatMask) {
      mat.uniforms.uPatMask.value = slot === 'ink' && !mat.uniforms.uUnlit.value ? 1 : 0;
    }
    if (slot === 'body') {
      mat.uniforms.uAccent.value.set(
        id === 'blueprint' ? '#b9f8ff'
          : id === 'crt' ? '#52ffb0'
            : id === 'graphite' ? '#d8cfc0'
              : id === 'plushie' ? '#ffe1ec'
                : tone.dark ? pal.a : tone.ink
      );
    }
  }

  // Outline and seam colours per look.
  let olLight, olDark, olSignal;
  if (id === 'clay') {
    olLight = pal.a; olDark = pal.g; olSignal = pal.r;
  } else if (id === 'plushie') {
    olLight = '#ffeeda'; olDark = '#4a2f44'; olSignal = '#ff5a9a';
  } else if (id === 'psx') {
    olLight = '#e9e6ff'; olDark = '#0b0d24'; olSignal = '#ff4f9a';
  } else if (id === 'cozy') {
    olLight = '#fff0d8'; olDark = '#3a2418'; olSignal = '#ff8a5c';
  } else if (id === 'paper') {
    olLight = '#f6eedf'; olDark = '#1a181d'; olSignal = '#ff2740';
  } else if (id === 'halftone') {
    olLight = '#fff7ec'; olDark = '#101014'; olSignal = '#ff1e38';
  } else if (id === 'graphite') {
    olLight = '#efe9dc'; olDark = '#2b2722'; olSignal = '#a84336';
  } else if (id === 'blueprint') {
    olLight = '#e3fdff'; olDark = '#78e8ff'; olSignal = '#ff7592';
  } else {
    olLight = '#d8ffbf'; olDark = '#1cff86'; olSignal = '#ff4c63';
  }
  for (const mat of outlineMats) {
    const slot = mat.userData.slot;
    mat.uniforms.uColor.value.set(slot === 'outlineLight' ? olLight : slot === 'outlineDark' ? olDark : olSignal);
    const bw = mat.userData.baseWidth || 0.036;
    const wMul = id === 'plushie' ? 1.55 : id === 'psx' ? 1.25 : id === 'halftone' ? 1.7 : id === 'graphite' ? 0.9 : id === 'cozy' ? 1.1 : 1.0;
    mat.uniforms.uWidth.value = bw * wMul;
  }

  // Hero outline: silver-to-ice gradient on the big silhouette, dark slate on white limbs.
  for (const mat of heroOutlineMats) {
    const slot = mat.userData.slot;
    const bw = mat.userData.baseWidth || 0.049;
    let wMul = 1.0;
    if (id === 'plushie') wMul = 1.15;
    else if (id === 'psx') wMul = 1.05;
    else if (id === 'cozy') wMul = 1.06;
    else if (id === 'halftone') wMul = 1.35;
    else if (id === 'graphite') wMul = 0.9;
    else if (id === 'blueprint') wMul = 1.06;
    else if (id === 'crt') wMul = 0.96;
    mat.uniforms.uWidth.value = bw * wMul;

    if (slot === 'heroOutW') {
      let upper = pal.a;
      let lower = mixHex(pal.a, pal.s, 0.30);
      if (id === 'blueprint') { upper = '#e3fdff'; lower = '#8be8ff'; }
      else if (id === 'crt') { upper = '#d8ffbf'; lower = '#9fffc4'; }
      else if (id === 'plushie') { upper = mixHex(pal.a, '#ffffff', 0.35); lower = mixHex(pal.s, '#ffc0d8', 0.55); }
      else if (id === 'psx') { upper = '#f2f0ff'; lower = '#7fe7ff'; }
      else if (id === 'cozy') { upper = '#fff6e4'; lower = '#ffc583'; }
      else if (id === 'halftone') { upper = '#fff8ee'; lower = '#ffd0c0'; }
      else if (id === 'graphite') { upper = '#f3eee3'; lower = '#cfc6b5'; }
      else if (id === 'paper') { upper = mixHex(pal.a, '#fff7e8', 0.4); lower = mixHex(pal.a, pal.s, 0.12); }
      mat.uniforms.uUpper.value.set(upper);
      mat.uniforms.uLower.value.set(lower);
    } else {
      let col = '#1b1e26';
      if (id === 'blueprint') col = '#124b63';
      else if (id === 'crt') col = '#0a2214';
      else if (id === 'plushie') col = '#44293e';
      else if (id === 'psx') col = '#0b0d24';
      else if (id === 'cozy') col = '#3a2418';
      else if (id === 'halftone') col = '#101014';
      else if (id === 'graphite') col = '#2b2722';
      else if (id === 'paper') col = '#14151b';
      mat.uniforms.uUpper.value.set(col);
      mat.uniforms.uLower.value.set(col);
    }
  }
  MAT.heroWire.color.set(
    id === 'blueprint' ? '#c8fbff'
      : id === 'crt' ? '#b8ffd0'
        : id === 'plushie' ? mixHex(pal.a, '#ffd6e8', 0.5)
          : id === 'graphite' ? '#efe9dc'
            : id === 'cozy' ? '#ffe8c6'
              : pal.a
  );
  MAT.heroWire.opacity = id === 'clay' ? 0.92 : id === 'plushie' ? 0.46 : 0.55;

  MAT.lineAccent.color.set(id === 'blueprint' ? '#c8fbff' : id === 'crt' ? '#9dffc5' : id === 'graphite' ? '#3a352f' : pal.a);
  MAT.lineSignal.color.set(id === 'blueprint' ? '#ff7a96' : id === 'graphite' ? '#a84336' : pal.r);
  MAT.wireSignal.color.set(id === 'blueprint' ? '#73e8ff' : id === 'graphite' ? '#6b645a' : pal.s);
  MAT.wireRed.color.set(id === 'blueprint' ? '#ff7a96' : id === 'graphite' ? '#a84336' : pal.r);

  SHARED.uRim.value.set(
    id === 'blueprint' ? '#c8fbff'
      : id === 'crt' ? '#9dffc5'
        : id === 'plushie' ? '#fff0f4'
          : id === 'cozy' ? '#ffe4bd'
            : id === 'graphite' ? '#f3eee3'
              : pal.a
  );
  SHARED.uAccent.value.set(
    id === 'blueprint' ? '#7fe9ff'
      : id === 'crt' ? '#3dff9a'
        : id === 'graphite' ? '#8a8172'
          : id === 'plushie' ? '#ffb7d5'
            : pal.s
  );

  return { style, pal, colors };
}

function updateShaderTime(t) {
  SHARED.uTime.value = t;
}

function envTint(styleId) {
  switch (styleId) {
    case 'plushie': return { tint: '#fff0f4', ambient: 1.05, key: 1.0, fogNear: 7.5, fogFar: 26, exposure: 1.0 };
    case 'psx': return { tint: '#fff2e0', ambient: 0.9, key: 1.1, fogNear: 6.5, fogFar: 23, exposure: 1.0 };
    case 'cozy': return { tint: '#ffd9a6', ambient: 1.0, key: 1.05, fogNear: 7.0, fogFar: 25, exposure: 1.0 };
    case 'blueprint': return { tint: '#0b6f9a', ambient: 0.55, key: 0.8, fogNear: 7, fogFar: 22, exposure: 1.0 };
    case 'crt': return { tint: '#2aff8a', ambient: 0.5, key: 0.9, fogNear: 7, fogFar: 24, exposure: 1.0 };
    case 'graphite': return { tint: '#d8d2c6', ambient: 0.95, key: 1.0, fogNear: 7, fogFar: 25, exposure: 1.0 };
    case 'paper': return { tint: '#fff4df', ambient: 0.95, key: 1.15, fogNear: 8, fogFar: 28, exposure: 1.0 };
    case 'halftone': return { tint: '#fff1e6', ambient: 1.1, key: 1.45, fogNear: 8, fogFar: 30, exposure: 1.0 };
    default: return { tint: '#ffe9d2', ambient: 0.8, key: 1.2, fogNear: 8, fogFar: 27, exposure: 1.0 };
  }
}

/** Full-room palette + atmosphere for a shader. Keeps each room recognisable while the filter does its work. */
function styleRoom(room, styleId) {
  if (!room) return null;
  switch (styleId) {
    case 'plushie':
      return {
        bg: mixHex(room.bg, '#2a1a2c', 0.36), bg2: mixHex(room.bg2, '#4a2d47', 0.36), floor: mixHex(room.floor, '#7a5870', 0.34),
        grid: mixHex(room.grid, '#ffc9df', 0.38), accent: mixHex(room.accent, '#ff9fc9', 0.35), ink: '#fff2f7', muted: mixHex(room.muted, '#ffd7e5', 0.3),
        fog: mixHex(room.bg2, '#4a2d47', 0.42), posterTint: '#ffe9f0', paper: '#fff4f8',
      };
    case 'psx':
      return {
        bg: mixHex(room.bg, '#07081a', 0.45), bg2: mixHex(room.bg2, '#1b1f4a', 0.45), floor: mixHex(room.floor, '#2a2f5e', 0.4),
        grid: mixHex(room.grid, '#7f8cff', 0.42), accent: room.accent, ink: '#f2f0ff', muted: mixHex(room.muted, '#9b9fff', 0.25),
        fog: mixHex(room.bg2, '#141637', 0.55), posterTint: '#d8dcff', paper: '#f2f0ff',
      };
    case 'cozy':
      return {
        bg: mixHex(room.bg, '#2a190e', 0.32), bg2: mixHex(room.bg2, '#4a2e18', 0.36), floor: mixHex(room.floor, '#6e4a2a', 0.36),
        grid: mixHex(room.grid, '#ffc27a', 0.4), accent: mixHex(room.accent, '#ffb35c', 0.38), ink: '#fff2dc', muted: mixHex(room.muted, '#f0c495', 0.3),
        fog: mixHex(room.bg2, '#4a2d18', 0.48), posterTint: '#ffe8c8', paper: '#fff0d6',
      };
    case 'paper':
      return {
        bg: mixHex(room.bg, '#221b16', 0.25), bg2: mixHex(room.bg2, '#4a3a2c', 0.3), floor: mixHex(room.floor, '#6a5440', 0.25),
        grid: mixHex(room.grid, '#fff0d8', 0.25), accent: room.accent, ink: '#fff6e6', muted: mixHex(room.muted, '#f4ddbc', 0.25),
        fog: mixHex(room.bg2, '#4a3828', 0.3), posterTint: '#fff4e2', paper: '#f6ecd8',
      };
    case 'halftone':
      return {
        bg: mixHex(room.bg, '#1a0f12', 0.3), bg2: mixHex(room.bg2, '#3a1f1a', 0.35), floor: mixHex(room.floor, '#7b4b3a', 0.28),
        grid: room.grid, accent: mixHex(room.accent, '#ff5a3c', 0.3), ink: '#fff6e9', muted: mixHex(room.muted, '#ffb38f', 0.2),
        fog: mixHex(room.bg2, '#3a1f1a', 0.35), posterTint: '#fff0dc', paper: '#f8ead6',
      };
    case 'graphite':
      return {
        bg: mixHex(room.bg, '#cdc5b6', 0.88), bg2: mixHex(room.bg2, '#9f9788', 0.86), floor: mixHex(room.floor, '#b9b09f', 0.84),
        grid: mixHex(room.grid, '#5e574c', 0.7), accent: mixHex(room.accent, '#6d6558', 0.72), ink: '#2b2722', muted: '#6f685c',
        fog: '#d5cdbf', posterTint: '#efe7d8', paper: '#e6dfd1',
      };
    case 'blueprint':
      return {
        bg: '#052d44', bg2: '#0a4464', floor: '#0a3d59', grid: '#69e6ff', accent: '#9af2ff', ink: '#e3fdff', muted: '#8ed2e2',
        fog: '#073a55', posterTint: '#a9ecff', paper: '#e3fdff',
      };
    case 'crt':
      return {
        bg: '#020906', bg2: '#041a10', floor: '#062215', grid: '#1cff86', accent: '#2aff8a', ink: '#d8ffbf', muted: '#5fbf8c',
        fog: '#03140c', posterTint: '#c8ffc0', paper: '#d8ffbf',
      };
    default:
      return {
        bg: room.bg, bg2: room.bg2, floor: room.floor, grid: room.grid, accent: room.accent, ink: room.ink, muted: room.muted,
        fog: room.bg2, posterTint: '#ffffff', paper: room.ink,
      };
  }
}

/* ===== face.js ===== */
// FPE-style paper-doll face painted to a transparent canvas texture.
// Logical drawing space is 256 x 192, canvas backing store is 512 x 384.

const EYE_STYLES = RC.PART_ITEMS.eyes;
const MOUTH_STYLES = RC.PART_ITEMS.mouth;

const EYE_Y = 88;
const EYE_DX = 60;
const EYE_X = 128;

function paletteFor(tone, palette) {
  // v6.0.3 V5 hero face colours: luminous palette-white ink over the dark stage,
  // palette ground for the black pupil and liner, crimson for cheeks and blush.
  return {
    outline: palette.a,
    white: palette.a,
    pupil: palette.g,
    glow: palette.a,
    blush: palette.r,
    cheek: palette.r,
    mouthFill: palette.g,
    tear: '#6fd4ff',
  };
}

function ellipsePath(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function stroke(ctx, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function fill(ctx, color) {
  ctx.fillStyle = color;
  ctx.fill();
}

function hashBlush(ctx, cx, cy, color, w = 28, h = 14) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.82;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const n = 4;
  for (let i = 0; i < n; i++) {
    const x = cx - w / 2 + (i / (n - 1)) * w;
    ctx.beginPath();
    ctx.moveTo(x - 2, cy + h / 2);
    ctx.lineTo(x + 4, cy - h / 2);
    ctx.stroke();
  }
  ctx.restore();
}

function ovalBlush(ctx, cx, cy, color, rx = 22, ry = 10) {
  ctx.save();
  ellipsePath(ctx, cx, cy, rx, ry);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.2;
  ctx.fill();
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * 7 - 5, cy + 13);
    ctx.lineTo(cx + i * 7 + 4, cy - 13);
    ctx.stroke();
  }
  ctx.restore();
}

function sparkle(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.28;
    const px = Math.cos(a) * rr;
    const py = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function starShape(ctx, cx, cy, outer, inner, points = 5, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = rot + (i / (points * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? outer : inner;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function heartShape(ctx, cx, cy, s) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.85);
  ctx.bezierCurveTo(cx - s * 1.35, cy - s * 0.05, cx - s * 0.72, cy - s * 1.0, cx, cy - s * 0.34);
  ctx.bezierCurveTo(cx + s * 0.72, cy - s * 1.0, cx + s * 1.35, cy - s * 0.05, cx, cy + s * 0.85);
  ctx.closePath();
}

/* ---------------------------------------------------------------------
   Style-guide eye parts: plain white eye, solid black pupil, and a heavy
   upper-outer eyeliner mass. No iris rings or gradient over-building.
   --------------------------------------------------------------------- */

// Solid black pupil with one tiny white glint. Everything behind it stays
// the plain eye white.
function pupilOval(ctx, x, y, rx, ry, col, glint = true) {
  ellipsePath(ctx, x, y, rx, ry);
  fill(ctx, col.pupil);
  if (glint) {
    ctx.save();
    ctx.fillStyle = col.glow;
    ctx.beginPath();
    ctx.ellipse(x - rx * 0.32, y - ry * 0.38, rx * 0.27, ry * 0.22, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// Thick liner across the top rim, swelling down the outer side. Call inside
// the clipped eye white so it hugs the existing eye silhouette.
function eyelinerWedge(ctx, ex, s, hw, top, depth, col) {
  ctx.save();
  ctx.fillStyle = col.pupil;
  ctx.beginPath();
  ctx.moveTo(ex - s * (hw + 8), top - 8);
  ctx.lineTo(ex + s * (hw + 8), top - 8);
  ctx.lineTo(ex + s * (hw + 8), top + depth);
  ctx.quadraticCurveTo(ex + s * hw * 0.42, top + depth * 0.78, ex + s * 4, top + depth * 0.56);
  ctx.quadraticCurveTo(ex - s * hw * 0.5, top + depth * 0.36, ex - s * (hw + 8), top + depth * 0.32);
  ctx.closePath();
  ctx.fill();
  // Pointed outer-corner sweep.
  ctx.beginPath();
  ctx.moveTo(ex + s * (hw + 8), top + depth);
  ctx.lineTo(ex + s * (hw - 6), top + depth * 0.86);
  ctx.lineTo(ex + s * (hw + 8), top + depth * 0.46);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Tapered black liner wings sweeping up and out from the outer corner.
function outerLashes(ctx, ex, s, edgeX, top, col, scale = 1) {
  ctx.save();
  ctx.strokeStyle = col.pupil;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 7.6 * scale;
  ctx.beginPath();
  ctx.moveTo(edgeX - s * 3 * scale, top + 4);
  ctx.quadraticCurveTo(edgeX + s * 9 * scale, top - 2, edgeX + s * 22 * scale, top - 13);
  ctx.stroke();
  ctx.lineWidth = 5 * scale;
  ctx.beginPath();
  ctx.moveTo(edgeX - s * 2 * scale, top + 10);
  ctx.quadraticCurveTo(edgeX + s * 9 * scale, top + 8, edgeX + s * 20 * scale, top);
  ctx.stroke();
  ctx.lineWidth = 3.4 * scale;
  ctx.beginPath();
  ctx.moveTo(edgeX - s * 6 * scale, top + 16);
  ctx.quadraticCurveTo(edgeX + s * 4 * scale, top + 15, edgeX + s * 14 * scale, top + 9);
  ctx.stroke();
  ctx.restore();
}

// Reusable half-moon eye (travieso / enamorado / verguenza / star).
function halfMoon(ctx, ex, ey, col, opts = {}) {
  const s = opts.side || 1;
  const hw = 42 * (opts.hw || 1);
  const top = 76 + (opts.top || 0);
  const bot = 132 + (opts.bottom || 0);
  const rot = opts.rot || 0;
  const ir = opts.iris || 1;
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(rot);
  ctx.translate(-ex, -ey);

  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(ex - hw, top);
    ctx.lineTo(ex + hw, top);
    ctx.quadraticCurveTo(ex + hw * 0.76, bot, ex, bot);
    ctx.quadraticCurveTo(ex - hw * 0.76, bot, ex - hw, top);
    ctx.closePath();
  };
  shape();
  fill(ctx, col.white);
  ctx.save();
  shape();
  ctx.clip();
  if (opts.heart) {
    // Plain black heart pupil on the white eye.
    heartShape(ctx, ex + (opts.lookX || 0), ey + 8 + (opts.lookY || 0), 21 * ir);
    fill(ctx, col.pupil);
    ctx.save();
    ctx.fillStyle = col.glow;
    ctx.beginPath();
    ctx.ellipse(ex + (opts.lookX || 0) - 8 * ir, ey - 1 + (opts.lookY || 0), 4.2 * ir, 3.2 * ir, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    const ix = ex + (opts.lookX || 0) + s * (opts.irisX || 0);
    const iy = ey + 7 + (opts.lookY || 0) - 2 * ir;
    pupilOval(ctx, ix, iy, 15.5 * ir, 20.5 * ir, col, !opts.flatPupil);
  }
  eyelinerWedge(ctx, ex, s, hw, top, opts.linerDepth ?? 22, col);
  ctx.restore();
  shape();
  stroke(ctx, col.pupil, 11);

  // Outer liner lashes, no eyebrows.
  outerLashes(ctx, ex, s, ex + s * hw, top, col, opts.lashScale ?? 1);
  ctx.restore();
}

function drawNormal(ctx, col) {
  // Style-guide CALM face: the original large V5 half-moon eyes stay. Inside
  // each is a plain white field, one solid black pupil, and a heavy eyeliner
  // mass across the top rim that swells down the outer corner.
  const cA = col.white;
  const cG = col.pupil;
  const cR = col.blush;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const ex = s < 0 ? 66 : 190;
    const hw = 44;
    const top = 74;
    const shape = () => {
      ctx.beginPath();
      ctx.moveTo(ex - hw, top);
      ctx.lineTo(ex + hw, top);
      ctx.quadraticCurveTo(ex + s * 16, 168, ex - hw, top);
      ctx.closePath();
    };
    shape();
    ctx.fillStyle = cA;
    ctx.fill();
    ctx.strokeStyle = cG;
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.save();
    shape();
    ctx.clip();
    // Plain white eye + solid black pupil near the centre.
    pupilOval(ctx, ex - s * 1, 101, 11.5, 14.5, col, true);
    // Eyeliner: thick on top and the outer corner, thin at the inner corner.
    eyelinerWedge(ctx, ex, s, hw, top, 20, col);
    ctx.restore();
    // Black outer liner wings, matching the eyeliner.
    ctx.strokeStyle = cG;
    ctx.lineWidth = 8.2;
    ctx.beginPath();
    ctx.moveTo(ex + s * 41, 80);
    ctx.quadraticCurveTo(ex + s * 53, 73, ex + s * 66, 59);
    ctx.stroke();
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(ex + s * 45, 87);
    ctx.quadraticCurveTo(ex + s * 55, 83, ex + s * 66, 75);
    ctx.stroke();
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(ex + s * 43, 94);
    ctx.quadraticCurveTo(ex + s * 50, 94, ex + s * 58, 89);
    ctx.stroke();
  }
  // Soft double cheek dash: keeps the crimson V5 mark and adds a moe blush tick.
  ctx.fillStyle = cR;
  ctx.fillRect(28, 134, 18, 5);
  ctx.fillRect(210, 134, 18, 5);
  ctx.globalAlpha = 0.65;
  ctx.fillRect(34, 143, 11, 4);
  ctx.fillRect(211, 143, 11, 4);
  ctx.restore();
}

function drawFeliz(ctx, col) {
  for (const s of [-1, 1]) {
    const ex = EYE_X + s * EYE_DX;
    // Closed happy eye: white crescent with a full black outline.
    ctx.beginPath();
    ctx.moveTo(ex - 40, 106);
    ctx.quadraticCurveTo(ex, 40, ex + 40, 106);
    ctx.quadraticCurveTo(ex, 66, ex - 40, 106);
    ctx.closePath();
    fill(ctx, col.white);
    stroke(ctx, col.pupil, 6);
    ctx.beginPath();
    ctx.moveTo(ex - 26, 112);
    ctx.quadraticCurveTo(ex, 124, ex + 26, 112);
    stroke(ctx, col.outline, 6);
    outerLashes(ctx, ex, s, ex + s * 34, 80, col, 0.8);
  }
  ovalBlush(ctx, 38, 132, col.blush, 26, 13);
  ovalBlush(ctx, 218, 132, col.blush, 26, 13);
  sparkle(ctx, 24, 76, 11, col.blush);
  sparkle(ctx, 236, 68, 9, col.blush);
  sparkle(ctx, 110, 50, 6, col.blush);
}

function drawEnojado(ctx, col) {
  for (const s of [-1, 1]) {
    const ex = EYE_X + s * EYE_DX;
    const outerX = ex + s * 44;
    const innerX = ex - s * 42;
    const shape = () => {
      ctx.beginPath();
      ctx.moveTo(outerX, 70);
      ctx.lineTo(innerX, 93);
      ctx.quadraticCurveTo(ex - s * 6, 142, ex + s * 18, 139);
      ctx.quadraticCurveTo(ex + s * 42, 128, outerX, 70);
      ctx.closePath();
    };
    shape();
    fill(ctx, col.white);
    ctx.save();
    shape();
    ctx.clip();
    pupilOval(ctx, ex - s * 4, 107, 13.5, 19, col, true);
    eyelinerWedge(ctx, ex, s, 44, 76, 25, col);
    ctx.restore();
    shape();
    stroke(ctx, col.pupil, 11);
    // Sharp top lid: black top line.
    ctx.beginPath();
    ctx.moveTo(outerX, 64);
    ctx.lineTo(innerX, 90);
    stroke(ctx, col.pupil, 12);
    outerLashes(ctx, ex, s, outerX, 74, col, 0.88);
  }
  hashBlush(ctx, 38, 133, col.blush, 24, 12);
  hashBlush(ctx, 218, 133, col.blush, 24, 12);
  // Anger vein.
  ctx.save();
  ctx.translate(222, 38);
  ctx.scale(0.8, 0.8);
  const a = col.blush;
  ctx.beginPath();
  ctx.moveTo(-12, -6); ctx.quadraticCurveTo(-3, -3, -6, -12);
  ctx.moveTo(6, -12); ctx.quadraticCurveTo(3, -3, 12, -6);
  ctx.moveTo(12, 6); ctx.quadraticCurveTo(3, 3, 6, 12);
  ctx.moveTo(-6, 12); ctx.quadraticCurveTo(-3, 3, -12, 6);
  stroke(ctx, a, 6);
  ctx.restore();
}

function drawTriste(ctx, col) {
  for (const s of [-1, 1]) {
    const ex = EYE_X + s * EYE_DX;
    const outerX = ex + s * 42;
    const innerX = ex - s * 42;
    const shape = () => {
      ctx.beginPath();
      ctx.moveTo(outerX, 92);
      ctx.lineTo(innerX, 78);
      ctx.quadraticCurveTo(ex + s * 8, 144, ex + s * 26, 136);
      ctx.quadraticCurveTo(ex + s * 46, 122, outerX, 92);
      ctx.closePath();
    };
    shape();
    fill(ctx, col.white);
    ctx.save();
    shape();
    ctx.clip();
    pupilOval(ctx, ex + (s < 0 ? 8 : -8), 105, 13.5, 19, col, true);
    eyelinerWedge(ctx, ex, s, 42, 82, 25, col);
    ctx.restore();
    shape();
    stroke(ctx, col.pupil, 11);
    ctx.beginPath();
    ctx.moveTo(outerX, 88);
    ctx.lineTo(innerX, 74);
    stroke(ctx, col.pupil, 11);
    outerLashes(ctx, ex, s, outerX, 88, col, 0.82);
    // Tear at outer corner.
    const tx = outerX + s * 4;
    ctx.beginPath();
    ctx.moveTo(tx, 112);
    ctx.quadraticCurveTo(tx + s * 14, 133, tx + s * 5, 140);
    ctx.quadraticCurveTo(tx - s * 8, 136, tx, 112);
    ctx.closePath();
    fill(ctx, col.tear);
    ctx.beginPath();
    ctx.moveTo(tx, 112);
    ctx.quadraticCurveTo(tx + s * 14, 133, tx + s * 5, 140);
    ctx.quadraticCurveTo(tx - s * 8, 136, tx, 112);
    stroke(ctx, col.outline, 4);
  }
  hashBlush(ctx, 38, 136, col.blush, 24, 11);
  hashBlush(ctx, 218, 136, col.blush, 24, 11);
}

function drawAsustado(ctx, col) {
  for (const s of [-1, 1]) {
    const ex = EYE_X + s * EYE_DX;
    const ey = 90;
    ellipsePath(ctx, ex, ey, 37, 42);
    fill(ctx, col.white);
    ctx.save();
    ellipsePath(ctx, ex, ey, 37, 42);
    ctx.clip();
    pupilOval(ctx, ex + s * 3, ey + 2, 13, 16, col, true);
    eyelinerWedge(ctx, ex, s, 37, ey - 38, 13, col);
    ctx.restore();
    ellipsePath(ctx, ex, ey, 37, 42);
    stroke(ctx, col.pupil, 11);
    outerLashes(ctx, ex, s, ex + s * 34, 76, col, 0.78);
    // Under-eye stress lines.
    for (const k of [-1, 0, 1]) {
      ctx.beginPath();
      ctx.moveTo(ex + k * 12, 142);
      ctx.lineTo(ex + k * 17, 151);
      stroke(ctx, col.outline, 5);
    }
  }
  // Sweat bead at the temple.
  ctx.beginPath();
  ctx.moveTo(232, 58);
  ctx.quadraticCurveTo(248, 82, 238, 90);
  ctx.quadraticCurveTo(223, 86, 232, 58);
  ctx.closePath();
  fill(ctx, col.tear);
  stroke(ctx, col.outline, 5);
  hashBlush(ctx, 38, 136, col.blush, 22, 10);
  hashBlush(ctx, 218, 136, col.blush, 22, 10);
}

function drawSomnoliento(ctx, col) {
  for (const s of [-1, 1]) {
    const ex = EYE_X + s * EYE_DX;
    const shape = () => {
      ctx.beginPath();
      ctx.moveTo(ex - 40, 98);
      ctx.lineTo(ex + 40, 96);
      ctx.quadraticCurveTo(ex + 30, 130, ex, 131);
      ctx.quadraticCurveTo(ex - 30, 130, ex - 40, 98);
      ctx.closePath();
    };
    shape();
    fill(ctx, col.white);
    ctx.save();
    shape();
    ctx.clip();
    pupilOval(ctx, ex + (s < 0 ? 5 : -5), 113, 13, 16, col, true);
    eyelinerWedge(ctx, ex, s, 40, 96, 13, col);
    ctx.restore();
    shape();
    stroke(ctx, col.pupil, 11);
    // Black top lid line.
    ctx.beginPath();
    ctx.moveTo(ex - 40, 98);
    ctx.lineTo(ex + 40, 96);
    stroke(ctx, col.pupil, 12);
    // Under-eye bag.
    ctx.beginPath();
    ctx.moveTo(ex - 28, 140);
    ctx.quadraticCurveTo(ex, 147, ex + 28, 138);
    stroke(ctx, col.outline, 5);
    outerLashes(ctx, ex, s, ex + s * 40, 98, col, 0.9);
  }
  hashBlush(ctx, 38, 132, col.blush, 22, 10);
  hashBlush(ctx, 218, 132, col.blush, 22, 10);
}

function drawMareado(ctx, col) {
  for (const s of [-1, 1]) {
    const ex = EYE_X + s * EYE_DX;
    ctx.beginPath();
    for (let i = 0; i <= 180; i++) {
      const a = (i / 180) * Math.PI * 4.7;
      const r = 2 + a * 2.35;
      const x = ex + Math.cos(a) * r * 0.92;
      const y = 90 + Math.sin(a) * r * 0.82;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    stroke(ctx, col.outline, 10);
    // little outer orbit ticks
    ctx.beginPath();
    ctx.moveTo(ex - 44, 62);
    ctx.lineTo(ex - 35, 52);
    ctx.moveTo(ex + 44, 62);
    ctx.lineTo(ex + 35, 52);
    stroke(ctx, col.outline, 6);
    outerLashes(ctx, ex, s, ex + s * 30, 76, col, 0.68);
  }
  ovalBlush(ctx, 38, 136, col.blush, 22, 11);
  ovalBlush(ctx, 218, 136, col.blush, 22, 11);
}

function drawTravieso(ctx, col) {
  halfMoon(ctx, EYE_X - EYE_DX, EYE_Y, col, { side: -1, lookX: 6, iris: 0.98, brow: false });
  halfMoon(ctx, EYE_X + EYE_DX, EYE_Y + 6, col, {
    side: 1,
    hw: 0.94,
    top: 10,
    bottom: -10,
    rot: 0.12,
    lookX: -7,
    iris: 0.94,
    brow: false,
    linerDepth: 15,
  });
  hashBlush(ctx, 36, 132, col.blush, 24, 11);
  hashBlush(ctx, 220, 136, col.blush, 24, 11);
  sparkle(ctx, 236, 52, 7, col.blush);
}

function drawEnamorado(ctx, col) {
  for (const s of [-1, 1]) {
    halfMoon(ctx, EYE_X + s * EYE_DX, EYE_Y - 2, col, {
      side: s,
      hw: 1.04,
      top: 2,
      bottom: 2,
      heart: true,
      iris: 1.06,
      brow: false,
      linerDepth: 13,
    });
  }
  ovalBlush(ctx, 36, 136, col.blush, 26, 13);
  ovalBlush(ctx, 220, 136, col.blush, 26, 13);
  sparkle(ctx, 28, 66, 10, col.blush);
  sparkle(ctx, 232, 72, 8, col.blush);
  heartShape(ctx, 112, 48, 5);
  fill(ctx, col.blush);
  heartShape(ctx, 146, 42, 4);
  fill(ctx, col.blush);
}

function drawVerguenza(ctx, col) {
  for (const s of [-1, 1]) {
    const ex = EYE_X + s * EYE_DX;
    halfMoon(ctx, ex, EYE_Y + 5, col, {
      side: s,
      hw: 0.84,
      top: 4,
      bottom: -8,
      lookX: s * -7,
      lookY: 5,
      iris: 0.9,
      rot: s * 0.06,
      brow: false,
      linerDepth: 16,
    });
  }
  ovalBlush(ctx, 36, 136, col.blush, 30, 15);
  ovalBlush(ctx, 220, 136, col.blush, 30, 15);
  // Little blush hatch across the nose bridge.
  ctx.save();
  ctx.strokeStyle = col.blush;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(128 + i * 9 - 3, 136);
    ctx.lineTo(128 + i * 9 + 3, 126);
    ctx.stroke();
  }
  ctx.restore();
  // Sweat bead.
  ctx.beginPath();
  ctx.moveTo(234, 64);
  ctx.quadraticCurveTo(246, 82, 238, 88);
  ctx.quadraticCurveTo(226, 84, 234, 64);
  ctx.closePath();
  fill(ctx, col.tear);
  stroke(ctx, col.outline, 4);
}

function drawStar(ctx, col) {
  for (const s of [-1, 1]) {
    const ex = EYE_X + s * EYE_DX;
    halfMoon(ctx, ex, EYE_Y, col, { side: s, hw: 1.02, iris: 1.1, linerDepth: 20 });
    // Cut-paper star glint sits inside the black pupil.
    ctx.save();
    ctx.translate(ex + (s < 0 ? -6 : 4), 91);
    ctx.rotate(s * 0.15);
    starShape(ctx, 0, 0, 12, 4.4, 4, -Math.PI / 2);
    fill(ctx, col.glow);
    ctx.restore();
  }
  hashBlush(ctx, 36, 132, col.blush, 24, 11);
  hashBlush(ctx, 220, 132, col.blush, 24, 11);
  sparkle(ctx, 22, 62, 8, col.blush);
  sparkle(ctx, 238, 54, 10, col.blush);
}

function drawBlink(ctx, col) {
  // ratrng v6.0.3 BLINK: thick curved closed eyes with an outer lash flick.
  ctx.save();
  ctx.strokeStyle = col.white;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const ex = s < 0 ? 66 : 190;
    // Closed eye: white crescent with a full black outline.
    ctx.beginPath();
    ctx.moveTo(ex - 42, 98);
    ctx.quadraticCurveTo(ex, 122, ex + 42, 98);
    ctx.quadraticCurveTo(ex, 96, ex - 42, 98);
    ctx.closePath();
    fill(ctx, col.white);
    stroke(ctx, col.pupil, 6);
    ctx.strokeStyle = col.pupil;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(ex + s * 40, 99);
    ctx.quadraticCurveTo(ex + s * 48, 96, ex + s * 54, 88);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(ex + s * 35, 106);
    ctx.lineTo(ex + s * 45, 102);
    ctx.stroke();
  }
  ctx.fillStyle = col.blush;
  ctx.fillRect(28, 136, 18, 5);
  ctx.fillRect(210, 136, 18, 5);
  ctx.restore();
}

function drawMouth(ctx, mouthId, col) {
  const cx = 128;
  const cy = 158;
  ctx.save();
  switch (mouthId) {
    case 'smile':
      ctx.beginPath();
      ctx.moveTo(104, 152);
      ctx.quadraticCurveTo(cx, 170, 152, 152);
      stroke(ctx, col.outline, 9);
      break;
    case 'fang': {
      ctx.beginPath();
      ctx.moveTo(102, 151);
      ctx.quadraticCurveTo(cx, 169, 154, 151);
      stroke(ctx, col.outline, 9);
      ctx.beginPath();
      ctx.moveTo(138, 162);
      ctx.lineTo(146, 162);
      ctx.lineTo(141, 174);
      ctx.closePath();
      fill(ctx, '#fffdf7');
      stroke(ctx, col.outline, 4.5);
      break;
    }
    case 'open': {
      ellipsePath(ctx, cx, cy + 1, 15, 14);
      fill(ctx, col.mouthFill);
      stroke(ctx, col.outline, 8);
      ctx.save();
      ellipsePath(ctx, cx, cy + 1, 15, 14);
      ctx.clip();
      ellipsePath(ctx, cx, cy + 13, 10, 7);
      fill(ctx, col.blush);
      ctx.restore();
      break;
    }
    case 'cat':
      ctx.beginPath();
      ctx.moveTo(98, 150);
      ctx.quadraticCurveTo(113, 166, cx, 151);
      ctx.quadraticCurveTo(143, 166, 158, 150);
      stroke(ctx, col.outline, 9);
      break;
    case 'wavy':
      ctx.beginPath();
      ctx.moveTo(102, 157);
      ctx.quadraticCurveTo(110, 147, 118, 157);
      ctx.quadraticCurveTo(126, 167, 134, 157);
      ctx.quadraticCurveTo(142, 147, 150, 157);
      stroke(ctx, col.outline, 8);
      break;
    case 'flat':
      ctx.beginPath();
      ctx.moveTo(108, 157);
      ctx.lineTo(148, 157);
      stroke(ctx, col.outline, 9);
      ctx.beginPath();
      ctx.moveTo(104, 151);
      ctx.lineTo(104, 163);
      ctx.moveTo(152, 151);
      ctx.lineTo(152, 163);
      stroke(ctx, col.outline, 5);
      break;
    case 'frown':
      ctx.beginPath();
      ctx.moveTo(104, 165);
      ctx.quadraticCurveTo(cx, 144, 152, 165);
      stroke(ctx, col.outline, 9);
      break;
    default:
      break;
  }
  ctx.restore();
}

function drawFace(canvas, opts) {
  const { eyes = 'normal', mouth = 'none', tone, palette, blink = false } = opts;
  const col = paletteFor(tone, palette);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Idle blink sheets over any open-eye expression except the closed / dizzy ones.
  const forceBlink = blink && !['blink', 'feliz', 'mareado', 'somnoliento'].includes(eyes);
  if (forceBlink) {
    drawBlink(ctx, col);
    drawMouth(ctx, mouth, col);
    return;
  }

  switch (eyes) {
    case 'feliz': drawFeliz(ctx, col); break;
    case 'enojado': drawEnojado(ctx, col); break;
    case 'triste': drawTriste(ctx, col); break;
    case 'asustado': drawAsustado(ctx, col); break;
    case 'somnoliento': drawSomnoliento(ctx, col); break;
    case 'mareado': drawMareado(ctx, col); break;
    case 'travieso': drawTravieso(ctx, col); break;
    case 'enamorado': drawEnamorado(ctx, col); break;
    case 'verguenza': drawVerguenza(ctx, col); break;
    case 'star': drawStar(ctx, col); break;
    case 'blink': drawBlink(ctx, col); break;
    default: drawNormal(ctx, col); break;
  }
  drawMouth(ctx, mouth, col);
}

/* ===== doll.js ===== */
// Part names, ids, defaults and limits all come from the shared character module.
const HAIR_STYLES = RC.PART_ITEMS.hair;
const TOP_STYLES = RC.PART_ITEMS.top;
const BOTTOM_STYLES = RC.PART_ITEMS.bottom;
const HAND_STYLES = RC.PART_ITEMS.hands;
const SHOE_STYLES = RC.PART_ITEMS.shoes;
const ACCESSORY_STYLES = RC.PART_ITEMS.accessory;
const POSE_STYLES = RC.POSE_STYLES;
const DEFAULT_CONFIG = RC.DEFAULT_CONFIG;

const PART_GROUPS = [
  { id: 'body', label: 'BODY TONE', items: BODY_TONES },
  { id: 'eyes', label: 'EYES / EXPRESSION', items: RC.PART_ITEMS.eyes },
  { id: 'mouth', label: 'MOUTH', items: RC.PART_ITEMS.mouth },
  { id: 'hair', label: 'HAIR', items: HAIR_STYLES },
  { id: 'top', label: 'TOP', items: TOP_STYLES },
  { id: 'bottom', label: 'BOTTOM', items: BOTTOM_STYLES },
  { id: 'hands', label: 'HANDS', items: HAND_STYLES },
  { id: 'shoes', label: 'SHOES', items: SHOE_STYLES },
  { id: 'accessory', label: 'ACCESSORY', items: ACCESSORY_STYLES },
];

// Body proportions. Every value is a multiplier around 1.
const PROPORTIONS = RC.PROPORTIONS;
const DEFAULT_PROPORTIONS = Object.fromEntries(PROPORTIONS.map((p) => [p.id, p.def]));

function clampProportion(id, value) {
  const lim = RC.PROP_LIMITS[id];
  if (!lim) return 1;
  const v = Number(value);
  if (!Number.isFinite(v)) return 1;
  const stepped = Math.round(v / lim[2]) * lim[2];
  return Number(Math.max(lim[0], Math.min(lim[1], stepped)).toFixed(3));
}

// Pose targets are absolute joint rotations. Shoulders rest at ±0.32 rad like
// the v6.0.3 V5 hero mascot.
const POSES = {
  // Silhouette-first stand: asymmetric shoulders, popped hip, tilted head.
  stand: {
    body: [0, 0.09, 0.042],
    torso: [0, -0.08, -0.05],
    head: [0.01, -0.05, 0.05],
    armL: [0.04, 0, -0.38],
    elbowL: [0, 0, 0.08],
    wristL: [0, 0, 0.05],
    armR: [-0.02, 0, 0.4],
    elbowR: [0, 0, -0.1],
    wristR: [0, 0, -0.05],
    legL: [-0.02, 0, -0.075],
    kneeL: [0.07, 0, 0],
    ankleL: [-0.03, 0, 0],
    legR: [0.04, 0, 0.155],
    kneeR: [0.18, 0, 0],
    ankleR: [-0.1, 0, 0],
  },
  // Hand-on-hip editorial pose: chin down, shoulder line long, hip out.
  look: {
    body: [0, -0.1, 0.04],
    torso: [0, 0.14, -0.055],
    head: [0.02, -0.26, 0.068],
    armL: [0.04, 0, -0.47],
    elbowL: [0.08, 0, 0.3],
    wristL: [0, 0, 0.08],
    armR: [-0.05, 0, 0.74],
    elbowR: [0, 0, 1.64],
    wristR: [0, 0, 0.15],
    legL: [-0.03, 0, -0.1],
    kneeL: [0.08, 0, 0],
    ankleL: [-0.05, 0, 0],
    legR: [0.05, 0, 0.2],
    kneeR: [0.26, 0, 0],
    ankleR: [-0.14, 0, 0],
  },
  wave: {
    body: [0, -0.04, 0],
    torso: [0, -0.1, -0.03],
    head: [0, 0.08, -0.07],
    armL: [0, 0, -0.34],
    elbowL: [0, 0, 0.08],
    wristL: [0, 0, 0],
    armR: [-0.28, 0, 2.02],
    elbowR: [0, 0, 0.68],
    wristR: [0, 0, 0.18],
    legL: [0, 0, -0.04],
    kneeL: [0, 0, 0],
    ankleL: [0, 0, 0],
    legR: [0, 0, 0.04],
    kneeR: [0, 0, 0],
    ankleR: [0, 0, 0],
  },
  peace: {
    body: [0, 0.08, 0.018],
    torso: [0, 0.12, 0.04],
    head: [0, -0.1, 0.08],
    armL: [-0.25, 0, -0.55],
    elbowL: [-0.62, 0, 1.35],
    wristL: [0, 0, 0],
    armR: [0, 0, 2.5],
    elbowR: [0, 0, 1.25],
    wristR: [0, 0, 0],
    legL: [-0.06, 0, -0.06],
    kneeL: [0.08, 0, 0],
    ankleL: [0, 0, 0],
    legR: [0.04, 0, 0.10],
    kneeR: [0.16, 0, 0],
    ankleR: [-0.1, 0, 0],
  },
  point: {
    body: [0, 0.1, 0.012],
    torso: [0, 0.15, 0],
    head: [0, 0.2, -0.04],
    armL: [0, 0, -0.32],
    elbowL: [0, 0, 0.09],
    wristL: [0, 0, 0],
    armR: [0, 0, 1.45],
    elbowR: [0, 0, -0.08],
    wristR: [0, 0, 0],
    legL: [0, 0, -0.04],
    kneeL: [0, 0, 0],
    ankleL: [0, 0, 0],
    legR: [0, 0, 0.06],
    kneeR: [0, 0, 0],
    ankleR: [0, 0, 0],
  },
  sass: {
    body: [0, -0.12, 0.032],
    torso: [0, -0.1, 0.08],
    head: [0, -0.14, -0.09],
    armL: [0, 0, -0.58],
    elbowL: [0, 0, 1.36],
    wristL: [0, 0, 0],
    armR: [0, 0, 0.36],
    elbowR: [0, 0, -0.18],
    wristR: [0, 0, 0],
    legL: [0, 0, -0.07],
    kneeL: [0, 0, 0],
    ankleL: [0, 0, 0],
    legR: [0.02, 0, 0.19],
    kneeR: [0.15, 0, 0],
    ankleR: [-0.08, 0, 0],
  },
  // Clasped-hands devotional pose: shoulders rolled in, hands meet at the chest, chin dipped.
  pray: {
    body: [0, 0.04, 0.022],
    torso: [0.04, 0.02, -0.024],
    head: [0.12, -0.06, 0.045],
    armL: [-0.36, 0.02, 0.14],
    elbowL: [-1.28, 0.2, 0.72],
    wristL: [-0.2, 0, 0.16],
    armR: [-0.36, -0.02, -0.14],
    elbowR: [-1.28, -0.2, -0.72],
    wristR: [-0.2, 0, -0.16],
    legL: [-0.02, 0, -0.035],
    kneeL: [0.04, 0, 0],
    ankleL: [-0.02, 0, 0],
    legR: [0.03, 0, 0.07],
    kneeR: [0.08, 0, 0],
    ankleR: [-0.04, 0, 0],
  },
  shy: {
    body: [0, 0.03, 0],
    torso: [0.1, 0, 0],
    head: [0.16, -0.1, 0.07],
    armL: [-0.5, 0, -0.24],
    elbowL: [-0.95, 0, 1.12],
    wristL: [0, 0, 0],
    armR: [-0.5, 0, 0.24],
    elbowR: [-0.95, 0, -1.12],
    wristR: [0, 0, 0],
    legL: [0.03, 0, -0.03],
    kneeL: [-0.1, 0, 0],
    ankleL: [0.07, 0, 0],
    legR: [0.03, 0, 0.03],
    kneeR: [-0.1, 0, 0],
    ankleR: [0.07, 0, 0],
  },
};

// ---------- v6.0.3 rat-v3-world V5 hero silhouette data ----------
const V5_TORSO_PTS = [
  [-0.14, 0.00],
  [-0.30, 0.28],
  [-0.19, 0.52],
  [-0.10, 0.52],
  [0.00, 0.34],
  [0.10, 0.52],
  [0.19, 0.52],
  [0.30, 0.28],
  [0.14, 0.00],
];

const V5_FRONT_HAIR = [
  [-0.48, 0.54], [-0.22, 0.76], [0.22, 0.76], [0.48, 0.54],
  [0.84, 0.56], [0.68, 0.38], [0.88, 0.26], [0.54, 0.14],
  [0.62, -0.22], [0.40, 0.04], [0.34, 0.42], [0.16, 0.46],
  [0.00, 0.26], [-0.16, 0.46], [-0.34, 0.42], [-0.40, 0.04],
  [-0.62, -0.22], [-0.54, 0.14], [-0.88, 0.26], [-0.68, 0.38], [-0.84, 0.56],
];

const V5_BACK_MANE = [
  [-0.32, 0.78], [0.32, 0.78], [0.56, 0.54], [0.96, 0.48],
  [0.76, 0.24], [1.04, 0.02], [0.80, -0.22], [0.96, -0.46],
  [0.66, -0.58], [0.74, -0.88], [0.36, -0.76], [0.28, -1.02],
  [0.00, -0.86], [-0.28, -1.02], [-0.36, -0.76], [-0.74, -0.88],
  [-0.66, -0.58], [-0.96, -0.46], [-0.80, -0.22], [-1.04, 0.02],
  [-0.76, 0.24], [-0.96, 0.48], [-0.56, 0.54],
];

const BOB_FRONT = [
  [-0.46, 0.52], [-0.22, 0.74], [0.22, 0.74], [0.46, 0.52],
  [0.80, 0.54], [0.66, 0.36], [0.62, 0.14], [0.40, 0.18],
  [0.34, 0.40], [0.16, 0.42], [0.00, 0.30], [-0.16, 0.42],
  [-0.34, 0.40], [-0.40, 0.18], [-0.62, 0.14], [-0.66, 0.36], [-0.80, 0.54],
];

const BOB_BACK = [
  [-0.22, 0.74], [0.22, 0.74], [0.58, 0.50], [0.72, 0.05],
  [0.68, -0.42], [0.42, -0.70], [0.00, -0.76], [-0.42, -0.70],
  [-0.68, -0.42], [-0.72, 0.05], [-0.58, 0.50],
];

const HIME_FRONT = [
  [-0.44, 0.54], [-0.22, 0.74], [0.22, 0.74], [0.44, 0.54],
  [0.58, 0.44], [0.56, -0.30], [0.38, -0.34], [0.34, 0.34],
  [0.16, 0.40], [0.00, 0.30], [-0.16, 0.40], [-0.34, 0.34],
  [-0.38, -0.34], [-0.56, -0.30], [-0.58, 0.44],
];

const HIME_BACK = [
  [-0.56, 0.64], [0.56, 0.64], [0.62, 0.36], [0.5, -0.98],
  [0.39, -0.86], [0.26, -1.02], [0.11, -0.9], [0.00, -1.06],
  [-0.11, -0.9], [-0.26, -1.02], [-0.39, -0.86], [-0.5, -0.98], [-0.62, 0.36],
];

const MOP_FRONT = [
  [-0.44, 0.52], [-0.20, 0.76], [0.20, 0.76], [0.44, 0.52],
  [0.74, 0.50], [0.62, 0.30], [0.70, 0.12], [0.48, 0.06],
  [0.52, -0.24], [0.36, 0.02], [0.32, 0.40], [0.15, 0.42],
  [0.00, 0.24], [-0.15, 0.42], [-0.32, 0.40], [-0.36, 0.02],
  [-0.52, -0.24], [-0.48, 0.06], [-0.70, 0.12], [-0.62, 0.30], [-0.74, 0.50],
];

const PONYTAIL_PTS = [
  [0.00, 0.35], [0.16, 0.30], [0.34, 0.06], [0.36, -0.28],
  [0.22, -0.62], [0.10, -0.20], [0.02, 0.06],
];

function scalePts(pts, sx, sy = sx, ox = 0, oy = 0) {
  return pts.map(([x, y]) => [x * sx + ox, y * sy + oy]);
}

function lerpAngle(cur, tgt, k) {
  return cur + (tgt - cur) * Math.min(1, k);
}

// Bounding box that ignores the given roots (used to ground the doll on her
// feet, so oversized gloves do not lift her off the floor).
function measureBox(root, skipRoots) {
  const skip = new Set(skipRoots);
  const box = new THREE.Box3();
  const tmp = new THREE.Box3();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    let p = o;
    while (p && p !== root) {
      if (skip.has(p)) return;
      p = p.parent;
    }
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    box.union(tmp);
  });
  return box;
}

// ---------- geometry helpers ----------
function addMesh(parent, geo, mat, pos, rot, scale) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  if (scale) {
    if (Array.isArray(scale)) m.scale.set(scale[0], scale[1], scale[2]);
    else m.scale.setScalar(scale);
  }
  m.frustumCulled = false;
  parent.add(m);
  return m;
}

function addThick(parent, geo, fillMat, outMat, pos, rot, scale, wire = false) {
  const part = makeThickPart(geo, fillMat, outMat, wire);
  if (pos) part.position.set(pos[0], pos[1], pos[2]);
  if (rot) part.rotation.set(rot[0], rot[1], rot[2]);
  if (scale) {
    if (Array.isArray(scale)) part.scale.set(scale[0], scale[1], scale[2]);
    else part.scale.setScalar(scale);
  }
  parent.add(part);
  return part;
}

function tubeMesh(parent, pts, radius = 0.01, mat = MAT.lineAccent, segs = 12) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, radius, 5, false), mat);
  m.frustumCulled = false;
  parent.add(m);
  return m;
}

function starShapeGeo(outer = 0.17, inner = 0.075, depth = 0.055) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const r = i % 2 === 0 ? outer : inner;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
  geo.center();
  return geo;
}


// Extruded 2D cutout in the V5 hero paper-doll language.
function ext2D(pts, df, db, fillMat, outMat) {
  const sh = new THREE.Shape();
  sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: df + db,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.02,
    bevelSegments: 1,
    curveSegments: 2,
  });
  geo.translate(0, 0, -db);
  geo.computeVertexNormals();
  return pPart(geo, fillMat, outMat, false);
}

function pPart(geo, fillMat, outMat, wire = false) {
  const g = new THREE.Group();
  const fill = new THREE.Mesh(geo, fillMat);
  fill.frustumCulled = false;
  g.add(fill);
  if (outMat) {
    const out = new THREE.Mesh(geo, outMat);
    out.frustumCulled = false;
    g.add(out);
  }
  if (wire) {
    const w = new THREE.Mesh(geo, MAT.heroWire);
    w.scale.setScalar(1.02);
    w.frustumCulled = false;
    g.add(w);
  }
  return g;
}

// ---------- flat gloves: forearm + glove as one rigged cutout ----------
// Each arm gets one extruded silhouette from the elbow to the fingertips.
// It is parented to the wrist joint (child of the elbow), so the whole piece
// follows the arm and bends at the elbow and at the wrist.
const GLOVE_TOP = 0.405;
const GLOVE_ELBOW_Y = 0.38;
const GLOVE_OVERLAP = 0.025;

const GLOVE_CUFF = [
  [-0.175, 0.02], [-0.21, 0.06], [-0.18, 0.13], [-0.115, 0.27], [-0.085, GLOVE_ELBOW_Y],
  [0, GLOVE_TOP],
  [0.085, GLOVE_ELBOW_Y], [0.115, 0.27], [0.18, 0.13], [0.21, 0.06], [0.175, 0.02],
];

// Hand outlines in wrist-local space. Points run from the left wrist around
// the fingers back to the right wrist. The thumb sits on +x and is mirrored
// for each arm so it always faces the body.
// Soft, rounded silhouettes: short fingers, full palms, same point counts as
// before so the mesh cost does not grow.
const GLOVE_SHAPES = {
  claws: [
    [-0.18, -0.01], [-0.24, -0.08], [-0.265, -0.20], [-0.255, -0.29], [-0.25, -0.45], [-0.13, -0.355],
    [0.0, -0.56], [0.13, -0.355], [0.25, -0.45], [0.255, -0.29], [0.265, -0.20], [0.24, -0.08], [0.18, -0.01],
  ],
  round: [
    [-0.175, -0.01], [-0.24, -0.07], [-0.28, -0.19], [-0.275, -0.31], [-0.205, -0.41], [-0.065, -0.465],
    [0.085, -0.455], [0.195, -0.40], [0.295, -0.315], [0.315, -0.195], [0.275, -0.09], [0.205, -0.04], [0.175, -0.01],
  ],
  boxy: [
    [-0.175, -0.01], [-0.24, -0.05], [-0.25, -0.15], [-0.25, -0.25], [-0.25, -0.36], [-0.18, -0.36], [-0.18, -0.25],
    [-0.115, -0.25], [-0.115, -0.42], [-0.045, -0.42], [-0.045, -0.25], [0.02, -0.25], [0.02, -0.42], [0.09, -0.42],
    [0.09, -0.25], [0.155, -0.25], [0.155, -0.36], [0.225, -0.36], [0.225, -0.25], [0.225, -0.185], [0.29, -0.205],
    [0.29, -0.08], [0.20, -0.03], [0.175, -0.01],
  ],
  sharp: [
    [-0.175, -0.01], [-0.22, -0.07], [-0.235, -0.19], [-0.23, -0.27], [-0.25, -0.37], [-0.21, -0.47], [-0.13, -0.31],
    [-0.10, -0.31], [-0.085, -0.37], [-0.05, -0.53], [0.0, -0.31], [0.035, -0.31], [0.06, -0.37], [0.11, -0.51],
    [0.14, -0.30], [0.175, -0.33], [0.27, -0.42], [0.235, -0.22], [0.215, -0.08], [0.175, -0.01],
  ],
  baby: [
    [-0.165, -0.01], [-0.225, -0.07], [-0.255, -0.19], [-0.25, -0.29], [-0.245, -0.36], [-0.18, -0.395], [-0.13, -0.35],
    [-0.11, -0.30], [-0.075, -0.34], [-0.025, -0.405], [0.045, -0.405], [0.085, -0.345], [0.095, -0.30], [0.135, -0.33],
    [0.19, -0.385], [0.245, -0.34], [0.265, -0.25], [0.315, -0.185], [0.30, -0.09], [0.195, -0.04], [0.165, -0.01],
  ],
  paw: [
    [-0.17, -0.01], [-0.235, -0.07], [-0.27, -0.19], [-0.275, -0.31], [-0.275, -0.40], [-0.215, -0.465], [-0.145, -0.445],
    [-0.13, -0.35], [-0.06, -0.35], [-0.04, -0.48], [0.04, -0.48], [0.06, -0.35], [0.13, -0.35], [0.145, -0.445],
    [0.215, -0.465], [0.275, -0.40], [0.275, -0.31], [0.27, -0.19], [0.235, -0.07], [0.17, -0.01],
  ],
  // Robot: one blocky two-prong clamp with a snug bridge.
  robot: [
    [-0.175, -0.01], [-0.24, -0.045], [-0.25, -0.11], [-0.25, -0.43], [-0.115, -0.43], [-0.105, -0.22],
    [0.105, -0.22], [0.115, -0.43], [0.25, -0.43], [0.25, -0.11], [0.24, -0.045], [0.175, -0.01],
  ],
  slender: [
    [-0.17, -0.01], [-0.21, -0.07], [-0.225, -0.19], [-0.225, -0.28], [-0.22, -0.47], [-0.115, -0.29], [-0.04, -0.29],
    [-0.045, -0.53], [0.06, -0.29], [0.12, -0.29], [0.14, -0.50], [0.225, -0.31], [0.245, -0.27], [0.33, -0.19],
    [0.30, -0.09], [0.205, -0.04], [0.17, -0.01],
  ],
  burnt: [
    [-0.165, -0.01], [-0.23, -0.08], [-0.25, -0.21], [-0.245, -0.29], [-0.27, -0.38], [-0.225, -0.49], [-0.135, -0.345],
    [-0.115, -0.30], [-0.08, -0.37], [0.015, -0.54], [0.075, -0.36], [0.09, -0.30], [0.11, -0.30], [0.16, -0.38],
    [0.245, -0.46], [0.255, -0.33], [0.25, -0.21], [0.23, -0.08], [0.165, -0.01],
  ],
};

function circlePts(cx, cy, r, n = 12) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

function ellipsePts(cx, cy, rx, ry, n = 14) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return pts;
}

function extFlat(pts, depth, fillMat) {
  const sh = new THREE.Shape();
  sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 1 });
  geo.translate(0, 0, -depth / 2);
  const mesh = new THREE.Mesh(geo, fillMat);
  mesh.frustumCulled = false;
  return mesh;
}

function buildGlove(handId, side, m) {
  const g = new THREE.Group();
  const { ink, red, outW, outS } = m;
  const mx = -side; // thumb side faces the body
  const wrap = (pts) => pts.map(([x, y]) => [x * mx, y]);
  const detail = (pts, mat) => {
    const mesh = extFlat(wrap(pts), 0.026, mat);
    mesh.position.z = 0.09;
    g.add(mesh);
    return mesh;
  };

  const id = GLOVE_SHAPES[handId] ? handId : 'round';
  const outline = wrap([...GLOVE_CUFF, ...GLOVE_SHAPES[id].slice().reverse()]);
  g.add(ext2D(outline, 0.055, 0.055, ink, outS || outW));

  // No surface marks: the glove is one clean cut. The paw is the only style
  // that carries inner shapes (four solid pads).
  if (id === 'paw') {
    detail(circlePts(-0.20, -0.40, 0.038, 10), red);
    detail(circlePts(0, -0.415, 0.046, 10), red);
    detail(circlePts(0.20, -0.40, 0.038, 10), red);
    detail(ellipsePts(0, -0.205, 0.11, 0.075, 14), red);
  }
  return g;
}

// ---------- optional shoes ----------
// Minimal cutout shoes: a sole and one or two bold upper shapes.
function buildShoe(shoeId, side, ankle, knee) {
  switch (shoeId) {
    case 'sneaker': {
      // Chunky sneaker: light sole, dark upper, light toe cap.
      addThick(ankle, new THREE.BoxGeometry(0.215, 0.065, 0.40), MAT.paper, MAT.outlineDark, [0, -0.085, 0.07]);
      addThick(ankle, new THREE.BoxGeometry(0.19, 0.125, 0.31), MAT.ink, MAT.outlineLight, [0, -0.01, 0.045]);
      addThick(ankle, new THREE.SphereGeometry(0.088, 10, 8), MAT.paper, MAT.outlineDark, [0, -0.025, 0.20], null, [1.02, 0.68, 1.0]);
      break;
    }
    case 'boot': {
      // Platform boot: dark shaft, red cuff, light platform, round dark toe.
      addThick(knee, new THREE.CylinderGeometry(0.145, 0.16, 0.38, 12), MAT.ink, MAT.outlineLight, [0, -0.11, 0.01]);
      addThick(knee, new THREE.TorusGeometry(0.148, 0.03, 6, 16), MAT.signal, MAT.outlineSignal, [0, -0.02, 0.01], [Math.PI / 2, 0, 0]);
      addThick(ankle, new THREE.BoxGeometry(0.23, 0.085, 0.40), MAT.paper, MAT.outlineDark, [0, -0.11, 0.06]);
      addThick(ankle, new THREE.SphereGeometry(0.115, 12, 9), MAT.ink, MAT.outlineLight, [0, -0.005, 0.07], null, [1.0, 0.78, 1.42]);
      break;
    }
    case 'loafer': {
      // Loafer: dark body and one light strap across the top.
      addThick(ankle, new THREE.BoxGeometry(0.195, 0.085, 0.36), MAT.ink, MAT.outlineLight, [0, -0.055, 0.07]);
      addThick(ankle, new THREE.SphereGeometry(0.098, 10, 8), MAT.ink, MAT.outlineLight, [0, -0.025, 0.15], null, [1.0, 0.70, 1.30]);
      addThick(ankle, new THREE.BoxGeometry(0.16, 0.04, 0.07), MAT.paper, MAT.outlineDark, [0, 0.02, 0.06]);
      break;
    }
    case 'skate': {
      // Roller skate: dark boot on a light plate with four red wheels.
      addThick(ankle, new THREE.BoxGeometry(0.20, 0.05, 0.36), MAT.paper, MAT.outlineDark, [0, -0.075, 0.05]);
      addThick(ankle, new THREE.SphereGeometry(0.108, 12, 9), MAT.ink, MAT.outlineLight, [0, 0.015, 0.055], null, [0.95, 0.86, 1.40]);
      for (const z of [0.17, -0.02]) {
        addThick(ankle, new THREE.CylinderGeometry(0.05, 0.05, 0.055, 10), MAT.signal, MAT.outlineSignal, [-0.108, -0.125, z], [0, 0, Math.PI / 2]);
        addThick(ankle, new THREE.CylinderGeometry(0.05, 0.05, 0.055, 10), MAT.signal, MAT.outlineSignal, [0.108, -0.125, z], [0, 0, Math.PI / 2]);
      }
      break;
    }
    default: {
      // Mary Jane: one round dark shoe and one red strap.
      addThick(ankle, new THREE.SphereGeometry(0.108, 12, 10), MAT.ink, MAT.outlineLight, [0, -0.012, 0.055], null, [0.95, 0.74, 1.38]);
      addThick(ankle, new THREE.TorusGeometry(0.095, 0.028, 6, 16), MAT.signal, MAT.outlineSignal, [0, 0.045, 0.01], [Math.PI / 2, 0, 0]);
      break;
    }
  }
}

// ---------- the V5 hero paper doll ----------
class FPEDoll {
  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'FPE_DOLL_v6_0_3_V5_HERO';
    this.config = { ...DEFAULT_CONFIG };
    this.proportions = { ...DEFAULT_PROPORTIONS };
    this.colors = {};
    this._ovMats = new Map();
    this._slotRoots = {};
    this.pose = 'stand';
    this.poseName = 'STAND';
    this.styleIndex = 0;
    this.paletteIndex = 0;
    this.tone = BODY_TONES[0];
    this.palette = PALETTES[0];
    this.style = SHADER_MODES[0];
    this.J = {};
    this.heroParts = { root: null, ears: [], mane: null, skirt: null, face: null };
    this.floating = [];
    this.hairTails = [];
    this._jointCur = {};
    this.lastBlink = false;
    this.blinkTimer = 0;
    this.nextBlink = 3.4;
    this.earTwitchL = 0;
    this.earTwitchR = 0;
    this.nextEarTwitch = 2.2;
    this.maneRotZ = 0;
    this.maneVelZ = 0;
    this.skirtRotZ = 0;
    this.skirtVelZ = 0;
    this.rootBaseY = 0;
    this.height = 2.65;
    this.elapsed = 0;

    this.faceCanvas = document.createElement('canvas');
    this.faceCanvas.width = 512;
    this.faceCanvas.height = 384;
    this.faceTex = new THREE.CanvasTexture(this.faceCanvas);
    this.faceTex.magFilter = THREE.NearestFilter;
    this.faceTex.minFilter = THREE.NearestFilter;
    if (THREE.SRGBColorSpace !== undefined) this.faceTex.colorSpace = THREE.SRGBColorSpace;
    this.faceMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: this.faceTex },
        uTime: SHARED.uTime,
        uStyle: SHARED.uStyle,
      },
      vertexShader: FACE_VERT,
      fragmentShader: FACE_FRAG,
      transparent: true,
      depthWrite: false,
    });

    this.rigLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: '#8ff7ff', depthTest: false, transparent: true, opacity: 0.95 })
    );
    this.rigLines.renderOrder = 999;
    this.rigLines.frustumCulled = false;
    this.rigDots = new THREE.Points(
      new THREE.BufferGeometry(),
      new THREE.PointsMaterial({ color: '#ff4860', size: 7, sizeAttenuation: false, depthTest: false, transparent: true })
    );
    this.rigDots.renderOrder = 1000;
    this.rigDots.frustumCulled = false;
    this.rigVisible = false;
    this.rigLines.visible = false;
    this.rigDots.visible = false;
    this.reactT = 0;
    this.reactAmp = 0;
    this.reactDir = 1;
    this.patternIndex = 0;

    this.links = [
      ['body', 'torso'],
      ['torso', 'head'],
      ['head', 'earL'],
      ['head', 'earR'],
      ['head', 'mane'],
      ['torso', 'armL'], ['armL', 'elbowL'], ['elbowL', 'wristL'],
      ['torso', 'armR'], ['armR', 'elbowR'], ['elbowR', 'wristR'],
      ['body', 'legL'], ['legL', 'kneeL'], ['kneeL', 'ankleL'],
      ['body', 'legR'], ['legR', 'kneeR'], ['kneeR', 'ankleR'],
      ['body', 'skirt'],
    ];
    this.dotKeys = [
      'body', 'torso', 'head', 'earL', 'earR', 'mane', 'skirt',
      'armL', 'elbowL', 'wristL', 'armR', 'elbowR', 'wristR',
      'legL', 'kneeL', 'ankleL', 'legR', 'kneeR', 'ankleR',
    ];

    this.applyLook(1, 0);
    this.rebuild();
  }

  applyLook(styleIndex, paletteIndex) {
    this.styleIndex = styleIndex;
    this.paletteIndex = paletteIndex;
    this.style = SHADER_MODES[styleIndex] || SHADER_MODES[0];
    this.palette = PALETTES[paletteIndex] || PALETTES[0];
    this.tone = BODY_TONES.find((t) => t.id === this.config.body) || BODY_TONES[0];
    applyLook({ styleIndex, paletteIndex, tone: this.tone });
    this._syncOverrideMats();
    this.refreshFace();
  }

  refreshFace(force = false) {
    const pal = { ...this.palette };
    const eyeC = this.colors.face?.eye || this.colors.overall?.eye;
    const shadowC = this.colors.face?.eyeshadow || this.colors.overall?.eyeshadow;
    if (eyeC) pal.g = eyeC;
    if (shadowC) pal.r = shadowC;
    drawFace(this.faceCanvas, {
      eyes: this.config.eyes,
      mouth: this.config.mouth,
      tone: this.tone,
      palette: pal,
      blink: this.lastBlink && !force,
    });
    this.faceTex.needsUpdate = true;
  }

  // ---------- per-slot colour overrides ----------
  setColorOverride(target, channel, hex) {
    if (!this.colors[target]) this.colors[target] = {};
    if (hex == null) delete this.colors[target][channel];
    else this.colors[target][channel] = hex;
    this._syncOverrideMats();
    if (channel === 'eye' || channel === 'eyeshadow' || target === 'overall') this.refreshFace(true);
  }

  clearColorOverrides() {
    this.colors = {};
    this._syncOverrideMats();
    this.refreshFace(true);
  }

  _chanColor(slotKey, channel) {
    return this.colors[slotKey]?.[channel] || this.colors.overall?.[channel] || null;
  }

  _overrideMat(base, slotKey) {
    const key = slotKey + '|' + base.uuid;
    let m = this._ovMats.get(key);
    if (!m) {
      m = base.clone();
      m.userData = { ...base.userData, baseMat: base, overrideSlot: slotKey };
      this._ovMats.set(key, m);
    }
    return m;
  }

  _syncOverrideMats() {
    for (const m of this._ovMats.values()) {
      const base = m.userData.baseMat;
      for (const k of Object.keys(base.uniforms)) {
        const bu = base.uniforms[k];
        const mu = m.uniforms[k];
        if (!mu) continue;
        if (bu.value && bu.value.isColor && mu.value && mu.value.isColor) mu.value.copy(bu.value);
        else if (typeof bu.value === 'number' && typeof mu.value === 'number') mu.value = bu.value;
      }
      const d = m.userData;
      const setFill = (hex) => {
        m.uniforms.uBase?.value.set(hex);
        if (m.uniforms.uShade) {
          const c = new THREE.Color(hex);
          const hsl = { h: 0, s: 0, l: 0 };
          c.getHSL(hsl);
          c.setHSL(hsl.h, Math.min(1, hsl.s * 0.9), Math.max(0.02, hsl.l * 0.55));
          m.uniforms.uShade.value.copy(c);
        }
      };
      if (d.fill) {
        const slot = d.slot;
        let ch = null;
        if (slot === 'ink' || slot === 'solidInk') ch = 'primary';
        else if (slot === 'paper' || slot === 'mid' || slot === 'solidAccent') ch = 'secondary';
        else if (slot === 'signal' || slot === 'solidSignal' || slot === 'solidRed') ch = 'accent';
        const hex = ch ? this._chanColor(d.overrideSlot, ch) : null;
        if (hex) setFill(hex);
        if (m.uniforms.uPatMask) {
          const lit = !(m.uniforms.uUnlit && m.uniforms.uUnlit.value > 0.5);
          m.uniforms.uPatMask.value = lit && (slot === 'ink' || (hex && ch === 'primary')) ? 1 : 0;
        }
      }
      if (m.uniforms.uSpatter) {
        const worn = ['top', 'bottom', 'hands', 'shoes', 'accessory'].includes(d.overrideSlot);
        m.uniforms.uSpatter.value = worn && d.fill ? 1 : 0;
      }
      const oc = this._chanColor(d.overrideSlot, 'outline');
      if (oc) {
        if (d.heroOutline) {
          m.uniforms.uUpper?.value.set(oc);
          m.uniforms.uLower?.value.set(oc);
        } else if (d.outline) {
          m.uniforms.uColor?.value.set(oc);
        }
      }
    }
  }

  _applyOverrides() {
    for (const [slotKey, roots] of Object.entries(this._slotRoots)) {
      for (const root of roots) {
        root.traverse((o) => {
          if (!o.isMesh || !o.material) return;
          const base = o.material;
          const ud = base.userData;
          if (!ud || !(ud.fill || ud.outline || ud.heroOutline)) return;
          if (ud.baseMat) return;
          o.material = this._overrideMat(base, slotKey);
        });
      }
    }
    this._syncOverrideMats();
  }

  setConfig(cfg) {
    this.config = { ...this.config, ...cfg };
    this.tone = BODY_TONES.find((t) => t.id === this.config.body) || BODY_TONES[0];
    applyLook({ styleIndex: this.styleIndex, paletteIndex: this.paletteIndex, tone: this.tone });
    this.rebuild();
    this.refreshFace(true);
  }

  setPart(group, id) {
    if (!(group in this.config) || this.config[group] === id) return;
    this.config[group] = id;
    if (group === 'eyes' || group === 'mouth') {
      this.refreshFace(true);
    } else if (group === 'body') {
      this.tone = BODY_TONES.find((t) => t.id === id) || BODY_TONES[0];
      applyLook({ styleIndex: this.styleIndex, paletteIndex: this.paletteIndex, tone: this.tone });
      this.rebuild();
      this.refreshFace(true);
    } else {
      this.rebuild();
    }
  }

  cyclePart(group, dir) {
    const def = PART_GROUPS.find((g) => g.id === group);
    if (!def) return;
    const idx = def.items.findIndex((it) => it.id === this.config[group]);
    const next = (idx + dir + def.items.length) % def.items.length;
    this.setPart(group, def.items[next].id);
  }

  setPose(id) {
    if (!POSES[id]) return;
    this.pose = id;
    this.poseName = (POSE_STYLES.find((p) => p.id === id) || { name: id }).name;
  }

  setRigVisible(v) {
    this.rigVisible = v;
    this.rigLines.visible = v;
    this.rigDots.visible = v;
  }

  setPattern(index) {
    setPattern(index);
    this.patternIndex = SHARED.uPattern.value;
    this._syncOverrideMats();
  }

  // Temporary reaction layer on top of the current pose (bone-arrow proportion feedback).
  react(dir = 1) {
    this.reactT = 0;
    this.reactAmp = 1.15;
    this.reactDir = dir < 0 ? -1 : 1;
  }

  setProportion(id, value) {
    const def = PROPORTIONS.find((p) => p.id === id);
    if (!def) return;
    const v = clampProportion(id, value);
    if (this.proportions[id] === v) return;
    this.proportions[id] = v;
    this.rebuild();
  }

  setProportions(values) {
    if (!values) return;
    for (const def of PROPORTIONS) {
      if (def.id in values) this.proportions[def.id] = clampProportion(def.id, values[def.id]);
    }
    this.rebuild();
  }

  cycleProportion(id, dir) {
    const def = PROPORTIONS.find((p) => p.id === id);
    if (!def) return;
    const cur = this.proportions[id] ?? def.def;
    this.setProportion(id, cur + dir * def.step);
  }

  resetProportions(skipRebuild = false) {
    this.proportions = { ...DEFAULT_PROPORTIONS };
    if (!skipRebuild) this.rebuild();
  }

  snapshot() {
    return {
      config: { ...this.config },
      colors: JSON.parse(JSON.stringify(this.colors)),
      proportions: { ...this.proportions },
      styleIndex: this.styleIndex,
      paletteIndex: this.paletteIndex,
      pose: this.pose,
    };
  }

  mats() {
    const tone = this.tone;
    return {
      ink: MAT.ink,
      white: MAT.solidAccent,
      red: MAT.solidRed,
      skinFill: tone.matrix ? MAT.body : tone.dark ? MAT.solidAccent : MAT.skin,
      paper: MAT.paper,
      outW: MAT.heroOutW,
      outS: MAT.heroOutS,
      outB: MAT.heroOutB,
      tone,
    };
  }

  rebuild() {
    for (const child of [...this.root.children]) {
      if (child !== this.rigLines && child !== this.rigDots) {
        child.traverse((o) => {
          if (o.geometry) o.geometry.dispose();
        });
      }
      this.root.remove(child);
    }
    this.J = {};
    this.hairTails = [];
    this.floating = [];
    this._jointCur = {};
    this.heroParts = { root: null, ears: [], mane: null, skirt: null, face: null };
    this.maneRotZ = 0;
    this.maneVelZ = 0;
    this.skirtRotZ = 0;
    this.skirtVelZ = 0;
    this.earTwitchL = 0;
    this.earTwitchR = 0;
    this.nextEarTwitch = 2.2;

    const m = this.mats();
    const J = this.J;
    const slotRoots = { hair: [], top: [], bottom: [], hands: [], shoes: [], accessory: [], face: [] };
    this._slotRoots = slotRoots;

    // Proportions are applied while the parts are built.
    const P = { ...DEFAULT_PROPORTIONS };
    for (const def of PROPORTIONS) P[def.id] = clampProportion(def.id, this.proportions[def.id] ?? def.def);

    // v5Root matches rat-v3-world.js buildV5Mascot() scale and hierarchy.
    const v5Root = new THREE.Group();
    v5Root.name = 'v5HeroRoot';
    v5Root.scale.set(0.86 * P.width, 0.86 * P.height, 0.86);
    this.root.add(v5Root);
    this.heroParts.root = v5Root;
    this.baseRootY = 0;

    // Root anatomical pelvis pivot (local y = 0.96).
    const pelvisPivot = new THREE.Group();
    pelvisPivot.position.set(0, 1.04, 0);
    v5Root.add(pelvisPivot);
    J.body = pelvisPivot;

    // 1. Articulated legs: long pin-line silhouette — slim thigh -> knee -> 3-stripe leg-warmer.
    for (const s of [-1, 1]) {
      const side = s < 0 ? 'L' : 'R';
      const hip = new THREE.Group();
      hip.position.set(s * 0.195, -0.04, 0);
      const thigh = pPart(new THREE.CylinderGeometry(0.125, 0.148, 0.42, 10), m.skinFill, m.outB);
      thigh.position.y = -0.2 * P.legs;
      thigh.scale.y = P.legs;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.set(0, -0.4 * P.legs, 0);
      knee.scale.y = P.legs;
      const warmer = pPart(new THREE.CylinderGeometry(0.155, 0.235, 0.6, 10), m.ink, m.outW);
      warmer.position.y = -0.3;
      knee.add(warmer);
      [-0.45, -0.31, -0.17].forEach((sy, idx) => {
        const st = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.034, 0.04), m.white);
        st.position.set(0, sy, 0.185 + (2 - idx) * 0.018);
        knee.add(st);
      });

      const ankle = new THREE.Group();
      ankle.position.set(0, -0.6, 0);
      ankle.scale.y = 1 / P.legs;
      knee.add(ankle);
      if (this.config.shoes !== 'none') {
        const wrap = new THREE.Group();
        wrap.scale.setScalar(1.32);
        const shoeKnee = new THREE.Group();
        wrap.add(shoeKnee);
        ankle.add(wrap);
        buildShoe(this.config.shoes, s, wrap, shoeKnee);
        slotRoots.shoes.push(wrap);
      }
      hip.add(knee);
      pelvisPivot.add(hip);
      J['leg' + side] = hip;
      J['knee' + side] = knee;
      J['ankle' + side] = ankle;
    }

    // 2. Skirt pivot (wireframe mini-skirt + crimson belt).
    const skirtPivot = new THREE.Group();
    pelvisPivot.add(skirtPivot);
    J.skirt = skirtPivot;
    this.heroParts.skirt = skirtPivot;
    const beforeBottom = new Set([...pelvisPivot.children, ...skirtPivot.children]);
    this.buildBottom(pelvisPivot, skirtPivot, m);
    for (const c of [...pelvisPivot.children, ...skirtPivot.children]) if (!beforeBottom.has(c)) slotRoots.bottom.push(c);

    // 3. Spine pivot (local y = 1.10): V-neck vest / torso cutout.
    const spinePivot = new THREE.Group();
    spinePivot.position.set(0, 0.14, 0);
    pelvisPivot.add(spinePivot);
    J.torso = spinePivot;
    const beforeTop = new Set(spinePivot.children);
    this.buildTop(spinePivot, m);
    for (const c of spinePivot.children) if (!beforeTop.has(c)) slotRoots.top.push(c);

    // 4. Articulated arms: shoulder (cap + skin upper arm) -> elbow -> wrist.
    //    The forearm and glove are one flat cutout on the wrist joint.
    for (const s of [-1, 1]) {
      const side = s < 0 ? 'L' : 'R';
      const shoulder = new THREE.Group();
      shoulder.position.set(s * 0.28, 0.46, 0.02);
      shoulder.rotation.z = s * 0.32;
      const cap = pPart(new THREE.SphereGeometry(0.10, 10, 8), m.ink, m.outW);
      const upperArm = pPart(new THREE.CylinderGeometry(0.064, 0.07, 0.32, 8), m.skinFill, m.outB);
      upperArm.position.y = -0.18 * P.arms;
      upperArm.scale.y = P.arms;
      shoulder.add(cap, upperArm);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.34 * P.arms, 0);

      // Keep the glove cuff on the elbow and its full length in proportion
      // when height, body width or hand size changes.
      const wrist = new THREE.Group();
      wrist.position.set(0, GLOVE_OVERLAP * P.handSize - GLOVE_TOP * (P.handSize / P.height), 0);
      wrist.scale.set(P.handSize / P.width, P.handSize / P.height, P.handSize);
      const beforeHand = new Set(wrist.children);
      wrist.add(buildGlove(this.config.hands, s, m));
      for (const c of wrist.children) if (!beforeHand.has(c)) slotRoots.hands.push(c);
      elbow.add(wrist);
      shoulder.add(elbow);
      spinePivot.add(shoulder);
      J['arm' + side] = shoulder;
      J['elbow' + side] = elbow;
      J['wrist' + side] = wrist;
    }

    // 5. Neck / floating face pivot: mouthless face + ears + bangs + spiky mane.
    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, 0.62, 0.02);
    // Undo root width/height so the head keeps its own size from headSize.
    neckPivot.scale.set(P.headSize / P.width, P.headSize / P.height, P.headSize);
    spinePivot.add(neckPivot);
    J.head = neckPivot;

    const floatingFace = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.82), this.faceMat);
    floatingFace.position.set(0, 0.28, 0.34);
    floatingFace.frustumCulled = false;
    neckPivot.add(floatingFace);
    this.facePlane = floatingFace;
    this.heroParts.face = floatingFace;

    const beforeHair = new Set(neckPivot.children);
    this.buildHair(neckPivot, m);
    for (const c of neckPivot.children) if (!beforeHair.has(c)) slotRoots.hair.push(c);
    const beforeAcc = new Set(neckPivot.children);
    this.buildAccessory(neckPivot, m);
    for (const c of neckPivot.children) if (!beforeAcc.has(c)) slotRoots.accessory.push(c);
    slotRoots.face.push(floatingFace);

    // Rest the hero on y = 0 and measure her for framing. Gloves are left
    // out of the measure so oversized hands never lift the feet off the floor.
    const box = measureBox(v5Root, slotRoots.hands);
    const minY = Number.isFinite(box.min.y) ? box.min.y : 0;
    v5Root.position.y = -minY;
    this.baseRootY = v5Root.position.y;
    this.height = Math.max(0.1, box.max.y - minY);

    if (!this.rigLines.parent) this.root.add(this.rigLines);
    if (!this.rigDots.parent) this.root.add(this.rigDots);
    this.rigLines.visible = this.rigVisible;
    this.rigDots.visible = this.rigVisible;

    this.applyPoseImmediately();
    this.root.updateMatrixWorld(true);
    this.updateRigOverlay();
    this._applyOverrides();
  }

  buildTop(spine, m) {
    const { ink, white, red, paper, outW, outB } = m;
    const topId = this.config.top;
    const torsoPts = V5_TORSO_PTS.map(([x, y]) => [x * 1.05, y * 1.02]);

    const addTorso = (fill = ink, out = outW, scale = 1) => {
      const pts = scale === 1 ? torsoPts : torsoPts.map(([x, y]) => [x * scale, y * scale]);
      const torso = ext2D(pts, 0.12, 0.10, fill, out);
      spine.add(torso);
      return torso;
    };
    const addVTrim = (mat = white, z = 0.16, y = 0.01, tubeR = 0.015) => {
      const pts = [
        new THREE.Vector3(-0.11, 0.52 + y, z),
        new THREE.Vector3(0.00, 0.33 + y, z + 0.01),
        new THREE.Vector3(0.11, 0.52 + y, z),
      ];
      addMesh(spine, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, tubeR, 5, false), mat);
    };
    const addChoker = (mat = red, y = 0.56, ringMat = white) => {
      const choker = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.026, 6, 14), mat);
      choker.rotation.x = Math.PI / 2;
      choker.position.set(0, y, 0.02);
      const oRing = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.011, 6, 12), ringMat);
      oRing.position.set(0, y - 0.04, 0.13);
      spine.add(choker, oRing);
    };
    // One flat paper bow: a knot and two wings, used as a single bold accent.
    const addBow = (x, y, z, s = 1, mat = red) => {
      addThick(spine, new THREE.SphereGeometry(0.062 * s, 9, 7), mat, outB, [x, y, z]);
      addThick(spine, new THREE.ConeGeometry(0.12 * s, 0.30 * s, 4), mat, outB, [x - 0.15 * s, y, z], [0, 0, Math.PI / 2]);
      addThick(spine, new THREE.ConeGeometry(0.12 * s, 0.30 * s, 4), mat, outB, [x + 0.15 * s, y, z], [0, 0, -Math.PI / 2]);
    };

    if (topId === 'tank') {
      // Exact v6.0.3 V5 torso: buttonless V-neck vest + white V-trim + crimson choker + O-ring.
      addTorso(ink, outW, 1);
      addVTrim(white, 0.16);
      addChoker(red, 0.56, white);
      return;
    }

    if (topId === 'blouse') {
      // White paper blouse: two puffed sleeves, a dark V neckline and one big red bow.
      addTorso(paper, outB, 1.06);
      addVTrim(ink, 0.165, 0.0, 0.012);
      [-1, 1].forEach((s) => {
        addThick(spine, new THREE.SphereGeometry(0.115, 10, 8), paper, outB, [s * 0.255, 0.43, 0.03], null, [1.06, 0.88, 0.96]);
      });
      addBow(0, 0.38, 0.2, 0.9);
      return;
    }

    if (topId === 'hoodie') {
      // Oversized hoodie: dark body, big hood with light lining, pocket and two strings.
      addTorso(ink, outW, 1.12);
      addThick(spine, new THREE.SphereGeometry(0.27, 12, 9), ink, outW, [0, 0.50, -0.19], null, [1.25, 0.62, 0.86]);
      addThick(spine, new THREE.SphereGeometry(0.2, 10, 8), paper, outB, [0, 0.505, -0.12], null, [1.25, 0.52, 0.6]);
      const pocket = ext2D([[-0.17, 0.0], [0.17, 0.0], [0.22, 0.19], [-0.22, 0.19]], 0.03, 0.01, ink, outW);
      pocket.position.set(0, 0.0, 0.135);
      spine.add(pocket);
      [-1, 1].forEach((s) => {
        tubeMesh(spine, [
          [s * 0.07, 0.50, 0.17],
          [s * 0.085, 0.40, 0.185],
          [s * 0.075, 0.30, 0.19],
        ], 0.018, white);
      });
      return;
    }

    if (topId === 'cardigan') {
      // Long cardigan: dark body, one light shirt panel and two hanging fronts.
      addTorso(ink, outW, 1.08);
      const shirt = ext2D([[-0.10, 0.02], [0.10, 0.02], [0.085, 0.52], [-0.085, 0.52]], 0.03, 0.008, paper, outB);
      shirt.position.set(0, 0, 0.135);
      spine.add(shirt);
      addVTrim(white, 0.22, 0.0, 0.016);
      [-1, 1].forEach((s) => {
        const pts = [[0.015, 0.10], [0.24, 0.10], [0.26, -0.06], [0.20, -0.22], [0.07, -0.19], [0.015, -0.04]];
        const flap = ext2D(pts.map(([x, y]) => [x * s, y]), 0.03, 0.008, ink, outW);
        flap.position.set(0, 0, 0.115);
        spine.add(flap);
      });
      return;
    }

    if (topId === 'vest') {
      // Knit vest: light body, one dark V cut, red trim and a roll neck.
      addTorso(paper, outB, 1.08);
      const vCut = ext2D([[-0.105, 0.51], [0.105, 0.51], [0.00, 0.30]], 0.03, 0.008, ink, outW);
      vCut.position.set(0, 0, 0.145);
      spine.add(vCut);
      addVTrim(red, 0.222, 0.01, 0.016);
      addThick(spine, new THREE.CylinderGeometry(0.112, 0.13, 0.12, 12), paper, outB, [0, 0.54, 0.02]);
      return;
    }

    // Blazer: dark body, one light shirt V, a red tie and two dark lapels.
    addTorso(ink, outW, 1.08);
    const shirtV = ext2D([[-0.115, 0.52], [0.115, 0.52], [0.00, 0.25]], 0.03, 0.008, paper, outB);
    shirtV.position.set(0, 0, 0.145);
    spine.add(shirtV);
    addThick(spine, new THREE.BoxGeometry(0.075, 0.27, 0.04), red, outB, [0, 0.345, 0.21]);
    addThick(spine, new THREE.BoxGeometry(0.105, 0.075, 0.055), red, outB, [0, 0.505, 0.21]);
    [-1, 1].forEach((s) => {
      const lapel = pPart(new THREE.BoxGeometry(0.09, 0.31, 0.045), ink, outW);
      lapel.position.set(s * 0.105, 0.365, 0.2);
      lapel.rotation.z = s * 0.30;
      spine.add(lapel);
    });
    addMesh(spine, new THREE.BoxGeometry(0.33, 0.05, 0.045), red, [0, 0.085, 0.175]);
  }

  buildBottom(pelvis, pivot, m) {
    const { ink, white, red, paper, outW, outB } = m;
    const bottomId = this.config.bottom;
    const addSkirt = (topR, botR, h, y, wire = true) => {
      const mesh = pPart(new THREE.CylinderGeometry(topR, botR, h, 12), ink, outW, wire);
      mesh.position.y = y;
      pivot.add(mesh);
      return mesh;
    };
    const addBelt = (r = 0.18, y = 0.16) => {
      const belt = new THREE.Mesh(new THREE.TorusGeometry(r, 0.028, 6, 16), red);
      belt.rotation.x = Math.PI / 2;
      belt.position.set(0, y, 0);
      pivot.add(belt);
    };

    if (bottomId === 'skirt') {
      // Exact v6.0.3 V5 mini-skirt: black fill + crisp white wireframe + crimson belt.
      addSkirt(0.16, 0.38, 0.32, 0);
      addBelt(0.18, 0.16);
      return;
    }

    if (bottomId === 'shorts') {
      // Two wide leg blocks, white cuffs and one red belt.
      for (const s of [-1, 1]) {
        const leg = pPart(new THREE.CylinderGeometry(0.19, 0.21, 0.34, 10), ink, outW);
        leg.position.set(s * 0.20, -0.17, 0);
        pivot.add(leg);
        const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.208, 0.02, 5, 16), white);
        cuff.rotation.x = Math.PI / 2;
        cuff.position.set(s * 0.20, -0.325, 0);
        pivot.add(cuff);
      }
      addBelt(0.24, 0.04);
      return;
    }

    if (bottomId === 'trousers') {
      // Long wide legs: wireframe cut and a red belt.
      for (const s of [-1, 1]) {
        const leg = pPart(new THREE.CylinderGeometry(0.20, 0.235, 0.95, 10), ink, outW, true);
        leg.position.set(s * 0.20, -0.52, 0);
        pivot.add(leg);
      }
      addBelt(0.25, 0.04);
      return;
    }

    if (bottomId === 'long-skirt') {
      // Long wireframe skirt with one white sash and a red side knot.
      addSkirt(0.17, 0.50, 0.82, -0.25, true);
      addMesh(pivot, new THREE.BoxGeometry(0.40, 0.06, 0.05), white, [0, 0.10, 0.165]);
      addMesh(pivot, new THREE.SphereGeometry(0.05, 9, 7), red, [-0.17, 0.10, 0.19]);
      return;
    }

    if (bottomId === 'pinafore') {
      // Skirt with one paper bib and two wide straps.
      addSkirt(0.16, 0.38, 0.32, 0);
      addBelt(0.18, 0.16);
      const bib = ext2D([[-0.15, 0.08], [0.15, 0.08], [0.18, 0.34], [0.0, 0.47], [-0.18, 0.34]], 0.035, 0.01, paper, outB);
      bib.position.set(0, 0.0, 0.15);
      pivot.add(bib);
      [-1, 1].forEach((s) => {
        addMesh(pivot, new THREE.BoxGeometry(0.07, 0.30, 0.05), paper, [s * 0.14, 0.36, 0.15], [0, 0, s * 0.10]);
      });
      return;
    }

    // Culottes: two flared wireframe legs and a red belt.
    for (const s of [-1, 1]) {
      const leg = pPart(new THREE.CylinderGeometry(0.15, 0.25, 0.50, 10), ink, outW, true);
      leg.position.set(s * 0.17, -0.14, 0);
      pivot.add(leg);
    }
    addBelt(0.21, 0.16);
  }

  buildHair(neck, m) {
    const { ink, white, outW } = m;
    const J = this.J;
    const id = this.config.hair;
    const skipEars = this.config.accessory === 'cat-ears' || this.config.accessory === 'horns';

    const wantEars = !skipEars && ['rat-bob', 'mop', 'pony', 'long', 'spiky'].includes(id);
    if (wantEars) {
      const v5Ears = [];
      [-1, 1].forEach((s) => {
        const earPivot = new THREE.Group();
        earPivot.position.set(s * 0.34, 0.57, 0.02);
        earPivot.rotation.z = s * -0.12;
        const earMesh = pPart(new THREE.ConeGeometry(0.24, 0.74, 4), ink, outW);
        earMesh.position.y = 0.37;
        earPivot.add(earMesh);
        if (s < 0) {
          // Left ear carries the two white piercing bars.
          const ep1 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 0.04), white);
          ep1.position.set(-0.14, 0.19, 0.14);
          const ep2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 0.04), white);
          ep2.position.set(-0.16, 0.13, 0.14);
          earPivot.add(ep1, ep2);
        }
        neck.add(earPivot);
        v5Ears.push(earPivot);
      });
      this.heroParts.ears = v5Ears;
      J.earL = v5Ears[0];
      J.earR = v5Ears[1];
    }

    let frontPts = V5_FRONT_HAIR;
    let backPts = V5_BACK_MANE;
    let frontDf = 0.05;
    let frontDb = 0.08;
    let extra = null;

    if (id === 'bob') {
      frontPts = BOB_FRONT;
      backPts = BOB_BACK;
    } else if (id === 'hime') {
      frontPts = HIME_FRONT;
      backPts = HIME_BACK;
      frontDf = 0.06;
      frontDb = 0.10;
    } else if (id === 'mop') {
      frontPts = MOP_FRONT;
      backPts = scalePts(V5_BACK_MANE, 1.02, 1.08);
    } else if (id === 'pony') {
      frontPts = BOB_FRONT;
      backPts = scalePts(V5_BACK_MANE, 0.80, 0.78);
      extra = () => {
        const tail = ext2D(PONYTAIL_PTS, 0.06, 0.18, ink, outW);
        tail.position.set(0.0, 0.28, -0.32);
        tail.rotation.z = -0.16;
        neck.add(tail);
        this.hairTails.push(tail);
      };
    } else if (id === 'buns') {
      frontPts = V5_FRONT_HAIR;
      backPts = scalePts(V5_BACK_MANE, 0.80, 0.80);
      extra = () => {
        [-1, 1].forEach((s) => {
          const bun = pPart(new THREE.SphereGeometry(0.23, 12, 9), ink, outW);
          bun.position.set(s * 0.55, 0.80, 0.02);
          neck.add(bun);
        });
      };
    } else if (id === 'long') {
      frontPts = V5_FRONT_HAIR;
      backPts = scalePts(V5_BACK_MANE, 0.98, 1.0).map(([x, y]) => [x, y < 0 ? y * 1.55 : y * 0.94]);
    } else if (id === 'spiky') {
      frontPts = V5_FRONT_HAIR;
      backPts = scalePts(V5_BACK_MANE, 1.12, 1.12);
    }

    const frontHair = ext2D(frontPts, frontDf, frontDb, ink, outW);
    frontHair.position.z = 0.22;
    neck.add(frontHair);
    this.heroParts.frontHair = frontHair;

    const backManePivot = new THREE.Group();
    backManePivot.position.set(0, 0.20, -0.14);
    const backMane = ext2D(backPts, 0.06, 0.24, ink, outW);
    backMane.position.y = -0.20;
    backManePivot.add(backMane);
    neck.add(backManePivot);
    this.heroParts.mane = backManePivot;
    J.mane = backManePivot;

    if (extra) extra();
  }

  buildAccessory(neck, m) {
    const id = this.config.accessory;
    if (id === 'none') return;
    const ink = MAT.ink;
    const paper = MAT.paper;
    const oL = MAT.outlineLight;
    const oD = MAT.outlineDark;

    if (id === 'bunny') {
      // Plush bunny: one round body, two tall ears and a red nose.
      const bunny = new THREE.Group();
      bunny.position.set(0, 1.02, 0.05);
      bunny.scale.setScalar(1.18);
      neck.add(bunny);
      addThick(bunny, new THREE.SphereGeometry(0.18, 14, 10), paper, oD, null, null, [1.15, 0.9, 1.0]);
      for (const s of [-1, 1]) {
        addThick(bunny, new THREE.SphereGeometry(0.062, 9, 8), paper, oD, [s * 0.08, 0.24, 0], [0, 0, -s * 0.22], [0.8, 2.3, 0.8]);
      }
      addMesh(bunny, new THREE.SphereGeometry(0.03, 8, 6), MAT.solidSignal, [0, -0.01, 0.175], null, [1.2, 0.85, 0.6]);
      return;
    }

    if (id === 'bow') {
      // Hair bow: knot and two wings, nothing else.
      const bow = new THREE.Group();
      bow.position.set(0.30, 0.93, 0.12);
      bow.rotation.set(0.05, 0.25, -0.32);
      neck.add(bow);
      addThick(bow, new THREE.SphereGeometry(0.072, 9, 7), MAT.signal, MAT.outlineSignal);
      addThick(bow, new THREE.ConeGeometry(0.14, 0.30, 4), MAT.signal, MAT.outlineSignal, [-0.16, 0.0, 0], [0, 0, Math.PI / 2]);
      addThick(bow, new THREE.ConeGeometry(0.14, 0.30, 4), MAT.signal, MAT.outlineSignal, [0.16, 0.0, 0], [0, 0, -Math.PI / 2]);
      return;
    }

    if (id === 'star-clip') {
      // One bold star clip.
      addThick(neck, starShapeGeo(0.20, 0.09, 0.06), MAT.signal, MAT.outlineSignal, [-0.58, 0.60, 0.36], [0.12, -0.18, 0.25]);
      return;
    }

    if (id === 'horns') {
      // One clean cone per horn.
      for (const s of [-1, 1]) {
        addThick(neck, new THREE.ConeGeometry(0.12, 0.58, 6), ink, oL, [s * 0.25, 1.06, 0.04], [0, 0, s * -0.24], null, true);
      }
      return;
    }

    if (id === 'halo') {
      const halo = addThick(neck, new THREE.TorusGeometry(0.33, 0.036, 8, 28), MAT.signal, MAT.outlineSignal, [0, 1.42, 0.0], [Math.PI / 2, 0, 0]);
      this.floating.push({ obj: halo, baseY: 1.42, amp: 0.045, speed: 2.2, spin: 0.35 });
      return;
    }

    if (id === 'cat-ears') {
      for (const s of [-1, 1]) {
        addThick(neck, new THREE.ConeGeometry(0.16, 0.34, 4), ink, oL, [s * 0.30, 0.90, 0.02], [0, 0, s * -0.28]);
        const inner = addMesh(neck, new THREE.ConeGeometry(0.085, 0.21, 4), MAT.signal, [s * 0.295, 0.905, 0.095], [0, 0, s * -0.28]);
        inner.scale.set(1, 1, 0.55);
      }
    }
  }

  applyPoseImmediately() {
    const pose = POSES[this.pose] || POSES.stand;
    for (const key of Object.keys(pose)) {
      const j = this.J[key];
      if (!j) continue;
      j.rotation.set(pose[key][0], pose[key][1], pose[key][2]);
      this._jointCur[key] = [...pose[key]];
    }
  }

  updateRigOverlay() {
    this.root.updateMatrixWorld(true);
    const v = new THREE.Vector3();

    const lp = [];
    for (const [a, b] of this.links) {
      const ja = this.J[a];
      const jb = this.J[b];
      if (!ja || !jb) continue;
      ja.getWorldPosition(v);
      this.root.worldToLocal(v);
      lp.push(v.x, v.y, v.z);
      jb.getWorldPosition(v);
      this.root.worldToLocal(v);
      lp.push(v.x, v.y, v.z);
    }
    this.rigLines.geometry.dispose();
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    this.rigLines.geometry = lg;

    const dp = [];
    for (const key of this.dotKeys) {
      const j = this.J[key];
      if (!j) continue;
      j.getWorldPosition(v);
      this.root.worldToLocal(v);
      dp.push(v.x, v.y, v.z);
    }
    this.rigDots.geometry.dispose();
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
    this.rigDots.geometry = dg;
  }

  update(time, dt) {
    this.elapsed = time;
    updateShaderTime(time);
    const pose = POSES[this.pose] || POSES.stand;
    const idle = {
      torso: [Math.sin(time * 1.6) * 0.012, Math.sin(time * 0.55) * 0.03, 0],
      head: [Math.sin(time * 0.8) * 0.016, Math.sin(time * 0.45 + 0.6) * 0.075, Math.sin(time * 0.62) * 0.025],
      body: [0, Math.sin(time * 0.5) * 0.018, Math.sin(time * 0.7) * 0.006],
      armL: [Math.sin(time * 1.1) * 0.02, 0, Math.sin(time * 1.25) * 0.03],
      armR: [Math.sin(time * 1.1 + 0.7) * 0.02, 0, Math.sin(time * 1.25 + 0.7) * 0.03],
      elbowL: [0, 0, Math.sin(time * 1.1 + 0.3) * 0.03],
      elbowR: [0, 0, Math.sin(time * 1.1 + 1.0) * 0.03],
      wristL: [0, 0, 0],
      wristR: [0, 0, 0],
      legL: [0, 0, 0],
      legR: [0, 0, 0],
      kneeL: [0, 0, 0],
      kneeR: [0, 0, 0],
      ankleL: [0, 0, 0],
      ankleR: [0, 0, 0],
    };
    if (this.pose === 'wave') {
      idle.elbowR[2] += Math.sin(time * 6.5) * 0.3;
      idle.wristR[2] += Math.sin(time * 6.5 + 0.6) * 0.12;
    }
    if (this.reactAmp > 0.001) {
      this.reactT += dt;
      const rt = this.reactT;
      const decay = Math.max(0, 1 - rt / 0.95);
      const spring = Math.sin(rt * 15.0) * decay * this.reactAmp;
      const wobble = Math.sin(rt * 9.0 + 0.4) * decay * this.reactDir;
      idle.armL[2] -= spring * 0.46;
      idle.armR[2] += spring * 0.46;
      idle.elbowL[2] += Math.abs(spring) * 0.26;
      idle.elbowR[2] += Math.abs(spring) * 0.26;
      idle.head[2] += wobble * 0.11;
      idle.head[1] += wobble * 0.13;
      idle.torso[2] -= spring * 0.035;
      idle.body[1] -= wobble * 0.05;
      if (rt > 0.95) this.reactAmp = 0;
    }
    if (this.pose === 'sass') idle.head[2] += Math.sin(time * 0.9) * 0.03;
    if (this.pose === 'stand') {
      idle.legL[2] += Math.sin(time * 0.9) * 0.012;
      idle.legR[2] -= Math.sin(time * 0.9) * 0.012;
    }

    const k = 1 - Math.exp(-dt * 8.5);
    for (const key of Object.keys(pose)) {
      const j = this.J[key];
      if (!j) continue;
      const cur = this._jointCur[key] || (this._jointCur[key] = [0, 0, 0]);
      const tgt = pose[key];
      const idl = idle[key] || [0, 0, 0];
      cur[0] += (tgt[0] + idl[0] - cur[0]) * k;
      cur[1] += (tgt[1] + idl[1] - cur[1]) * k;
      cur[2] += (tgt[2] + idl[2] - cur[2]) * k;
      j.rotation.set(cur[0], cur[1], cur[2]);
    }

    // Breathing bob on the whole hero root.
    if (this.heroParts.root) {
      this.heroParts.root.position.y = this.baseRootY + Math.sin(time * 1.6) * 0.012;
    }

    // Procedural micro-life from rat-v3-world.js: ear twitches + independent ear sway.
    this.nextEarTwitch -= dt;
    if (this.nextEarTwitch <= 0) {
      this.nextEarTwitch = 2.4 + Math.random() * 3.4;
      if (Math.random() < 0.5) this.earTwitchL = 1.0;
      else this.earTwitchR = 1.0;
    }
    this.earTwitchL = Math.max(0, this.earTwitchL - dt * 5.2);
    this.earTwitchR = Math.max(0, this.earTwitchR - dt * 5.2);
    const ears = this.heroParts.ears;
    if (ears.length === 2) {
      const twL = Math.sin(this.earTwitchL * Math.PI) * 0.24;
      const twR = Math.sin(this.earTwitchR * Math.PI) * 0.24;
      const ek = Math.min(1, dt * 14.0);
      ears[0].rotation.z = lerpAngle(ears[0].rotation.z, 0.12 + twL, ek);
      ears[1].rotation.z = lerpAngle(ears[1].rotation.z, -0.12 - twR, ek);
    }

    // Spring-damped back mane & wireframe skirt follow-through.
    const dtC = Math.min(0.05, dt);
    const manePivot = this.heroParts.mane;
    if (manePivot) {
      const targetManeZ = -this.J.head.rotation.z * 0.85 + Math.sin(time * 2.1 + 0.4) * 0.035;
      this.maneVelZ += ((targetManeZ - this.maneRotZ) * 48 - this.maneVelZ * 7.5) * dtC;
      this.maneRotZ += this.maneVelZ * dtC;
      manePivot.rotation.z = this.maneRotZ;
      manePivot.rotation.x = lerpAngle(manePivot.rotation.x, -this.J.torso.rotation.x * 0.5, dt * 8.0);
    }
    const skirtPivot = this.heroParts.skirt;
    if (skirtPivot) {
      const targetSkirtZ = -this.J.body.rotation.z * 0.9 + Math.sin(time * 2.2) * 0.02;
      this.skirtVelZ += ((targetSkirtZ - this.skirtRotZ) * 52 - this.skirtVelZ * 8.0) * dtC;
      this.skirtRotZ += this.skirtVelZ * dtC;
      skirtPivot.rotation.z = this.skirtRotZ;
      skirtPivot.rotation.x = lerpAngle(skirtPivot.rotation.x, 0, dt * 8.0);
    }

    // Ponytail / extra hair follows the same loose sway.
    for (const t of this.hairTails) {
      t.rotation.x = Math.sin(time * 1.7) * 0.045;
    }

    for (const f of this.floating) {
      f.obj.position.y = f.baseY + Math.sin(time * f.speed) * f.amp;
      f.obj.rotation.z = Math.sin(time * f.spin) * 0.12;
    }
    if (this.facePlane) {
      this.facePlane.position.y = 0.28 + Math.sin(time * 2.4) * 0.004;
    }

    // Natural random blink, matching the V5 hero's 0.13s blink timer.
    this.nextBlink -= dt;
    if (this.nextBlink <= 0 && this.blinkTimer <= 0) {
      this.blinkTimer = 0.13;
      this.nextBlink = 3.1 + Math.random() * 2.5;
      this.lastBlink = true;
      this.refreshFace();
    }
    if (this.blinkTimer > 0) {
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.lastBlink = false;
        this.refreshFace();
      }
    }


    if (this.rigVisible) this.updateRigOverlay();
  }

  getFocusHeight() {
    return this.height * 0.5;
  }
}

  global.RatDoll = {
    FPEDoll, drawFace, MAT, SHARED, fillMats, outlineMats, heroOutlineMats,
    makeThickPart, autoOutline, setPattern, applyLook, updateShaderTime, envTint, styleRoom,
    SHADER_MODES, PATTERNS, PALETTES, PROPORTIONS, DEFAULT_PROPORTIONS, clampProportion,
    HAIR_STYLES, TOP_STYLES, BOTTOM_STYLES, HAND_STYLES, SHOE_STYLES, ACCESSORY_STYLES,
    POSE_STYLES, DEFAULT_CONFIG, PART_GROUPS, EYE_STYLES, MOUTH_STYLES,
    FACE_VERT, FACE_FRAG
  };
})(typeof window !== 'undefined' ? window : globalThis);
