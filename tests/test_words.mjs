// The fixed words and the invented story. Usage: node tests/test_words.mjs
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'

const root = new URL('..', import.meta.url), read = p => readFileSync(new URL(p, root), 'utf8')
const w = await import('data:text/javascript,' + encodeURIComponent(read('assets/report/words.js')))
const vi = await import('data:text/javascript,' + encodeURIComponent(read('assets/report/words.vi.js')))
const words = t => t.trim().split(/\s+/).length
const filled = (o, keys) => keys.forEach(k => assert.ok(typeof o[k] === 'string' && o[k].trim(), `empty: ${k} in ${JSON.stringify(o)}`))

assert.deepEqual(w.TABS.map(t => t.id), ['recap', 'journey', 'achievements', 'glimmers', 'stumbles', 'wisdom', 'character'])
w.TABS.forEach(t => filled(t, ['name', 'day', 'night']))
assert.equal(w.title(11), 'One year'); assert.equal(w.title(10), 'One road')
assert.equal(w.opening('recap', 'day', 3), 'One road. Every turn in the road.')
for (const t of w.TABS) for (const world of ['day', 'night']) assert.doesNotMatch(w.opening(t.id, world, 3), /year/i)

const READ_KEYS = ['sun', 'hours', 'week', 'months', 'endings', 'calendar', 'weekhours', 'walks', 'turns', 'made', 'ends', 'craft', 'sides', 'habitlines']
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

// Every chart has a line that says what it shows (25 words at most) and, where needed, how to read it (14 at most), for a
// full year, a short history and a shared page. An empty line is not drawn.
const about = { on: 186, total: 365, walk: 9, rest: 4, quiet: 'August', peak: 10, night: 3, best: 'Wednesday', low: 'Sunday', weak: 'Speak up', n: 0, value: 96, unit: 'saved changes', what: 'changes', code: true,
  features: 40, commits: 300, chats: 90, months: 12, done: 60, waiting: 12, pct: 83, from: 22, to: 61, date: '11 March', day: 'Wednesday', hour: 14, count: 4, month: 'September', family: 'Roadmakers', about: 'plan and deliver',
  close: 1, name: 'Harvest', start: true, lit: 7, grew: 5, say: w.fits('PFWR', 'The Pathfinder'), own: true, title: 'Asking for tests', of: 100,
  ways: ['Map', 'Close', 'Harvest', 'River'], text: '71 of 100 requests did not say what done means.' }
const charts = ['sun', 'good', 'gap', 'next', 'hours', 'week', 'months', 'endings', 'habits', 'calendar', 'weekhours', 'walks', 'turns', 'made', 'ends', 'craft', 'kind', 'sides', 'habitlines', 'mate', 'strengths', 'shadows', 'lights', 'stones', 'lessons', 'goals', 'type']
assert.deepEqual(Object.keys(w.CHARTS), charts)
for (const n of [about, { ...about, short: true }, { ...about, shared: true }, { ...about, short: true, shared: true }]) for (const kind of ['change', 'share', 'count']) {
  const say = charts.map(c => w.CHARTS[c].say({ ...n, kind })), read = charts.map(c => w.CHARTS[c].read({ ...n, kind }))
  say.forEach((l, i) => assert.ok(!!l !== ['strengths', 'shadows'].includes(charts[i]) && words(l) <= 25 && !/undefined|NaN|null/.test(l), `${charts[i]} says: ${l}`))
  read.forEach(l => assert.ok(words(l) <= 14 && !/undefined|NaN/.test(l), `how to read is too long: ${l}`))
  const own = say.slice(3).filter(Boolean).filter((l, i, all) => l !== w.CHARTS.habits.say({ ...n, kind }) || all.indexOf(l) === i)
  assert.equal(new Set(own).size, own.length)
  if (n.shared) for (const c of ['sun', 'walks', 'made']) assert.doesNotMatch(w.CHARTS[c].say(n), /\bdays?\b.*\d|\d+ (of \d+ )?days/, c)
}
assert.equal(w.fits('PFWR', 'The Pathfinder'), 'This kind is strong where the Pathfinder is still weak. Work with them or learn from them.')
for (const set of [w, vi]) {
  for (const h of Object.values(set.HABITS)) { filled(h, ['name', 'short', 'question', 'advice']); assert.ok(words(h.short) <= (set === w ? 4 : 5), h.short); assert.ok(h.said(55, 30).includes('30') && h.said(55, null).includes('55') && !h.said(55, null).includes('30')) }
  assert.equal(set.LEVELS.length, 4); filled(set.CHANGE, ['better', 'same', 'worse']); filled(set.LEARN, ['M', 'P']); filled(set.LINKS, ['good', 'gap', 'next']); filled(set.MATE_ROWS, ['begin', 'lead', 'look'])
  // The conclusions the page writes itself.
  const made = [set.FINDINGS.habits({ strong: [{ id: 'focus' }, { id: 'clear' }], grew: { id: 'clear', from: 30, to: 55 }, weak: { id: 'understand', value: 18 } }),
    set.FINDINGS.journey({ on: 317, total: 365, walk: 51, rest: 7 }), set.FINDINGS.achievements({ code: true, features: 278, commits: 1131, from: 22, to: 61 }), set.FINDINGS.achievements({ code: false, chats: 90, months: 4 })]
  const long = set === w ? 1 : 1.7
  for (const f of made) { assert.ok(words(f.title) <= 12 * long, f.title); assert.ok(words(f.text) <= 60 * long, f.text); assert.ok(!/undefined|NaN|null/.test(f.title + f.text), f.text) }
  made.forEach(f => assert.ok(f.advice, f.title))
}
for (const end of Object.values(w.ENDS)) for (const n of [{ code: true }, { guess: true }, { unlit: true }, {}]) assert.ok(words(end(n)) <= 20, end(n))
assert.equal(w.unit(1, 'projects a day'), 'project a day'); assert.equal(w.unit(3, 'messages'), 'messages'); filled(w.CONCLUSION, ['good', 'gap', 'next'])

