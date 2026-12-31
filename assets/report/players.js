// The players of the music, made with Web Audio: a harp and a plucked bass (a string as a decaying delay line), a
// flute with breath and late vibrato, strings of several voices a little out of tune, and a music box. They play the
// score in music.js on a live or an offline context; `fill` puts in the notes a little before they are due.
import { bar, ending, ladder, mix, PIECES } from './music.js'

const between = (a, b) => a + Math.random() * (b - a)
const hz = note => 440 * 2 ** ((note - 69) / 12)
const RATE = 24000 // the plucked and the struck notes are kept at this rate: half the memory, and nothing is lost

// A plucked string (Karplus-Strong). It starts as a string drawn aside at one place, with a little of the finger's
// noise, and loses its high parts first. `soft` darkens it, `rings` is the seconds it takes to die away.
export function string(ctx, f, { soft, rings, long, noise } = PLUCKED.harp) {
  const b = ctx.createBuffer(1, Math.round(long * RATE), RATE), out = b.getChannelData(0)
  const size = Math.floor(RATE / f - .5), line = new Float32Array(size), at = size * .28
  let low = 0
  for (let i = 0; i < size; i++) {
    low += soft * (Math.random() * 2 - 1 - low)
    line[i] = (i < at ? i / at : (size - i) / (size - at)) + noise * low
  }
  const mean = line.reduce((a, v) => a + v, 0) / size
  let peak = 0
  for (let i = 0; i < size; i++) { line[i] -= mean; peak = Math.max(peak, Math.abs(line[i])) }
  const keep = 10 ** (-3 / (rings * RATE / (size + .5)))
  for (let i = 0, k = 0; i < out.length; i++, k = (k + 1) % size) {
    const v = line[k]
    line[k] = keep * (v + line[(k + 1) % size]) / 2
    out[i] = v / peak * Math.min(1, i / (.004 * RATE)) * Math.min(1, (out.length - i) / (.4 * RATE))
  }
  return { b, rate: f * (size + .5) / RATE } // played this much faster, it is in tune
}
// A tine of a music box: a clear tone, and higher ones out of step with it that are gone at once.
function tine(ctx, f) {
  const b = ctx.createBuffer(1, Math.round(2.2 * RATE), RATE), out = b.getChannelData(0)
  for (const [times, share, dies] of [[1, 1, .55], [2, .28, .4], [3, .09, .3], [5.4, .25, .09], [8.93, .1, .035]]) {
    if (f * times > RATE * .45) continue
    for (let i = 0; i < out.length; i++) out[i] += share * Math.sin(6.283185 * f * times * i / RATE) * Math.exp(-i / (dies * RATE))
  }
  for (let i = 0; i < out.length; i++) out[i] *= .8 * Math.min(1, i / (.002 * RATE)) * Math.min(1, (out.length - i) / (.3 * RATE))
  return { b, rate: 1 }
}

const PLUCKED = {
  harp: { soft: .35, rings: 2.6, long: 2.4, noise: .8 },
  low: { soft: .18, rings: 3.2, long: 2.8, noise: .35 },
  bass: { soft: .1, rings: 2.4, long: 2, noise: .3 },
}
// How loud each player is and where it sits, from left to right.
const LOUD = { harp: .29, low: .36, bass: .3, flute: .2, box: .2, strings: .03 }
const SIDE = { harp: -.3, low: -.2, bass: 0, flute: .15, box: .3, strings: 0 }

