/*
 * F4LL high-score save adapter.
 * Storage key and JSON shape ({ score, speed }) are shared with RatUnlocks,
 * which reads 'fall_glitch_v9_best' directly on boot. Never rename this key.
 * Best values are high-water marks: saveBest() only raises them.
 */
import { STORAGE_KEY } from './config.js';

export function loadBest() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        score: Number(parsed.score) || 0,
        speed: Number(parsed.speed) || 0
      };
    }
  } catch (_) {}
  return { score: 0, speed: 0 };
}

export function saveBest(score, speed) {
  try {
    const cur = loadBest();
    const next = {
      score: Math.max(cur.score, Math.floor(score)),
      speed: Math.max(cur.speed, Math.floor(speed))
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch (_) {
    return { score: Math.floor(score), speed: Math.floor(speed) };
  }
}
