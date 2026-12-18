/*
 * ST0MP mutations, perks and stat math.
 * Mutations are offered at each GROWTH level: one of three cards.
 * Every mutation has 5 levels. Maxed mutations leave the offer pool.
 */
export const MUTATIONS = [
  { id: 'iron-stomp', name: 'IRON STOMP', tag: 'STOMP', max: 5, glyph: '▼', desc: 'STOMP radius +0.24 and STOMP damage +14%.', }
  , { id: 'shockwave', name: 'SHOCKWAVE', tag: 'STOMP', max: 5, glyph: '◎', desc: 'Each STOMP sends a second ring that hits threats for +20% damage.' }
  , { id: 'city-breaker', name: 'CITY BREAKER', tag: 'CITY', max: 5, glyph: '▦', desc: 'Blocks take +20% damage from every ability.' }
  , { id: 'long-tail', name: 'LONG TAIL', tag: 'SWEEP', max: 5, glyph: '↭', desc: 'SWEEP radius +0.45 and SWEEP damage +18%.' }
  , { id: 'air-swat', name: 'AIR SWAT', tag: 'SWEEP', max: 5, glyph: '⇡', desc: 'SWEEP reaches high aircraft and deals +12% damage.' }
  , { id: 'spin-cycle', name: 'SPIN CYCLE', tag: 'SWEEP', max: 5, glyph: '⟳', desc: 'SWEEP cooldown -15%.' }
  , { id: 'louder-roar', name: 'LOUDER ROAR', tag: 'ROAR', max: 5, glyph: '◉', desc: 'ROAR radius +0.8 and stun +0.4s.' }
  , { id: 'bass-drop', name: 'BASS DROP', tag: 'ROAR', max: 5, glyph: '♒', desc: 'ROAR stun +0.8s and breaks enemy shells.' }
  , { id: 'glass-shatter', name: 'GLASS SHATTER', tag: 'ROAR', max: 5, glyph: '✧', desc: 'ROAR deals +10 damage to blocks.' }
  , { id: 'thick-hide', name: 'THICK HIDE', tag: 'BODY', max: 5, glyph: '◈', desc: 'Max FUR +1. Heal 1 FUR now.' }
  , { id: 'snack-gut', name: 'SNACK GUT', tag: 'BODY', max: 5, glyph: '◒', desc: 'Snacks heal +1 FUR.' }
  , { id: 'magnet-gut', name: 'MAGNET GUT', tag: 'BODY', max: 5, glyph: '⌾', desc: 'Pickup magnet range +40%.' }
  , { id: 'second-wind', name: 'SECOND WIND', tag: 'BODY', max: 5, glyph: '✚', desc: 'Once per city, survive a hit at 2 FUR. Higher levels heal +1.' }
  , { id: 'blood-rush', name: 'BLOOD RUSH', tag: 'HARVEST', max: 5, glyph: '◆', desc: 'Civilians and cars drop +25% BLOOD.' }
  , { id: 'brain-freeze', name: 'BRAIN FREEZE', tag: 'HARVEST', max: 5, glyph: '■', desc: 'Blocks and hardware drop +30% BRAIN.' }
  , { id: 'quick-paws', name: 'QUICK PAWS', tag: 'BODY', max: 5, glyph: '»', desc: 'Move speed +12%.' }
  , { id: 'rampage-king', name: 'RAMPAGE KING', tag: 'RAMPAGE', max: 5, glyph: '↯', desc: 'RAMPAGE lasts +2 seconds.' }
  , { id: 'wrecking-ball', name: 'WRECKING BALL', tag: 'RAMPAGE', max: 5, glyph: '✹', desc: 'RAMPAGE fills +25% faster.' },
];

