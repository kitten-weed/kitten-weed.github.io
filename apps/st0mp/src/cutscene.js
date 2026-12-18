/*
 * ST0MP map-clear cutscene.
 * The rat dissolves into ASCII, gets sucked through space, is spat back out
 * and smashes through a brick wall on the next map. Pure 2D canvas primitives:
 * no images, no emoji.
 */
const GLYPHS = '01<>[]{}()/\\|#$%&*+=~^;:';
const FONT = '"Pixelify Sans", "Trebuchet MS", sans-serif';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ratMask(cols, rows) {
  const inside = (u, v) => {
    const bx = (u - 0.5) / 0.23, by = (v - 0.6) / 0.27;
    if (bx * bx + by * by <= 1) return true;
    const hx = (u - 0.5) / 0.16, hy = (v - 0.33) / 0.15;
    if (hx * hx + hy * hy <= 1) return true;
    if (Math.hypot(u - 0.36, v - 0.18) < 0.085) return true;
    if (Math.hypot(u - 0.64, v - 0.18) < 0.085) return true;
    if (Math.hypot(u - 0.5, v - 0.42) < 0.06) return true;
    const tx = u - 0.74, ty = v - 0.72;
    if (tx > -0.02 && tx < 0.2 && Math.abs(ty - tx * 0.55) < 0.045) return true;
    if (Math.hypot(u - 0.27, v - 0.55) < 0.07) return true;
    if (Math.hypot(u - 0.73, v - 0.55) < 0.07) return true;
    if (Math.hypot(u - 0.4, v - 0.88) < 0.075) return true;
    if (Math.hypot(u - 0.6, v - 0.88) < 0.075) return true;
    return false;
  };
  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const u = (c + 0.5) / cols, v = (r + 0.5) / rows;
      if (inside(u, v)) cells.push({ u, v });
    }
  }
  return cells;
}

