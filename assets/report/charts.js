// The content of the seven tabs, in pictures. The drawing language follows the logo: dots joined by lines.
// All text goes in as text, never as HTML. Colours come from style.css.
import { TALES } from './tales.js'
import { emblem as portrait } from './people.js'
import * as world from './world.js'
import { CHANGE, CHARTS, companion, CONCLUSION, CRAFT_UNITS, EMPTY, ENDS, FINDINGS, FIRST_STEPS, FAMILIES, fits, HABITS, LABELS as L, LEARN, LEVELS, LINKS, MATE_ROWS, MONTHS, MONTHS_LETTER, MONTHS_SHORT, num, OF100, OUTCOMES, READS, SENTENCES, SIDES, SKY, TEXT as T, TYPES, unit, UNITS, WEEK, WEEK_LETTER, WEEK_SHORT } from './words.js'

export const $ = (t, p = {}, ...kids) => { const e = document.createElement(t); set(e, p); e.append(...kids.flat(9).filter(k => k != null && k !== false)); return e }
export const S = (t, p = {}, ...kids) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); set(e, p); e.append(...kids.flat(9).filter(k => k != null && k !== false)); return e }
function set(e, p) { for (const [k, v] of Object.entries(p)) if (v == null || v === false) continue; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v) }

const tip = document.getElementById('tip')
export const hint = what => ({ onpointerenter: e => show(e, what), onpointerleave: hide, onfocus: e => show(e, what), onblur: hide, onclick: e => show(e, what) })
// What the box says: one line of text, or a quiet title with one row for each count.
const box = (title, ...rows) => ({ title, rows: rows.filter(Boolean) })
const counts = (n, label) => [num(n), unit(n, label)]
const cap = t => t ? t[0].toUpperCase() + t.slice(1) : t
let held = null
// The box stands above its mark, or under it where it would cover the month names or leave the window.
function show(e, what) {
  hide()
  const mark = e.target.closest?.('.hit') || e.target
  tip.replaceChildren(...typeof what === 'string' ? [$('p', {}, what)]
    : [$('p', { class: 'tip-title' }, what.title), ...what.rows.map(([n, noun]) => $('p', { class: 'tip-row' }, $('b', {}, n), $('span', {}, noun)))])
  tip.hidden = false; held = mark; mark.classList.add('held')
  const r = mark.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, middle = r.x + r.width / 2
  const x = Math.max(8, Math.min(document.documentElement.clientWidth - w - 8, middle - w / 2))
  const names = [...(mark.ownerSVGElement?.querySelectorAll('text.axis') || [])].map(t => t.getBoundingClientRect())
  const over = top => names.filter(n => n.bottom > top && n.top < top + h && n.right > x && n.left < x + w)
  let top = r.top - h - 10, below = false, far = false
  if (top < 4 || over(top).length) {
    const under = r.bottom + 10, lifted = Math.min(...over(top).map(n => n.top)) - h - 6
    if (under + h < innerHeight && !over(under).length) { top = under; below = true }
    // Month names on both sides: it goes above them, and the ring alone says which mark it is.
    else if (lifted >= 4 && Number.isFinite(lifted)) { top = lifted; far = true }
    else if (under + h < innerHeight) { top = under; below = true }
  }
  tip.classList.toggle('below', below); tip.classList.toggle('far', far); tip.style.left = x + 'px'; tip.style.top = Math.max(4, top) + 'px'
  tip.style.setProperty('--at', Math.max(12, Math.min(w - 12, middle - x)) + 'px')
}
export function hide() { tip.hidden = true; held?.classList.remove('held'); held = null }
// A tip that a tap opened goes when the reader scrolls or touches anything else.
addEventListener('scroll', hide, { passive: true }); addEventListener('pointerdown', e => e.target.closest?.('.hit') || hide())
async function copy(text, label) { try { await navigator.clipboard.writeText(text); label.textContent = L.copied } catch { label.textContent = L.byHand } setTimeout(() => label.textContent = label.dataset.t, 2200) }

const parts = d => d.split('-').map(Number)
const nice = d => { const [, m, day] = parts(d); return T.date(day, m - 1) }
const monthOf = m => +m.slice(5, 7) - 1
const monthName = m => MONTHS[monthOf(m)]
const utc = d => { const [y, m, day] = parts(d); return Date.UTC(y, m - 1, day) }
const iso = t => new Date(t).toISOString().slice(0, 10)
const monday = d => iso(utc(d) - ((new Date(utc(d)).getUTCDay() + 6) % 7) * 864e5)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const sum = a => a.reduce((x, y) => x + y, 0)

// Drawings are one unit to one pixel, so they are drawn again when their width changes.
const draws = new WeakMap()
const sizes = new ResizeObserver(all => all.forEach(({ target }) => paint(target)))
function paint(box, again) {
  const w = Math.floor(box.clientWidth), d = draws.get(box)
  if (!w || !d || (w === d.w && !again)) return
  d.w = w; hide()
  const had = [...box.querySelectorAll('.hit')].indexOf(document.activeElement)
  box.replaceChildren(d.draw(w))
  if (had >= 0) box.querySelectorAll('.hit')[had]?.focus()
}
function fluid(draw, cls) { const box = $('div', { class: 'fluid' + (cls ? ' ' + cls : '') }); draws.set(box, { draw }); sizes.observe(box); return box }
export function clear() { sizes.disconnect(); hide() }

const svg = (w, h, label, ...kids) => S('svg', { width: w, height: h, viewBox: `0 0 ${w} ${h}`, role: 'group', 'aria-label': label }, kids)
const text = (x, y, s, p = {}) => S('text', { x, y, 'text-anchor': 'middle', ...p }, s)
const dot = (x, y, r, cls, p = {}) => S('circle', { cx: x, cy: y, r, class: cls, ...p })
const path = (d, cls, p = {}) => S('path', { d, class: cls, ...p })
const through = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('')

// A part that can be pointed at or reached with the keyboard.
function hit(node, label) { set(node, { role: 'img', 'aria-label': label, ...hint(label) }); node.classList.add('hit'); return node }
// One tab stop for a whole chart; the arrows walk inside it.
function rove(nodes, across = 1, down = 1) {
  nodes.forEach((n, i) => {
    n.setAttribute('tabindex', i ? -1 : 0)
    n.addEventListener('keydown', e => {
      const to = { ArrowRight: i + across, ArrowLeft: i - across, ArrowDown: i + down, ArrowUp: i - down, Home: 0, End: nodes.length - 1 }[e.key]
      if (to == null) return
      e.preventDefault(); const next = nodes[clamp(to, 0, nodes.length - 1)]
      nodes.forEach(x => x.setAttribute('tabindex', -1)); next.setAttribute('tabindex', 0); next.focus()
    })
  })
  return nodes
}

const empty = key => $('p', { class: 'empty' }, $('i'), EMPTY[key])
// A small mark for a legend: the same shape and class as in the drawing.
const key = (label, ...shapes) => $('span', {}, S('svg', { width: 18, height: 18, viewBox: '-9 -9 18 18', 'aria-hidden': 'true' }, shapes), label)

// ---- The character of the tale. What the story leaves out, the type fills with its own fixed words.
function character_(d, s) {
  const t = d.type, type = !t.first_steps && t.code ? TYPES[t.code] : null, c = s.character || {}, fixed = TALES[t.first_steps ? 'FIRST' : t.code] || {}
  // With stumbles hidden on a shared page, the person's own weaknesses stay at home.
  const own = { strengths: !!c.strengths?.length, weaknesses: !!c.weaknesses?.length && !(d.shared && d.stumbles_shown === false) }
  // The legend belongs to the type, not to the year: the story of a person has no part in it.
  const tale = fixed.tale || '', opening = fixed.short || tale.match(/[^.?!]+[.?!]+/g)?.slice(0, 2).join('').trim() || tale
  return { type, tale, opening, own,
    strengths: own.strengths ? c.strengths : fixed.strengths || (type ? [{ text: type.gift }] : []),
    weaknesses: own.weaknesses ? c.weaknesses : fixed.weaknesses || (type ? [{ text: type.shadow }] : []),
    advice: (own.weaknesses ? c.advice : fixed.advice) || [] }
}
// Three marks: a sun for a strength, a shadow for a weakness, a flag for advice.
const sign = k => S('svg', { class: 'sign-' + k, viewBox: '-10 -10 20 20', 'aria-hidden': 'true' }, k === 'strength' ? [dot(0, 0, 4.5, 'f1'), path('M0-9v2.5M0 6.5V9M-9 0h2.500M6.500 0H9M-6.400-6.400l1.800 1.800M4.600 4.600l1.800 1.800M6.400-6.400l-1.800 1.800M-4.600 4.600l-1.800 1.800', 's1')]
  : k === 'weakness' ? [dot(2.5, 2.5, 6.5, 'fm'), dot(-2, -2, 6.5, 'ring-grey')] : [path('M-5 9V-9', 's1'), path('M-5-9H7L3-4.5L7 0H-5Z', 'f1')])

// ---- Recap
// The end of the page: who the traveller is, in a few lines.
function short_(d, s) {
  const c = character_(d, s), t = d.type, two = c.opening
  const w = c.weaknesses[0], advice = c.advice.find(a => w?.id && a.for === w.id) || c.advice[0]
  const line = (k, x) => x && $('li', {}, sign(k), $('span', { class: 'kindname' }, L[k]), $('span', { class: 'tale' }, x.title || x.text))
  if (!t.code && !t.first_steps) return who(t)
  return [c.type && emblem(t.code, 'middle'), who(t), t.code && !t.first_steps && letters(t), two && $('p', { class: 'tale two' }, two),
    c.type && $('ul', { class: 'three' }, line('strength', c.strengths[0]), line('weakness', w), line('advice', advice))]
}