// `out` takes the dry sound, `hall` the room around it.
export function band(ctx, out, hall) {
  const made = new Map()
  const note = (key, make) => made.get(key) || made.set(key, make()).get(key)
  const wave = shares => ctx.createPeriodicWave(new Float32Array(shares.length + 1), new Float32Array([0, ...shares]))
  const flute = wave([1, .5, .2, .09, .04]), bowed = wave(Array.from({ length: 14 }, (_, i) => (i + 1) ** -1.15))
  let breath = null
  const gain = (value, to) => { const g = ctx.createGain(); g.gain.value = value; g.connect(to); return g }
  const filter = (type, f, to, Q = .7) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = Q; n.connect(to); return n }
  const panned = (pan, to) => { const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(to); return p }
  // A level that rises, stays, and is let go.
  function held(at, long, level, attack, release, to) {
    const g = gain(0, to)
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level, at + attack)
    g.gain.setValueAtTime(level, at + Math.max(attack, long)); g.gain.setTargetAtTime(0, at + Math.max(attack, long), release / 4)
    return g
  }
  const start = (node, at, stop) => { node.start(at); node.stop(stop) }

  function sample(key, make, at, level, to) {
    const { b, rate } = note(key, make), s = ctx.createBufferSource()
    s.buffer = b; s.playbackRate.value = rate; s.connect(gain(level, to)); s.start(at)
  }
  const PLAY = {
    blown(at, long, midi, level, to) {
      const f = hz(midi), end = at + long + .3, o = ctx.createOscillator(), vibrato = ctx.createOscillator(), depth = ctx.createGain()
      const body = held(at, long * .94, level, .08, .22, to)
      o.setPeriodicWave(flute); o.frequency.value = f; o.connect(body)
      vibrato.frequency.value = between(4.7, 5.4); vibrato.connect(depth); depth.connect(o.detune)
      depth.gain.setValueAtTime(0, at); depth.gain.setValueAtTime(0, at + .3); depth.gain.linearRampToValueAtTime(13, at + .9)
      const air = ctx.createBufferSource()
      if (!breath) {
        breath = ctx.createBuffer(1, RATE, RATE)
        const d = breath.getChannelData(0)
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      }
      air.buffer = breath; air.loop = true
      air.connect(filter('bandpass', f * 2, held(at, long * .94, level * .4, .03, .15, to), 3))
      start(o, at, end); start(vibrato, at, end); start(air, at, end)
    },
    bowed(at, long, midi, level, to) {
      const g = held(at, long, level, Math.min(.9, long * .4), 1.3, to)
      for (const cents of [-9, 1, 8]) {
        const o = ctx.createOscillator()
        o.setPeriodicWave(bowed); o.frequency.value = hz(midi); o.detune.value = cents + between(-2, 2)
        o.connect(g); start(o, at, at + long + 1.9)
      }
    },
  }

  const dry = filter('highpass', 55, out) // (no thumps under the bass)

  // ---- A take: one world from one moment on. A change of world, or the end, fades it out and begins another.
  let takes = [], now = null, tab = 'recap'
  function take(world, at, n, over) {
    const level = gain(0, dry)
    level.connect(hall)
    level.gain.setValueAtTime(0, at); level.gain.setTargetAtTime(1, at, over ? .02 : .4)
    const players = {}
    for (const who of Object.keys(LOUD)) {
      // Strings are darker, and by night everything is.
      let to = panned(SIDE[who], level)
      if (who === 'strings') to = filter('lowpass', world === 'night' ? 750 : 1600, to, .5)
      else if (world === 'night' && who !== 'box') to = filter('lowpass', 2200, to, .5)
      players[who] = gain(mix(world, tab, n)[who] ?? 0, to)
    }
    return { world, players, level, n, over, next: at, left: [], bars: [], stop: Infinity, spb: 60 / PIECES[world].beat }
  }
  function fade(t, at) {
    t.stop = at
    t.level.gain.cancelScheduledValues(at); t.level.gain.setTargetAtTime(0, at, .3)
  }
  // The players of the tab come and go at `at`.
  function seat(t, at, n) {
    const wanted = mix(t.world, tab, n)
    for (const [who, g] of Object.entries(t.players)) { g.gain.cancelScheduledValues(at); g.gain.setTargetAtTime(wanted[who] ?? 0, at, .5) }
  }
  // The next bar line after `at`, and the bar that begins there.
  function line(at) {
    const b = now.bars.find(b => b.from > at + .05)
    return b ? [b.from, b.n] : [Math.max(at + .05, now.next), now.n]
  }

  // `state`: the world, the tab, and `end` when the tale is over.
  function set(state, at = ctx.currentTime) {
    const world = state.world === 'night' ? 'night' : 'day', end = !!state.end, seated = tab
    tab = state.tab || 'recap'
    if (!now) takes.push(now = take(world, at + .1, 0, end))
    else if (world !== now.world || end !== now.over) {
      let [when, n] = line(at)
      // Day and night cross at the bar line, or half way there when it is far.
      if (world !== now.world && when - at > 3) when -= 2 * now.spb
      if (now.over && !end) n = 0
      fade(now, when)
      takes.push(now = take(world, when, n, end))
    } else if (tab !== seated && !end) seat(now, ...line(at))
  }

  function fill(until) {
    const clock = ctx.currentTime
    takes = takes.filter(t => t === now || clock < t.stop + 2 || (t.level.disconnect(), false))
    for (const t of takes) {
      // (a timer that slept must not bring all it missed at once)
      if (t.next < clock - 1 && !(t.over && t.bars.length)) { t.next = clock + .1; t.left = [] }
      for (;;) {
        if (!t.left.length) {
          if (t.over && t.bars.length || t.next >= Math.min(until, t.stop)) break
          const played = t.over ? ending(t.world) : bar(t.world, t.n)
          if (!t.over) seat(t, t.next, t.n)
          t.bars.push({ from: t.next, n: t.n, chords: played.chords, long: 4 * t.spb })
          if (t.bars.length > 3) t.bars.shift()
          t.left = played.notes.map(x => ({ ...x, time: t.next + x.at * t.spb }))
          t.next += 4 * t.spb; t.n++
        }
        const x = t.left[0]
        if (x.time >= Math.min(until, t.stop + 1)) break
        t.left.shift()
        const at = Math.max(0, x.time + between(-.012, .012)), level = LOUD[x.who] * PIECES[t.world].loud * x.strength * between(.88, 1.08), to = t.players[x.who], long = x.beats * t.spb
        if (at < clock - .1) continue
        if (PLUCKED[x.who]) sample(x.who + x.note, () => string(ctx, hz(x.note), PLUCKED[x.who]), at, level, to)
        else if (x.who === 'box') sample('box' + x.note, () => tine(ctx, hz(x.note)), at, level, to)
        else PLAY[x.who === 'flute' ? 'blown' : 'bowed'](at, long, x.note, level, to)
      }
    }
  }

  // The notes of the chord that sounds at `at`, from `floor` upwards: the effects take theirs from it.
  function chord(at, floor, many) {
    let name = now ? PIECES[now.world].home : 'D'
    for (const t of takes) for (const b of t.bars) if (b.from <= at && at < t.stop) {
      name = b.chords[Math.min(b.chords.length - 1, Math.floor((at - b.from) / b.long * b.chords.length))]
    }
    return ladder(name, floor, many).map(hz)
  }
  const size = () => [...made.values()].reduce((sum, { b }) => sum + b.length * 4, breath ? breath.length * 4 : 0)

  return { set, fill, chord, size }
}
