// The fixed tales of the types. Usage: node tests/test_tales.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const load = p => import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../' + p, import.meta.url), 'utf8')))
const [{ TALES, short }, { TYPES }] = [await load('assets/report/tales.js'), await load('assets/report/words.js')]
assert.deepEqual(Object.keys(TALES).sort(), [...Object.keys(TYPES), 'FIRST'].sort())

const words = s => s.trim().split(/\s+/)
const banned = new RegExp(['MB' + 'TI', 'My' + 'ers', 'Briggs', 'Socio' + 'nics', 'Ennea' + 'gram', 'self-discovery', 'destiny', 'you are special', '[—–]', ' -+ ', '\\bnot\\b[^.?!]*\\bbut\\b'].join('|'), 'i')
// Nothing from the year or the machine, and no flattery, belongs in a legend.
const outside = /\d|\b(code[sd]?|coding|AI|computers?|chats?|messages?|data|projects?|software|special|unique|he|she|his|her)\b/i
const titles = new Map(), phrases = new Map(), edges = new Map()
// A title or a run of four words may be used once only, across all types.
const once = (map, key, where) => { assert.ok(!map.has(key), `repeated "${key}": ${map.get(key)} and ${where}`); map.set(key, where) }
function check(text, where) {
  assert.doesNotMatch(text, banned, where)
  for (const sentence of text.toLowerCase().split(/(?<=[.?!])\s+/)) {
    const w = sentence.replace(/^say: /, '').match(/[a-z']+/g) ?? []
    for (let i = 0; i + 4 <= w.length; i++) once(phrases, w.slice(i, i + 4).join(' '), where)
    if (w.length && w.length < 4) once(phrases, w.join(' '), where)
  }
}
for (const [code, t] of Object.entries(TALES)) {
  const n = words(t.tale).length, sentences = t.tale.split(/(?<=[.?!]) /), name = code === 'FIRST' ? 'First Steps' : TYPES[code].name.replace(/^The /, '')
  assert.ok(n >= 80 && n <= 110, `${code}: legend has ${n} words`); check(t.tale, code)
  assert.ok(sentences.length >= 5 && sentences.length <= 8, `${code}: ${sentences.length} sentences`)
  assert.equal(short[code], sentences.slice(0, 2).join(' '), code)
  assert.ok(words(short[code]).length <= 40, `${code}: short form has ${words(short[code]).length} words`)
  assert.ok(t.tale.includes(name), `${code}: not named`); assert.match(t.tale, /\bthe(y|ir|m)\b/i, code)
  assert.doesNotMatch(t.tale, outside, code)
  for (const [ends, s] of [['opens', sentences[0]], ['ends', sentences.at(-1)]]) once(edges, `${ends} ${words(s.toLowerCase()).slice(0, 2).join(' ')}`, code)
  if (code === 'FIRST') { assert.deepEqual(Object.keys(t), ['tale']); continue }
  assert.deepEqual(Object.keys(t), ['tale', 'strengths', 'weaknesses', 'advice'])
  for (const [part, max] of [['strengths', 12], ['weaknesses', 12], ['advice', 14]]) {
    assert.equal(t[part].length, 3, `${code}: ${part}`)
    for (const x of t[part]) {
      const where = `${code} ${part} "${x.title}"`
      assert.ok(words(x.title).length <= 3, where); assert.ok(words(x.text).length <= max, `${where}: ${words(x.text).length} words`)
      once(titles, x.title.toLowerCase(), where); check(x.title, where + ' title'); check(x.text, where)
    }
  }
}
console.log('tales: all checks passed')