// A part of a picture that can be pointed at or reached with the keyboard: `short` is the tip, `sentence` the full words.
function tap(node, sentence, short = sentence) { set(node, { role: 'img', 'aria-label': sentence, ...hint(short) }); node.classList.add('hit'); return node }
// A mark that puts its sentence into the kept place when it is tapped, clicked or entered.
function pick(node, sentence, short, run) {
  tap(node, sentence, short); set(node, { role: 'button', onclick: run, onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run() } } })
  return node
}
// All sentences lie on one another and one of them shows, so the place is as high as the longest and never changes.
function kept(list, at = 0) {
  const all = list.map(x => $('p', {}, x)), show = i => all.forEach((p, k) => p.classList.toggle('on', k === i))
  show(at)
  return { box: $('div', { class: 'said kept', 'aria-live': 'polite' }, all), show }
}

// Every chart: its name and two lines, what it says about this traveller and how to read it.
let mode = {}
const lines = (chart, n) => {
  const all = { ...mode, ...n }, say = CHARTS[chart].say(all), read = CHARTS[chart].read(all)
  return (say || read) && $('p', { class: 'explain' }, say && $('span', { class: 'say' }, say), ' ', read && $('span', { class: 'read' }, read))
}
const picture = (tab, cls, chart, n, name, ...kids) => $('div', { class: `picture ${cls}`, 'data-chart': chart }, name && $('h2', {}, name), lines(chart, n), kids, tab && more(tab))
// A link in words to where there is more; `stop` names the place on that page where the reader should arrive.
const more = (tab, words = T.openTab(tab), stop) => $('a', { class: 'more', href: '#' + tab, 'data-stop': stop }, words)

// What a picture says about how this person works, under it. One form everywhere.
function concl(text, advice, label = L.conclusion) {
  return (text || advice) && $('div', { class: 'concl' }, $('p', { class: 'concl-label' }, label), text && $('p', {}, text), advice && part(L.todo, $('p', {}, advice)))
}
const part = (label, ...body) => $('div', { class: 'named-part' }, $('h4', {}, label), body)
// The story's conclusion for a chart, or else the page's own. Where a shared page holds no exact numbers, always its own.
const UNSHARED = ['sun', 'hours', 'walks', 'calendar']
const reading = (d, s, key, n, advice) => concl(!(d.shared && UNSHARED.includes(key)) && s.reads?.[key] || READS[key]({ ...n, shared: !!d.shared }), advice)
// The conclusion about the person: larger, with its own title.
function verdictAbout(f, label) {
  const x = typeof f === 'string' ? { text: f } : f
  return x && (x.title || x.text) && $('div', { class: 'concl big' }, $('p', { class: 'concl-label' }, label), x.title && $('h3', {}, x.title), x.text && $('p', {}, x.text), x.advice && part(L.todo, $('p', {}, x.advice)))
}
const summary = f => { const x = verdictAbout(f, L.allInAll); return x && $('section', { class: 'allinall' }, x) }

// ---- Numbers with their nouns on the picture: two bars, a hundred dots with both parts named, or one dot each.
const unitOf = c => c.unit || (c.of === 100 || OF100.test(c.unit || '') ? L.of100 : '')
const bar = (words, share, cls) => $('li', { class: cls }, $('span', {}, words), $('i', { style: `width:${Math.max(3, Math.round(share * 100))}%` }))
const dotted = (n, filled, cols = 10, step = 12) => S('svg', { class: 'dotted', viewBox: `0 0 ${cols * step} ${Math.ceil(n / cols) * step}`, style: `width:${cols * step}px`, 'aria-hidden': 'true' },
  Array.from({ length: n }, (_, i) => dot((i % cols + .5) * step, (Math.floor(i / cols) + .5) * step, i < filled ? step * .38 : step * .22, i < filled ? 'f1' : 'fq')))
const mark = cls => S('svg', { viewBox: '-8 -8 16 16', 'aria-hidden': 'true' }, dot(0, 0, cls === 'f1' ? 6 : 4, cls))
function pictured(c, goal) {
  const u = unitOf(c)
  if (c.kind === 'change' && goal) return $('div', { class: 'pictured walkto' },
    S('svg', { viewBox: '0 0 300 66', 'aria-hidden': 'true' }, path('M26 52C80 46 110 66 160 50S230 30 270 36', 'trailway'), walker(14, 50), path('M272 38V6', 's1'), path('M272 6h24l-7 8l7 8h-24Z', 'f1')),
    $('p', {}, $('span', {}, T.todayAt(c.from, u)), $('span', {}, T.targetAt(c.to, u))))
  if (c.kind === 'change') { const top = Math.max(c.from, c.to, 1); return $('ul', { class: 'pictured bars' }, bar(T.startAt(c.from, u), c.from / top, 'was'), bar(T.nowAt(c.to, u), c.to / top, 'is')) }
  if (c.kind === 'share') {
    const all = c.of || 100, filled = Math.round(c.value / all * 100), words = c.parts?.length === 2
    return $('div', { class: 'pictured share-of' }, dotted(100, filled), $('ul', {}, $('li', {}, mark('f1'), words ? T.part(c.value, c.parts[0]) : T.hundred(c.value, c.unit)), words && $('li', {}, mark('fq'), T.part(all - c.value, c.parts[1]))))
  }
  const n = Math.min(120, Math.round(c.value))
  return $('div', { class: 'pictured count-of' }, dotted(n, n, Math.min(20, Math.max(1, n))), $('p', {}, T.part(c.value, c.unit || '')))
}
function walker(x, y) { const g = S('g', { class: 'man' }); g.innerHTML = world.traveller(x, y, 1.4, 'currentColor'); return g }

// A day is [date, messages, changes]; on a shared page it is [date, level]. Both become the same five steps, 0 is rest.
function steps(d) {
  if (d.shared) return x => x[1]
  // By rank, 1 to 5: the same rule as share.py, so both pages draw the same sun.
  const some = d.days.map(x => x[1] + x[2]).filter(Boolean)
  return x => { const v = x[1] + x[2]; return v ? Math.ceil(5 * some.filter(o => o <= v).length / some.length) : 0 }
}
const how = level => !level ? L.rest : level >= 3 ? L.busyDay : L.quietDay

