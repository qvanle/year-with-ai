// The score of the tale's music: one theme of eight bars, heard as A A' B A'' and a quiet turn of four bars, by day in
// D major and by night in B minor, two steps of the scale lower. Only plain data and what is read from it, no sound.
// A bar of the tune is 'note:beats' with 4 beats in all, `r` is a rest. A bar with two chords changes in the middle.

const A = ['A4:1.5 F#4:.5 D5:2', 'B4:1 C#5:.5 B4:.5 G4:2', 'B4:1.5 F#4:.5 D5:2', 'C#5:1.5 B4:.5 A4:2', // the call, its answer
  'A4:1.5 F#4:.5 D5:2', 'D5:1.5 B4:.5 G5:2', 'F#5:1.5 E5:.5 D5:1 A4:1']                              // the one high point
const chordsOfA = ['D', 'G', 'Bm', 'A', 'D', 'G', 'D']
const home = { chords: [...chordsOfA, 'A D'], tune: [...A, 'E5:1 C#5:1 D5:2'] } // comes home

export const SECTIONS = {
  A: { chords: [...chordsOfA, 'A'], tune: [...A, 'C#5:1 B4:.5 C#5:.5 E5:2'] }, // ends as a question
  A2: home,
  B: {
    chords: ['G', 'D', 'Bm', 'F#m', 'G', 'D', 'G', 'A'],
    tune: ['B4:2 D5:2', 'A4:1.5 B4:.5 A4:2', 'D5:2 F#5:2', 'C#5:1.5 B4:.5 A4:2', 'B4:1.5 G4:.5 D5:2', 'A4:1.5 F#4:.5 D5:2',
      'D5:1 C#5:.5 B4:2.5', 'C#5:2 E5:2'],
  },
  A3: home,
  turn: { chords: ['G', 'D', 'G', 'A'], tune: ['r:4', 'r:4', 'r:4', 'r:4'], soft: .75 },
}
export const FORM = ['A', 'A2', 'B', 'A3', 'turn']
const BARS = FORM.flatMap(name => SECTIONS[name].tune.map((tune, i) => ({ section: name, i, tune, chords: SECTIONS[name].chords[i].split(' '), soft: SECTIONS[name].soft ?? 1 })))
export const ROUND = BARS.length // bars

// `beat`: beats a minute. `loud`: the level of this world's players. `steps`: how far down the scale everything moves. `harp`: the broken chord, as places in the
// chord counted upwards from `floor`, one every `every` beats.
export const PIECES = {
  day: { beat: 76, loud: .62, steps: 0, home: 'D', harp: { floor: 50, every: .5, order: [0, 1, 2, 3, 1, 4, 3, 2] }, strings: 48, box: 12 },
  night: { beat: 58, loud: .92, steps: -2, home: 'Bm', harp: { floor: 45, every: 1, order: [0, 1, 3, 2] }, strings: 42, box: 12 },
}
// Who is heard on each tab, and how strongly. A player not named is silent.
const ALL = { harp: 1, flute: 1, box: 0, strings: 1, bass: 1 }
const BY_NIGHT = { harp: 1, flute: .8, box: 1, strings: .9 }
export const PLAYERS = {
  day: {
    recap: ALL, journey: ALL, character: ALL, achievements: { ...ALL, bass: 1.6 },
    glimmers: { harp: 1, box: 1 }, stumbles: { strings: 1.1, low: 1 }, wisdom: { strings: 1, flute: 1 },
  },
  night: {
    recap: BY_NIGHT, journey: BY_NIGHT, character: BY_NIGHT, achievements: { ...BY_NIGHT, bass: .9 },
    glimmers: { harp: 1, box: 1 }, stumbles: { strings: 1, low: 1 }, wisdom: { strings: 1, flute: 1 },
  },
}
// Every other time round, a part of the form changes hands: [from, to] gives one player's place to another.
export const AGAIN = {
  day: { A: ['flute', 'box'], B: ['bass', null] },
  night: { A: ['strings', null], B: ['harp', 'low'] },
}
export function mix(world, tab, n) {
  const out = { ...(PLAYERS[world][tab] ?? PLAYERS[world].recap) }
  const [from, to] = (Math.floor(n / ROUND) % 2 && AGAIN[world][BARS[n % ROUND].section]) || []
  if (from && out[from] && out.harp && out.strings) { // only where the whole band plays
    if (to) out[to] = Math.max(out[to] ?? 0, out[from] * .85)
    out[from] = 0
  }
  return out
}

