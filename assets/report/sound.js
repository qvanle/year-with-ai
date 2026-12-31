// The quiet sound of the place, all made here with Web Audio: wind, birds and a warm string by day; crickets, an owl and
// small bells by night; lake water on Character and the river near its bridge. No files and nothing from outside. It
// starts after the first click, tap or key, and the button beside the sun and moon turns it off for good.
import { PAGE } from './words.js'
import { toBridge } from './road.js'

const between = (a, b) => a + Math.random() * (b - a)
const pick = list => list[Math.floor(Math.random() * list.length)]
const SCALE = [146.83, 164.81, 185, 220, 246.94, 293.66, 329.63, 369.99, 440] // five notes, over two octaves

// ---- Buffers, each made once.
function buffer(ctx, seconds, fill) {
  const b = ctx.createBuffer(1, Math.round(seconds * ctx.sampleRate), ctx.sampleRate)
  fill(b.getChannelData(0), ctx.sampleRate)
  return b
}
// Soft noise that loops without a seam: its last part is faded into its beginning.
const noise = (ctx, seconds) => buffer(ctx, seconds, (out, sr) => {
  const n = out.length, over = sr / 2, raw = new Float32Array(n + over)
  let a = 0, b = 0, c = 0
  for (let i = 0; i < raw.length; i++) {
    const w = Math.random() * 2 - 1
    a = .99765 * a + w * .099; b = .963 * b + w * .2965; c = .57 * c + w * 1.0527
    raw[i] = (a + b + c + w * .1848) * .11
  }
  out.set(raw.subarray(0, n))
  for (let i = 0; i < over; i++) { const q = i / over * Math.PI / 2; out[i] = raw[i] * Math.sin(q) + raw[n + i] * Math.cos(q) }
})
// A slow rise and fall that comes back to its start at the end of the loop.
function swell(b, depth, turns) {
  const d = b.getChannelData(0), parts = turns.map(k => [k, Math.random() * 6.283])
  for (let i = 0, v = 0; i < d.length; i++) {
    if (i % 64 === 0) v = parts.reduce((sum, [k, p]) => sum + Math.sin(6.283 * k * i / d.length + p), 0) // the rise is slow
    d[i] *= 1 + depth * v / parts.length
  }
  return b
}
// Small bubbles of running water. Those near the end go on at the beginning.
function bubbles(ctx, b, each) {
  const d = b.getChannelData(0), sr = ctx.sampleRate
  for (let j = 0; j < b.duration * each; j++) {
    const at = Math.floor(Math.random() * d.length), n = Math.round(between(.018, .06) * sr), f = between(320, 1100), size = between(.02, .09) * Math.random()
    let phase = 0
    for (let i = 0; i < n; i++) { phase += 6.283 * f * (1 + .45 * i / n) / sr; d[(at + i) % d.length] += Math.sin(phase) * size * Math.sin(Math.PI * i / n) ** 2 }
  }
  return b
}
// One plucked string (Karplus-Strong), softened so that it sounds warm.
const string = (ctx, f) => buffer(ctx, 2.8, (out, sr) => {
  const line = new Float32Array(Math.round(sr / f - .5))
  let low = 0
  for (let i = 0; i < line.length; i++) line[i] = low += .22 * (Math.random() * 2 - 1 - low)
  const mean = line.reduce((a, v) => a + v, 0) / line.length
  let peak = 0
  for (let i = 0; i < line.length; i++) { line[i] -= mean; peak = Math.max(peak, Math.abs(line[i])) }
  for (let i = 0, k = 0; i < out.length; i++, k = (k + 1) % line.length) {
    const v = line[k]
    line[k] = .9965 * (v + line[(k + 1) % line.length]) / 2
    out[i] = v / peak * Math.min(1, i / (.008 * sr)) * Math.min(1, (out.length - i) / (.3 * sr))
  }
})
// One chirp of a cricket: a few short, round pulses.
const chirp = (ctx, f, pulses) => buffer(ctx, pulses * .034, (out, sr) => {
  const n = Math.round(.022 * sr)
  for (let p = 0; p < pulses; p++) for (let i = 0, at = Math.round(p * .034 * sr); i < n; i++) out[at + i] = Math.sin(6.283 * f * i / sr) * Math.sin(Math.PI * i / n) ** 2 * (p ? 1 : .6)
})
// A small open room: noise that dies away and gets darker.
function room(ctx) {
  const sr = ctx.sampleRate, b = ctx.createBuffer(2, Math.round(1.8 * sr), sr)
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c)
    let low = 0
    for (let i = Math.round(.018 * sr); i < d.length; i++) {
      const t = i / d.length
      low += (.5 - .38 * t) * (Math.random() * 2 - 1 - low)
      d[i] = low * (1 - t) ** 3.2 * Math.min(1, i / (.03 * sr))
    }
  }
  return b
}

