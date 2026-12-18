#!/usr/bin/env node
/*
 * Repeatable headless-Chrome smoke check for the legacy UI contracts.
 *
 * Run by `npm run verify` (after check + unit tests) or directly: `npm run smoke`.
 * It starts private dev servers on ephemeral ports and a fresh headless Chrome
 * profile, drives the real pages with CDP mouse/keyboard input, and checks:
 *   - hub `/` renders the hi-scores strip and loads the shared modules;
 *   - R4TMAKER boots with zero page errors and 8/36 catalog after seeding
 *     only RIBBON BOW + PSX 32-BIT for the control test;
 *   - real pointer clicks at UI3D.controlPoint() targets cycle accessory
 *     `none -> bow` and FX `clay -> psx` (no retry/renavigate loop);
 *   - reload preserves both choices;
 *   - a saved code with locked horns/crt/phosphor is repaired on load to
 *     starter accessory none / fx clay / palette mono;
 *   - CATALOG opens, renders all 36 cards with 8 unlocked, and moves focus to
 *     its close control; Escape closes it;
 *   - prop drawer opens with `i` and focuses its search field; Escape closes
 *     it even while the search field has focus and does not leave hidden focus;
 *   - RATRNG boots with the derived palette table and visible HARD strip, and
 *     a real palette-pill click selects and applies `AMBER.SH` (warm);
 *   - ST0MP boots its 20-city atlas, title screen and canvas;
 *   - no page errors occur (favicon noise is ignored).
 *
 * Needs Node 22+ (built-in WebSocket) and a local Chrome/Chromium. Override
 * the browser path with CHROME_BIN if it is not in a standard location.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const sleep = (ms) => new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
const cleanups = [];
let activeStep = 'setup';
const pageErrors = [];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function findChrome() {
  const candidates = [
    process.env.CHROME_BIN,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error('No Chrome/Chromium found. Set CHROME_BIN to run the browser smoke check.');
}

function startServer(args) {
  return new Promise((resolveServer, rejectServer) => {
    const child = spawn(process.execPath, [join(ROOT, 'scripts/serve.mjs'), ...args], {
      cwd: ROOT,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    let err = '';
    const timer = setTimeout(() => {
      child.kill();
      rejectServer(new Error(`dev server did not start: ${err || out}`));
    }, 8000);
    child.stdout.on('data', (chunk) => {
      out += chunk;
      const match = /STAY AWAKE dev server: (http:\/\/127\.0\.0\.1:\d+)\//.exec(out);
      if (match) {
        clearTimeout(timer);
        resolveServer({ child, origin: match[1] });
      }
    });
    child.stderr.on('data', (chunk) => { err += chunk; });
    child.on('exit', (code) => {
      clearTimeout(timer);
      rejectServer(new Error(`dev server exited early (${code}): ${err}`));
    });
  });
}

async function launchChrome(chromePath) {
  const profile = mkdtempSync(join(tmpdir(), 'stayawake-smoke-'));
  cleanups.push(() => rmSync(profile, { recursive: true, force: true }));
  const child = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--window-size=1440,900',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--mute-audio',
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = '';
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  cleanups.push(() => {
    if (child.exitCode == null) child.kill('SIGTERM');
  });

  const portFile = join(profile, 'DevToolsActivePort');
  const start = Date.now();
  while (Date.now() - start < 15000) {
    if (child.exitCode != null) throw new Error(`Chrome exited early (${child.exitCode}): ${stderr}`);
    if (existsSync(portFile)) {
      const [portLine] = readFileSync(portFile, 'utf8').trim().split(/\r?\n/);
      const port = Number(portLine);
      if (Number.isFinite(port) && port > 0) return { child, port, profile };
    }
    await sleep(100);
  }
  throw new Error(`Chrome DevTools port did not open: ${stderr}`);
}

class Session {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.loadWaiters = [];
    ws.addEventListener('message', (event) => this.onMessage(event));
  }

  static async connect(port) {
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    let target = targets.find((item) => item.type === 'page');
    if (!target) {
      target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
    }
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolveOpen, rejectOpen) => {
      ws.addEventListener('open', resolveOpen, { once: true });
      ws.addEventListener('error', () => rejectOpen(new Error('CDP WebSocket failed to open')), { once: true });
    });
    const session = new Session(ws);
    session.targetId = target.id;
    session.port = port;
    await session.send('Runtime.enable');
    await session.send('Page.enable');
    await session.send('Log.enable');
    return session;
  }

  onMessage(event) {
    const message = JSON.parse(event.data);
    if (message.id && this.pending.has(message.id)) {
      const pending = this.pending.get(message.id);
      this.pending.delete(message.id);
      if (message.error) pending.reject(new Error(`${message.error.message} (${pending.method})`));
      else pending.resolve(message.result);
      return;
    }
    if (message.method === 'Page.loadEventFired') {
      while (this.loadWaiters.length) this.loadWaiters.shift()();
      return;
    }
    if (message.method === 'Runtime.exceptionThrown') {
      const details = message.params.exceptionDetails;
      pageErrors.push(`[${activeStep}] exception: ${details.exception?.description || details.text}`);
    } else if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      const text = message.params.args.map((arg) => arg.value ?? arg.description ?? '').join(' ');
      pageErrors.push(`[${activeStep}] console.error: ${text}`);
    } else if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
      const entry = message.params.entry;
      pageErrors.push(`[${activeStep}] log: ${entry.text} ${entry.url || ''}`.trim());
    }
  }

  send(method, params = {}) {
    return new Promise((resolveSend, rejectSend) => {
      const id = this.nextId++;
      this.pending.set(id, { resolve: resolveSend, reject: rejectSend, method });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    }
    return result.result.value;
  }

  async navigate(url, settleMs = 1000) {
    const loaded = new Promise((resolveLoad) => this.loadWaiters.push(resolveLoad));
    await this.send('Page.navigate', { url });
    await Promise.race([loaded, sleep(15000)]);
    await sleep(settleMs);
  }

  async reload(settleMs = 1000) {
    const loaded = new Promise((resolveLoad) => this.loadWaiters.push(resolveLoad));
    await this.send('Page.reload', { ignoreCache: true });
    await Promise.race([loaded, sleep(15000)]);
    await sleep(settleMs);
  }

  async waitFor(expression, timeoutMs = 15000, label = expression) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (await this.evaluate(expression)) return true;
      await sleep(200);
    }
    throw new Error(`timed out waiting for ${label}`);
  }

  async click(x, y) {
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none' });
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }

  async clickSelector(selector) {
    const point = await this.evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
    })()`);
    assert(point && point.w > 0 && point.h > 0, `control ${selector} is not rendered`);
    await this.click(point.x, point.y);
  }

  async pressKey(key, code, text) {
    await this.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text });
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code });
  }

  async close() {
    try { this.ws.close(); } catch { /* ignore */ }
    try { await fetch(`http://127.0.0.1:${this.port}/json/close/${this.targetId}`); } catch { /* ignore */ }
  }
}

