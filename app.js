import { speech, phones, syllables } from './speech.js'
import { factory, sound, ranges, opRanges, valid } from './patch.js?v=alpine1'
import {
  audio,
  update,
  message,
  scope,
  volume,
  record,
} from './audio.js?v=alpine1'
const $ = (s) => document.querySelector(s),
  el = (tag, parent, text) => {
    const a = document.createElement(tag)
    parent.append(a)
    if (text != null) a.textContent = text
    return a
  }
const status = (t) => ($('output').textContent = t)
const letters = 'AEIOU',
  panel = $('#panel'),
  preset = $('#preset'),
  keys = $('#keys')
let p = structuredClone(factory[0]),
  index = 0,
  tab = 0,
  op = 0,
  base = 48,
  learning = false,
  target = '',
  recording = false,
  step = 0
let users = [],
  mapping = {}
try {
  users = JSON.parse(localStorage.beastBank || '[]').filter(valid)
  mapping = JSON.parse(localStorage.beastMap || '{}')
} catch {}
const undo = [],
  held = new Map()
function remember() {
  undo.push([structuredClone(p), index])
  if (undo.length > 30) undo.shift()
}
function bank() {
  preset.replaceChildren()
  factory
    .concat(users)
    .forEach((x, i) => (el('option', preset, i + 1 + ' · ' + x.name).value = i))
}
function display() {
  $('#name').textContent = p.name
  $('#bank').textContent =
    index < 0
      ? 'EDIT'
      : (index < factory.length ? 'FACTORY ' : 'USER ') +
        String(index + 1).padStart(3, '0')
  preset.selectedIndex = index
  $('#letter').textContent = speechOn()
    ? (['ADSR', 'MANTRA'].includes(p.speech.mode)
        ? p.speech.ph[2]
        : p.speech.line[step] || ''
      )
        .replaceAll(' ', '')
        .slice(0, 4)
    : letters[p.seq ? p.steps[step % 8] : Math.round(p.vowel)]
}
function apply(x, i = -1) {
  p = structuredClone(x)
  step = 0
  message('reset')
  index = i
  update(p)
  display()
  draw()
}
function select(i) {
  remember()
  i = (i + preset.length) % preset.length
  apply(factory.concat(users)[i], i)
}
preset.onchange = () => select(+preset.value)
$('#prev').onclick = () => select(index < 0 ? 0 : index - 1)
$('#next').onclick = () => select(index + 1)
for (const id of ['dice', 'chaos'])
  $('#' + id).onclick = () => {
    remember()
    apply(sound(Math.floor(Math.random() * 128), true, id === 'chaos'))
  }
$('#undo').onclick = () => {
  if (undo.length) apply(...undo.pop())
}
$('#save').onclick = () => {
  const name = prompt('Preset-Name', p.name)?.trim().slice(0, 64)
  if (!name) return
  const copy = structuredClone({ ...p, name })
  try {
    localStorage.beastBank = JSON.stringify([...users, copy])
  } catch {
    return status('Speicher voll · Export nutzen')
  }
  users.push(copy)
  bank()
  apply(copy, factory.length - 1 + users.length)
}
function download(blob, name) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
$('#export').onclick = () =>
  download(
    new Blob([JSON.stringify(p)], { type: 'application/json' }),
    'beast.json',
  )
