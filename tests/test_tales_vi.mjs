// The Vietnamese tales: same codes and counts as the English ones. Usage: node tests/test_tales_vi.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const load = p => import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../assets/report/' + p, import.meta.url), 'utf8')))
const [en, vi] = [await load('tales.js'), await load('tales.vi.js')]
assert.deepEqual(Object.keys(vi.TALES), Object.keys(en.TALES))

const words = s => s.trim().split(/\s+/) // Vietnamese words here are syllables
const stiff = /(?<!\p{L})(một cách|không chỉ|sự|chat)(?!\p{L})|[—–]| - |\d/iu
// A Vietnamese syllable without its marks: one start, up to three vowels, one of a few endings.
const syllable = /^(ngh|ng|nh|ch|gh|gi|kh|ph|th|tr|qu|[bcdghklmnpqrstvx])?[aeiouy]{1,3}(ng|nh|ch|[cmnpt])?$/
const titles = new Set(), runs = new Set()
function check(text, where) {
  assert.doesNotMatch(text, stiff, where)
  for (const w of text.match(/\p{L}+/gu)) if (w !== 'AI' && w !== 'RotexAI')
    assert.match(w.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd'), syllable, `${where}: not Vietnamese "${w}"`)
}
for (const [code, t] of Object.entries(vi.TALES)) {
  const n = words(t.tale).length, sentences = t.tale.split(/(?<=[.?!]) /)
  assert.ok(n >= 90 && n <= 130, `${code}: legend has ${n} words`); check(t.tale, code)
  assert.ok(sentences.length >= 5 && sentences.length <= 8, `${code}: ${sentences.length} sentences`)
  assert.equal(vi.short[code], sentences.slice(0, 2).join(' '), code)
  assert.ok(words(vi.short[code]).length <= 55, `${code}: short form has ${words(vi.short[code]).length} words`)
  assert.doesNotMatch(t.tale, /(?<!\p{L})bạn(?!\p{L})/iu, code)
  const w = t.tale.toLowerCase().match(/\p{L}+/gu)
  const mine = new Set(w.slice(5).map((_, i) => w.slice(i, i + 6).join(' ')))
  for (const run of mine) { assert.ok(!runs.has(run), `${code}: repeated "${run}"`); runs.add(run) }
  assert.deepEqual(Object.keys(t), Object.keys(en.TALES[code]), code)
  for (const [part, max] of [['strengths', 16], ['weaknesses', 16], ['advice', 19]]) {
    if (!t[part]) continue
    assert.equal(t[part].length, en.TALES[code][part].length, `${code}: ${part}`)
    for (const x of t[part]) {
      const where = `${code} ${part} "${x.title}"`
      assert.ok(words(x.title).length <= 5, where); assert.ok(words(x.text).length <= max, `${where}: ${words(x.text).length} words`)
      assert.ok(!titles.has(x.title.toLowerCase()), 'repeated title ' + where); titles.add(x.title.toLowerCase())
      check(x.title, where); check(x.text, where)
    }
  }
}
console.log('tales.vi: all checks passed')
