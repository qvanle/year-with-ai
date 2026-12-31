// The content of the seven tabs, in pictures. The drawing language follows the logo: dots joined by lines.
// All text goes in as text, never as HTML. Colours come from style.css.
import { CAPTIONS, companion, closeTo, CONCLUSION, EMPTY, FINDINGS, FIRST_STEPS, FAMILIES, HABITS, LABELS as L, SENTENCES, SIDES, SKY, TYPES, unit, UNITS } from './words.js'

export const $ = (t, p = {}, ...kids) => { const e = document.createElement(t); set(e, p); e.append(...kids.flat(9).filter(k => k != null && k !== false)); return e }
export const S = (t, p = {}, ...kids) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); set(e, p); e.append(...kids.flat(9).filter(k => k != null && k !== false)); return e }
function set(e, p) { for (const [k, v] of Object.entries(p)) if (v == null || v === false) continue; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v) }

const tip = document.getElementById('tip')
export const hint = text => ({ onpointerenter: e => show(e, text), onpointermove: e => show(e, text), onpointerleave: hide, onfocus: e => show(e, text), onblur: hide })
function show(e, text) { const r = e.target.getBoundingClientRect(); tip.textContent = text; tip.hidden = false; const x = e.clientX || r.x + r.width / 2, y = e.clientY || r.y; tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, x - tip.offsetWidth / 2)) + 'px'; tip.style.top = Math.max(8, y - tip.offsetHeight - 14) + 'px' }
export function hide() { tip.hidden = true }
async function copy(text, label) { try { await navigator.clipboard.writeText(text); label.textContent = L.copied } catch { label.textContent = L.byHand } setTimeout(() => label.textContent = label.dataset.t, 2200) }

const MONTHS = 'January February March April May June July August September October November December'.split(' ')
const num = n => n.toLocaleString('en-US')
const compact = n => n >= 10000 ? Math.round(n / 1000) + 'k' : n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n)
const parts = d => d.split('-').map(Number)
const nice = d => { const [, m, day] = parts(d); return `${day} ${MONTHS[m - 1]}` }
const monthName = m => MONTHS[+m.slice(5, 7) - 1]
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

const section = (title, caption, ...kids) => $('section', {}, title && $('h2', {}, title), caption && $('p', { class: 'caption' }, caption), ...kids)
const empty = key => $('p', { class: 'empty' }, $('i'), EMPTY[key])
const note = s => $('p', { class: 'note' }, s)
const finding = s => $('p', { class: 'finding' }, s)
const figure = (n, label) => $('div', { class: 'figure' }, $('b', {}, typeof n === 'number' ? num(n) : n), $('span', {}, label))
// A small mark for a legend: the same shape and class as in the drawing.
const key = (label, ...shapes) => $('span', {}, S('svg', { width: 18, height: 18, viewBox: '-9 -9 18 18', 'aria-hidden': 'true' }, shapes), label)

// ---- Recap
function trail(d, turns) {
  const code = d.has_code, counted = code ? L.changes : L.messages
  const per = {}; if (!code) for (const [day, n] of d.days) per[monday(day)] = (per[monday(day)] || 0) + n
  const weeks = d.weeks.map(([w, n]) => [w, code ? n : per[w] || 0]), top = Math.max(1, ...weeks.map(w => w[1]))
  const marks = turns.map(t => ({ ...t, at: weeks.findIndex(w => w[0] === monday(t.date)) })).filter(t => t.at >= 0).map((t, i) => ({ ...t, i: i + 1 }))
  const draw = W => {
    const n = weeks.length, step = Math.min(70, (W - 30) / Math.max(1, n - 1)), left = (W - step * (n - 1)) / 2, base = 250, x = i => left + i * step
    const y = i => 76 + 26 * Math.sin(i / Math.max(8, n - 1) * 10) + 8 * Math.sin(i * 1.3)
    const pts = weeks.map((_, i) => [x(i), y(i)]), bw = clamp(step * .62, 2.5, 22)
    const bars = weeks.map(([w, v], i) => {
      const h = v ? Math.max(3, v / top * 96) : 1.5
      return hit(S('g', {}, S('rect', { x: x(i) - step / 2, y: base - 100, width: step, height: 102, fill: 'transparent' }),
        S('rect', { x: x(i) - bw / 2, y: base - h, width: bw, height: h, rx: Math.min(bw / 2, 4, h / 2), class: v ? 'f2' : 'fq' })), `${L.weekOf} ${nice(w)}: ${num(v)} ${unit(v, counted)}`)
    })
    rove(bars)
    let used = -99
    const monthOf = w => { const end = iso(utc(w) + 6 * 864e5); return (end > d.covered.last ? d.covered.last : end).slice(0, 7) }
    const names = weeks.map(([w], i) => { const m = monthOf(w), before = i && monthOf(weeks[i - 1][0])
      if (m === before || x(i) - used < 34) return null; used = x(i); return text(x(i), base + 22, monthName(m).slice(0, 3), { class: 'axis' }) })
    let last = -99, high = false
    const turned = marks.map(t => {
      const px = x(t.at), py = y(t.at); high = px - last < 28 && !high; last = px
      const cy = py - (high ? 34 : 0)
      return hit(S('g', {}, high && path(`M${px} ${py}V${cy}`, 's1'), dot(px, cy, 12, 'turn'), text(px, cy + 4.5, t.i, { class: 'num' })), `${L.turn} ${t.i}, ${nice(t.date)}: ${t.title}`)
    })
    rove(turned)
    return svg(W, base + 30, `${CAPTIONS.trail} ${n} weeks, the busiest with ${num(top)} ${unit(top, counted)}.`,
      path(through(pts), 'way'), pts.map(p => dot(p[0], p[1], clamp(step * .2, 1.6, 4.5), 'f1')), bars, names,
      text(left - bw / 2, base - 108, `${num(top)} ${unit(top, counted)} ${L.busiestWeek}`, { class: 'axis', 'text-anchor': 'start' }), turned)
  }
  return [fluid(draw), marks.length > 0 && $('ol', { class: 'legend turns' }, marks.map(t => $('li', {}, $('b', {}, t.i), t.title)))]
}