// ---- Reading the score. Notes are MIDI numbers: 60 is middle C, a step of 1 is a half tone.
const SCALE = [2, 4, 6, 7, 9, 11, 13] // D E F# G A B C#, from the C below
const NAMES = { C: 0, 'C#': 1, D: 2, E: 4, 'F#': 6, G: 7, A: 9, B: 11 }
const CHORDS = { D: [2, 6, 9], Em: [4, 7, 11], 'F#m': [6, 9, 13], G: [7, 11, 14], A: [9, 13, 16], Bm: [11, 14, 18] }
export const midi = name => { const [, n, o] = name.match(/^([A-G]#?)(\d)$/); return 12 * (+o + 1) + NAMES[n] }
// The same note some steps along the scale.
function moved(note, steps) {
  const from = note - 62, octave = Math.floor(from / 12), degree = SCALE.indexOf(from - 12 * octave + 2) + 7 * octave + steps
  return 60 + SCALE[((degree % 7) + 7) % 7] + 12 * Math.floor(degree / 7)
}
// The chord's name in this world.
function named(world, chord) {
  const root = moved(60 + CHORDS[chord][0], PIECES[world].steps) % 12
  return Object.keys(CHORDS).find(n => CHORDS[n][0] % 12 === root)
}
// Every note of the chord from `floor` upwards: [the lowest root, then what follows it].
export function ladder(chord, floor, many) {
  const tones = CHORDS[chord].map(t => t % 12), out = []
  let note = floor
  while (note % 12 !== tones[0]) note++
  for (; out.length < many; note++) if (tones.includes(note % 12)) out.push(note)
  return out
}
export const tonesOf = chord => CHORDS[chord].map(t => t % 12)

// One bar: its chords and its notes, {who, at, beats, note, strength}, with `at` in beats from the bar's start.
export function bar(world, n) {
  const piece = PIECES[world], { section, i, tune, chords: written, soft } = BARS[n % ROUND]
  const chords = written.map(c => named(world, c)), notes = []
  const add = (who, at, beats, note, strength = 1) => notes.push({ who, at, beats, note, strength: strength * soft })
  let at = 0
  for (const word of tune.split(' ')) {
    const [name, beats] = word.split(':')
    if (name !== 'r') {
      const note = moved(midi(name), piece.steps), strong = at % 2 === 0 ? 1 : .85
      // By night the music box asks and the flute answers, in the bars that answer.
      if (world === 'day') { add('flute', at, +beats, note, strong); add('box', at, +beats, note + piece.box, strong) }
      else if (i % 2) add('flute', at, +beats, note, strong)
      else add('box', at, +beats, note + piece.box, strong)
    }
    at += +beats
  }
  const long = 4 / chords.length, { floor, every, order } = piece.harp
  chords.forEach((chord, c) => {
    const from = c * long, held = ladder(chord, piece.strings, 4)
    for (const note of [held[0], held[1], held[3] + (held[3] - held[0] < 12 ? 12 : 0)]) add('strings', from, long, note)
    const up = ladder(chord, floor, 5)
    for (let b = from; b < from + long; b += every) add('harp', b, every, up[order[b / every % order.length]], b % 2 ? .75 : b === from ? 1 : .85)
    const [root] = ladder(chord, 38, 1)
    for (let b = from, k = 0; b < from + long; b += 2, k++) add('bass', b, 2, k ? ladder(chord, root, 2)[1] - 12 : root, k ? .8 : 1)
    const low = ladder(chord, floor - 7, 4)
    for (let b = from, k = 0; b < from + long; b++, k++) add('low', b, 1, low[[0, 2, 1, 2][k % 4]], k ? .7 : .9)
  })
  return { section, chords, notes: notes.sort((a, b) => a.at - b.at) }
}

// The last bar, when the tale is over: the home chord, rolled, and the tune's note of rest.
export function ending(world) {
  const piece = PIECES[world], chord = piece.home, notes = []
  const add = (who, at, note, beats = 8) => notes.push({ who, at, beats, note, strength: 1 })
  ladder(chord, piece.harp.floor, 5).forEach((note, i) => add('harp', i * .22, note))
  const held = ladder(chord, piece.strings, 4)
  for (const note of [held[0], held[1], held[3]]) add('strings', 0, note)
  add('bass', 0, ladder(chord, 38, 1)[0]); add('low', 0, ladder(chord, piece.harp.floor - 7, 1)[0])
  const rest = ladder(chord, 71 + 2 * piece.steps, 1)[0]
  add(world === 'day' ? 'flute' : 'box', 1, world === 'day' ? rest : rest + 12, 6)
  return { section: 'end', chords: [chord], notes: notes.sort((a, b) => a.at - b.at) }
}
