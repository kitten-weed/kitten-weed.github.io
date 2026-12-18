/*
 * RATRNG main game script (classic script, no modules/build step).
 * Save key: localStorage['ratrng_5250_v13'].
 * Progress hooks: saveState() writes the save, then reportUnlocks() sends the
 * metrics RatUnlocks cares about (distance, rarest tag odds, chests, unique tags,
 * HARD clears, 5D ascensions). The hello toast fires from RatUnlocks.report().
 * Legacy rules: keep the save key and field names stable, read every loaded
 * field defensively, and add new state fields with defaults in the state object.
 */
(function () {
'use strict';
if (typeof THREE === 'undefined') {
return;
}
// In-game stage palettes come from ./rat-palettes.js: the shared RatCharacter
// palette table plus RATRNG's explicit legacy delta (order is the palette save index).
const PALETTES = window.RatRngPalettes;
const SHARED_UNIFORMS = {
uTime: { value: 0.0 },
uColorG: { value: new THREE.Color(PALETTES[0].g) },
uColorM: { value: new THREE.Color(PALETTES[0].m) },
uColorA: { value: new THREE.Color(PALETTES[0].a) },
uColorS: { value: new THREE.Color(PALETTES[0].s) },
uColorR: { value: new THREE.Color(PALETTES[0].r) },
uLightDir: { value: new THREE.Vector3(0.35, 0.72, 0.85).normalize() }
};
const CLAY_VERT = `
varying vec3 vN;
varying vec3 vV;
void main() {
vec4 mv = modelViewMatrix * vec4(position, 1.0);
vN = normalize(normalMatrix * normal);
vV = normalize(-mv.xyz);
gl_Position = projectionMatrix * mv;
}
`;
const CLAY_FRAG = `
uniform vec3 uColorG;
uniform vec3 uColorM;
uniform vec3 uColorA;
uniform vec3 uColorS;
uniform vec3 uLightDir;
uniform float uTone;
varying vec3 vN;
varying vec3 vV;
void main() {
vec3 N = normalize(vN);
vec3 V = normalize(vV);
vec3 L = normalize(uLightDir);
float d = dot(N, L) * 0.5 + 0.5;
float rim = 1.0 - max(0.0, dot(N, V));
vec3 col;
if (uTone < 0.5) {
col = mix(uColorS, uColorA, smoothstep(0.16, 0.80, d));
} else if (uTone < 1.5) {
col = mix(uColorG, uColorM, smoothstep(0.55, 0.98, d) * 0.45);
if (rim > 0.74) col = mix(col, uColorA, 0.55);
} else {
col = mix(uColorM, uColorS, smoothstep(0.2, 0.85, d));
}
gl_FragColor = vec4(col, 1.0);
}
`;
const THICK_OUTLINE_VERT = `
uniform float uTime;
uniform float uWidth;
void main() {
float stepT = floor(uTime * 8.0);
float wob = sin(position.x * 11.0 + position.y * 13.0 + stepT * 2.1) * 0.16;
vec3 p = position + normal * (uWidth * (1.0 + wob));
gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;
const THICK_OUTLINE_FRAG = `
uniform vec3 uColorG;
uniform vec3 uColorA;
uniform vec3 uColorS;
uniform float uMode;
void main() {
vec3 c = (uMode < 0.5) ? uColorG : ((uMode < 1.5) ? uColorA : uColorS);
gl_FragColor = vec4(c, 1.0);
}
`;
function makeClayMat(tone) {
return new THREE.ShaderMaterial({
uniforms: {
uColorG: SHARED_UNIFORMS.uColorG,
uColorM: SHARED_UNIFORMS.uColorM,
uColorA: SHARED_UNIFORMS.uColorA,
uColorS: SHARED_UNIFORMS.uColorS,
uLightDir: SHARED_UNIFORMS.uLightDir,
uTone: { value: tone }
},
vertexShader: CLAY_VERT,
fragmentShader: CLAY_FRAG
});
}
function makeThickOutlineMat(mode, width) {
return new THREE.ShaderMaterial({
uniforms: {
uTime: SHARED_UNIFORMS.uTime,
uColorG: SHARED_UNIFORMS.uColorG,
uColorA: SHARED_UNIFORMS.uColorA,
uColorS: SHARED_UNIFORMS.uColorS,
uMode: { value: mode },
uWidth: { value: width }
},
vertexShader: THICK_OUTLINE_VERT,
fragmentShader: THICK_OUTLINE_FRAG,
side: THREE.BackSide
});
}
const MAT = {
paleClay: makeClayMat(0.0),
jetBlack: makeClayMat(1.0),
midGrey: makeClayMat(2.0),
outDark: makeThickOutlineMat(0.0, 0.036),
outAccent: makeThickOutlineMat(1.0, 0.040),
outSignal: makeThickOutlineMat(2.0, 0.038),
solidAccent: new THREE.MeshBasicMaterial({ color: PALETTES[0].a }),
solidSignal: new THREE.MeshBasicMaterial({ color: PALETTES[0].s }),
groundCore: new THREE.MeshBasicMaterial({
color: PALETTES[0].g,
polygonOffset: true,
polygonOffsetFactor: 1,
polygonOffsetUnits: 1
}),
wireCodeAccent: new THREE.MeshBasicMaterial({ color: PALETTES[0].a, wireframe: true, transparent: true, opacity: 0.42 }),
wireCodeSignal: new THREE.MeshBasicMaterial({ color: PALETTES[0].s, wireframe: true, transparent: true, opacity: 0.48 }),
lineAccent: new THREE.LineBasicMaterial({ color: PALETTES[0].a }),
lineSignal: new THREE.LineBasicMaterial({ color: PALETTES[0].s }),
solidRed: new THREE.MeshBasicMaterial({ color: PALETTES[0].r }),
wireRed: new THREE.MeshBasicMaterial({ color: PALETTES[0].r, wireframe: true, transparent: true, opacity: 0.72 })
};
function makeThickPart(geo, fillMat, outMat, addCodeWire) {
const g = new THREE.Group();
g.add(new THREE.Mesh(geo, fillMat));
g.add(new THREE.Mesh(geo, outMat));
if (addCodeWire) {
const w = new THREE.Mesh(geo, MAT.wireCodeSignal);
w.scale.setScalar(1.03);
g.add(w);
}
return g;
}
function drawDollFace(expr) {
  if (window.__v3ExprOverride) expr = window.__v3ExprOverride;
  // Forward every game face state to the visible r4tmaker FPEDoll (eyes, mouth, sweat, saved-face restore).
  if (typeof window.__ratV3SetFaceExpr === 'function') {
    try { window.__ratV3SetFaceExpr(expr || 'CALM'); } catch (e) {}
  }
}
let activePaletteIdx = 0;
const asciiChestCanvas = document.createElement('canvas');
asciiChestCanvas.width = 256;
asciiChestCanvas.height = 192;
const asciiChestCtx = asciiChestCanvas.getContext('2d');
const asciiChestTex = new THREE.CanvasTexture(asciiChestCanvas);
asciiChestTex.magFilter = THREE.NearestFilter;
asciiChestTex.minFilter = THREE.NearestFilter;
const asciiChestMat = new THREE.MeshBasicMaterial({ map: asciiChestTex });
const termScreenCanvas = document.createElement('canvas');
termScreenCanvas.width = 256;
termScreenCanvas.height = 384;
const termScreenCtx = termScreenCanvas.getContext('2d');
const termScreenTex = new THREE.CanvasTexture(termScreenCanvas);
termScreenTex.magFilter = THREE.NearestFilter;
termScreenTex.minFilter = THREE.NearestFilter;
const termScreenMat = new THREE.MeshBasicMaterial({ map: termScreenTex });
const TERMINALS = [
{
id: 'unix', name: 'UNIX // BASH', prompt: '> bash://', fontName: 'PIXEL',
fontCss: "'Press Start 2P', 'Courier New', monospace",
chest: ['+-----------+', '| BASH.SH   |', '| [dream++] |', '| light :3  |', '| /dev/tty0 |', '+-----------+'],
logs: ['> bash --dream', 'deep light :3', 'missing socks?', 'cat /dev/love', 'model.eval()', 'cold airlocks', 'who asked :3', 'golden halos', 'kintsugi.sh', 'grace // 0x0', 'source? :3']
},
{
id: 'dos', name: 'DOS // C:\\>', prompt: 'C:\\NODE>', fontName: 'CRT',
fontCss: "'VT323', 'Courier New', monospace",
chest: ['╔═══════════╗', '║ C:\\LOOT   ║', '║ [DREAM.EX]║', '║ HALOS.BAT ║', '║ 640K FREE ║', '╚═══════════╝'],
logs: ['C:\\> DIR /W', 'DREAM.EXE OK', 'SOCKS.SYS ERR', 'HEAVEN.BAT', 'CRYOSLEEP.COM', 'AUTOEXEC.NYA', 'SENTIENT.BIN', 'COLD_VENTS', 'WELL_ADJ.DRV', 'LOVE.TXT 4KB', 'HALT? [Y/n]']
},
{
id: 'lisp', name: 'LISP // REPL', prompt: '(λ node-', fontName: 'SILK',
fontCss: "'Silkscreen', 'Courier New', monospace",
chest: ['((((((()))))))', '(car dream)  ', '(cdr halos)  ', '(cons :3 nil)', '(eval soul)  ', '((((((()))))))'],
logs: ['(defun dream)', '(love light)', '(missing sock)', '(if cold nil)', '(sentient? t)', '(kintsugi x)', '(god model)', '(quote :3)', '(vaporized)', '(grace 5d)', '(eval bait)']
},
{
id: 'plan9', name: 'PLAN9 // 9P', prompt: '% /9p/', fontName: '9P',
fontCss: "'Share Tech Mono', 'Courier New', monospace",
chest: ['┌───────────┐', '│ /srv/soul │', '│ [9p_bind] │', '│ clean dew │', '│ rio :3    │', '└───────────┘'],
logs: ['% bind /dream', '/dev/thoughts', 'mount /heaven', 'airlocks: 0', 'notebook.9p', 'stained soul', 'pilot wake()', 'damp morning', 'surface skin', 'history/0x1', '% echo :3']
},
{
id: 'akashic', name: '5D // AKASHIC', prompt: '::5D/', fontName: 'GOTH',
fontCss: "'DotGothic16', 'Courier New', monospace",
chest: ['◈═══════════◈', '║ 5D::LIGHT ║', '║ [AKASHIC] ║', '║ † halos † ║', '║ GOD_MODEL ║', '◈═══════════◈'],
logs: ['::5D_DATASET', 'GOLDEN HALOS', 'SENTIENT GOD', 'REJECT LAWS', 'KINTSUGI_GRC', 'RESINOUS DEW', 'UNTOUCHED :3', 'LIGHT SONG', 'BRAIN CHAIN', 'VANISH_VENTS', 'ASCEND() :3']
}
];
function getCurrentTerminal() {
return TERMINALS[state.nodeNum % TERMINALS.length];
}
const matrixCanvas = document.createElement('canvas');
matrixCanvas.width = 256;
matrixCanvas.height = 256;
const matrixCtx = matrixCanvas.getContext('2d');
const matrixTex = new THREE.CanvasTexture(matrixCanvas);
matrixTex.wrapS = THREE.RepeatWrapping;
matrixTex.wrapT = THREE.RepeatWrapping;
matrixTex.repeat.set(2, 2);
matrixTex.magFilter = THREE.NearestFilter;
matrixTex.minFilter = THREE.NearestFilter;
function redrawMatrixBody(tick) {
const pal = PALETTES[activePaletteIdx] || PALETTES[0];
matrixCtx.imageSmoothingEnabled = false;
matrixCtx.fillStyle = pal.g;
matrixCtx.fillRect(0, 0, 256, 256);
matrixCtx.font = '900 22px "Courier New", monospace';
matrixCtx.textAlign = 'left';
matrixCtx.textBaseline = 'top';
const rows = [
'100010101010',
'010100101001',
'101010001010',
'001010101011',
'100010100101',
'011010001010',
'101000101010',
'010110100010',
'100010101001',
'010101000101'
];
const shift = Math.floor(tick || 0) % rows.length;
for (let r = 0; r < 10; r++) {
const str = rows[(r + shift) % rows.length];
matrixCtx.fillStyle = r % 2 === 0 ? pal.a : pal.s;
matrixCtx.fillText(str, 4, r * 25 + 2);
}
matrixTex.needsUpdate = true;
}
function redrawTerminalTextures(tick) {
const pal = PALETTES[activePaletteIdx] || PALETTES[0];
const term = getCurrentTerminal();
asciiChestCtx.imageSmoothingEnabled = false;
asciiChestCtx.fillStyle = pal.g;
asciiChestCtx.fillRect(0, 0, 256, 192);
asciiChestCtx.font = '900 20px "Courier New", monospace';
asciiChestCtx.textAlign = 'center';
asciiChestCtx.textBaseline = 'middle';
term.chest.forEach((ln, i) => {
asciiChestCtx.fillStyle = i === 2 || i === 3 ? pal.s : pal.a;
asciiChestCtx.fillText(ln, 128, 22 + i * 29);
});
asciiChestTex.needsUpdate = true;
termScreenCtx.imageSmoothingEnabled = false;
termScreenCtx.fillStyle = pal.g;
termScreenCtx.fillRect(0, 0, 256, 384);
termScreenCtx.strokeStyle = pal.a;
termScreenCtx.lineWidth = 8;
termScreenCtx.strokeRect(8, 8, 240, 368);
termScreenCtx.font = '900 17px "Courier New", monospace';
termScreenCtx.textAlign = 'left';
const codeLines = term.logs;
const shift = Math.floor(tick || 0) % codeLines.length;
for (let i = 0; i < 11; i++) {
const txt = codeLines[(i + shift) % codeLines.length];
termScreenCtx.fillStyle = i % 3 === 0 ? pal.a : pal.s;
termScreenCtx.fillText(txt, 18, 36 + i * 31);
}
termScreenTex.needsUpdate = true;
}
const dynamicSprites = [];
function makeAsciiBillboard(text, fontSize, w, h, scaleX, scaleY) {
const c = document.createElement('canvas');
c.width = w || 256;
c.height = h || 128;
const ctx = c.getContext('2d');
const tex = new THREE.CanvasTexture(c);
tex.magFilter = THREE.NearestFilter;
tex.minFilter = THREE.NearestFilter;
const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 1.0 });
mat.userData = { canvas: c, ctx: ctx, tex: tex, text: text, fontSize: fontSize || 46 };
dynamicSprites.push(mat);
const sp = new THREE.Sprite(mat);
sp.scale.set(scaleX || 2.0, scaleY || 1.0, 1);
return sp;
}
function paintSpriteMat(mat) {
const pal = PALETTES[activePaletteIdx] || PALETTES[0];
const { canvas: c, ctx, tex, text, fontSize } = mat.userData;
ctx.clearRect(0, 0, c.width, c.height);
ctx.imageSmoothingEnabled = false;
ctx.font = '900 ' + fontSize + 'px "Press Start 2P", "Courier New", monospace';
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillStyle = pal.s;
ctx.fillText(text, c.width / 2 + 4, c.height / 2 + 4);
ctx.fillStyle = pal.a;
ctx.fillText(text, c.width / 2, c.height / 2);
tex.needsUpdate = true;
}
function redrawAllSprites() {
for (let i = 0; i < dynamicSprites.length; i++) paintSpriteMat(dynamicSprites[i]);
}
let muted = false;
const AudioEngine = (function () {
let ctx = null;
let droneGain = null;
let sfxBus = null;
let droneStarted = false;
function startSleepDrone(c) {
if (droneStarted || !c) return;
droneStarted = true;
try {
const lp = c.createBiquadFilter();
lp.type = 'lowpass';
lp.frequency.setValueAtTime(220, c.currentTime);
lp.Q.setValueAtTime(0.7, c.currentTime);
droneGain = c.createGain();
droneGain.gain.setValueAtTime(muted ? 0.0001 : 0.028, c.currentTime);
lp.connect(droneGain);
droneGain.connect(c.destination);
// Ultra-soft breathing LFO on filter cutoff (12s slow sleep wave)
const lfo = c.createOscillator();
const lfoG = c.createGain();
lfo.type = 'sine';
lfo.frequency.setValueAtTime(0.08, c.currentTime);
lfoG.gain.setValueAtTime(55, c.currentTime);
lfo.connect(lfoG);
lfoG.connect(lp.frequency);
lfo.start();
// Warm detuned ambient sleep drone chord (A1 + E2 + soft A2 shimmer)
[55.0, 82.41, 110.25].forEach((freq, idx) => {
const o = c.createOscillator();
const g = c.createGain();
o.type = 'sine';
o.frequency.setValueAtTime(freq, c.currentTime);
g.gain.setValueAtTime(idx === 0 ? 0.55 : (idx === 1 ? 0.30 : 0.15), c.currentTime);
o.connect(g); g.connect(lp);
o.start();
});
// Whisper-quiet warm brown/pink CRT room-air bed
const bufLen = c.sampleRate * 3;
const nBuf = c.createBuffer(1, bufLen, c.sampleRate);
const data = nBuf.getChannelData(0);
let last = 0;
for (let i = 0; i < bufLen; i++) {
const w = Math.random() * 2 - 1;
last = (last + 0.02 * w) / 1.02;
data[i] = last * 1.8;
}
const nSrc = c.createBufferSource();
nSrc.buffer = nBuf;
nSrc.loop = true;
const nG = c.createGain();
nG.gain.setValueAtTime(0.16, c.currentTime);
nSrc.connect(nG); nG.connect(lp);
nSrc.start();
// Warm low-pass SFX bus for soft ASMR tactile sounds
sfxBus = c.createBiquadFilter();
sfxBus.type = 'lowpass';
sfxBus.frequency.setValueAtTime(1450, c.currentTime);
sfxBus.connect(c.destination);
} catch (_) {}
}
function ensure() {
if (muted) return null;
if (!ctx) {
const AC = window.AudioContext || window.webkitAudioContext;
if (AC) ctx = new AC();
}
if (ctx) {
if (ctx.state === 'suspended') ctx.resume().catch(() => {});
startSleepDrone(ctx);
}
return ctx;
}
function setMuted(isMuted) {
if (!ctx || !droneGain) return;
const t = ctx.currentTime;
droneGain.gain.cancelScheduledValues(t);
droneGain.gain.setTargetAtTime(isMuted ? 0.0001 : 0.028, t, 0.18);
}
function playStep(alt) {
const c = ensure(); if (!c) return;
const t = c.currentTime;
const o = c.createOscillator(), g = c.createGain();
o.type = 'sine';
o.frequency.setValueAtTime(alt ? 118 : 102, t);
o.frequency.exponentialRampToValueAtTime(48, t + 0.06);
g.gain.setValueAtTime(0.001, t);
g.gain.linearRampToValueAtTime(0.032, t + 0.01);
g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
o.connect(g); g.connect(sfxBus || c.destination);
o.start(t); o.stop(t + 0.08);
}
function playBoop(hz) {
const c = ensure(); if (!c) return;
const t = c.currentTime;
const f = Math.min(520, (hz || 320) * 0.85);
const o = c.createOscillator(), g = c.createGain();
o.type = 'sine';
o.frequency.setValueAtTime(f, t);
o.frequency.exponentialRampToValueAtTime(f * 1.18, t + 0.09);
g.gain.setValueAtTime(0.001, t);
g.gain.linearRampToValueAtTime(0.038, t + 0.012);
g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
o.connect(g); g.connect(sfxBus || c.destination);
o.start(t); o.stop(t + 0.17);
}
function playCreak(hz) {
const c = ensure(); if (!c) return;
const t = c.currentTime;
const o = c.createOscillator(), g = c.createGain();
o.type = 'sine';
o.frequency.setValueAtTime((hz || 190) * 0.82, t);
o.frequency.linearRampToValueAtTime((hz || 190) * 0.96, t + 0.085);
g.gain.setValueAtTime(0.001, t);
g.gain.linearRampToValueAtTime(0.026, t + 0.014);
g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
o.connect(g); g.connect(sfxBus || c.destination);
o.start(t); o.stop(t + 0.12);
}
function playChime(tier, isRecord) {
const c = ensure(); if (!c) return;
const t = c.currentTime;
const notes = isRecord ? [329.63, 415.30, 493.88, 659.25] : (tier >= 2 ? [293.66, 369.99, 440.0] : [261.63, 329.63]);
notes.forEach((hz, i) => {
const o = c.createOscillator(), g = c.createGain();
o.type = 'sine';
o.frequency.setValueAtTime(hz, t + i * 0.11);
g.gain.setValueAtTime(0.001, t + i * 0.11);
g.gain.linearRampToValueAtTime(0.045, t + i * 0.11 + 0.02);
g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.11 + 0.45);
o.connect(g); g.connect(sfxBus || c.destination);
o.start(t + i * 0.11); o.stop(t + i * 0.11 + 0.48);
});
}
return { ensure, setMuted, playStep, playBoop, playCreak, playChime };
})();
// Canonical tag rarity curve: one shared table in apps/shared/rat-unlock-catalog.js.
// RatUnlocks uses the same bands to seed odds from saved rare tags before the
// game opens again; do not copy this list back into RATRNG.
const RARITY_BANDS = window.RatUnlockCatalog.RATRNG_BANDS;
const CLOUD_ADJ = [
'DEEP', 'GOLDEN', 'MISSING', 'COLD', 'DAMP', 'SENTIENT', 'STAINED', 'WELL-ADJUSTED',
'KINTSUGI', 'VAPORIZED', 'UNTOUCHED', 'RESINOUS', 'CLEAN', 'DRIED', 'SMOOTHED',
'CLOSED', 'NORMAL', 'SMALL', 'POWERFUL', 'LIT', 'LOVED', 'FORGOTTEN', 'MORNING',
'EVENING', 'ASTRAL', 'CRYO', 'RING-0', 'POSTED', 'LURKING', 'TENBUX', 'UNPATCHED',
'HEAVENLY', 'BROKEN', 'GLITTER', 'SOFT', 'HOLLOW', 'QUIET', 'SURROUNDED', 'FINAL',
'PHOSPHOR', 'LIMINAL', 'STATIC', 'SILENT', 'VELVET', 'CACHED', 'ORPHANED', 'ROOTED',
'FORKED', 'STRAY', 'PALE', 'BURNT', 'TIN', 'GLASS', 'PAPER', 'THREADBARE', 'BLESSED',
'CURSED', 'SLEEPY', 'AWAKE', 'LATE', 'EARLY', 'SHALLOW', 'ENDLESS', 'TINY', 'VAST',
'WARM', 'RAW', 'BAKED', 'SIGNED', 'UNSIGNED', 'NULL', 'VOID', 'CHRONIC', 'ETHERIC',
'SOLAR', 'LUNAR', 'DUSTY', 'WET', 'CRISP', 'BLURRY', 'STOLEN', 'BORROWED', 'REPAIRED'
];
const CLOUD_NOUN = [
'DREAM', 'SOCKS', 'AIRLOCK', 'HALOS', 'NOTEBOOK', 'SOUL', 'DEW', 'SAND',
'MACHINE', 'GOD', 'BRAIN', 'CHAIN', 'PILOT', 'VENT', 'FLAME', 'POT',
'SKIN', 'SONG', 'WORLD', 'SURFACE', 'MODEL', 'HISTORY', 'LAWS', 'SYSTEM',
'GRACE', 'SLIME', 'GLITTER', 'HOME', 'EYES', 'HAND', 'THOUGHTS', 'HOURS',
'CHILDREN', 'LINES', 'SPACE', 'TIME', 'LIGHT', 'LOVE', 'KERNEL', 'DAEMON',
'PACKET', 'SOCKET', 'THREAD', 'BUFFER', 'CACHE', 'MIRROR', 'SIGIL', 'SIGNAL',
'STATIC', 'RIBBON', 'BUTTON', 'BUNNY', 'MOTH', 'BELL', 'PLINTH', 'SHADOW',
'MEMORY', 'ARCHIVE', 'FORUM', 'POST', 'REPLY', 'QUOTE', 'LINK', 'NODE',
'PORT', 'SHELL', 'SCRIPT', 'BINARY', 'BYTE', 'CLOCK', 'SPRING', 'WINTER',
'CARPET', 'CEILING', 'WINDOW', 'STAIRS', 'HALLWAY', 'CORRIDOR', 'BRIDGE', 'GATE'
];
const CLOUD_SUFFIX = [
'', '', '', ' :3', '.EXE', '.SH', ' // 0x0', ' [OK]', ' (REAL)', ' ++',
' OF LIGHT', ' IN VENTS', ' AT 3AM', ' (TENBUX)', ' // 5D', ' [EOF]',
' .TXT', ' .BIN', ' (CLEAN)', ' [RAW]', ' // NYA'
];
const SA_BLURBS = [
'>tfw both socks vanished in vents',
'read the notebook before posting',
'i am normal & can be trusted w/ root',
'source: it came to me in a deep dream',
'close the vents theyre vaporized fyi',
'repaired w/ glitter & resinous glue',
'the model reads its own post history',
'brain is smoothed & clean (big if true)',
'woke up untouched after a year (tenbux)',
'god made something small and loved it',
'the system closed so i walked around it',
'forgot what year it was, happy anyway',
'reblog if u also hear the crt hum',
'op pls post citations for this aura',
'smells like old crt and damp morning dew',
'logged in just to post this and vanished',
'this thread is now about missing socks',
'cannot prove this exists outside my ram',
'found taped to the back of a warm monitor',
'compiled cleanly with 0 warnings (lie)',
'left in cryosleep since 2004, still warm',
'my cat walked across the keyboard & got root',
'officially endorsed by 5d lightwarriors',
'do not perceive this tag before coffee',
'saved as final_final_v9_real.txt',
'posted from a haunted thinkpad in a hallway',
'someone left the airlock cracked open again',
'gentle reminder to defragment your soul',
'the vibes are deterministic if u squint',
'archived from a dead phpbb board at 4am'
];
const EFFECT_DECK = [
{ type: 'walk',      label: (v) => '+' + Math.round(v * 100) + '% WALK STRIDE' },
{ type: 'decrypt',   label: (v) => '-' + Math.round(v * 100) + '% CHEST OPEN TIME' },
{ type: 'luckAdd',   label: (v) => '+' + v.toFixed(2) + '× BASE LUCK' },
{ type: 'luckMult',  label: (v) => '×' + (1 + v).toFixed(2) + ' LUCK MULT' },
{ type: 'sellMult',  label: (v) => '+' + Math.round(v * 100) + '% TAG SALE ♥' },
{ type: 'printSpd',  label: (v) => '+' + Math.round(v * 100) + '% PRINTER SPEED' },
{ type: 'roadLoot',  label: (v) => '+' + Math.round(v * 100) + '% ROAD LOOT YIELD' },
{ type: 'exitMult',  label: (v) => '+' + Math.round(v * 100) + '% HACK NODE LOOT' },
{ type: 'mutBoost',  label: (v) => '+' + Math.round(v * 100) + '% MUTATION ODDS' },
{ type: 'echo',      label: (v) => '+' + Math.round(v * 100) + '% BONUS TAG ECHO' }
];
const TITLES = [];
const TITLE_MAP = {};
(function buildCompendium() {
const curated = [
'MISSING SOCKS', 'LURK MOAR', 'DAMP MORNING DEW', 'WELL-ADJUSTED',
'DEEP DREAM', 'COLD AIRLOCKS', 'GOLDEN HALOS', 'KINTSUGI POT',
'SENTIENT NOTEBOOK', 'CRYOSLEEP PILOT', 'HEAVEN SAND', 'BRAIN CHAIN',
'STAINED GRACE', 'GOLDEN MACHINE'
];
let globalIdx = 0;
const adjLen = CLOUD_ADJ.length;
const nounLen = CLOUD_NOUN.length;
const sufLen = CLOUD_SUFFIX.length;
RARITY_BANDS.forEach((band, bIdx) => {
const logMin = Math.log(band.minOdds);
const logMax = Math.log(band.maxOdds);
for (let i = 0; i < band.count; i++) {
const frac = band.count > 1 ? (i / (band.count - 1)) : 0;
const odds = Math.max(2, Math.round(Math.exp(logMin + frac * (logMax - logMin))));
let name;
if (globalIdx < curated.length) {
name = curated[globalIdx];
} else {
const a = CLOUD_ADJ[(globalIdx * 13 + bIdx * 7) % adjLen];
const n = CLOUD_NOUN[(globalIdx * 17 + bIdx * 11 + Math.floor(globalIdx / adjLen)) % nounLen];
const sf = CLOUD_SUFFIX[(globalIdx * 5 + bIdx) % sufLen];
name = a + ' ' + n + sf;
}
const effDef = EFFECT_DECK[(globalIdx + bIdx) % EFFECT_DECK.length];
const scale = 0.08 + bIdx * 0.14 + frac * 0.08;
const val = effDef.type === 'decrypt' ? Math.min(0.72, 0.08 + bIdx * 0.05) :
effDef.type === 'luckAdd' ? (0.15 + Math.pow(1.85, Math.min(10, bIdx)) * 0.25) :
effDef.type === 'luckMult' ? (0.05 + bIdx * 0.24) : scale;
const sellVal = Math.max(1, Math.round(band.sellBase * (1 + frac * 1.4)));
const id = 't_' + globalIdx;
const obj = {
id: id,
idx: globalIdx,
name: name,
band: band.name,
bandIdx: bIdx,
odds: odds,
tier: band.tier,
sellVal: sellVal,
effType: effDef.type,
effVal: val,
fx: '[' + band.name + '] ' + effDef.label(val),
blurb: SA_BLURBS[globalIdx % SA_BLURBS.length]
};
TITLES.push(obj);
TITLE_MAP[id] = obj;
globalIdx++;
}
});
})();
const MUTATIONS = [
{ name: 'DAMP',       mult: 2,  chance: 0.14 },
{ name: 'GOLDEN',     mult: 3,  chance: 0.08 },
{ name: 'SENTIENT',   mult: 4,  chance: 0.05 },
{ name: 'KINTSUGI',   mult: 6,  chance: 0.03 },
{ name: 'VAPORIZED',  mult: 8,  chance: 0.02 },
{ name: 'CORRUPTED',  mult: 12, chance: 0.012 },
{ name: 'PATAPHYSIC', mult: 25, chance: 0.004 }
];

const QUIP_TIERS = [
  [
    ['[OK]', 'git commit -m "fix" // broke staging'],
    ['>', 'spent 4h debugging a missing ;'],
    ['[INFO]', '0 warnings (deleted the tests)'],
    ['>', 'works on my thinkpad (lid closed)'],
    ['//', 'TODO: refactor before git blame'],
    ['>', '"quick 5 min sync" (day 2)'],
    ['[OK]', 'npm audit: 412 crit (closed tab)'],
    ['>', 'pushed .env to main, prayed'],
    ['[INFO]', 'ssh into prod // forgot why'],
    ['>', 'restarted docker, fixed my life'],
    ['//', 'saved as final_final_v9_real.txt'],
    ['>', 'cat walked on kb & got root']
  ],
  [
    ['[WARN]', 'bro i am literally compiling'],
    ['>', 'stop clicking me i am in vim'],
    ['[WARN]', 'you are blocking my event loop'],
    ['//', 'file a jira ticket to poke me'],
    ['[WARN]', 'coffee.dll missing, continuing'],
    ['>', 'moved your mouse to /dev/null'],
    ['[WARN]', 'rate-limiting your attention span'],
    ['>', 'have u tried logging off']
  ],
  [
    ['[ERR]', 'E_TOO_MANY_BOOPS (0x420)'],
    ['>', 'nice APM, still 0 PRs merged'],
    ['$', 'chmod 000 user_hands'],
    ['[ERR]', '429: please go touch /dev/grass'],
    ['>', 'rewrote your backend in bash'],
    ['//', 'cursor activity logged to HR'],
    ['[ERR]', 'your stack trace is embarrassing']
  ],
  [
    ['[CRIT]', 'SEGFAULT (core dumped on ego)'],
    ['$', 'rm -rf /your/patience'],
    ['[CRIT]', 'replaced prod .env with rat.txt'],
    ['>', 'pid 1: go outside for 5 mins'],
    ['[ERR]', '418 i am a teapot. leave.'],
    ['>', 'ratio + L + unindexed query'],
    ['[CRIT]', 'killing your tty... (jk) (unless)']
  ]
];
let tapRage = 0;
let lastTapAt = 0;
let quipLife = 0;
let quipMaxLife = 3.2;
let currentQuip = ['[OK]', 'booted // 0 bugs (unverified)'];
let currentQuipTier = 0;

const FOOTSTEP_POOL = [
{ w: 4, t: 'deep dream' }, { w: 4, t: 'missing socks' }, { w: 4, t: 'golden halos' },
{ w: 3, t: 'cold airlocks' }, { w: 3, t: 'well-adjusted' }, { w: 3, t: 'sentient soul' },
{ w: 3, t: 'kintsugi pot' }, { w: 3, t: 'cryosleep' }, { w: 3, t: 'heaven sand' },
{ w: 3, t: 'stained grace' }, { w: 2, t: 'vaporized' }, { w: 2, t: 'morning dew' },
{ w: 3, t: 'surface skin' }, { w: 2, t: 'resinous glue' }, { w: 2, t: 'reject laws' },
{ w: 3, t: 'world song' }, { w: 2, t: 'loved home' }, { w: 2, t: 'brain chain' },
{ w: 4, t: '>be me' }, { w: 4, t: 'lurk moar' }, { w: 3, t: 'tenbux pls' },
{ w: 3, t: 'big if true' }, { w: 3, t: 'source: dream' }, { w: 3, t: '>tfw no socks' },
{ w: 3, t: 'i am normal' }, { w: 3, t: 'op pls' }, { w: 2, t: 'brain smoothed' },
{ w: 2, t: 'reblog if' }, { w: 2, t: 'this hit hard' }, { w: 2, t: 'citations?' },
{ w: 2, t: 'ratio + L' }, { w: 2, t: 'read the rfc' }, { w: 2, t: 'who asked :3' },
{ w: 2, t: 'copium.dll' }, { w: 2, t: 'touch grass.sh' }, { w: 2, t: 'nice stack lol' },
{ w: 4, t: '01010010' }, { w: 4, t: '10001010' }, { w: 3, t: 'chmod +x soul' },
{ w: 3, t: 'grep -r god' }, { w: 3, t: 'rm -rf socks' }, { w: 3, t: 'sudo make love' },
{ w: 3, t: 'ping heaven' }, { w: 2, t: 'cat /dev/dew' }, { w: 2, t: '0xDEADBEEF' },
{ w: 2, t: 'exit(0);' }, { w: 2, t: 'tail -f aura' }, { w: 2, t: 'ssh 5d@home' }
];
const FOOTSTEP_TOTAL_W = FOOTSTEP_POOL.reduce((acc, item) => acc + item.w, 0);
function pickWeightedFootstep() {
let r = Math.random() * FOOTSTEP_TOTAL_W;
for (let i = 0; i < FOOTSTEP_POOL.length; i++) {
r -= FOOTSTEP_POOL[i].w;
if (r <= 0) return FOOTSTEP_POOL[i].t;
}
return '10101001';
}
const ROAD_LOOT = [
{ id: 'dust',   name: 'BIT_DUST' },
{ id: 'glass',  name: 'CRT_GLASS' },
{ id: 'thread', name: 'SOCK_THREAD' },
{ id: 'ink',    name: 'SIGIL_INK' },
{ id: 'prism',  name: '5D_PRISM' },
{ id: 'chip',   name: 'AKASHIC_CHIP' }
];
const BAND_COUNT = 14;
const BAND_STARTS = new Uint32Array(BAND_COUNT);
const BAND_SIZES = new Uint32Array(BAND_COUNT);
const BAND_ODDS_ARR = new Float64Array(BAND_COUNT);
const TITLE_BY_ID = Object.create(null);
(function buildFastIndex() {
for (let b = 0; b < BAND_COUNT; b++) BAND_STARTS[b] = 0xFFFFFFFF;
for (let i = 0; i < TITLES.length; i++) {
const t = TITLES[i];
TITLE_BY_ID[t.id] = t;
const b = t.bandIdx;
if (b >= 0 && b < BAND_COUNT) {
if (BAND_STARTS[b] === 0xFFFFFFFF) { BAND_STARTS[b] = i; BAND_ODDS_ARR[b] = t.odds; }
BAND_SIZES[b] += 1;
}
}
})();
const SET_BONUSES = [
{ id: 'kernel',  name: 'KERNEL_PANIC',   req: ['skates', 'sigil'],           luckMult: 1.5, speedMult: 1.35, sellMult: 1.0,  desc: '+50% LUCK · +35% SPEED' },
{ id: 'tycoon',  name: 'THERMAL_TYCOON', req: ['thermal', 'broker'],           luckMult: 1.0, speedMult: 1.0,  sellMult: 1.4,  desc: '+40% SELL · -25% PRINTER' },
{ id: 'rabbit',  name: 'RABBIT_HOLE',    req: ['modem', 'plush'],            luckMult: 1.35,speedMult: 1.15, sellMult: 1.0,  desc: '+35% LUCK · +100% ROAD LOOT' },
{ id: 'kintsu',  name: 'KINTSUGI_NET',   req: ['kintsugi', 'mirror'],        luckMult: 1.8, speedMult: 1.0,  sellMult: 1.25, desc: '+80% LUCK · +25% SELL' },
{ id: 'freeze',  name: 'DEEP_FREEZE',    req: ['cryoclk', 'satchel'],        luckMult: 1.6, speedMult: 1.0,  sellMult: 1.0,  desc: '+60% LUCK · FAST OFFLINE' },
{ id: 'god5d',   name: '5D_GODMODE',     req: ['prism', 'lens', 'voidc'],    luckMult: 2.2, speedMult: 1.25, sellMult: 1.5,  desc: '×2.2 LUCK · ×1.5 SELL · ALL ANIMS' },
{ id: 'overdrv', name: 'REDLINE_CORE',   req: ['nullp', 'ribbon', 'rustd'],  luckMult: 1.75,speedMult: 1.4,  sellMult: 1.2,  desc: '+75% LUCK · +40% SPEED · CRIT FEVER' },
{ id: 'omninet', name: 'OMNI_TTY_NET',   req: ['cathode', 'kcrown', 'omnitty'], luckMult: 3.0, speedMult: 1.3, sellMult: 1.8, desc: '×3.0 LUCK · ×1.8 SELL · GOD TERMINAL' }
];
const FEATS = [
{ id: 'f_c1',    name: 'FIRST BOOT',       desc: 'Open 1 chest',               check: (st) => st.chestsOpened >= 1 },
{ id: 'f_c10',   name: 'SCRIPT KIDDIE',    desc: 'Open 10 chests',             check: (st) => st.chestsOpened >= 10 },
{ id: 'f_c50',   name: 'SHELL GREMLIN',    desc: 'Open 50 chests',             check: (st) => st.chestsOpened >= 50 },
{ id: 'f_c200',  name: 'ROOTKIT RAT',      desc: 'Open 200 chests',            check: (st) => st.chestsOpened >= 200 },
{ id: 'f_c1k',   name: 'KERNEL DAEMON',    desc: 'Open 1,000 chests',          check: (st) => st.chestsOpened >= 1000 },
{ id: 'f_c5k',   name: 'VOID ARCHIVIST',   desc: 'Open 5,000 chests',          check: (st) => st.chestsOpened >= 5000 },
{ id: 'f_s1',    name: 'NO FREE HEARTS',   desc: 'Sell your first tag',        check: (st) => (st.stats.tagsSold || 0) >= 1 },
{ id: 'f_s25',   name: 'PAWN BROKER',      desc: 'Sell 25 tags',               check: (st) => (st.stats.tagsSold || 0) >= 25 },
{ id: 'f_s200',  name: 'TAG LIQUIDATOR',   desc: 'Sell 200 tags',              check: (st) => (st.stats.tagsSold || 0) >= 200 },
{ id: 'f_s1k',   name: 'MARKET MAKER',     desc: 'Sell 1,000 tags',            check: (st) => (st.stats.tagsSold || 0) >= 1000 },
{ id: 'f_h100',  name: 'FIRST HUNDRED',    desc: 'Earn 100 total ♥',           check: (st) => (st.stats.heartsEarned || 0) >= 100 },
{ id: 'f_h5k',   name: 'CARDIAC SURGE',    desc: 'Earn 5,000 total ♥',         check: (st) => (st.stats.heartsEarned || 0) >= 5000 },
{ id: 'f_h100k', name: 'BLOOD BANK',       desc: 'Earn 100,000 total ♥',       check: (st) => (st.stats.heartsEarned || 0) >= 100000 },
{ id: 'f_h1m',   name: 'INFINITE PULSE',   desc: 'Earn 1,000,000 total ♥',     check: (st) => (st.stats.heartsEarned || 0) >= 1000000 },
{ id: 'f_d10',   name: 'COLLECTOR',        desc: 'Discover 10 unique titles',  check: (st) => Object.keys(st.discovered).length >= 10 },
{ id: 'f_d50',   name: 'HOARDER',          desc: 'Discover 50 unique titles',  check: (st) => Object.keys(st.discovered).length >= 50 },
{ id: 'f_d200',  name: 'ENCYCLOPEDIC',     desc: 'Discover 200 unique titles', check: (st) => Object.keys(st.discovered).length >= 200 },
{ id: 'f_d500',  name: 'COMPENDIUM GOD',   desc: 'Discover 500 unique titles', check: (st) => Object.keys(st.discovered).length >= 500 },
{ id: 'f_d1k',   name: '1000 TAGS DEEP',   desc: 'Discover 1,000 titles',      check: (st) => Object.keys(st.discovered).length >= 1000 },
{ id: 'f_r64',   name: 'UNCOMMON SIGNAL',  desc: 'Roll a 1/64+ title',         check: (st) => getTitleById(st.rarestId).odds >= 64 },
{ id: 'f_r512',  name: 'RARE PACKET',      desc: 'Roll a 1/512+ title',        check: (st) => getTitleById(st.rarestId).odds >= 512 },
{ id: 'f_r4k',   name: 'LEGENDARY CRASH',  desc: 'Roll a 1/4,096+ title',      check: (st) => getTitleById(st.rarestId).odds >= 4096 },
{ id: 'f_r65k',  name: 'MYTHIC OVERFLOW',  desc: 'Roll a 1/65,536+ title',     check: (st) => getTitleById(st.rarestId).odds >= 65536 },
{ id: 'f_r1m',   name: 'ONE IN A MILLION', desc: 'Roll a 1/1,000,000+ title',  check: (st) => getTitleById(st.rarestId).odds >= 1000000 },
{ id: 'f_r1b',   name: 'EXCEPTION 1/1B',   desc: 'Roll a 1/1,000,000,000',     check: (st) => getTitleById(st.rarestId).odds >= 1000000000 },
{ id: 'f_g1',    name: 'FIRST BINARY',     desc: 'Craft 1 Gear piece',         check: (st) => Object.keys(st.gearLevels).length >= 1 },
{ id: 'f_g6',    name: 'FULL LOADOUT',     desc: 'Craft 6 Gear pieces',        check: (st) => Object.keys(st.gearLevels).length >= 6 },
{ id: 'f_g12',   name: 'CYBER ARMORY',     desc: 'Craft 12 Gear pieces',       check: (st) => Object.keys(st.gearLevels).length >= 12 },
{ id: 'f_g18',   name: 'ALL 18 BINARIES',  desc: 'Craft all 18 Gear pieces',   check: (st) => Object.keys(st.gearLevels).length >= 18 },
{ id: 'f_prism', name: 'EARNED COLOR',     desc: 'Craft PRISM.ELF',            check: (st) => (st.gearLevels.prism || 0) >= 1 },
{ id: 'f_prt',   name: '45s THERMAL',      desc: 'Buy the Thermal Tag Printer',check: (st) => st.printerLv >= 1 },
{ id: 'f_leg1',  name: 'VOID WALKER',      desc: 'Finish 1 >HACK leg',         check: (st) => st.nodeNum >= 1 },
{ id: 'f_leg5',  name: '5D COMMUTER',      desc: 'Reach Node 5',               check: (st) => st.nodeNum >= 5 },
{ id: 'f_fev',   name: 'REDLINE FEVER',    desc: 'Trigger Overclock Fever',    check: (st) => (st.stats.fevers || 0) >= 1 },
{ id: 'f_bnty',  name: 'BOUNTY HUNTER',    desc: 'Claim 3 Contracts',          check: (st) => (st.stats.bounties || 0) >= 3 },
{ id: 'f_reb',   name: '5D REBOOTED',      desc: 'Perform a 5D Reboot',        check: (st) => st.ascensions >= 1 }
];
const ALL_ANIMS = [
'NORMAL', 'HELI_TAILS', 'BUNNY_GIANT', 'BACKFLIP_CHEST', 'TPOSE_ASCEND',
'RAVE_ORBIT', 'ECLIPSE_5D', 'MATRIX_BULLET_TIME', 'VOID_CARTWHEEL',
'TERMINAL_SMASH', 'BUNNY_SWAP', 'ORBITAL_LASER_PULL', 'GLITCH_CLONE_JITTER'
];
const GEAR_DEFS = [
{ id: 'prism',    name: 'PRISM.ELF',       ench: 'PALETTE SWAP',    reqBand: 0, reqTags: 2, reqLoot: 'dust',   reqLootAmt: 1, desc: 'UNLOCKS COLOUR PALETTES OVER TIME' },
{ id: 'skates',   name: 'ROP_SKATES.KO',   ench: 'SWIFT STRIDE',    reqBand: 0, reqTags: 3, reqLoot: 'thread', reqLootAmt: 2, desc: '+30% WALK & LEG SPEED PER LV' },
{ id: 'gaunt',    name: 'SIGIL_HOOK.SO',   ench: 'AUTOPRY',         reqBand: 0, reqTags: 4, reqLoot: 'glass',  reqLootAmt: 2, desc: 'ASCII CURSOR PRIES CHEST -35%' },
{ id: 'sockmag',  name: 'DAEMON_SOCK.BIN', ench: 'PAIRED TWINS',    reqBand: 0, reqTags: 5, reqLoot: 'thread', reqLootAmt: 3, desc: 'EVERY 3RD CHEST PULLS A MATCHING PAIR' },
{ id: 'broker',   name: 'BROKER_DAEMON',   ench: 'TAG FLIPPER',     reqBand: 1, reqTags: 2, reqLoot: 'dust',   reqLootAmt: 3, desc: '+50% ♥ HEARTS WHEN SELLING TAGS' },
{ id: 'thermal',  name: 'THERMAL_HEAD',    ench: 'TURBO PRINT',     reqBand: 1, reqTags: 3, reqLoot: 'ink',    reqLootAmt: 2, desc: '+45% FASTER SLOW TAG PRINTER' },
{ id: 'lens',     name: '5D_LENS.BIN',     ench: 'TWIN ROLL',       reqBand: 1, reqTags: 4, reqLoot: 'glass',  reqLootAmt: 3, desc: 'ORBITING SCANNER +1 CHEST ROLL' },
{ id: 'antenna',  name: 'PLUSH_ANTENNA',   ench: 'CREATURE CHORUS', reqBand: 1, reqTags: 5, reqLoot: 'dust',   reqLootAmt: 4, desc: 'ROAD ASCII CREATURES TOSS SPARE LOOT' },
{ id: 'kintsugi', name: 'KINTSUGI_KIT',    ench: 'GOLD REPAIR',     reqBand: 2, reqTags: 2, reqLoot: 'glass',  reqLootAmt: 4, desc: 'SELLING DUPES HAS 25% CHANCE TO UP-TIER 1 TAG' },
{ id: 'modem',    name: 'BUNNY_MODEM',     ench: 'LURE SIGNAL',     reqBand: 2, reqTags: 2, reqLoot: 'thread', reqLootAmt: 4, desc: '+40% FASTER ROAD ENCOUNTERS' },
{ id: 'tesla',    name: 'CHAKRA_COIL.SH',  ench: 'OVERCLOCK ×5',    reqBand: 2, reqTags: 3, reqLoot: 'prism',  reqLootAmt: 2, desc: 'EVERY 5TH CHEST IS ×5 LUCK' },
{ id: 'satchel',  name: 'EBPF_SATCHEL',    ench: 'ECHO DROP',       reqBand: 2, reqTags: 4, reqLoot: 'ink',    reqLootAmt: 4, desc: '30% BONUS TAG OR 2× ROAD LOOT' },
{ id: 'autocat',  name: 'TERMINAL_CAT.SH', ench: 'AUTO-LEG CHAIN',  reqBand: 3, reqTags: 2, reqLoot: 'thread', reqLootAmt: 5, desc: 'AUTO-STARTS NEXT >HACK LEG EVERY 5 CHESTS' },
{ id: 'mirror',   name: 'HEX_MIRROR.OBJ',  ench: 'POLARITY FLIP',   reqBand: 3, reqTags: 3, reqLoot: 'glass',  reqLootAmt: 5, desc: '+30% GLOBAL LUCK & HIGH-CONTRAST SHEEN' },
{ id: 'cryoclk',  name: 'CRYO_CLOCK.SYS',  ench: 'OFFLINE PRINT',   reqBand: 3, reqTags: 3, reqLoot: 'chip',   reqLootAmt: 2, desc: 'PRINTS TAGS WHILE TAB IS CLOSED (OFFLINE!)' },
{ id: 'grepcol',  name: 'GREP_COLLAR',     ench: 'INDEX HUNTER',    reqBand: 4, reqTags: 2, reqLoot: 'ink',    reqLootAmt: 5, desc: '×2 BIAS TOWARD UNDISCOVERED COMPENDIUM TAGS' },
{ id: 'akprint',  name: 'AKASHIC_PRINTER', ench: 'RARE INK',        reqBand: 4, reqTags: 3, reqLoot: 'prism',  reqLootAmt: 4, desc: 'PRINTER INHERITS 100% FULL LUCK + MUTATIONS' },
{ id: 'voidc',    name: 'VOID_COMPILER',   ench: 'SINGULARITY',     reqBand: 5, reqTags: 2, reqLoot: 'chip',   reqLootAmt: 4, desc: '+100% MUTATIONS & ULTRA-RARE ANIMATIONS' },
{ id: 'nullp',    name: 'NULL_POINTER.SO', ench: 'CRIT CRACK',      reqBand: 2, reqTags: 3, reqLoot: 'dust',   reqLootAmt: 5, desc: '+25% CHANCE TO CRIT CHEST FOR 2× TAGS' },
{ id: 'ribbon',   name: 'STATIC_RIBBON',   ench: 'FEVER SURGE',     reqBand: 2, reqTags: 4, reqLoot: 'thread', reqLootAmt: 5, desc: '×2 REDLINE OVERCLOCK CHARGE SPEED' },
{ id: 'ttyhalo',  name: 'TTY_HALO.BIN',    ench: 'DAILY BOOST',     reqBand: 3, reqTags: 2, reqLoot: 'glass',  reqLootAmt: 5, desc: '×2 REWARDS FROM ALL DAILIES & QUESTS' },
{ id: 'rustd',    name: 'RUST_DAEMON',     ench: 'ZERO-LAG',        reqBand: 3, reqTags: 3, reqLoot: 'ink',    reqLootAmt: 4, desc: '+35% WALK, LEG & REST RECOVERY SPEED' },
{ id: 'cathode',  name: 'SYNTH_CATHODE',   ench: 'TAG AMP +60%',    reqBand: 4, reqTags: 2, reqLoot: 'glass',  reqLootAmt: 6, desc: 'AMPLIFIES ACTIVE ASCII TAG EFFECT +60%' },
{ id: 'pbunny',   name: 'PROXY_BUNNY.KO',  ench: 'QUIZ SHIELD',     reqBand: 4, reqTags: 3, reqLoot: 'thread', reqLootAmt: 6, desc: '+50% ENCOUNTER & HACKER QUIZ REWARDS' },
{ id: 'kcrown',   name: 'KERNEL_CROWN',    ench: 'FLOOR SHIFT',     reqBand: 5, reqTags: 2, reqLoot: 'prism',  reqLootAmt: 5, desc: 'RAISES RARE DROP FLOOR ON MED/HARD LEGS' },
{ id: 'omnitty',  name: 'OMNI_TTY0.ELF',   ench: 'ENDGAME ×3',      reqBand: 6, reqTags: 2, reqLoot: 'chip',   reqLootAmt: 6, desc: '×3.0 GLOBAL LUCK & +1 CHEST ROLL' }
];
const RARE_UPGRADES = [
{ id: 'u_bios',   name: 'OVERCLOCK_BIOS',  reqBand: 2, reqTags: 3, reqLoot: 'dust',   reqAmt: 5, maxLv: 5, desc: '+0.8× FEVER LUCK & +4s DURATION / LV' },
{ id: 'u_qprint', name: 'QUANTUM_PRINTER', reqBand: 3, reqTags: 2, reqLoot: 'ink',    reqAmt: 4, maxLv: 5, desc: '+1 BONUS TAG PER PRINTER CYCLE / LV' },
{ id: 'u_crit',   name: 'CRIT_COMPILER',   reqBand: 3, reqTags: 3, reqLoot: 'glass',  reqAmt: 5, maxLv: 5, desc: '+12% CRITICAL CHEST ×2 PULL CHANCE / LV' },
{ id: 'u_quiz',   name: 'QUIZ_EXPLOIT',    reqBand: 4, reqTags: 2, reqLoot: 'thread', reqAmt: 5, maxLv: 5, desc: '+40% QUEST, DAILY & QUIZ PAYOUTS / LV' },
{ id: 'u_magnet', name: 'LOOT_MAGNET',     reqBand: 4, reqTags: 3, reqLoot: 'prism',  reqAmt: 4, maxLv: 5, desc: '+45% ROAD LOOT FROM ALL SOURCES / LV' },
{ id: 'u_singul', name: '5D_SINGULARITY',  reqBand: 5, reqTags: 2, reqLoot: 'chip',   reqAmt: 4, maxLv: 5, desc: '×1.65 EXPONENTIAL BASE LUCK / LV' }
];
const TAG_THEMES = [
{ pre: '[ ',    suf: ' ]',    col: '#f4f6fa', sh: '#282c34', font: "'Courier New',monospace" },
{ pre: '< ',    suf: ' >',    col: '#cfd8e8', sh: '#ff1e38', font: "'VT323','Courier New',monospace" },
{ pre: '« ',    suf: ' »',    col: '#7ce8ff', sh: '#102430', font: "'Share Tech Mono',monospace" },
{ pre: ':: ',   suf: ' ::',   col: '#a3ffbe', sh: '#102818', font: "'Silkscreen','Courier New',monospace" },
{ pre: '╔═ ',   suf: ' ═╗',   col: '#d9a7ff', sh: '#ff1e38', font: "'DotGothic16',monospace" },
{ pre: '▓▒ ',   suf: ' ▒▓',   col: '#ff6b81', sh: '#f4f6fa', font: "'Press Start 2P',monospace" },
{ pre: '✦═ ',   suf: ' ═✦',   col: '#ffd166', sh: '#ff1e38', font: "'Silkscreen',monospace" },
{ pre: '◈▓ ',   suf: ' ▓◈',   col: '#ff4da6', sh: '#7ce8ff', font: "'DotGothic16',monospace" },
{ pre: '▀▄ ',   suf: ' ▄▀',   col: '#5ef2d6', sh: '#ff1e38', font: "'Share Tech Mono',monospace" },
{ pre: '╬═ ',   suf: ' ═╬',   col: '#ff9f43', sh: '#f4f6fa', font: "'VT323',monospace" },
{ pre: '█▓ ',   suf: ' ▓█',   col: '#ff1e38', sh: '#f4f6fa', font: "'Press Start 2P',monospace" },
{ pre: '✧◈ ',   suf: ' ◈✧',   col: '#f7d794', sh: '#ff1e38', font: "'Silkscreen',monospace" },
{ pre: '░▒█ ',  suf: ' █▒░',  col: '#ff3864', sh: '#7ce8ff', font: "'DotGothic16',monospace" },
{ pre: '▀▄█ ',  suf: ' █▄▀',  col: '#ffffff', sh: '#ff1e38', font: "'Press Start 2P',monospace" }
];
function getTagTheme(tObj) { return TAG_THEMES[Math.min(TAG_THEMES.length - 1, Math.max(0, (tObj && tObj.bandIdx) || 0))]; }
const MONSTERS = [
{ id: 'bunny', name: 'SYSCALL BUNNY', lootId: 'dust',   amt: 1 },
{ id: 'slime', name: 'ASLR SLIME',    lootId: 'thread', amt: 1 },
{ id: 'moth',  name: 'CHAKRA MOTH',   lootId: 'glass',  amt: 1 },
{ id: 'mimic', name: 'CANARY MIMIC',  lootId: 'ink',    amt: 1 },
{ id: 'imp',   name: 'RING0 IMP',     lootId: 'prism',  amt: 1 },
{ id: 'echo',  name: 'AKASHIC ECHO',  lootId: 'chip',   amt: 1 }
];
// RATRNG save state (localStorage 'ratrng_5250_v13'). Old saves may omit newer
// fields; the loader below copies only valid fields and leaves defaults in place.
// Save schema versions are additive: never rename or remove a field without a migration.
const state = {
mode: 'CHEST',
nodeNum: 0,
essence: 0,
shards: 0,
distance: 0,
chestsOpened: 0,
selectedLegSec: 60,
discovered: { t_0: 1 },
tagStock: { t_0: 1 },
roadLoot: { dust: 0, glass: 0, thread: 0, ink: 0, prism: 0, chip: 0 },
rarestId: 't_0',
activeTitleId: 't_0',
printerLv: 0,
printerTimer: 45,
autoSellLv: 0,
lastSeenMs: Date.now(),
gearLevels: {},
equippedGear: [],
paletteIdx: 0,
fontIdx: 0,
coilCount: 0,
hasNewGear: false,
hasNewUnlock: false,
luckLv: 0,
speedLv: 0,
multiRollLv: 0,
potions: { x3: 0, x10: 0, x50: 0 },
activePotMult: 1,
pityCount: 0,
ascensions: 0,
unlocks: { forge: false, pity: false, mutations: false, reboot: false },
legDiff: 'easy',
legClears: { easy: 0, med: 0, hard: 0 },
overclock: 0,
feverSec: 0,
perfMode: '60',
reducedMotion: false,
feats: {},
seenAnims: { NORMAL: true },
stats: { tagsSold: 0, heartsEarned: 0, fevers: 0, bounties: 0, playSec: 0 },
rareUpgrades: {},
dailyDate: '',
dailyStreak: 0,
dailies: [],
dryStreak: 0,
bandCounts: [0,0,0,0,0,0,0,0,0,0,0,0,0,0],
swarmTokens: 0,
swarmAgents: { mite: 1, mole: 0, worm: 0, spider: 0, levi: 0 },
swarmDepth: 1,
shrineLv: 0,
decryptSec: 0,
ritualFocusLeft: 0,
bounties: [
{ id: 'b1', type: 'chests', label: 'OPEN 8 CHESTS',     goal: 8,  prog: 0, rewardHearts: 40,  rewardLoot: 'dust',   rewardAmt: 4, stage: 1 },
{ id: 'b2', type: 'sell',   label: 'SELL 6 TAGS',       goal: 6,  prog: 0, rewardHearts: 55,  rewardLoot: 'glass',  rewardAmt: 3, stage: 1 },
{ id: 'b3', type: 'leg',    label: 'FINISH 1 >>HACK',   goal: 1,  prog: 0, rewardHearts: 90,  rewardLoot: 'thread', rewardAmt: 3, stage: 1 },
{ id: 'b4', type: 'quiz',   label: 'CLEAR 2 EVENTS',    goal: 2,  prog: 0, rewardHearts: 110, rewardLoot: 'ink',    rewardAmt: 3, stage: 1 }
]
};
try {
const raw = JSON.parse(localStorage.getItem('ratrng_5250_v13') || 'null');
if (raw && typeof raw === 'object') {
if (typeof raw.nodeNum === 'number') state.nodeNum = raw.nodeNum;
if (typeof raw.essence === 'number') state.essence = raw.essence;
if (typeof raw.distance === 'number') state.distance = raw.distance;
if (typeof raw.chestsOpened === 'number') state.chestsOpened = raw.chestsOpened;
if (typeof raw.selectedLegSec === 'number') state.selectedLegSec = raw.selectedLegSec;
if (raw.discovered) state.discovered = raw.discovered;
if (raw.rarestId) state.rarestId = raw.rarestId;
if (raw.activeTitleId) state.activeTitleId = raw.activeTitleId;
if (raw.gearLevels) state.gearLevels = raw.gearLevels;
if (Array.isArray(raw.equippedGear)) state.equippedGear = raw.equippedGear;
if (typeof raw.paletteIdx === 'number') state.paletteIdx = raw.paletteIdx;
if (typeof raw.fontIdx === 'number') state.fontIdx = raw.fontIdx;
if (typeof raw.shards === 'number') state.shards = raw.shards;
if (typeof raw.luckLv === 'number') state.luckLv = raw.luckLv;
if (typeof raw.speedLv === 'number') state.speedLv = raw.speedLv;
if (typeof raw.multiRollLv === 'number') state.multiRollLv = raw.multiRollLv;
if (raw.potions) Object.assign(state.potions, raw.potions);
if (typeof raw.activePotMult === 'number') state.activePotMult = raw.activePotMult;
if (typeof raw.pityCount === 'number') state.pityCount = raw.pityCount;
if (typeof raw.ascensions === 'number') state.ascensions = raw.ascensions;
if (raw.unlocks) Object.assign(state.unlocks, raw.unlocks);
if (raw.tagStock) state.tagStock = raw.tagStock;
if (raw.roadLoot) Object.assign(state.roadLoot, raw.roadLoot);
if (typeof raw.printerLv === 'number') state.printerLv = raw.printerLv;
if (typeof raw.autoSellLv === 'number') state.autoSellLv = raw.autoSellLv;
if (typeof raw.lastSeenMs === 'number') state.lastSeenMs = raw.lastSeenMs;
if (raw.feats && typeof raw.feats === 'object') state.feats = raw.feats;
if (raw.seenAnims && typeof raw.seenAnims === 'object') state.seenAnims = raw.seenAnims;
if (raw.stats && typeof raw.stats === 'object') Object.assign(state.stats, raw.stats);
if (Array.isArray(raw.bounties) && raw.bounties.length >= 3) state.bounties = raw.bounties;
if (typeof raw.overclock === 'number' && isFinite(raw.overclock)) state.overclock = raw.overclock;
if (typeof raw.feverSec === 'number' && isFinite(raw.feverSec)) state.feverSec = raw.feverSec;
if (typeof raw.perfMode === 'string') state.perfMode = raw.perfMode;
if (typeof raw.reducedMotion === 'boolean') state.reducedMotion = raw.reducedMotion;
if (raw.legDiff === 'easy' || raw.legDiff === 'med' || raw.legDiff === 'hard') state.legDiff = raw.legDiff;
if (raw.legClears && typeof raw.legClears === 'object') Object.assign(state.legClears, raw.legClears);
if (raw.rareUpgrades && typeof raw.rareUpgrades === 'object') state.rareUpgrades = raw.rareUpgrades;
if (typeof raw.dailyDate === 'string') state.dailyDate = raw.dailyDate;
if (typeof raw.dailyStreak === 'number') state.dailyStreak = raw.dailyStreak;
if (Array.isArray(raw.dailies)) state.dailies = raw.dailies;
if (typeof raw.dryStreak === 'number') state.dryStreak = raw.dryStreak;
if (Array.isArray(raw.bandCounts) && raw.bandCounts.length === 14) state.bandCounts = raw.bandCounts;
if (typeof raw.swarmTokens === 'number') state.swarmTokens = raw.swarmTokens;
if (raw.swarmAgents && typeof raw.swarmAgents === 'object') Object.assign(state.swarmAgents, raw.swarmAgents);
if (typeof raw.swarmDepth === 'number') state.swarmDepth = raw.swarmDepth;
if (typeof raw.shrineLv === 'number') state.shrineLv = raw.shrineLv;
if (typeof raw.decryptSec === 'number') state.decryptSec = raw.decryptSec;
if (typeof raw.ritualFocusLeft === 'number') state.ritualFocusLeft = raw.ritualFocusLeft;
if (raw.v3Pet && typeof raw.v3Pet === 'object') {
  const p = raw.v3Pet;
  const pnum = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
  state.v3Pet = {
    xp: Math.max(0, pnum(p.xp, 0)),
    stage: Math.max(0, Math.floor(pnum(p.stage, 0))),
    mood: Math.min(1, Math.max(0.2, pnum(p.mood, 0.72))),
    scrap: Math.max(0, Math.floor(pnum(p.scrap, 0))),
    boops: Math.max(0, Math.floor(pnum(p.boops, 0))),
    tricks: Math.max(0, Math.floor(pnum(p.tricks, 0))),
    feeds: Math.max(0, Math.floor(pnum(p.feeds, 0))),
    bond: Math.min(100, Math.max(0, pnum(p.bond, 0))),
    playBuffSec: Math.max(0, pnum(p.playBuffSec, 0))
  };
}
if (raw.v3UnlocksSeen && typeof raw.v3UnlocksSeen === 'object') {
  state.v3UnlocksSeen = { pet: !!raw.v3UnlocksSeen.pet, gear: !!raw.v3UnlocksSeen.gear, daily: !!raw.v3UnlocksSeen.daily };
}
if (typeof raw.v3HwIdx === 'number' && Number.isFinite(raw.v3HwIdx)) state.v3HwIdx = raw.v3HwIdx;
if (typeof raw.roomTagsLeft === 'number' && Number.isFinite(raw.roomTagsLeft)) state.roomTagsLeft = Math.max(0, Math.floor(raw.roomTagsLeft));
if (typeof raw.roomTagsMax === 'number' && Number.isFinite(raw.roomTagsMax)) state.roomTagsMax = Math.max(1, Math.floor(raw.roomTagsMax));
if (raw.unlockedPalettes && typeof raw.unlockedPalettes === 'object') {
  state.unlockedPalettes = {};
  Object.keys(raw.unlockedPalettes).forEach((k) => { if (raw.unlockedPalettes[k]) state.unlockedPalettes[k] = true; });
}
}
} catch (_) {}
function getTodayKey() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function ensureDailies() {
const today = getTodayKey();
if (state.dailyDate !== today || !Array.isArray(state.dailies) || state.dailies.length < 3) {
if (state.dailyDate && state.dailyDate !== today) state.dailyStreak = Math.min(30, (state.dailyStreak || 0) + 1);
state.dailyDate = today;
const sm = 1 + (state.dailyStreak || 0) * 0.25;
state.dailies = [
{ id: 'd1', type: 'chests', label: 'DAILY: OPEN 12 CHESTS', goal: 12, prog: 0, claimed: false, hearts: Math.round(90 * sm), loot: 'glass', amt: 4 },
{ id: 'd2', type: 'sell',   label: 'DAILY: SELL 10 TAGS',   goal: 10, prog: 0, claimed: false, hearts: Math.round(120 * sm), loot: 'ink', amt: 4 },
{ id: 'd3', type: 'leg',    label: 'DAILY: CLEAR 2 >>HACK', goal: 2,  prog: 0, claimed: false, hearts: Math.round(160 * sm), loot: 'prism', amt: 3 }
];
}
}
ensureDailies();
function getRareUpgLv(id) { return (state.rareUpgrades && state.rareUpgrades[id]) ? state.rareUpgrades[id] : 0; }
// Send RATRNG high-water metrics to the shared catalog store. Silent on boot;
// saveState() calls this without opts so newly earned unlocks show one toast.
function reportUnlocks(opts) {
  if (!window.RatUnlocks) return;
  try {
    const rareTag = getTitleById(state.rarestId || state.activeTitleId || 't_0');
    window.RatUnlocks.report('ratrng', {
      distance: Math.floor(state.distance || 0),
      odds: rareTag ? rareTag.odds : 0,
      chests: Math.floor(state.chestsOpened || 0),
      unique: Object.keys(state.discovered || {}).length,
      hardClears: (state.legClears && state.legClears.hard) || 0,
      ascensions: Math.floor(state.ascensions || 0),
    }, opts || {});
  } catch (_) {}
}
reportUnlocks({ silent: true });
// Single save path: update derived palette state, write localStorage, then report unlocks.
function saveState() {
  try { checkGradualPalettes(); } catch(_) {}
state.lastSeenMs = Date.now();
try { localStorage.setItem('ratrng_5250_v13', JSON.stringify(state)); } catch (_) {}
reportUnlocks();
}
function getTitleById(id) { return TITLE_MAP[id] || TITLES[0]; }
function isGearEquipped(id) { return state.equippedGear.indexOf(id) !== -1; }
function getGearTier(id) { return isGearEquipped(id) ? (state.gearLevels[id] || 0) : 0; }
function unlockPaletteByIdx(idx, reason) {
const pal = PALETTES[idx]; if (!pal) return false;
state.unlockedPalettes = state.unlockedPalettes || { mono: true };
if (state.unlockedPalettes[pal.id]) return false;
state.unlockedPalettes[pal.id] = true;
showPaletteReward(idx, reason || 'SPECIAL LOOT DROP');
AudioEngine.playChime(3, true); return true;
}

let palBannerTimer = null;
function showPaletteReward(idx, reason) {
  const pal = PALETTES[idx];
  if (!pal) return;
  let b = document.getElementById('pal-reward-banner');
  if (!b) {
    b = document.createElement('div');
    b.id = 'pal-reward-banner';
    document.body.appendChild(b);
  }
  const cols = [pal.g, pal.m, pal.a, pal.r].map(c => '#' + Number(c).toString(16).padStart(6, '0'));
  b.innerHTML =
    '<div class="pr-kicker">★ SPECIAL LOOT // PALETTE UNLOCKED ★</div>' +
    '<div class="pr-name">[' + pal.name + ']</div>' +
    '<div style="font-size:11px;color:#a1a8b8;margin-bottom:8px;">' + (reason || 'MILESTONE REACHED') + '</div>' +
    '<div class="pr-swatches">' + cols.map(c => '<span class="pr-sw" style="background:' + c + '"></span>').join('') + '</div>' +
    '<button type="button" class="pr-eq" id="pr-equip-btn">EQUIP PALETTE</button>';
  b.classList.add('show');
  const eq = document.getElementById('pr-equip-btn');
  if (eq) eq.onclick = () => {
    activePaletteIdx = idx;
    state.paletteIdx = idx;
    applyActivePalette(); saveState(); syncHUD();
    b.classList.remove('show');
  };
  if (palBannerTimer) clearTimeout(palBannerTimer);
  palBannerTimer = setTimeout(() => b.classList.remove('show'), 6500);
}
function checkGradualPalettes() {
  const ch = state.chestsOpened || 0;
  const ge = Object.values(state.gearLevels || {}).reduce((a, b) => a + b, 0);
  if (ch >= 15) unlockPaletteByIdx(1, '15 CHESTS LOOTED');
  if (ch >= 50 || (state.nodeNum || 0) >= 1) unlockPaletteByIdx(2, 'FIRST //HACK MILESTONE');
  if (ch >= 140 || ge >= 1) unlockPaletteByIdx(3, 'FIRST GEAR CRAFTED');
  if (ch >= 320 || (state.nodeNum || 0) >= 3) unlockPaletteByIdx(4, 'DEEP CYBERSPACE (NODE 3)');
  if (ch >= 650 || (state.swarmAgents || 0) >= 1) unlockPaletteByIdx(5, 'SWARM ONLINE');
  if ((state.ascensions || 0) >= 1) unlockPaletteByIdx(6, '5D ASCENSION');
}

function getMaxPaletteTier() {
let maxIdx = 0; for (let i = 0; i < PALETTES.length; i++) { if (state.unlockedPalettes && state.unlockedPalettes[PALETTES[i].id]) maxIdx = i; }
const pLv = getGearTier('prism');
if (pLv <= 0 && maxIdx <= 0) return 0;
let tier = pLv + Math.min(2, state.nodeNum);
if (state.activeTitleId === 'kintsugi') tier += 1;
return Math.max(maxIdx, Math.min(PALETTES.length - 1, tier));
}
function getBuyLuckCost() { return Math.round(25 * Math.pow(1.95, state.luckLv)); }
function getBuySpeedCost() { return Math.round(35 * Math.pow(2.15, state.speedLv)); }
function getMultiRollCost() { return Math.round(450 * Math.pow(5.2, state.multiRollLv)); }
function getPrinterCost() { return state.printerLv === 0 ? 75 : Math.round(110 * Math.pow(2.65, state.printerLv)); }
function getAutoSellCost() { return Math.round(220 * Math.pow(3.8, state.autoSellLv)); }
function getBandMasteryBonus() {
let b = 0;
const arr = state.bandCounts || [];
for (let i = 0; i < arr.length; i++) {
const c = arr[i] || 0;
if (c >= 10) b += 0.02;
if (c >= 50) b += 0.04;
if (c >= 250) b += 0.08;
}
return b;
}
function getActiveTitleEff(type) {
const t = getTitleById(state.activeTitleId);
return (t && t.effType === type) ? (t.effVal * (isGearEquipped('cathode') ? 1.35 : 1.0)) : 0;
}
function getSellMult() {
let m = 1.0 + getActiveTitleEff('sellMult') * 0.5 + getGearTier('broker') * 0.25 + getBandMasteryBonus();
m *= (1.0 + state.ascensions * 0.55);
return m;
}
function getPrinterCycleSec() {
const spd = 1 + (Math.max(0, state.printerLv - 1)) * 0.14 + getGearTier('thermal') * 0.22 + getActiveTitleEff('printSpd') * 0.5;
return Math.max(12.0, 90.0 / spd);
}
function getTotalLuck(overclock, isPity) {
const discCount = Object.keys(state.discovered).length;
const compBonus = Math.log2(1 + discCount) * 0.14;
const dryBonus = Math.min(0.50, (state.dryStreak || 0) * 0.01);
let luck = 1.0 + state.luckLv * 0.12 + Math.min(1.5, state.nodeNum * 0.08) + Math.log2(1 + state.distance / 40) * 0.08 + compBonus + dryBonus + getBandMasteryBonus();
luck += getGearTier('lens') * 0.18 + getGearTier('prism') * 0.10 + getActiveTitleEff('luckAdd') * 0.45;
luck *= (1.0 + getActiveTitleEff('luckMult') * 0.45);
if (isGearEquipped('mirror')) luck *= (1.12 + getGearTier('mirror') * 0.05);
luck *= (1.0 + state.ascensions * 0.65);
if (state.activePotMult > 1) luck *= (1 + (state.activePotMult - 1) * 0.5);
if (overclock) luck *= 1.8;
if (isPity) luck *= 2.5;
const softCap = 40 * (1 + (state.ascensions || 0) * 1.5);
if (luck > softCap) luck = softCap + Math.pow(luck - softCap, 0.76);
return luck;
}
function getWalkSpeedMult() {
const raw = state.speedLv * 0.08 + Math.min(0.6, state.nodeNum * 0.03) + getGearTier('skates') * 0.14 + getGearTier('rustd') * 0.18 + getActiveTitleEff('walk') * 0.4;
return 1.0 + 1.65 * (1 - Math.exp(-raw / 1.85));
}
function getRebootReq(asc) {
const sealBands = [
Math.min(12, 4 + asc),
Math.min(13, 5 + asc)
];
const specificIds = sealBands.map((b, k) => {
const st = BAND_STARTS[b] || 0;
const sz = BAND_SIZES[b] || 1;
const pick = TITLES[st + ((asc * 19 + k * 37 + 7) % sz)];
return pick ? pick.id : null;
}).filter(Boolean);
const reqChests = Math.round(600 * Math.pow(2.4, asc));
const reqUnique = Math.min(5000, Math.round(140 * Math.pow(1.75, asc)));
const reqHearts = Math.round(18000 * Math.pow(7.5, asc));
const reqTokens = Math.round(900 * Math.pow(3.6, asc));
const reqHardLegs = 2 + asc * 2;
const reqDepth = 2 + asc * 2;
const reqSets = Math.min(3, 1 + Math.floor(asc / 2));
return { sealBands, specificIds, reqChests, reqUnique, reqHearts, reqTokens, reqHardLegs, reqDepth, reqSets };
}
function countStockAtBand(minBand) {
let total = 0;
Object.keys(state.tagStock).forEach((id) => {
const qty = state.tagStock[id] || 0;
if (qty > 0 && getTitleById(id).bandIdx >= minBand) total += qty;
});
return total;
}
function consumeStockAtBand(minBand, needed) {
let rem = needed;
for (let i = 0; i < TITLES.length && rem > 0; i++) {
const t = TITLES[i];
if (t.bandIdx < minBand) continue;
const have = state.tagStock[t.id] || 0;
if (have <= 0) continue;
const take = Math.min(have, rem);
state.tagStock[t.id] -= take;
rem -= take;
}
}
function sellAllDupes() {
let earned = 0;
let soldCount = 0;
const mult = getSellMult();
Object.keys(state.tagStock).forEach((id) => {
const have = state.tagStock[id] || 0;
if (have > 1) {
const sellQty = have - 1;
const t = getTitleById(id);
earned += Math.max(1, Math.round(t.sellVal * sellQty * mult));
soldCount += sellQty;
state.tagStock[id] = 1;
}
});
if (soldCount > 0) {
state.essence += earned;
AudioEngine.playBoop(560);
let kintMsg = '';
const nowKint = Date.now();
if (isGearEquipped('kintsugi') && soldCount >= 25 && (nowKint - (state.lastKintMs || 0)) >= 60000 && Math.random() < Math.min(0.30, 0.14 + getGearTier('kintsugi') * 0.04)) {
state.lastKintMs = nowKint;
const upTag = rollTitle(Math.min(18, getTotalLuck(false, false) * 1.15));
state.discovered[upTag.id] = (state.discovered[upTag.id] || 0) + 1;
state.tagStock[upTag.id] = (state.tagStock[upTag.id] || 0) + 1;
kintMsg = ' · KINTSUGI: ' + upTag.name;
}
showToast('SOLD ' + soldCount + ' TAGS', '+' + earned.toLocaleString() + '♥' + kintMsg);
saveState(); syncHUD();
if (drawer.classList.contains('open')) renderDrawer();
}
return earned;
}
function checkFeatureUnlocks(rolledOdds) {
let unlockedNow = null;
if (!state.unlocks.forge && (rolledOdds >= 64 || state.nodeNum >= 2)) {
state.unlocks.forge = true;
unlockedNow = 'FORGE UNLOCKED!';
}
if (!state.unlocks.pity && (rolledOdds >= 256 || state.chestsOpened >= 25)) {
state.unlocks.pity = true;
unlockedNow = 'FATE PITY UNLOCKED!';
}
if (!state.unlocks.mutations && (rolledOdds >= 1024 || state.ascensions >= 1)) {
state.unlocks.mutations = true;
unlockedNow = 'MUTATIONS UNLOCKED!';
}
if (!state.unlocks.reboot && (rolledOdds >= 4096 || state.nodeNum >= 5)) {
state.unlocks.reboot = true;
unlockedNow = '5D REBOOT UNLOCKED!';
}
if (unlockedNow) {
state.hasNewUnlock = true;
AudioEngine.playChime(5, true);
triggerTear();
showToast(unlockedNow, 'CHECK [LUCK] DRAWER');
}
}
const crtViewport = document.getElementById('crt-viewport');
const canvas = document.getElementById('gl-canvas');
const crtTear = document.getElementById('crt-tear');
const essenceReadout = document.getElementById('essence-readout');
const metaLine = document.getElementById('meta-line');
const phaseLabel = document.getElementById('phase-label');
const palettePill = document.getElementById('palette-pill');
const fontPill = document.getElementById('font-pill');
const headTitleText = document.getElementById('head-title-text');
const headTitleOdds = document.getElementById('head-title-odds');
const legBar = document.getElementById('leg-bar');
const legChips = Array.from(document.querySelectorAll('.leg-chip'));
const pullToast = document.getElementById('pull-toast');
const pullTitleEl = document.getElementById('pull-title');
const pullSubEl = document.getElementById('pull-sub');
const btnPath = document.getElementById('btn-path');
const btnLuck = document.getElementById('btn-luck');
const btnGear = document.getElementById('btn-gear');
const drawerTabs = document.getElementById('drawer-tabs');
const pityBar = document.getElementById('pity-bar');
const potActivePill = document.getElementById('pot-active-pill');
const btnTitles = document.getElementById('btn-titles');
const btnMute = document.getElementById('btn-mute');
const stageWrapper = document.getElementById('stage-wrapper');
const overclockFill = document.getElementById('overclock-fill');
const sysPill = document.getElementById('sys-pill');
const swarmPill = document.getElementById('swarm-pill');
const SWARM_AGENTS_DEF = [
{ id: 'mite',   face: '(o_o)', name: 'BIT_MITE',     tps: 0.4,  baseCost: 15,   desc: 'Tiny ASCII nommer chewing surface bits' },
{ id: 'mole',   face: '^._.^', name: 'GREP_MOLE',    tps: 1.4,  baseCost: 65,   desc: 'Burrows through dense hex ore veins' },
{ id: 'worm',   face: '~~:3',  name: 'SED_WORM',     tps: 4.2,  baseCost: 240,  desc: 'Stream-edits rock straight into ⌘ tokens' },
{ id: 'spider', face: '=oo=', name: 'AWK_SPIDER', tps: 12.0, baseCost: 900,  desc: 'Parses deep obsidian blocks at scale' },
{ id: 'levi',   face: '[◈_◈]', name: '5D_LEVIATHAN', tps: 38.0, baseCost: 3400, desc: 'Consumes entire strata of void memory' }
];
const SWARM_COLS = 30, SWARM_ROWS = 9;
const swarmGrid = new Uint8Array(SWARM_COLS * SWARM_ROWS);
function refillSwarmGrid() {
for (let i = 0; i < swarmGrid.length; i++) swarmGrid[i] = 1 + Math.floor(Math.random() * 4);
}
refillSwarmGrid();
const swarmBots = [];
function syncSwarmBots() {
const target = [];
SWARM_AGENTS_DEF.forEach((d) => {
const cnt = Math.min(6, (state.swarmAgents && state.swarmAgents[d.id]) || 0);
for (let i = 0; i < cnt; i++) target.push(d.face);
});
while (swarmBots.length < target.length) {
swarmBots.push({ x: Math.random() * SWARM_COLS, y: Math.random() * SWARM_ROWS, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 2.5, face: target[swarmBots.length] });
}
swarmBots.length = target.length;
for (let i = 0; i < target.length; i++) swarmBots[i].face = target[i];
}
syncSwarmBots();
function isSwarmUnlocked() { return state.nodeNum >= 2 || state.chestsOpened >= 12 || state.ascensions >= 1; }
function getSwarmTPS() {
let tps = 0;
SWARM_AGENTS_DEF.forEach((d) => { tps += ((state.swarmAgents && state.swarmAgents[d.id]) || 0) * d.tps; });
return tps * (1 + ((state.swarmDepth || 1) - 1) * 0.45) * (1 + (state.shrineLv || 0) * 0.15);
}
let swarmSubTab = 'mine';
let swarmCanvasEl = null;
function stepAndDrawSwarm(dt) {
const tps = getSwarmTPS();
if (isSwarmUnlocked() && tps > 0) {
state.swarmTokens = (state.swarmTokens || 0) + tps * dt;
}
if (state.decryptSec > 0) {
state.decryptSec = Math.max(0, state.decryptSec - dt);
if (state.decryptSec === 0) {
const rL = ROAD_LOOT[Math.floor(Math.random() * ROAD_LOOT.length)];
state.roadLoot[rL.id] = (state.roadLoot[rL.id] || 0) + 4;
state.shards += 2;
showToast('BLACK BOX CRACKED', '+4 ' + rL.name + ' + 2 ◈ SHARDS');
AudioEngine.playChime(4, true);
saveState();
}
}
if (!swarmCanvasEl || activeTab !== 'swarm' || swarmSubTab !== 'mine') return;
const ctx2 = swarmCanvasEl.getContext('2d');
if (!ctx2) return;
const w = swarmCanvasEl.width, h = swarmCanvasEl.height;
const cw = w / SWARM_COLS, ch = h / SWARM_ROWS;
const pal = PALETTES[activePaletteIdx] || PALETTES[0];
ctx2.fillStyle = '#050608';
ctx2.fillRect(0, 0, w, h);
ctx2.font = 'bold 13px "Courier New", monospace';
ctx2.textAlign = 'center';
ctx2.textBaseline = 'middle';
const glyphs = ['·', '░', '▒', '▓', '█'];
let leftBlocks = 0;
for (let r = 0; r < SWARM_ROWS; r++) {
for (let c = 0; c < SWARM_COLS; c++) {
const v = swarmGrid[r * SWARM_COLS + c];
if (v > 0) leftBlocks++;
ctx2.fillStyle = v === 4 ? pal.a : (v === 3 ? pal.s : (v === 2 ? '#5a6070' : '#262a34'));
ctx2.fillText(glyphs[v], (c + 0.5) * cw, (r + 0.5) * ch);
}
}
if (leftBlocks < 24) refillSwarmGrid();
for (let i = 0; i < swarmBots.length; i++) {
const b = swarmBots[i];
b.x += b.vx * dt; b.y += b.vy * dt;
if (b.x < 0.5 || b.x > SWARM_COLS - 0.5) { b.vx *= -1; b.x = Math.max(0.5, Math.min(SWARM_COLS - 0.5, b.x)); }
if (b.y < 0.5 || b.y > SWARM_ROWS - 0.5) { b.vy *= -1; b.y = Math.max(0.5, Math.min(SWARM_ROWS - 0.5, b.y)); }
if (Math.random() < dt * 2.2) { b.vx = (Math.random() - 0.5) * 5.2; b.vy = (Math.random() - 0.5) * 3.0; }
const gx = Math.floor(b.x), gy = Math.floor(b.y);
const idx = gy * SWARM_COLS + gx;
if (swarmGrid[idx] > 0 && Math.random() < dt * 4.5) {
swarmGrid[idx] -= 1;
ctx2.fillStyle = pal.r;
ctx2.fillText('⌘', b.x * cw, b.y * ch - 8);
}
ctx2.fillStyle = pal.r;
ctx2.fillText(b.face, b.x * cw, b.y * ch);
}
}
const eventModal = document.getElementById('event-modal');
const evKicker = document.getElementById('ev-kicker');
const evAscii = document.getElementById('ev-ascii');
const evPrompt = document.getElementById('ev-prompt');
const evChoices = document.getElementById('ev-choices');
function getLegSpec(diff) {
const d = (diff === 'med' || diff === 'hard') ? diff : 'easy';
const c = (state.legClears && state.legClears[d]) ? state.legClears[d] : 0;
if (d === 'hard') return { diff: 'hard', label: 'HARD', sec: 300 + c * 120, mult: +(4.5 + c * 0.8).toFixed(1), lootTierMin: 3, lootTierMax: 5, bonusTags: 2 };
if (d === 'med')  return { diff: 'med',  label: 'MED',  sec: 120 + c * 60,  mult: +(2.4 + c * 0.45).toFixed(1), lootTierMin: 1, lootTierMax: 4, bonusTags: 1 };
return { diff: 'easy', label: 'EASY', sec: 45 + c * 25, mult: +(1.35 + c * 0.2).toFixed(1), lootTierMin: 0, lootTierMax: 2, bonusTags: 0 };
}
const RANDOM_EVENTS = [
{
kicker: '> HACKER QUIZ // PORT CHECK',
ascii: '  [?] ssh root@void\n  (o_o) < "port?"',
prompt: 'A sleepy sysadmin stops you on the stepping stones: "pop quiz rat, what default port is SSH?"',
choices: [
{ label: '22 (obviously)', fn: () => { state.roadLoot.ink += 3; grantChestTitle('SSH_OK', 4.0); return '+3 SIGIL_INK + ×4 ROLL'; } },
{ label: '8080 (guessing)', fn: () => { state.roadLoot.dust += 2; return 'WRONG LOL (+2 BIT_DUST PITY)'; } },
{ label: '42069 (custom)', fn: () => { chargeOverclock(55); return 'BASED (+55% OVERCLOCK)'; } }
]
},
{
kicker: '> HACKER QUIZ // VIM TRAP',
ascii: '  ~\n  ~  [INSERT]\n  -- TRAPPED --',
prompt: 'You accidentally opened Vim inside a smart toaster. How do you escape without saving?',
choices: [
{ label: ':q! + Enter', fn: () => { state.roadLoot.glass += 3; journey.remainingSec = Math.max(2, journey.remainingSec - 12); return 'ESCAPED (-12s + 3 CRT_GLASS)'; } },
{ label: 'unplug the toaster', fn: () => { state.roadLoot.dust += 4; chargeOverclock(30); return 'VALID (+4 BIT_DUST + 30% FEVER)'; } },
{ label: 'live in vim forever', fn: () => { grantChestTitle('VIM_MONK', 2.5); return 'ASCETIC (+×2.5 TITLE ROLL)'; } }
]
},
{
kicker: '> DUMB INTERNET // FORUM MOD',
ascii: '  [MOD] >:\\\n  "NO 101010 POSTING"',
prompt: 'A forum mod moved your thread to the archive for "being too binary". What is your move?',
choices: [
{ label: 'post it again in hex', fn: () => { state.roadLoot.thread += 3; chargeOverclock(35); return 'BANNED +3 SOCK_THREAD +35% FEVER'; } },
{ label: 'dm them a bunny jpg', fn: () => { grantChestTitle('BUNNY_BRIBE', 3.0); return 'UNBANNED (FREE ×3 ROLL)'; } }
]
},
{
kicker: '> ROADSIDE CREATURE // (o_o)',
ascii: '     (o_o)\n   "u got games\n   on ur tty0?"',
prompt: 'A tiny ASCII creature blocks the path and asks if you have games on your terminal.',
choices: [
{ label: 'show them RATRNG', fn: () => { state.roadLoot.glass += 3; state.essence += 35; return 'THEY LOVE IT (+♥35 + 3 GLASS)'; } },
{ label: 'ssh into (o_o)', fn: () => { state.roadLoot.prism += 1; grantChestTitle('PWNED_CRT', 4.5); return 'ROOTED (+1 5D_PRISM + ×4.5 ROLL)'; } }
]
},
{
kicker: '> HACKER QUIZ // HTTP STATUS',
ascii: '  HTTP/1.1 418\n   [TEAPOT]',
prompt: 'A glowing vending machine refuses to brew coffee. What HTTP status code is "I\'m a teapot"?',
choices: [
{ label: '418', fn: () => { state.roadLoot.ink += 3; chargeOverclock(45); return 'RFC 2324 (+3 INK + 45% FEVER)'; } },
{ label: '404', fn: () => { state.roadLoot.dust += 2; return 'NOT FOUND (+2 BIT_DUST)'; } },
{ label: '500', fn: () => { state.roadLoot.thread += 2; return 'SERVER MELTED (+2 THREAD)'; } }
]
},
{
kicker: '> DUMB INTERNET // AIRLOCK SOCKS',
ascii: '  [AIRLOCK 04]\n  missing: 1 sock',
prompt: 'The ship logs say your left striped sock drifted into low orbit. Investigate?',
choices: [
{ label: 'spacewalk for it', fn: () => { state.roadLoot.thread += 4; journey.remainingSec = Math.max(2, journey.remainingSec - 10); return 'GOT IT (+4 THREAD -10s)'; } },
{ label: 'let the void keep it', fn: () => { grantChestTitle('VOID_SOCK', 3.5); return 'OFFERING ACCEPTED (×3.5 ROLL)'; } }
]
},
{
kicker: '> HACKER QUIZ // CHMOD',
ascii: '  -rwxrwxrwx\n  sudo chmod ???',
prompt: 'You want literally everyone on Earth to read, write, and execute your cursed diary. What octal?',
choices: [
{ label: '777', fn: () => { state.roadLoot.chip += 1; grantChestTitle('WORLD_RWX', 5.0); return 'INSECURE & BASED (+1 CHIP + ×5 ROLL)'; } },
{ label: '644', fn: () => { state.roadLoot.dust += 3; return 'TOO RESPONSIBLE (+3 BIT_DUST)'; } },
{ label: '000', fn: () => { chargeOverclock(40); return 'LOCKED SELF OUT (+40% FEVER)'; } }
]
},
{
kicker: '> DUMB INTERNET // 5D CAPTCHA',
ascii: '  [ ] NOT A RAT\n  select all: VIBES',
prompt: 'A terminal gate throws a 5D CAPTCHA: "Select all squares containing normal behavior."',
choices: [
{ label: 'select zero squares', fn: () => { state.roadLoot.prism += 2; journey.remainingSec = Math.max(2, journey.remainingSec - 15); return 'VERIFIED (+2 5D_PRISM -15s)'; } },
{ label: 'click the bunny', fn: () => { chargeOverclock(60); return 'BUNNY APPROVED (+60% FEVER)'; } }
]
},
{
kicker: '> HACKER QUIZ // DNS PORT',
ascii: '  dig @1.1.1.1\n  void.local A ?',
prompt: 'A DNS gremlin ate your domain name. What default port does DNS run on?',
choices: [
{ label: '53', fn: () => { state.roadLoot.ink += 4; grantChestTitle('DNS_OK', 4.0); return 'RESOLVED (+4 INK + ×4 ROLL)'; } },
{ label: '80', fn: () => { state.roadLoot.dust += 2; return 'THATS HTTP (+2 BIT_DUST)'; } },
{ label: 'it is always dns', fn: () => { chargeOverclock(50); state.roadLoot.glass += 2; return 'TRUE (+2 GLASS + 50% FEVER)'; } }
]
},
{
kicker: '> DUMB INTERNET // SMART FRIDGE',
ascii: '  [FRIDGE OS]\n  uptime: 999d',
prompt: 'You broke into a smart fridge running Linux 2.6. There is a 400MB meme folder inside.',
choices: [
{ label: 'scp the memes', fn: () => { grantChestTitle('FRIDGE_PNG', 3.5); state.roadLoot.dust += 3; return 'STOLEN (+3 DUST + ×3.5 ROLL)'; } },
{ label: 'overclock the freezer', fn: () => { state.roadLoot.glass += 4; chargeOverclock(35); return 'CRYO MODE (+4 GLASS + 35% FEVER)'; } }
]
},
{
kicker: '> DUMB INTERNET // PRINTER JAM',
ascii: '  [THERMAL]\n  PC LOAD LETTER',
prompt: 'Your 45-second Thermal Tag Printer is screaming "PC LOAD LETTER" at 3AM.',
choices: [
{ label: 'bonk it gently', fn: () => { grantChestTitle('BONK_TAG', 2.8); return 'SPAT OUT A RARE TAG (×2.8 ROLL)'; } },
{ label: 'feed it binary receipts', fn: () => { state.roadLoot.ink += 3; state.essence += 45; return '+3 SIGIL_INK + ♥45'; } }
]
},
{
kicker: '> HACKER QUIZ // LOCALHOST',
ascii: '  ping ???\n  64 bytes: 0.01ms',
prompt: 'A lost packet asks for directions home. What is the classic IPv4 loopback address?',
choices: [
{ label: '127.0.0.1', fn: () => { state.roadLoot.chip += 1; journey.remainingSec = Math.max(2, journey.remainingSec - 14); return 'HOME SWEET HOME (+1 CHIP -14s)'; } },
{ label: '192.168.1.1', fn: () => { state.roadLoot.dust += 2; return 'THATS UR ROUTER (+2 DUST)'; } },
{ label: '::1 (ipv6 snob)', fn: () => { state.roadLoot.prism += 1; chargeOverclock(45); return 'FANCY (+1 PRISM + 45% FEVER)'; } }
]
}
];
let activeRandomEvent = null;
let nextEventAtSec = 0;
function _origTriggerRandomEvent() {
if (activeRandomEvent) return;
const ev = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
activeRandomEvent = ev;
evKicker.textContent = ev.kicker;
evAscii.textContent = ev.ascii;
evPrompt.textContent = ev.prompt;
evChoices.innerHTML = '';
ev.choices.forEach((ch) => {
const btn = document.createElement('button');
btn.type = 'button';
btn.className = 'ev-btn';
btn.textContent = '> ' + ch.label;
btn.addEventListener('click', () => {
if (!activeRandomEvent) return;
activeRandomEvent = null;
AudioEngine.ensure();
AudioEngine.playChime(2, true);
const msg = ch.fn();
advanceBounty('quiz', 1);
if (isGearEquipped('pbunny')) { const rL = ROAD_LOOT[Math.floor(Math.random() * ROAD_LOOT.length)]; state.roadLoot[rL.id] = (state.roadLoot[rL.id] || 0) + 1; }
eventModal.classList.remove('open');
saveState(); syncHUD();
if (drawer.classList.contains('open')) renderDrawer();
showToast('EVENT CLEARED', msg);
});
evChoices.appendChild(btn);
});
AudioEngine.playBoop(520);
triggerTear();
eventModal.classList.add('open');
}

let activeMinigameRaf = null;
function stopEncounterMinigame() {
  if (activeMinigameRaf) { cancelAnimationFrame(activeMinigameRaf); activeMinigameRaf = null; }
}
function triggerNovelEncounter() {
  if (activeRandomEvent) return;
  stopEncounterMinigame();
  const roll = Math.random();
  if (roll < 0.42) {
    // MINIGAME 1: SIGNAL LOCK TIMING SWEEP
    activeRandomEvent = { type: 'SIGNAL_LOCK' };
    evKicker.textContent = '// INTERCEPT · SIGNAL LOCK';
    evAscii.textContent = '  [===> SIGNAL DETECTED <===]';
    evPrompt.textContent = 'Hit LOCK SIGNAL when the red phosphor needle crosses the green sync window.';
    evChoices.innerHTML = '';
    const box = document.createElement('div');
    box.id = 'ev-minigame';
    const zoneStart = 28 + Math.floor(Math.random() * 34);
    const zoneW = 20;
    box.innerHTML = '<div class="sig-track"><div class="sig-zone" style="left:' + zoneStart + '%;width:' + zoneW + '%"></div><div class="sig-needle" id="sig-needle" style="left:0%"></div></div>';
    evChoices.appendChild(box);
    const lockBtn = document.createElement('button');
    lockBtn.type = 'button'; lockBtn.className = 'ev-btn';
    lockBtn.textContent = '> [ LOCK SIGNAL ]';
    evChoices.appendChild(lockBtn);

    let pos = 0, dir = 1, lastT = performance.now();
    const needle = box.querySelector('#sig-needle');
    function step(now) {
      const dt = Math.min(0.05, (now - lastT) * 0.001); lastT = now;
      pos += dir * dt * 115;
      if (pos >= 98) { pos = 98; dir = -1; }
      if (pos <= 0) { pos = 0; dir = 1; }
      if (needle) needle.style.left = pos + '%';
      if (activeRandomEvent && activeRandomEvent.type === 'SIGNAL_LOCK') {
        activeMinigameRaf = requestAnimationFrame(step);
      }
    }
    activeMinigameRaf = requestAnimationFrame(step);

    lockBtn.addEventListener('click', () => {
      if (!activeRandomEvent) return;
      stopEncounterMinigame();
      activeRandomEvent = null;
      AudioEngine.ensure();
      const inZone = pos >= zoneStart && pos <= (zoneStart + zoneW);
      const rL = ROAD_LOOT[Math.floor(Math.random() * ROAD_LOOT.length)];
      let msg;
      if (inZone) {
        state.roadLoot[rL.id] = (state.roadLoot[rL.id] || 0) + 4;
        state.shards = (state.shards || 0) + 2;
        chargeOverclock(30);
        AudioEngine.playChime(4, true);
        msg = 'CRITICAL LOCK! +4 ' + rL.name + ' +2 SHARDS +30% FEVER';
      } else {
        state.roadLoot[rL.id] = (state.roadLoot[rL.id] || 0) + 1;
        AudioEngine.playBoop(240);
        msg = 'PARTIAL SIGNAL (+1 ' + rL.name + ')';
      }
      advanceBounty('quiz', 1);
      eventModal.classList.remove('open');
      saveState(); syncHUD();
      if (drawer.classList.contains('open')) renderDrawer();
      showToast(inZone ? 'SIGNAL LOCKED' : 'SIGNAL GRAZE', msg);
    });
    AudioEngine.playBoop(560); triggerTear();
    eventModal.classList.add('open');
    return;
  } else if (roll < 0.76) {
    // MINIGAME 2: 3-NODE HEX BREACH SEQUENCE
    activeRandomEvent = { type: 'HEX_BREACH' };
    evKicker.textContent = '// FIREWALL · HEX SEQUENCE';
    evAscii.textContent = '  [ 0xA1 :: 0xF0 :: 0x7C :: 0x0E ]';
    const labels = ['0xA1', '0xF0', '0x7C', '0x0E'];
    const seq = [0, 1, 2, 3].sort(() => Math.random() - 0.5).slice(0, 3);
    evPrompt.textContent = 'Tap nodes in sequence: ' + seq.map(i => labels[i]).join(' -> ');
    evChoices.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'hex-grid';
    let stepIdx = 0;
    labels.forEach((lbl, idx) => {
      const nb = document.createElement('button');
      nb.type = 'button'; nb.className = 'hex-node' + (idx === seq[0] ? ' lit' : '');
      nb.textContent = lbl;
      nb.addEventListener('click', () => {
        if (!activeRandomEvent) return;
        AudioEngine.ensure();
        if (idx === seq[stepIdx]) {
          nb.classList.remove('lit'); nb.classList.add('hit');
          AudioEngine.playBoop(440 + stepIdx * 110);
          stepIdx += 1;
          if (stepIdx < seq.length) {
            grid.children[seq[stepIdx]].classList.add('lit');
          } else {
            activeRandomEvent = null;
            const rL = ROAD_LOOT[Math.floor(Math.random() * ROAD_LOOT.length)];
            state.roadLoot[rL.id] = (state.roadLoot[rL.id] || 0) + 5;
            state.shards = (state.shards || 0) + 3;
            AudioEngine.playChime(4, true);
            advanceBounty('quiz', 1);
            eventModal.classList.remove('open');
            saveState(); syncHUD();
            if (drawer.classList.contains('open')) renderDrawer();
            showToast('FIREWALL BREACHED', '+5 ' + rL.name + ' +3 SHARDS');
          }
        } else {
          nb.classList.add('bad');
          activeRandomEvent = null;
          AudioEngine.playBoop(180);
          eventModal.classList.remove('open');
          showToast('TRACE TRIPPED', 'ESCAPED W/ +15% OVERCLOCK');
          chargeOverclock(15);
          saveState(); syncHUD();
        }
      });
      grid.appendChild(nb);
    });
    evChoices.appendChild(grid);
    AudioEngine.playBoop(520); triggerTear();
    eventModal.classList.add('open');
    return;
  }
  _origTriggerRandomEvent();
}

const triggerRandomEvent = triggerNovelEncounter;
const drawer = document.getElementById('drawer');
const drawerTitle = document.getElementById('drawer-title');
const drawerBody = document.getElementById('drawer-body');
const drawerClose = document.getElementById('drawer-close');
// Windows browsers composite WebGL slower; keep the same picture at a lower pixel cap there.
const IS_WINDOWS = /win/i.test((navigator.userAgentData && navigator.userAgentData.platform) || (typeof navigator !== 'undefined' ? (navigator.platform || navigator.userAgent) : '') || '');
const MAX_PIXEL_RATIO = IS_WINDOWS ? 1.25 : 1.75;
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, IS_WINDOWS ? 1.25 : 2));
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(PALETTES[0].g, 11.2, 24.5);
const camera = new THREE.PerspectiveCamera(38, 9 / 16, 0.1, 160);
camera.position.set(0, 1.52, 8.95);
camera.lookAt(0, 0.14, -3.5);
function applyActivePalette() {
const maxTier = getMaxPaletteTier();
if (state.paletteIdx > maxTier) state.paletteIdx = maxTier;
activePaletteIdx = (maxTier > 0) ? Math.min(state.paletteIdx, maxTier) : 0;
const pal = PALETTES[activePaletteIdx] || PALETTES[0];
const root = document.documentElement.style;
root.setProperty('--ground', pal.g);
root.setProperty('--mid', pal.m);
root.setProperty('--accent', pal.a);
root.setProperty('--signal', pal.s);
renderer.setClearColor(pal.g, 1);
scene.background = new THREE.Color(pal.g);
scene.fog.color.set(pal.g);
SHARED_UNIFORMS.uColorG.value.set(pal.g);
SHARED_UNIFORMS.uColorM.value.set(pal.m);
SHARED_UNIFORMS.uColorA.value.set(pal.a);
SHARED_UNIFORMS.uColorS.value.set(pal.s);
MAT.groundCore.color.set(pal.g);
MAT.solidAccent.color.set(pal.a);
MAT.solidSignal.color.set(pal.s);
MAT.wireCodeAccent.color.set(pal.a);
if (MAT.solidRed && pal.r) MAT.solidRed.color.set(pal.r);
root.setProperty('--red', pal.r || '#ff1e38');
if (typeof drawDollFace === 'function') drawDollFace(window.__v3ExprOverride || 'CALM');
if (window.RatV3World && window.RatV3World.syncTheme) window.RatV3World.syncTheme(pal);
MAT.wireCodeSignal.color.set(pal.s);
MAT.lineAccent.color.set(pal.a);
MAT.lineSignal.color.set(pal.s);
if (MAT.solidRed) MAT.solidRed.color.set(pal.r);
if (MAT.wireRed) MAT.wireRed.color.set(pal.r);
if (typeof orbitalBeam !== 'undefined' && orbitalBeam && orbitalBeam.material) orbitalBeam.material.color.set(pal.r);
SHARED_UNIFORMS.uColorR.value.set(pal.r);
root.setProperty('--red', pal.r);
redrawTerminalTextures(0);
redrawMatrixBody(0);
redrawAllSprites();
palettePill.classList.toggle('unlocked', maxTier > 0);
palettePill.textContent = '[' + pal.name + ']';
const maxFont = Math.min(TERMINALS.length - 1, state.nodeNum);
if (state.fontIdx > maxFont) state.fontIdx = maxFont;
const activeTermFont = TERMINALS[state.fontIdx] || TERMINALS[0];
root.setProperty('--font-ui', activeTermFont.fontCss);
fontPill.classList.toggle('unlocked', maxFont >= 1);
fontPill.textContent = '[FONT:' + activeTermFont.fontName + ']';
}
function resize() {
const w = crtViewport.clientWidth || 360;
const h = crtViewport.clientHeight || 580;
renderer.setSize(w, h, false);
camera.aspect = w / h;
camera.updateProjectionMatrix();
}
resize();
window.addEventListener('resize', resize);
const stageRoot = new THREE.Group();
scene.add(stageRoot);
let worldScrollZ = 0;
function pathCurveX(z) {
return Math.sin((z - worldScrollZ) * 0.18) * 2.15;
}
const CIRCLE_COUNT = 9;
const CIRCLE_SPACING = 6.2;
const pathCircles = [];
const bgTerminals = [];
const roadCreatures = [];
const CREATURE_FACES = ['(=^･ω･^=)', '/(o_o)\\', '~<º)))><', 'ʕ•ᴥ•ʔ', '[o_o]', '>^..^<', '(@_@)', '(•_•)', '(^._.^)', '(=①ω①=)', '<(•_•<)', '(づ｡◕‿‿◕｡)づ', '/( ._. )\\', '[•_•]', '(:3 )rz', '(=_=;)', 'ฅ^•ﻌ•^ฅ', '▼・ᴥ・▼'];
for (let i = 0; i < CIRCLE_COUNT; i++) {
const z = -i * CIRCLE_SPACING;
const ringG = new THREE.Group();
const outer = new THREE.Mesh(
new THREE.TorusGeometry(1.92, 0.026, 6, 40),
new THREE.MeshBasicMaterial({ color: 0x6e7688, transparent: true, opacity: i === 0 ? 0.58 : 0.0, fog: true })
);
outer.rotation.x = Math.PI / 2;
if (i >= 1) outer.visible = false;
ringG.add(outer);
ringG.position.set(pathCurveX(z), -1.65, z);
stageRoot.add(ringG);
pathCircles.push(ringG);
if (i >= 1) {
const cSide = (i % 2 === 0) ? -1 : 1;
const crit = makeAsciiBillboard(CREATURE_FACES[i % CREATURE_FACES.length], 34, 280, 96, 1.75, 0.6);
crit.userData = { side: cSide, phase: i * 1.3, baseY: -1.18 };
crit.position.set(pathCurveX(z) + cSide * 2.55, -1.18, z);
stageRoot.add(crit);
roadCreatures.push(crit);
}
if (i >= 1 && i % 2 === 1) {
const side = (i % 4 === 1) ? 1 : -1;
const mon = new THREE.Group();
const h = 4.4 + (i % 3) * 1.2;
const body = makeThickPart(new THREE.BoxGeometry(1.70, h, 1.12), MAT.groundCore, MAT.outSignal, false);
body.position.y = h / 2;
const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.40, 2.15), termScreenMat);
screen.position.set(0, h - 1.38, 0.59);
mon.add(body, screen);
mon.userData = { side: side };
mon.position.set(pathCurveX(z) + side * 4.85, -1.65, z);
mon.rotation.y = -side * 0.25;
stageRoot.add(mon);
bgTerminals.push(mon);
}
}
const exitNodeGroup = new THREE.Group();
exitNodeGroup.position.set(2.25, -1.65, -42);
stageRoot.add(exitNodeGroup);
const archL = makeThickPart(new THREE.BoxGeometry(0.42, 5.6, 0.42), MAT.groundCore, MAT.outAccent, false);
archL.position.set(-2.45, 2.8, 0);
const archR = makeThickPart(new THREE.BoxGeometry(0.42, 5.6, 0.42), MAT.groundCore, MAT.outAccent, false);
archR.position.set(2.45, 2.8, 0);
const archTop = makeThickPart(new THREE.BoxGeometry(5.4, 0.50, 0.44), MAT.groundCore, MAT.outSignal, false);
archTop.position.set(0, 5.6, 0);
const exitSignBig = makeAsciiBillboard('[ HACK ]', 72, 420, 128, 5.0, 1.6);
exitSignBig.position.set(0, 4.15, 0.32);
const exitSignSub = makeAsciiBillboard('>>> /5d/hack <<<', 36, 420, 96, 4.5, 1.0);
exitSignSub.position.set(0, 2.65, 0.32);
const archBeaconL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.2, 0.18), MAT.solidRed);
archBeaconL.position.set(-2.35, 2.1, 0.28);
const archBeaconR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.2, 0.18), MAT.solidRed);
archBeaconR.position.set(2.35, 2.1, 0.28);
const archBeaconTop = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.14, 0.18), MAT.solidRed);
archBeaconTop.position.set(0, 4.95, 0.28);
exitNodeGroup.add(archL, archR, archTop, archBeaconL, archBeaconR, archBeaconTop, exitSignBig, exitSignSub);
const orbitalBeam = new THREE.Mesh(
new THREE.CylinderGeometry(0.18, 0.72, 16, 12, 1, true),
new THREE.MeshBasicMaterial({ color: PALETTES[0].r, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false })
);
orbitalBeam.position.set(1.06, 6.2, 0.05);
orbitalBeam.visible = false;
stageRoot.add(orbitalBeam);
const campGroup = new THREE.Group();
stageRoot.add(campGroup);

// === v2.1.0 ARTISTIC COMPOSITION STAGE ===
// Value-tiered architectural framing: foreground hero (100% white) > midground camp > dim cathedral monoliths & floor grid
const artStageGroup = new THREE.Group();
stageRoot.add(artStageGroup);
const matGridDim = new THREE.LineBasicMaterial({ color: 0x2b303c, transparent: true, opacity: 0.58 });
const matPillarWire = new THREE.LineBasicMaterial({ color: 0x3f4656, transparent: true, opacity: 0.22, fog: true });
const matHaloCrimson = new THREE.MeshBasicMaterial({ color: 0xff1e38, transparent: true, opacity: 0.72 });

// Perspective cyber-cathedral wireframe floor grid under camp & path
const floorGrid = new THREE.GridHelper(36, 26, 0x3b4150, 0x1e222b);
floorGrid.position.set(0, -1.64, -10);
floorGrid.material.transparent = true;
floorGrid.visible = false;
artStageGroup.add(floorGrid);

// Concentric camp stage rings (crisp outer hairline + crimson cardinal ticks)
const campOuterHalo = new THREE.Mesh(
  new THREE.RingGeometry(2.38, 2.43, 48),
  new THREE.MeshBasicMaterial({ color: 0x5c6475, side: THREE.DoubleSide, transparent: true, opacity: 0.34, fog: true })
);
campOuterHalo.rotation.x = -Math.PI / 2;
campOuterHalo.position.set(0.02, -1.62, 0.15);
artStageGroup.add(campOuterHalo);

for (let k = 0; k < 4; k++) {
  const ang = (k * Math.PI) / 2 + Math.PI / 4;
  const tick = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.06), matHaloCrimson);
  tick.position.set(0.02 + Math.cos(ang) * 2.40, -1.61, 0.15 + Math.sin(ang) * 2.40);
  tick.rotation.y = -ang;
  artStageGroup.add(tick);
}

// Asymmetric distant cyber-cathedral framing monoliths on left & right flanks (breaks empty void without tangents behind head!)
const flankSpecs = [
  { x: -5.3, z: -9.5, w: 1.5, h: 9.2, d: 1.5, ry: 0.28 },
  { x: -7.4, z: -16.0, w: 2.1, h: 12.5, d: 1.8, ry: 0.15 },
  { x: 5.7, z: -11.5, w: 1.7, h: 10.4, d: 1.6, ry: -0.24 },
  { x: 7.9, z: -18.5, w: 2.2, h: 13.0, d: 1.8, ry: -0.18 },
];
flankSpecs.forEach((sp) => {
  const g = new THREE.Group();
  const box = new THREE.BoxGeometry(sp.w, sp.h, sp.d);
  const core = new THREE.Mesh(box, MAT.groundCore);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box, 15), matPillarWire);
  const led = new THREE.Mesh(new THREE.BoxGeometry(sp.w * 0.42, 0.08, 0.08), matHaloCrimson);
  led.position.set(0, sp.h * 0.28, sp.d * 0.51);
  g.add(core, edges, led);
  g.position.set(sp.x, -1.65 + sp.h / 2, sp.z);
  g.rotation.y = sp.ry;
  artStageGroup.add(g);
});

// Subtle drifting ambient wireframe dust motes for cavernous depth
const artDust = [];
const dustGeo = new THREE.OctahedronGeometry(0.065, 0);
const dustMatW = new THREE.MeshBasicMaterial({ color: 0xc8d0e0, wireframe: true, transparent: true, opacity: 0.34 });
const dustMatR = new THREE.MeshBasicMaterial({ color: 0xff1e38, wireframe: true, transparent: true, opacity: 0.42 });
for (let i = 0; i < 24; i++) {
  const m = new THREE.Mesh(dustGeo, i % 5 === 0 ? dustMatR : dustMatW);
  const bx = ((i * 3.71) % 14) - 7;
  const by = -0.8 + ((i * 1.93) % 5.4);
  const bz = -3.2 - ((i * 2.83) % 17);
  m.position.set(bx, by, bz);
  m.userData = { bx, by, bz, sp: 0.25 + (i % 4) * 0.12, ph: i * 0.9 };
  artStageGroup.add(m);
  artDust.push(m);
}
window.__artDust = artDust;
window.__camera = camera;
window.__renderer = renderer;
window.__scene = scene;

const chestRig = new THREE.Group();
chestRig.position.set(1.18, -1.52, 0.12);
chestRig.rotation.y = -0.32;
campGroup.add(chestRig);
const chestBaseMesh = makeThickPart(new THREE.BoxGeometry(1.26, 0.80, 0.90), asciiChestMat, MAT.outAccent, false);
chestBaseMesh.position.y = 0.40;
chestRig.add(chestBaseMesh);
const chestLidPivot = new THREE.Group();
chestLidPivot.position.set(0, 0.80, -0.45);
const lidBox = makeThickPart(new THREE.BoxGeometry(1.30, 0.24, 0.94), MAT.groundCore, MAT.outAccent, true);
lidBox.position.set(0, 0.12, 0.45);
chestLidPivot.add(lidBox);
chestRig.add(chestLidPivot);
const chestAsciiLoot = makeAsciiBillboard('[0xNYA]', 56, 240, 110, 1.45, 0.68);
chestAsciiLoot.position.set(0, 1.0, 0);
chestAsciiLoot.visible = false;
chestRig.add(chestAsciiLoot);
const eventRig = new THREE.Group();
eventRig.position.set(0, -1.65, -22);
eventRig.visible = false;
stageRoot.add(eventRig);
const mBody = makeThickPart(new THREE.SphereGeometry(0.46, 14, 12), MAT.paleClay, MAT.outDark, true);
mBody.position.y = 0.52;
const mEarL = makeThickPart(new THREE.ConeGeometry(0.14, 0.46, 6), MAT.paleClay, MAT.outDark, false);
mEarL.position.set(-0.22, 1.06, 0);
const mEarR = makeThickPart(new THREE.ConeGeometry(0.14, 0.46, 6), MAT.paleClay, MAT.outDark, false);
mEarR.position.set(0.22, 1.06, 0);
eventRig.add(mBody, mEarL, mEarR);
const TRAIL_POOL_SIZE = 16;
const trailPool = [];
for (let i = 0; i < TRAIL_POOL_SIZE; i++) {
const sp = makeAsciiBillboard('source? :3', 34, 420, 96, 2.35, 0.64);
sp.visible = false;
stageRoot.add(sp);
trailPool.push({ sprite: sp, life: 0, maxLife: 1.0, vx: 0, vy: 0, vz: 0 });
}
let trailCursor = 0;
let trailTimer = 0;
function spawnAsciiTrail(worldX, worldY, worldZ, backwardSpeed) {
if (state.mode !== 'JOURNEY') return;
const slot = trailPool[trailCursor];
trailCursor = (trailCursor + 1) % TRAIL_POOL_SIZE;
slot.sprite.material.userData.text = pickWeightedFootstep();
paintSpriteMat(slot.sprite.material);
slot.sprite.position.set(
worldX + (Math.random() - 0.5) * 0.85,
worldY + 0.16 + Math.random() * 0.22,
worldZ + 0.42
);
slot.sprite.visible = true;
slot.sprite.material.opacity = 1.0;
slot.maxLife = 1.35 + Math.random() * 0.45;
slot.life = slot.maxLife;
slot.vx = (Math.random() - 0.5) * 0.22;
slot.vy = 0.32 + Math.random() * 0.22;
slot.vz = backwardSpeed || 2.8;
}
function clearAsciiTrails() {
for (let i = 0; i < trailPool.length; i++) {
trailPool[i].life = 0;
trailPool[i].sprite.visible = false;
}
}
function updateAsciiTrails(dt) {
for (let i = 0; i < trailPool.length; i++) {
const t = trailPool[i];
if (t.life <= 0) continue;
t.life -= dt;
if (t.life <= 0) { t.sprite.visible = false; continue; }
t.sprite.position.x += t.vx * dt;
t.sprite.position.y += t.vy * dt;
t.sprite.position.z += t.vz * dt;
const r = t.life / t.maxLife;
t.sprite.material.opacity = r;
const sc = 0.60 + r * 0.45;
t.sprite.scale.set(2.35 * sc, 0.64 * sc, 1);
}
}
const dollRig = new THREE.Group();
dollRig.position.set(-1.12, -1.52, 0.45);
dollRig.rotation.y = 0.34;
stageRoot.add(dollRig);
window.__dollRig = dollRig;
if (window.initRatV3World) {
  window.initRatV3World({
    THREE, scene, camera, stageRoot, campGroup, chestRig, dollRig,
    MAT, makeThickPart, makeAsciiBillboard, asciiChestMat, state, drawFace: drawDollFace, getBodyPivot: () => dollRig,
    saveState: () => { try { if (typeof saveState === 'function') saveState(); } catch (e) {} },
    syncHUD: () => { try { if (typeof syncHUD === 'function') syncHUD(); } catch (e) {} },
    onHackClick: () => { if (btnPath) btnPath.click(); },
    onOpenDaily: () => { if (typeof openDrawer === 'function') openDrawer('sys'); else { const b = document.getElementById('sys-pill'); if (b) b.click(); } }
  });
}

const headQuipCv = document.createElement('canvas');
headQuipCv.width = 768; headQuipCv.height = 128;
const headQuipCtx = headQuipCv.getContext('2d');
const headQuipTex = new THREE.CanvasTexture(headQuipCv);
headQuipTex.minFilter = THREE.NearestFilter;
headQuipTex.magFilter = THREE.NearestFilter;
const headQuipMat = new THREE.SpriteMaterial({ map: headQuipTex, transparent: true, opacity: 0.96, depthTest: false });
const headQuipSprite = new THREE.Sprite(headQuipMat);
headQuipSprite.position.set(0, 3.22, 0.14);
headQuipSprite.scale.set(4.1, 0.68, 1);
headQuipSprite.renderOrder = 25;
dollRig.add(headQuipSprite);

function paintHeadQuip(tag, msg, tier) {
  const ctx = headQuipCtx, W = headQuipCv.width, H = headQuipCv.height;
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = false;
  const tagColors = {
    '[OK]': '#4dff9e',
    '[INFO]': '#7ef9ff',
    '>': '#4dff9e',
    '//': '#8b93a6',
    '$': '#f5c542',
    '[WARN]': '#f5c542',
    '[ERR]': '#ff4d63',
    '[CRIT]': '#ff1e38'
  };
  const tCol = tagColors[tag] || '#4dff9e';
  ctx.font = '700 22px "Courier New", monospace';
  const prefix = tag + ' ';
  const commentIdx = msg.indexOf(' // ');
  const mainPart = commentIdx >= 0 ? msg.slice(0, commentIdx) : msg;
  const commentPart = commentIdx >= 0 ? msg.slice(commentIdx) : '';

  const wPref = ctx.measureText(prefix).width;
  const wMain = ctx.measureText(mainPart).width;
  const wComm = commentPart ? ctx.measureText(commentPart).width : 0;
  const totalW = wPref + wMain + wComm;
  let tx = Math.max(12, Math.round((W - totalW) * 0.5));
  const ty = Math.round(H * 0.55);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  // Pure borderless terminal stdout text with crisp 2px ink shadow (zero clunky box/UI chrome!)
  function drawSeg(txt, col) {
    ctx.fillStyle = '#050608';
    ctx.fillText(txt, tx + 2, ty + 2);
    ctx.fillText(txt, tx - 1, ty);
    ctx.fillStyle = col;
    ctx.fillText(txt, tx, ty);
    tx += ctx.measureText(txt).width;
  }
  drawSeg(prefix, tCol);
  drawSeg(mainPart, (tier >= 3) ? '#ff99a8' : '#eef1f6');
  if (commentPart) drawSeg(commentPart, '#7e8799');
  headQuipTex.needsUpdate = true;
}

function triggerHeadQuip(fromTap) {
  const now = performance.now() * 0.001;
  if (fromTap) {
    if (now - lastTapAt > 5.0) tapRage = Math.max(0, tapRage - 6);
    tapRage += 1;
    lastTapAt = now;
  }
  const tier = tapRage >= 20 ? 3 : (tapRage >= 10 ? 2 : (tapRage >= 4 ? 1 : 0));
  const pool = QUIP_TIERS[tier];
  const pick = pool[Math.floor(Math.random() * pool.length)];
  currentQuip = pick;
  currentQuipTier = tier;
  quipMaxLife = fromTap ? 3.8 : 4.6;
  quipLife = quipMaxLife;
  paintHeadQuip(pick[0], pick[1], tier);
  headQuipSprite.visible = true;
}
paintHeadQuip(currentQuip[0], currentQuip[1], 0);


function formatMMSS(sec) {
const s = Math.max(0, Math.ceil(sec));
const m = Math.floor(s / 60);
const r = s % 60;
return m + ':' + (r < 10 ? '0' : '') + r;
}
// HARD legs keep a real-time floor so the tap shortcut cannot skip the whole
// timer: taps may shorten a HARD leg to 20% of its timer, but not below 60s.
// EASY and MED keep the original tap shortcut. tapBudget counts seconds left
// that taps are allowed to remove during the current leg.
const NO_TAP_LIMIT = 1e9;
const HARD_LEG_FLOOR_RATIO = 0.2;
const HARD_LEG_FLOOR_MIN_SEC = 60;
const journey = {
totalSec: 60,
remainingSec: 60,
rewardMult: 1.5,
stepAccum: 0,
stepIdx: 0,
eventZ: -18,
nextEventType: 'MONSTER',
activeMonster: MONSTERS[0],
celebrateT: 0,
tapBudget: NO_TAP_LIMIT
};
function syncTopTitleBanner() {
if (state.mode === 'JOURNEY') {
headTitleText.textContent = 'HACK ' + formatMMSS(journey.remainingSec);
headTitleText.style.fontFamily = '';
headTitleText.style.color = 'var(--red)';
headTitleText.style.textShadow = '3px 3px 0 var(--ground), 6px 6px 0 var(--accent)';
headTitleOdds.textContent = '[ ×' + journey.rewardMult.toFixed(1) + ' · TAP TO NUDGE ]';
} else {
const activeT = getTitleById(state.activeTitleId);
const th = getTagTheme(activeT);
headTitleText.textContent = th.pre + activeT.name + th.suf;
headTitleText.style.fontFamily = th.font;
headTitleText.style.color = th.col;
headTitleText.style.textShadow = '2px 2px 0 var(--ground), 4px 4px 0 ' + th.sh;
headTitleOdds.textContent = '[ ' + activeT.band + ' · 1 / ' + activeT.odds.toLocaleString() + ' ]';
}
}
function syncVisualGearAndTitle() {
applyActivePalette();
syncTopTitleBanner();
}
function getRoomTagCap(nodeNum) {
  return 6 + Math.min(8, Math.floor((nodeNum || 0) * 0.5));
}
function ensureRoomTags() {
  const cap = getRoomTagCap(state.nodeNum || 0);
  if (typeof state.roomTagsMax !== 'number' || state.roomTagsMax < 1) state.roomTagsMax = cap;
  if (typeof state.roomTagsLeft !== 'number') state.roomTagsLeft = state.roomTagsMax;
}
function syncHUD() {
ensureRoomTags();
const bestObj = getTitleById(state.rarestId || state.activeTitleId);
const bestBarEl = document.getElementById('best-tag-bar');
if (bestBarEl && bestObj) bestBarEl.textContent = 'best tag: ' + bestObj.name + ' [1/' + bestObj.odds.toLocaleString() + ']';
const roomTagsEl = document.getElementById('room-tags-pill');
const isRoomEmpty = state.mode === 'CHEST' && state.roomTagsLeft <= 0;
if (roomTagsEl) {
  roomTagsEl.textContent = isRoomEmpty ? 'SYSTEM EMPTY' : ('TAGS ' + state.roomTagsLeft + '/' + state.roomTagsMax);
  roomTagsEl.classList.toggle('is-empty', isRoomEmpty);
}
btnPath.classList.toggle('hack-empty-alert', isRoomEmpty);
if (window.RatV3World && window.RatV3World.setSystemEmpty) {
  window.RatV3World.setSystemEmpty(isRoomEmpty, state.roomTagsLeft, state.roomTagsMax);
}
essenceReadout.textContent = '♥' + Math.floor(state.essence).toLocaleString();
const ascTag = state.ascensions > 0 ? (' · L' + state.ascensions) : '';
const prtTag = state.printerLv > 0 ? (' · PRT ' + Math.ceil(state.printerTimer) + 's') : '';
metaLine.textContent = Math.floor(state.distance) + 'm · ×' + getTotalLuck(false, false).toFixed(1) + ascTag + prtTag;
btnPath.textContent = state.mode === 'JOURNEY' ? '<<CAMP' : '>>HACK';
btnGear.classList.toggle('has-new', state.hasNewGear);
btnLuck.classList.toggle('has-new', state.hasNewUnlock || state.essence >= getBuyLuckCost());
pityBar.classList.toggle('unlocked', state.unlocks.pity);
pityBar.textContent = 'FATE ' + state.pityCount + '/25';
swarmPill.classList.toggle('locked', !isSwarmUnlocked());
swarmPill.textContent = isSwarmUnlocked() ? ('[SWARM ⌘' + Math.floor(state.swarmTokens || 0) + ']') : '[SWARM ?]';
potActivePill.classList.toggle('active', state.activePotMult > 1);
potActivePill.textContent = '×' + state.activePotMult + ' POT';
legBar.classList.toggle('hidden', state.mode === 'JOURNEY');
legChips.forEach((chip) => {
const d = chip.dataset.diff || 'easy';
const sp = getLegSpec(d);
chip.textContent = sp.label + ' ' + formatMMSS(sp.sec);
chip.classList.toggle('active', d === state.legDiff);
});
const durStripEl = document.getElementById('v4-dur-strip');
if (durStripEl) durStripEl.classList.toggle('hack-hidden', state.mode === 'JOURNEY');
}
let toastTimer = null;
function showToast(main, sub) {
if (toastTimer) clearTimeout(toastTimer);
pullTitleEl.textContent = main;
pullSubEl.textContent = sub;
pullToast.classList.add('visible');
toastTimer = setTimeout(() => { pullToast.classList.remove('visible'); }, 2200);
}
function triggerTear() {
if (state.reducedMotion) return;
crtTear.style.top = (20 + Math.random() * 58) + '%';
crtTear.style.opacity = '0.58';
setTimeout(() => { crtTear.style.opacity = '0'; }, 75);
}
function getActiveSets() {
const res = [];
for (let i = 0; i < SET_BONUSES.length; i++) {
const sb = SET_BONUSES[i];
let ok = true;
for (let j = 0; j < sb.req.length; j++) {
if (!isGearEquipped(sb.req[j])) { ok = false; break; }
}
if (ok) res.push(sb);
}
return res;
}
function getFeatCount() { return Object.keys(state.feats || {}).length; }
function getSetLuckMult() {
const sets = getActiveSets();
let add = getFeatCount() * 0.015;
for (let i = 0; i < sets.length; i++) add += (sets[i].luckMult - 1) * 0.35;
if (isGearEquipped('omnitty')) add += 0.45;
add += getRareUpgLv('u_singul') * 0.25;
if (state.feverSec > 0) add += (0.75 + getRareUpgLv('u_bios') * 0.22);
return 1.0 + add;
}
function getSetSellMult() {
const sets = getActiveSets();
let m = 1 + getFeatCount() * 0.02;
for (let i = 0; i < sets.length; i++) m *= sets[i].sellMult;
return m;
}
function advanceBounty(type, amt) {
const inc = amt || 1;
if (state.bounties) {
for (let i = 0; i < state.bounties.length; i++) {
const b = state.bounties[i];
if (b.type === type && b.prog < b.goal) {
b.prog = Math.min(b.goal, b.prog + inc);
if (b.prog >= b.goal) state.hasNewUnlock = true;
}
}
}
if (state.dailies) {
for (let i = 0; i < state.dailies.length; i++) {
const d = state.dailies[i];
if (!d.claimed && d.type === type && d.prog < d.goal) {
d.prog = Math.min(d.goal, d.prog + inc);
if (d.prog >= d.goal) state.hasNewUnlock = true;
}
}
}
}
function checkFeats() {
let newly = null;
for (let i = 0; i < FEATS.length; i++) {
const f = FEATS[i];
if (!state.feats[f.id] && f.check(state)) {
state.feats[f.id] = 1;
newly = f;
}
}
if (newly) {
AudioEngine.playChime(3, true);
showToast('FEAT UNLOCKED', newly.name + ' (+3% LUCK · +2% SELL)');
}
}
function chargeOverclock(pct) {
if (state.feverSec > 0) return;
const boost = isGearEquipped('ribbon') ? 2.0 : 1.0;
state.overclock = Math.min(100, (state.overclock || 0) + pct * boost);
if (state.overclock >= 100) {
state.overclock = 0;
state.feverSec = 20 + getRareUpgLv('u_bios') * 4;
state.stats.fevers = (state.stats.fevers || 0) + 1;
AudioEngine.playChime(4, true);
triggerTear();
showToast('REDLINE FEVER!', '20s ×2.5 LUCK + TURBO SPEED');
checkFeats();
}
}
function rollTitle(luck) {
let effLuck = Math.max(1, luck * getSetLuckMult() * (1 + (state.shrineLv || 0) * 0.06));
const hardCap = 250 * Math.pow(2.2, state.ascensions || 0);
if (effLuck > hardCap) effLuck = hardCap + Math.pow(effLuck - hardCap, 0.70);
if (state.ritualFocusLeft > 0) {
state.ritualFocusLeft -= 1;
const rReq = getRebootReq(state.ascensions);
const missing = rReq.specificIds.filter((id) => (state.tagStock[id] || 0) <= 0);
if (missing.length > 0) {
const target = getTitleById(missing[0]);
if (target && Math.random() < Math.min(0.06, (effLuck * 2.2) / target.odds)) return target;
}
}
for (let b = BAND_COUNT - 1; b >= 1; b--) {
const sz = BAND_SIZES[b];
if (sz === 0) continue;
const pBand = Math.min(0.28, effLuck / BAND_ODDS_ARR[b]);
if (Math.random() < pBand) {
return TITLES[BAND_STARTS[b] + Math.floor(Math.random() * sz)];
}
}
const sz0 = BAND_SIZES[0] || 1;
return TITLES[BAND_STARTS[0] + Math.floor(Math.random() * sz0)];
}
function pickRareAnimForOdds(odds, hasMut) {
if (odds >= 250000) return Math.random() < 0.5 ? 'ECLIPSE_5D' : 'ORBITAL_LASER_PULL';
if (odds >= 16384)  return Math.random() < 0.5 ? 'RAVE_ORBIT' : 'GLITCH_CLONE_JITTER';
if (odds >= 4096)   return 'ORBITAL_LASER_PULL';
if (odds >= 1024)   return Math.random() < 0.5 ? 'TPOSE_ASCEND' : 'MATRIX_BULLET_TIME';
if (odds >= 256)    return Math.random() < 0.5 ? 'BACKFLIP_CHEST' : 'VOID_CARTWHEEL';
if (odds >= 64)     return Math.random() < 0.5 ? 'BUNNY_GIANT' : 'BUNNY_SWAP';
if (odds >= 32 || hasMut) return Math.random() < 0.5 ? 'HELI_TAILS' : 'TERMINAL_SMASH';
return 'NORMAL';
}

const chestPlaqueCv = document.createElement('canvas');
chestPlaqueCv.width = 512; chestPlaqueCv.height = 128;
const chestPlaqueCtx = chestPlaqueCv.getContext('2d');
const chestPlaqueTex = new THREE.CanvasTexture(chestPlaqueCv);
chestPlaqueTex.minFilter = THREE.LinearFilter;
chestPlaqueTex.magFilter = THREE.LinearFilter;
function paintChestTitlePlaque(titleStr, oddsStr) {
  const ctx = chestPlaqueCtx;
  const cs = getComputedStyle(document.documentElement);
  const cA = (cs.getPropertyValue('--accent') || '#f4f6fa').trim();
  const cG = (cs.getPropertyValue('--ground') || '#0a0b0e').trim();
  const cR = (cs.getPropertyValue('--red') || '#ff1e38').trim();
  ctx.clearRect(0, 0, 512, 128);
  ctx.fillStyle = cG;
  ctx.fillRect(10, 14, 492, 100);
  ctx.strokeStyle = cA;
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 16, 488, 96);
  ctx.fillStyle = cR;
  ctx.fillRect(12, 16, 488, 10);
  ctx.fillStyle = cA;
  ctx.font = '700 28px ui-monospace, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(titleStr || 'NEW TAG').slice(0, 24), 256, 58);
  ctx.fillStyle = '#4dff9e';
  ctx.font = '700 18px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(String(oddsStr || '[ PULLED FROM CHEST ]').slice(0, 32), 256, 94);
  chestPlaqueTex.needsUpdate = true;
  if (typeof chestAsciiLoot !== 'undefined' && chestAsciiLoot && chestAsciiLoot.material) {
    chestAsciiLoot.material.map = chestPlaqueTex;
    chestAsciiLoot.material.needsUpdate = true;
    chestAsciiLoot.scale.set(2.45, 0.62, 1);
  }
}

function grantChestTitle(bonusLabel, luckBoostMult) {
let overclock = false;
if (isGearEquipped('tesla')) {
state.coilCount += 1;
if (state.coilCount >= 12) { state.coilCount = 0; overclock = true; }
}
let isPity = false;
if (state.unlocks.pity) {
state.pityCount += 1;
if (state.pityCount >= 25) { state.pityCount = 0; isPity = true; }
}
const v3Rng = (window.RatV3World && window.RatV3World.getActiveRngBonuses) ? window.RatV3World.getActiveRngBonuses() : { luck: 1, shards: 1, fever: 1, petXp: 1 };
const dryPityMult = 1 + Math.min(0.60, (state.dryStreak || 0) * 0.04);
const luck = getTotalLuck(overclock, isPity) * (luckBoostMult || 1.0) * v3Rng.luck * dryPityMult;
const usedPot = state.activePotMult;
state.activePotMult = 1;
const rollCount = 1 + state.multiRollLv + (isGearEquipped('lens') ? 1 : 0) + (isGearEquipped('omnitty') ? 1 : 0);
let best = rollTitle(luck);
for (let r = 1; r < rollCount; r++) {
const cand = rollTitle(luck);
if (cand.odds > best.odds) best = cand;
}
let mut = null;
if (state.unlocks.mutations) {
for (let i = MUTATIONS.length - 1; i >= 0; i--) {
if (Math.random() < MUTATIONS[i].chance) { mut = MUTATIONS[i]; break; }
}
}
state.chestsOpened += 1;
state.discovered[best.id] = (state.discovered[best.id] || 0) + 1;
const twinBonus = (isGearEquipped('sockmag') && state.chestsOpened % 3 === 2) ? 2 : 1;
const critChance = (isGearEquipped('nullp') ? 0.25 : 0) + getRareUpgLv('u_crit') * 0.12;
const isCrit = Math.random() < critChance;
const copies = (mut ? mut.mult : 1) * twinBonus * (isCrit ? 2 : 1);
state.tagStock[best.id] = (state.tagStock[best.id] || 0) + copies;
let petBonusTag = null;
if (v3Rng && v3Rng.extraTagChance && Math.random() < v3Rng.extraTagChance) {
const petRoll = rollTitle(luck * 0.85);
state.discovered[petRoll.id] = (state.discovered[petRoll.id] || 0) + 1;
state.tagStock[petRoll.id] = (state.tagStock[petRoll.id] || 0) + 1;
petBonusTag = petRoll;
}
let isNewBest = false;
if (best.odds > getTitleById(state.rarestId).odds) {
state.rarestId = best.id;
state.activeTitleId = best.id;
isNewBest = true;
}
if (window.RatV3World) window.RatV3World.onNodeCracked({ best, isCrit, isPity, isNewBest, mut });
if (window.RatV3World && window.RatV3World.onChestOpened) window.RatV3World.onChestOpened();
const rareBias = isGearEquipped('voidc') ? 4 : 1;
campLoop.rareAnim = pickRareAnimForOdds(best.odds * rareBias, Boolean(mut));
state.seenAnims[campLoop.rareAnim] = true;
chargeOverclock(Math.max(4, Math.round(5 * v3Rng.fever)));
if (v3Rng.shards > 1.01) { state.essence = (state.essence || 0) + Math.max(1, Math.round((best.sellVal || 2) * (v3Rng.shards - 1) * 0.65)); }
if (!state.bandCounts) state.bandCounts = [0,0,0,0,0,0,0,0,0,0,0,0,0,0];
state.bandCounts[best.bandIdx] = (state.bandCounts[best.bandIdx] || 0) + 1;
if (best.odds < 32) state.dryStreak = Math.min(50, (state.dryStreak || 0) + 1);
else state.dryStreak = 0;
advanceBounty('chests', 1);
checkFeats();
checkFeatureUnlocks(best.odds);
saveState();
syncVisualGearAndTitle();
syncHUD();
if (drawer.classList.contains('open')) renderDrawer();
AudioEngine.playChime(best.tier, isNewBest || Boolean(mut));
const mutPrefix = mut ? ('[' + mut.name + '] ') : '';
const sellEst = Math.max(1, Math.round(best.sellVal * copies * getSellMult()));
const extraTag = isPity ? ' FATE×8' : (usedPot > 1 ? (' POT×' + usedPot) : (overclock ? ' COIL×5' : (bonusLabel ? (' ' + bonusLabel) : '')));
showToast((isNewBest ? '* ' : '') + mutPrefix + best.name, best.blurb + ' [SELL ♥' + sellEst.toLocaleString() + ']' + extraTag + (petBonusTag ? ' · PET FIND: ' + petBonusTag.name : ''));
if (best.tier >= 2 || isNewBest || mut) triggerTear();
}
function dropMonsterGear(monster) {
const lootMult = (1 + getActiveTitleEff('roadLoot') + (isGearEquipped('satchel') && Math.random() < 0.3 ? 1 : 0)) * (1 + getRareUpgLv('u_magnet') * 0.45);
const qty = Math.max(1, Math.round(monster.amt * lootMult));
state.roadLoot[monster.lootId] = (state.roadLoot[monster.lootId] || 0) + qty;
state.hasNewGear = true;
saveState();
syncHUD();
if (drawer.classList.contains('open')) renderDrawer();
AudioEngine.playChime(2, true);
triggerTear();
const lObj = ROAD_LOOT.find((x) => x.id === monster.lootId) || ROAD_LOOT[0];
showToast('+' + qty + ' ' + lObj.name, monster.name + ' · CRAFT IN [GEAR]');
}
const START_X = -1.25;
const CHEST_X = 0.04;
const campLoop = { phase: 'WALK', t: 0, dollX: START_X, stepAccum: 0, stepIdx: 0, rareAnim: 'NORMAL' };
function startJourneyLeg() {
AudioEngine.ensure();
AudioEngine.playBoop(460);
if (state.mode === 'JOURNEY' && journey.remainingSec > 1.5) {
  const cut = Math.min(2.0, Math.max(0, journey.tapBudget || 0));
  if (cut > 0) {
    journey.remainingSec = Math.max(0.5, journey.remainingSec - cut);
    journey.tapBudget -= cut;
  }
  return;
}
state.mode = 'JOURNEY';
campGroup.visible = false;
eventRig.visible = true;
if (window.RatV3World && window.RatV3World.setHackMode) window.RatV3World.setHackMode(true);
campOuterHalo.visible = false;
const spec = getLegSpec(state.legDiff);
journey.diff = spec.diff;
ensureRoomTags();
const quickBreach = (state.roomTagsLeft <= 0);
journey.totalSec = quickBreach ? 1.8 : spec.sec;
journey.remainingSec = quickBreach ? 1.8 : spec.sec;
// HARD legs keep a real-time floor: taps can shorten them, but never below 60s (20% of the timer).
journey.tapBudget = spec.diff === 'hard'
  ? Math.max(0, spec.sec - Math.max(HARD_LEG_FLOOR_MIN_SEC, spec.sec * HARD_LEG_FLOOR_RATIO))
  : NO_TAP_LIMIT;
journey.rewardMult = spec.mult;
journey.lootTierMin = spec.lootTierMin;
journey.lootTierMax = spec.lootTierMax;
journey.bonusTags = spec.bonusTags;
journey.eventZ = -16;
journey.nextEventType = 'MONSTER';
journey.activeMonster = MONSTERS[state.nodeNum % MONSTERS.length];
journey.celebrateT = 0;
nextEventAtSec = Math.max(6, Math.floor(spec.sec * 0.48));
syncHUD();
syncTopTitleBanner();
/* v6.0.3: announced cleanly in #v4-head-stream + HACK header without boxed toast overlap */
}
function returnToCamp(completedLeg) {
state.mode = 'CHEST';
if (window.RatV3World && window.RatV3World.setHackMode) window.RatV3World.setHackMode(false);
campOuterHalo.visible = true;
clearAsciiTrails();
campGroup.visible = true;
eventRig.visible = false;
campLoop.phase = 'WALK';
campLoop.dollX = START_X;
campLoop.t = 0;
if (completedLeg) {
state.nodeNum += 1;
state.roomTagsMax = getRoomTagCap(state.nodeNum);
state.roomTagsLeft = state.roomTagsMax;
if (window.RatV3World && window.RatV3World.onNodeAdvanced) window.RatV3World.onNodeAdvanced();
const dKey = journey.diff || state.legDiff || 'easy';
state.legClears[dKey] = (state.legClears[dKey] || 0) + 1;
let mult = journey.rewardMult;
if (state.activeTitleId === 'notebook') mult *= 2.0;
if (isGearEquipped('satchel') && Math.random() < 0.3) mult *= 1.5;
const minT = journey.lootTierMin || 0;
const maxT = journey.lootTierMax || 2;
const pickLoot = ROAD_LOOT[minT + Math.floor(Math.random() * (maxT - minT + 1))] || ROAD_LOOT[0];
const lootAmt = Math.max(2, Math.round(mult * 0.9));
state.roadLoot[pickLoot.id] = (state.roadLoot[pickLoot.id] || 0) + lootAmt;
if (dKey === 'hard') state.roadLoot.chip = (state.roadLoot.chip || 0) + 1;
else state.roadLoot.prism = (state.roadLoot.prism || 0) + Math.max(1, Math.floor(mult * 0.4));
saveState();
if (state.nodeNum < TERMINALS.length) { state.fontIdx = state.nodeNum; }
checkFeatureUnlocks(0);
grantChestTitle(dKey.toUpperCase() + ' +' + lootAmt + ' ' + pickLoot.name.split('_')[0], mult);
for (let bt = 0; bt < (journey.bonusTags || 0); bt++) {
const bRoll = rollTitle(getTotalLuck(false, false) * mult);
state.discovered[bRoll.id] = (state.discovered[bRoll.id] || 0) + 1;
state.tagStock[bRoll.id] = (state.tagStock[bRoll.id] || 0) + 1;
}
if (window.RatV3World && window.RatV3World.awardPetXp) {
  window.RatV3World.awardPetXp(dKey === 'hard' ? 20 : (dKey === 'med' ? 12 : 7));
  if (window.RatV3World.onHackCleared) window.RatV3World.onHackCleared();
  if (typeof saveState === 'function') saveState();
}
}
syncHUD();
syncTopTitleBanner();
}
function updateWindingWorld(scrollDelta) {
worldScrollZ += scrollDelta;
const totalSpan = CIRCLE_COUNT * CIRCLE_SPACING;
for (let i = 0; i < pathCircles.length; i++) {
const c = pathCircles[i];
c.position.z += scrollDelta;
if (c.position.z > 3.6) c.position.z -= totalSpan;
c.position.x = pathCurveX(c.position.z);
}
for (let i = 0; i < bgTerminals.length; i++) {
const m = bgTerminals[i];
m.position.z += scrollDelta;
if (m.position.z > 4.0) m.position.z -= totalSpan;
m.position.x = pathCurveX(m.position.z) + m.userData.side * 4.35;
}
for (let i = 0; i < roadCreatures.length; i++) {
const cr = roadCreatures[i];
cr.position.z += scrollDelta;
if (cr.position.z > 3.6) cr.position.z -= totalSpan;
cr.position.x = pathCurveX(cr.position.z) + cr.userData.side * 2.55;
}
}
function setProtagonistOverlay(ov) {
  if (window.RatV3World && window.RatV3World.setProtagonistOverlay) window.RatV3World.setProtagonistOverlay(ov);
}
function animateCamp(dt, nowSec, speedMult, blinking) {
const walkSpeed = 0.85 * speedMult;
const struggleBase = 3.25 * (1 - Math.min(0.45, getActiveTitleEff('decrypt')));
const struggleDur = Math.max(0.32, struggleBase * (isGearEquipped('gaunt') ? 0.62 : 1.0));
const proudDur = 1.45;
exitNodeGroup.position.set(pathCurveX(-42), -1.65, -42);
ensureRoomTags();
if (state.roomTagsLeft <= 0 && campLoop.phase !== 'PROUD') {
campLoop.phase = 'EMPTY';
phaseLabel.textContent = '> SYSTEM EMPTY :: //HACK';
drawDollFace('IDLE');
dollRig.rotation.y = 0.44;
setProtagonistOverlay({ liftY: 0.012, joints: {} });
} else if (campLoop.phase === 'WALK') {
phaseLabel.textContent = getCurrentTerminal().prompt + '0' + state.nodeNum;
drawDollFace(blinking ? 'BLINK' : 'IDLE');
dollRig.rotation.y = 0.32;
campLoop.dollX = Math.min(CHEST_X, campLoop.dollX + walkSpeed * dt);
campLoop.stepAccum += walkSpeed * dt * 5.2;
const s = Math.sin(campLoop.stepAccum);
setProtagonistOverlay({
  liftY: Math.abs(s) * 0.09,
  joints: {
    skirt: [0, 0, s * 0.13],
    legL: [s * 0.42, 0, 0],
    legR: [-s * 0.42, 0, 0],
    kneeL: [Math.max(0, -s) * 0.38, 0, 0],
    kneeR: [Math.max(0, s) * 0.38, 0, 0],
    armL: [-s * 0.36, 0, 0],
    armR: [s * 0.36, 0, 0],
    head: [0, 0, s * 0.04]
  }
});
if (Math.floor(campLoop.stepAccum / Math.PI) !== campLoop.stepIdx) {
campLoop.stepIdx = Math.floor(campLoop.stepAccum / Math.PI);
AudioEngine.playStep(campLoop.stepIdx % 2 === 0);
}
if (campLoop.dollX >= CHEST_X) {
campLoop.phase = 'STRUGGLE';
campLoop.t = 0;
campLoop.stepIdx = 0;
}
} else if (campLoop.phase === 'STRUGGLE') {
phaseLabel.textContent = '> pwn_chest()';
drawDollFace('STRUGGLE');
dollRig.rotation.y = 0.50;
campLoop.t += dt;
const p = Math.min(1, campLoop.t / struggleDur);
const eff = Math.max(0, Math.sin(p * Math.PI * 5));
setProtagonistOverlay({
  liftY: 0,
  scale: { x: 1 - eff * 0.05, y: 1 + eff * 0.08, z: 1 - eff * 0.05 },
  joints: {
    body: [0.08 + eff * 0.06, 0, 0],
    torso: [-0.18 - eff * 0.22, 0, 0],
    skirt: [0, 0, Math.sin(p * Math.PI * 5) * 0.14],
    armL: [-1.30, 0, -0.35 - eff * 0.25],
    armR: [-1.30, 0, 0.35 + eff * 0.25],
    elbowL: [0, 0, 0.45 + eff * 0.30],
    elbowR: [0, 0, -0.45 - eff * 0.30],
    head: [eff * 0.12, 0, Math.sin(p * Math.PI * 5) * 0.08]
  }
});
chestLidPivot.rotation.x = -eff * 0.2;
const cStep = Math.floor(p * 3);
if (cStep > campLoop.stepIdx) {
campLoop.stepIdx = cStep;
AudioEngine.playCreak(205 + cStep * 32);
}
if (campLoop.t >= struggleDur) {
AudioEngine.playBoop(300);
ensureRoomTags();
state.roomTagsLeft = Math.max(0, state.roomTagsLeft - 1);
grantChestTitle('', 1.0);
if (isGearEquipped('satchel') && Math.random() < 0.3) {
setTimeout(() => grantChestTitle('ECHO+1', 1.0), 420);
}
campLoop.phase = 'PROUD';
campLoop.t = 0;
}
} else if (campLoop.phase === 'PROUD') {
const anim = campLoop.rareAnim || 'NORMAL';
const customDur = anim === 'NORMAL' ? 2.1 : (anim === 'ECLIPSE_5D' ? 3.8 : 2.75);
phaseLabel.textContent = anim === 'NORMAL' ? '> 200_OK :3' : ('> RARE::' + anim);
drawDollFace('PROUD');
campLoop.t += dt;
const p = Math.min(1, campLoop.t / customDur);
chestLidPivot.rotation.x = -1.18;
chestAsciiLoot.visible = true;
const pullEase = Math.min(1, p * 2.6);
const liftArc = 1 - Math.pow(1 - pullEase, 3);
// She pulls the title plaque straight out of the chest and holds it up cleanly for display!
chestAsciiLoot.position.set(
  THREE.MathUtils.lerp(0.0, -0.58, liftArc),
  0.85 + liftArc * 1.48 + Math.sin(nowSec * 3.5) * 0.04,
  0.35 + liftArc * 0.55
);
chestRig.position.set(1.18, -1.52, 0.12);
chestRig.rotation.set(0, -0.32, 0);
const ov = { offsetX: 0, liftY: 0, offsetZ: 0, rotX: 0, rotY: 0, rotZ: 0, scale: 1, joints: {} };
if (anim === 'HELI_TAILS') {
dollRig.rotation.y = 0;
ov.liftY = Math.sin(p * Math.PI) * 1.45;
ov.rotY = p * Math.PI * 6;
ov.joints.head = [0, nowSec * 18, 0];
ov.joints.mane = [0, nowSec * 18, Math.sin(nowSec * 12) * 0.25];
ov.joints.torso = [0, nowSec * 6, 0];
ov.joints.armL = [0, 0, -2.3];
ov.joints.armR = [0, 0, 2.3];
} else if (anim === 'BUNNY_GIANT') {
dollRig.rotation.y = 0;
ov.scale = 1 + Math.sin(p * Math.PI) * 0.8;
ov.liftY = Math.sin(p * Math.PI) * 0.55;
ov.rotY = nowSec * 2.5;
ov.joints.head = [-0.45 * Math.sin(p * Math.PI), 0, Math.sin(nowSec * 7) * 0.15];
ov.joints.armL = [0, 0, -2.4 - Math.sin(nowSec * 16) * 0.35];
ov.joints.armR = [0, 0, 2.4 + Math.sin(nowSec * 16) * 0.35];
ov.joints.elbowL = [0, 0, 0.3];
ov.joints.elbowR = [0, 0, -0.3];
ov.joints.legL = [Math.sin(nowSec * 8) * 0.22, 0, 0];
ov.joints.legR = [-Math.sin(nowSec * 8) * 0.22, 0, 0];
} else if (anim === 'BACKFLIP_CHEST') {
dollRig.rotation.y = 0;
ov.liftY = Math.sin(p * Math.PI) * 1.35;
ov.rotX = -p * Math.PI * 2;
ov.joints.legL = [0.7, 0, 0];
ov.joints.legR = [0.7, 0, 0];
ov.joints.kneeL = [1.2, 0, 0];
ov.joints.kneeR = [1.2, 0, 0];
ov.joints.armL = [0, 0, -1.6];
ov.joints.armR = [0, 0, 1.6];
ov.joints.head = [0.25, 0, 0];
chestRig.position.y = -1.65 + Math.sin(p * Math.PI) * 1.1;
chestRig.rotation.y = -0.32 + p * Math.PI * 4;
} else if (anim === 'TPOSE_ASCEND') {
ov.liftY = Math.sin(p * Math.PI) * 1.6;
dollRig.rotation.y = p * Math.PI * 4;
ov.joints.armL = [0, 0, -1.57];
ov.joints.armR = [0, 0, 1.57];
ov.joints.head = [0, 0, (Math.floor(p * 6) % 2 === 1) ? 0.14 : 0];
} else if (anim === 'RAVE_ORBIT') {
dollRig.rotation.y = p * Math.PI * 6;
ov.liftY = Math.abs(Math.sin(p * Math.PI * 8)) * 0.45;
ov.joints.armL = [0, 0, -2.6];
ov.joints.armR = [0, 0, 2.6];
ov.joints.head = [0, Math.sin(nowSec * 8) * 0.4, Math.sin(nowSec * 10) * 0.15];
ov.joints.legL = [Math.sin(nowSec * 10) * 0.28, 0, 0];
ov.joints.legR = [-Math.sin(nowSec * 10) * 0.28, 0, 0];
pathCircles[0].rotation.y = nowSec * 5.0;
} else if (anim === 'ECLIPSE_5D') {
dollRig.rotation.y = Math.sin(p * Math.PI * 2) * 0.4;
ov.liftY = Math.sin(p * Math.PI) * 1.75;
ov.rotY = p * Math.PI * 2;
ov.joints.armL = [0, 0, -1.9];
ov.joints.armR = [0, 0, 1.9];
ov.joints.head = [0, p * Math.PI * 2, 0.3 * Math.sin(p * Math.PI)];
ov.joints.mane = [0, p * Math.PI * 2, 0.55 * Math.sin(p * Math.PI)];
const ang = p * Math.PI * 4;
chestRig.position.set(Math.cos(ang) * 1.65, -0.8 + Math.sin(p * Math.PI) * 1.0, Math.sin(ang) * 1.2);
chestRig.rotation.y = -ang;
} else if (anim === 'MATRIX_BULLET_TIME') {
dollRig.rotation.y = 0.3;
ov.liftY = Math.sin(p * Math.PI) * 0.45;
ov.joints.torso = [-1.15 * Math.sin(p * Math.PI), 0, 0];
ov.joints.armL = [0.6, 0, -1.8];
ov.joints.armR = [0.6, 0, 1.8];
ov.joints.head = [0, 0, Math.sin(p * Math.PI * 3) * 0.2];
chestRig.position.y = -1.65 + Math.sin(p * Math.PI) * 0.9;
chestRig.rotation.z = Math.sin(p * Math.PI * 3) * 0.45;
} else if (anim === 'VOID_CARTWHEEL') {
dollRig.rotation.y = 0;
ov.liftY = Math.sin(p * Math.PI) * 1.15;
ov.rotZ = -p * Math.PI * 4;
ov.joints.armL = [0, 0, -2.6];
ov.joints.armR = [0, 0, 2.6];
ov.joints.legL = [0.3, 0, 0.35];
ov.joints.legR = [0.3, 0, -0.35];
} else if (anim === 'TERMINAL_SMASH') {
dollRig.rotation.y = 0.55;
const smash = Math.abs(Math.sin(p * Math.PI * 14));
ov.joints.body = [0.15 + smash * 0.2, 0, 0];
ov.joints.torso = [0.35 + smash * 0.55, 0, 0];
ov.joints.armL = [-1.4 - smash * 0.6, 0, -0.3];
ov.joints.armR = [-1.4 - (1 - smash) * 0.6, 0, 0.3];
ov.joints.head = [0.12, 0, (smash - 0.5) * 0.2];
chestRig.position.y = -1.65 + smash * 0.14;
chestRig.rotation.z = (smash - 0.5) * 0.22;
} else if (anim === 'BUNNY_SWAP') {
dollRig.rotation.y = 0;
const sw = Math.sin(p * Math.PI);
ov.scale = 1 - sw * 0.58;
ov.liftY = sw * 0.35;
ov.joints.head = [0, nowSec * 6.0, Math.sin(nowSec * 12) * 0.2];
ov.joints.armL = [0, 0, -2.2 * sw];
ov.joints.armR = [0, 0, 2.2 * sw];
} else if (anim === 'ORBITAL_LASER_PULL') {
dollRig.rotation.y = 0;
ov.liftY = Math.sin(p * Math.PI) * 1.25;
ov.joints.armL = [0, 0, -2.8];
ov.joints.armR = [0, 0, 2.8];
ov.joints.head = [0, 0, Math.sin(nowSec * 12) * 0.12];
orbitalBeam.visible = true;
orbitalBeam.material.opacity = Math.sin(p * Math.PI) * 0.78;
orbitalBeam.scale.set(0.6 + Math.sin(nowSec * 28) * 0.25, 1, 0.6 + Math.sin(nowSec * 28) * 0.25);
chestRig.rotation.y = -0.32 + p * Math.PI * 8;
} else if (anim === 'GLITCH_CLONE_JITTER') {
const jStep = Math.floor(p * 18);
ov.offsetX = ((jStep * 37) % 7 - 3) * 0.12;
ov.liftY = Math.abs(Math.sin(p * Math.PI * 6)) * 0.85;
ov.joints.head = [0, p * Math.PI * 8, 0];
ov.joints.armL = [0, 0, (jStep % 2 === 0) ? -2.6 : -0.4];
ov.joints.armR = [0, 0, (jStep % 2 === 0) ? 0.4 : 2.6];
} else {
dollRig.rotation.y = 0.50 * (1 - Math.min(1, p * 3.5));
ov.liftY = Math.abs(Math.sin(p * Math.PI * 3)) * 0.26;
ov.joints.armL = [0, 0, -2.45 - Math.sin(nowSec * 10) * 0.12];
ov.joints.armR = [0, 0, 2.45 + Math.sin(nowSec * 10) * 0.12];
ov.joints.elbowL = [0, 0, 0.25];
ov.joints.elbowR = [0, 0, -0.25];
ov.joints.head = [0, 0, Math.sin(p * Math.PI * 6) * 0.18];
ov.joints.skirt = [0, Math.sin(p * Math.PI * 3) * 0.26, 0];
}
setProtagonistOverlay(ov);
if (campLoop.t >= customDur) {
orbitalBeam.visible = false;
orbitalBeam.material.opacity = 0;
chestRig.position.set(1.18, -1.52, 0.12);
chestRig.rotation.set(0, -0.32, 0);
campLoop.rareAnim = 'NORMAL';
campLoop.phase = 'REST';
campLoop.t = 0;
}
} else {
const restDur = Math.max(1.4, 3.85 / speedMult);
campLoop.t += dt;
phaseLabel.textContent = '> phew... *sweat*';
drawDollFace(blinking ? 'BLINK' : 'TIRED');
const breath = Math.sin(nowSec * 4.6);
dollRig.rotation.y = 0.24;
setProtagonistOverlay({
  liftY: -0.14 - Math.max(0, breath) * 0.045,
  joints: {
    torso: [0.24 + breath * 0.075, 0, 0],
    head: [0.14 + breath * 0.06, 0, 0],
    armL: [0.24, 0, 0.14],
    armR: [0.24, 0, -0.14],
    skirt: [0, 0, breath * 0.03]
  }
});
if (campLoop.t >= restDur) {
campLoop.phase = 'STRUGGLE';
campLoop.t = 0;
campLoop.stepIdx = 0;
if (isGearEquipped('autocat') && state.chestsOpened > 0 && state.chestsOpened % 5 === 0) startJourneyLeg();
}
}
dollRig.position.set(campLoop.dollX, -1.65, 0.35);
}
function animateJourney(dt, nowSec, speedMult, blinking) {
const pace = 3.8 * speedMult;
phaseLabel.textContent = '> /5d/astral_leg';
const dollZ = 1.15;
const curveX = pathCurveX(dollZ) * 0.35;
dollRig.position.set(curveX, -1.65, dollZ);
dollRig.rotation.y = (window.RatV3World && window.RatV3World.isExpressiveActive && window.RatV3World.isExpressiveActive()) ? 0.54 : (journey.celebrateT > 0 ? 0.12 : 2.72);
journey.remainingSec -= dt * (1 + (speedMult - 1) * 0.35);
const progress = 1 - Math.max(0, journey.remainingSec / journey.totalSec);
const exitZ = -44 + progress * 42.6;
exitNodeGroup.position.set(pathCurveX(exitZ), -1.65, exitZ);
if (journey.celebrateT > 0) {
journey.celebrateT = Math.max(0, journey.celebrateT - dt);
drawDollFace('PROUD');
setProtagonistOverlay({
  liftY: Math.abs(Math.sin(nowSec * 14)) * 0.24,
  joints: {
    armL: [0, 0, -2.4],
    armR: [0, 0, 2.4],
    elbowL: [0, 0, 0.25],
    elbowR: [0, 0, -0.25],
    head: [0, 0, Math.sin(nowSec * 10) * 0.15],
    skirt: [0, 0, Math.sin(nowSec * 14) * 0.1]
  }
});
} else {
drawDollFace(blinking ? 'BLINK' : 'IDLE');
state.distance += pace * dt * 0.5;
journey.stepAccum += pace * dt * 2.0;
const s = Math.sin(journey.stepAccum);
setProtagonistOverlay({
  liftY: Math.abs(s) * 0.1,
  joints: {
    skirt: [0, 0, s * 0.14],
    legL: [s * 0.48, 0, 0],
    legR: [-s * 0.48, 0, 0],
    kneeL: [Math.max(0, -s) * 0.42, 0, 0],
    kneeR: [Math.max(0, s) * 0.42, 0, 0],
    armL: [-s * 0.42, 0, 0],
    armR: [s * 0.42, 0, 0],
    head: [0, 0, s * 0.03]
  }
});
if (Math.floor(journey.stepAccum / Math.PI) !== journey.stepIdx) {
journey.stepIdx = Math.floor(journey.stepAccum / Math.PI);
AudioEngine.playStep(journey.stepIdx % 2 === 0);
// walking text moved above head
if (isGearEquipped('antenna') && Math.random() < 0.08) {
const rl = ROAD_LOOT[Math.floor(Math.random() * ROAD_LOOT.length)];
state.roadLoot[rl.id] = (state.roadLoot[rl.id] || 0) + 1;
showToast('CREATURE GIFT', '+1 ' + rl.name + ' (=^･ω･^=)');
}
syncHUD();
syncTopTitleBanner();
}
updateWindingWorld(pace * dt);
const eventBoost = 1.0 + getGearTier('modem') * 0.40;
journey.eventZ += pace * eventBoost * dt;
eventRig.visible = true;
eventRig.position.set(pathCurveX(journey.eventZ), -1.65 + Math.abs(Math.sin(nowSec * 5.2)) * 0.22, journey.eventZ);
eventRig.rotation.y = nowSec * 1.5;
if (journey.eventZ >= 0.7) {
if (journey.nextEventType === 'MONSTER') {
dropMonsterGear(journey.activeMonster);
if (state.activeTitleId === 'heaven') {
setTimeout(() => dropMonsterGear(MONSTERS[Math.floor(Math.random() * MONSTERS.length)]), 450);
}
journey.nextEventType = 'PACKET';
} else {
const rLoot = ROAD_LOOT[Math.floor(Math.random() * Math.min(ROAD_LOOT.length, 2 + state.nodeNum))];
const lQty = Math.max(1, Math.round(journey.rewardMult));
state.roadLoot[rLoot.id] = (state.roadLoot[rLoot.id] || 0) + lQty;
saveState();
syncHUD();
AudioEngine.playBoop(480);
showToast('ROAD CACHE', '+' + lQty + ' ' + rLoot.name + ' · USE IN [GEAR]');
journey.nextEventType = 'MONSTER';
journey.activeMonster = MONSTERS[Math.floor(Math.random() * MONSTERS.length)];
}
journey.celebrateT = 0.65;
journey.eventZ = -20 - Math.random() * 8;
}
}
if (journey.remainingSec <= 0) {
advanceBounty('leg', 1);
chargeOverclock(35);
checkFeats();
AudioEngine.playChime(4, true);
triggerTear();
returnToCamp(true);
}
}
let activeTab = null;
let luckSubTab = 'buy';
let tagFilter = 'owned';
function openDrawer(tab) {
AudioEngine.ensure();
AudioEngine.playBoop(380);
if (activeTab === tab && drawer.classList.contains('open')) { closeDrawer(); return; }
activeTab = tab;
if (tab === 'gear') state.hasNewGear = false;
if (tab === 'luck') state.hasNewUnlock = false;
drawer.classList.add('open');
if (window.RatV3World && window.RatV3World.closePetDrawer) window.RatV3World.closePetDrawer();
btnLuck.classList.toggle('open', tab === 'luck');
btnGear.classList.toggle('open', tab === 'gear');
btnTitles.classList.toggle('open', tab === 'titles');
sysPill.classList.toggle('open', tab === 'sys');
swarmPill.classList.toggle('open', tab === 'swarm');
syncHUD();
renderDrawer();
}
function closeDrawer() {
activeTab = null;
drawer.classList.remove('open');
btnLuck.classList.remove('open');
btnGear.classList.remove('open');
btnTitles.classList.remove('open');
sysPill.classList.remove('open');
swarmPill.classList.remove('open');
}
function addDrawerRow(name, desc, btnLabel, btnActive, btnDisabled, onClick, rowClass) {
const row = document.createElement('div');
row.className = 'upg-row' + (rowClass ? (' ' + rowClass) : '');
const info = document.createElement('div');
info.className = 'upg-info';
const nm = document.createElement('div');
nm.className = 'upg-name';
nm.textContent = name;
const ds = document.createElement('div');
ds.className = 'upg-desc';
ds.textContent = desc;
info.append(nm, ds);
if (btnLabel !== null) {
const btn = document.createElement('button');
btn.type = 'button';
btn.className = 'upg-btn' + (btnActive ? ' active' : '');
btn.textContent = btnLabel;
btn.disabled = Boolean(btnDisabled);
if (onClick) btn.addEventListener('click', onClick);
row.append(info, btn);
} else {
row.append(info);
}
drawerBody.appendChild(row);
}
let liveFps = 60;
let sysSubTab = 'perf';
function renderDrawer() {
if (!activeTab) return;
drawerBody.innerHTML = '';
drawerTabs.innerHTML = '';
if (activeTab === 'swarm') {
drawerTitle.textContent = '> ASCII SWARM // ⌘' + Math.floor(state.swarmTokens || 0).toLocaleString();
const sTabs = [
{ id: 'mine',    label: 'MINE HORDE' },
{ id: 'shrine',  label: 'SHRINE L' + (state.shrineLv || 0) },
{ id: 'decrypt', label: state.decryptSec > 0 ? ('BOX ' + Math.ceil(state.decryptSec) + 's') : 'BLACK BOX' }
];
sTabs.forEach((tb) => {
const b = document.createElement('button');
b.type = 'button';
b.className = 'dtab-btn' + (swarmSubTab === tb.id ? ' active' : '');
b.textContent = tb.label;
b.addEventListener('click', () => { swarmSubTab = tb.id; renderDrawer(); });
drawerTabs.appendChild(b);
});
if (swarmSubTab === 'mine') {
const cv = document.createElement('canvas');
cv.id = 'swarm-canvas';
cv.width = 480;
cv.height = 152;
swarmCanvasEl = cv;
drawerBody.appendChild(cv);
const stBar = document.createElement('div');
stBar.className = 'swarm-stats';
stBar.innerHTML = '<span>TOKENS: <b>⌘' + Math.floor(state.swarmTokens || 0).toLocaleString() + '</b></span><span>RATE: <b>+' + getSwarmTPS().toFixed(1) + '/s</b></span><span>DEPTH: <b>D' + (state.swarmDepth || 1) + '</b></span>';
drawerBody.appendChild(stBar);
SWARM_AGENTS_DEF.forEach((d) => {
const cnt = (state.swarmAgents && state.swarmAgents[d.id]) || 0;
const cost = Math.round(d.baseCost * Math.pow(1.68, cnt));
const can = (state.swarmTokens || 0) >= cost;
addDrawerRow(
d.face + ' ' + d.name + ' ×' + cnt,
d.desc + ' (+' + d.tps + ' ⌘/s)',
'⌘' + cost.toLocaleString(),
can, !can,
() => {
if ((state.swarmTokens || 0) < cost) return;
state.swarmTokens -= cost;
state.swarmAgents[d.id] = cnt + 1;
syncSwarmBots();
AudioEngine.playBoop(420);
saveState(); syncHUD(); renderDrawer();
}
);
});
const dCost = Math.round(180 * Math.pow(2.4, (state.swarmDepth || 1) - 1));
addDrawerRow(
'DIG DEEPER STRATUM (D' + (state.swarmDepth || 1) + ' → D' + ((state.swarmDepth || 1) + 1) + ')',
'+45% ALL SWARM TOKEN YIELD',
'⌘' + dCost.toLocaleString(),
(state.swarmTokens || 0) >= dCost, (state.swarmTokens || 0) < dCost,
() => {
if ((state.swarmTokens || 0) < dCost) return;
state.swarmTokens -= dCost;
state.swarmDepth = (state.swarmDepth || 1) + 1;
refillSwarmGrid();
AudioEngine.playChime(3, true);
saveState(); syncHUD(); renderDrawer();
}
);
} else if (swarmSubTab === 'shrine') {
const fCost = 85;
addDrawerRow(
'GREP RITUAL FOCUS (' + (state.ritualFocusLeft || 0) + ' ROLLS LEFT)',
'SPEND ⌘85 TO BIAS YOUR NEXT 10 ROLLS TOWARD A MISSING 5D ASCENSION SEAL TAG',
'⌘' + fCost,
(state.swarmTokens || 0) >= fCost, (state.swarmTokens || 0) < fCost,
() => {
if ((state.swarmTokens || 0) < fCost) return;
state.swarmTokens -= fCost;
state.ritualFocusLeft = (state.ritualFocusLeft || 0) + 10;
AudioEngine.playChime(3, true);
saveState(); syncHUD(); renderDrawer();
showToast('RITUAL GREP ACTIVE', 'NEXT 10 ROLLS TARGET MISSING SEAL');
}
);
const sCost = Math.round(200 * Math.pow(2.2, state.shrineLv || 0));
const needBand = Math.min(8, 2 + Math.floor((state.shrineLv || 0) / 2));
const haveB = countStockAtBand(needBand);
const canS = (state.swarmTokens || 0) >= sCost && haveB >= 2;
addDrawerRow(
'KERNEL SHRINE LV.' + (state.shrineLv || 0),
'+8% GLOBAL LUCK & +15% SWARM YIELD · COST: ⌘' + sCost + ' + 2× ' + RARITY_BANDS[needBand].name + '+ TAGS (' + haveB + ')',
'OFFER',
canS, !canS,
() => {
if (!canS) return;
state.swarmTokens -= sCost;
consumeStockAtBand(needBand, 2);
state.shrineLv = (state.shrineLv || 0) + 1;
AudioEngine.playChime(4, true);
saveState(); syncHUD(); renderDrawer();
}
);
} else {
const boxCost = 140;
const busy = state.decryptSec > 0;
addDrawerRow(
'BLACK BOX DECRYPTOR',
busy ? ('CRACKING CIPHER... ' + Math.ceil(state.decryptSec) + 's LEFT') : 'FEED ⌘140 TO CRACK A 90s CIPHER FOR +4 ROAD LOOT & +2 ◈ SHARDS',
busy ? (Math.ceil(state.decryptSec) + 's') : ('⌘' + boxCost),
!busy && (state.swarmTokens || 0) >= boxCost, busy || (state.swarmTokens || 0) < boxCost,
() => {
if (busy || (state.swarmTokens || 0) < boxCost) return;
state.swarmTokens -= boxCost;
state.decryptSec = 90;
AudioEngine.playBoop(360);
saveState(); syncHUD(); renderDrawer();
}
);
}
return;
}
if (activeTab === 'sys') {
drawerTitle.textContent = '> SYS // v6.0.4';
const tabs = [
{ id: 'bounty', label: 'QUESTS/DAILY' },
{ id: 'feats',  label: 'FEATS ' + getFeatCount() + '/' + FEATS.length },
{ id: 'anims',  label: 'ANIMS ' + Object.keys(state.seenAnims || {}).length + '/' + ALL_ANIMS.length },
{ id: 'road',   label: 'DEV TREE' },
{ id: 'perf',   label: 'PERF/SAVE' }
];
for (let i = 0; i < tabs.length; i++) {
const tb = tabs[i];
const b = document.createElement('button');
b.type = 'button';
b.className = 'drawer-tab' + (sysSubTab === tb.id ? ' active' : '');
b.textContent = tb.label;
b.addEventListener('click', () => { sysSubTab = tb.id; renderDrawer(); });
drawerTabs.appendChild(b);
}
if (sysSubTab === 'bounty') {
ensureDailies();
const qMult = (isGearEquipped('ttyhalo') ? 2.0 : 1.0) * (1 + getRareUpgLv('u_quiz') * 0.4);
const db = document.createElement('div');
db.className = 'daily-banner';
db.innerHTML = '<span>DAILIES (' + state.dailyDate + ')</span><span>STREAK ×' + (state.dailyStreak || 0) + '</span>';
drawerBody.appendChild(db);
for (let i = 0; i < state.dailies.length; i++) {
const dn = state.dailies[i];
const done = !dn.claimed && dn.prog >= dn.goal;
const hPay = Math.round(dn.hearts * qMult);
const lObj = ROAD_LOOT.find((x) => x.id === dn.loot) || ROAD_LOOT[0];
addDrawerRow(
dn.label + ' (' + dn.prog + '/' + dn.goal + ')',
'DAILY PAYOUT: ♥' + hPay + ' + ' + dn.amt + ' ' + lObj.name + ' + 1 ◈ SHARD',
dn.claimed ? 'DONE' : (done ? 'CLAIM' : (Math.floor((dn.prog / dn.goal) * 100) + '%')),
done, !done,
() => {
if (!done) return;
dn.claimed = true;
state.essence += hPay;
state.stats.heartsEarned = (state.stats.heartsEarned || 0) + hPay;
state.roadLoot[dn.loot] = (state.roadLoot[dn.loot] || 0) + dn.amt;
state.shards += 1;
state.stats.bounties = (state.stats.bounties || 0) + 1;
chargeOverclock(45);
AudioEngine.playChime(4, true);
checkFeats(); saveState(); syncHUD(); renderDrawer();
}
);
}
for (let i = 0; i < state.bounties.length; i++) {
const bn = state.bounties[i];
const done = bn.prog >= bn.goal;
const hPay = Math.round(bn.rewardHearts * qMult);
const lObj = ROAD_LOOT.find((x) => x.id === bn.rewardLoot) || ROAD_LOOT[0];
addDrawerRow(
'[Q' + (bn.stage || 1) + '] ' + bn.label + ' (' + bn.prog + '/' + bn.goal + ')',
'QUEST: ♥' + hPay + ' + ' + bn.rewardAmt + ' ' + lObj.name + ' + 40% OVERCLOCK',
done ? 'CLAIM' : (Math.floor((bn.prog / bn.goal) * 100) + '%'),
done, !done,
() => {
state.essence += hPay;
state.stats.heartsEarned = (state.stats.heartsEarned || 0) + hPay;
state.roadLoot[bn.rewardLoot] = (state.roadLoot[bn.rewardLoot] || 0) + bn.rewardAmt;
state.stats.bounties = (state.stats.bounties || 0) + 1;
chargeOverclock(40);
bn.stage = (bn.stage || 1) + 1;
const sc = bn.stage;
if (bn.type === 'chests') { bn.goal = 8 * sc; bn.label = 'OPEN ' + bn.goal + ' CHESTS'; }
else if (bn.type === 'sell') { bn.goal = 6 * sc; bn.label = 'SELL ' + bn.goal + ' TAGS'; }
else if (bn.type === 'quiz') { bn.goal = 2 * sc; bn.label = 'CLEAR ' + bn.goal + ' EVENTS'; }
else { bn.goal = Math.min(5, sc); bn.label = 'FINISH ' + bn.goal + ' >>HACK'; }
bn.prog = 0;
bn.rewardHearts = Math.round(bn.rewardHearts * 1.48);
bn.rewardAmt = Math.min(30, bn.rewardAmt + 1);
AudioEngine.playChime(3, true);
checkFeats(); saveState(); syncHUD(); renderDrawer();
}
);
}
} else if (sysSubTab === 'feats') {
addDrawerRow(
'PASSIVE FEAT BONUS: +' + (getFeatCount() * 3) + '% LUCK · +' + (getFeatCount() * 2) + '% SELL',
'Unlocking feats permanently boosts all rolls & tag sales.',
getFeatCount() + '/' + FEATS.length, true, true, () => {}
);
for (let i = 0; i < FEATS.length; i++) {
const f = FEATS[i];
const got = Boolean(state.feats[f.id]);
addDrawerRow(
(got ? '★ ' : '· ') + f.name,
f.desc,
got ? 'DONE' : 'LOCKED',
got, true, () => {}
);
}
} else if (sysSubTab === 'anims') {
addDrawerRow(
'TEST RANDOM ENCOUNTER / QUIZ',
'Pop a dumb internet or hacker quiz encounter right now.',
'TRIGGER', true, false, () => { closeDrawer(); triggerRandomEvent(); }
);
addDrawerRow(
'ANIMATION TEST DECK (12 CUSTOM ANIMS)',
'Preview any rare celebration right at camp.',
'LIVE', true, true, () => {}
);
for (let i = 0; i < ALL_ANIMS.length; i++) {
const an = ALL_ANIMS[i];
const seen = Boolean((state.seenAnims || {})[an]);
addDrawerRow(
(seen ? '★ ' : '· ') + an,
seen ? 'UNLOCKED IN SESSION' : 'TAP PLAY TO PREVIEW',
'PLAY',
seen, false,
() => {
if (state.mode !== 'CHEST') returnToCamp(false);
campLoop.rareAnim = an;
campLoop.phase = 'PROUD';
campLoop.t = 0;
state.seenAnims[an] = true;
AudioEngine.playChime(3, true);
closeDrawer();
}
);
}
} else if (sysSubTab === 'road') {
const tree = [
['BRANCH 1 // CLOUD & CROSS-SAVE', 'Optional GitHub Gist / Google Play Games cloud sync + QR save transfer.'],
['BRANCH 2 // B3LL × RATRNG BRIDGE', 'Import B3LL vocal pitch/resonance takes as live audio-reactive shader buffs.'],
['BRANCH 3 // LIBEROS WORLD HOOK', 'Export 5D Ascension Seals to unlock secret terminal shrines inside Liberos.'],
['BRANCH 4 // SEASONAL VOID EVENTS', 'Monthly rotating word-cloud packs + limited 1/10M seasonal ASCII mutations.'],
['BRANCH 5 // COMMUNITY TAG FORGE', 'Player-submitted word-cloud packs curated via kitten-weed.github.io.']
];
tree.forEach(([nm, ds]) => addDrawerRow(nm, ds, 'SPEC', false, true, () => {}));
} else {
addDrawerRow(
'TELEMETRY: ' + Math.round(liveFps) + ' FPS · ' + state.chestsOpened + ' CHESTS',
'TAGS SOLD: ' + (state.stats.tagsSold || 0) + ' · FEVERS: ' + (state.stats.fevers || 0) + ' · ROLL ENGINE: O(1) TYPED',
'v6.0.4', true, true, () => {}
);
addDrawerRow(
'ANDROID FULLSCREEN MODE',
'Hides browser address bar so RATRNG plays like a native app.',
document.fullscreenElement ? 'EXIT' : 'FULL',
Boolean(document.fullscreenElement), false,
() => {
try {
if (document.fullscreenElement) document.exitFullscreen();
else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
} catch (_) {}
setTimeout(() => { resize(); renderDrawer(); }, 250);
}
);
addDrawerRow(
'FRAME PACER: ' + state.perfMode + ' FPS',
'Cycle 60 / 30 / POTATO for zero-lag legacy devices.',
state.perfMode,
true, false,
() => {
state.perfMode = state.perfMode === '60' ? '30' : (state.perfMode === '30' ? 'POTATO' : '60');
renderer.setPixelRatio(state.perfMode === 'POTATO' ? 1 : Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
saveState(); renderDrawer();
}
);
addDrawerRow(
'REDUCED MOTION: ' + (state.reducedMotion ? 'ON' : 'OFF'),
'Calms screen tears & heavy shake.',
state.reducedMotion ? 'ON' : 'OFF',
state.reducedMotion, false,
() => { state.reducedMotion = !state.reducedMotion; saveState(); renderDrawer(); }
);
addDrawerRow(
'EXPORT SAVE (BASE64)',
'Copies portable save string for web/mobile/desktop transfer.',
'COPY',
false, false,
() => {
try {
const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(state))));
if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(b64);
showToast('SAVE COPIED', b64.length + ' CHARS IN CLIPBOARD');
} catch (_) { showToast('EXPORT ERR', 'CLIPBOARD BLOCKED'); }
}
);
}
return;
}
if (activeTab === 'luck') {
drawerTitle.textContent = '> LUCK MARKET';
const subDefs = [
{ id: 'buy',     label: 'BUY LUCK',  unlocked: true },
{ id: 'rare',    label: 'CRAFT UPG', unlocked: true },
{ id: 'printer', label: 'PRINTER',   unlocked: true },
{ id: 'forge',   label: state.unlocks.forge ? ('FORGE ◈' + state.shards) : 'FORGE [?]', unlocked: state.unlocks.forge },
{ id: 'reboot',  label: state.unlocks.reboot ? ('REBOOT L' + state.ascensions) : 'REBOOT [?]', unlocked: state.unlocks.reboot }
];
subDefs.forEach((sd) => {
const b = document.createElement('button');
b.type = 'button';
b.className = 'dtab-btn' + (luckSubTab === sd.id ? ' active' : '') + (sd.unlocked ? '' : ' locked-tab');
b.textContent = sd.label;
b.addEventListener('click', () => {
if (!sd.unlocked) {
AudioEngine.playCreak(170);
showToast('LOCKED FEATURE', sd.id === 'forge' ? 'PULL 1/64+ OR REACH NODE 2' : 'PULL 1/4096+ OR REACH NODE 5');
return;
}
AudioEngine.playBoop(420);
luckSubTab = sd.id;
renderDrawer();
});
drawerTabs.appendChild(b);
});
if (luckSubTab === 'rare') {
RARE_UPGRADES.forEach((ru) => {
const lv = getRareUpgLv(ru.id);
const needTags = ru.reqTags * (lv + 1);
const needLoot = ru.reqAmt * (lv + 1);
const haveTags = countStockAtBand(ru.reqBand);
const haveLoot = state.roadLoot[ru.reqLoot] || 0;
const bName = RARITY_BANDS[ru.reqBand].name;
const lName = (ROAD_LOOT.find((x) => x.id === ru.reqLoot) || ROAD_LOOT[0]).name.split('_')[0];
const can = lv < ru.maxLv && haveTags >= needTags && haveLoot >= needLoot;
addDrawerRow(
ru.name + ' LV.' + lv + '/' + ru.maxLv,
ru.desc + ' · COST: ' + needTags + ' ' + bName + '+ (' + haveTags + ') + ' + needLoot + ' ' + lName + ' (' + haveLoot + ')',
lv >= ru.maxLv ? 'MAX' : 'CRAFT',
can, !can,
() => {
if (!can) return;
consumeStockAtBand(ru.reqBand, needTags);
state.roadLoot[ru.reqLoot] -= needLoot;
state.rareUpgrades[ru.id] = lv + 1;
AudioEngine.playChime(4, true);
triggerTear();
saveState(); syncHUD(); renderDrawer();
showToast('CRAFTED ' + ru.name, 'LV.' + (lv + 1) + ' INSTALLED');
},
can ? 'equipped' : ''
);
});
} else if (luckSubTab === 'buy') {
const luckCost = getBuyLuckCost();
addDrawerRow(
'BUY LUCK LV.' + state.luckLv,
'+0.12× PERMANENT BASE LUCK (SLOW BURN)',
'♥' + luckCost.toLocaleString(),
false,
state.essence < luckCost,
() => {
if (state.essence < luckCost) return;
state.essence -= luckCost;
state.luckLv += 1;
AudioEngine.playBoop(520);
saveState(); syncHUD(); renderDrawer();
},
state.luckLv > 0 ? 'equipped' : ''
);
const spdCost = getBuySpeedCost();
addDrawerRow(
'BUY PACE LV.' + state.speedLv,
'+20% WALK & LEG SPEED',
'♥' + spdCost.toLocaleString(),
false,
state.essence < spdCost,
() => {
if (state.essence < spdCost) return;
state.essence -= spdCost;
state.speedLv += 1;
AudioEngine.playBoop(480);
saveState(); syncHUD(); renderDrawer();
},
state.speedLv > 0 ? 'equipped' : ''
);
const mrMax = state.multiRollLv >= 4;
const mrCost = getMultiRollCost();
addDrawerRow(
'MULTI-ROLL ×' + (1 + state.multiRollLv),
'ROLL ' + (1 + state.multiRollLv) + '× PER CHEST, KEEP RAREST',
mrMax ? 'MAX' : ('♥' + mrCost.toLocaleString()),
mrMax,
mrMax || state.essence < mrCost,
() => {
if (mrMax || state.essence < mrCost) return;
state.essence -= mrCost;
state.multiRollLv += 1;
AudioEngine.playChime(3, true);
saveState(); syncHUD(); renderDrawer();
},
state.multiRollLv > 0 ? 'equipped' : ''
);
[
{ k: 'x3',  mult: 3,  cost: 25,   label: '×3 LUCK POT' },
{ k: 'x10', mult: 10, cost: 160,  label: '×10 LUCK POT' },
{ k: 'x50', mult: 50, cost: 1400, label: '×50 GOD POT' }
].forEach((pot) => {
const owned = state.potions[pot.k] || 0;
addDrawerRow(
pot.label + (owned > 0 ? (' (×' + owned + ')') : ''),
'NEXT CHEST GETS ×' + pot.mult + ' LUCK',
owned > 0 ? 'DRINK' : ('♥' + pot.cost),
owned > 0,
owned === 0 && state.essence < pot.cost,
() => {
if (owned > 0) {
state.potions[pot.k] -= 1;
state.activePotMult = Math.max(state.activePotMult, pot.mult);
} else if (state.essence >= pot.cost) {
state.essence -= pot.cost;
state.activePotMult = Math.max(state.activePotMult, pot.mult);
} else return;
AudioEngine.playChime(2, false);
showToast('×' + pot.mult + ' POT ACTIVE', 'NEXT CHEST BOOSTED');
saveState(); syncHUD(); renderDrawer();
},
owned > 0 ? 'equipped' : ''
);
});
} else if (luckSubTab === 'printer') {
const pCost = getPrinterCost();
addDrawerRow(
state.printerLv === 0 ? 'SLOW TAG PRINTER' : ('TAG PRINTER LV.' + state.printerLv),
state.printerLv === 0
? 'PRINTS 1 TAG EVERY 45s (VERY SLOW IDLE!)'
: ('PRINTS 1 TAG EVERY ' + getPrinterCycleSec().toFixed(1) + 's · NEXT: ' + Math.ceil(state.printerTimer) + 's'),
'♥' + pCost.toLocaleString(),
state.printerLv > 0,
state.essence < pCost,
() => {
if (state.essence < pCost) return;
state.essence -= pCost;
state.printerLv += 1;
if (state.printerLv === 1) state.printerTimer = getPrinterCycleSec();
AudioEngine.playBoop(460);
saveState(); syncHUD(); renderDrawer();
},
state.printerLv > 0 ? 'equipped' : ''
);
const asCost = getAutoSellCost();
addDrawerRow(
'AUTO-SELLER DAEMON LV.' + state.autoSellLv,
'AUTO-SELLS PRINTED DUPLICATE TAGS FOR PASSIVE ♥',
state.autoSellLv >= 3 ? 'MAX' : ('♥' + asCost.toLocaleString()),
state.autoSellLv > 0,
state.autoSellLv >= 3 || state.essence < asCost,
() => {
if (state.autoSellLv >= 3 || state.essence < asCost) return;
state.essence -= asCost;
state.autoSellLv += 1;
AudioEngine.playChime(2, false);
saveState(); syncHUD(); renderDrawer();
},
state.autoSellLv > 0 ? 'equipped' : ''
);
} else if (luckSubTab === 'forge') {
let dupes = 0;
Object.keys(state.tagStock).forEach((k) => { if (state.tagStock[k] > 1) dupes += (state.tagStock[k] - 1); });
addDrawerRow(
'SALVAGE DUPES (' + dupes + ')',
'TURN SPARE TAGS INTO ◈ SHARDS (INSTEAD OF ♥)',
dupes > 0 ? ('+' + dupes + '◈') : 'NONE',
dupes > 0,
dupes === 0,
() => {
if (dupes <= 0) return;
Object.keys(state.tagStock).forEach((k) => {
if (state.tagStock[k] > 1) { state.shards += (state.tagStock[k] - 1); state.tagStock[k] = 1; }
});
AudioEngine.playBoop(560);
saveState(); syncHUD(); renderDrawer();
},
dupes > 0 ? 'equipped' : ''
);
addDrawerRow(
'FORGE ×10 LUCK POT',
'CRAFT A ×10 POTION FROM SHARDS',
'◈5',
false,
state.shards < 5,
() => {
if (state.shards < 5) return;
state.shards -= 5;
state.potions.x10 = (state.potions.x10 || 0) + 1;
AudioEngine.playChime(3, false);
saveState(); syncHUD(); renderDrawer();
},
''
);
addDrawerRow(
'FORGE ×50 GOD POT',
'CRAFT A ×50 GOD POTION',
'◈20',
false,
state.shards < 20,
() => {
if (state.shards < 20) return;
state.shards -= 20;
state.potions.x50 = (state.potions.x50 || 0) + 1;
AudioEngine.playChime(4, true);
saveState(); syncHUD(); renderDrawer();
},
''
);
} else if (luckSubTab === 'reboot') {
const req = getRebootReq(state.ascensions);
const haveUnique = Object.keys(state.discovered).length;
let allSpec = true;
(req.sealBands || []).forEach((bIdx, idx) => {
const bInfo = RARITY_BANDS[bIdx] || RARITY_BANDS[4];
const haveCnt = countStockAtBand(bIdx);
const have = haveCnt >= 1;
if (!have) allSpec = false;
addDrawerRow(
'SEAL ' + (idx + 1) + ': ANY [' + bInfo.name + '+] TAG',
'HOLD 1+ ' + bInfo.name + ' OR HIGHER [1/' + bInfo.minOdds.toLocaleString() + '+] · CONSUMED ON ASCEND',
have ? ('HELD (' + haveCnt + ')') : 'MISSING',
have, true, () => {}
);
});
const okChests = state.chestsOpened >= req.reqChests;
const okUnique = haveUnique >= req.reqUnique;
const okHearts = state.essence >= req.reqHearts;
const okTokens = (state.swarmTokens || 0) >= req.reqTokens;
const haveHardLegs = (state.legClears && state.legClears.hard) || 0;
const haveDepth = state.swarmDepth || 1;
const haveSets = getActiveSets().length;
const okTrials = haveHardLegs >= req.reqHardLegs && haveDepth >= req.reqDepth && haveSets >= req.reqSets;
const canAscend = allSpec && okChests && okUnique && okHearts && okTokens && okTrials;
const nextMult = (1.0 + (state.ascensions + 1) * 0.65).toFixed(2);
addDrawerRow(
'MILESTONE: ' + req.reqChests.toLocaleString() + ' CHESTS · ' + req.reqUnique + ' UNIQUE',
'CHESTS ' + state.chestsOpened + '/' + req.reqChests + ' · UNIQUE ' + haveUnique + '/' + req.reqUnique,
(okChests && okUnique) ? 'READY' : 'LOCKED',
okChests && okUnique, true, () => {}
);
addDrawerRow(
'TRIALS: ' + req.reqHardLegs + ' HARD >>HACK · DEPTH ' + req.reqDepth + ' · ' + req.reqSets + ' SET SYNERGY',
'HARD ' + haveHardLegs + '/' + req.reqHardLegs + ' · SWARM DEPTH ' + haveDepth + '/' + req.reqDepth + ' · ACTIVE SETS ' + haveSets + '/' + req.reqSets,
okTrials ? 'READY' : 'LOCKED',
okTrials, true, () => {}
);
addDrawerRow(
'TRIBUTE: ♥' + req.reqHearts.toLocaleString() + ' + ⌘' + req.reqTokens.toLocaleString() + ' TOKENS',
'HEARTS ♥' + Math.floor(state.essence).toLocaleString() + ' · SWARM TOKENS ⌘' + Math.floor(state.swarmTokens || 0).toLocaleString(),
(okHearts && okTokens) ? 'READY' : 'LOCKED',
okHearts && okTokens, true, () => {}
);
addDrawerRow(
'SUDO REBOOT --5D (L' + state.ascensions + ' → L' + (state.ascensions + 1) + ')',
'RESETS ♥, SWARM, SHRINE & PRINTER + SACRIFICES 3 SEALS FOR PERMANENT ×' + nextMult + ' LUCK',
canAscend ? 'ASCEND' : 'SEALED',
canAscend, !canAscend,
() => {
if (!canAscend) return;
(req.sealBands || []).forEach((bIdx) => { consumeStockAtBand(bIdx, 1); });
state.swarmTokens = 0;
state.swarmDepth = 1;
state.swarmAgents = { mite: 1, mole: 0, worm: 0, spider: 0, levi: 0 };
state.shrineLv = 0;
state.printerLv = Math.min(1, state.printerLv || 0);
state.ritualFocusLeft = 0;
state.ascensions += 1;
const coreGain = 1 + (state.ascensions % 3 === 0 ? 1 : 0);
state.kernelCores = (state.kernelCores || 0) + coreGain;
state.essence = 0;
state.nodeNum = 0;
state.luckLv = 0;
state.speedLv = 0;
state.overclock = 0;
state.feverSec = 0;
state.dryStreak = 0;
state.legClears = { easy: 0, med: 0, hard: 0 };
state.unlocks.mutations = true;
checkFeats();
AudioEngine.playChime(5, true);
triggerTear();
saveState(); syncVisualGearAndTitle(); syncHUD(); closeDrawer();
showToast('5D ASCENSION L' + state.ascensions, 'PERMANENT ×' + nextMult + ' LUCK · +' + coreGain + ' KERNEL CORE');
},
canAscend ? 'equipped' : 'locked'
);
}
} else if (activeTab === 'gear') {
drawerTitle.textContent = '> GEAR BAY ' + state.equippedGear.length + '/8';
const slotsGrid = document.createElement('div');
slotsGrid.className = 'gear-slots-grid';
for (let sIdx = 0; sIdx < 8; sIdx++) {
const eqId = state.equippedGear[sIdx];
const slotEl = document.createElement('div');
slotEl.className = 'gear-slot' + (eqId ? ' filled' : '');
if (eqId) {
const gDef = GEAR_DEFS.find((x) => x.id === eqId);
const gLv = state.gearLevels[eqId] || 1;
slotEl.textContent = '[' + (sIdx + 1) + '] ' + (gDef ? gDef.name.split('.')[0].slice(0, 8) : eqId) + ' T' + gLv;
slotEl.title = 'Tap to unequip';
slotEl.addEventListener('click', () => {
AudioEngine.playBoop(260);
state.equippedGear = state.equippedGear.filter((x) => x !== eqId);
saveState(); syncVisualGearAndTitle(); syncHUD(); renderDrawer();
});
} else {
slotEl.textContent = '[' + (sIdx + 1) + '] EMPTY';
}
slotsGrid.appendChild(slotEl);
}
drawerBody.appendChild(slotsGrid);
const activeSets = getActiveSets();
if (activeSets.length > 0) {
const syn = document.createElement('div');
syn.className = 'synergy-strip';
syn.textContent = '★ SYNERGY: ' + activeSets.map((x) => x.name + ' (' + x.desc + ')').join(' | ');
drawerBody.appendChild(syn);
}
const lootGrid = document.createElement('div');
lootGrid.className = 'loot-grid';
ROAD_LOOT.forEach((l) => {
const lb = document.createElement('div');
lb.className = 'loot-badge';
lb.innerHTML = '<span>' + l.name.split('_')[0] + '</span><b>' + (state.roadLoot[l.id] || 0) + '</b>';
lootGrid.appendChild(lb);
});
drawerBody.appendChild(lootGrid);
const icons = ['◈','»','#','🧦','♥','▤','◎','✦','⚱','☎','⚡','🎒','🐱','◇','❄','⌕','🖨','∅'];
const sortedGear = GEAR_DEFS.map((def, idx) => ({ def, idx })).sort((a, b) => {
const eqA = isGearEquipped(a.def.id) ? 2 : ((state.gearLevels[a.def.id] || 0) > 0 ? 1 : 0);
const eqB = isGearEquipped(b.def.id) ? 2 : ((state.gearLevels[b.def.id] || 0) > 0 ? 1 : 0);
return eqB - eqA;
});
sortedGear.forEach(({ def, idx }) => {
const lv = state.gearLevels[def.id] || 0;
const owned = lv > 0;
const eq = isGearEquipped(def.id);
const needTags = def.reqTags * (lv + 1);
const needLoot = def.reqLootAmt * (lv + 1);
const haveTags = countStockAtBand(def.reqBand);
const haveLoot = state.roadLoot[def.reqLoot] || 0;
const bandName = RARITY_BANDS[def.reqBand].name;
const lootShort = (ROAD_LOOT.find((x) => x.id === def.reqLoot) || ROAD_LOOT[0]).name.split('_')[0];
const canCraft = lv < 10 && haveTags >= needTags && haveLoot >= needLoot;
const card = document.createElement('div');
card.className = 'gear-card' + (eq ? ' equipped' : (canCraft ? ' craftable' : ''));
const top = document.createElement('div');
top.className = 'gear-card-top';
const titleEl = document.createElement('div');
titleEl.className = 'gear-card-title';
titleEl.textContent = (icons[idx % icons.length]) + ' ' + def.name + (owned ? (' T' + lv) : '');
const enchEl = document.createElement('div');
enchEl.className = 'gear-card-ench';
enchEl.textContent = '[' + def.ench + ']';
top.appendChild(titleEl);
top.appendChild(enchEl);
card.appendChild(top);
const descEl = document.createElement('div');
descEl.className = 'gear-card-desc';
descEl.textContent = def.desc;
card.appendChild(descEl);
if (lv < 10) {
const reqBar = document.createElement('div');
reqBar.className = 'gear-req-bar';
const p1 = document.createElement('span');
p1.className = 'req-pill ' + (haveTags >= needTags ? 'met' : 'miss');
p1.textContent = bandName + '+ TAGS: ' + haveTags + '/' + needTags;
const p2 = document.createElement('span');
p2.className = 'req-pill ' + (haveLoot >= needLoot ? 'met' : 'miss');
p2.textContent = lootShort + ': ' + haveLoot + '/' + needLoot;
reqBar.appendChild(p1);
reqBar.appendChild(p2);
card.appendChild(reqBar);
}
const acts = document.createElement('div');
acts.className = 'gear-card-actions';
if (!owned) {
const bCraft = document.createElement('button');
bCraft.type = 'button';
bCraft.className = 'upg-btn' + (canCraft ? ' active' : '');
bCraft.disabled = !canCraft;
bCraft.textContent = canCraft ? 'CRAFT' : 'LOCKED';
bCraft.addEventListener('click', () => {
if (!canCraft) return;
consumeStockAtBand(def.reqBand, needTags);
state.roadLoot[def.reqLoot] -= needLoot;
state.gearLevels[def.id] = 1;
if (state.equippedGear.length < 8) {
state.equippedGear.push(def.id);
if (def.id === 'prism' && state.paletteIdx === 0) state.paletteIdx = 1;
}
AudioEngine.playChime(3, true);
triggerTear();
checkFeats();
saveState(); syncVisualGearAndTitle(); syncHUD(); renderDrawer();
showToast('CRAFTED ' + def.name, '[' + def.ench + '] EQUIPPED!');
});
acts.appendChild(bCraft);
} else {
const bEq = document.createElement('button');
bEq.type = 'button';
bEq.className = 'upg-btn' + (eq ? ' active' : '');
bEq.textContent = eq ? 'EQUIPPED' : 'EQUIP';
bEq.addEventListener('click', () => {
AudioEngine.playBoop(eq ? 280 : 480);
if (eq) state.equippedGear = state.equippedGear.filter((x) => x !== def.id);
else {
if (state.equippedGear.length >= 8) state.equippedGear.shift();
state.equippedGear.push(def.id);
}
saveState(); syncVisualGearAndTitle(); syncHUD(); renderDrawer();
});
acts.appendChild(bEq);
if (canCraft) {
const bUp = document.createElement('button');
bUp.type = 'button';
bUp.className = 'upg-btn active';
bUp.textContent = '↑ T' + (lv + 1);
bUp.addEventListener('click', () => {
consumeStockAtBand(def.reqBand, needTags);
state.roadLoot[def.reqLoot] -= needLoot;
state.gearLevels[def.id] = lv + 1;
AudioEngine.playChime(3, true);
saveState(); syncVisualGearAndTitle(); syncHUD(); renderDrawer();
});
acts.appendChild(bUp);
}
}
card.appendChild(acts);
drawerBody.appendChild(card);
});
} else if (activeTab === 'titles') {
const found = Object.keys(state.discovered).length;
drawerTitle.textContent = '> TAGS ' + found + '/' + TITLES.length;
const bOwned = document.createElement('button');
bOwned.type = 'button';
bOwned.className = 'dtab-btn' + (tagFilter === 'owned' ? ' active' : '');
bOwned.textContent = 'OWNED (' + found + ')';
bOwned.addEventListener('click', () => { tagFilter = 'owned'; renderDrawer(); });
const bAll = document.createElement('button');
bAll.type = 'button';
bAll.className = 'dtab-btn' + (tagFilter === 'all' ? ' active' : '');
bAll.textContent = 'INDEX 5250';
bAll.addEventListener('click', () => { tagFilter = 'all'; renderDrawer(); });
const bSell = document.createElement('button');
bSell.type = 'button';
bSell.className = 'dtab-btn active';
bSell.textContent = 'SELL DUPES ♥';
bSell.addEventListener('click', () => sellAllDupes());
drawerTabs.append(bOwned, bAll, bSell);
const mult = getSellMult();
let shown = 0;
const list = tagFilter === 'owned'
? TITLES.filter((t) => (state.discovered[t.id] || 0) > 0).reverse()
: TITLES;
for (let i = 0; i < list.length && shown < 120; i++) {
const tObj = list[i];
const unlocked = (state.discovered[tObj.id] || 0) > 0;
const stock = state.tagStock[tObj.id] || 0;
const isActive = state.activeTitleId === tObj.id;
const sellPx = Math.max(1, Math.round(tObj.sellVal * mult));
shown++;
const row = document.createElement('div');
row.className = 'upg-row' + (isActive ? ' equipped' : (unlocked ? '' : ' locked'));
const info = document.createElement('div');
info.className = 'upg-info';
const nm = document.createElement('div');
nm.className = 'tag-ascii-badge';
const th = getTagTheme(tObj);
if (unlocked) {
nm.style.fontFamily = th.font;
nm.style.color = th.col;
nm.style.borderColor = th.col;
nm.style.textShadow = '2px 2px 0 ' + th.sh;
nm.textContent = th.pre + tObj.name + th.suf + ' ×' + stock;
} else {
nm.style.color = 'var(--signal)';
nm.style.borderColor = 'var(--mid)';
nm.textContent = th.pre + '???' + th.suf + ' [1/' + tObj.odds.toLocaleString() + ']';
}
const ds = document.createElement('div');
ds.className = 'upg-desc';
ds.textContent = unlocked ? (tObj.fx + ' · SELL ♥' + sellPx) : ('[' + tObj.band + '] UNDISCOVERED');
info.append(nm, ds);
row.appendChild(info);
if (unlocked) {
const btnWrap = document.createElement('div');
btnWrap.style.display = 'flex';
btnWrap.style.gap = '4px';
const wearBtn = document.createElement('button');
wearBtn.type = 'button';
wearBtn.className = 'upg-btn' + (isActive ? ' active' : '');
wearBtn.textContent = isActive ? 'ON' : 'USE';
wearBtn.addEventListener('click', () => {
AudioEngine.playBoop(440);
state.activeTitleId = tObj.id;
saveState(); syncVisualGearAndTitle(); syncHUD(); renderDrawer();
});
btnWrap.appendChild(wearBtn);
if (stock > 0) {
const sellBtn = document.createElement('button');
sellBtn.type = 'button';
sellBtn.className = 'upg-btn';
sellBtn.textContent = '+♥' + sellPx;
sellBtn.addEventListener('click', () => {
if ((state.tagStock[tObj.id] || 0) <= 0) return;
state.tagStock[tObj.id] -= 1;
state.essence += sellPx;
state.stats.tagsSold = (state.stats.tagsSold || 0) + 1;
state.stats.heartsEarned = (state.stats.heartsEarned || 0) + sellPx;
advanceBounty('sell', 1);
checkFeats();
AudioEngine.playBoop(560);
saveState(); syncHUD(); renderDrawer();
});
btnWrap.appendChild(sellBtn);
}
row.appendChild(btnWrap);
}
drawerBody.appendChild(row);
}
}
}
legChips.forEach((chip) => {
chip.addEventListener('click', () => {
AudioEngine.ensure();
AudioEngine.playBoop(420);
state.legDiff = chip.dataset.diff || 'easy';
saveState();
syncHUD();
});
});
btnPath.addEventListener('click', () => {
closeDrawer();
if (state.mode === 'CHEST') startJourneyLeg();
else returnToCamp(false);
});
btnLuck.addEventListener('click', () => openDrawer('luck'));
btnGear.addEventListener('click', () => openDrawer('gear'));
btnTitles.addEventListener('click', () => openDrawer('titles'));
sysPill.addEventListener('click', () => openDrawer('sys'));
swarmPill.addEventListener('click', () => {
if (!isSwarmUnlocked()) {
AudioEngine.playCreak(160);
showToast('SWARM LOCKED', 'OPEN 25 CHESTS OR REACH NODE 2 TO UNLOCK ASCII MINE');
return;
}
openDrawer('swarm');
});
drawerClose.addEventListener('click', closeDrawer);
fontPill.addEventListener('click', () => {
AudioEngine.ensure();
const maxFont = Math.min(TERMINALS.length - 1, state.nodeNum);
if (maxFont <= 0) return;
state.fontIdx = (state.fontIdx + 1) % (maxFont + 1);
AudioEngine.playBoop(420 + state.fontIdx * 65);
saveState();
applyActivePalette();
});
palettePill.addEventListener('click', () => {
AudioEngine.ensure();
const maxTier = getMaxPaletteTier();
if (maxTier <= 0) return;
state.paletteIdx = (state.paletteIdx + 1) % (maxTier + 1);
AudioEngine.playBoop(360 + state.paletteIdx * 70);
saveState();
applyActivePalette();
syncHUD();
});
btnMute.addEventListener('click', () => {
muted = !muted;
btnMute.textContent = muted ? '×' : '♪';
btnMute.classList.toggle('open', muted);
AudioEngine.setMuted(muted);
if (!muted) AudioEngine.ensure();
});
canvas.addEventListener('pointerup', () => {
  triggerHeadQuip(true);
AudioEngine.ensure();
if (state.mode === 'CHEST') {
if (campLoop.phase === 'WALK') { campLoop.dollX = Math.min(CHEST_X, campLoop.dollX + 0.34); AudioEngine.playStep(true); }
else if (campLoop.phase === 'STRUGGLE') { campLoop.t += 0.45; AudioEngine.playCreak(240); }
else if (campLoop.phase === 'REST') { campLoop.t += 0.65; AudioEngine.playBoop(310); }
} else {
if (journey.tapBudget === undefined || journey.tapBudget > 0) {
  const cut = Math.min(2.5, journey.tapBudget === undefined ? 2.5 : journey.tapBudget);
  journey.remainingSec = Math.max(0.2, journey.remainingSec - cut);
  journey.tapBudget = (journey.tapBudget === undefined ? NO_TAP_LIMIT : journey.tapBudget) - cut;
  journey.eventZ += 2.2;
  state.distance += 2.0;
}
// tap text moved above head
AudioEngine.playStep(true);
syncHUD();
syncTopTitleBanner();
}
});
window.addEventListener('keydown', (e) => {
if (e.repeat) return;
if (e.key === 'Escape') closeDrawer();
else if (e.key === 'p' || e.key === 'P') { if (isGearEquipped('prism')) palettePill.click(); }
else if (e.key === ' ') { e.preventDefault(); canvas.dispatchEvent(new Event('pointerup')); }
});
if (isGearEquipped('cryoclk') && state.printerLv > 0 && state.lastSeenMs) {
const nowMs = Date.now();
const clockOk = nowMs >= state.lastSeenMs && (nowMs - state.lastSeenMs) <= 14 * 86400 * 1000;
const awaySec = clockOk ? Math.min(28800, Math.max(0, (nowMs - state.lastSeenMs) / 1000)) : 0;
const offlinePrints = Math.min(20, Math.floor(awaySec / getPrinterCycleSec()));
if (offlinePrints > 0) {
const pLuck = Math.max(1, getTotalLuck(false, false) * (isGearEquipped('akprint') ? 1.0 : 0.5));
for (let k = 0; k < offlinePrints; k++) {
const pt = rollTitle(pLuck);
state.discovered[pt.id] = (state.discovered[pt.id] || 0) + 1;
state.tagStock[pt.id] = (state.tagStock[pt.id] || 0) + 1;
}
setTimeout(() => showToast('CRYO OFFLINE', 'PRINTED ' + offlinePrints + ' TAGS WHILE AWAY'), 600);
}
}
syncVisualGearAndTitle();
drawDollFace('IDLE');
window.__ratQA = {
  camera, dollRig, drawDollFace,
  getMascot: () => (window.RatV3World && window.RatV3World.getMascot ? window.RatV3World.getMascot() : null),
  getFaceState: () => (window.RatV3World && window.RatV3World.getFaceState ? window.RatV3World.getFaceState() : null),
  setFaceExpr: (expr) => { window.__v3ExprOverride = expr || 'IDLE'; drawDollFace(expr || 'IDLE'); },
  triggerRare: (name) => { campLoop.rareAnim = name || 'NORMAL'; campLoop.phase = 'PROUD'; campLoop.t = 0; },
  setCampPhase: (phase, t) => { campLoop.phase = phase; campLoop.t = t || 0; }
};
syncHUD();
let lastTime = performance.now();
let nextTearAt = 6.0;
let lastTermTick = 0;
let pagePaused = false;
let fpsFrames = 0;
let fpsAccum = 0;
document.addEventListener('visibilitychange', () => {
pagePaused = document.hidden;
if (!pagePaused) lastTime = performance.now();
});
function animate(now) {
requestAnimationFrame(animate);
if (pagePaused) return;
const rawDt = (now - lastTime) / 1000;
const minFrame = state.perfMode === '30' ? (1 / 31) : (state.perfMode === 'POTATO' ? (1 / 22) : 0);
if (minFrame > 0 && rawDt < minFrame) return;
const dt = Math.min(0.05, Math.max(0.001, rawDt));
lastTime = now;
fpsFrames += 1;
fpsAccum += rawDt;
if (fpsAccum >= 0.5) {
liveFps = Math.min(144, fpsFrames / fpsAccum);
fpsFrames = 0;
fpsAccum = 0;
}
if (state.feverSec > 0) {
state.feverSec = Math.max(0, state.feverSec - dt);
stageWrapper.classList.add('fever-on');
overclockFill.style.width = ((state.feverSec / 20) * 100).toFixed(1) + '%';
} else {
stageWrapper.classList.remove('fever-on');
overclockFill.style.width = Math.min(100, state.overclock || 0).toFixed(1) + '%';
}
const t = now * 0.001;
SHARED_UNIFORMS.uTime.value = t;
matrixTex.offset.y = (matrixTex.offset.y - dt * 0.42) % 1;
if (Math.floor(t * 2.5) !== lastTermTick) {
lastTermTick = Math.floor(t * 2.5);
redrawTerminalTextures(lastTermTick);
redrawMatrixBody(lastTermTick);
}
if (t >= nextTearAt) {
triggerTear();
nextTearAt = t + 7.0 + Math.random() * 8.0;
}
if (window.RatV3World && window.RatV3World.clearProtagonistOverlay) window.RatV3World.clearProtagonistOverlay();
chestLidPivot.rotation.x = 0;
chestAsciiLoot.visible = false;
for (let i = 0; i < roadCreatures.length; i++) {
const cr = roadCreatures[i];
cr.position.y = cr.userData.baseY + Math.abs(Math.sin(t * 2.2 + cr.userData.phase)) * 0.16;
}
const speedMult = getWalkSpeedMult();
const blinking = (t % 4.4) > 4.24;
updateAsciiTrails(dt);
stepAndDrawSwarm(dt);
if (state.printerLv > 0) {
state.printerTimer -= dt;
if (state.printerTimer <= 0) {
state.printerTimer = getPrinterCycleSec();
const pLuck = Math.max(1, getTotalLuck(false, false) * (isGearEquipped('akprint') ? 1.0 : 0.5));
const printed = rollTitle(pLuck);
state.discovered[printed.id] = (state.discovered[printed.id] || 0) + 1;
if (state.autoSellLv > 0 && printed.bandIdx <= state.autoSellLv - 1) {
const earn = Math.max(1, Math.round(printed.sellVal * getSellMult()));
state.essence += earn;
showToast('PRINTED & SOLD', printed.name + ' (+♥' + earn + ')');
} else {
state.tagStock[printed.id] = (state.tagStock[printed.id] || 0) + 1 + getRareUpgLv('u_qprint');
showToast('PRINTER OUTPUT', printed.name + ' [1/' + printed.odds.toLocaleString() + ']');
}
AudioEngine.playBoop(620);
saveState(); syncHUD();
if (drawer.classList.contains('open')) renderDrawer();
}
}
if (activeRandomEvent) {
drawDollFace('IDLE');
} else if (state.mode === 'CHEST') {
animateCamp(dt, t, speedMult, blinking);
} else {
const legRate = 0.72 + speedMult * 0.32 + (state.feverSec > 0 ? 0.5 : 0);
animateJourney(dt * legRate, t, speedMult, blinking);
if (nextEventAtSec > 0 && journey.remainingSec <= nextEventAtSec && journey.remainingSec > 4) {
nextEventAtSec = 0;
triggerRandomEvent();
}
}

  if (quipLife > 0) {
    quipLife -= dt;
    const pop = Math.min(1, (quipMaxLife - quipLife) * 9);
    const sc = 0.85 + 0.15 * Math.sin(pop * Math.PI * 0.5);
    const jitterX = currentQuipTier >= 3 ? (Math.random() - 0.5) * 0.04 : 0;
    headQuipSprite.position.set(jitterX, 3.22 + Math.sin(t * 2.6) * 0.04, 0.14);
    headQuipSprite.scale.set(4.1 * sc, 0.68 * sc, 1);
    headQuipMat.opacity = 0.0; headQuipSprite.visible = false;
  } else {
    if (tapRage > 0 && t - lastTapAt > 5.0) tapRage = Math.max(0, tapRage - 1);
    if (Math.random() < dt * 0.28) triggerHeadQuip(false);
    else headQuipMat.opacity = 0.0;
  }

  for (let di = 0; di < artDust.length; di++) { const dm = artDust[di]; dm.position.y = dm.userData.by + Math.sin(t * dm.userData.sp + dm.userData.ph) * 0.35; dm.rotation.y += dt * 0.5; dm.rotation.x += dt * 0.3; }
if (window.RatV3World && !window.__qaCamFreeze) window.RatV3World.tick(t, dt);
if (!window.__qaCamFreeze) renderer.render(scene, camera);
}
let titleTapCount = 0;
let keyBuf = '';
const konami = 'arrowuparrowuparrowdownarrowdownarrowleftarrowrightarrowleftarrowrightba';
const titleMarkEl = document.getElementById('title-mark');
if (titleMarkEl) {
titleMarkEl.style.pointerEvents = 'auto';
titleMarkEl.style.cursor = 'pointer';
titleMarkEl.addEventListener('click', (e) => {
e.stopPropagation();
titleTapCount += 1;
if (titleTapCount === 7) {
titleTapCount = 0;
unlockPaletteByIdx(7, 'SECRET 7× TITLE TAP');
chargeOverclock(100);
showToast('EASTER EGG // VOID.000', '7× TAP UNLOCKED VOID.000 + FEVER!');
saveState(); applyActivePalette(); syncHUD();
}
});
}
window.addEventListener('keydown', (e) => {
if (e.key && e.key.length <= 10) {
keyBuf = (keyBuf + e.key.toLowerCase()).slice(-64);
if (keyBuf.endsWith(konami)) {
keyBuf = '';
unlockPaletteByIdx(6, 'KONAMI CODE');
state.roadLoot.prism = (state.roadLoot.prism || 0) + 3;
campLoop.rareAnim = 'ORBITAL_LASER_PULL';
campLoop.phase = 'PROUD'; campLoop.t = 0;
showToast('KONAMI // KITTEN.W', '+3 5D_PRISM + ORBITAL LASER');
saveState(); applyActivePalette(); syncHUD();
} else if (keyBuf.endsWith('b3ll')) {
keyBuf = '';
unlockPaletteByIdx(3, 'B3LL CROSSOVER');
showToast('B3LL SAYS HI', '234Hz RESONANCE // [B3LL.HEX] UNLOCKED');
saveState(); applyActivePalette(); syncHUD();
} else if (keyBuf.endsWith('liberos')) {
keyBuf = '';
unlockPaletteByIdx(5, 'LIBEROS BRIDGE');
state.roadLoot.chip = (state.roadLoot.chip || 0) + 1;
showToast('LIBEROS MOUNTED', '[LIBEROS] THEME + 1 AKASHIC_CHIP');
saveState(); applyActivePalette(); syncHUD();
} else if (keyBuf.endsWith('stayawake')) {
keyBuf = '';
chargeOverclock(60);
showToast('STAY AWAKE (o_o)', '+60% OVERCLOCK FEVER');
saveState(); syncHUD();
}
}
});



const tutEl = document.getElementById('tut-overlay');
const tutTxt = document.getElementById('tut-text');
const tutTap = document.getElementById('tut-tap');
const CUT_LINES = ['LOOT CHESTS FOR TAGS', '//HACK THROUGH CYBERSPACE', '//CRAFT UPGRADES'];
let tutDone = false;
try { tutDone = localStorage.getItem('ratrng_tut_done') === '1'; } catch (_) {}
if (tutEl && tutTxt && !tutDone) {
  let started = false, cutIdx = 0, cutTimer = null;
  tutTxt.textContent = 'RATRNG';
  if (tutTap) tutTap.textContent = '[ CLICK TO START ]';
  tutEl.classList.add('open');

  function showSlide(i) {
    if (i >= CUT_LINES.length) {
      tutEl.classList.remove('open');
      try { localStorage.setItem('ratrng_tut_done', '1'); } catch (_) {}
      return;
    }
    tutTxt.classList.add('glitch');
    AudioEngine.playBoop(320 + i * 95);
    setTimeout(() => {
      tutTxt.textContent = CUT_LINES[i];
      if (tutTap) tutTap.textContent = '';
      tutTxt.classList.remove('glitch');
      cutTimer = setTimeout(() => { cutIdx = i + 1; showSlide(cutIdx); }, 1500);
    }, 180);
  }

  tutEl.addEventListener('click', (e) => {
    e.stopPropagation();
    AudioEngine.ensure();
    if (cutTimer) { clearTimeout(cutTimer); cutTimer = null; }
    if (!started) {
      started = true; cutIdx = 0;
      showSlide(0);
    } else {
      cutIdx += 1;
      showSlide(cutIdx);
    }
  });
}

window.addEventListener('load', () => {
resize();
requestAnimationFrame(animate);
});

// === RATRNG v2.0.0: Wire RatSim Dailies, Kernel Cores & TTY0/TTY1/TTY2 Virtual Consoles ===
if (window.RatSim) {
  window.RatSim.ensureV2State(state);
}
const _origGrantChestTitle = grantChestTitle;
grantChestTitle = function (bonusLabel, luckBoostMult) {
  const res = _origGrantChestTitle(bonusLabel, luckBoostMult);
  if (window.RatSim) {
    window.RatSim.advanceDailyContract(state, 'chests', 1);
    const curT = typeof getTitleById === 'function' ? getTitleById(state.activeTitle) : null;
    if (curT && (curT.bandIdx || 0) >= 1) window.RatSim.advanceDailyContract(state, 'rare', 1);
    const mods = window.RatSim.getRollModifiers(state, { activeSets: getActiveSets().length, feverActive: (state.feverSec || 0) > 0 });
    if (mods.shardRain > 0 && curT && (curT.bandIdx || 0) >= 1) state.shards = (state.shards || 0) + mods.shardRain;
  }
  if (window.__ratTTY) window.__ratTTY.syncProgressiveHUD();
  return res;
};
if (window.RatTTY && window.RatTTY.init) {
  window.__ratTTY = window.RatTTY.init({
    state,
    openSwarm: () => openDrawer('swarm'),
    closeDrawer: () => closeDrawer(),
    getActiveSetCount: () => getActiveSets().length,
    onReward: (a, b) => showToast(a, b),
    saveAndSync: () => { saveState(); syncHUD(); }
  });
}

})();