$('#load').onclick = () => $('#file').click()
$('#file').onchange = async (e) => {
  const file = e.target.files[0]
  if (!file) return
  try {
    if (file.size > 65536) throw Error()
    const x = JSON.parse(await file.text())
    if (!valid(x)) throw Error()
    remember()
    apply(x)
    status('Import OK · SAVE zum Speichern')
  } catch {
    status('Ungültiges Preset')
  }
  e.target.value = ''
}
const labels = {
  fm: 'FM Index',
  reed: 'Glottis',
  size: 'Vocal tract',
  focus: 'Formant',
  air: 'Breath',
  cutoff: 'Cutoff Hz',
  res: 'Resonance',
  rate: 'LFO Hz',
  vibrato: 'Pitch ct',
  sweep: 'Vowel LFO',
  room: 'Reverb',
  flip: 'Switch Hz',
  jump: 'Interval st',
  head: 'Head mix',
  ratio: 'Ratio',
  bpm: 'Tempo BPM',
}
const vocalCC = {
  'Morph s': ['smooth', 0, 2],
  'Release s': ['time.2', 0.01, 6],
  'Attack s': ['time.0', 0.01, 6],
  'Decay s': ['time.1', 0.01, 6],
  'Chor ct': ['spread', 0, 40, 1],
  Stottern: ['repeat', 1, 8, 1],
  Glitch: ['glitch', 0, 1],
  'Sprung st': ['shift', 0, 24, 1],
}
for (const [i, name] of [...'ADSR'].entries())
  vocalCC[name + ' ± st'] = ['pitch.' + i, -24, 24, 1]
function param(path) {
  if (path.startsWith('@')) {
    const [field, ...bounds] = vocalCC[path.slice(1)]
    const [key, index] = field.split('.')
    return index == null
      ? [p.speech, key, bounds]
      : [p.speech[key], index, bounds]
  }
  const [key, id] = path.split(':')
  return [
    id == null ? p : p.ops[id],
    key,
    (id == null ? ranges : opRanges)[key],
  ]
}
function change(path, value) {
  const [obj, key] = param(path)
  obj[key] = value
  index = -1
  display()
  update(p)
}
function controls(list, suffix = '') {
  const grid = el('div', panel)
  grid.className = 'grid'
  for (const key of list.split(' ')) {
    const path = key + suffix,
      [obj, , [min, max, inc]] = param(path)
    const label = el(
      'label',
      grid,
      (suffix && op >= 8 && key === 'ratio'
        ? 'Band ×460 Hz'
        : labels[key] || key
      ).toUpperCase(),
    )
    label.className = 'control'
    const val = el('span', label, obj[key].toFixed(inc ? 0 : 2))
    const input = el('input', label)
    Object.assign(input, {
      type: 'range',
      min,
      max,
      step: inc || 0.001,
      value: obj[key],
    })
    input.dataset.path = path
    input.onpointerdown = () => {
      remember()
      if (learning) {
        target = path
        status('CC senden · ' + path)
      }
    }
    input.oninput = () => {
      val.textContent = (+input.value).toFixed(inc ? 0 : 2)
      change(path, +input.value)
    }
  }
}
function row() {
  const a = el('div', panel)
  a.className = 'line'
  return a
}
function button(parent, label, active, fn) {
  const b = el('button', parent, label)
  b.classList.toggle('active', active)
  b.onclick = fn
  return b
}
function toggle(parent, key, label) {
  button(parent, label + ' ' + (p[key] ? 'ON' : 'OFF'), p[key], () => {
    remember()
    change(key, 1 - p[key])
    draw()
  })
}
let expert = false,
  lesson = 0