// The year as a sun by day and a moon with rays by night: one ray for each day, clockwise from January.
function year(d, turns) {
  const y = d.year, first = Date.UTC(y, 0, 1), length = (Date.UTC(y + 1, 0, 1) - first) / 864e5
  const dayOf = day => Math.round((utc(day) - first) / 864e5)
  const level = steps(d)
  const marks = turns.filter(t => t.date >= d.covered.first && t.date <= d.covered.last).map((t, i) => ({ ...t, i: i + 1 }))
  const told = kept(marks.map(t => T.turnShown(nice(t.date), t.title, t.text)))
  let chosen = 0
  // With less than half a year the sun is turned, so that the days walked stand at the top.
  const off = dayOf(d.covered.last) - dayOf(d.covered.first) < length / 2 ? (dayOf(d.covered.first) + dayOf(d.covered.last)) / 2 : 0
  const drawing = fluid(W => {
    const size = Math.min(620, W), R = size / 2, rim = R - 9, mark = R - 42, far = R - 57, near = Math.max(62, R * .37), disc = near - 8
    const turn = day => day / length * 2 * Math.PI, angle = day => turn(day - off), at = (a, r) => [R + Math.sin(a) * r, R - Math.cos(a) * r]
    const xy = (a, r) => at(a, r).map(v => v.toFixed(1)).join(' ')
    // Days are grouped on a narrow screen so that no ray gets thinner than 1.5 px.
    const each = Math.max(1, Math.ceil(2 / (turn(1) * near))), rays = [], dots = [], nodes = [], tips = {}
    for (let i = 0; i < d.days.length; i += each) {
      const group = d.days.slice(i, i + each)
      const a = angle(dayOf(group[0][0])), span = turn(group.length), mid = a + span / 2, v = sum(group.map(level)) / group.length
      const reach = v ? near + 8 + v / 5 * (far - near - 8) : near + 3
      group.forEach(x => tips[x[0]] = reach)
      if (v) {
        const thin = 1.5, wide = Math.max(thin, span * reach * .7)
        const p = (r, w, side) => xy(mid + side * w / 2 / r, r)
        rays.push(`M${p(near, thin, -1)}L${p(reach - wide / 2, wide, -1)}Q${xy(mid, reach + wide / 2)} ${p(reach - wide / 2, wide, 1)}L${p(near, thin, 1)}Z`)
      } else dots.push(at(mid, near + 2.5))
      const when = group.length > 1 ? T.span(nice(group[0][0]), nice(group.at(-1)[0])) : nice(group[0][0])
      const m = sum(group.map(x => x[1])), c = sum(group.map(x => x[2]))
      const told = d.shared ? how(Math.round(v) || (v ? 1 : 0)) : T.dayCounts(m, c)
      const inBox = d.shared ? box(when, ['', told]) : box(when, ...m || c ? [m && counts(m, L.messages), c && counts(c, L.changes)] : [['', cap(L.rest)]])
      nodes.push(tap(path(`M${xy(a, near - 4)}L${xy(a, far)}L${xy(a + span, far)}L${xy(a + span, near - 4)}Z`, 'none'), T.sentence(when, told), inBox)); nodes.at(-1).dataset.v = v / 5
    }
    rove(nodes)
    // Turning points sit on the rim; close ones move apart so that the numbers never touch.
    const gap = 25 / mark; let last = -9
    const turned = marks.map(t => {
      const real = angle(dayOf(t.date) + .5), a = last = Math.max(real, last + gap), [x, y] = at(a, mark)
      return [path(`M${xy(real, (tips[t.date] || near) + 3)}L${xy(a, mark - 11)}`, 'lead'),
        pick(S('g', { 'aria-current': chosen === t.i - 1 ? 'true' : null }, dot(x, y, 15, 'none'), dot(x, y, 11, 'turned'), text(x, y + 4, t.i, { class: 'num' })),
          T.turnMark(t.i, nice(t.date), t.title, t.text), T.tip(nice(t.date), t.title), () => { chosen = t.i - 1; told.show(chosen) })]
    })
    rove(turned.map(t => t[1]))
    const months = MONTHS.map((name, i) => {
      const a = angle((Date.UTC(y, i, 1) + Date.UTC(y, i + 1, 1) - 2 * first) / 2 / 864e5), [x, py] = at(a, rim), inside = name && d.months.some(m => +m.month.slice(5) === i + 1)
      return [text(Math.min(size - 14, Math.max(14, x)), py + 4, MONTHS_SHORT[i], { class: inside ? 'axis' : 'axis off', 'aria-hidden': 'true' }),
        path(`M${xy(angle((Date.UTC(y, i, 1) - first) / 864e5), far + 3)}L${xy(angle((Date.UTC(y, i, 1) - first) / 864e5), far + 8)}`, 'tick')]
    })
    const fade = (id, ...stops) => S('radialGradient', { id, gradientUnits: 'userSpaceOnUse', cx: R, cy: R, r: far }, stops.map(([r, cls]) => S('stop', { offset: clamp(r / far, 0, 1), class: cls })))
    const moonlit = S('radialGradient', { id: 'moon', cx: '.38', cy: '.34', r: '.75' }, S('stop', { offset: 0, class: 'moon0' }), S('stop', { offset: 1, class: 'moon1' }))
    const stars = Array.from({ length: 70 }, (_, i) => { const a = rand(i) * 2 * Math.PI, [x, py] = at(a, near + 20 + rand(i + 31) * (R - near - 20)); return dot(x, py, .5 + rand(i + 7) * .9, 'spark') })
    // A soft flame behind the rays follows the two weeks around each day, so the sun keeps one living outline.
    const soft = d.days.map((_, i) => { let sum_ = 0, weight = 0; for (let k = -9; k <= 9; k++) { const x = d.days[i + k]; if (!x) continue; const w = 10 - Math.abs(k); sum_ += level(x) * w; weight += w } return [angle(dayOf(d.days[i][0]) + .5), near + 6 + sum_ / weight / 5 * (far - near - 8) * 1.12] })
    const ring = soft.filter((_, i) => i % 6 === 0 || i === soft.length - 1).map(([a, r]) => at(a, r))
    if (soft.length < length - 5) ring.unshift(at(soft[0][0], near)), ring.push(at(soft.at(-1)[0], near), ...soft.filter((_, i) => i % 6 === 0).reverse().map(([a]) => at(a, near - 2)))
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2].map(v => v.toFixed(1)).join(' ')
    const flame = `M${mid(ring.at(-1), ring[0])}` + ring.map((p, i) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(p, ring[(i + 1) % ring.length])}`).join('') + 'Z'
    const sunlit = S('radialGradient', { id: 'sunlit', cx: '.42', cy: '.38', r: '.68' }, S('stop', { offset: 0, class: 'sun0' }), S('stop', { offset: 1, class: 'sun1' }))
    const label = T.sunLabel(d.road.days_on, d.road.days_total)
    const out = svg(size, size, label,
      S('defs', {}, fade('ray', [near, 'ray0'], [near + (far - near) * .75, 'ray1']), S('radialGradient', { id: 'glow', gradientUnits: 'userSpaceOnUse', cx: R, cy: R, r: R }, [[0, 'glow0'], [disc / R, 'glow0'], [1, 'glow1']].map(([o, cls]) => S('stop', { offset: o, class: cls }))), moonlit, sunlit),
      dot(R, R, R, 'glow'), S('g', { class: 'night-only', 'aria-hidden': 'true' }, stars),
      path(Array.from({ length }, (_, i) => i < dayOf(d.covered.first) || i > dayOf(d.covered.last) ? `M${xy(angle(i + .5), near + 3)}h.01` : '').join(''), 'rimdays'),
      S('g', { class: 'rays' }, path(flame, 'flame'), path(rays.join(''), 'ray'), dots.map(p => dot(...p, 1.5, 'still'))),
      S('g', { class: 'day-only' }, dot(R, R, disc + 4, 'corona'), dot(R, R, disc, 'sun'), dot(R, R, disc - 6, 'rimlight')),
      S('g', { class: 'night-only' }, dot(R, R, disc, 'moon'), [[-.46, -.42, .17], [.5, -.3, .1], [.36, .52, .19], [-.56, .3, .09], [.04, -.68, .07]].map(([x, py, r]) => dot(R + x * disc, R + py * disc, r * disc, 'crater'))),
      text(R, R + disc * .14, num(d.road.days_on), { class: 'count', style: `font-size:${Math.round(disc * .7)}px` }),
      text(R, R + disc * .48, T.dayWord(d.road.days_on), { class: 'countname', style: `font-size:${Math.round(clamp(disc * .21, 13, 21))}px` }),
      months, nodes, turned)
    out.classList.add('year')
    return out
  })
  const says = $('p', { class: 'when sunsays' }, marks.length > 0 && [T.sunTurns(marks.length), ' '], $('span', { class: 'day-only' }, T.sunRing))
  return marks.length ? [drawing, says, told.box] : [drawing, says]
}

// Better, weaker and next: what it is, a plain title, two short sentences and a picture with words on it.
function verdict(k, c, lesson) {
  if (!c) return null
  const v = typeof c === 'string' ? { text: c } : c, to = { good: 'glimmers', gap: 'stumbles', next: 'wisdom' }[k]
  return $('div', { class: 'picture verdict', 'data-chart': v.chart ? k : null }, $('p', { class: 'kicker' }, CONCLUSION[k]), v.title && $('h2', {}, v.title),
    $('p', { class: 'explain' }, $('span', { class: 'say' }, v.text), v.explain && $('span', { class: 'read' }, v.explain)),
    v.chart && pictured(v.chart, k === 'next'), more(to, LINKS[k], k === 'next' ? lesson : null))
}

// Columns for months and weekdays. `items` are [short name, one letter, value, sentence].
// The number over a bar, with its noun, kept inside the drawing.
const onTop = (x, y, v, kind, W) => { const s = T.pictured(v, kind), half = s.length * 4.6; return text(clamp(x, half, W - half), y, s, { class: 'value' }) }
function columns(label, items, noun, high = () => 200, numbered = true) {
  const top = Math.max(1, ...items.map(i => i[2])), best = items.findIndex(i => i[2] === top)
  return fluid(W => {
    const n = items.length, step = Math.min(120, W / n), left = (W - step * n) / 2 + step / 2, base = high(W), bw = clamp(step * .56, 8, 46)
    const nodes = rove(items.map(([, , v, sentence, short], i) => {
      const x = left + i * step, h = v ? Math.max(2, v / top * (base - 30)) : 0, r = Math.min(bw / 2, 5, h)
      return tap(S('g', { 'data-v': v / top }, S('rect', { x: x - step / 2, y: 0, width: step, height: base, fill: 'transparent' }),
        h > 0 && path(`M${x - bw / 2} ${base}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}Z`, i === best ? 'f1' : 'f2')), sentence, short)
    }))
    return svg(W, base + 26, label, path(`M0 ${base}H${W}`, 'base'), nodes,
      items.map(([name, letter], i) => text(left + i * step, base + 21, step < 30 ? letter : name, { class: 'axis', 'aria-hidden': 'true' })),
      numbered && onTop(left + best * step, 21, top, noun, W))
  })
}

function weekdays(d) {
  const by = WEEK.map(() => [0, 0])
  for (const x of d.days) { const w = (new Date(utc(x[0])).getUTCDay() + 6) % 7; by[w][0] += x[1]; by[w][1] += d.shared ? 0 : x[2] }
  // A bar is that day's messages, so that its number has one noun.
  return by.map(([m, c]) => [m, c, m])
}
function week(d) {
  const by = weekdays(d), mean = sum(by.map(b => b[2])) / 7
  const told = ([m, c, v]) => d.shared ? (v >= mean ? L.busyWeekday : L.quietWeekday) : T.weekday(m, d.has_code ? c : null)
  return columns(T.weekLabel(by.map((b, i) => [WEEK[i], told(b)])), by.map((b, i) => [WEEK_LETTER[i], WEEK_LETTER[i], b[2], T.sentence(WEEK[i], told(b)), d.shared ? box(WEEK[i], ['', told(b)]) : box(WEEK[i], counts(b[0], L.messages), d.has_code && counts(b[1], L.changes))]), 'messages', W => 2 * dial(W) + 34, !d.shared)
}

// The field of a month that is counted, and what to call it.
const counted = d => d.has_code ? ['commits', 'changes'] : d.months.every(m => m.chats != null) ? ['chats', 'chats'] : ['messages', 'messages']
function output(d) {
  const [field, of] = counted(d)
  return columns(T.list(L[of], d.months.map(m => [monthName(m.month), m[field]])),
    d.months.map(m => [MONTHS_SHORT[monthOf(m.month)], MONTHS_LETTER[monthOf(m.month)], m[field], T.sentence(monthName(m.month), T.count(of, m[field])), box(monthName(m.month), counts(m[field], L[of]))]), of)
}

// How chats ended, one dot each, told apart by shape and colour. Waiting is a ring around a dot.
function endings(q) {
  const kinds = [['done', q.done], ['mostly', q.mostly], ['notDone', q.not_done], ['talk', q.talk]]
  const shape = { done: (x, y, r) => dot(x, y, r, 'f1'), mostly: (x, y, r) => dot(x, y, r - 1, 'mostly'),
    notDone: (x, y, r) => path(`M${x} ${y - r - 1}l${r + 1} ${r + 1}l${-r - 1} ${r + 1}l${-r - 1} ${-r - 1}Z`, 'undone'), talk: (x, y, r) => dot(x, y, r - 1, 'talk') }
  const scale = Math.max(1, Math.ceil(sum(kinds.map(k => k[1])) / 400))
  const all = kinds.flatMap(([k, n]) => Array(Math.round(n / scale)).fill(k)), late = Math.min(all.length, Math.round(q.waiting / scale))
  const waiting = new Set(Array.from({ length: late }, (_, i) => Math.floor((i + .5) * all.length / late)))
  const ring = (x, y, r) => [dot(x, y, r + 3.5, 'ring-wait')]
  const told = (k, n) => T.ended(k, n)
  const chart = fluid(W => {
    const cell = clamp(Math.floor(Math.sqrt(W * 190 / Math.max(1, all.length))), 11, 30), cols = Math.max(1, Math.min(all.length, Math.floor(W / cell))), left = (W - cols * cell) / 2
    const at = i => [left + (i % cols + .5) * cell, (Math.floor(i / cols) + .5) * cell + 4], r = cell * .29
    const groups = rove(kinds.filter(([k]) => all.includes(k)).map(([k, n]) => tap(S('g', {}, all.map((x, i) => x === k && [S('rect', { x: at(i)[0] - cell / 2, y: at(i)[1] - cell / 2, width: cell, height: cell, fill: 'transparent' }), shape[k](...at(i), r), waiting.has(i) && ring(...at(i), r)])), told(k, n), box(OUTCOMES[k], counts(n, L.chats)))))
    return svg(W, Math.ceil(all.length / cols) * cell + 10, T.list(L.chats, [...kinds, ['waiting', q.waiting]].map(([k, n]) => [OUTCOMES[k], n])), groups)
  })
  return [chart, $('div', { class: 'legend' }, [...kinds, ['waiting', q.waiting]].map(([k, n]) =>
    $('span', {}, S('svg', { width: 18, height: 18, viewBox: '-9 -9 18 18', 'aria-hidden': 'true' }, k === 'waiting' ? [ring(0, 0, 3), dot(0, 0, 3, 'f1')] : shape[k](0, 0, 5.5)), OUTCOMES[k], $('b', {}, num(n)))))]
}

const star = (x, y, r, cls) => path(`M${x} ${y - r}Q${x + r * .18} ${y - r * .18} ${x + r} ${y}Q${x + r * .18} ${y + r * .18} ${x} ${y + r}Q${x - r * .18} ${y + r * .18} ${x - r} ${y}Q${x - r * .18} ${y - r * .18} ${x} ${y - r}Z`, cls)
const points = (h, v) => h.id === 'focus' ? (v <= 2 ? 4 : v <= 3 ? 3 : v <= 4 ? 2 : 1) : 1 + h.edges.filter(e => v >= e).length

// Compass by day, constellation at night: the start as a dashed shape and now as a filled one.
function compass(habits) {
  const lit = habits.filter(h => h.lit)
  const then = h => h.first != null ? points(h, h.first) : null
  const told = h => !h.lit ? T.sentence(HABITS[h.id].name, L.unlit) : T.habit(HABITS[h.id].name, h.id, h.first, h.value, h.points, h.max)
  return fluid(W => {
    const narrow = W < 460, R = clamp(W / 2 - (narrow ? 92 : 124), 56, 140), cx = W / 2, cy = R + 62, turn = i => (i / habits.length) * 2 * Math.PI - Math.PI / 2
    const at = (i, r) => [cx + Math.cos(turn(i)) * r, cy + Math.sin(turn(i)) * r]
    const spot = (h, i, p = h.points) => at(i, h.lit ? R * p / h.max : R * .62)
    const nodes = rove(habits.map((h, i) => {
      const [x, y] = spot(h, i)
      return tap(S('g', {}, dot(x, y, 18, 'none'), h.lit ? [dot(x, y, 6, 'f1 day-only'), star(x, y, 9 + h.points * 2.2, 'f1 night-only')] : star(x, y, 13, 'unlit')),
        told(h), h.lit ? box(HABITS[h.id].name, [num(Math.round(h.value * 10) / 10), UNITS[h.id]]) : box(HABITS[h.id].name, ['', L.unlit]))
    }))
    const labels = habits.map((h, i) => {
      const [x, y] = at(i, R + 18), c = Math.cos(turn(i)), s = Math.sin(turn(i))
      // A long name stands on two or three lines.
      const rows = HABITS[h.id].name.split(' ').reduce((a, w) => (a.length && (a.at(-1) + ' ' + w).length <= (narrow ? 11 : 16) ? a[a.length - 1] += ' ' + w : a.push(w), a), [])
      const top = y + (s > .5 ? 10 : s < -.5 ? -2 - (rows.length - 1) * 15 : 5 - (rows.length - 1) * 7)
      return S('text', { class: 'axis', 'text-anchor': c > .3 ? 'start' : c < -.3 ? 'end' : 'middle', 'aria-hidden': 'true' }, rows.map((w, k) => S('tspan', { x, y: top + k * 15 }, w)))
    })
    const before = habits.map((h, i) => then(h) != null && h.lit && spot(h, i, then(h))).filter(Boolean)
    return svg(W, cy + R + 62, T.all(L.habits, habits.map(told)),
      S('g', { class: 'day-only' }, [1, 2, 3, 4].map(k => dot(cx, cy, R * k / 4, 'grid')), habits.map((_, i) => path(through([[cx, cy], at(i, R)]), 'grid'))),
      S('g', { class: 'night-only' }, Array.from({ length: 46 }, (_, i) => dot(cx + (rand(i) - .5) * R * 2.4, cy + (rand(i + 50) - .5) * R * 2.1, .7 + rand(i + 9), 'fq')),
        habits.map((_, i) => path(through([[cx, cy], at(i, R)]), 'faint'))),
      lit.length > 1 && path(through(habits.map((h, i) => h.lit && spot(h, i)).filter(Boolean)) + 'Z', 'area'),
      before.length > 1 && path(through(before) + 'Z', 'start'), labels, nodes)
  })
}

function who(t) {
  if (t.first_steps) return $('p', { class: 'typename' }, FIRST_STEPS.name)
  if (!t.code) return empty('type')
  return $('a', { class: 'who', href: '#character' }, $('span', { class: 'typename' }, TYPES[t.code].name),
    t.sky && $('span', { class: 'sign' }, skyIcon(t.sky), $('span', { class: 'sr' }, SKY[t.sky].under)))
}

const quietest = d => monthName(d.months.reduce((a, b) => b.active_days < a.active_days ? b : a).month)
const typed = t => ({ first: t.first_steps, name: t.code && TYPES[t.code].name, ways: t.code && !t.first_steps ? [...t.code].map((l, i) => Object.values(SIDES)[i].ways[l].name) : null })
const ends = list => { const by = [...list].sort((a, b) => b[1] - a[1]); return { best: by[0]?.[0], low: by.at(-1)?.[0], weak: by.at(-1)?.[0] } }
function biggest(d) {
  const [field, of] = counted(d), best = d.months.reduce((a, b) => b[field] > a[field] ? b : a)
  return { best: monthName(best.month), value: best[field], what: of, code: d.has_code }
}
// How many habits are lit, how many of them are better than at the start, and the weakest.
function habitCounts(habits) {
  const lit = habits.filter(h => h.lit), weak = ranked(habits).at(-1)
  return { lit: lit.length, grew: lit.some(h => h.first != null) ? lit.filter(h => better(h) === 'better').length : null, weak: weak && HABITS[weak.id].name, start: lit.some(h => h.first != null) }
}
const ranked = habits => habits.filter(h => h.lit).sort((a, b) => b.points / b.max - a.points / a.max)
// With focus, fewer projects is better.
const better = h => h.first == null ? null : h.value === h.first ? 'same' : (h.id === 'focus' ? h.value < h.first : h.value > h.first) ? 'better' : 'worse'
// The conclusion the page writes when the story has none about the habits.
function habitFinding(habits) {
  const by = ranked(habits)
  if (by.length < 3) return null
  const gain = h => (h.value - h.first) / (h.first || 1), grew = by.filter(h => better(h) === 'better').sort((a, b) => Math.abs(gain(b)) - Math.abs(gain(a)))[0]
  return FINDINGS.habits({ strong: by.slice(0, 2), grew: grew ? { id: grew.id, from: grew.first, to: grew.value } : null, weak: by.at(-1) })
}

function recap(d, s) {
  const lesson = s.lessons?.[0]?.id
  const trio = Object.keys(CONCLUSION).map(k => verdict(k, s.conclusion?.[k], lesson)).filter(Boolean)
  const chats = d.quests && d.quests.done + d.quests.mostly + d.quests.not_done + d.quests.talk > 0
  const start = d.habits.some(h => h.lit && h.first != null), lit = d.habits.filter(h => h.lit)
  const [field] = counted(d), most = biggest(d), by = weekdays(d).map((b, i) => [WEEK[i], b[2]]), busy = [...by].sort((a, b) => b[1] - a[1])
  const about = verdictAbout(s.findings?.habits || habitFinding(d.habits), L.conclusion)
  return [
    s.private_warning && $('section', {}, $('div', { class: 'warning', role: 'alert' }, S('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, path('M12 3L22 20H2Z', 's-bad'), path('M12 10v4M12 17v.2', 's-bad')),
      $('div', {}, $('h2', {}, SENTENCES.warning), $('p', {}, s.private_warning)))),
    !s.headline && $('section', {}, empty('story')),
    $('section', {}, picture('journey', 'sunrise', 'sun', { on: d.road.days_on, total: d.road.days_total, quiet: quietest(d) }, L.year, year(d, s.turns || []),
      reading(d, s, 'sun', { on: d.road.days_on, total: d.road.days_total }))),
    trio.length > 0 && $('section', {}, $('div', { class: 'verdicts n' + trio.length }, trio)),
    $('section', {}, $('div', { class: 'duo' }, picture('journey', '', 'hours', { peak: d.hours.indexOf(Math.max(...d.hours)), night: Math.round(d.night_pct) }, L.hours, ...hours(d),
      reading(d, s, 'hours', { peak: d.hours.indexOf(Math.max(...d.hours)), night: Math.round(d.night_pct) })),
      picture('journey', '', 'week', ends(by), L.weekName, week(d), reading(d, s, 'week', { best: busy[0][0], bestValue: busy[0][1], low: busy.at(-1)[0], lowValue: busy.at(-1)[1] })))),
    $('section', {}, $('div', { class: 'duo' + (chats ? ' wide' : ' one') }, picture('achievements', '', 'months', most, d.has_code ? L.saved : L.chatsName, output(d),
        reading(d, s, 'months', { best: most.best, value: most.value, total: sum(d.months.map(m => m[field])), months: d.months.length })),
      chats && picture('achievements', '', 'endings', { done: d.quests.done, chats: d.quests.chats, waiting: d.quests.waiting, all: d.chats }, L.outcomes, ...endings(d.quests),
        reading(d, s, 'endings', { done: d.quests.done, chats: d.quests.chats, waiting: d.quests.waiting }, SENTENCES.endsAdvice)))),
    $('section', { class: 'habits-with' }, $('div', { class: about ? 'with' : null }, picture('character', '', 'habits', { ...habitCounts(d.habits), start }, L.habits,
        lit.length < 3 ? habitRows(d.habits) : [compass(d.habits), start && $('div', { class: 'legend' }, key(L.start, path('M-8 0H8', 'start')), key(L.now, dot(0, 0, 6, 'f1')))]), about)),
    $('section', {}, picture('character', 'whois', 'type', typed(d.type), L.who, short_(d, s))),
  ]
}

// ---- The other tabs: one chart to a section, and one small line at the end.
const chartSection = (chart, n, name, ...kids) => $('section', {}, picture(null, 'part', chart, n, name, ...kids))
const missing_ = (name, key) => $('section', {}, $('h2', {}, name), empty(key))
const closing = words => words && $('section', {}, $('p', { class: 'how' }, words))

// ---- Journey
function calendar(d) {
  const by = Object.fromEntries(d.days.map(x => [x[0], x])), level = steps(d)
  const square = (x, y, cell, l) => { const z = cell * [.24, .46, .62, .78, .92][l]; return S('rect', { x: x - z / 2, y: y - z / 2, width: z, height: z, rx: z * (l ? .28 : .5), class: 'l' + l }) }
  const [y0, m0] = parts(d.covered.first), [y1, m1] = parts(d.covered.last)
  const from = Date.UTC(y0, m0 - 1, 1), start = utc(monday(iso(from))), end = Date.UTC(y1, m1, 0), count = Math.floor((end - start) / 7 / 864e5) + 1
  return [fluid(W => {
    const span = count > 30 && W / count < 11 ? Math.ceil(count / 2) : count, cell = Math.min(24, W / span), rows = Math.ceil(count / span), tall = cell * 7 + 34
    const left = (W - cell * span) / 2, nodes = [], names = []
    for (let t = start; t <= end; t += 864e5) {
      const i = Math.round((t - start) / 864e5), week = Math.floor(i / 7), x = left + (week % span + .5) * cell, y = Math.floor(week / span) * tall + 24 + (i % 7 + .5) * cell, day = iso(t)
      if (t < from) continue
      // A month that begins at the right edge has its name end there.
      const late = x - cell / 2 > W - 32
      if (day.endsWith('-01')) names.push(text(late ? W : x - cell / 2, Math.floor(week / span) * tall + 14, MONTHS_SHORT[monthOf(day)], { class: 'axis', 'text-anchor': late ? 'end' : 'start' }))
      if (!by[day]) { names.push(dot(x, y, 1, 'fq')); continue }
      const [, m, c] = by[day], l = level(by[day])
      nodes.push(tap(S('g', { 'data-v': l / 4 }, S('rect', { x: x - cell / 2, y: y - cell / 2, width: cell, height: cell, fill: 'transparent' }), square(x, y, cell, Math.min(4, l))),
        T.sentence(nice(day), d.shared ? how(l) : m || c ? T.plainDay(m, d.has_code ? c : null) : L.rest),
        box(`${WEEK[(new Date(utc(day)).getUTCDay() + 6) % 7]}, ${nice(day)}`, ...d.shared ? [['', how(l)]] : m || c ? [m && counts(m, L.messages), d.has_code && c && counts(c, L.changes)] : [['', cap(L.rest)]])))
    }
    rove(nodes, 7, 1)
    return svg(W, rows * tall - 6, T.walked(d.road.days_on, d.road.days_total), names, nodes)
  }), $('div', { class: 'legend' }, key(L.rest, square(0, 0, 18, 0)), $('span', {}, L.quiet, [1, 2, 3, 4].map(l => S('svg', { width: 18, height: 18, viewBox: '-9 -9 18 18', 'aria-hidden': 'true' }, square(0, 0, 18, l))), L.busy))]
}

const dial = W => Math.min(170, W / 2 - 30)
const moonMark = (x, y) => path(`M${x + 6} ${y + 2}a7 7 0 0 1-9-9a7 7 0 1 0 9 9z`, 'fm')
function hours(d) {
  const top = Math.max(1, ...d.hours), night = Math.round(d.night_pct)
  return [fluid(W => {
    const R = dial(W), r = R * .46, cx = W / 2, cy = R + 30, at = (h, v) => [cx + Math.sin(h / 12 * Math.PI) * v, cy - Math.cos(h / 12 * Math.PI) * v]
    const [a, b, c, e] = [at(0, R + 8), at(6, R + 8), at(6, r - 8), at(0, r - 8)]
    const nodes = rove(d.hours.map((n, h) => {
      const tip = at(h + .5, r + (R - r) * n / top)
      return hit(S('g', { 'data-v': n / top }, path(through([at(h + .5, r), at(h + .5, R)]), 'wide'), n ? [path(through([at(h + .5, r), tip]), 'spoke'), dot(...tip, clamp(R / 30, 3.5, 6), 'f1')] : dot(...at(h + .5, r), 2.2, 'fm')),
        box(T.hourSpan(h), counts(n, L.messages)))
    }))
    const out = svg(W, 2 * R + 60, T.clockLabel(d.night_pct),
      path(`M${a}A${R + 8} ${R + 8} 0 0 1 ${b}L${c}A${r - 8} ${r - 8} 0 0 0 ${e}Z`, 'nightpart'), dot(cx, cy, r - 8, 'grid'),
      [0, 6, 12, 18].map(h => { const [x, y] = at(h, R + 20); return text(x, y + 4, h, { class: 'axis' }) }),
      moonMark(...at(3, R + 17)), nodes,
      text(cx, cy + 8, `${d.hours.indexOf(Math.max(...d.hours))}:00`, { class: 'mid-hour' }))
    nodes.forEach((n, h) => tap(n, T.sentence(T.hourRange(h), T.count('messages', d.hours[h])), box(T.hourRange(h), counts(d.hours[h], L.messages))))
    return out
  }), night > 0 && $('p', { class: 'when nightly' }, T.nightShare(night))]
}

// Seven days of 24 hours: when in the week the messages came.
function weekHours(d) {
  const grid = d.week_hours, top = Math.max(1, ...grid.flat())
  return fluid(W => {
    const left = 34, cell = Math.min(34, (W - left) / 24), row = clamp(cell, 20, 30), x = h => left + (h + .5) * cell, y = i => (i + .5) * row
    const nodes = rove(grid.flatMap((day, i) => day.map((n, h) => {
      const told = T.sentence(T.weekHour(WEEK[i], h), d.shared ? (n ? how(n) : L.rest) : T.count('messages', n))
      return tap(S('g', { 'data-v': n / top }, S('rect', { x: x(h) - cell / 2, y: y(i) - row / 2, width: cell, height: row, fill: 'transparent' }),
        n ? dot(x(h), y(i), Math.max(1.8, Math.sqrt(n / top) * Math.min(cell, row) * .48), 'f1') : dot(x(h), y(i), 1.2, 'fm')), told,
        box(T.weekHour(WEEK[i], h), d.shared ? ['', n ? how(n) : L.rest] : counts(n, L.messages)))
    })), 1, 24)
    return svg(W, 7 * row + 26, L.busyHours, S('rect', { x: left, y: 0, width: 6 * cell, height: 7 * row, rx: 8, class: 'nightpart' }),
      WEEK.map((name, i) => text(0, y(i) + 4, WEEK_SHORT[i], { class: 'axis', 'text-anchor': 'start', 'aria-hidden': 'true' })),
      nodes, [0, 6, 12, 18, 24].map(h => text(Math.min(W - 8, left + h * cell), 7 * row + 20, h, { class: 'axis', 'aria-hidden': 'true' })))
  })
}

// The longest walk and the longest rest on one scale: joined dots for days worked, open dots for days of rest.
function chains(r) {
  const two = [[L.walks, r.longest_walk, true], [L.rests, r.longest_rest, false]]
  return fluid(W => {
    const a = r.longest_walk.days, b = r.longest_rest.days, gap = 48
    const beside = (W - gap) / Math.max(1, a + b) >= 11 && Math.min(a, b) * (W - gap) / (a + b) >= 110
    const pitch = Math.min(30, beside ? (W - gap) / (a + b) : W / Math.max(1, a, b)), radius = clamp(pitch * .36, 2, 9)
    const left = beside ? (W - gap - pitch * (a + b)) / 2 : 0
    const nodes = rove(two.map(([name, x, walked], k) => {
      const x0 = beside ? left + (k ? a * pitch + gap : 0) : 0, y0 = beside ? 0 : k * 100, y = y0 + 76, wide = Math.max(pitch * x.days, 110)
      const pts = Array.from({ length: x.days }, (_, i) => [x0 + (i + .5) * pitch, y])
      const when = x.days ? x.from === x.to ? nice(x.from) : T.span(nice(x.from), nice(x.to)) : ''
      return tap(S('g', {}, S('rect', { x: x0, y: y0, width: wide, height: 92, fill: 'transparent' }),
        text(x0, y0 + 40, x.days, { class: 'huge', 'text-anchor': 'start' }), text(x0 + String(x.days).length * 25 + 8, y0 + 40, name, { class: 'axis', 'text-anchor': 'start' }),
        pts.length > 1 && path(through(pts), walked ? 's1' : 'dash'), pts.map(p => dot(...p, walked ? radius : radius - 1, walked ? 'f1' : 'ring'))),
      T.stretch(name, x.days, when), box(when ? `${name}, ${when}` : name, counts(x.days, L.days)))
    }))
    return svg(W, beside ? 96 : 196, L.walkRest, nodes)
  })
}

// Messages by week as one curve, with a numbered flag where the road turned.
function turnCurve(d, turns) {
  const weeks = new Map()
  for (const x of d.days) { const w = monday(x[0]); weeks.set(w, (weeks.get(w) || 0) + x[1]) }
  const all = [...weeks], top = Math.max(1, ...all.map(w => w[1]))
  return fluid(W => {
    const base = 170, high = 110, from = utc(all[0][0]), span = Math.max(1, utc(all.at(-1)[0]) - from)
    const x = t => 14 + clamp((t - from) / span, 0, 1) * (W - 34)
    const pts = all.map(([w, n]) => [x(utc(w)), base - n / top * high])
    const mid = (p, q) => `${((p[0] + q[0]) / 2).toFixed(1)} ${((p[1] + q[1]) / 2).toFixed(1)}`
    const curve = `M${pts[0].join(' ')}` + pts.slice(1, -1).map((p, i) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(p, pts[i + 2])}`).join('') + `L${pts.at(-1).join(' ')}`
    const yAt = px => { const i = Math.max(0, pts.findLastIndex(p => p[0] <= px)), p = pts[i], q = pts[i + 1] || p; return p[1] + (q[1] - p[1]) * clamp((px - p[0]) / (q[0] - p[0] || 1), 0, 1) }
    let last = -99
    const flags = turns.map((t, i) => {
      const real = x(utc(t.date)), px = last = Math.min(W - 16, Math.max(real, last + 28)), y = yAt(real), up = Math.min(y - 30, base - high - 6 + (i % 2) * 26)
      return tap(S('g', {}, path(`M${real} ${y}L${px} ${up}`, 'lead'), dot(real, y, 4.5, 'turned'), dot(px, up, 16, 'none'), dot(px, up, 12, 'turned'), text(px, up + 4, i + 1, { class: 'num' })),
        T.flag(i + 1, t.title, nice(t.date), t.text), box(nice(t.date), ['', t.title]))
    })
    rove(flags)
    const months = [...new Set(all.map(([w]) => w.slice(0, 7)))].filter(m => utc(m + '-01') >= from)
    return svg(W, base + 26, L.turns, path(curve + `L${pts.at(-1)[0]} ${base}L${pts[0][0]} ${base}Z`, 'under'), path(curve, 's1'), path(`M0 ${base}H${W}`, 'base'),
      months.map(m => text(x(utc(m + '-01')), base + 20, (W < 520 ? MONTHS_LETTER : MONTHS_SHORT)[monthOf(m)], { class: 'axis', 'aria-hidden': 'true' })),
      !d.shared && text(0, base - high - 44, T.aWeek(top), { class: 'axis', 'text-anchor': 'start' }), flags)
  })
}
// Every change in full, numbered as on its flag.
const turnList = turns => $('ol', { class: 'turns' }, turns.map((t, i) => $('li', {}, $('span', { class: 'flagnum', 'aria-hidden': 'true' }, i + 1), $('div', {},
  $('p', { class: 'when' }, nice(t.date)), $('h3', {}, t.title), $('p', {}, t.text), t.reason && part(L.maybe, $('p', {}, t.reason)), t.advice && part(L.todo, $('p', {}, t.advice))))))

