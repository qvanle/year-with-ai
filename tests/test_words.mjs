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
  const { title, text, chart } = s.conclusion[k]; filled(s.conclusion[k], ['title', 'text']); assert.ok(words(title) <= 3, title); assert.ok(words(text) <= 12, text)
  assert.ok(['change', 'share', 'count'].includes(chart.kind))
  for (const n of chart.kind === 'change' ? [chart.from, chart.to] : [chart.value]) assert.match(text, new RegExp(`\\b${n}\\b`), `${n} is not in: ${text}`)
}
// Every chart has two lines: what it says (12 words at most) and how to read it (10 at most), for a full year, a short
// history and a shared page.
const about = { on: 186, total: 365, walk: 9, rest: 4, quiet: 'August', peak: 10, night: 3, best: 'Wednesday', low: 'Sunday', weak: 'Speak up', value: 96, unit: 'saved changes', what: 'changes', code: true,
  features: 40, commits: 300, chats: 90, months: 12, done: 60, waiting: 12, pct: 83, from: 22, to: 61, date: '11 March', day: 'Wednesday', hour: 14, count: 4, month: 'September', family: 'Roadmakers', about: 'plan and deliver',
  close: 1, name: 'Harvest', start: true, lit: 7, grew: 5, say: w.fits('PFWR', 'The Pathfinder'), own: true, title: 'Asking for proof', of: 100,
  ways: ['Map', 'Close', 'Harvest', 'River'], text: s.conclusion.gap.text }
const charts = ['sun', 'good', 'gap', 'next', 'hours', 'week', 'months', 'endings', 'habits', 'calendar', 'weekhours', 'walks', 'turns', 'made', 'ends', 'craft', 'kind', 'sides', 'habitlines', 'mate', 'strengths', 'shadows', 'lights', 'stones', 'lessons', 'goals', 'type']
assert.deepEqual(Object.keys(w.CHARTS), charts)
for (const n of [about, { ...about, short: true }, { ...about, shared: true }, { ...about, short: true, shared: true }]) for (const kind of ['change', 'share', 'count']) {
  const say = charts.map(c => w.CHARTS[c].say({ ...n, kind })), read = charts.map(c => w.CHARTS[c].read({ ...n, kind }))
  say.forEach(l => assert.ok(l && words(l) <= 12 && !/undefined|NaN|null/.test(l), `what it says is too long or empty: ${l}`))
  read.forEach(l => assert.ok(l && words(l) <= 10 && !/undefined|NaN/.test(l), `how to read is too long or empty: ${l}`))
  assert.equal(new Set(say.slice(3)).size, say.length - 3); assert.ok(!say.includes(s.headline))
  if (n.shared) for (const c of ['sun', 'walks', 'made']) assert.doesNotMatch(w.CHARTS[c].say(n), /\bdays?\b.*\d|\d+ (of \d+ )?days/, c)
}
assert.equal(w.fits('PFWR', 'The Pathfinder'), 'Jumps in where the Pathfinder plans.')
for (const end of Object.values(w.ENDS)) for (const n of [{ code: true }, { guess: true }, { unlit: true }, {}]) assert.ok(words(end(n)) <= 20, end(n))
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
// The character: three of each, with every chart's numbers in its line. The legend of the type is fixed, not in the story.
const who = s.character; assert.deepEqual(Object.keys(who), ['strengths', 'weaknesses', 'advice'])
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
// Vietnamese: the same names, keys and functions.
const vi = await import('data:text/javascript,' + encodeURIComponent(read('assets/report/words.vi.js')))
const shape = v => v instanceof RegExp ? 'regexp' : typeof v === 'function' ? 'function' : Array.isArray(v) ? v.map(shape)
  : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, shape(v[k])])) : typeof v
// ONE holds the English singulars; Vietnamese has none.
assert.deepEqual(shape({ ...vi, ONE: {} }), shape({ ...w, ONE: {} }))
const short_ = l => words(l) <= 20 // Vietnamese takes more syllables than English takes words
for (const n of [about, { ...about, short: true }, { ...about, shared: true }]) for (const kind of ['change', 'share', 'count']) for (const c of charts) {
  const say = vi.CHARTS[c].say({ ...n, kind, month: 'Tháng 9', what: 'changes', title: 'Đòi bằng chứng', weak: 'Lên tiếng khi sai', best: 'Nói rõ điều cần', text: 'Chưa rõ đích.' }), read_ = vi.CHARTS[c].read({ ...n, kind, explain: '' })
  assert.ok(short_(say) && !/undefined|NaN|null/.test(say), say); assert.ok(words(read_) <= 16, read_)
}

// The words live in the two word files only. A sentence, or a lone word with a capital, is a word left behind.
const keys = /^(ArrowRight|ArrowLeft|ArrowUp|ArrowDown|Home|End|Enter|Escape|Content-Type|X-Share-Token|POST)$/
for (const f of ['charts.js', 'app.js', 'road.js', 'share.js']) {
  if (!readdirSync(new URL('assets/report', root)).includes(f)) continue
  const code = read('assets/report/' + f).replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '').replace(/^import .*$/gm, '')
  const left = [...code.matchAll(/'((?:\\.|[^'\\\n])*)'|`((?:\\.|[^`\\])*)`/g)].map(m => (m[1] ?? m[2]).replace(/\$\{[^}]*\}/g, ' '))
    // road.js keeps its English fallback for the gate, in case the word is missing.
    .filter(t => (/(^|[>.] )[A-Z][a-z]+ [a-z]+/.test(t) || /^[A-Z][a-z]+[.?!]?$/.test(t)) && !keys.test(t) && !/^(Plus Jakarta Sans|JetBrains Mono|M[-\d])/.test(t) && !(f === 'road.js' && /^On to/.test(t)))
  assert.deepEqual(left, [], `words outside the word files, in ${f}`)
}
console.log('words: all checks passed')