// The invented story, in both languages: its shape, limits in words, and numbers that stand in its sentences.
const RIDDLES = ['Ai', 'Đích đến', 'Mang theo', 'Nói đích', 'Tính trước', 'Bằng chứng', 'Then', 'Who', 'Say done']
for (const set of [w, vi]) for (const v of [...Object.values(set.LABELS), ...Object.values(set.HABITS).flatMap(h => [h.name, h.short])]) assert.ok(!RIDDLES.includes(v), `riddle label: ${v}`)
for (const [lang, file, long] of [['en', 'sample_story.json', 1], ['vi', 'sample_story.vi.json', 1.7]]) {
  const s = JSON.parse(read('tests/' + file)), ids = []
  const fits = (t, n, what) => assert.ok(t?.trim() && words(t) <= n * long, `${lang} ${what}: ${words(t || '')} words: ${t}`)
  const numbers = (text, c) => { for (const n of !c ? [] : c.kind === 'change' ? [c.from, c.to] : [c.value]) assert.match(text, new RegExp(`\\b${n}\\b`), `${n} is not in: ${text}`) }
  const of = (name, min, max) => { assert.ok(s[name].length >= min && s[name].length <= max, `how many ${name}`); s[name].forEach(x => x.id && ids.push(x.id)); return s[name] }
  assert.deepEqual(Object.keys(s).filter(k => k !== 'lang').sort(), ['headline', 'about', 'conclusion', 'findings', 'private_warning', 'turns', 'months', 'glimmers', 'stumbles', 'lessons', 'questions', 'character', 'reads'].sort())
  fits(s.headline, 14, 'headline'); assert.ok(s.private_warning === null || s.private_warning.trim())
  for (const k of ['good', 'gap', 'next']) {
    const c = s.conclusion[k]; fits(c.title, 8, k); fits(c.text, 20, k); numbers(c.text, c.chart); assert.ok(c.text.split(/[.?!](?:\s|$)/).filter(Boolean).length <= 2, c.text)
    if (c.chart.kind === 'share') { assert.equal(c.chart.parts.length, 2); c.chart.parts.forEach(t => fits(t, 4, 'part')) }
  }
  assert.deepEqual(Object.keys(s.findings).sort(), ['achievements', 'glimmers', 'habits', 'journey', 'stumbles'])
  for (const [k, f] of Object.entries(s.findings)) { fits(f.title, 12, k); fits(f.text, 60, k); fits(f.advice, 20, k) }
  assert.deepEqual(Object.keys(s.reads), READ_KEYS); for (const [k, t] of Object.entries(s.reads)) fits(t, 30, 'reads ' + k)
  for (const x of of('turns', 3, 7)) {
    fits(x.title, 6, 'title'); fits(x.text, 25, 'turn'); fits(x.reason, 20, 'reason'); fits(x.advice, 20, 'advice'); assert.match(x.date, /^2026-\d\d-\d\d$/)
    const d = new Date(x.date); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); assert.equal(x.week, d.toISOString().slice(0, 10))
  }
  for (const m of of('months', 1, 12)) { assert.match(m.month, /^2026-\d\d$/); filled(m, ['text']) }
  const moment = (x, parts) => { fits(x.title, 8, 'title'); assert.match(x.date, /^2026-\d\d-\d\d$/); for (const [k, n] of parts) fits(x[k], n, k) }
  const good = of('glimmers', 2, 3); good.forEach(x => moment(x, [['scene', 30], ['did', 30], ['result', 30], ['why', 25], ['again', 25]]))
  assert.equal(new Set(good.map(x => x.date.slice(0, 7))).size, good.length, 'different months')
  const falls = of('stumbles', 2, 4)
  for (const x of falls) { moment(x, [['scene', 30], ['cost', 30], ['sign', 25]]); numbers(x.cost, x.chart); assert.equal(!x.lesson, s.lessons.some(l => l.about.includes(x.id)), 'a lesson or one sentence: ' + x.id) }
  for (const x of of('lessons', 3, 3)) {
    fits(x.title, 8, 'title'); fits(x.happened, 35, 'happened'); fits(x.why, 25, 'why'); fits(x.weak, 20, 'weak'); fits(x.better, 35, 'better'); fits(x.say, 30, 'say'); fits(x.check, 4, 'check')
    assert.equal(x.steps.length, 3); x.steps.forEach(t => fits(t, 20, 'step')); assert.doesNotMatch(x.say, /\.\.\.|…|\[/, 'a sentence to copy has nothing to fill in')
    const m = x.measure; fits(m.what, 10, 'what'); filled(m, ['unit']); assert.ok(m.today <= m.of && m.goal <= m.of && m.today !== m.goal)
    assert.ok(x.about.every(id => falls.some(f => f.id === id)))
  }
  assert.ok(s.lessons[0].about.some(id => s.conclusion.gap.about.includes(id)), 'the first lesson solves the gap')
  assert.equal(s.questions.length, 3); for (const q of s.questions) { fits(q.ask, 20, 'ask'); fits(q.why, 20, 'why'); assert.ok(q.about.every(id => falls.some(f => f.id === id))) }
  const who = s.character; assert.deepEqual(Object.keys(who), ['strengths', 'weaknesses', 'advice'])
  for (const name of ['strengths', 'weaknesses', 'advice']) { assert.equal(who[name].length, 3, name); for (const x of who[name]) { ids.push(x.id); fits(x.title, 6, 'title'); fits(x.text, 30, name); numbers(x.text, x.chart) } }
  assert.deepEqual(who.advice.map(a => a.for), who.weaknesses.map(x => x.id))
  who.advice.forEach((a, i) => assert.ok(a.text.includes(s.lessons[i].title), `advice names its lesson: ${a.text}`))
  assert.equal(new Set(ids).size, ids.length)
  for (const part of ['turns', 'glimmers', 'stumbles', 'lessons']) s[part].forEach(x => assert.ok(!RIDDLES.includes(x.title), x.title))
}