export function playMapClearCutscene({ canvas, fromCity, toCity, mapNumber, audio, onDone }) {
  const ctx = canvas.getContext('2d');
  const DUR = 5.6;
  const rng = mulberry32((mapNumber || 1) * 7919 + 17);
  const cells = ratMask(30, 24).map((c) => ({
    ...c,
    glyph: GLYPHS[Math.floor(rng() * GLYPHS.length)],
    delay: rng() * 0.55,
    jx: rng() * 2 - 1,
    jy: rng() * 2 - 1,
    col: rng(),
    spin: (rng() * 2 - 1) * 3,
  }));
  const stars = Array.from({ length: 150 }, () => ({
    x: rng(), y: rng(), r: 0.7 + rng() * 2.0, tw: rng() * 6.28,
  }));
  const bricks = [];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 8; c++) bricks.push({ c, r, vx: 0, vy: 0, vr: 0, hit: false });
  }
  const accentFrom = fromCity.accent || '#ffcf4a';
  const accentTo = toCity.accent || '#ffcf4a';
  let w = 0, h = 0, dpr = 1, raf = 0;
  let start = performance.now();
  let finished = false, cancelled = false;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  function cleanup() {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    window.removeEventListener('keydown', onKey);
    canvas.removeEventListener('pointerdown', onPointer);
  }
  function finish() {
    if (finished || cancelled) return;
    finished = true;
    cleanup();
    if (onDone) onDone();
  }
  function skip() {
    if (finished || cancelled) return;
    finish();
  }
  function onKey(e) {
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
      e.preventDefault();
      skip();
    }
  }
  function onPointer(e) {
    e.preventDefault();
    skip();
  }
  window.addEventListener('keydown', onKey);
  canvas.addEventListener('pointerdown', onPointer);

  function drawCityBackdrop(accent, alpha) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#070912'); g.addColorStop(0.62, '#101426'); g.addColorStop(1, '#05060b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.globalAlpha = alpha;
    const baseY = h * 0.8;
    for (let i = 0; i < 26; i++) {
      const bw = w / 22 + (i % 4) * 8;
      const bh = h * (0.1 + ((i * 37) % 23) / 100);
      const bx = (i / 26) * w - 10;
      ctx.fillStyle = '#0b0f1c';
      ctx.fillRect(bx, baseY - bh, bw, bh + h * 0.3);
      ctx.fillStyle = accent;
      ctx.globalAlpha = alpha * 0.5;
      for (let k = 0; k < 3; k++) ctx.fillRect(bx + 8 + k * 12, baseY - bh + 12 + ((i + k) % 3) * 14, 5, 7);
      ctx.globalAlpha = alpha;
    }
    ctx.restore();
  }

  function drawSpace(t) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#04050c'); g.addColorStop(0.55, '#0a0d20'); g.addColorStop(1, '#05060c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (const s of stars) {
      const tw = 0.5 + 0.5 * Math.sin(t * 3 + s.tw);
      ctx.fillStyle = `rgba(255,247,232,${0.3 + tw * 0.6})`;
      ctx.fillRect(s.x * w, s.y * h, s.r, s.r);
    }
    const px = w * 0.16, py = h * 0.24, pr = Math.min(w, h) * 0.085;
    ctx.fillStyle = '#ffcf4a';
    ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0a0a12'; ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = '#ff4b3a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(px, py, pr * 1.7, pr * 0.45, -0.35, 0, Math.PI * 2); ctx.stroke();
  }

  function drawVortex(cx, cy, r, p, dir) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(p * 5 * dir);
    for (let i = 0; i < 5; i++) {
      const rr = r * (0.25 + i * 0.18) * (0.7 + 0.3 * Math.sin(p * 6 + i));
      ctx.strokeStyle = i % 2 ? '#ffcf4a' : '#ff4b3a';
      ctx.globalAlpha = 0.55 * (1 - p * 0.5);
      ctx.lineWidth = 6 - i * 0.6;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(4, rr), i * 0.9, i * 0.9 + Math.PI * 1.35);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#05060c';
    ctx.beginPath(); ctx.arc(0, 0, Math.max(2, r * 0.16 * (1 - p * 0.6)), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff7e8'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }

  function drawCaption(kicker, title, p) {
    const cx = w / 2;
    ctx.save();
    ctx.globalAlpha = Math.min(1, p * 3) * Math.min(1, (1 - p) * 4);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.min(w * 0.045, 44)}px ${FONT}`;
    ctx.lineWidth = 8; ctx.strokeStyle = '#0a0a12';
    ctx.strokeText(kicker, cx, h * 0.12);
    ctx.fillStyle = '#ffcf4a';
    ctx.fillText(kicker, cx, h * 0.12);
    ctx.font = `700 ${Math.min(w * 0.11, 110)}px ${FONT}`;
    ctx.lineWidth = 12; ctx.strokeStyle = '#0a0a12';
    ctx.strokeText(title, cx, h * 0.12 + Math.min(w * 0.075, 74));
    ctx.fillStyle = '#fff7e8';
    ctx.fillText(title, cx, h * 0.12 + Math.min(w * 0.075, 74));
    ctx.restore();
  }

  function drawRatPrimitive(x, y, s, accent, charge) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.12 + charge * 0.2);
    // tail
    ctx.strokeStyle = '#0a0a12'; ctx.lineWidth = s * 0.09; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s * 0.28, s * 0.12); ctx.quadraticCurveTo(s * 0.62, s * 0.02, s * 0.56, -s * 0.26); ctx.stroke();
    ctx.strokeStyle = '#f4efe4'; ctx.lineWidth = s * 0.05; ctx.stroke();
    // body
    ctx.fillStyle = '#0a0a12'; ctx.beginPath(); ctx.ellipse(0, s * 0.12, s * 0.34, s * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4efe4'; ctx.beginPath(); ctx.ellipse(0, s * 0.12, s * 0.29, s * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    // ears
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#0a0a12';
      ctx.beginPath(); ctx.moveTo(sx * s * 0.12, -s * 0.38); ctx.lineTo(sx * s * 0.34, -s * 0.62); ctx.lineTo(sx * s * 0.36, -s * 0.28); ctx.closePath(); ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.moveTo(sx * s * 0.17, -s * 0.38); ctx.lineTo(sx * s * 0.31, -s * 0.54); ctx.lineTo(sx * s * 0.32, -s * 0.32); ctx.closePath(); ctx.fill();
    }
    // head
    ctx.fillStyle = '#0a0a12'; ctx.beginPath(); ctx.arc(0, -s * 0.28, s * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4efe4'; ctx.beginPath(); ctx.arc(0, -s * 0.28, s * 0.2, 0, Math.PI * 2); ctx.fill();
    // eyes + nose
    ctx.fillStyle = '#0a0a12';
    ctx.beginPath(); ctx.arc(-s * 0.08, -s * 0.32, s * 0.035, 0, Math.PI * 2); ctx.arc(s * 0.08, -s * 0.32, s * 0.035, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff4b3a';
    ctx.beginPath(); ctx.arc(0, -s * 0.2, s * 0.05, 0, Math.PI * 2); ctx.fill();
    // arms
    ctx.strokeStyle = '#0a0a12'; ctx.lineWidth = s * 0.11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-s * 0.24, -s * 0.02); ctx.lineTo(-s * 0.5, s * 0.1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.24, -s * 0.02); ctx.lineTo(s * 0.5, s * 0.1); ctx.stroke();
    ctx.restore();
  }

  function drawGlyphCell(c, x, y, size, alpha, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.font = `700 ${size}px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = c.col < 0.16 ? '#ff4b3a' : c.col < 0.4 ? '#ffcf4a' : '#fff7e8';
    ctx.globalAlpha = alpha;
    ctx.fillText(c.glyph, 0, 0);
    ctx.restore();
  }

  function frame(now) {
    if (cancelled || finished) return;
    const t = (now - start) / 1000;
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    const scale = Math.min(w, h) * 0.62;
    const ox = cx - scale * 0.5, oy = cy - scale * 0.5;
    const glyphSize = Math.max(10, scale * 0.042);

    if (t < 1.35) {
      // A: dissolve into ASCII
      drawCityBackdrop(accentFrom, 1);
      const p = t / 1.35;
      const fade = 1 - Math.max(0, (p - 0.72) / 0.28);
      ctx.save();
      ctx.strokeStyle = accentFrom; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(cx, oy + scale * 0.93, scale * 0.3, scale * 0.07, 0, 0, Math.PI * 2); ctx.stroke();
      for (const c of cells) {
        const local = Math.max(0, (p - c.delay * 0.5) / 0.5);
        const drift = Math.max(0, local - 0.35);
        const x = ox + c.u * scale + c.jx * drift * 26;
        const y = oy + c.v * scale - drift * drift * scale * 0.9 + c.jy * drift * 18;
        drawGlyphCell(c, x, y, glyphSize, fade * (0.55 + 0.45 * Math.min(1, local * 2)), drift * c.spin);
      }
      ctx.restore();
      drawCaption(`MAP ${String(Math.max(1, mapNumber - 1)).padStart(2, '0')} // ${fromCity.name}`, 'CITY FLAT', p);
    } else if (t < 2.75) {
      // B: sucked into space
      drawSpace(t);
      const p = (t - 1.35) / 1.4;
      drawVortex(cx, cy, scale * 0.5, p, 1);
      for (const c of cells) {
        const r0 = scale * 0.55 * Math.hypot(c.u - 0.5, c.v - 0.5) * 1.6;
        const a0 = Math.atan2(c.v - 0.5, c.u - 0.5);
        const rr = r0 * (1 - p * p) * (1 - p * 0.2);
        const ang = a0 + p * 7.5 + c.delay * 2;
        const x = cx + Math.cos(ang) * rr;
        const y = cy + Math.sin(ang) * rr * 0.85;
        drawGlyphCell(c, x, y, Math.max(9, glyphSize * (1 - p * 0.5)), Math.min(1, (1 - p) * 2.2), ang + p * 6);
      }
      if (p > 0.86) {
        ctx.fillStyle = `rgba(255,247,232,${(p - 0.86) / 0.14})`;
        ctx.fillRect(0, 0, w, h);
      }
    } else if (t < 4.05) {
      // C: spat out and rebuilt
      drawSpace(t);
      const p = (t - 2.75) / 1.3;
      drawVortex(cx, cy, scale * 0.5, 1 - p, -1);
      for (const c of cells) {
        const r0 = scale * 0.55 * Math.hypot(c.u - 0.5, c.v - 0.5) * 1.6;
        const a0 = Math.atan2(c.v - 0.5, c.u - 0.5);
        const e = 1 - Math.pow(1 - p, 2.2);
        const rr = r0 * e;
        const ang = a0 + (1 - e) * 7.5 + c.delay * 2;
        const x = cx + Math.cos(ang) * rr;
        const y = cy + Math.sin(ang) * rr * 0.85;
        drawGlyphCell(c, x, y, glyphSize, Math.min(1, p * 3), (1 - e) * 5);
      }
      if (p > 0.9) {
        ctx.fillStyle = `rgba(255,247,232,${(p - 0.9) / 0.1})`;
        ctx.fillRect(0, 0, w, h);
      }
    } else {
      // D: smash through a brick wall on the next map
      drawCityBackdrop(accentTo, 1);
      const p = Math.min(1, (t - 4.05) / 1.55);
      const wallX = cx, wallY = cy - h * 0.02;
      const bw = Math.min(w * 0.5, 560), bh = Math.min(h * 0.34, 300);
      const cols = 8, rows = 6, gap = 6;
      const brickW = bw / cols, brickH = bh / rows;
      const hitT = 0.34;
      for (const b of bricks) {
        if (!b.hit && p >= hitT) {
          b.hit = true;
          const dir = b.c < cols / 2 ? -1 : 1;
          b.vx = dir * (120 + rng() * 420) + (rng() - 0.5) * 160;
          b.vy = -(80 + rng() * 420);
          b.vr = (rng() - 0.5) * 12;
        }
        let bx = wallX - bw / 2 + b.c * brickW + gap / 2;
        let by = wallY - bh / 2 + b.r * brickH + gap / 2;
        let rot = 0;
        if (b.hit) {
          const dt2 = (p - hitT) * 1.55;
          bx += b.vx * dt2;
          by += b.vy * dt2 + 520 * dt2 * dt2;
          rot = b.vr * dt2;
        }
        ctx.save();
        ctx.translate(bx + brickW / 2, by + brickH / 2);
        ctx.rotate(rot);
        ctx.fillStyle = '#0a0a12';
        ctx.fillRect(-brickW / 2 + gap / 2 - 3, -brickH / 2 + gap / 2 - 3, brickW - gap + 6, brickH - gap + 6);
        ctx.fillStyle = (b.c + b.r) % 2 === 0 ? '#c4553c' : '#9c3d2c';
        ctx.fillRect(-brickW / 2 + gap / 2, -brickH / 2 + gap / 2, brickW - gap, brickH - gap);
        ctx.fillStyle = 'rgba(255,247,232,0.18)';
        ctx.fillRect(-brickW / 2 + gap / 2 + 4, -brickH / 2 + gap / 2 + 4, brickW - gap - 8, 5);
        ctx.restore();
      }
      const charge = Math.min(1, Math.max(0, (p - 0.12) / 0.5));
      const rx = wallX - bw * 0.75 + charge * bw * 1.5;
      const ry = wallY + bh * 0.12;
      const rs = Math.min(w, h) * 0.2;
      drawRatPrimitive(rx, ry, rs, accentTo, charge);
      if (p > hitT && p < hitT + 0.25) {
        const q = (p - hitT) / 0.25;
        ctx.strokeStyle = `rgba(255,207,74,${1 - q})`;
        ctx.lineWidth = 10 * (1 - q) + 2;
        ctx.beginPath(); ctx.arc(wallX, wallY, rs * (0.4 + q * 1.6), 0, Math.PI * 2); ctx.stroke();
      }
      ctx.save();
      ctx.globalAlpha = Math.min(1, Math.max(0, (p - 0.25) / 0.2));
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `700 ${Math.min(w * 0.11, 110)}px ${FONT}`;
      ctx.lineWidth = 12; ctx.strokeStyle = '#0a0a12';
      ctx.strokeText(`MAP ${String(mapNumber).padStart(2, '0')}`, cx, h * 0.16);
      ctx.fillStyle = '#fff7e8';
      ctx.fillText(`MAP ${String(mapNumber).padStart(2, '0')}`, cx, h * 0.16);
      ctx.font = `700 ${Math.min(w * 0.035, 34)}px ${FONT}`;
      ctx.lineWidth = 8; ctx.strokeStyle = '#0a0a12';
      ctx.strokeText(toCity.name, cx, h * 0.16 + Math.min(w * 0.075, 76));
      ctx.fillStyle = accentTo;
      ctx.fillText(toCity.name, cx, h * 0.16 + Math.min(w * 0.075, 76));
      ctx.restore();
      if (p > 0.9) {
        ctx.fillStyle = `rgba(5,6,12,${(p - 0.9) / 0.1})`;
        ctx.fillRect(0, 0, w, h);
      }
    }

    // tiny skip hint
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.fillStyle = '#fff7e8';
    ctx.fillText('SPACE', w - 26, h - 22);
    ctx.restore();

    if (t >= DUR) { finish(); return; }
    raf = requestAnimationFrame(frame);
  }

  if (audio) {
    audio.play('tier');
    setTimeout(() => { if (!finished && !cancelled) audio.play('rampage'); }, 1300);
    setTimeout(() => { if (!finished && !cancelled) audio.play('collapse'); }, 4050);
    setTimeout(() => { if (!finished && !cancelled) audio.play('win'); }, 4700);
  }
  raf = requestAnimationFrame(frame);

  return {
    skip,
    cancel() {
      cancelled = true;
      cleanup();
    },
    get done() { return finished; },
  };
}