// ---- The place itself, on a live or an offline context.
const LEVEL = .65 // how loud all of it is: a background, about -30 LUFS
export function soundscape(ctx) {
  const gain = (value, ...to) => { const g = ctx.createGain(); g.gain.value = value; for (const t of to) g.connect(t); return g }
  const filter = (type, f, to, Q = .7) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = Q; n.connect(to); return n }
  const panned = (pan, to) => { const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(to); return p }
  const play = (b, to, at = 0, loop = false) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = loop; s.connect(to); s.start(at, loop ? Math.random() * b.duration : 0); return s }

  const master = gain(0, ctx.destination)
  const echo = ctx.createConvolver(); echo.buffer = room(ctx); echo.connect(gain(.55, master))
  // Each world has its own air, which its creatures and notes sound in.
  const air = () => gain(0, master, echo)
  const days = air(), nights = air()

  // Wind: two beds of different lengths, one on each side, each breathing at its own slow pace.
  const wind = gain(0, master), dull = filter('lowpass', 420, filter('highpass', 90, wind))
  for (const [seconds, pan, pace] of [[7.3, -.6, .071], [11.9, .6, .047]]) {
    const gust = gain(1, panned(pan, dull)), slow = ctx.createOscillator(), depth = gain(.45)
    slow.frequency.value = pace; slow.connect(depth); depth.connect(gust.gain); slow.start()
    play(noise(ctx, seconds), gust, 0, true)
  }
  // Water. Its loops are made when it is first wanted.
  const lake = gain(0, master), river = gain(0, master)
  let lapping = false, running = false
  const lap = () => {
    lapping = true
    for (const [seconds, pan] of [[9.7, -.45], [13.1, .45]]) play(swell(noise(ctx, seconds), .9, [3, 5, 8]), panned(pan, filter('lowpass', 520, filter('highpass', 130, lake))), 0, true)
  }
  const flow = () => {
    running = true
    for (const [seconds, pan] of [[6.1, -.5], [8.9, .5]]) {
      const side = panned(pan, filter('lowpass', 2400, filter('highpass', 180, river)))
      play(swell(noise(ctx, seconds), .35, [7, 11, 17]), filter('bandpass', 750, side, .6), 0, true)
      play(bubbles(ctx, buffer(ctx, seconds, () => {}), 38), side, 0, true)
    }
  }

  // One soft tone that rises, holds a little and dies away, gliding from f to `end`.
  function tone(at, f, end, long, level, to, attack = .02) {
    const o = ctx.createOscillator(), g = gain(0, to)
    o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(end, at + long)
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level, at + attack)
    g.gain.linearRampToValueAtTime(level * .6, at + long * .65); g.gain.linearRampToValueAtTime(0, at + long)
    o.connect(g); o.start(at); o.stop(at + long + .05)
  }
  function bird(at) {
    const far = between(.35, 1), to = filter('lowpass', 2500 + 4000 * far, panned(between(-.85, .85), days)), level = .05 * far, f = between(2100, 3100)
    const kind = pick(['whistle', 'trill', 'fall'])
    if (kind === 'whistle') {
      tone(at, f, f * 1.12, .22, level, to, .04); tone(at + between(.3, .4), f * .84, f * .82, .34, level * .8, to, .05)
    } else if (kind === 'trill') {
      for (let i = 0, n = 3 + Math.floor(between(0, 5)), t = at; i < n; i++, t += between(.085, .13)) tone(t, f * between(1.02, 1.2), f * between(.85, .95), .065, level * between(.5, .9), to, .012)
    } else {
      for (let i = 0; i < 2 + Math.floor(between(0, 2)); i++) tone(at + i * .27, f * (1.15 - i * .09), f * (.93 - i * .08), .19, level * (1 - i * .2), to, .03)
    }
  }
  function owl(at) {
    const f = between(340, 400), to = filter('lowpass', 1200, panned(between(-.7, .7), nights))
    for (const [t, long, level] of [[0, .5, .08], [.85, .2, .052], [1.12, .7, .076]]) {
      tone(at + t, f * 1.03, f * .95, long, level, to, .09); tone(at + t, f * 2.06, f * 1.9, long, level * .09, to, .12)
    }
  }
  const strings = new Map()
  let note = 4
  const step = () => { note += pick([-3, -2, -1, -1, 1, 1, 2, 3]); if (note < 0 || note >= SCALE.length) note = 2 + Math.floor(between(0, 5)); return SCALE[note] }
  function pluck(at) {
    const to = filter('lowpass', 1900, panned(between(-.35, .35), days))
    for (let i = 0, n = pick([1, 1, 2, 2, 3]), t = at; i < n; i++, t += between(.38, .7)) {
      const f = step()
      if (!strings.has(f)) strings.set(f, string(ctx, f))
      play(strings.get(f), gain(between(.075, .12), to), t)
    }
  }
  function bell(at) {
    const f = step() * (note > 5 ? .5 : 1), to = panned(between(-.5, .5), nights), level = between(.075, .1)
    for (const [times, share, dies] of [[1, 1, 1.3], [2, .35, .7], [3.01, .1, .4]]) {
      const o = ctx.createOscillator(), g = gain(0, to)
      o.frequency.value = f * times
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level * share, at + .035); g.gain.setTargetAtTime(0, at + .035, dies)
      o.connect(g); o.start(at); o.stop(at + .035 + dies * 7)
    }
  }
  // Three crickets, each with its own pitch and pace; they sing for a while and rest.
  const crickets = [[3650, 3, -.7, .015], [4050, 4, .55, .0095], [3350, 3, .15, .0065]].map(([f, pulses, pan, level]) => {
    const song = chirp(ctx, f, pulses), to = gain(level, panned(pan, nights)), pace = between(.75, 1.25)
    let left = Math.floor(between(6, 16))
    return at => {
      const s = ctx.createBufferSource(); s.buffer = song; s.playbackRate.value = between(.985, 1.015); s.connect(to); s.start(at)
      if (--left > 0) return pace * between(.95, 1.05)
      left = Math.floor(between(5, 15)); return between(2.5, 7)
    }
  })

  // What happens now and then: when it first comes, and how long until the next time.
  const every = (world, call, first, gap) => ({ world, first, call: at => call(at) ?? between(...gap), next: 0 })
  const voices = [
    every('day', bird, [.8, 3], [4.5, 12]), every('day', pluck, [2, 5], [7, 15]),
    every('night', owl, [6, 11], [24, 48]), every('night', bell, [2, 5], [8, 16]),
    ...crickets.map(c => every('night', c, [.2, 2], [1, 1])),
  ]
  let world = null

  // `near`: how close the river's bridge is, from 0 to 1. A change of tab or world takes about two seconds.
  function set(state, at = ctx.currentTime) {
    const night = state.world === 'night', near = state.near || 0, watery = state.tab === 'character'
    if (world !== state.world) { world = state.world; for (const v of voices) if (v.world === world) v.next = at + between(...v.first) }
    if (watery && !lapping) lap()
    if (near > .02 && !running) flow()
    const to = (param, value, slow = .6) => param.setTargetAtTime(value, at, slow)
    to(days.gain, night ? 0 : 1); to(nights.gain, night ? 1 : 0)
    to(wind.gain, (night ? .25 : .3) * (1 - .3 * near)); to(dull.frequency, night ? 300 : 520)
    to(lake.gain, watery ? night ? .17 : .2 : 0)
    to(river.gain, .3 * near, .4)
  }
  // Puts in all that happens before `until`.
  function fill(until) {
    for (const v of voices) if (v.world === world) {
      if (v.next < ctx.currentTime) v.next = ctx.currentTime + between(.1, 1)
      while (v.next < until) v.next += v.call(v.next)
    }
  }
  const volume = (value, slow, at = ctx.currentTime) => master.gain.setTargetAtTime(value * LEVEL, at, slow)
  return { set, fill, volume }
}