function busiest(d) {
  const cells = (d.week_hours || []).flatMap((day, i) => day.map((n, h) => [n, WEEK[i], h])).sort((a, b) => b[0] - a[0])
  return { day: cells[0]?.[1], hour: cells[0]?.[2] }
}

function journey(d, s) {
  const r = d.road, turns = (s.turns || []).filter(t => t.date >= d.covered.first && t.date <= d.covered.last)
  const walk = r.longest_walk.days, rest = r.longest_rest.days
  const weekend = !d.shared && d.week_hours && Math.round(sum(d.week_hours.slice(5).flat()) / Math.max(1, sum(d.week_hours.flat())) * 100)
  const own = !d.shared && FINDINGS.journey({ on: r.days_on, total: r.days_total, walk, rest })
  return [
    chartSection('calendar', { date: r.busiest.date && nice(r.busiest.date) }, L.calendar, ...calendar(d), reading(d, s, 'calendar', { on: r.days_on, total: r.days_total })),
    d.week_hours && chartSection('weekhours', busiest(d), L.busyHours, weekHours(d), reading(d, s, 'weekhours', { weekend: d.shared ? undefined : weekend })),
    chartSection('walks', { walk, rest }, L.walkRest, chains(r), reading(d, s, 'walks', { walk, rest })),
    turns.length ? chartSection('turns', { count: turns.length, month: monthName(turns[0].date) }, L.turns, turnCurve(d, turns), reading(d, s, 'turns', { count: turns.length }), turnList(turns)) : missing_(L.turns, 'turns'),
    summary(s.findings?.journey || own),
  ]
}

