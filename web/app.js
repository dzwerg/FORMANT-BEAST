import { factory, sound, ranges, opRanges, valid } from './patch.js'
import { audio, update, message, scope, volume, record } from './audio.js?v=2'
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
      : (index < 128 ? 'FACTORY ' : 'USER ') +
        String(index + 1).padStart(3, '0')
  preset.selectedIndex = index
  $('#letter').textContent =
    letters[p.seq ? p.steps[step] : Math.round(p.vowel)]
}
function apply(x, i = -1) {
  p = structuredClone(x)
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
  apply(copy, 127 + users.length)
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
function param(path) {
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
function draw() {
  panel.replaceChildren()
  $('nav').replaceChildren()
  ;['VOICE', 'OPERATORS', 'SEQUENCE', 'JODEL', 'FX / LFO'].forEach((label, i) =>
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
  if (tab === 2) {
    const r = row()
    toggle(r, 'seq', 'SEQUENCER')
    const s = row()
    p.steps.forEach((v, i) => {
      const b = button(s, letters[v], false, () => {
        remember()
        p.steps[i] = (v + 1) % 5
        change('steps', p.steps)
        draw()
      })
      b.dataset.step = i
      b.classList.toggle('playing', !!p.seq && step === i)
    })
    controls('bpm sweep rate focus')
  }
  if (tab === 3) {
    toggle(row(), 'jodel', 'JODEL MODE')
    controls('flip head jump vowel reed focus size air')
  }
  if (tab === 4) controls('cutoff res chorus room rate vibrato sweep')
}
async function start() {
  try {
    await audio(
      p,
      (i) => {
        step = i
        display()
        panel
          .querySelectorAll('[data-step]')
          .forEach((b) =>
            b.classList.toggle('playing', !!p.seq && +b.dataset.step === step),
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
  if (path) {
    const [, , [lo, hi, inc]] = param(path)
    const value = lo + ((hi - lo) * b) / 127
    const next = inc ? Math.round(value) : value
    change(path, next)
    const slider = panel.querySelector('[data-path="' + path + '"]')
    if (slider) {
      slider.value = next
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