function hills(months) {
  const top = Math.max(1, ...months.map(m => m.messages))
  return fluid(W => {
    const n = months.length, step = Math.min(200, W / (n + .6)), left = (W - step * n) / 2 + step / 2, base = 200
    const at = months.map((m, i) => [left + i * step, base - 14 - m.messages / top * 140])
    const nodes = rove(months.map((m, i) => {
      const [x, y] = at[i], w = step * .95
      return hit(S('g', {}, path(`M${x - w} ${base}C${x - w * .45} ${base} ${x - w * .4} ${y} ${x} ${y}S${x + w * .45} ${base} ${x + w} ${base}Z`, 'hill'),
        dot(x, y, 4.5, 'f1'), (step >= 44 || m.messages === top) && text(x, y - 12, compact(m.messages), { class: 'value' })), `${monthName(m.month)}: ${num(m.messages)} ${unit(m.messages, L.messages)}`)
    }))
    return svg(W, base + 30, `${CAPTIONS.hills} ${months.map(m => `${monthName(m.month)} ${m.messages}`).join(', ')}.`,
      path(`M0 ${base}H${W}`, 'base'), nodes, months.map((m, i) => text(at[i][0], base + 22, monthName(m.month).slice(0, step < 40 ? 1 : 3), { class: 'axis' })))
  })
}

function quests(q) {
  const waiting = Math.min(q.waiting, q.chats), each = Math.ceil(q.chats / 900)
  const all = Math.ceil(q.chats / each), late = Math.round(waiting / each)
  return [fluid(W => {
    const cell = clamp(Math.floor(Math.sqrt(W * 130 / all)), 9, 30), cols = Math.min(all, Math.floor(W / cell)), rows = Math.ceil(all / cols), left = (W - cols * cell) / 2
    // waiting chats are spread through the field, and differ by shape as well as colour
    const marked = new Set(Array.from({ length: late }, (_, i) => Math.floor((i + .5) * all / late)))
    return svg(W, rows * cell + 4, `${num(q.chats)} ${unit(q.chats, L.chats)}, ${num(waiting)} ${L.waiting}.`, Array.from({ length: all }, (_, i) => {
      const x = left + (i % cols + .5) * cell, y = (Math.floor(i / cols) + .5) * cell + 2
      return marked.has(i) ? [dot(x, y, cell * .36, 'ring-wait'), dot(x, y, cell * .13, 'fw')] : dot(x, y, cell * .24, 'f1')
    }).flat())
  }), $('div', { class: 'legend' }, key(`${num(waiting)} ${L.waiting}`, dot(0, 0, 7, 'ring-wait'), dot(0, 0, 2.5, 'fw')),
    key(`${num(q.chats - waiting)} ${L.others}`, dot(0, 0, 4.5, 'f1')), each > 1 && $('span', {}, `1 dot: ${each} ${L.chats}`))]
}

