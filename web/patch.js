export const ranges = {
  route: [0, 3, 1],
  fm: [0, 6],
  reed: [0, 1],
  air: [0, 1],
  vowel: [0, 4],
  focus: [0, 1],
  size: [0.6, 1.5],
  cutoff: [100, 18000, 10],
  res: [0, 12],
  rate: [0.1, 12],
  vibrato: [0, 100, 1],
  sweep: [0, 2],
  chorus: [0, 1],
  room: [0, 1],
  seq: [0, 1, 1],
  bpm: [40, 240, 1],
  jodel: [0, 1, 1],
  flip: [0.2, 9],
  head: [0, 1],
  jump: [0, 12, 1],
}
export const opRanges = {
  ratio: [0.25, 16],
  level: [0, 1],
  attack: [0, 4],
  decay: [0.01, 4],
  sustain: [0, 1],
  release: [0.01, 5],
}
const families = [
  'Vox',
  'Choir',
  'Cloud',
  'Bass',
  'Lead',
  'Pluck',
  'Yodel',
  'Motion',
]
const names = [
  'Alba Mira Echo Mohn Lyra Haut Eden Ariel Atem Nora Rune Iris Ufer Luna Moos Odem',
  'Kapelle Halo Tenor Eislicht Chorale Morgen Alto Crypt Glass Velvet Summit Silber Chapel Dawn Vesper Licht',
  'Nebel Föhn Drift Schnee Feder Dunst Regen Abend Orbit Haze Ocean Taiga Sand Veil Swell Frost',
  'Keller Kork Pulse Dub Erde Sub Holz Wachs Grind Zunge Lava Bubble Kante Noir Druck Rauch',
  'Signal Cobra Glide Welle Flute Neon Neonlicht Funk Draht Seide Brass Rohr Pfeil Siren Zip Quarz',
  'Tropfen Pearl Tick Mallet Bambus Kamm Harp Klick Stone Dust Tine Kalimba Clock Rain Pick Spring',
  'Alm Echo Grat Gipfel Tal Berg Enzian Ruf Senner Firn Weide Gletscher Horn Fels Wand Pass',
  'Cipher Orbit Plasma Robot Vapor Morse Flux Drone Code Shards Laser Steam Tide Circuit Warp Static',
]
const settings = [
  // reed, FM, focus, attack, sustain, release, cutoff, room
  [0.85, 0.38, 0.92, 0.05, 0.8, 0.25, 8100, 0.18],
  [0.77, 0.6, 0.82, 0.34, 0.9, 1.4, 6300, 0.5],
  [0.48, 0.8, 0.55, 0.72, 0.84, 2, 4400, 0.65],
  [0.42, 1.5, 0.19, 0.002, 0.68, 0.12, 1200, 0.03],
  [0.36, 1.8, 0.34, 0.015, 0.78, 0.26, 5700, 0.17],
  [0.24, 2.1, 0.23, 0, 0.03, 0.35, 8900, 0.23],
  [0.73, 0.54, 0.88, 0.04, 0.89, 0.23, 7100, 0.3],
  [0.58, 2, 0.7, 0.12, 0.65, 0.82, 9900, 0.43],
]
export function sound(i, random = false, chaos = false) {
  const f = i >> 4,
    k = i % 16
  let seed = i + 183
  const r = () =>
    random
      ? Math.random()
      : (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const [reed, fm, focus, a, s, release, cut] = settings[f]
  const p = {
    version: 1,
    name: random
      ? chaos
        ? 'Chaos'
        : 'Wild ' + families[f]
      : families[f] + ' / ' + names[f].split(' ')[k],
    route: k % 4,
    reed,
    fm: fm * (0.45 + r()),
    focus,
    air: 0.08 + r() * (f === 7 ? 0.9 : 0.3),
    vowel: k % 5,
    size: 0.78 + r() * 0.48,
    cutoff: Math.round(cut * (0.54 + r() * 0.91)),
    res: r() * 4,
    rate: 3 + r() * 4,
    vibrato: f === 3 ? 0 : Math.round(r() * 17),
    sweep: r() * (f === 2 ? 1.4 : 0.22),
    room: settings[f][7],
    chorus: f === 1 || f === 2 ? 0.75 : r() * 0.32,
    seq: +(f === 7),
    bpm: 70 + Math.floor(r() * 115),
    steps: Array.from({ length: 8 }, () => Math.floor(r() * 5)),
    jodel: +(f === 6),
    flip: 1.6 + r() * 3,
    head: 0.45 + r() * 0.54,
    jump: [5, 7, 9, 12][k % 4],
  }
  p.ops = Array.from({ length: 16 }, (_, j) => {
    const noise = j >= 8,
      carrier = j % [2, 4, 8, 1][p.route] === 0
    return {
      ratio: noise
        ? 1 + (j - 8) * 1.95
        : j === 0
          ? f === 3
            ? 0.5
            : 1
          : carrier
            ? [1, 1.01, 2, 0.5][((k + j / 2) | 0) % 4]
            : [1, 2, 3, 4, 5, 7][Math.floor(r() * (f === 7 ? 6 : 4))],
      level: j === 0 ? 1 : noise ? 0.12 + r() * 0.45 : 0.13 + r() * 0.47,
      attack: noise ? r() * 0.035 : a * (0.64 + r()),
      decay: 0.08 + r() * (f === 5 ? 1.1 : 0.6),
      sustain: noise ? r() * 0.17 : carrier ? s : s * r(),
      release: noise ? 0.08 : release * (0.65 + r() * 0.9),
    }
  })
  if (chaos) {
    for (const [key, [lo, hi, step]] of Object.entries(ranges))
      p[key] =
        step === 1 ? Math.floor(lo + r() * (hi - lo + 1)) : lo + r() * (hi - lo)
    for (const op of p.ops)
      for (const [key, [lo, hi]] of Object.entries(opRanges))
        op[key] = lo + r() ** (key === 'attack' ? 5 : 1) * (hi - lo)
    p.ops[0].attack *= 0.1
    p.ops[0].level = 0.88
  }
  return p
}
export const factory = Array.from({ length: 128 }, (_, i) => sound(i))
export function valid(p) {
  const check = (o, defs) =>
    o &&
    Object.entries(defs).every(
      ([k, [l, h, s]]) =>
        Number.isFinite(o[k]) &&
        o[k] >= l &&
        o[k] <= h &&
        (s !== 1 || Number.isInteger(o[k])),
    )
  return (
    p?.version === 1 &&
    typeof p.name === 'string' &&
    p.name.length <= 64 &&
    check(p, ranges) &&
    Array.isArray(p.steps) &&
    p.steps.length === 8 &&
    p.steps.every((x) => Number.isInteger(x) && x >= 0 && x <= 4) &&
    Array.isArray(p.ops) &&
    p.ops.length === 16 &&
    p.ops.every((o) => check(o, opRanges))
  )
}