function speechOn() {
  return p.speech && p.speech.mode !== 'OFF'
}
function edit(fn, redraw = true) {
  remember()
  p.speech ??= speech('OFF')
  fn(p.speech)
  if (speechOn()) p.seq = 0
  change('speech', p.speech)
  if (redraw) draw()
}
function choose(parent, title, values, current, fn) {
  const label = el('label', parent, title)
  label.className = 'choice'
  const select = el('select', label)
  select.setAttribute('aria-label', title)
  for (const x of values) el('option', select, x).value = x
  select.value = current
  select.onchange = () => fn(select.value)
  return select
}
function range(parent, title, value, min, max, step, set) {
  const label = el('label', parent, title)
  label.className = 'control'
  const val = el('span', label, value)
  const input = el('input', label)
  Object.assign(input, { type: 'range', min, max, step, value })
  input.setAttribute('aria-label', title)
  input.dataset.path = '@' + title
  input.onpointerdown = () => {
    remember()
    if (learning) {
      target = input.dataset.path
      status('CC senden · ' + title)
    }
  }
  input.oninput = () => {
    val.textContent = input.value
    set(+input.value)
    change('speech', p.speech)
  }
}
function articulation(s) {
  const r = row()
  choose(
    r,
    'Stimme',
    ['OFF', 'ADSR', 'MANTRA'],
    ['ADSR', 'MANTRA'].includes(s.mode) ? s.mode : 'OFF',
    (m) => edit((x) => (x.mode = m)),
  )
  const keys = Object.keys(phones)
  choose(r, 'Start', keys, s.ph[0], (x) =>
    edit((t) => {
      t.ph = [x, x, x, t.ph[3]]
      if (t.mode !== 'MANTRA') t.mode = 'ADSR'
    }),
  )
  choose(r, 'Auslaut', keys, s.ph[3], (x) =>
    edit((t) => {
      t.ph[3] = x
      if (t.mode !== 'MANTRA') t.mode = 'ADSR'
    }),
  )
  if (!['ADSR', 'MANTRA'].includes(s.mode)) {
    el(
      'p',
      panel,
      'Start hält den Laut bis zum Loslassen. Für vier getrennte Phasen ADSR wählen.',
    )
    return
  }
  const mantra = s.mode === 'MANTRA'
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  panel.append(svg)
  svg.setAttribute('viewBox', '0 0 600 100')
  svg.setAttribute('aria-label', 'Phonemübergänge in Sekunden')
  function chart() {
    const a = 20 + Math.sqrt(s.time[0] / 6) * 145,
      d = a + 20 + Math.sqrt(s.time[1] / 6) * 145,
      end = 415 + Math.sqrt(s.time[2] / 6) * 165
    const pts = mantra
      ? [
          [390, 34, 2],
          [end, 88, 3],
        ]
      : [
          [a, 13, 0],
          [d, 41, 1],
          [390, 41, 2],
          [end, 88, 3],
        ]
    svg.innerHTML =
      '<path d="M 4 88 ' +
      pts.map(([x, y]) => 'L ' + x + ' ' + y).join(' ') +
      ' V96 H4Z"/><path class="up" d="M390 2V96"/>' +
      pts
        .map(
          ([x, y, i]) =>
            '<circle cx="' +
            x +
            '" cy="' +
            y +
            '" r="9" data-handle="' +
            i +
            '"/><text x="' +
            x +
            '" y="' +
            (y < 30 ? 49 : y - 16) +
            '">' +
            s.ph[i] +
            '</text>',
        )
        .join('')
  }
  chart()
  let drag
  svg.onpointerdown = (e) => {
    const x = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.getScreenCTM().inverse(),
    ).x
    drag =
      x >= 390
        ? 2
        : mantra
          ? null
          : x <= 30 + Math.sqrt(s.time[0] / 6) * 145
            ? 0
            : 1
    if (drag == null) return
    remember()
    svg.setPointerCapture(e.pointerId)
  }
  svg.onpointermove = (e) => {
    if (drag == null) return
    const x = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.getScreenCTM().inverse(),
    ).x
    const left = [20, 40 + Math.sqrt(s.time[0] / 6) * 145, 415][drag]
    s.time[drag] = Math.min(
      6,
      Math.max(
        0.01,
        Math.round(
          600 * (Math.max(0, x - left) / (drag === 2 ? 165 : 145)) ** 2,
        ) / 100,
      ),
    )
    change('speech', s)
    chart()
    status(['Attack', 'Decay', 'Release'][drag] + ' ' + s.time[drag] + ' s')
  }
  svg.onlostpointercapture = () => {
    drag = null
    draw()
  }
  const g = el('div', panel)
  g.className = 'grid'
  range(g, 'Morph s', s.smooth, 0, 2, 0.005, (v) => (s.smooth = v))
  range(g, 'Release s', s.time[2], 0.01, 6, 0.01, (v) => {
    s.time[2] = v
    chart()
  })
  range(g, 'Chor ct', s.spread, 0, 40, 1, (v) => (s.spread = v))
  if (!mantra)
    button(g, expert ? '− Phasen' : '+ Phasen', expert, () => {
      expert = !expert
      draw()
    })
  if (expert && !mantra) {
    const q = row()
    ;['Attack', 'Decay', 'Sustain', 'Release'].forEach((label, i) =>
      choose(q, label, keys, s.ph[i], (v) => edit((t) => (t.ph[i] = v))),
    )
    const grid = el('div', panel)
    grid.className = 'grid'
    s.pitch.forEach((v, i) =>
      range(grid, 'ADSR'[i] + ' ± st', v, -24, 24, 1, (n) => (s.pitch[i] = n)),
    )
    for (const i of [0, 1])
      range(grid, i ? 'Decay s' : 'Attack s', s.time[i], 0.01, 6, 0.01, (v) => {
        s.time[i] = v
        chart()
      })
  }
}
function sequence(s) {
  const r = row()
  const active = ['NOTE', 'RELEASE', 'CLOCK', 'HOLD', 'ROBOT'].includes(s.mode)
  choose(
    r,
    'Modus',
    ['OFF', 'NOTE', 'RELEASE', 'CLOCK', 'HOLD', 'ROBOT', 'VOWEL'],
    active ? s.mode : p.seq ? 'VOWEL' : 'OFF',
    (v) => {
      edit((t) => {
        t.mode = v === 'VOWEL' ? 'OFF' : v
        p.seq = +(v === 'VOWEL')
      })
    },
  )
  if (p.seq) {
    const q = row()
    p.steps.forEach((v, i) => {
      const b = button(q, letters[v], step === i, () => {
        remember()
        p.steps[i] = (v + 1) % 5
        change('steps', p.steps)
        draw()
      })
      b.dataset.step = i
    })
    controls('bpm sweep rate focus')
    return
  }
  choose(r, 'Sprache', ['DE', 'EN'], s.lang, (v) => edit((t) => (t.lang = v)))
  const text = el('input', r)
  text.type = 'text'
  text.setAttribute('aria-label', 'Liedtext')
  text.value = s.text
  text.maxLength = 500
  text.onfocus = remember
  text.oninput = () => {
    p.speech ??= s
    s.text = text.value
    change('speech', s)
  }
  const convert = () => {
    const line = syllables(text.value, s.lang)
    if (!line.length) return status('Bitte Text eingeben')
    edit((t) => {
      t.line = line
      t.text = text.value
      if (!active) t.mode = 'NOTE'
    })
    message('reset')
  }
  text.onkeydown = (e) => {
    if (e.key === 'Enter') convert()
  }
  button(r, '→ Silben', false, convert)
  const line = row()
  line.classList.add('lyrics')
  s.line.forEach((value, i) => {
    const input = el('input', line)
    input.type = 'text'
    input.maxLength = 64
    input.value = value
    input.dataset.step = i
    input.setAttribute('aria-label', 'Silbe ' + (i + 1))
    input.classList.toggle('playing', active && i === step)
    input.onfocus = remember
    input.oninput = () => {
      p.speech ??= s
      s.line[i] = input.value
      if (!active) {
        s.mode = 'NOTE'
        r.querySelector('select').value = 'NOTE'
      }
      change('speech', s)
    }
  })
  button(line, '+', false, () =>
    edit((t) => {
      if (t.line.length < 64) t.line.push('A')
      if (!active) t.mode = 'NOTE'
    }),
  )
  button(line, '−', false, () =>
    edit((t) => {
      if (t.line.length > 1) t.line.pop()
    }),
  )
  const options = row()
  button(options, 'Loop', s.loop, () => edit((t) => (t.loop = !t.loop)))
  if (s.mode !== 'HOLD')
    button(options, 'Auslaut bei Note Off', s.coda, () =>
      edit((t) => (t.coda = !t.coda)),
    )
  button(options, '↤ Anfang', false, () => {
    message('reset')
    step = 0
    display()
    draw()
  })
  if (active) {
    if (s.mode === 'CLOCK' || s.mode === 'ROBOT') controls('bpm')
    const grid = el('div', panel)
    grid.className = 'grid'
    if (s.mode === 'ROBOT') {
      range(grid, 'Stottern', s.repeat, 1, 8, 1, (v) => (s.repeat = v))
      range(grid, 'Glitch', s.glitch, 0, 1, 0.01, (v) => (s.glitch = v))
      range(grid, 'Sprung st', s.shift, 0, 24, 1, (v) => (s.shift = v))
    } else range(grid, 'Morph s', s.smooth, 0, 2, 0.005, (v) => (s.smooth = v))
    range(grid, 'Release s', s.time[2], 0.01, 6, 0.01, (v) => (s.time[2] = v))
  }
  el(
    'small',
    panel,
    {
      NOTE: 'Anschlag → nächste Silbe',
      RELEASE: 'Letzte Taste loslassen → nächste Silbe',
      HOLD: 'Vokal halten · Auslaut beim Loslassen',
      CLOCK: 'Eine Silbe je Achtel',
      ROBOT: 'Wiederholungen je Achtel',
    }[s.mode] || 'Ein Feld pro Silbe · HO oder H O · bis 64 Schritte',
  )
}
function yodel(s) {
  const r = row()
  toggle(r, 'jodel', 'JODEL')
  for (const [v, label] of [
    ['AUTO', 'Auto'],
    ['CHEST', 'Brust'],
    ['HEAD', 'Kopf'],
  ])
    button(r, label, s.manual === v, () =>
      edit((t) => {
        t.manual = v
        p.jodel = 1
      }),
    )
  controls('flip head jump reed')
  const q = row()
  button(q, 'HO LA REI DU LI ÖH', false, () =>
    edit((t) => {
      t.line = ['HO', 'LA', 'REI', 'DU', 'LI', 'ÖH']
      t.text = t.line.join(' ')
      t.mode = 'NOTE'
      p.jodel = 1
    }),
  )
  button(q, 'HO LA REI DU DO DL DU', false, () =>
    edit((t) => {
      t.line = ['HO', 'LA', 'REI', 'DU', 'DO', 'DL', 'DU']
      t.text = t.line.join(' ')
      t.mode = 'NOTE'
      p.jodel = 1
    }),
  )
  button(q, 'Silben bearbeiten →', false, () => {
    tab = 2
    draw()
  })
}