// ---- Achievements
// What was made, month by month. A tap shows that month's sentence; the biggest month is there at the start.
function made(d, lines_, said) {
  // Each switch position: the field of a month, and what to call its number.
  const kinds = d.has_code ? { code: 'lines', features: 'added' } : { [counted(d)[0]]: counted(d)[1] }
  // A count that is zero all year gets no switch.
  const names = Object.keys(kinds).filter((k, i) => !i || d.months.some(m => m[k] > 0)), count = d.months.length
  let kind = names[0], chosen = null
  const biggest = () => d.months.reduce((a, m, i) => m[kind] > d.months[a][kind] ? i : a, 0)
  const sentence = (k, i) => { const m = d.months[i], line = lines_.find(x => x.month === m.month); return T.month(monthName(m.month), T.count(kinds[k], m[k]), line?.text) }
  const told = kept(names.flatMap(k => d.months.map((_, i) => sentence(k, i))), biggest())
  const show = () => told.show(names.indexOf(kind) * count + (chosen ?? biggest()))
  const chart = fluid(W => {
    const step = Math.min(120, W / count), left = (W - step * count) / 2 + step / 2, base = 230, top = Math.max(1, ...d.months.map(m => m[kind])), bw = clamp(step * .56, 8, 46), at = chosen ?? biggest()
    const nodes = rove(d.months.map((m, i) => {
      const x = left + i * step, v = m[kind], h = v / top * 190, r = Math.min(bw / 2, 5, h)
      return pick(S('g', { 'aria-current': i === at ? 'true' : null }, S('rect', { x: x - step / 2, y: 0, width: step, height: base, fill: 'transparent' }),
        h > 0 ? path(`M${x - bw / 2} ${base}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}Z`, i === at ? 'f1' : 'f2 faded') : dot(x, base - 6, 3, 'fm'),
        i === at && [onTop(x, base - h - 10, v, kinds[kind], W), path(`M${x - 6} ${base + 34}l6-7l6 7Z`, 'f1')]),
        sentence(kind, i), box(monthName(m.month), counts(v, L[kinds[kind]])), () => { chosen = i; paint(chart, true); show() })
    }))
    return svg(W, base + 36, T.list(L[kinds[kind]], d.months.map(m => [monthName(m.month), m[kind]])),
      path(`M0 ${base}H${W}`, 'base'), nodes, d.months.map((m, i) => text(left + i * step, base + 21, (step < 34 ? MONTHS_LETTER : MONTHS_SHORT)[monthOf(m.month)], { class: 'axis', 'aria-hidden': 'true' })))
  })
  const of = $('p', { class: 'when' }, L[kinds[kind]])
  const sum_ = k => sum(d.months.map(m => m[k] || 0))
  return chartSection('made', { code: d.has_code && sum_('features') > 0, features: sum_('features'), commits: sum_('commits'), chats: d.chats, months: count }, L.months,
    d.has_code && $('div', { class: 'switch' }, names.length > 1 && $('div', {}, names.map(k => $('button', { type: 'button', 'aria-pressed': k === kind, onclick: e => {
      kind = k; chosen = null; e.target.parentElement.childNodes.forEach(b => b.setAttribute('aria-pressed', b === e.target)); of.textContent = L[kinds[k]]; paint(chart, true); show()
    } }, L[k]))), of), chart, told.box, said)
}

