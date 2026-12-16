import * as THREE from 'three';
import { SHADER_MODES } from './materials.js';

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// All grading runs in display (sRGB) space after a render-target pass, so every
// style covers the room, props, poster, floor and doll in one final image.
const FRAG = /* glsl */ `
uniform sampler2D uTex;
uniform vec2 uRes;
uniform vec2 uOutRes;
uniform float uTime;
uniform float uStyle;
uniform float uAspect;
uniform vec3 uAccent;
uniform vec3 uBg1;
uniform vec3 uBg2;
varying vec2 vUv;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float bayer4(vec2 p) {
  vec2 f = floor(mod(p, 4.0));
  float x = f.x, y = f.y;
  float a = mod(x + y * 2.0, 4.0);
  float b = mod(x * 2.0 + y, 4.0);
  // 4x4 ordered dither matrix packed as values 0..15.
  float v = 0.0;
  if (y < 1.0) v = x < 1.0 ? 0.0 : x < 2.0 ? 8.0 : x < 3.0 ? 2.0 : 10.0;
  else if (y < 2.0) v = x < 1.0 ? 12.0 : x < 2.0 ? 4.0 : x < 3.0 ? 14.0 : 6.0;
  else if (y < 3.0) v = x < 1.0 ? 3.0 : x < 2.0 ? 11.0 : x < 3.0 ? 1.0 : 9.0;
  else v = x < 1.0 ? 15.0 : x < 2.0 ? 7.0 : x < 3.0 ? 13.0 : 5.0;
  return (v + 0.5) / 16.0;
}

vec3 lin2srgb(vec3 c) {
  c = max(c, vec3(0.0));
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}

vec3 sampleLin(vec2 uv) {
  return lin2srgb(texture2D(uTex, uv).rgb);
}

vec3 sampleSoft(vec2 uv, float radius) {
  vec2 px = vec2(0.7071, 0.7071) * radius / uRes;
  vec3 s = texture2D(uTex, uv).rgb * 0.22;
  s += texture2D(uTex, uv + px).rgb * 0.11;
  s += texture2D(uTex, uv - px).rgb * 0.11;
  s += texture2D(uTex, uv + vec2(px.x, -px.y)).rgb * 0.11;
  s += texture2D(uTex, uv + vec2(-px.x, px.y)).rgb * 0.11;
  s += texture2D(uTex, uv + vec2(px.x * 2.2, 0.0)).rgb * 0.085;
  s += texture2D(uTex, uv - vec2(px.x * 2.2, 0.0)).rgb * 0.085;
  s += texture2D(uTex, uv + vec2(0.0, px.y * 2.2)).rgb * 0.085;
  s += texture2D(uTex, uv - vec2(0.0, px.y * 2.2)).rgb * 0.085;
  return lin2srgb(s);
}

vec3 bloomOf(vec2 uv) {
  vec3 b = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.785398;
    vec2 d = vec2(cos(a), sin(a));
    b += lin2srgb(texture2D(uTex, uv + d * 8.0 / uRes).rgb);
    b += lin2srgb(texture2D(uTex, uv + d * 21.0 / uRes).rgb) * 0.7;
  }
  b /= 13.6;
  return max(b - vec3(0.52), vec3(0.0)) * 1.55;
}

vec3 contrast(vec3 c, float k) {
  return clamp((c - 0.5) * k + 0.5, 0.0, 1.0);
}

void main() {
  vec2 uv = vUv;
  vec3 s = sampleLin(uv);
  vec3 col = s;
  float vig = 1.0 - smoothstep(0.28, 1.05, length((uv - 0.5) * vec2(1.0, 0.92)));
  float grain = hash21(gl_FragCoord.xy + floor(uTime * 24.0)) - 0.5;

  if (uStyle < 0.5) {
    // 00 PLUSHIE — soft felt diffusion, fuzzy edge halo, peach bloom, toy warmth.
    vec3 soft = sampleSoft(uv, 6.0);
    vec3 halo = sampleSoft(uv, 15.0);
    vec3 passGlow = max(soft - vec3(0.6), vec3(0.0)) * 0.8;
    col = mix(s, soft, 0.24);
    col = col * vec3(1.04, 0.968, 1.0) + vec3(0.013, 0.006, 0.011);
    col += passGlow * vec3(1.0, 0.82, 0.9) * 0.34;
    col += halo * vec3(1.0, 0.82, 0.9) * (1.0 - vig) * 0.11;
    // Soft felt flecks across the frame.
    float fleck = hash21(floor(gl_FragCoord.xy * 0.42));
    col += (fleck - 0.5) * 0.035;
    col = mix(col, col + vec3(0.055, 0.03, 0.045), (1.0 - vig) * 0.85);
    col += grain * 0.03;
    col = mix(col, col * vec3(1.04, 0.96, 1.0), 0.35);
  } else if (uStyle < 1.5) {
    // 01 V5 HERO CLAY — crisp hero grade, mild bloom, paper tooth, dark lens edge.
    vec3 bloom = bloomOf(uv);
    col = contrast(s, 1.09);
    col += bloom * vec3(0.82, 0.9, 1.0) * 0.46;
    col += grain * 0.018;
    col = mix(col, col * vec3(1.02, 1.0, 0.98), 0.4);
    col = mix(col, vec3(0.02, 0.025, 0.04), (1.0 - vig) * 0.44);
  } else if (uStyle < 2.5) {
    // 02 PSX 32-BIT — low-res source, 15-bit ordered dither, scan grid, edge vignette.
    vec3 q = s;
    float b = bayer4(gl_FragCoord.xy);
    q = floor(clamp(q + (b - 0.5) / 22.0, 0.0, 1.0) * 31.0 + 0.5) / 31.0;
    float grid = mod(floor(gl_FragCoord.y), 3.0) < 0.5 ? 0.9 : 1.02;
    q *= grid;
    q = contrast(q, 1.09);
    q = mix(q, q * vec3(1.06, 0.98, 1.05) + vec3(0.01, 0.004, 0.016), 0.55);
    // 15-bit palette stepping on the red and blue channels for a chunky 32-bit read.
    q = mix(q, floor(q * 24.0 + 0.5) / 24.0, 0.3);
    q = mix(q, uBg1 * 0.35, (1.0 - vig) * 0.35);
    col = q;
  } else if (uStyle < 3.5) {
    // 03 COZY GOLD — golden hour wash, god rays, big soft bloom, drifting bokeh.
    vec3 soft = sampleSoft(uv, 9.0);
    vec3 bloom = bloomOf(uv);
    col = mix(s, soft, 0.24);
    col = col * vec3(1.065, 0.985, 0.87) + vec3(0.035, 0.018, 0.0);
    col += bloom * vec3(1.0, 0.68, 0.32) * 0.62;
    // light leak from upper right.
    float leak = 1.0 - smoothstep(0.0, 0.98, length((uv - vec2(1.03, 1.02)) * vec2(1.0, 1.15)));
    col += vec3(1.0, 0.55, 0.2) * leak * 0.19;
    // Slanted god rays falling from the upper right corner.
    float ra = atan((uv.y - 1.04) * 1.05, (1.03 - uv.x) * 1.2);
    float rays = 0.5 + 0.5 * sin(ra * 21.0 + sin(ra * 6.0 + uTime * 0.2) * 1.8);
    float rayFall = 1.0 - smoothstep(0.05, 1.25, length((uv - vec2(1.02, 1.0)) * vec2(0.85, 1.0)));
    col += vec3(1.0, 0.64, 0.3) * rays * rayFall * 0.11;
    // drifting warm bokeh.
    float bokeh = 0.0;
    for (int i = 0; i < 9; i++) {
      float fi = float(i);
      vec2 p = vec2(hash21(vec2(fi, 1.7)), hash21(vec2(fi, 8.1)));
      p.x = fract(p.x + sin(uTime * 0.05 + fi * 2.1) * 0.035);
      p.y = fract(p.y + cos(uTime * 0.04 + fi * 1.3) * 0.03);
      float d = length((uv - p) * vec2(uAspect, 1.0));
      bokeh += (1.0 - smoothstep(0.008, 0.05 + fi * 0.005, d)) * (0.14 + 0.07 * sin(uTime * 0.7 + fi * 2.3));
    }
    col += vec3(1.0, 0.74, 0.38) * bokeh * 0.72;
    col += grain * 0.034;
    col = mix(col, vec3(0.08, 0.04, 0.02), (1.0 - vig) * 0.52);
  } else if (uStyle < 4.5) {
    // 04 PAPER CUT — matte paper tooth, fibre wash, ink registration, cream edge.
    float tooth = hash21(floor(vUv * uRes * vec2(0.21, 0.16))) - 0.5;
    float fibre = hash21(vec2(floor(vUv.y * uRes.y * 0.34), floor(vUv.x * 20.0))) - 0.5;
    vec3 fr = sampleLin(uv + vec2(0.0011, 0.0004));
    vec3 fb = sampleLin(uv - vec2(0.0011, 0.0005));
    col = vec3(mix(s.r, fr.r, 0.11), s.g, mix(s.b, fb.b, 0.11));
    // Posterised cut-paper planes with a cream stock wash.
    col = floor(col * 6.5 + 0.5) / 6.5;
    col = mix(col, vec3(0.98, 0.93, 0.84), 0.1);
    col *= vec3(1.03, 1.0, 0.95);
    col += (tooth * 0.09 + fibre * 0.065);
    // Sharp paper-cut shadow under bright edges.
    vec3 sh = sampleLin(uv + vec2(0.0022, 0.0022));
    float cut = smoothstep(0.06, 0.0, abs(dot(sh, vec3(0.33)) - dot(s, vec3(0.33))));
    col *= 1.0 - cut * 0.16;
    col = mix(col, vec3(0.96, 0.91, 0.82), (1.0 - vig) * 0.36);
    col = contrast(col, 1.03);
  } else if (uStyle < 5.5) {
    // 05 HALFTONE — bold printed ink, rotated Ben-Day screen, colour offset, cream stock.
    vec3 fr = sampleLin(uv + vec2(0.0012, 0.0006));
    vec3 fb = sampleLin(uv - vec2(0.0012, -0.0008));
    col = vec3(fr.r, s.g, fb.b);
    col = contrast(col, 1.13);
    // 30-degree rotated ben-day screen, heavier in midtones, with a second red-ink pass.
    mat2 rot = mat2(0.866, -0.5, 0.5, 0.866);
    vec2 dg = rot * gl_FragCoord.xy * 0.5;
    float dotMask = 1.0 - smoothstep(0.22, 0.44, length(fract(dg) - 0.5));
    float lumS = dot(col, vec3(0.3, 0.59, 0.11));
    float mid = smoothstep(0.12, 0.48, lumS) * (1.0 - smoothstep(0.62, 1.0, lumS));
    col = mix(col, col * 0.66, dotMask * mid * 0.44);
    vec2 dg2 = rot * (gl_FragCoord.xy + vec2(2.6, 1.4)) * 0.5;
    float dotMask2 = 1.0 - smoothstep(0.14, 0.32, length(fract(dg2) - 0.5));
    col = mix(col, col * vec3(1.08, 0.76, 0.7), dotMask2 * mid * 0.17);
    col = mix(col, vec3(0.97, 0.92, 0.83), 0.06);
    col += grain * 0.02;
    col = mix(col, vec3(0.05, 0.035, 0.03), (1.0 - vig) * 0.38);
  } else if (uStyle < 6.5) {
    // 06 GRAPHITE — warm sketch paper, charcoal cross-hatch, paper tooth, matte lens.
    float lum = dot(s, vec3(0.3, 0.59, 0.11));
    float hatchA = step(0.52, fract((gl_FragCoord.x + gl_FragCoord.y) * 0.26));
    float hatchB = step(0.5, fract((gl_FragCoord.x - gl_FragCoord.y) * 0.31));
    float hatchC = step(0.55, fract((gl_FragCoord.x * 1.0 + gl_FragCoord.y * 0.35) * 0.4));
    col = mix(vec3(lum), s, 0.14) * vec3(1.03, 0.985, 0.92);
    col += vec3(0.92, 0.88, 0.8) * 0.035;
    float shadow = 1.0 - smoothstep(0.16, 0.64, lum);
    col = mix(col, col * (0.8 + 0.2 * hatchA), shadow * 0.52);
    col = mix(col, col * (0.86 + 0.14 * hatchB), shadow * 0.38);
    col = mix(col, col * (0.9 + 0.1 * hatchC), shadow * 0.26);
    float paper = hash21(floor(vUv * uRes * 0.25)) - 0.5;
    float tooth = hash21(floor(vUv * uRes * vec2(0.55, 0.4))) - 0.5;
    col += paper * 0.085 + tooth * 0.045 + grain * 0.02;
    col = mix(col, vec3(0.86, 0.82, 0.74), (1.0 - vig) * 0.3);
    col = contrast(col, 1.07);
  } else if (uStyle < 7.5) {
    // 07 BLUEPRINT — cyanotype duotone, schematic grid, fold creases, scan sweep.
    float lum = dot(s, vec3(0.3, 0.59, 0.11));
    vec3 bDeep = vec3(0.012, 0.115, 0.19);
    vec3 bCyan = vec3(0.3, 0.72, 0.88);
    vec3 bIce = vec3(0.86, 0.98, 1.0);
    col = mix(bDeep, bCyan, smoothstep(0.03, 0.55, lum));
    col = mix(col, bIce, smoothstep(0.52, 0.95, lum));
    vec2 sc = vUv * vec2(uAspect, 1.0) * 26.0;
    vec2 gf = abs(fract(sc) - 0.5);
    float gridLine = smoothstep(0.465, 0.5, max(gf.x, gf.y));
    vec2 sg = abs(fract(sc / 5.0) - 0.5);
    float gridMajor = smoothstep(0.48, 0.5, max(sg.x, sg.y));
    col = mix(col, bIce, gridLine * 0.14 + gridMajor * 0.22);
    float foldX = 1.0 - smoothstep(0.0, 0.012, abs(vUv.x - 0.5));
    float foldY = 1.0 - smoothstep(0.0, 0.010, abs(vUv.y - 0.52));
    col += vec3(0.24, 0.52, 0.68) * (foldX + foldY) * 0.16;
    // Sweeping scanner line across the sheet.
    float sweepY = fract(uTime * 0.075);
    float sweep = 1.0 - smoothstep(0.0, 0.024, abs(vUv.y - sweepY));
    col += vec3(0.45, 0.88, 1.0) * sweep * 0.075;
    col = mix(col, bDeep * 0.7, (1.0 - vig) * 0.55);
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    return;
  } else {
    // 08 CRT.CSS — barrel glass, chromatic ghosting, scanlines, tear glitches, rolling bar.
    vec2 cuv = uv * 2.0 - 1.0;
    cuv += cuv * dot(cuv, cuv) * 0.045;
    vec2 guv = cuv * 0.5 + 0.5;
    // Horizontal tracking tear bands.
    float tearSeed = floor(uTime * 5.0);
    float tearBand = step(0.975, hash21(vec2(tearSeed, floor(vUv.y * 70.0))));
    guv.x += tearBand * (hash21(vec2(tearSeed, 3.3)) - 0.5) * 0.011;
    float rgbShift = 1.0 + tearBand * 1.7;
    float inside = step(0.0, guv.x) * step(guv.x, 1.0) * step(0.0, guv.y) * step(guv.y, 1.0);
    vec2 ca = vec2(0.0024, 0.0006) * rgbShift;
    vec3 r = sampleLin(guv + ca);
    vec3 g = sampleLin(guv);
    vec3 b = sampleLin(guv - ca);
    vec3 rgb = vec3(r.r, g.g, b.b);
    float lum = dot(rgb, vec3(0.3, 0.59, 0.11));
    vec3 green = vec3(lum * 0.56, lum * 1.06, lum * 0.68);
    col = mix(rgb, green, 0.42);
    col += vec3(0.02, 0.1, 0.05) * lum * 0.5;
    // glow around bright phosphor.
    vec3 soft = sampleSoft(clamp(guv, 0.001, 0.999), 7.0);
    col += max(soft - vec3(0.5), vec3(0.0)) * vec3(0.35, 1.0, 0.6) * 0.55;
    // scanlines in output pixels.
    float scan = 0.74 + 0.26 * sin(gl_FragCoord.y * 2.35 + uTime * 5.0);
    col *= scan;
    // rolling refresh bar.
    float roll = 1.0 - smoothstep(0.0, 0.035, abs(fract(guv.y * 1.0 - uTime * 0.13) - 0.5));
    col += vec3(0.18, 0.55, 0.32) * roll * 0.14;
    // flicker + noise.
    col *= 0.97 + 0.03 * sin(uTime * 37.0);
    col += vec3(0.05, 0.16, 0.09) * grain * 0.55;
    // glass vignette + bezel.
    vec2 edge = abs(guv - 0.5) * 2.0;
    float bezel = (1.0 - smoothstep(0.94, 1.0, edge.x)) * (1.0 - smoothstep(0.94, 1.0, edge.y));
    float tube = 1.0 - smoothstep(0.45, 1.32, length((guv - 0.5) * vec2(1.05, 1.0) * 2.0));
    col *= mix(0.55, 1.0, tube);
    col = mix(vec3(0.003, 0.012, 0.007), col, inside * bezel);
    col = mix(col, vec3(0.02, 0.05, 0.035), (1.0 - vig) * 0.12);
  }

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export class PostFX {
  constructor(renderer) {
    this.renderer = renderer;
    this.enabled = true;
    this.target = new THREE.WebGLRenderTarget(2, 2, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
      generateMipmaps: false,
    });
    this.target.texture.generateMipmaps = false;
    this.passScene = new THREE.Scene();
    this.passCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        uTex: { value: this.target.texture },
        uRes: { value: new THREE.Vector2(2, 2) },
        uOutRes: { value: new THREE.Vector2(2, 2) },
        uTime: { value: 0 },
        uStyle: { value: 1 },
        uAspect: { value: 1 },
        uAccent: { value: new THREE.Color('#ffcf4a') },
        uBg1: { value: new THREE.Color('#0b1110') },
        uBg2: { value: new THREE.Color('#192621') },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    quad.frustumCulled = false;
    this.passScene.add(quad);
    this._buf = new THREE.Vector2();
    this._css = new THREE.Vector2();
    this._rtSize = new THREE.Vector2();
    this._res = new THREE.Vector2();
  }

  resize() {
    const r = this.renderer;
    r.getDrawingBufferSize(this._buf);
    r.getSize(this._css);
    const styleId = SHADER_MODES[this.mat.uniforms.uStyle.value]?.id || 'clay';
    let w, h, filter;
    if (styleId === 'psx') {
      // Render into a chunky 32-bit framebuffer, then nearest-upscale to screen.
      w = Math.max(240, Math.round(this._css.x * 0.36));
      h = Math.max(180, Math.round(this._css.y * 0.36));
      filter = THREE.NearestFilter;
    } else {
      w = Math.max(2, Math.round(this._buf.x));
      h = Math.max(2, Math.round(this._buf.y));
      filter = THREE.LinearFilter;
    }
    if (w !== this._rtSize.x || h !== this._rtSize.y || this.target.texture.magFilter !== filter) {
      this.target.setSize(w, h);
      this.target.texture.magFilter = filter;
      this.target.texture.minFilter = filter;
      this.target.texture.needsUpdate = true;
      this._rtSize.set(w, h);
    }
    this._res.set(w, h);
    this.mat.uniforms.uRes.value.copy(this._res);
    this.mat.uniforms.uOutRes.value.copy(this._buf);
    this.mat.uniforms.uAspect.value = w / h;
  }

  /**
   * Render the scene into the style framebuffer, then draw the full-screen
   * grade so the shader covers the entire environment and the doll together.
   */
  render(scene, camera, opts) {
    const r = this.renderer;
    const styleIndex = opts.styleIndex ?? 1;
    const u = this.mat.uniforms;
    u.uTime.value = opts.time ?? 0;
    u.uStyle.value = styleIndex;
    if (opts.accent) u.uAccent.value.set(opts.accent);
    if (opts.bg1) u.uBg1.value.set(opts.bg1);
    if (opts.bg2) u.uBg2.value.set(opts.bg2);
    this.resize();

    const prevTarget = r.getRenderTarget();
    const prevAutoClear = r.autoClear;
    r.autoClear = true;
    // Opaque styled clear so the filter also paints the room atmosphere.
    r.setRenderTarget(this.target);
    r.setClearColor(opts.clearColor || '#0b1110', 1);
    r.clear();
    r.render(scene, camera);
    r.setRenderTarget(prevTarget);
    r.setClearColor(0x000000, 1);
    r.render(this.passScene, this.passCamera);
    r.autoClear = prevAutoClear;
  }
}
