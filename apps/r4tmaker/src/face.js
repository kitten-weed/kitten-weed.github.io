// FPE-style paper-doll face painted to a transparent canvas texture.
// Logical drawing space is 256 x 192, canvas backing store is 512 x 384.

const RC = (typeof window !== 'undefined' && window.RatCharacter) || null;
if (!RC) throw new Error('Shared rat-character.js must load before r4tmaker modules');
export const EYE_STYLES = RC.PART_ITEMS.eyes;
export const MOUTH_STYLES = RC.PART_ITEMS.mouth;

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

export function drawFace(canvas, opts) {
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