const READ_CHARACTER = `(() => {
  const raw = localStorage.getItem('fpe.character.v1');
  const data = raw && window.RatCharacter ? window.RatCharacter.decode(raw) : null;
  return {
    hasCode: !!raw,
    accessory: data?.cfg?.accessory ?? null,
    fx: data?.fx ?? null,
    pal: data?.pal ?? null,
    look: data?.look ?? null,
    hashHasRat: location.hash.includes('#rat='),
    stageShader: document.querySelector('#stage')?.dataset.shader ?? null,
    bookCount: document.querySelector('#catalog-book-count')?.textContent?.trim() ?? null,
  };
})()`;

async function openR4TMaker(session, forkOrigin) {
  await session.navigate(`${forkOrigin}/apps/r4tmaker/`, 800);
  await session.waitFor("!!document.querySelector('#boot.hidden')", 15000, 'R4TMAKER boot');
  await sleep(600);
}

async function clickControl(session, id, expected) {
  // Compute the click point from the live UI3D control mesh, so this never
  // duplicates layout geometry and fails clearly if the control is covered.
  const point = await session.evaluate(`(async () => {
    const mod = await import('./src/main.js');
    return mod.ui3dControlPoint(${JSON.stringify(id)}, 1);
  })()`);
  await session.click(point.x, point.y);
  await sleep(450);
  const save = await session.evaluate(READ_CHARACTER);
  assert(save[id] === expected, `real click on ${id} control at (${point.x.toFixed(1)}, ${point.y.toFixed(1)}) did not select ${expected} (got ${save[id]})`);
  if (id === 'fx') assert(save.stageShader === expected, `FX click at (${point.x.toFixed(1)}, ${point.y.toFixed(1)}) did not update the stage shader to ${expected} (got ${save.stageShader})`);
  return { point, save };
}

