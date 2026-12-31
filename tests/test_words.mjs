// The fixed words and the invented story. Usage: node tests/test_words.mjs
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const root = new URL('..', import.meta.url), read = p => readFileSync(new URL(p, root), 'utf8')
const w = await import('data:text/javascript,' + encodeURIComponent(read('assets/report/words.js')))
const filled = (o, keys) => keys.forEach(k => assert.ok(typeof o[k] === 'string' && o[k].trim(), `empty: ${k} in ${JSON.stringify(o)}`))

assert.deepEqual(w.TABS.map(t => t.id), ['recap', 'journey', 'achievements', 'glimmers', 'stumbles', 'wisdom', 'character'])
w.TABS.forEach(t => filled(t, ['name', 'day', 'night']))
assert.equal(w.title(11), 'One year'); assert.equal(w.title(10), 'One road')
assert.equal(w.opening('recap', 'day', 3), 'One road. Every turn in the road.')
for (const t of w.TABS) for (const world of ['day', 'night']) assert.doesNotMatch(w.opening(t.id, world, 3), /year/i)

const codes = []
for (const a of 'MP') for (const b of 'CF') for (const c of 'WH') for (const d of 'RB') codes.push(a + b + c + d)
assert.deepEqual(Object.keys(w.TYPES).sort(), [...codes].sort())
for (const c of codes) {
  filled(w.TYPES[c], ['name', 'line', 'gift', 'shadow']); assert.ok(w.FAMILIES[w.TYPES[c].family])
  const o = w.companion(c); assert.ok(w.TYPES[o]); assert.equal(w.companion(o), c)
  assert.deepEqual([0, 1, 2, 3].map(i => o[i] === c[i]), [false, false, false, true])
}
assert.equal(new Set(codes.map(c => w.TYPES[c].name)).size, 16)
assert.equal(w.companion('MCWB'), 'PFHB')
assert.equal(w.typeName('MCHR', 'moon'), 'The Pathfinder, under the Moon')
assert.deepEqual(Object.values(w.SIDES).flatMap(s => Object.keys(s.ways)), [...'MPCFWHRB'])
assert.deepEqual(Object.keys(w.HABITS), ['clear', 'proof', 'understand', 'plan', 'wrong', 'control', 'focus'])
for (const group of [w.CAPTIONS, w.SENTENCES, w.EMPTY, w.FIRST_STEPS]) filled(group, Object.keys(group))

const s = JSON.parse(read('tests/sample_story.json'))
assert.deepEqual(Object.keys(s), ['headline', 'conclusion', 'findings', 'private_warning', 'turns', 'months', 'glimmers', 'stumbles', 'lessons', 'questions', 'goals', 'carry', 'character'])
filled(s, ['headline']); filled(s.findings, ['glimmers', 'stumbles', 'wisdom'])
// The three verdicts: a short name, a sentence, and a chart whose numbers are in the sentence.
const words = t => t.trim().split(/\s+/).length
assert.ok(words(s.headline) <= 10)
for (const k of ['good', 'gap', 'next']) {
  const { title, text, chart } = s.conclusion[k]; filled(s.conclusion[k], ['title', 'text']); assert.ok(words(title) <= 3, title)
  assert.ok(['change', 'share', 'count'].includes(chart.kind))
  for (const n of chart.kind === 'change' ? [chart.from, chart.to] : [chart.value]) assert.match(text, new RegExp(`\\b${n}\\b`), `${n} is not in: ${text}`)
}
// Every chart has its own line of 12 words at most, and at most two sentences behind it. A shared page uses the same words.
const about = { on: 186, total: 365, walk: 9, peak: 10, night: 3, best: 'May', low: 'Sunday', weak: 'Focus', value: 96, unit: 'saved changes', what: 'changes', code: true,
  done: 60, chats: 90, waiting: 12, ways: ['Map', 'Close', 'Harvest', 'River'], start: true, date: '11 March', day: 'Monday', hour: 9, rest: 4, count: 5, close: 1, gift: 'Arrives', shadow: 'Trusts', name: 'The Sailor', line: 'Goes far.', found: 'The traveller saved 3 changes.', text: s.conclusion.gap.text }