// How chats ended: one bar in four parts, and under it, in orange, how many of them still wait.
function endBar(q) {
  const kinds = [['done', q.done], ['mostly', q.mostly], ['notDone', q.not_done], ['talk', q.talk]].filter(k => k[1] > 0), all = Math.max(1, sum(kinds.map(k => k[1])))
  return fluid(W => {
    const high = 46
    let x = 0
    const nodes = kinds.map(([k, n]) => {
      const w = n / all * (W - 3 * (kinds.length - 1)), x0 = x; x += w + 3
      return tap(S('g', { 'data-v': n / all }, S('rect', { x: x0, y: 0, width: Math.max(2, w), height: high, rx: 6, class: 'part-' + k }),
        w >= 26 && text(x0 + w / 2, high / 2 + 7, w >= 110 ? T.pictured(n, 'chats') : num(n), { class: 'inbar ' + (k === 'done' || k === 'notDone' ? 'on-dark' : '') })), T.ended(k, n), box(OUTCOMES[k], counts(n, L.chats)))
    })
    // Waiting chats can have ended any way, so they stand apart from the parts, one ring each.
    const rings = Math.min(q.waiting, Math.floor(W / 15))
    if (q.waiting) nodes.push(tap(S('g', {}, S('rect', { x: 0, y: high + 6, width: rings * 15, height: 30, fill: 'transparent' }),
      Array.from({ length: rings }, (_, i) => dot(7 + i * 15, high + 22, 5, 'ring-wait'))), T.stillWaiting(q.waiting)))
    rove(nodes)
    return svg(W, high + (q.waiting ? 38 : 2), T.list(L.outcomes, [...kinds, ['waiting', q.waiting]].map(([k, n]) => [OUTCOMES[k], n])), nodes)
  })
}
const endKey = q => $('div', { class: 'legend' }, [['done', q.done], ['mostly', q.mostly], ['notDone', q.not_done], ['talk', q.talk]].filter(k => k[1] > 0).map(([k]) => key(OUTCOMES[k], S('rect', { x: -7, y: -7, width: 14, height: 14, rx: 3, class: 'part-' + k }))))

