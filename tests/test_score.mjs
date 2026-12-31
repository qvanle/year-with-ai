// The score of the music, read as it is played: notes fit their chords, held notes never rub, the theme can be sung,
// the bars add up and nothing falls silent. Usage: node tests/test_score.mjs
import assert from 'node:assert/strict'
import { bar, ending, mix, midi, tonesOf, FORM, PIECES, PLAYERS, ROUND, SECTIONS } from '../assets/report/music.js'

for (const name of FORM) {
  const { chords, tune } = SECTIONS[name]
  assert.equal(chords.length, tune.length, name); assert.equal(tune.length, name === 'turn' ? 4 : 8, name)
  for (const words of tune) assert.equal(words.split(' ').reduce((sum, w) => sum + +w.split(':')[1], 0), 4, `${name}: ${words}`)
}
assert.equal(ROUND, 36)
const notesOf = words => words.join(' ').split(' ').filter(w => w[0] !== 'r').map(w => midi(w.split(':')[0]))
for (const name of ['A', 'A2']) {
  const notes = notesOf(SECTIONS[name].tune)
  assert.equal(notes.filter(n => n === Math.max(...notes)).length, 1, `${name}: one high point`)
}
assert.equal(notesOf(SECTIONS.A3.tune).at(-1) % 12, midi('D4') % 12, 'the end comes home')

const report = []
for (const [world, piece] of Object.entries(PIECES)) {
  // Two rounds as one long list, in beats from the start.
  const bars = Array.from({ length: 2 * ROUND }, (_, n) => bar(world, n))
  const all = bars.flatMap((b, n) => b.notes.map(x => ({ ...x, bar: n, from: 4 * n + x.at, chord: b.chords[Math.floor(x.at / 4 * b.chords.length)] })))
  for (const who of ['flute', 'box', 'harp', 'bass', 'strings', 'low']) {
    const line = all.filter(x => x.who === who)
    line.forEach((x, i) => {
      if (tonesOf(x.chord).includes(x.note % 12)) return
      // Outside its chord a note must be short and pass by step: from a neighbour and on to a neighbour.
      const before = line[i - 1], after = line[i + 1], where = `${world} ${who} bar ${x.bar % ROUND + 1}, note ${x.note} on ${x.chord}`
      assert.ok(x.beats <= .5 && before && after, where)
      for (const other of [before, after]) assert.ok(Math.abs(other.note - x.note) >= 1 && Math.abs(other.note - x.note) <= 2, where)
    })
  }
  for (const [tab, players] of Object.entries(PLAYERS[world])) {
    const heard = all.filter(x => mix(world, tab, x.bar)[x.who] > 0)
    // Held together, no two notes are a half tone apart (nor its mirror, the major seventh).
    const held = heard.filter(x => x.beats >= 1)
    held.forEach(x => held.forEach(y => {
      if (y.from < x.from || y.from >= x.from + Math.min(x.beats, 4 - x.at % 4)) return
      assert.ok(![1, 11].includes(Math.abs(x.note - y.note) % 12), `${world} ${tab} bar ${x.bar % ROUND + 1}: ${x.note} against ${y.note}`)
    }))
    let until = 0
    for (const x of heard) {
      assert.ok((x.from - until) * 60 / piece.beat <= 3, `${world} ${tab}: silent before bar ${x.bar % ROUND + 1}`)
      until = Math.max(until, x.from + x.beats)
    }
    assert.ok((8 * ROUND - until) * 60 / piece.beat <= 3, `${world} ${tab}: silent at the end`)
    assert.ok(Object.values(players).some(Boolean))
  }
  const theme = all.filter(x => x.who === (world === 'day' ? 'flute' : 'box') || world === 'night' && x.who === 'flute')
    .map(x => x.note - (x.who === 'box' && world === 'night' ? piece.box : 0))
  assert.ok(Math.max(...theme) - Math.min(...theme) <= 16, `${world}: the theme is wider than a tenth`)
  const last = ending(world)
  for (const x of last.notes) assert.ok(tonesOf(piece.home).includes(x.note % 12), `${world}: the ending leaves home`)
  report.push(`${world} ${piece.home}, ${ROUND} bars, ${(ROUND * 4 * 60 / piece.beat).toFixed(0)} s`)
}
console.log(`score: ${report.join('; ')}. All checks passed`)