const star = (x, y, r, cls) => path(`M${x} ${y - r}Q${x + r * .18} ${y - r * .18} ${x + r} ${y}Q${x + r * .18} ${y + r * .18} ${x} ${y + r}Q${x - r * .18} ${y + r * .18} ${x - r} ${y}Q${x - r * .18} ${y - r * .18} ${x} ${y - r}Z`, cls)

// Compass by day, constellation at night: the same places, so both worlds read the same.
function compass(habits) {
  const lit = habits.filter(h => h.lit)
  const said = h => h.lit ? `${h.points} ${L.of} ${h.max}` : L.unlit
  return [fluid(W => {
    const narrow = W < 560, R = clamp(W / 2 - (narrow ? 94 : 190), 70, 170), cx = W / 2, cy = R + (narrow ? 74 : 56), turn = i => (i / habits.length) * 2 * Math.PI - Math.PI / 2
    const at = (i, r) => [cx + Math.cos(turn(i)) * r, cy + Math.sin(turn(i)) * r]
    const spot = (h, i) => at(i, h.lit ? R * h.points / h.max : R * .62)
    const shape = through(habits.map((h, i) => h.lit && spot(h, i)).filter(Boolean)) + 'Z'
    const nodes = rove(habits.map((h, i) => {
      const [x, y] = spot(h, i)
      return hit(S('g', {}, dot(x, y, 16, 'none'), h.lit ? [dot(x, y, 6, 'f1 day-only'), star(x, y, 9 + h.points * 2.2, 'f1 night-only')] : star(x, y, 13, 'unlit')),
        `${HABITS[h.id].name}: ${said(h)}`)
    }))
    const labels = habits.map((h, i) => {
      const [x, y] = at(i, R + 20), c = Math.cos(turn(i)), words = HABITS[h.id].name.split(' ')
      const half = Math.ceil(words.length / 2), lines = narrow && words.length > 1 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [HABITS[h.id].name]
      const anchor = c > .3 ? 'start' : c < -.3 ? 'end' : 'middle', up = Math.sin(turn(i)) < -.6 ? lines.length * 16 : 0
      return S('g', { class: 'label', 'aria-hidden': 'true' }, lines.map((l, k) => text(x, y - up + k * 16, l, { 'text-anchor': anchor })),
        text(x, y - up + lines.length * 16, said(h), { class: 'axis', 'text-anchor': anchor }))
    })
    const rand = i => (Math.sin(i * 91.7) * 4375.85 % 1 + 1) % 1
    return svg(W, cy + R + (narrow ? 62 : 54), `${CAPTIONS.habits} ${habits.map(h => `${HABITS[h.id].name} ${said(h)}`).join(', ')}.`,
      S('g', { class: 'day-only' }, [1, 2, 3, 4].map(k => dot(cx, cy, R * k / 4, 'grid')), habits.map((_, i) => path(through([[cx, cy], at(i, R)]), 'grid')),
        path(`M${cx} ${cy - R - 8}l5 12h-10Z`, 'f1')),
      S('g', { class: 'night-only' }, Array.from({ length: 46 }, (_, i) => dot(cx + (rand(i) - .5) * R * 2.4, cy + (rand(i + 50) - .5) * R * 2.1, .7 + rand(i + 9), 'fq')),
        habits.map((_, i) => path(through([[cx, cy], at(i, R)]), 'faint'))),
      lit.length > 1 && path(shape, 'area'), labels, nodes)
  }), lit.length < habits.length && note(lit.length ? SENTENCES.unlit : EMPTY.habits)]
}