// The page's own conclusion under each chart, in every case of its numbers.
for (const set of [w, vi]) {
  assert.deepEqual(Object.keys(set.READS), READ_KEYS)
  const long = set === w ? 1 : 1.7
  for (const n of [{}, { on: 300, total: 365, peak: 21, night: 30, bestValue: 40, lowValue: 5, value: 90, months: 6, waiting: 20, chats: 90, weekend: 5, walk: 40, rest: 2, count: 5, code: true, features: 10, commits: 90, pct: 90, from: 10, to: 60, close: 1, grew: 6, lit: 7 },
    { on: 50, total: 365, peak: 10, night: 2, bestValue: 8, lowValue: 5, value: 10, total_: 0, months: 6, waiting: 0, weekend: 50, walk: 5, rest: 9, count: 0, code: false, pct: 30, from: 60, to: 10, close: 0, grew: 0, lit: 7, chats: 9 }])
    for (const k of READ_KEYS) { const t = set.READS[k](n); assert.ok(t && words(t) <= 30 * long && !/undefined|NaN|null|\d/.test(t), `${k}: ${t}`) }
  for (const k of ['recap', 'journey', 'achievements', 'glimmers', 'stumbles', 'wisdom']) assert.equal(set.ENDS[k]({}), '')
}

// The borrowed idea's own names appear nowhere in the skill. Written in halves so this file passes.
const banned = new RegExp(['MB' + 'TI', 'My' + 'ers', 'Socio' + 'nics'].join('|'), 'i')
for (const f of readdirSync(root, { recursive: true })) {
  if (/(^|\/)(\.git|__pycache__|fonts)(\/|$)|\.pyc$/.test(f) || !/\.\w+$|LICENSE$/.test(f) || statSync(new URL(f, root)).isDirectory()) continue
  assert.doesNotMatch(read(f), banned, f)
}
// Vietnamese: the same names, keys and functions.
const shape = v => v instanceof RegExp ? 'regexp' : typeof v === 'function' ? 'function' : Array.isArray(v) ? v.map(shape)
  : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, shape(v[k])])) : typeof v