async function main() {
  if (typeof WebSocket === 'undefined') {
    throw new Error(`Node 22+ is required for built-in WebSocket (found ${process.version})`);
  }
  const chromePath = findChrome();

  const forkServer = await startServer(['0', '.']);
  cleanups.push(() => forkServer.child.kill('SIGTERM'));

  const chrome = await launchChrome(chromePath);
  const session = await Session.connect(chrome.port);
  cleanups.push(() => session.close());
  await session.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  // 1. Hub.
  activeStep = 'hub';
  await session.navigate(`${forkServer.origin}/`, 1500);
  await session.waitFor("document.title === 'stay awake' && !!document.querySelector('#hi-scores')", 10000, 'hub title + hi-scores');
  const hub = await session.evaluate(`(() => {
    const el = document.querySelector('#hi-scores');
    const cs = el ? getComputedStyle(el) : null;
    const rect = el ? el.getBoundingClientRect() : null;
    return {
      title: document.title,
      hiScores: el?.innerText?.trim() || null,
      hasUnlocks: !!window.RatUnlocks,
      hiVisible: !!el && cs.display !== 'none' && cs.visibility !== 'hidden' && rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < innerHeight,
      hiRect: rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null,
    };
  })()`);
  assert(hub.title === 'stay awake', 'hub title mismatch');
  assert(hub.hasUnlocks, 'hub must load RatUnlocks');
  assert((hub.hiScores || '').startsWith('HI // '), `hub hi-scores strip missing: ${hub.hiScores}`);
  assert(hub.hiVisible, `hub hi-scores strip is not visible on screen: ${JSON.stringify(hub.hiRect)}`);
  console.log(`SMOKE OK: hub renders (${hub.hiScores})`);

  // 2. Seed only RIBBON BOW + PSX 32-BIT for the R4TMAKER edit-path test.
  activeStep = 'r4tmaker';
  await session.navigate(`${forkServer.origin}/`, 300);
  await session.evaluate(`localStorage.setItem('stayawake.rat-unlocks.v1', JSON.stringify({
    v: 1,
    unlocked: { 'accessory:bow': 1, 'shader:psx': 1 },
    peaks: {},
    updated: 1,
  }))`);
  await openR4TMaker(session, forkServer.origin);
  const initial = await session.evaluate(READ_CHARACTER);
  assert(initial.hasCode, 'R4TMAKER did not save the initial character');
  assert(initial.bookCount === '8/36', `expected catalog 8/36, got ${initial.bookCount}`);
  assert(initial.accessory === 'none' && initial.fx === 'clay', `expected starter none/clay, got ${initial.accessory}/${initial.fx}`);
  assert(initial.stageShader === 'clay', `expected stage clay, got ${initial.stageShader}`);

  await clickControl(session, 'accessory', 'bow');
  console.log('SMOKE OK: real click cycles accessory none -> bow');

  await clickControl(session, 'fx', 'psx');
  console.log('SMOKE OK: real click cycles FX clay -> psx');

  await session.reload(1000);
  await session.waitFor("!!document.querySelector('#boot.hidden')", 15000, 'R4TMAKER reload boot');
  await sleep(600);
  const afterReload = await session.evaluate(READ_CHARACTER);
  assert(afterReload.accessory === 'bow' && afterReload.fx === 'psx', `reload lost choices: ${afterReload.accessory}/${afterReload.fx}`);
  assert(afterReload.stageShader === 'psx', `reload lost stage shader: ${afterReload.stageShader}`);
  console.log('SMOKE OK: reload preserves accessory bow + FX psx');

  // 4. Locked cosmetics in a saved code get repaired to unlocked starters.
  await session.evaluate(`(() => {
    const raw = localStorage.getItem('fpe.character.v1');
    const data = window.RatCharacter.decode(raw);
    data.cfg.accessory = 'horns';
    data.fx = 'crt';
    data.pal = 'phosphor';
    localStorage.setItem('fpe.character.v1', window.RatCharacter.encode(data));
  })()`);
  await openR4TMaker(session, forkServer.origin);
  let repaired = null;
  const repairStart = Date.now();
  while (Date.now() - repairStart < 3000) {
    repaired = await session.evaluate(READ_CHARACTER);
    if (repaired.accessory === 'none' && repaired.fx === 'clay' && repaired.pal === 'mono') break;
    await sleep(200);
  }
  assert(repaired && repaired.accessory === 'none', `locked horns were not stripped: ${repaired?.accessory}`);
  assert(repaired.fx === 'clay', `locked fx crt was not repaired: ${repaired.fx}`);
  assert(repaired.pal === 'mono', `locked palette phosphor was not repaired: ${repaired.pal}`);
  assert(repaired.bookCount === '8/36', `catalog count changed after repair: ${repaired.bookCount}`);
  console.log('SMOKE OK: locked horns/crt/phosphor saved code repaired to none/clay/mono');

  // 5. CATALOG renders and moves focus to its close control; Escape closes it.
  await session.clickSelector('#btn-catalog');
  await sleep(350);
  const catalog = await session.evaluate(`(() => {
    const panel = document.querySelector('#catalog');
    return {
      ariaHidden: panel?.getAttribute('aria-hidden'),
      cards: document.querySelectorAll('#catalog-body .catalog-card').length,
      unlockedCards: document.querySelectorAll('#catalog-body .catalog-card.unlocked').length,
      count: document.querySelector('#catalog-count')?.textContent?.trim() ?? null,
      focusId: document.activeElement?.id ?? null,
      hasPhosphor: document.querySelector('#catalog-body')?.innerText?.includes('PHOSPHOR.GLOW') || false,
      hasCrt: document.querySelector('#catalog-body')?.innerText?.includes('CRT.CSS') || false,
    };
  })()`);
  assert(catalog.ariaHidden === 'false', 'CATALOG did not open');
  assert(catalog.cards === 36, `CATALOG should render 36 cards, got ${catalog.cards}`);
  assert(catalog.unlockedCards === 8, `CATALOG should show 8 unlocked cards, got ${catalog.unlockedCards}`);
  assert(catalog.count === '8/36', `CATALOG count mismatch: ${catalog.count}`);
  assert(catalog.focusId === 'catalog-close', `CATALOG focus must move to its close control, got ${catalog.focusId}`);
  assert(catalog.hasPhosphor && catalog.hasCrt, 'CATALOG labels must include PHOSPHOR.GLOW and CRT.CSS');
  await session.pressKey('Escape', 'Escape');
  await sleep(300);
  const closed = await session.evaluate("document.querySelector('#catalog')?.getAttribute('aria-hidden')");
  assert(closed === 'true', 'Escape did not close CATALOG');
  console.log('SMOKE OK: CATALOG renders 36 cards (8 unlocked) and focuses its close control');

  // 5b. Drawer keyboard/focus: open with i, search focused, Escape closes and
  // restores focus away from the hidden search input.
  activeStep = 'drawer';
  await session.pressKey('i', 'KeyI', 'i');
  await sleep(400);
  const drawerOpen = await session.evaluate(`(() => ({
    open: document.querySelector('#drawer')?.classList.contains('open') ?? false,
    focusId: document.activeElement?.id ?? null,
  }))()`);
  assert(drawerOpen.open, 'drawer did not open with i');
  assert(drawerOpen.focusId === 'prop-search', `drawer should focus prop search, got ${drawerOpen.focusId}`);
  await session.pressKey('Escape', 'Escape');
  await sleep(250);
  const drawerClosed = await session.evaluate(`(() => ({
    closed: !document.querySelector('#drawer')?.classList.contains('open'),
    ariaHidden: document.querySelector('#drawer')?.getAttribute('aria-hidden'),
    activeTag: document.activeElement?.tagName ?? null,
    activeId: document.activeElement?.id ?? null,
  }))()`);
  assert(drawerClosed.closed && drawerClosed.ariaHidden === 'true', 'Escape did not close the drawer while search had focus');
  assert(drawerClosed.activeTag !== 'INPUT', `closing drawer left focus on hidden input (${drawerClosed.activeId})`);
  console.log('SMOKE OK: drawer opens with search focus and Escape closes it without leaving hidden focus');

  // 6. RATRNG boots locked with the derived palette table and visible difficulty
  // strip; prism gear (seeded on reload) makes the palette pill visible, and a
  // real click selects/applies palette slot 1 (warm).
  activeStep = 'ratrng';
  await session.evaluate(`(() => {
    localStorage.setItem('ratrng_tut_done', '1');
    localStorage.removeItem('ratrng_5250_v13');
  })()`);
  await session.navigate(`${forkServer.origin}/apps/ratrng/`, 1200);
  await session.waitFor("!!document.querySelector('#v4-dur-strip')", 15000, 'RATRNG difficulty strip');
  const ratrng = await session.evaluate(`(() => {
    const strip = document.querySelector('#v4-dur-strip');
    const rect = strip?.getBoundingClientRect();
    const pill = document.querySelector('#palette-pill');
    return {
      stripVisible: !!strip && getComputedStyle(strip).display !== 'none' && !!rect && rect.width > 0 && rect.height > 0,
      stripText: strip?.innerText?.trim() || null,
      palettePill: pill?.textContent?.trim() || null,
      paletteCount: window.RatRngPalettes?.length ?? 0,
      hasUnlocks: !!window.RatUnlocks,
    };
  })()`);
  assert(ratrng.stripVisible && /45s|HARD/.test(ratrng.stripText || ''), `RATRNG difficulty strip missing: ${ratrng.stripText}`);
  assert(ratrng.paletteCount === 8, `RATRNG palette table should have 8 entries, got ${ratrng.paletteCount}`);
  assert((ratrng.palettePill || '').includes('MONO+RED'), `RATRNG palette pill mismatch: ${ratrng.palettePill}`);
  assert(ratrng.hasUnlocks, 'RATRNG must load RatUnlocks');
  console.log(`SMOKE OK: RATRNG boots with derived palettes (${ratrng.palettePill}) and visible difficulty strip`);

  const lockedPill = await session.evaluate(`(() => {
    const pill = document.querySelector('#palette-pill');
    const cs = pill ? getComputedStyle(pill) : null;
    const rect = pill ? pill.getBoundingClientRect() : null;
    return { hidden: !pill || cs.display === 'none' || cs.visibility === 'hidden' || !rect || rect.width === 0 || rect.height === 0 };
  })()`);
  assert(lockedPill.hidden, 'RATRNG palette pill must stay hidden before any palette tier is unlocked');

  await session.evaluate(`localStorage.setItem('ratrng_5250_v13', JSON.stringify({ gearLevels: { prism: 1 }, equippedGear: ['prism'] }))`);
  await session.reload(1000);
  await session.waitFor("!!document.querySelector('#v4-dur-strip')", 15000, 'RATRNG reload difficulty strip');
  await sleep(300);
  const unlockedPill = await session.evaluate(`(() => {
    const pill = document.querySelector('#palette-pill');
    const cs = pill ? getComputedStyle(pill) : null;
    const rect = pill ? pill.getBoundingClientRect() : null;
    return {
      text: pill?.textContent?.trim() ?? null,
      visible: !!pill && cs.display !== 'none' && cs.visibility !== 'hidden' && !!rect && rect.width > 0 && rect.height > 0,
      unlocked: pill?.classList?.contains('unlocked') === true,
    };
  })()`);
  assert(unlockedPill.visible && unlockedPill.unlocked, `RATRNG palette pill must render after prism unlocks a palette tier: ${JSON.stringify(unlockedPill)}`);
  assert(unlockedPill.text === ratrng.palettePill, `RATRNG palette pill text changed after reload: ${unlockedPill.text}`);

  const paletteBefore = unlockedPill.text;
  await session.clickSelector('#palette-pill');
  await sleep(500);
  const palette = await session.evaluate(`(() => {
    const warm = window.RatRngPalettes?.[1];
    const pill = document.querySelector('#palette-pill');
    const style = document.documentElement.style;
    const rgb = warm ? 'rgb(' + [1, 3, 5].map((i) => parseInt(warm.g.slice(i, i + 2), 16)).join(', ') + ')' : null;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem('ratrng_5250_v13') || 'null'); } catch (_) {}
    return {
      expectedName: warm?.name ?? null,
      warmGround: warm?.g ?? null,
      warmAccent: warm?.a ?? null,
      expectedBg: rgb,
      bodyBg: getComputedStyle(document.body).backgroundColor,
      pill: pill?.textContent?.trim() ?? null,
      ground: style.getPropertyValue('--ground').trim(),
      accent: style.getPropertyValue('--accent').trim(),
      savedPaletteIdx: saved?.paletteIdx ?? null,
    };
  })()`);
  assert(palette.pill === `[${palette.expectedName}]`, `RATRNG palette click did not select ${palette.expectedName}: pill ${palette.pill} (was ${paletteBefore})`);
  assert(palette.ground === palette.warmGround && palette.accent === palette.warmAccent, `RATRNG palette click did not apply warm theme: --ground=${palette.ground} --accent=${palette.accent}`);
  assert(palette.bodyBg === palette.expectedBg, `RATRNG palette click did not render warm ground colour: body=${palette.bodyBg} expected=${palette.expectedBg}`);
  assert(palette.savedPaletteIdx === 1, `RATRNG palette click did not persist paletteIdx=1 (got ${palette.savedPaletteIdx})`);
  console.log(`SMOKE OK: real click cycles RATRNG palette ${paletteBefore} -> ${palette.pill}`);

  // 7. ST0MP boots its atlas, title screen and canvas.
  activeStep = 'st0mp';
  await session.navigate(`${forkServer.origin}/apps/st0mp/`, 500);
  await session.waitFor('!!window.ST0MP', 20000, 'ST0MP boot');
  await sleep(800);
  const st0mp = await session.evaluate(`(() => {
    const c = document.getElementById('gl');
    const r = c ? c.getBoundingClientRect() : null;
    return {
      title: document.title,
      mode: window.ST0MP?.mode ?? null,
      atlasRooms: window.ST0MP?.atlas?.cityOrder?.length ?? 0,
      canvas: !!(r && r.width > 0 && r.height > 0),
      titleVisible: !document.getElementById('title-screen')?.classList.contains('hidden'),
    };
  })()`);
  assert(st0mp.title === 'ST0MP // SMASH SHIFT', `ST0MP title mismatch: ${st0mp.title}`);
  assert(st0mp.mode === 'TITLE' && st0mp.atlasRooms >= 20 && st0mp.canvas && st0mp.titleVisible, `ST0MP did not boot cleanly: ${JSON.stringify(st0mp)}`);
  console.log(`SMOKE OK: ST0MP boots (${st0mp.atlasRooms} cities) with title screen and canvas`);

  const filteredErrors = pageErrors.filter((message) => !/favicon\.ico/.test(message));
  assert(filteredErrors.length === 0, `page errors:\n${filteredErrors.join('\n')}`);
  console.log('SMOKE OK: zero page errors across hub, R4TMAKER, CATALOG, drawer, RATRNG and ST0MP');
}

let exitCode = 0;
try {
  await main();
} catch (err) {
  exitCode = 1;
  console.error(`SMOKE FAILED: ${err.message}`);
  const noise = pageErrors.filter((message) => !/favicon\.ico/.test(message));
  if (noise.length) console.error(`Captured page errors:\n${noise.join('\n')}`);
} finally {
  for (const cleanup of cleanups.reverse()) {
    try { await cleanup(); } catch { /* ignore */ }
  }
}
process.exit(exitCode);