function draw() {
  panel.replaceChildren()
  $('nav').replaceChildren()
  ;[
    'VOICE',
    'OPERATORS',
    'SEQUENCE',
    'JODEL',
    'FX / LFO',
    'PHONES',
    'TEACHER',
  ].forEach((label, i) =>
    button($('nav'), label, tab === i, () => {
      tab = i
      draw()
    }),
  )
  if (tab === 0)
    controls(
      'vowel focus size air reed fm cutoff res vibrato sweep chorus room',
    )
  if (tab === 1) {
    const r = row()
    ;['4 × 2', '2 × 4', '1 × 8', '8 × 1'].forEach((name, i) =>
      button(r, 'FM ' + name, p.route === i, () => {
        remember()
        change('route', i)
        draw()
      }),
    )
    const ops = row()
    for (let i = 0; i < 16; i++)
      button(ops, (i < 8 ? 'V' : 'U') + ((i % 8) + 1), op === i, () => {
        op = i
        draw()
      })
    controls('ratio level attack decay sustain release', ':' + op)
  }
  const s = p.speech || speech('OFF')
  if (tab === 2) sequence(s)
  if (tab === 3) yodel(s)
  if (tab === 5) articulation(s)
  if (tab === 6) teach()
  if (tab === 4) controls('cutoff res chorus room rate vibrato sweep')
}
async function start() {
  try {
    await audio(
      p,
      ({ step: i, phone }) => {
        $('#livePhone').textContent = phone ? ' · ' + phone : ''
        step = i
        display()
        panel
          .querySelectorAll('[data-step]')
          .forEach((b) =>
            b.classList.toggle(
              'playing',
              (!!p.seq || speechOn()) && +b.dataset.step === step,
            ),
          )
      },
      (blob) => download(blob, 'FORMANT-BEAST.wav'),
    )
    if (!$('#power').classList.contains('active')) {
      update(p)
      volume(+$('#vol').value)
      $('#power').classList.add('active')
      $('#power').textContent = '● LIVE'
      status('Audio aktiv')
    }
    return true
  } catch (e) {
    status('Audio · ' + e.message)
    return false
  }
}
$('#power').onclick = start
$('#vol').oninput = (e) => volume(+e.target.value)
$('#rec').onclick = async () => {
  if (!(await start())) return
  record((recording = !recording))
  $('#rec').classList.toggle('active', recording)
  $('#rec').textContent = recording ? '■ REC' : '● WAV'
}
function light() {
  for (const b of keys.children)
    b.classList.toggle(
      'active',
      [...held.values()].some((x) => x.n === +b.dataset.n),
    )
}
function off(id) {
  held.delete(id)
  message([id, 0, 0])
  light()
}
async function play(id, n, v = 0.8) {
  if (held.has(id)) off(id)
  const hit = { n }
  held.set(id, hit)
  light()
  if ((await start()) && held.get(id) === hit) message([id, n, v])
}
function panic() {
  held.clear()
  message('stop')
  message({ bend: 0 })
  light()
}
$('#panic').onclick = panic
window.addEventListener('blur', panic)
function keyboard() {
  keys.replaceChildren()
  $('#oct').textContent = 'C' + (base / 12 - 1)
  const count = innerWidth < 660 ? 8 : 15
  let white = 0
  for (let n = base; white < count; n++) {
    const black = [1, 3, 6, 8, 10].includes(n % 12)
    const key = el('button', keys, n % 12 ? '' : 'C' + (n / 12 - 1))
    key.dataset.n = n
    key.setAttribute('aria-label', 'Note ' + n)
    key.classList.toggle('black', black)
    key.style.left = (100 * (white - (black ? 0.31 : 0))) / count + '%'
    key.style.width = (100 * (black ? 0.62 : 1)) / count + '%'
    if (!black) white++
  }
  light()
}
onresize = keyboard
$('#down').onclick = () => {
  base = Math.max(12, base - 12)
  keyboard()
}
$('#up').onclick = () => {
  base = Math.min(96, base + 12)
  keyboard()
}
keys.onpointerdown = (e) => {
  if (!e.target.dataset.n) return
  e.preventDefault()
  keys.setPointerCapture(e.pointerId)
  play('p' + e.pointerId, +e.target.dataset.n)
}
keys.onpointermove = (e) => {
  const id = 'p' + e.pointerId
  if (!held.has(id)) return
  const n = document.elementFromPoint(e.clientX, e.clientY)?.dataset.n
  if (n && +n !== held.get(id).n) play(id, +n)
}
keys.onlostpointercapture =
  keys.onpointerup =
  keys.onpointercancel =
    (e) => off('p' + e.pointerId)
