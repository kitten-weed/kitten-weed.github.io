import * as THREE from 'three';

// Character tables come from the shared character module (one source of truth).
const RC = (typeof window !== 'undefined' && window.RatCharacter) || null;
if (!RC) throw new Error('Shared rat-character.js must load before r4tmaker modules');
export const PALETTES = RC.PALETTES;
export const COLOR_TARGETS = RC.COLOR_TARGETS;
export const COLOR_CHANNELS = RC.COLOR_CHANNELS;
export const COLOR_SWATCHES = RC.COLOR_SWATCHES;
export const BODY_TONES = RC.BODY_TONES;
export const SHADER_MODES = RC.SHADER_MODES;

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
export const PATTERNS = RC.PATTERNS;

export const SHARED = {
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
  #include <colorspace_fragment>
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
  #include <colorspace_fragment>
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
  #include <colorspace_fragment>
}
`;

export const FACE_VERT = /* glsl */ `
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

export const FACE_FRAG = /* glsl */ `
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
  #include <colorspace_fragment>
}
`;

function finishMat(mat, slot) {
  mat.userData = { slot, fill: true };
  return mat;
}

export const fillMats = [];
export const outlineMats = [];
export const heroOutlineMats = [];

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

export const MAT = {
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

export function autoOutline(fillMat) {
  const slot = fillMat.userData.slot;
  if (slot === 'signal') return MAT.outlineSignal;
  if (slot === 'ink' || slot === 'solidInk') return MAT.outlineLight;
  return MAT.outlineDark;
}

export function makeThickPart(geo, fillMat, outMat, addWire = false) {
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
  #include <colorspace_fragment>
}
`;

export function makePropMaterial(src, seed = 0.5) {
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
export function stylizeProp(root, seed = 0.5) {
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

export function setPattern(index) {
  SHARED.uPattern.value = Math.max(0, Math.min(PATTERNS.length - 1, Math.round(Number(index) || 0)));
}

export function applyLook({ styleIndex, paletteIndex, tone, env = false }) {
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

export function updateShaderTime(t) {
  SHARED.uTime.value = t;
}

export function envTint(styleId) {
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
export function styleRoom(room, styleId) {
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