// ---- The button, and when the sound is heard.
const Context = window.AudioContext || window.webkitAudioContext
if (Context) listen()

function listen() {
  const KEY = 'year-with-ai-sound', root = document.documentElement, panel = document.getElementById('panel')
  // The preview inside the share dialog stays quiet until its own button is pressed: the page around it is playing.
  let on = window === window.top
  try { on &&= localStorage.getItem(KEY) !== 'off' } catch {}
  let ctx = null, scape = null, beat = 0, sleep = 0, near = 0, later = 0, checked = 0

  const button = document.createElement('button')
  button.id = 'sound'; button.type = 'button'
  const show = () => {
    const label = on ? PAGE.soundOff : PAGE.soundOn
    button.setAttribute('aria-label', label); button.title = label; button.setAttribute('aria-pressed', on)
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9h3.8L12.5 4.8v14.4L7.3 15H3.5z" fill="currentColor"/><path d="' +
      (on ? 'M15.8 9a4.2 4.2 0 0 1 0 6M18.4 6.6a7.8 7.8 0 0 1 0 10.8' : 'M15.8 9.5l5 5M20.8 9.5l-5 5') + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
  }
  document.getElementById('world').after(button)
  show()

  const state = () => ({ world: root.dataset.world, tab: panel.getAttribute('aria-labelledby')?.slice(4), near })
  const tell = () => { if (ctx) { scape.set(state()); scape.fill(ctx.currentTime + 2.5) } }
  function start() {
    clearTimeout(sleep)
    if (!ctx) { ctx = new Context(); scape = soundscape(ctx) }
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
    if (beat) return
    look(); tell(); scape.volume(1, .7)
    beat = setInterval(() => scape.fill(ctx.currentTime + 2.5), 1000)
  }
  function stop(slow) {
    if (!ctx) return
    clearInterval(beat); beat = 0; clearTimeout(sleep)
    scape.volume(0, slow)
    sleep = setTimeout(() => ctx.suspend().catch(() => {}), slow * 6000)
  }

  // Scrolling is not a sign to begin, so neither are the keys that scroll; Tab only moves towards a button.
  const moves = e => e.type === 'keydown' && (e.ctrlKey || e.metaKey || e.altKey || /^(Escape|Tab|Shift|Control|Alt|Meta|Arrow|Page|Home|End)/.test(e.key) ||
    e.key === ' ' && !e.target.closest?.('button, a, input, summary'))
  const first = e => { if (on && !document.hidden && !e.target.closest?.('#sound') && !moves(e)) start() }
  for (const type of ['pointerup', 'click', 'keydown']) addEventListener(type, first, { capture: true, passive: true })
  button.addEventListener('click', () => {
    on = !on
    try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch {}
    show()
    on ? start() : stop(.1)
  })
  addEventListener('visibilitychange', () => { if (document.hidden) stop(.04); else if (on && ctx) start() })
  addEventListener('pagehide', () => stop(.02))
  addEventListener('pageshow', () => { if (on && ctx && !document.hidden) start() })

  // The river grows louder as the traveller comes to its bridge. Looked at while the page scrolls, and once after.
  function look() {
    const far = toBridge()
    const now = far == null ? 0 : Math.exp(-((far / (innerHeight * .55)) ** 2))
    if (Math.abs(now - near) < .03) return false
    near = now; return true
  }
  const scrolled = () => { checked = performance.now(); if (beat && look()) tell() }
  addEventListener('scroll', () => {
    if (!beat) return
    if (performance.now() - checked > 250) scrolled()
    clearTimeout(later); later = setTimeout(scrolled, 400)
  }, { passive: true })
  // A change of world or tab shows on the page itself.
  const changed = new MutationObserver(() => { if (beat) { look(); tell() } })
  changed.observe(root, { attributeFilter: ['data-world'] })
  changed.observe(panel, { attributeFilter: ['aria-labelledby'] })
}