const codes = 'awsedftgyhujkolp'
onkeydown = (e) => {
  if (
    e.target.matches('input[type=text],textarea') ||
    e.repeat ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    !e.code.startsWith('Key')
  )
    return
  const i = codes.indexOf(e.code.slice(3).toLowerCase())
  if (i >= 0) play(e.code, base + i)
}
onkeyup = (e) => {
  if (held.has(e.code)) off(e.code)
}
function learn(on) {
  learning = on
  target = ''
  $('#learn').classList.toggle('active', on)
  status(on ? 'Regler berühren, dann CC senden' : 'Learn aus')
}
function receive({ data: [cmd, a, b] }) {
  const kind = cmd >> 4,
    id = 'm' + (cmd & 15) + '-' + a
  if (kind === 9 && b) play(id, a, b / 127)
  if (kind === 8 || (kind === 9 && !b)) off(id)
  if (kind === 14) message({ bend: (b * 128 + a - 8192) / 4096 })
  if (kind !== 11) return
  if (a === 120 || a === 123) return panic()
  if (learning && target) {
    mapping[a] = target
    learn(false)
    status('CC ' + a + ' → ' + mapping[a])
    try {
      localStorage.beastMap = JSON.stringify(mapping)
    } catch {}
  }
  const path = mapping[a]
  if (path?.startsWith('@') && !p.speech) return
  if (path) {
    const [, , [lo, hi, inc]] = param(path)
    const value = lo + ((hi - lo) * b) / 127
    const next = inc ? Math.round(value) : Math.min(hi, Math.max(lo, value))
    change(path, next)
    const slider = panel.querySelector('[data-path="' + path + '"]')
    if (slider) {
      slider.value = next
      if (path.startsWith('@')) {
        slider.oninput()
        return
      }
      slider.previousElementSibling.textContent = next.toFixed(inc ? 0 : 2)
    }
  }
}
let midi
async function connect() {
  if (!navigator.requestMIDIAccess) {
    status('Web MIDI nicht verfügbar')
    return false
  }
  await start()
  try {
    midi ??= await navigator.requestMIDIAccess()
    const scan = () => {
      for (const input of midi.inputs.values()) input.onmidimessage = receive
      $('#midi').classList.toggle('active', midi.inputs.size > 0)
      status('MIDI · ' + midi.inputs.size + ' Inputs')
    }
    midi.onstatechange = () => {
      panic()
      scan()
    }
    scan()
    return true
  } catch {
    status('MIDI-Zugriff verweigert')
    return false
  }
}
$('#midi').onclick = connect
$('#learn').onclick = async () => {
  if (midi || (await connect())) learn(!learning)
}
bank()
display()
draw()
keyboard()
const canvas = $('canvas'),
  g = canvas.getContext('2d'),
  samples = new Float32Array(1024)