// Four ways the code work changed, each as two bars: the first quarter and the latest.
function craft(all) {
  return $('div', { class: 'four' }, ['per_active_day', 'with_tests_pct', 'fix_pct', 'undo_pct'].map(k => {
    const have = all.map(c => c[k]).filter(v => v != null), round = v => k === 'per_active_day' ? v : Math.round(v)
    return $('div', {}, $('h3', {}, L[k]), have.length > 1 ? pictured({ kind: 'change', from: round(have[0]), to: round(have.at(-1)), unit: CRAFT_UNITS[k] }) : $('p', { class: 'when' }, SENTENCES.notMeasured))
  }))
}

function achievements(d, s) {
  const stories = (s.months || []).filter(m => d.months.some(x => x.month === m.month)), q = d.quests
  const tested = d.craft?.map(c => c.with_tests_pct).filter(v => v != null) || [], move = tested.length > 1 ? { from: Math.round(tested[0]), to: Math.round(tested.at(-1)) } : {}
  const sum_ = k => sum(d.months.map(m => m[k] || 0))
  const counts_ = { code: d.has_code, features: sum_('features'), commits: sum_('commits'), chats: d.chats, months: d.months.length }
  const pct = q && Math.round((q.done + q.mostly) / Math.max(1, q.done + q.mostly + q.not_done + q.talk) * 100)
  // How the chats read closely ended, as counts: done and mostly done, out of those read, out of all.
  const ends_ = q && { pct, read: q.done + q.mostly + q.not_done + q.talk, ok: q.done + q.mostly, all: d.chats }
  return [
    made(d, stories, d.has_code && !counts_.features ? concl(s.reads?.made) : reading(d, s, 'made', counts_)),
    q && chartSection('ends', ends_, L.outcomes, endBar(q), q.waiting > 0 && $('p', { class: 'when' }, T.stillWaiting(q.waiting)), endKey(q), reading(d, s, 'ends', { pct }, SENTENCES.endsAdvice)),
    d.craft?.length > 1 && chartSection('craft', move, L.craft, craft(d.craft), reading(d, s, 'craft', move)),
    summary(s.findings?.achievements || (!d.has_code || counts_.features ? FINDINGS.achievements({ ...counts_, ...move }) : null)),
  ]
}

// ---- Character
const skyIcon = sky => S('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, sky === 'moon'
  ? path('M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z', 'f1')
  : [dot(12, 12, 5, 'f1'), path('M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2', 's1')])

// The round place with the person of a type, in their own place; before there is a type, the one of First Steps.
function emblem(code, cls = '') {
  const box = $('div', { class: 'emblem ' + cls, 'aria-hidden': 'true' })
  box.innerHTML = portrait(code || 'FIRST', document.documentElement.dataset.world)
  return box
}

// The four letters of a kind, each with what it means. A letter never stands without its words.
const letters = t => $('ul', { class: 'letters' }, [...t.code].map((l, i) => $('li', {}, $('b', { 'aria-hidden': 'true' }, l), $('span', {}, T.letter(Object.values(SIDES)[i].ways[l])))))

// The kind of traveller: the portrait, its name, and what each of its four letters means in daily work.
function kind(t) {
  const type = !t.first_steps && t.code && TYPES[t.code]
  const words = t.first_steps ? [$('p', { class: 'typename' }, FIRST_STEPS.name), $('p', { class: 'typeline' }, FIRST_STEPS.line)]
    : type ? [$('p', { class: 'typename' }, type.name), $('p', { class: 'typeline' }, type.line),
      t.sky && $('p', { class: 'sky' }, skyIcon(t.sky), SKY[t.sky].means)]
      : [empty('type')]
  return chartSection('kind', { family: type && FAMILIES[type.family].name, about: type && FAMILIES[type.family].about, first: t.first_steps, name: type && type.name }, L.who,
    $('div', { class: 'kind' }, emblem(type ? t.code : null), $('div', {}, words)),
    type && letters(t))
}

// Where the line is in the middle: the way on the left, the way on the right, and the value at the far right.
const SCALE = { begin: ['P', 'M', 50], lead: ['C', 'F', 24], look: ['H', 'W', 60], move: ['R', 'B', 6] }
function sides(all) {
  return $('div', { class: 'sides' }, all.filter(s => SCALE[s.id]).map(s => {
    const [a, b, max] = SCALE[s.id], side = SIDES[s.id]
    const at = s.value != null ? s.value <= s.line ? s.value / s.line * 50 : 50 + Math.min(1, (s.value - s.line) / (max - s.line)) * 50 : s.letter ? (s.letter === a ? 22 : 78) : null
    const value = s.value == null ? (s.asked ? L.told : SENTENCES.notMeasured) : T.side(side.measure, Math.round(s.value * 10) / 10, s.id === 'begin' || s.id === 'look')
    const way = l => $('span', { class: l === s.letter ? 'mine' : null }, side.ways[l].end, $('small', {}, side.ways[l].name))
    const node = $('div', { class: 'side', tabindex: 0 }, $('h3', {}, side.question), $('div', { class: 'ways', 'aria-hidden': 'true' }, way(a), way(b)),
      $('div', { class: 'track' }, $('s'), at != null && $('i', { style: `left:${at}%`, class: s.close_call ? 'close' : s.value == null ? 'told' : null })),
      s.close_call && $('p', { class: 'when' }, L.closeCall))
    return tap(node, T.sideSaid(side.question, s.letter ? side.ways[s.letter].name : SENTENCES.notMeasured, value, side.line, s.close_call), box(side.question, ['', value]))
  }))
}

// Seven habits as rows in two groups: a whole sentence with the numbers, and four places with words, from a ring at the
// start to a dot now. The two weakest say what to do.
function habitRows(habits) {
  const by = ranked(habits), weakest = by.slice(-2), practise = by.filter(h => h.points / h.max < .6 || weakest.includes(h) && h.points < h.max)
  const at = (h, p) => (Math.round((p - 1) / (h.max - 1) * 3) * 2 + 1) * 12.5, round = v => v == null ? null : Math.round(v * 10) / 10
  const row = h => {
    const H = HABITS[h.id], change = better(h), now = at(h, h.points), then = h.first == null ? null : at(h, points(h, h.first))
    return $('li', { class: 'habit' }, $('h4', {}, H.name, change && $('em', { class: change }, CHANGE[change])), $('p', {}, H.said(round(h.value), round(h.first))),
      $('div', { class: 'levels', role: 'img', 'aria-label': T.outOf(h.points, h.max) },
        then != null && then !== now && $('s', { class: now < then ? 'fell' : null, style: `left:${Math.min(now, then)}%;width:${Math.abs(now - then)}%` }),
        LEVELS.map((w, i) => $('span', { class: Math.round((now - 12.5) / 25) === i ? 'here' : null }, w)),
        then != null && $('i', { class: 'then', style: `left:${then}%` }), $('i', { class: 'now', style: `left:${now}%` })),
      weakest.includes(h) && practise.includes(h) && part(L.todo, $('p', {}, H.advice)))
  }
  const group = (name, list) => list.length > 0 && $('div', {}, $('h3', {}, name), $('ul', {}, list.map(row)))
  const dark = habits.filter(h => !h.lit)
  return $('div', { class: 'habits' }, group(L.doing, by.filter(h => !practise.includes(h))), group(L.practise, practise),
    dark.length > 0 && $('div', { class: 'dark' }, $('ul', {}, dark.map(h => $('li', {}, S('svg', { viewBox: '-14 -14 28 28', 'aria-hidden': 'true' }, star(0, 0, 12, 'unlit')), HABITS[h.id].name))), $('p', {}, EMPTY.habits)))
}

// All the questions stand on the page, each with the reason it is asked.
const questionList = list => $('ol', { class: 'questions' }, list.map(q => $('li', {}, $('p', {}, typeof q === 'string' ? q : q.ask), q.why && $('p', { class: 'when' }, q.why))))

// One strength, one weakness or one piece of advice: its mark, a plain title, whole sentences and, if it has one, its picture.
function trait(k, x) {
  return $('div', { class: 'trait ' + k }, $('h3', {}, sign(k), $('span', {}, x.title || L[k])), $('p', {}, x.text), x.chart && pictured(x.chart))
}
// Each weakness beside the advice that answers it.
function answered(c) {
  const rows = c.weaknesses.map((w, i) => [w, c.own.weaknesses ? c.advice.find(a => a.for === w.id) : c.advice[i]])
  return $('div', { class: 'answers' }, rows.map(([w, a]) => $('div', { class: 'pairing' }, trait('weakness', w), a && trait('advice', a))))
}

