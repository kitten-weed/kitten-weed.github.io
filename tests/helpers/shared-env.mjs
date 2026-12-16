/*
 * Browser-like VM environment for the shared classic scripts.
 * Tests load the real shared files (not copies) into an isolated window.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const plain = (value) => JSON.parse(JSON.stringify(value));
export const SHARED_DIR = path.join(ROOT, '.', 'apps', 'shared');

export function createFakeDocument() {
  const created = [];
  const makeElement = (tagName) => {
    const el = {
      tagName: String(tagName).toUpperCase(),
      id: '',
      textContent: '',
      innerHTML: '',
      style: {
        values: {},
        setProperty(name, value) { this.values[name] = value; },
      },
      classList: {
        values: new Set(),
        add(...names) { for (const n of names) this.values.add(n); },
        remove(...names) { for (const n of names) this.values.delete(n); },
        contains(name) { return this.values.has(name); },
      },
      appendChild(child) { this.children.push(child); return child; },
      remove() { this.removed = true; },
      children: [],
      removed: false,
    };
    created.push(el);
    return el;
  };
  const head = makeElement('head');
  const body = makeElement('body');
  const doc = {
    head,
    body,
    createElement: makeElement,
    querySelector: () => null,
    querySelectorAll: () => [],
  };
  return { doc, created };
}

export function createEnv(options = {}) {
  const storage = new Map();
  for (const [key, value] of Object.entries(options.storage || {})) {
    storage.set(key, typeof value === 'string' ? value : JSON.stringify(value));
  }

  const listeners = new Map();
  const timers = [];
  const localStorage = {
    getItem(key) { return storage.has(String(key)) ? storage.get(String(key)) : null; },
    setItem(key, value) { storage.set(String(key), String(value)); },
    removeItem(key) { storage.delete(String(key)); },
    clear() { storage.clear(); },
    key(index) { return Array.from(storage.keys())[index] ?? null; },
    get length() { return storage.size; },
  };

  class FakeCustomEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  }

  const window = {
    localStorage,
    console,
    TextEncoder,
    TextDecoder,
    btoa,
    atob,
    CustomEvent: FakeCustomEvent,
    // Tests do not need real timers; announce() timers are captured but never fire.
    setTimeout(fn, ms) {
      timers.push({ fn, ms });
      return timers.length;
    },
    clearTimeout() {},
    requestAnimationFrame(fn) { fn(0); return 1; },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const arr = listeners.get(type) || [];
      const i = arr.indexOf(fn);
      if (i >= 0) arr.splice(i, 1);
    },
    dispatchEvent(event) {
      for (const fn of (listeners.get(event.type) || []).slice()) fn(event);
      return true;
    },
  };
  window.window = window;
  window.globalThis = window;

  if (options.document) {
    window.document = options.document;
    // Keep global `document` aligned with the sandbox window.
    window.window.document = options.document;
  }

  const context = vm.createContext(window);

  const load = (relativePath) => {
    const file = path.join(ROOT, relativePath);
    vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: relativePath });
  };

  if (options.unlocks !== false) {
    load('apps/shared/rat-unlocks.js');
  }
  if (options.character !== false) load('apps/shared/rat-character.js');

  return {
    window,
    context,
    storage,
    timers,
    load,
    getStored(key) { return storage.get(key) ?? null; },
    getStoredJSON(key) {
      const raw = storage.get(key);
      return raw == null ? null : JSON.parse(raw);
    },
    dispatchStorage(key, newValue) {
      window.dispatchEvent({ type: 'storage', key, newValue });
    },
  };
}