// ONE holds the English singulars; Vietnamese has none.
assert.deepEqual(shape({ ...vi, ONE: {} }), shape({ ...w, ONE: {} }))
const short_ = l => words(l) <= 42 // Vietnamese takes more syllables than English takes words
for (const n of [about, { ...about, short: true }, { ...about, shared: true }]) for (const kind of ['change', 'share', 'count']) for (const c of charts) {
  const say = vi.CHARTS[c].say({ ...n, kind, month: 'Tháng 9', what: 'changes', title: 'Đòi bằng chứng', weak: 'Lên tiếng khi sai', best: 'Nói rõ điều cần', text: 'Chưa rõ đích.' }), read_ = vi.CHARTS[c].read({ ...n, kind, explain: '' })
  assert.ok(short_(say) && !/undefined|NaN|null/.test(say), say); assert.ok(words(read_) <= 24, read_)
}

// The words live in the two word files only. A sentence, or a lone word with a capital, is a word left behind.
const keys = /^(ArrowRight|ArrowLeft|ArrowUp|ArrowDown|Home|End|Enter|Escape|Content-Type|X-Share-Token|POST)$/
for (const f of ['charts.js', 'app.js', 'road.js', 'share.js', 'publish.js']) {
  if (!readdirSync(new URL('assets/report', root)).includes(f)) continue
  const code = read('assets/report/' + f).replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '').replace(/^import .*$/gm, '')
  const left = [...code.matchAll(/'((?:\\.|[^'\\\n])*)'|`((?:\\.|[^`\\])*)`/g)].map(m => (m[1] ?? m[2]).replace(/\$\{[^}]*\}/g, ' '))
    // road.js keeps its English fallback for the gate, in case the word is missing.
    .filter(t => (/(^|[>.] )[A-Z][a-z]+ [a-z]+/.test(t) || /^[A-Z][a-z]+[.?!]?$/.test(t)) && !keys.test(t) && !/^(Plus Jakarta Sans|JetBrains Mono|M[-\d])/.test(t) && !(f === 'road.js' && /^On to/.test(t)))
  assert.deepEqual(left, [], `words outside the word files, in ${f}`)
}

// Words added for people who are no programmers: each way has its plain end, each number on a picture its noun.
for (const set of [w, vi]) {
  for (const t of set.TABS) filled(t, ['holds'])
  for (const side of Object.values(set.SIDES)) for (const way of Object.values(side.ways)) filled(way, ['end'])
  filled(set.SENTENCES, ['youAre', 'theyAre']); assert.ok(set.TEXT.sunRing)
  assert.match(set.TEXT.sunTurns(5), /5/); assert.match(set.TEXT.nightShare(2), /2%/)
  for (const k of ['messages', 'changes', 'chats', 'lines', 'added']) assert.ok(set.TEXT.pictured(958, k).startsWith('958 '), k)
  const read = { read: 90, all: 285, ok: 75, pct: 83 }
  assert.match(set.CHARTS.ends.say(read), /75.*90|90.*285.*75/); assert.doesNotMatch(set.CHARTS.ends.say(read), /83|%/)
  assert.match(set.CHARTS.endings.say({ chats: 90, done: 60, waiting: 12, all: 285 }), /285/)
}
assert.equal(vi.TEXT.pictured(9700, 'lines'), '9,7 nghìn dòng lệnh')
assert.notEqual(w.CONCLUSION.gap, 'Weakest point')
// Every place is drawn whole, by day and by night, wide and narrow: no shape has a missing number or colour.
const land = await import('data:text/javascript,' + encodeURIComponent(read('assets/report/world.js')))
for (const t of w.TABS) for (const world of ['day', 'night']) for (const [width, height] of [[1440, 520], [768, 460], [390, 420]]) for (const open of [false, true]) assert.doesNotMatch(JSON.stringify(land.scene(t.id, world, width, height, open)), /NaN|undefined/, `${t.id}, ${world}, ${width}`)
console.log('words: all checks passed')