// From the legend of the type to the person.
const turning = section => { section.prepend($('p', { class: 'turning' }, L.you)); return section }
function character(d, s) {
  const c = character_(d, s)
  const t = d.type, missing = (d.missing || []).filter(m => SIDES[m]), type = !t.first_steps && t.code && TYPES[t.code]
  const mate = type && companion(t.code), start = d.habits.some(h => h.lit && h.first != null)
  const close = t.sides.filter(x => x.close_call && SCALE[x.id])
  return [
    kind(t),
    c.tale && $('section', {}, $('p', { class: 'tale fable' }, c.tale)),
    !t.first_steps && missing.length > 0 && $('section', {}, $('h2', {}, L.ask), questionList(missing.map(m => SIDES[m].ask))),
    c.strengths.length > 0 && turning(chartSection('strengths', {}, L.strengths, $('div', { class: 'traits' }, c.strengths.map(x => trait('strength', x))))),
    c.weaknesses.length > 0 && chartSection('shadows', {}, c.advice.length ? L.shadows : L.weakness, answered(c)),
    $('section', { class: 'proof' }, $('h2', {}, L.proof),
      picture(null, 'part', 'sides', { close: close.length, name: close[0] && SIDES[close[0].id].ways[close[0].letter]?.name }, L.sides, sides(t.sides), reading(d, s, 'sides', { close: close.length }))),
    $('section', {}, picture(null, 'part', 'habitlines', { ...habitCounts(d.habits), start }, L.then, habitRows(d.habits),
      reading(d, s, 'habitlines', { grew: habitCounts(d.habits).grew ?? 0, lit: habitCounts(d.habits).lit }))),
    mate && $('section', {}, picture(null, 'part', 'mate', { say: fits(mate, type.name) }, L.companion,
      $('div', { class: 'mate' }, emblem(mate, 'middle'), $('h3', {}, TYPES[mate].name)),
      $('table', { class: 'versus' }, $('thead', {}, $('tr', {}, $('td', {}), $('th', { scope: 'col' }, type.name), $('th', { scope: 'col' }, TYPES[mate].name))),
        $('tbody', {}, ['begin', 'lead', 'look'].map((id, i) => $('tr', {}, $('th', { scope: 'row' }, MATE_ROWS[id]), $('td', {}, SIDES[id].ways[t.code[i]].means), $('td', {}, SIDES[id].ways[mate[i]].means))))),
      part(L.learn, $('p', {}, LEARN[t.code[0]])))),
    s.questions?.length ? $('section', {}, $('h2', {}, L.questions), $('p', { class: 'explain' }, $('span', { class: 'say' }, SENTENCES.questionsIntro)), questionList(s.questions)) : $('section', {}, empty('story')),
    closing(ENDS.character({ guess: t.first_guess && !!type, unlit: d.habits.some(h => !h.lit) })),
  ]
}

// ---- Glimmers, Stumbles, Wisdom
const rand = i => (Math.sin(i * 91.7) * 4375.85 % 1 + 1) % 1

// A light for a good moment.
function light(first) {
  const R = first ? 54 : 44, C = 110
  return S('svg', { viewBox: '0 0 220 220', 'aria-hidden': 'true' }, dot(C, C, R + 38, 'halo-light'),
    Array.from({ length: 12 }, (_, k) => { const a = k / 12 * 2 * Math.PI; return path(`M${C + Math.sin(a) * (R + 12)} ${C - Math.cos(a) * (R + 12)}L${C + Math.sin(a) * (R + 30)} ${C - Math.cos(a) * (R + 30)}`, 'spark-on') }),
    dot(C, C, R, 'core'))
}

// A cracked stone for a fall.
function stone(first, i) {
  const R = first ? 68 : 56, W = 200, base = 150, cy = base - R * .72
  const shape = Array.from({ length: 11 }, (_, k) => {
    const a = k / 11 * 2 * Math.PI - Math.PI / 2, r = R * (.9 + rand(i * 13 + k) * .2)
    return [100 + Math.cos(a) * r * 1.12, Math.min(base, cy + Math.sin(a) * r * .8)]
  })
  const top = Math.min(...shape.map(p => p[1]))
  return S('svg', { viewBox: `0 ${top - 8} ${W} ${base - top + 18}`, 'aria-hidden': 'true' },
    S('ellipse', { cx: 100, cy: base + 1, rx: R * 1.35, ry: 7, class: 'shadow' }),
    path(through(shape) + 'Z', 'rock'),
    path(through([shape[0], shape[1], shape[2], [100 + R * .62, cy - R * .12], [100 - R * .2, cy - R * .5], shape[10]]) + 'Z', 'rocklit'),
    path(through([shape[3], shape[4], shape[5], shape[6], [100 + R * .25, cy + R * .52]]) + 'Z', 'rockdark'),
    path(through([shape[1], [100 + R * .5, cy - R * .42], [100 + R * .76, cy - R * .3], [100 + R * .7, cy], [shape[3][0] - 3, shape[3][1]]]), 'crack'),
    path(through([[100 + R * .76, cy - R * .3], [shape[2][0] - 4, shape[2][1] + 2]]), 'crack thin'))
}

// The count comes after the story, as sparks out of all the chats.
function sparks(d, c) {
  if (!c) return null
  if (c.kind !== 'count' || !d.chats) return pictured(c)
  const all = Math.min(300, d.chats), filled = Math.max(1, Math.round(c.value * all / d.chats))
  return $('div', { class: 'pictured sparks' }, dotted(all, filled, 30, 8), $('p', {}, T.sparks(c.value, d.chats)))
}
// One real moment, good or bad, told as a small story with its labels in order. The first is larger.
function moment(d, x, i, drawing, parts, after) {
  const told = parts.filter(([, body]) => body)
  return $('section', { class: 'moment' + (i ? '' : ' first'), 'data-stop': x.id }, $('div', { class: 'moment-art' }, drawing), $('div', { class: 'story' },
    x.date && $('p', { class: 'when' }, MONTHS[+x.date.slice(5, 7) - 1]), $('h2', {}, x.title),
    told.length ? told.map(([label, body]) => part(label, $('p', {}, body))) : [x.text && $('p', {}, x.text), $('p', { class: 'when' }, SENTENCES.oldMoment)],
    sparks(d, x.chart), after))
}
const quiet = words => words && $('p', { class: 'when centred' }, words)

function glimmers(d, s) {
  const all = s.glimmers || []
  return [
    all.length ? chartSection('lights', { count: all.length }, L.lights, d.level && d.level !== 'full' && quiet(SENTENCES.momentsFromArchive)) : $('section', {}, empty('glimmers')),
    ...all.map((g, i) => moment(d, g, i, light(!i), [[L.scene, g.scene], [L.did, g.did], [L.result, g.result], [L.keep, g.why], [L.again, g.again]])),
    summary(s.findings?.glimmers),
  ]
}

function stumbles(d, s) {
  const all = s.stumbles || [], fixes = x => (s.lessons || []).find(l => l.about?.includes(x.id))
  return [
    all.length ? chartSection('stones', { count: all.length }, L.stones) : $('section', {}, empty(d.shared && d.stumbles_shown === false ? 'kept' : 'stumbles')),
    ...all.map((x, i) => {
      const lesson = fixes(x)
      return moment(d, x, i, stone(!i, i), [[L.scene, x.scene], [L.cost, x.cost], [L.sign, x.sign]],
        lesson ? more('wisdom', LINKS.fix, lesson.id) : x.lesson && part(L.todo, $('p', {}, x.lesson)))
    }),
    summary(s.findings?.stumbles),
  ]
}

// A sentence to copy, with its button.
function paste(sentence) {
  const label = $('span', { 'data-t': L.copy, 'aria-live': 'polite' }, L.copy)
  return $('div', { class: 'paste' }, $('p', {}, sentence), $('button', { type: 'button', class: 'soft', onclick: () => copy(sentence, label) }, label))
}
// One lesson is one stop: what happened, why it matters, three steps, a weak request beside a good one, the sentence
// to copy, and where the number stands today and should go. A part the story lacks is left out.
function lesson(x, i) {
  const m = x.measure, all = m?.of || 100
  return $('section', { class: 'lesson-stop', 'data-stop': x.id }, $('h2', {}, $('span', { class: 'flagnum', 'aria-hidden': 'true' }, i + 1), x.title || x.text),
    x.happened && part(L.happened, $('p', {}, x.happened)), x.why && part(L.why, $('p', {}, x.why)),
    x.steps?.length > 0 && part(L.steps, $('ol', { class: 'steps-list' }, x.steps.map(t => $('li', {}, t)))),
    (x.weak || x.better) && $('div', { class: 'bubbles' }, x.weak && $('div', { class: 'bubble weak' }, $('h4', {}, L.instead), $('p', {}, x.weak)), x.better && $('div', { class: 'bubble good' }, $('h4', {}, L.write), $('p', {}, x.better))),
    x.say && part(L.paste, paste(x.say)),
    m && $('ul', { class: 'pictured bars goal' }, bar(T.todayIs(m), m.today / all, 'was'), bar(T.goalIs(m), m.goal / all, 'is')),
    x.check && $('p', { class: 'check' }, L.check, ' ', x.check))
}
function wisdom(d, s) {
  const lessons = s.lessons || [], first = lessons[0]
  return [
    lessons.length ? chartSection('lessons', { count: lessons.length }, L.lessons) : $('section', {}, empty('lessons')),
    ...lessons.map(lesson),
    first?.title && first.steps?.[0] && $('section', { class: 'allinall' }, $('p', { class: 'concl big one' }, T.oneThing(first.title, first.steps[0]))),
  ]
}

// A short history and a shared page get their own words.
const page = make => (d, s) => { mode = { shared: !!d.shared, short: d.covered.months < 11 }; return make(d, s) }
export const PAGES = Object.fromEntries(Object.entries({ recap, journey, achievements, character, glimmers, stumbles, wisdom }).map(([k, f]) => [k, page(f)]))