function recap(d, s) {
  const r = d.road, commits = sum(d.months.map(m => m.commits))
  return [
    s.private_warning && $('div', { class: 'warning', role: 'alert' }, S('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, path('M12 3L22 20H2Z', 's-bad'), path('M12 10v4M12 17v.2', 's-bad')),
      $('div', {}, $('h2', {}, SENTENCES.warning), $('p', {}, s.private_warning))),
    s.headline ? $('p', { class: 'headline' }, s.headline) : empty('story'),
    s.conclusion && $('dl', { class: 'conclusion' }, Object.entries(CONCLUSION).map(([k, lead]) => s.conclusion[k] && $('div', {}, $('dt', {}, lead), $('dd', {}, s.conclusion[k])))),
    section(null, null, $('div', { class: 'figures' }, figure(r.days_on, unit(r.days_on, L.walked)), figure(d.messages, unit(d.messages, L.messages)), d.has_code ? figure(commits, unit(commits, L.changes)) : figure(d.chats, unit(d.chats, L.chats)))),
    section(null, CAPTIONS.trail, ...trail(d, s.turns || [])),
    section(null, CAPTIONS.hills, hills(d.months)),
    section(null, d.quests ? CAPTIONS.quests : null, ...(d.quests ? quests(d.quests) : [empty('quests')])),
    section(null, CAPTIONS.habits, ...compass(d.habits)),
  ]
}

// ---- Journey
function calendar(d) {
  const by = Object.fromEntries(d.days.map(([day, m, c]) => [day, [m, c]]))
  const busy = d.days.map(x => x[1] + x[2]).filter(Boolean).sort((a, b) => a - b), q = k => busy[Math.floor(busy.length * k)]
  const cuts = [q(.25), q(.5), q(.8)], level = v => v ? 1 + cuts.filter(c => v > c).length : 0
  const square = (x, y, cell, l) => { const z = cell * [.24, .46, .62, .78, .92][l]; return S('rect', { x: x - z / 2, y: y - z / 2, width: z, height: z, rx: z * (l ? .28 : .5), class: 'l' + l }) }
  const [y0, m0] = parts(d.covered.first), [y1, m1] = parts(d.covered.last)
  const from = Date.UTC(y0, m0 - 1, 1), start = utc(monday(iso(from))), end = Date.UTC(y1, m1, 0), count = Math.floor((end - start) / 7 / 864e5) + 1
  return [fluid(W => {
    const span = count > 30 && W / count < 11 ? Math.ceil(count / 2) : count, cell = Math.min(24, W / span), rows = Math.ceil(count / span), tall = cell * 7 + 34
    const left = (W - cell * span) / 2, nodes = [], names = []
    for (let t = start; t <= end; t += 864e5) {
      const i = Math.round((t - start) / 864e5), week = Math.floor(i / 7), x = left + (week % span + .5) * cell, y = Math.floor(week / span) * tall + 24 + (i % 7 + .5) * cell, day = iso(t)
      if (t < from) continue
      if (day.endsWith('-01')) names.push(text(x - cell / 2, Math.floor(week / span) * tall + 14, monthName(day).slice(0, 3), { class: 'axis', 'text-anchor': 'start' }))
      if (!by[day]) { names.push(dot(x, y, 1, 'fq')); continue }
      const [m, c] = by[day]
      nodes.push(hit(S('g', {}, S('rect', { x: x - cell / 2, y: y - cell / 2, width: cell, height: cell, fill: 'transparent' }), square(x, y, cell, level(m + c))),
        `${nice(day)}: ${m || c ? `${m} ${unit(m, L.messages)}${d.has_code ? `, ${c} ${unit(c, L.changes)}` : ''}` : L.rest}`))
    }
    rove(nodes, 7, 1)
    return svg(W, rows * tall - 6, `${CAPTIONS.calendar} ${d.road.days_on} ${unit(d.road.days_on, L.walked)}, ${L.of} ${d.road.days_total}.`, names, nodes)
  }), $('div', { class: 'legend' }, key(L.rest, square(0, 0, 18, 0)), $('span', {}, L.quiet, [1, 2, 3, 4].map(l => S('svg', { width: 18, height: 18, viewBox: '-9 -9 18 18', 'aria-hidden': 'true' }, square(0, 0, 18, l))), L.busy))]
}

function hours(d) {
  const top = Math.max(1, ...d.hours)
  return fluid(W => {
    const R = Math.min(170, W / 2 - 30), r = R * .46, cx = W / 2, cy = R + 30, at = (h, v) => [cx + Math.sin(h / 12 * Math.PI) * v, cy - Math.cos(h / 12 * Math.PI) * v]
    const [a, b, c, e] = [at(0, R + 8), at(6, R + 8), at(6, r - 8), at(0, r - 8)]
    const nodes = rove(d.hours.map((n, h) => {
      const tip = at(h + .5, r + (R - r) * n / top)
      return hit(S('g', {}, path(through([at(h + .5, r), at(h + .5, R)]), 'wide'), n ? [path(through([at(h + .5, r), tip]), 'spoke'), dot(...tip, clamp(R / 30, 3.5, 6), 'f1')] : dot(...at(h + .5, r), 2.2, 'fm')),
        `${h}:00 to ${h + 1}:00: ${num(n)} ${unit(n, L.messages)}`)
    }))
    return svg(W, 2 * R + 60, `${CAPTIONS.clock} ${d.night_pct}% ${L.atNight}.`,
      path(`M${a}A${R + 8} ${R + 8} 0 0 1 ${b}L${c}A${r - 8} ${r - 8} 0 0 0 ${e}Z`, 'nightpart'), dot(cx, cy, r - 8, 'grid'),
      [0, 6, 12, 18].map(h => { const [x, y] = at(h, R + 20); return text(x, y + 4, h, { class: 'axis' }) }),
      text(...at(3, R + 26), L.night, { class: 'axis', 'text-anchor': 'start' }), nodes,
      text(cx, cy + 4, `${Math.round(d.night_pct)}%`, { class: 'big' }), text(cx, cy + 24, L.night, { class: 'axis' }))
  })
}

// Joined dots for days walked, open dots for days of rest.
function chain(n, walked, label) {
  return fluid(W => {
    const cell = clamp(W / Math.max(1, n), 9, 26), cols = Math.max(1, Math.floor(W / cell)), rows = Math.ceil(n / cols)
    const pts = Array.from({ length: n }, (_, i) => { const row = Math.floor(i / cols), k = row % 2 ? cols - 1 - i % cols : i % cols; return [(k + .5) * cell, row * cell + cell / 2 + 3] })
    return svg(W, Math.max(1, rows) * cell + 6, label, n > 0 && path(through(pts), walked ? 's1' : 'dash'), pts.map(p => dot(...p, cell * (walked ? .27 : .25), walked ? 'f1' : 'ring')))
  })
}

function road(r) {
  const one = (title, x, walked) => $('div', {}, $('h2', {}, title), figure(x.days, x.days === 1 ? L.day : L.days),
    x.days > 0 && $('p', { class: 'when' }, x.from === x.to ? nice(x.from) : `${nice(x.from)} to ${nice(x.to)}`), chain(x.days, walked, `${title}: ${x.days} ${L.days}`))
  return $('section', {}, $('div', { class: 'pair' }, one(L.walks, r.longest_walk, true), one(L.rests, r.longest_rest, false)), note(SENTENCES.rest))
}

function turns(all) {
  if (!all.length) return section(L.turns, null, empty('turns'))
  let i = 0
  const card = $('div', { class: 'turn-card', 'aria-live': 'polite' })
  const button = (label, by) => $('button', { type: 'button', class: 'soft', onclick: () => go(i + by) }, label)
  const back = button(L.previous, -1), on = button(L.next, 1)
  const stops = all.map((t, k) => $('button', { type: 'button', class: 'stop', 'aria-label': `${L.turn} ${k + 1}: ${t.title}`, onclick: () => go(k) }, k + 1))
  const go = k => {
    i = clamp(k, 0, all.length - 1); const t = all[i]
    card.replaceChildren($('p', { class: 'when' }, nice(t.date)), $('h3', {}, t.title), $('p', {}, t.text))
    stops.forEach((s, n) => s.setAttribute('aria-current', n === i)); back.setAttribute('aria-disabled', i === 0); on.setAttribute('aria-disabled', i === all.length - 1)
  }
  go(0)
  return section(L.turns, CAPTIONS.turns, $('div', { class: 'stops' }, stops), card, $('div', { class: 'steps' }, back, on), note(SENTENCES.reading))
}

const journey = (d, s) => [
  finding(FINDINGS.journey({ on: d.road.days_on, total: d.road.days_total })),
  section(L.calendar, CAPTIONS.calendar, ...calendar(d)),
  section(L.clock, CAPTIONS.clock, hours(d)),
  road(d.road),
  turns(s.turns || []),
]

// ---- Achievements
function made(d) {
  if (!d.has_code) return [empty('code')]
  let kind = 'code'
  const of = { code: L.lines, features: L.added }
  const chart = fluid(W => {
    const n = d.months.length, step = Math.min(120, W / n), left = (W - step * n) / 2 + step / 2, base = 220, top = Math.max(1, ...d.months.map(m => m[kind])), bw = clamp(step * .5, 8, 44)
    const nodes = rove(d.months.map((m, i) => {
      const x = left + i * step, v = m[kind], h = v / top * 180, r = Math.min(bw / 2, 4, h)
      return hit(S('g', {}, S('rect', { x: x - step / 2, y: 10, width: step, height: base - 10, fill: 'transparent' }),
        h > 0 && path(`M${x - bw / 2} ${base}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}Z`, 'f1'),
        step >= 34 && text(x, base - h - 9, compact(v), { class: 'value' })), `${monthName(m.month)}: ${num(v)} ${unit(v, of[kind])}`)
    }))
    return svg(W, base + 30, `${L.months}, ${of[kind]}. ${d.months.map(m => `${monthName(m.month)} ${m[kind]}`).join(', ')}.`,
      path(`M0 ${base}H${W}`, 'base'), nodes, d.months.map((m, i) => text(left + i * step, base + 22, monthName(m.month).slice(0, step < 34 ? 1 : 3), { class: 'axis' })),
      step < 34 && text(left - step / 2, 12, `${compact(top)} ${unit(top, of[kind])}`, { class: 'axis', 'text-anchor': 'start' }))
  })
  const unitLine = $('p', { class: 'when' }, of.code)
  const buttons = ['code', 'features'].map(k => $('button', { type: 'button', 'aria-pressed': k === kind, onclick: () => {
    kind = k; buttons.forEach((b, i) => b.setAttribute('aria-pressed', ['code', 'features'][i] === k)); unitLine.textContent = of[k]; paint(chart, true)
  } }, L[k]))
  return [$('div', { class: 'switch' }, $('div', {}, buttons), unitLine), chart]
}

function outcomes(q) {
  const rows = [['done', q.done], ['mostly', q.mostly], ['notDone', q.not_done], ['talk', q.talk]], top = Math.max(1, ...rows.map(r => r[1]))
  return [$('dl', { class: 'rows' }, rows.map(([k, n]) => $('div', {}, $('dt', {}, L[k]),
    $('dd', {}, $('span', { class: 'reach', 'aria-hidden': 'true' }, $('i', { style: `width:${n / top * 100}%`, class: k })), $('b', {}, num(n)))))),
    $('p', { class: 'legend' }, key(`${num(q.waiting)} ${L.waiting}`, dot(0, 0, 7, 'ring-wait'), dot(0, 0, 2.5, 'fw')))]
}

function craft(all) {
  const line = k => {
    const have = all.map(c => [c.period, c[k]]), top = Math.max(1, ...have.map(h => h[1] || 0))
    const said = v => v == null ? SENTENCES.notMeasured : k === 'per_active_day' ? String(v) : `${Math.round(v)}%`
    return $('div', {}, $('h3', {}, L[k]), fluid(W => {
      const step = Math.min(120, W / have.length), x = i => (i + .5) * step, y = v => 76 - v / top * 46
      const pts = have.map(([, v], i) => v != null && [x(i), y(v)]).filter(Boolean)
      const nodes = rove(have.map(([p, v], i) => v != null && hit(S('g', {}, dot(x(i), y(v), 5.5, 'f1'), text(x(i), y(v) - 12, said(v), { class: 'value' })), `${L[k]}, ${p}: ${said(v)}`)).filter(Boolean))
      return svg(W, 104, `${L[k]}: ${have.map(([p, v]) => `${p} ${said(v)}`).join(', ')}.`, path(through(pts), 's1'), nodes, have.map(([p], i) => text(x(i), 100, p, { class: 'axis' })))
    }))
  }
  return $('div', { class: 'pair' }, ['per_active_day', 'with_tests_pct', 'fix_pct', 'undo_pct'].map(line))
}

function achievements(d, s) {
  const lines = (s.months || []).filter(m => d.months.some(x => x.month === m.month))
  return [
    finding(d.has_code ? FINDINGS.changes({ changes: sum(d.months.map(m => m.commits)), features: sum(d.months.map(m => m.features)) }) : FINDINGS.chats({ chats: d.chats })),
    section(L.months, d.has_code ? CAPTIONS.months : null, ...made(d), lines.length ? $('ul', { class: 'lines' }, lines.map(m => $('li', {}, $('b', {}, monthName(m.month)), $('span', {}, m.text)))) : empty('months'), note(SENTENCES.moreCode)),
    section(L.outcomes, null, ...(d.quests ? outcomes(d.quests) : [empty('quests')])),
    section(L.craft, d.craft?.length > 1 ? CAPTIONS.craft : null, d.craft?.length > 1 ? craft(d.craft) : empty('craft')),
  ]
}

// ---- Character
const skyIcon = sky => S('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, sky === 'moon'
  ? path('M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z', 'f1')
  : [dot(12, 12, 5, 'f1'), path('M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2', 's1')])

function kind(t) {
  if (t.first_steps) return $('section', { class: 'type' }, $('p', { class: 'typename' }, FIRST_STEPS.name), $('p', { class: 'typeline' }, FIRST_STEPS.line), $('p', {}, FIRST_STEPS.why))
  if (!t.code) return $('section', {}, empty('type'))
  const type = TYPES[t.code], family = FAMILIES[type.family]
  return $('section', { class: 'type' },
    $('h2', { class: 'typename' }, type.name),
    $('p', { class: 'sign' }, $('span', { class: 'code' }, [...t.code].map(l => $('b', {}, l))), t.sky && $('span', {}, skyIcon(t.sky), SKY[t.sky].under)),
    $('p', { class: 'typeline' }, type.line),
    $('div', { class: 'pair' }, $('div', {}, $('h3', {}, L.gift), $('p', {}, type.gift)), $('div', {}, $('h3', {}, L.shadow), $('p', {}, type.shadow))),
    $('p', { class: 'family' }, `${family.name} ${family.about}.`), t.sky && $('p', { class: 'family' }, SKY[t.sky].means),
    t.first_guess && note(SENTENCES.firstGuess),
    t.near.length > 0 && $('div', {}, t.near.map(c => $('p', {}, closeTo(c)))))
}

// Where the line is in the middle: the way on the left, the way on the right, and the value at the far right.
const SCALE = { begin: ['P', 'M', 50], lead: ['C', 'F', 24], look: ['H', 'W', 60], move: ['R', 'B', 6] }
function sides(all) {
  return $('div', { class: 'sides' }, all.filter(s => SCALE[s.id]).map(s => {
    const [a, b, max] = SCALE[s.id], side = SIDES[s.id]
    const at = s.value != null ? s.value <= s.line ? s.value / s.line * 50 : 50 + Math.min(1, (s.value - s.line) / (max - s.line)) * 50 : s.letter ? (s.letter === a ? 22 : 78) : null
    const value = s.value == null ? (s.asked ? L.told : SENTENCES.notMeasured) : `${side.measure}: ${Math.round(s.value * 10) / 10}${s.id === 'begin' || s.id === 'look' ? '%' : ''}`
    const way = l => $('span', { class: l === s.letter ? 'mine' : null }, $('b', {}, `${l} ${side.ways[l].name}`), side.ways[l].means)
    return $('div', {}, $('h3', {}, side.question), $('div', { class: 'ways' }, way(a), way(b)),
      $('div', { class: 'track', role: 'img', 'aria-label': `${side.question} ${s.letter ? side.ways[s.letter].name : SENTENCES.notMeasured}. ${value}. ${side.line}.` },
        $('s'), at != null && $('i', { style: `left:${at}%`, class: s.close_call ? 'close' : s.value == null ? 'told' : null })),
      $('p', { class: 'when' }, `${value}. ${side.line}.`, s.close_call && $('strong', {}, ` ${L.closeCall}.`)))
  }))
}

function mate(code) {
  const c = companion(code), t = TYPES[c]
  return section(L.companion, CAPTIONS.companion, $('div', { class: 'mate' }, S('svg', { viewBox: '0 0 120 40', 'aria-hidden': 'true' }, path('M14 26C40 4 80 40 106 14', 's1'), dot(14, 26, 9, 'f1'), dot(106, 14, 9, 'f2')),
    $('div', {}, $('h3', {}, `${t.name}, ${c}`), $('p', {}, t.line))), note(SENTENCES.forFun))
}

const points = (h, v) => h.id === 'focus' ? (v <= 2 ? 4 : v <= 3 ? 3 : v <= 4 ? 2 : 1) : 1 + h.edges.filter(e => v >= e).length
function habitRows(habits) {
  const rows = habits.map(h => {
    const then = h.lit && h.first != null ? points(h, h.first) : null, name = HABITS[h.id].name
    const said = !h.lit ? L.unlit : h.first == null ? `${h.value} ${unit(h.value, UNITS[h.id])}` : `${L.before} ${h.first}, ${L.now} ${h.value} ${unit(h.value, UNITS[h.id])}`
    const x = i => 10 + (i - 1) * 40, w = x(h.max) + 10
    return $('div', {}, $('dt', {}, name), $('dd', {}, S('svg', { width: w, height: 24, viewBox: `0 0 ${w} 24`, role: 'img', 'aria-label': `${name}: ${h.lit ? `${h.points} ${L.of} ${h.max}. ` : ''}${said}` },
      path(`M10 12H${w - 10}`, h.lit ? 'base' : 'dash'), h.lit && path(`M10 12H${x(h.points)}`, 's1'),
      Array.from({ length: h.max }, (_, i) => dot(x(i + 1), 12, 5, h.lit && i < h.points ? 'f1' : 'ring')),
      then != null && dot(x(then), 12, 9.5, 'then'), h.lit && dot(x(h.points), 12, 7, 'f1')), $('p', { class: 'when' }, said)))
  })
  return [$('dl', { class: 'rows habits' }, rows), habits.some(h => h.first != null) && $('p', { class: 'legend' }, key(L.before, dot(0, 0, 7, 'then')), key(L.now, dot(0, 0, 6, 'f1'))),
    habits.some(h => !h.lit) && note(SENTENCES.unlit)]
}

function character(d, s) {
  const t = d.type, missing = (d.missing || []).filter(m => SIDES[m])
  return [
    kind(t),
    !t.first_steps && missing.length > 0 && section(L.ask, null, $('ul', { class: 'lines' }, missing.map(m => $('li', {}, $('span', {}, SIDES[m].ask))))),
    section(L.sides, CAPTIONS.sides, sides(t.sides)),
    t.code && !t.first_steps && mate(t.code),
    section(L.then, d.habits.some(h => h.first != null) ? CAPTIONS.then : null, ...habitRows(d.habits), d.score ? note(SENTENCES.lines) : note(SENTENCES.noScore)),
    section(L.questions, null, s.questions?.length ? $('ol', { class: 'questions' }, s.questions.map(q => $('li', {}, q))) : empty('story'), note(SENTENCES.notATest)),
  ]
}

// ---- The words of the road
function onRoad(list, key, cls, body) {
  return list?.length ? $('ul', { class: 'path ' + cls }, list.map(x => $('li', {}, mark(cls), $('div', {}, body(x))))) : empty(key)
}
const mark = cls => S('svg', { viewBox: '-20 -20 40 40', 'aria-hidden': 'true' },
  cls === 'lights' ? [dot(0, 0, 17, 'halo'), dot(0, 0, 6, 'f1'), S('g', { class: 'day-only' }, path('M0-15v5M0 10v5M-15 0h5M10 0h5M-10.5-10.5l3.5 3.5M7 7l3.5 3.5M10.500-10.500l-3.500 3.500M-7 7l-3.500 3.500', 's1')), S('g', { class: 'night-only' }, dot(12, -9, 2, 'f1'), dot(-11, 10, 1.5, 'f1'))]
    : cls === 'falls' ? [path('M0-12L12 0 0 12-12 0Z', 's-bad'), path('M-4-4L4 4M4-4L-4 4', 's-bad')] : [dot(0, 0, 12, 'ring'), dot(0, 0, 5, 'f1')])

// What a tab found, in one sentence: the story's own choice, or else its first item.
const found = (s, part) => s[part]?.length > 0 && finding(s.findings?.[part === 'lessons' ? 'wisdom' : part] || s[part][0].text)

const glimmers = (d, s) => [found(s, 'glimmers'), section(null, CAPTIONS.glimmers, onRoad(s.glimmers, 'glimmers', 'lights', g => [$('h2', {}, g.title), $('p', {}, g.text)]))]
const stumbles = (d, s) => [found(s, 'stumbles'), section(null, CAPTIONS.stumbles, onRoad(s.stumbles, 'stumbles', 'falls', g => [$('h2', {}, g.title), $('p', {}, g.text), $('p', { class: 'lesson' }, $('b', {}, L.lesson), ' ', g.lesson)]))]

function goal(g) {
  const end = (cls, head, value) => $('div', { class: cls }, $('span', {}, head), $('b', {}, value))
  return $('div', { class: 'goal' }, $('h3', {}, g.title),
    $('div', { class: 'way', 'aria-hidden': 'true' }, S('svg', { viewBox: '-12 -12 24 24' }, dot(0, 0, 8, 'f1')), $('i'), S('svg', { viewBox: '-12 -12 24 24' }, dot(0, 0, 9, 'ring'), dot(0, 0, 3.500, 'f1'))),
    $('div', { class: 'ends' }, end('', L.today, g.from), end('', L.goal, g.to)))
}

function carry(sentence) {
  const label = $('span', { 'data-t': L.copy, 'aria-live': 'polite' }, L.copy)
  return $('li', {}, $('p', {}, sentence), $('button', { type: 'button', class: 'soft', onclick: () => copy(sentence, label) }, label))
}

const wisdom = (d, s) => [
  found(s, 'lessons'),
  section(L.lessons, null, onRoad(s.lessons, 'lessons', 'kept', x => [$('p', {}, x.text)])),
  section(L.goals, s.goals?.length ? CAPTIONS.goals : null, s.goals?.length ? s.goals.map(goal) : empty('goals')),
  section(L.carry, s.carry?.length ? CAPTIONS.carry : null, s.carry?.length ? $('ul', { class: 'carry' }, s.carry.map(carry)) : empty('story')),
]

export const PAGES = { recap, journey, achievements, character, glimmers, stumbles, wisdom }
