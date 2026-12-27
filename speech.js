// Formants (Hz), voiced gain, turbulence gain and center, burst length (ms).
export const phones = {
  A: [790, 1190, 2600],
  E: [455, 2020, 2650],
  I: [275, 2300, 3100],
  O: [490, 850, 2410],
  U: [320, 720, 2210],
  Ä: [640, 1770, 2590],
  Ö: [445, 1450, 2360],
  Ü: [295, 1680, 2170],
  M: [245, 1010, 2150, 0.84],
  N: [290, 1610, 2350, 0.78],
  NG: [310, 1980, 2700, 0.74],
  S: [350, 4100, 6800, 0, 1, 7100],
  SCH: [400, 2400, 3700, 0, 1, 3350],
  F: [410, 1250, 4400, 0, 0.8, 5100],
  CH: [320, 1900, 2800, 0, 0.78, 2400],
  Z: [300, 3800, 6000, 0.38, 0.9, 6300],
  V: [360, 1120, 3700, 0.56, 0.67, 4100],
  P: [400, 920, 2200, 0, 1, 1300, 44],
  T: [340, 1900, 4200, 0, 1, 5600, 28],
  K: [320, 1650, 2750, 0, 1, 2600, 53],
  B: [280, 850, 2050, 0.54, 0.87, 990, 36],
  D: [290, 1700, 2900, 0.5, 0.9, 3900, 26],
  G: [300, 1450, 2500, 0.52, 0.9, 2100, 42],
  R: [470, 1310, 1660, 0.86, 0.21, 1590],
  L: [365, 1110, 2860, 0.93],
  H: [630, 1450, 2450, 0, 0.7, 1550],
  J: [250, 2180, 2890, 0.8],
  TH: [390, 1450, 3400, 0, 0.63, 3800],
  DH: [350, 1520, 3240, 0.6, 0.51, 3650],
  W: [285, 650, 2100, 0.87],
  ZH: [360, 2270, 3800, 0.46, 0.86, 3100],
  AX: [510, 1490, 2500],
  ER: [485, 1320, 1540],
  IH: [390, 1980, 2650],
  AE: [720, 1740, 2470],
  AH: [650, 1170, 2330],
  UH: [440, 1020, 2250],
  AW: [590, 920, 2440],
  AU: [790, 1190, 2600],
  EI: [790, 1190, 2600],
  EU: [490, 850, 2410],
  EY: [455, 2020, 2650],
  OW: [490, 850, 2410],
}
export const glide = { AU: 'U', EI: 'I', EU: 'Ü', EY: 'I', OW: 'U' }
const vowel = /^(A|E|I|O|U|Ä|Ö|Ü|AU|EI|EU|AX|ER|IH|AE|AH|UH|AW|EY|OW)$/
const english = {
  HELLO: 'H AX L OW',
  WORLD: 'W ER L D',
  THE: 'DH AX',
  THIS: 'DH IH S',
  THAT: 'DH AE T',
  YOU: 'J U',
  LOVE: 'L AH V',
  MY: 'M EI',
  VOICE: 'V EU S',
  BEAST: 'B I S T',
  SING: 'S IH NG',
  SINGING: 'S IH NG IH NG',
  WE: 'W I',
  ARE: 'A R',
  I: 'EI',
  TO: 'T U',
  ONE: 'W AH N',
  TWO: 'T U',
  THREE: 'TH R I',
  EIGHT: 'EY T',
  NIGHT: 'N EI T',
  LIGHT: 'L EI T',
  MUSIC: 'M J U Z IH K',
  ROBOT: 'R OW B A T',
  IS: 'IH Z',
  GOOD: 'G UH D',
  MORNING: 'M AW R N IH NG',
}
const de = {
  SCH: 'SCH',
  TSCH: 'T SCH',
  DSCH: 'D ZH',
  CH: 'CH',
  NG: 'NG',
  NK: 'NG K',
  EI: 'EI',
  AI: 'EI',
  AU: 'AU',
  EU: 'EU',
  ÄU: 'EU',
  IE: 'I',
  QU: 'K V',
  PH: 'F',
  CK: 'K',
  W: 'V',
  V: 'F',
  Z: 'T S',
  C: 'K',
  X: 'K S',
  Y: 'Ü',
  SS: 'S',
  SP: 'SCH P',
  ST: 'SCH T',
}
const en = {
  TION: 'SCH AX N',
  TCH: 'T SCH',
  CH: 'T SCH',
  SH: 'SCH',
  TH: 'TH',
  NG: 'NG',
  EE: 'I',
  EA: 'I',
  OO: 'U',
  OU: 'AU',
  OW: 'OW',
  OY: 'EU',
  OI: 'EU',
  AI: 'EY',
  AY: 'EY',
  ER: 'ER',
  IR: 'ER',
  UR: 'ER',
  PH: 'F',
  QU: 'K W',
  CK: 'K',
  A: 'AE',
  E: 'Ä',
  I: 'IH',
  U: 'AH',
  O: 'O',
  Y: 'J',
  J: 'D ZH',
  C: 'K',
  X: 'K S',
}
function word(w, lang) {
  if (lang === 'EN' && Object.hasOwn(english, w)) return english[w].split(' ')
  const map = lang === 'EN' ? en : de,
    out = []
  if (lang === 'DE')
    w = w
      .replace(/([AEIOUÄÖÜ])H(?=[^AEIOUÄÖÜ]|$)/g, '$1')
      .replace(/^S(?=[AEIOUÄÖÜ])/, '§')
  if (lang === 'EN' && w.length > 3)
    w = w.replace(
      /([AIO])([^AEIOU])E$/,
      (_, a, c) => ({ A: '1', I: '2', O: '3' })[a] + c,
    )
  while (w) {
    const token = Object.keys(map).find((k) => w.startsWith(k)) || w[0]
    const code =
      map[token] || { '§': 'Z', 1: 'EY', 2: 'EI', 3: 'OW' }[token] || token
    for (const x of code.split(' '))
      if (Object.hasOwn(phones, x) && x !== out.at(-1)) out.push(x)
    w = w.slice(token.length)
  }
  return out
}
export function syllables(text, lang = 'DE') {
  const result = []
  for (const w of text.toUpperCase().match(/[A-ZÄÖÜß]+/g) || []) {
    const list = word(w, lang)
    let start = 0,
      last = -1
    list.forEach((x, i) => {
      if (!vowel.test(x)) return
      if (last >= 0) {
        const end = Math.max(last + 1, i - 1)
        result.push(list.slice(start, end).join(' '))
        start = end
      }
      last = i
    })
    if (list.length) result.push(list.slice(start).join(' '))
  }
  return result.slice(0, 64).map((x) => x.slice(0, 64).trim())
}
export function parse(s, lang = 'DE') {
  const parts = s.trim().toUpperCase().split(/\s+/)
  const list = parts.every((x) => Object.hasOwn(phones, x))
    ? parts
    : word(s.toUpperCase(), lang)
  if (!list.length) list.push('A')
  return {
    list,
    nucleus: Math.max(
      0,
      list.findIndex((x) => vowel.test(x)),
    ),
  }
}
export const modes = [
  'OFF',
  'ADSR',
  'NOTE',
  'RELEASE',
  'CLOCK',
  'HOLD',
  'MANTRA',
  'ROBOT',
]
export function speech(mode = 'ADSR') {
  return {
    mode,
    ph: ['O', 'O', 'O', 'M'],
    pitch: [0, 0, 0, 0],
    time: [0.11, 0.16, 0.68],
    smooth: 0.035,
    loop: true,
    coda: true,
    manual: 'AUTO',
    lang: 'DE',
    text: 'Hollarei du li öh',
    line: ['HO', 'LA', 'REI', 'DU', 'LI', 'ÖH'],
    repeat: 2,
    shift: 5,
    glitch: 0.25,
    spread: 6,
  }
}
export function checkSpeech(s) {
  const arr = (x, n, fn) => Array.isArray(x) && x.length === n && x.every(fn)
  const num = (x, min, max) => Number.isFinite(x) && x >= min && x <= max
  return (
    s &&
    modes.includes(s.mode) &&
    ['AUTO', 'CHEST', 'HEAD'].includes(s.manual) &&
    ['DE', 'EN'].includes(s.lang) &&
    typeof s.text === 'string' &&
    s.text.length <= 500 &&
    typeof s.loop === 'boolean' &&
    typeof s.coda === 'boolean' &&
    arr(s.ph, 4, (x) => typeof x === 'string' && Object.hasOwn(phones, x)) &&
    arr(s.pitch, 4, (x) => num(x, -24, 24)) &&
    arr(s.time, 3, (x) => num(x, 0.01, 6)) &&
    num(s.smooth, 0, 2) &&
    Array.isArray(s.line) &&
    s.line.length > 0 &&
    s.line.length <= 64 &&
    s.line.every((x) => typeof x === 'string' && x.length <= 64) &&
    Number.isInteger(s.repeat) &&
    num(s.repeat, 1, 8) &&
    num(s.shift, 0, 24) &&
    num(s.glitch, 0, 1) &&
    num(s.spread, 0, 40)
  )
}