const charts = ['sun', 'good', 'gap', 'next', 'hours', 'week', 'months', 'endings', 'habits', 'calendar', 'weekhours', 'walks', 'turns', 'made', 'ends', 'craft', 'kind', 'sides', 'habitlines', 'mate', 'strengths', 'shadows', 'lights', 'stones', 'lessons', 'goals', 'type']
assert.deepEqual(Object.keys(w.CHARTS), charts)
for (const kind of ['change', 'share', 'count']) {
  const lines = charts.map(c => w.CHARTS[c].line({ ...about, kind }))
  lines.forEach(l => assert.ok(l && words(l) <= 12, `too long or empty: ${l}`)); assert.equal(new Set(lines).size, lines.length)
  assert.ok(!lines.includes(s.headline))
}
for (const c of charts) for (const n of [about, { ...about, on: 15, total: 21, walk: 4, ways: null, first: true, best: c === 'habits' ? undefined : 'May' }]) {
  const more = w.CHARTS[c].more(n); assert.ok(more.length >= 1 && more.length <= 2, c)
  assert.doesNotMatch(more.join(' '), /undefined|NaN/, c)
}
assert.equal(w.unit(1, 'projects a day'), 'project a day'); assert.equal(w.unit(3, 'messages'), 'messages'); filled(w.CONCLUSION, ['good', 'gap', 'next'])
assert.equal(w.FINDINGS.journey({ on: 317, total: 365 }), 'The traveller walked 317 of 365 days.'); assert.ok(s.private_warning === null || s.private_warning.trim())
const parts = { turns: [['date', 'week', 'title', 'text'], 3, 7], months: [['month', 'text'], 1, 12], glimmers: [['title', 'text'], 3, 5], stumbles: [['title', 'text', 'lesson'], 2, 6], lessons: [['text'], 3, 5], goals: [['title', 'from', 'to'], 2, 4] }
const ids = []
for (const [name, [keys, min, max]] of Object.entries(parts)) {
  assert.ok(s[name].length >= min && s[name].length <= max, `how many ${name}`)
  for (const x of s[name]) {
    filled(x, keys); assert.deepEqual(Object.keys(x).filter(k => k !== 'chart'), name === 'months' ? keys : ['id', ...keys])
    if (x.id) ids.push(x.id)
    assert.ok((x.text ?? '').split(/[.?!](?:\s|$)/).filter(Boolean).length <= 3, `too long: ${x.text}`) // two sentences, plus "My reading"
  }
}
// The character: a short tale, and three of each, with every chart's numbers in its line.
const who = s.character; filled(who, ['summary', 'story']); assert.ok(words(who.story) <= 90, 'the story is too long')
for (const name of ['strengths', 'weaknesses', 'advice']) {
  assert.equal(who[name].length, 3, name)
  for (const x of who[name]) {
    filled(x, ['id', 'title', 'text']); ids.push(x.id); assert.ok(words(x.title) <= 3, x.title)
    for (const n of !x.chart ? [] : x.chart.kind === 'change' ? [x.chart.from, x.chart.to] : [x.chart.value]) assert.match(x.text, new RegExp(`\\b${n}\\b`), `${n} is not in: ${x.text}`)
  }
}
assert.deepEqual(who.advice.map(a => a.for), who.weaknesses.map(x => x.id))
assert.equal(new Set(ids).size, ids.length)
for (const t of s.turns) { assert.match(t.date, /^2026-\d\d-\d\d$/); const d = new Date(t.date); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); assert.equal(t.week, d.toISOString().slice(0, 10)) }
for (const m of s.months) assert.match(m.month, /^2026-\d\d$/)
for (const [name, n] of [['questions', 3], ['carry', 2]]) { assert.equal(s[name].length, n); s[name].forEach(x => assert.ok(x.trim())) }

// The borrowed idea's own names appear nowhere in the skill. Written in halves so this file passes.
const banned = new RegExp(['MB' + 'TI', 'My' + 'ers', 'Socio' + 'nics'].join('|'), 'i')
for (const f of readdirSync(root, { recursive: true })) {
  if (/(^|\/)(\.git|__pycache__|fonts)(\/|$)|\.pyc$/.test(f) || !/\.\w+$|LICENSE$/.test(f)) continue
  assert.doesNotMatch(read(f), banned, f)
}
console.log('words: all checks passed')