function trace() {
  if (scope) scope.getFloatTimeDomainData(samples)
  g.clearRect(0, 0, 500, 130)
  g.beginPath()
  g.strokeStyle = '#adffcb'
  g.lineWidth = 2
  for (let i = 0; i < 500; i++) {
    const y = scope
      ? samples[i * 2] * 100
      : Math.sin(i * 0.115) * Math.sin(i * 0.019) * 36 + Math.sin(i * 0.23) * 8
    g.lineTo(i, 65 - y)
  }
  g.stroke()
}
trace()
setInterval(() => {
  if (scope && !document.hidden) trace()
}, 40)

// A/B examples run through the same note, patch and release paths as live playing.
const lessons = [
  [
    'Menschliche Stimme',
    'Luft regt die Stimmlippen an. Der Mundraum färbt den Ton. Vergleiche den ungefilterten Impuls mit einem offenen A.',
    (x, b) => {
      x.focus = b ? 0.96 : 0
      x.vowel = 0
    },
  ],
  [
    'Stimmlippen',
    'Regelmäßige Schwingung erzeugt Tonhöhe, turbulente Luft ein H. Höre den Unterschied zwischen H und stimmhaftem A.',
    (x, b) => holdPhone(x, b ? 'A' : 'H'),
  ],
  [
    'Formanten',
    'Die Resonanzen wandern mit der Länge des Vokaltrakts. Der Grundton bleibt gleich. Vergleiche lange und kurze Resonanzräume.',
    (x, b) => {
      x.size = b ? 1.38 : 0.74
      x.focus = 1
    },
  ],
  [
    'Vokale',
    'Bei I liegen die ersten beiden Formanten weit auseinander. Bei U rücken sie zusammen. Beide Laute haben hier dieselbe Tonhöhe.',
    (x, b) => holdPhone(x, b ? 'U' : 'I'),
  ],
  [
    'Konsonanten',
    'Ein T beginnt mit einem kurzen Luftstoß. Ein S rauscht länger. Vergleiche TA und SA vor demselben Vokal.',
    (x, b) => phrase(x, 'NOTE', [b ? 'SA' : 'TA']),
  ],
  [
    'Übergänge',
    'Die Zunge braucht Zeit. Höre erst den abrupten, dann den gleitenden Wechsel von A nach I.',
    (x, b) => {
      holdPhone(x, 'A')
      x.speech.ph = ['A', 'A', 'I', 'I']
      x.speech.smooth = b ? 0.24 : 0
    },
  ],
  [
    'FM-Synthese',
    'Ein zweiter Operator verändert die Phase des ersten. Mehr Modulation erzeugt zusätzliche Obertöne.',
    (x, b) => {
      x.reed = 0
      x.focus = 0.15
      x.fm = b ? 5 : 0
      x.ops[1].level = 0.95
    },
  ],
  [
    'Brust und Kopf',
    'Die Kopfstimme enthält weniger raue Anregung und höhere Resonanzen. Vergleiche beide Register ohne Intervallsprung.',
    (x, b) => {
      x.jodel = 1
      x.jump = 0
      x.head = 1
      x.speech = speech('OFF')
      x.speech.manual = b ? 'HEAD' : 'CHEST'
    },
  ],
  [
    'Jodeln',
    'Ein schneller Registerwechsel verbindet den Klangwechsel mit einem Intervall. Vergleiche eine Quinte mit einer Oktave.',
    (x, b) => {
      x.jodel = 1
      x.flip = 2
      x.jump = b ? 12 : 7
      x.head = 1
    },
  ],
  [
    'Phonem-ADSR',
    'Der Ton endet beim Loslassen mit einem eigenen Laut. Höre O mit offenem Ende und anschließend den geschlossenen Mund bei M.',
    (x, b) => {
      holdPhone(x, 'O')
      x.speech.ph[3] = b ? 'M' : 'O'
      x.speech.time[2] = 1.25
    },
  ],
  [
    'Sequencer',
    'NOTE wechselt pro Anschlag, RELEASE nach dem letzten Loslassen eines Akkords. HOLD hält den Kern, CLOCK läuft im Takt. Vergleiche NOTE und CLOCK mit einer gehaltenen Taste.',
    (x, b) => phrase(x, b ? 'CLOCK' : 'NOTE', ['LA', 'LE', 'LU']),
  ],
  [
    'Text-to-Singing',
    'Aus Text entstehen Silben. A singt die Vokale allein, B artikuliert „Hollarei“. Unter SEQUENCE kannst du den Text und die Laute ändern.',
    (x, b) => {
      phrase(x, 'CLOCK', b ? syllables('Hollarei') : ['O', 'A', 'EI'])
      x.speech.text = 'Hollarei'
      x.bpm = 74
    },
  ],
]
function holdPhone(x, v) {
  x.speech = speech()
  x.speech.ph.fill(v)
}
function phrase(x, mode, line) {
  x.speech = speech(mode)
  x.speech.line = line
  x.speech.coda = false
  x.bpm = 90
}
let demo = 0
function teach() {
  const r = row()
  r.classList.add('teacher')
  button(r, '◀', false, () => {
    lesson = (lesson + lessons.length - 1) % lessons.length
    draw()
  })
  const names = lessons.map(([name], i) => i + 1 + ' · ' + name)
  choose(r, 'Lektion', names, names[lesson], (v) => {
    lesson = names.indexOf(v)
    draw()
  })
  button(r, '▶', false, () => {
    lesson = (lesson + 1) % lessons.length
    draw()
  })
  el('p', panel, lessons[lesson][1])
  const q = row()
  for (const b of [false, true])
    button(q, b ? '▶ B · Vergleich' : '▶ A · Ausgang', false, () => {
      remember()
      const x = sound(0)
      Object.assign(x, {
        name: lessons[lesson][0] + (b ? ' B' : ' A'),
        sweep: 0,
        vibrato: 0,
        air: 0,
        room: 0.07,
        chorus: 0,
      })
      lessons[lesson][2](x, b)
      panic()
      apply(x)
      const id = 'teacher' + ++demo
      play(id, 55)
      setTimeout(() => off(id), 1650)
    })
  el('small', panel, 'Danach selbst spielen · ↶ zum vorherigen Klang')
}
