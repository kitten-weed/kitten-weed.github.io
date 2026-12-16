import * as THREE from 'three';

export function createAsciiPlane(lines, worldHeight, opts = {}) {
  const color = opts.color || '#191a1f';
  const stroke = opts.stroke || '#f2eee6';
  const fontSize = opts.fontSize || 56;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = `900 ${fontSize}px "Arial Black", "Courier New", monospace`;
  ctx.font = font;

  let maxW = 100;
  lines.forEach((line) => {
    maxW = Math.max(maxW, ctx.measureText(line).width);
  });
  const lineH = fontSize * 1.15;
  const pad = 40;
  canvas.width = Math.ceil(maxW + pad * 2);
  canvas.height = Math.ceil(lines.length * lineH + pad * 2);

  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(18, fontSize * 0.34);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke;
  ctx.fillStyle = color;

  lines.forEach((line, i) => {
    const y = pad + lineH * (i + 0.5);
    ctx.strokeText(line, canvas.width / 2, y);
    ctx.fillText(line, canvas.width / 2, y);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const aspect = canvas.width / canvas.height;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(worldHeight * aspect, worldHeight), mat);
}

// Exact user-provided colored ASCII art for FALL with animated drippy bottom characters
const FALL_ART_ROWS = [
  [['@@','#FFFFFF'],['@@@@@','#AAAAAA'],['@','#555555'],[' ','#AAAAAA'],['     @','#FFFFFF'],['@@  ','#AAAAAA'],['@@','#FFFFFF'],['@      ','#AAAAAA'],['@@','#FFFFFF'],['@     ','#AAAAAA']],
  [['@','#FFFFFF'],['@@@@@','#AAAAAA'],['@@','#555555'],[' ','#AAAAAA'],['    @','#FFFFFF'],['@@','#AAAAAA'],['@','#555555'],['  ','#AAAAAA'],['@','#FFFFFF'],['@@      ','#AAAAAA'],['@','#FFFFFF'],['@@     ','#AAAAAA']],
  [['@','#AAAAAA'],['@!','#FF5555'],['      ','#AAAAAA'],['   @','#FFFFFF'],['@@','#AAAAAA'],['@','#FF5555'],['!','#555555'],['  @@','#AAAAAA'],['!','#555555'],['      @@','#AAAAAA'],['!','#555555'],['     ','#AAAAAA']],
  [['!@!','#FF5555'],['      ','#AAAAAA'],['  ','#FFFFFF'],['!@','#FF5555'],['!','#AA0000'],['!@','#FF5555'],['!','#AA0000'],['  !','#AAAAAA'],['@','#FF5555'],['!','#555555'],['      !','#AAAAAA'],['@','#FF5555'],['!','#555555'],['     ','#AAAAAA']],
  [['@!!!:!','#FF5555'],['   ','#AAAAAA'],[' ','#FFFFFF'],['@!','#FF5555'],['!','#AA0000'],[' ','#FFFFFF'],['@!','#FF5555'],['!','#AA0000'],['  ','#AAAAAA'],['@!!','#FF5555'],['      ','#AAAAAA'],['@!!','#FF5555'],['     ','#AAAAAA']],
  [['!!!','#FF5555'],['!!:','#AA0000'],['   ','#AAAAAA'],['!!','#FF5555'],['!','#AA0000'],['  ','#FFFFFF'],['!@','#FF5555'],['!','#AA0000'],['  ','#AAAAAA'],['!!!','#FF5555'],['      ','#AAAAAA'],['!!!','#FF5555'],['     ','#AAAAAA']],
  [['!!','#FF5555'],[':','#AA0000'],['      ','#AAAAAA'],[':!','#FF5555'],['!:!:','#AA0000'],['!','#FF5555'],['!:','#AA0000'],[' ','#AAAAAA'],['!!','#FF5555'],[':','#AA0000'],['      ','#AAAAAA'],['!!','#FF5555'],[':','#AA0000'],['     ','#AAAAAA']],
  [[':','#FF5555'],['!:','#AA0000'],['      ','#AAAAAA'],['!','#FF5555'],[':::!!:::','#AA0000'],[' ','#AAAAAA'],[' ','#FFFFFF'],[':!:','#AA0000'],['     ','#AAAAAA'],[' ','#FFFFFF'],[':!:','#AA0000'],['    ','#AAAAAA']],
  [[' ','#FFFFFF'],['::','#AA0000'],['      ','#AAAAAA'],['     ','#FFFFFF'],[':::','#AA0000'],['  ','#AAAAAA'],[' ','#FFFFFF'],['::','#AA0000'],[' ','#FFFFFF'],['::::','#AA0000'],[' ','#AAAAAA'],[' ','#FFFFFF'],['::','#AA0000'],[' ','#FFFFFF'],['::::','#AA0000']],
  [[':','#AA0000'],['        ','#AAAAAA'],['     ','#FFFFFF'],[':::','#AA0000'],['  ','#AAAAAA'],[':','#AA0000'],[' ','#FFFFFF'],['::','#AA0000'],[' ','#FFFFFF'],[':','#AA0000'],[' ','#FFFFFF'],[':','#AA0000'],[' ','#AAAAAA'],[':','#AA0000'],[' ','#FFFFFF'],['::','#AA0000'],[' ','#FFFFFF'],[':','#AA0000'],[' ','#FFFFFF'],[':','#AA0000']]
];

export function createDrippyTitlePlane(worldHeight = 4.9) {
  const fontSize = 46;
  const lineH = Math.round(fontSize * 1.17);
  const padX = 36;
  const padTop = 28;
  const dripExtraRows = 5;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = `900 ${fontSize}px "Arial Black", "Courier New", monospace`;
  ctx.font = font;
  const charW = ctx.measureText('@').width;

  const cols = 38;
  canvas.width = Math.ceil(cols * charW + padX * 2);
  canvas.height = Math.ceil((FALL_ART_ROWS.length + dripExtraRows) * lineH + padTop * 2);

  // Find every non-space column on the bottom 2 rows to spawn animated drips from
  const dripSources = [];
  for (let r = 8; r < FALL_ART_ROWS.length; r++) {
    let col = 0;
    for (const [text, color] of FALL_ART_ROWS[r]) {
      for (let k = 0; k < text.length; k++) {
        const ch = text[k];
        if (ch !== ' ') {
          dripSources.push({
            col,
            row: r,
            ch,
            color,
            phase: (col * 1.37 + r * 0.91) % 6.283,
            speed: 0.55 + ((col * 7 + r * 3) % 11) * 0.085,
            maxDrop: 2.2 + ((col * 5) % 4) * 0.75
          });
        }
        col++;
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;

  const aspect = canvas.width / canvas.height;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(worldHeight * aspect, worldHeight), mat);

  let lastDraw = -1;
  const dripGlyphs = [':', ';', '|', '!', '.'];

  function renderFrame(elapsed) {
    // Throttle canvas redraws to ~24 fps for crisp retro feel and zero perf overhead
    if (elapsed - lastDraw < 0.042 && lastDraw >= 0) return;
    lastDraw = elapsed;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = font;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 14;
    ctx.strokeStyle = 'rgba(12, 13, 18, 0.92)';

    // 1. Draw static upper rows (0..7)
    for (let r = 0; r < FALL_ART_ROWS.length; r++) {
      let col = 0;
      const baseY = padTop + r * lineH;
      for (const [text, color] of FALL_ART_ROWS[r]) {
        for (let k = 0; k < text.length; k++) {
          const ch = text[k];
          if (ch !== ' ') {
            const x = padX + col * charW;
            // Subtle vertical melt wobble on bottom 2 rows
            let y = baseY;
            if (r >= 8) {
              y += Math.max(0, Math.sin(elapsed * 2.4 + col * 0.7 + r)) * (lineH * 0.35);
            }
            ctx.strokeText(ch, x, y);
            ctx.fillStyle = color;
            ctx.fillText(ch, x, y);
            ctx.fillText(ch, x + 2.2, y);
            ctx.fillText(ch, x - 1.2, y + 1.0);
          }
          col++;
        }
      }
    }

    // 2. Draw animated drippy ASCII drops falling from bottom rows
    for (let i = 0; i < dripSources.length; i++) {
      const d = dripSources[i];
      const cycle = (elapsed * d.speed + d.phase) % 1.0;
      // Ease-in gravity fall
      const dropRows = cycle * cycle * d.maxDrop;
      const alpha = cycle < 0.72 ? 1.0 : Math.max(0.0, 1.0 - (cycle - 0.72) / 0.28);
      if (alpha <= 0.02) continue;

      const x = padX + d.col * charW;
      const y = padTop + (d.row + 0.55 + dropRows) * lineH;
      const glyph = dripGlyphs[Math.floor(cycle * dripGlyphs.length) % dripGlyphs.length];

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 11;
      ctx.strokeStyle = 'rgba(12, 13, 18, 0.92)';
      ctx.strokeText(glyph, x, y);
      ctx.fillStyle = cycle < 0.35 ? '#FF5555' : '#AA0000';
      ctx.fillText(glyph, x, y);
      ctx.fillText(glyph, x + 2.0, y);
      ctx.restore();
    }

    tex.needsUpdate = true;
  }

  renderFrame(0);
  return { mesh, update: renderFrame };
}