export const PERKS = [
  { id: 'thick-skin', name: 'THICK SKIN', cost: 150, desc: '+1 starting FUR in every city.' },
  { id: 'heavy-soles', name: 'HEAVY SOLES', cost: 200, desc: 'STOMP radius +0.25 and damage +8%.' },
  { id: 'long-tail', name: 'LONG TAIL', cost: 200, desc: 'SWEEP radius +0.35.' },
  { id: 'snack-run', name: 'SNACK RUN', cost: 180, desc: 'Every snack heals +1 extra FUR.' },
  { id: 'brain-trust', name: 'BRAIN TRUST', cost: 160, desc: '+15% BRAIN from blocks and hardware.' },
  { id: 'rampage-rig', name: 'RAMPAGE RIG', cost: 220, desc: 'RAMPAGE fills 15% faster.' },
  { id: 'magnet-paws', name: 'MAGNET PAWS', cost: 140, desc: 'Pickup magnet range +25%.' },
  { id: 'quick-start', name: 'QUICK START', cost: 350, desc: 'Begin each city with one random mutation.' },
];

export function mutationById(id) {
  return MUTATIONS.find((m) => m.id === id) || null;
}

export function growthNeeded(level) {
  return 5 + (Math.max(1, level) - 1) * 4;
}

export function computeStats(mutations = {}, perks = [], rampage = false) {
  const lv = (id) => Math.max(0, mutations[id] || 0);
  const hasPerk = (id) => perks.includes(id);
  const ramp = rampage ? 1 : 0;
  const stats = {
    maxFur: 10 + lv('thick-hide') + (hasPerk('thick-skin') ? 1 : 0),
    stompRadius: 3.1 + lv('iron-stomp') * 0.24 + (hasPerk('heavy-soles') ? 0.25 : 0),
    stompDmg: 44 * (1 + 0.14 * lv('iron-stomp') + (hasPerk('heavy-soles') ? 0.08 : 0)) * (ramp ? 2 : 1),
    stompCd: 1.2,
    sweepRadius: 4.4 + lv('long-tail') * 0.45 + (hasPerk('long-tail') ? 0.35 : 0),
    sweepDmg: 46 * (1 + 0.18 * lv('long-tail') + 0.12 * lv('air-swat')) * (ramp ? 2 : 1),
    sweepCd: 3.0 * Math.pow(0.85, lv('spin-cycle')),
    sweepAirHeight: 3.4 + lv('air-swat') * 0.95,
    roarRadius: 6.4 + lv('louder-roar') * 0.8,
    roarCd: 14,
    roarStun: 3 + lv('louder-roar') * 0.4 + lv('bass-drop') * 0.8,
    roarBlockDmg: 12 + lv('glass-shatter') * 10,
    speed: 5.6 * (1 + 0.12 * lv('quick-paws')) * (ramp ? 1.35 : 1),
    blockDmg: 1 + 0.2 * lv('city-breaker'),
    bloodMult: 1 + 0.25 * lv('blood-rush'),
    brainMult: 1 + 0.3 * lv('brain-freeze') + (hasPerk('brain-trust') ? 0.15 : 0),
    snackHeal: 1 + lv('snack-gut') + (hasPerk('snack-run') ? 1 : 0),
    magnet: 3.2 * (1 + 0.4 * lv('magnet-gut') + (hasPerk('magnet-paws') ? 0.25 : 0)),
    rampageDuration: 8 + 2 * lv('rampage-king'),
    rampageFill: 1 + 0.25 * lv('wrecking-ball') + (hasPerk('rampage-rig') ? 0.15 : 0),
    shockwave: lv('shockwave'),
    secondWind: lv('second-wind'),
    rampage,
  };
  return stats;
}

export function rollDraft(mutations = {}, count = 3, rng = Math.random) {
  const pool = MUTATIONS.filter((m) => (mutations[m.id] || 0) < m.max);
  const picked = [];
  const bag = pool.slice();
  while (picked.length < count && bag.length) {
    const i = Math.floor(rng() * bag.length);
    picked.push(bag.splice(i, 1)[0]);
  }
  return picked;
}

export function rerollCost(rerolls) {
  return rerolls <= 0 ? 10 : rerolls === 1 ? 15 : 20;
}
