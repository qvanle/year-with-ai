// The content of the seven tabs, in pictures. The drawing language follows the logo: dots joined by lines.
// All text goes in as text, never as HTML. Colours come from style.css.
import { TALES } from './tales.js'
import * as world from './world.js'
import { CAPTIONS, CHARTS, companion, closeTo, CONCLUSION, EMPTY, FINDINGS, FIRST_STEPS, FAMILIES, HABITS, LABELS as L, OUTCOMES, READ, SENTENCES, SIDES, SKY, TYPES, unit, UNITS } from './words.js'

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
export function clear() { sizes.disconnect(); hide(); opened = null }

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
  const summary = c.summary || type?.line || (t.first_steps ? FIRST_STEPS.line : ''), story = c.story || fixed.tale || ''
  return { type, summary, story, own,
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
  const c = character_(d, s), t = d.type, two = (c.story || c.summary).match(/[^.?!]+[.?!]+/g)?.slice(0, 2).join('').trim() || c.story
  const w = c.weaknesses[0], advice = c.advice.find(a => w?.id && a.for === w.id) || c.advice[0]
  const line = (k, x) => x && $('li', {}, sign(k), $('span', { class: 'kindname' }, L[k]), $('span', { class: 'tale' }, x.title || x.text))
  if (!t.code && !t.first_steps) return who(t)
  return [c.type && emblem(t.code, 'middle'), who(t), two && $('p', { class: 'tale two' }, two),
    c.type && $('ul', { class: 'three' }, line('strength', c.strengths[0]), line('weakness', w), line('advice', advice))]
}

// One sentence is open at a time, under the picture that was used.
let opened = null
function open(close, show) { const same = opened?.key === close.key; opened?.shut(); opened = null; if (!same) { show(); opened = close } }

// A part of a picture that is tapped, clicked or entered for its sentence. Pointing gives the short number.
function tap(node, sentence, short = sentence) { set(node, { role: 'button', 'aria-label': sentence, ...hint(short) }); node.classList.add('hit'); return node }

// Every chart: its name, one line on how to read it, and a place under the drawing where one sentence opens.
// The words about this traveller are there for screen readers from the start.
const lined = t => { const at = t.lastIndexOf(' ') + 1; return $('span', {}, t.slice(0, at), $('span', { class: 'tail' }, t.slice(at), $('i', { 'aria-hidden': 'true' }))) }
function frame(chart, n, own) {
  const about = CHARTS[chart].more(n).filter(Boolean).join(' '), id = 'said-' + chart
  const said = $('p', { class: 'said sr', id, 'aria-live': 'polite' }, about)
  const line = $('button', { type: 'button', class: 'explain', 'aria-expanded': 'false', 'aria-controls': id, onclick: () => say(about, chart) },
    lined(own || CHARTS[chart].line(n)))
  const shut = () => { said.textContent = about; said.classList.add('sr'); line.setAttribute('aria-expanded', 'false') }
  const say = (sentence, key = sentence) => { hide(); open({ key: chart + key, shut }, () => { said.textContent = sentence; said.classList.remove('sr'); line.setAttribute('aria-expanded', key === chart) }) }
  return { line, said, say, about }
}
function picture(tab, cls, chart, n, name, ...kids) {
  const { line, said, say } = frame(chart, n)
  const use = e => {
    const node = e.target.closest('.hit'); if (!node) return
    if (e.type === 'keydown') { if (e.key === 'Escape') { opened?.shut(); opened = null; return } if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault() }
    say(node.getAttribute('aria-label'))
  }
  return $('div', { class: `picture ${cls}${name ? '' : ' unnamed'}`, 'data-chart': chart, onclick: use, onkeydown: use }, name && $('h2', {}, name), line, tab && more(tab), kids, said)
}
const more = tab => $('a', { class: 'more', href: '#' + tab, 'aria-label': `${L.more} ${tab[0].toUpperCase() + tab.slice(1)}` },
  S('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' }, path('M4 10h12M11 5l5 5-5 5', 's1')))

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
  const said = (m, c) => m || c ? [m && `${num(m)} ${unit(m, L.messages)}`, c && `${num(c)} ${unit(c, L.changes)}`].filter(Boolean).join(', ') : L.rest
  return fluid(W => {
    const size = Math.min(620, W), R = size / 2, rim = R - 9, mark = R - 42, far = R - 57, near = Math.max(62, R * .37), disc = near - 8
    const turn = day => day / length * 2 * Math.PI, at = (a, r) => [R + Math.sin(a) * r, R - Math.cos(a) * r]
    const xy = (a, r) => at(a, r).map(v => v.toFixed(1)).join(' ')
    // Days are grouped on a narrow screen so that no ray gets thinner than 1.5 px.
    const each = Math.max(1, Math.ceil(2 / (turn(1) * near))), rays = [], dots = [], nodes = [], tips = {}
    for (let i = 0; i < d.days.length; i += each) {
      const group = d.days.slice(i, i + each)
      const a = turn(dayOf(group[0][0])), span = turn(group.length), mid = a + span / 2, v = sum(group.map(level)) / group.length
      const reach = v ? near + 8 + v / 5 * (far - near - 8) : near + 3
      group.forEach(x => tips[x[0]] = reach)
      if (v) {
        const thin = 1.5, wide = Math.max(thin, span * reach * .7)
        const p = (r, w, side) => xy(mid + side * w / 2 / r, r)
        rays.push(`M${p(near, thin, -1)}L${p(reach - wide / 2, wide, -1)}Q${xy(mid, reach + wide / 2)} ${p(reach - wide / 2, wide, 1)}L${p(near, thin, 1)}Z`)
      } else dots.push(at(mid, near + 2.5))
      const when = group.length > 1 ? `${nice(group[0][0])} ${L.to} ${nice(group.at(-1)[0])}` : nice(group[0][0])
      const told = d.shared ? how(Math.round(v) || (v ? 1 : 0)) : said(sum(group.map(x => x[1])), sum(group.map(x => x[2])))
      nodes.push(tap(path(`M${xy(a, near - 4)}L${xy(a, far)}L${xy(a + span, far)}L${xy(a + span, near - 4)}Z`, 'none'), `${when}: ${told}.`, `${when}: ${told}`))
    }
    rove(nodes)
    // Turning points sit on the rim; close ones move apart so that the numbers never touch.
    const gap = 25 / mark; let last = -9
    const turned = marks.map(t => {
      const real = turn(dayOf(t.date) + .5), a = last = Math.max(real, last + gap), [x, y] = at(a, mark)
      return [path(`M${xy(real, (tips[t.date] || near) + 3)}L${xy(a, mark - 11)}`, 'lead'),
        tap(S('g', {}, dot(x, y, 15, 'none'), dot(x, y, 11, 'turned'), text(x, y + 4, t.i, { class: 'num' })),
          `${L.turn} ${t.i}, ${nice(t.date)}: ${t.title}. ${t.text}`, `${nice(t.date)}: ${t.title}`)]
    })
    rove(turned.map(t => t[1]))
    const months = MONTHS.map((name, i) => {
      const a = turn((Date.UTC(y, i, 1) + Date.UTC(y, i + 1, 1) - 2 * first) / 2 / 864e5), [x, py] = at(a, rim), inside = name && d.months.some(m => +m.month.slice(5) === i + 1)
      return [text(x, py + 4, name.slice(0, 3), { class: inside ? 'axis' : 'axis off', 'aria-hidden': 'true' }),
        path(`M${xy(turn((Date.UTC(y, i, 1) - first) / 864e5), far + 3)}L${xy(turn((Date.UTC(y, i, 1) - first) / 864e5), far + 8)}`, 'tick')]
    })
    const fade = (id, ...stops) => S('radialGradient', { id, gradientUnits: 'userSpaceOnUse', cx: R, cy: R, r: far }, stops.map(([r, cls]) => S('stop', { offset: clamp(r / far, 0, 1), class: cls })))
    const moonlit = S('radialGradient', { id: 'moon', cx: '.38', cy: '.34', r: '.75' }, S('stop', { offset: 0, class: 'moon0' }), S('stop', { offset: 1, class: 'moon1' }))
    const stars = Array.from({ length: 70 }, (_, i) => { const a = rand(i) * 2 * Math.PI, [x, py] = at(a, near + 20 + rand(i + 31) * (R - near - 20)); return dot(x, py, .5 + rand(i + 7) * .9, 'spark') })
    // A soft flame behind the rays follows the two weeks around each day, so the sun keeps one living outline.
    const soft = d.days.map((_, i) => { let sum_ = 0, weight = 0; for (let k = -9; k <= 9; k++) { const x = d.days[i + k]; if (!x) continue; const w = 10 - Math.abs(k); sum_ += level(x) * w; weight += w } return [turn(dayOf(d.days[i][0]) + .5), near + 6 + sum_ / weight / 5 * (far - near - 8) * 1.12] })
    const ring = soft.filter((_, i) => i % 6 === 0 || i === soft.length - 1).map(([a, r]) => at(a, r))
    if (soft.length < length - 5) ring.unshift(at(soft[0][0], near)), ring.push(at(soft.at(-1)[0], near), ...soft.filter((_, i) => i % 6 === 0).reverse().map(([a]) => at(a, near - 2)))
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2].map(v => v.toFixed(1)).join(' ')
    const flame = `M${mid(ring.at(-1), ring[0])}` + ring.map((p, i) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(p, ring[(i + 1) % ring.length])}`).join('') + 'Z'
    const sunlit = S('radialGradient', { id: 'sunlit', cx: '.42', cy: '.38', r: '.68' }, S('stop', { offset: 0, class: 'sun0' }), S('stop', { offset: 1, class: 'sun1' }))
    const label = `${L.sun} ${num(d.road.days_on)} ${unit(d.road.days_on, L.walked)}, ${L.of} ${d.road.days_total}.`
    const out = svg(size, size, label,
      S('defs', {}, fade('ray', [near, 'ray0'], [near + (far - near) * .75, 'ray1']), S('radialGradient', { id: 'glow', gradientUnits: 'userSpaceOnUse', cx: R, cy: R, r: R }, [[0, 'glow0'], [disc / R, 'glow0'], [1, 'glow1']].map(([o, cls]) => S('stop', { offset: o, class: cls }))), moonlit, sunlit),
      dot(R, R, R, 'glow'), S('g', { class: 'night-only', 'aria-hidden': 'true' }, stars),
      path(Array.from({ length }, (_, i) => i < dayOf(d.covered.first) || i > dayOf(d.covered.last) ? `M${xy(turn(i + .5), near + 3)}h.01` : '').join(''), 'rimdays'),
      S('g', { class: 'rays' }, path(flame, 'flame'), path(rays.join(''), 'ray'), dots.map(p => dot(...p, 1.5, 'still'))),
      S('g', { class: 'day-only' }, dot(R, R, disc + 4, 'corona'), dot(R, R, disc, 'sun'), dot(R, R, disc - 6, 'rimlight')),
      S('g', { class: 'night-only' }, dot(R, R, disc, 'moon'), [[-.46, -.42, .17], [.5, -.3, .1], [.36, .52, .19], [-.56, .3, .09], [.04, -.68, .07]].map(([x, py, r]) => dot(R + x * disc, R + py * disc, r * disc, 'crater'))),
      text(R, R + disc * .14, num(d.road.days_on), { class: 'count', style: `font-size:${Math.round(disc * .7)}px` }),
      text(R, R + disc * .48, unit(d.road.days_on, L.days), { class: 'countname', style: `font-size:${Math.round(clamp(disc * .21, 13, 21))}px` }),
      months, nodes, turned)
    out.classList.add('year')
    return out
  })
}

// Better, weaker and next. Each is one small drawing; its sentence opens under it.
function verdict(k, c) {
  if (!c) return null
  const { title, text: sentence, chart } = typeof c === 'string' ? { title: CONCLUSION[k], text: c } : c
  const lead = CONCLUSION[k]
  const glyph = S('svg', { viewBox: '-10 -10 20 20', 'aria-hidden': 'true' }, k === 'good' ? path('M0 7V-7M-6-1L0-7L6-1', 's1') : k === 'gap' ? [dot(0, 0, 6, 'ring-wait'), dot(0, 0, 2, 'fw')] : [path('M-5 8V-8', 's1'), path('M-5-8H7L3-4L7 0H-5Z', 'f1')])
  const name = $('h2', {}, glyph, chart && $('span', { class: 'sr' }, lead + ': '), title || lead)
  if (!chart) return $('div', { class: 'picture verdict' }, name, more(TOLD[k]), $('p', { class: 'plain' }, sentence))
  const { line, said, say, about } = frame(k, { kind: chart.kind, text: sentence }, c.explain)
  const button = $('button', { type: 'button', class: 'show', onclick: () => say(about, k) }, $('span', { class: 'sr' }, `${title}. ${measured(chart)}`), fluid(W => drawn(k, chart, W)))
  return $('div', { class: 'picture verdict', 'data-chart': k }, name, line, more(TOLD[k]), button, said)
}
const TOLD = { good: 'glimmers', gap: 'stumbles', next: 'wisdom' }
const measured = c => c.kind === 'change' ? `${c.from} ${L.to} ${c.to} ${c.unit || ''}.` : `${c.value} ${c.of ? `${L.of} ${c.of} ` : ''}${c.unit || ''}.`
function drawn(k, c, W) {
  const w = Math.min(W, 340), V = Math.max(w, 240), H = 150, big = (x, y, s, p) => text(x, y, typeof s === 'number' ? num(s) : s, { class: 'huge', ...p })
  const out = (...kids) => S('svg', { width: w, height: H * w / V, viewBox: `0 0 ${V} ${H}`, 'aria-hidden': 'true' }, kids)
  // A share of a hundred says so, small beside its number.
  const hundred = c.of === 100 || /\bof 100\b/.test(c.unit || '')
  const beside = (x, y, anchor) => hundred && text(x, y, `${L.of} 100`, { class: 'axis', 'text-anchor': anchor })
  if (c.kind === 'change') {
    const top = Math.max(c.from, c.to, 1), y = v => 128 - v / top * 74, x0 = 36, x1 = V - 44
    if (k !== 'next') return out(path(`M8 140H${V - 8}`, 'base'), path(`M${x0} ${y(c.from)}H${x1}`, 'dash'),
      path(`M${x0} ${y(c.from)}L${x1} ${y(c.to)}`, 'slope'), dot(x0, y(c.from), 7, 'ring'), dot(x1, y(c.to), 9, 'f1'),
      big(x0, y(c.from) - 18, c.from, { class: 'huge soft-ink' }), big(x1, y(c.to) - 18, c.to), beside(x1 + 14, y(c.to) + 22, 'middle'))
    const mid = (x0 + x1) / 2, far = x1 - 4
    const man = S('g', { class: 'man' }); man.innerHTML = world.traveller(x0, 112, 1.5, 'currentColor')
    return out(path(`M8 140H${V - 8}`, 'base'), path(`M${x0 - 20} 116C${x0 + 30} 110 ${mid - 30} 138 ${mid} 120S${far - 40} 92 ${far} 96`, 'trailway'), man,
      path(`M${far} 97V46`, 's1'), path(`M${far} 46h30l-8 10l8 10h-30Z`, 'f1'), big(x0 + 4, 52, c.from, { class: 'huge soft-ink' }), big(far - 8, 32, c.to), beside(far + 4, 84, 'start'))
  }
  if (c.kind === 'share') {
    const step = 13.5, filled = Math.round(c.value / (c.of || 100) * 100), left = (V - 225) / 2
    return out(path(`M8 140H${V - 8}`, 'base'), Array.from({ length: 100 }, (_, i) => dot(left + (i % 10 + .5) * step, (Math.floor(i / 10) + .5) * step, i < filled ? 5 : 3, i < filled ? 'f1' : 'fq')),
      big(left + 190, 80, c.value), beside(left + 190, 102, 'middle'))
  }
  const n = Math.min(60, Math.round(c.value)), cols = Math.min(n, 12)
  return out(path(`M8 140H${V - 8}`, 'base'), big(V / 2, 72, c.value), Array.from({ length: n }, (_, i) => dot(V / 2 + (i % cols - (cols - 1) / 2) * 16, 98 + Math.floor(i / cols) * 12, 4.5, 'f1')))
}

// Columns for months and weekdays. `items` are [short name, value, sentence].
function columns(label, items, high = () => 200, numbered = true) {
  const top = Math.max(1, ...items.map(i => i[1])), best = items.findIndex(i => i[1] === top)
  return fluid(W => {
    const n = items.length, step = Math.min(120, W / n), left = (W - step * n) / 2 + step / 2, base = high(W), bw = clamp(step * .56, 8, 46)
    const nodes = rove(items.map(([, v, sentence], i) => {
      const x = left + i * step, h = v ? Math.max(2, v / top * (base - 30)) : 0, r = Math.min(bw / 2, 5, h)
      return tap(S('g', {}, S('rect', { x: x - step / 2, y: 0, width: step, height: base, fill: 'transparent' }),
        h > 0 && path(`M${x - bw / 2} ${base}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}Z`, i === best ? 'f1' : 'f2')), sentence)
    }))
    return svg(W, base + 26, label, path(`M0 ${base}H${W}`, 'base'), nodes,
      items.map(([name], i) => text(left + i * step, base + 21, step < 30 ? name.slice(0, 1) : name, { class: 'axis', 'aria-hidden': 'true' })),
      numbered && text(left + best * step, 21, compact(top), { class: 'value' }))
  })
}

const WEEK = 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split(' ')
function weekdays(d) {
  const by = WEEK.map(() => [0, 0])
  for (const x of d.days) { const w = (new Date(utc(x[0])).getUTCDay() + 6) % 7; by[w][0] += x[1]; by[w][1] += d.shared ? 0 : x[2] }
  return by.map(([m, c]) => [m, c, m + c])
}
function week(d) {
  const by = weekdays(d), mean = sum(by.map(b => b[2])) / 7
  const told = ([m, c, v]) => d.shared ? (v >= mean ? L.busyWeekday : L.quietWeekday) : `${num(m)} ${unit(m, L.messages)}${d.has_code ? `, ${num(c)} ${unit(c, L.changes)}` : ''}`
  return columns(`${L.week} ${by.map((b, i) => `${WEEK[i]} ${told(b)}`).join(', ')}.`, by.map((b, i) => [WEEK[i][0], b[2], `${WEEK[i]}: ${told(b)}.`]), W => 2 * dial(W) + 34, !d.shared)
}

const counted = d => d.has_code ? ['commits', L.changes] : d.months.every(m => m.chats != null) ? ['chats', L.chats] : ['messages', L.messages]
function output(d) {
  const [field, of] = counted(d)
  return columns(`${of}: ${d.months.map(m => `${monthName(m.month)} ${m[field]}`).join(', ')}.`,
    d.months.map(m => [monthName(m.month).slice(0, 3), m[field], `${monthName(m.month)}: ${num(m[field])} ${unit(m[field], of)}.`]))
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
  const told = (k, n) => `${num(n)} ${unit(n, L.chats)}: ${OUTCOMES[k].toLowerCase()}.`
  const chart = fluid(W => {
    const cell = clamp(Math.floor(Math.sqrt(W * 190 / Math.max(1, all.length))), 11, 30), cols = Math.max(1, Math.min(all.length, Math.floor(W / cell))), left = (W - cols * cell) / 2
    const at = i => [left + (i % cols + .5) * cell, (Math.floor(i / cols) + .5) * cell + 4], r = cell * .29
    const groups = rove(kinds.filter(([k]) => all.includes(k)).map(([k, n]) => tap(S('g', {}, all.map((x, i) => x === k && [S('rect', { x: at(i)[0] - cell / 2, y: at(i)[1] - cell / 2, width: cell, height: cell, fill: 'transparent' }), shape[k](...at(i), r), waiting.has(i) && ring(...at(i), r)])), told(k, n))))
    return svg(W, Math.ceil(all.length / cols) * cell + 10, `${L.chats}: ${[...kinds, ['waiting', q.waiting]].map(([k, n]) => `${OUTCOMES[k]} ${n}`).join(', ')}.`, groups)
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
  const told = h => !h.lit ? `${HABITS[h.id].name}: ${L.unlit}.` : `${HABITS[h.id].name}: ${h.first == null ? `${h.value}` : `${h.first} ${L.to} ${h.value}`} ${unit(h.value, UNITS[h.id])}. ${h.points} ${L.of} ${h.max} ${L.points}.`
  return fluid(W => {
    const narrow = W < 420, R = clamp(W / 2 - (narrow ? 74 : 90), 66, 150), cx = W / 2, cy = R + 40, turn = i => (i / habits.length) * 2 * Math.PI - Math.PI / 2
    const at = (i, r) => [cx + Math.cos(turn(i)) * r, cy + Math.sin(turn(i)) * r]
    const spot = (h, i, p = h.points) => at(i, h.lit ? R * p / h.max : R * .62)
    const nodes = rove(habits.map((h, i) => {
      const [x, y] = spot(h, i)
      return tap(S('g', {}, dot(x, y, 18, 'none'), h.lit ? [dot(x, y, 6, 'f1 day-only'), star(x, y, 9 + h.points * 2.2, 'f1 night-only')] : star(x, y, 13, 'unlit')),
        told(h), `${HABITS[h.id].name}: ${h.lit ? `${h.points} ${L.of} ${h.max}` : L.unlit}`)
    }))
    const labels = habits.map((h, i) => {
      const [x, y] = at(i, R + 18), c = Math.cos(turn(i)), s = Math.sin(turn(i))
      return text(x, y + (s > .5 ? 10 : s < -.5 ? -2 : 5), HABITS[h.id].short, { class: 'axis', 'text-anchor': c > .3 ? 'start' : c < -.3 ? 'end' : 'middle', 'aria-hidden': 'true' })
    })
    const before = habits.map((h, i) => then(h) != null && h.lit && spot(h, i, then(h))).filter(Boolean)
    return svg(W, cy + R + 36, `${L.habits} ${habits.map(told).join(' ')}`,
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
    $('span', { class: 'sign' }, $('span', { class: 'code' }, [...t.code].map(l => $('b', {}, l))), t.sky && skyIcon(t.sky), t.sky && $('span', { class: 'sr' }, SKY[t.sky].under)))
}

const typed = t => ({ first: t.first_steps, ways: t.code && !t.first_steps ? [...t.code].map((l, i) => Object.values(SIDES)[i].ways[l].name) : null })
const ends = list => { const by = [...list].sort((a, b) => b[1] - a[1]); return { best: by[0]?.[0], low: by.at(-1)?.[0], weak: by.at(-1)?.[0] } }
function biggest(d) {
  const [field, of] = counted(d), best = d.months.reduce((a, b) => b[field] > a[field] ? b : a)
  return { best: monthName(best.month), value: best[field], unit: unit(best[field], of), what: of.replace('saved ', ''), code: d.has_code }
}
const strongest = habits => ends(habits.filter(h => h.lit).map(h => [HABITS[h.id].name, h.points / h.max]))

function recap(d, s) {
  const trio = Object.keys(CONCLUSION).map(k => verdict(k, s.conclusion?.[k])).filter(Boolean)
  const chats = d.quests && d.quests.done + d.quests.mostly + d.quests.not_done + d.quests.talk > 0
  const start = d.habits.some(h => h.lit && h.first != null)
  return [
    s.private_warning && $('section', {}, $('div', { class: 'warning', role: 'alert' }, S('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, path('M12 3L22 20H2Z', 's-bad'), path('M12 10v4M12 17v.2', 's-bad')),
      $('div', {}, $('h2', {}, SENTENCES.warning), $('p', {}, s.private_warning)))),
    !s.headline && $('section', {}, empty('story')),
    $('section', {}, picture('journey', 'sunrise', 'sun', { on: d.road.days_on, total: d.road.days_total, walk: d.road.longest_walk.days }, L.year, year(d, s.turns || []))),
    trio.length > 0 && $('section', {}, $('div', { class: 'verdicts n' + trio.length }, trio)),
    $('section', {}, $('div', { class: 'duo' }, picture('journey', '', 'hours', { peak: d.hours.indexOf(Math.max(...d.hours)), night: Math.round(d.night_pct) }, L.hours, hours(d)),
      picture('journey', '', 'week', ends(weekdays(d).map((b, i) => [WEEK[i], b[2]])), L.weekName, week(d)))),
    $('section', {}, $('div', { class: 'duo' + (chats ? ' wide' : ' one') }, picture('achievements', '', 'months', biggest(d), d.has_code ? L.saved : L.chatsName, output(d)),
      chats && picture('achievements', '', 'endings', { done: d.quests.done, chats: d.quests.chats, waiting: d.quests.waiting }, L.outcomes, ...endings(d.quests)))),
    $('section', {}, picture('character', '', 'habits', { ...strongest(d.habits), start }, L.habits, compass(d.habits),
        start && $('div', { class: 'legend' }, key(L.start, path('M-8 0H8', 'start')), key(L.now, dot(0, 0, 6, 'f1'))))),
    $('section', {}, picture('character', 'whois', 'type', typed(d.type), L.who, short_(d, s))),
    $('section', {}, $('details', { class: 'how' }, $('summary', {}, L.how), $('ul', {}, [READ.ray, READ.tap, d.has_code && SENTENCES.moreCode, SENTENCES.reading, SENTENCES.notATest,
      d.habits.some(h => !h.lit) && SENTENCES.unlit, !d.score && SENTENCES.noScore, d.type.first_guess && d.type.code && SENTENCES.firstGuess].filter(Boolean).map(x => $('li', {}, x))))),
  ]
}

// ---- The other tabs: one chart to a section, and what the notes said behind one line at the bottom.
const chartSection = (chart, n, name, ...kids) => $('section', {}, picture(null, 'part', chart, n, name, ...kids))
const missing_ = (name, key) => $('section', {}, $('h2', {}, name), empty(key))
const howTo = items => $('section', {}, $('details', { class: 'how' }, $('summary', {}, L.how), $('ul', {}, items.filter(Boolean).map(x => $('li', {}, x)))))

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
      if (day.endsWith('-01')) names.push(text(x - cell / 2, Math.floor(week / span) * tall + 14, monthName(day).slice(0, 3), { class: 'axis', 'text-anchor': 'start' }))
      if (!by[day]) { names.push(dot(x, y, 1, 'fq')); continue }
      const [, m, c] = by[day], l = level(by[day])
      nodes.push(tap(S('g', {}, S('rect', { x: x - cell / 2, y: y - cell / 2, width: cell, height: cell, fill: 'transparent' }), square(x, y, cell, Math.min(4, l))),
        `${nice(day)}: ${d.shared ? how(l) : m || c ? `${m} ${unit(m, L.messages)}${d.has_code ? `, ${c} ${unit(c, L.changes)}` : ''}` : L.rest}.`))
    }
    rove(nodes, 7, 1)
    return svg(W, rows * tall - 6, `${d.road.days_on} ${unit(d.road.days_on, L.walked)}, ${L.of} ${d.road.days_total}.`, names, nodes)
  }), $('div', { class: 'legend' }, key(L.rest, square(0, 0, 18, 0)), $('span', {}, L.quiet, [1, 2, 3, 4].map(l => S('svg', { width: 18, height: 18, viewBox: '-9 -9 18 18', 'aria-hidden': 'true' }, square(0, 0, 18, l))), L.busy))]
}

const dial = W => Math.min(170, W / 2 - 30)
const moonMark = (x, y) => path(`M${x + 6} ${y + 2}a7 7 0 0 1-9-9a7 7 0 1 0 9 9z`, 'fm')
function hours(d) {
  const top = Math.max(1, ...d.hours)
  return fluid(W => {
    const R = dial(W), r = R * .46, cx = W / 2, cy = R + 30, at = (h, v) => [cx + Math.sin(h / 12 * Math.PI) * v, cy - Math.cos(h / 12 * Math.PI) * v]
    const [a, b, c, e] = [at(0, R + 8), at(6, R + 8), at(6, r - 8), at(0, r - 8)]
    const nodes = rove(d.hours.map((n, h) => {
      const tip = at(h + .5, r + (R - r) * n / top)
      return hit(S('g', {}, path(through([at(h + .5, r), at(h + .5, R)]), 'wide'), n ? [path(through([at(h + .5, r), tip]), 'spoke'), dot(...tip, clamp(R / 30, 3.5, 6), 'f1')] : dot(...at(h + .5, r), 2.2, 'fm')),
        `${h}:00 to ${h + 1}:00: ${num(n)} ${unit(n, L.messages)}`)
    }))
    const out = svg(W, 2 * R + 60, `${CAPTIONS.clock} ${d.night_pct}% ${L.atNight}.`,
      path(`M${a}A${R + 8} ${R + 8} 0 0 1 ${b}L${c}A${r - 8} ${r - 8} 0 0 0 ${e}Z`, 'nightpart'), dot(cx, cy, r - 8, 'grid'),
      [0, 6, 12, 18].map(h => { const [x, y] = at(h, R + 20); return text(x, y + 4, h, { class: 'axis' }) }),
      moonMark(...at(3, R + 17)), nodes,
      text(cx, cy + 6, `${Math.round(d.night_pct)}%`, { class: 'big' }), moonMark(cx, cy + 26))
    nodes.forEach((n, h) => tap(n, `${h}:00 ${L.to} ${h + 1}:00: ${num(d.hours[h])} ${unit(d.hours[h], L.messages)}.`))
    return out
  })
}

// Seven days of 24 hours: when in the week the messages came.
function weekHours(d) {
  const grid = d.week_hours, top = Math.max(1, ...grid.flat())
  return fluid(W => {
    const left = 34, cell = Math.min(34, (W - left) / 24), row = clamp(cell, 20, 30), x = h => left + (h + .5) * cell, y = i => (i + .5) * row
    const nodes = rove(grid.flatMap((day, i) => day.map((n, h) => {
      const told = `${WEEK[i]}, ${h}:00 ${L.to} ${h + 1}:00: ${d.shared ? (n ? how(n) : L.rest) : `${num(n)} ${unit(n, L.messages)}`}.`
      return tap(S('g', {}, S('rect', { x: x(h) - cell / 2, y: y(i) - row / 2, width: cell, height: row, fill: 'transparent' }),
        n ? dot(x(h), y(i), Math.max(1.8, Math.sqrt(n / top) * Math.min(cell, row) * .48), 'f1') : dot(x(h), y(i), 1.2, 'fm')), told)
    })), 1, 24)
    return svg(W, 7 * row + 26, L.busyHours, S('rect', { x: left, y: 0, width: 6 * cell, height: 7 * row, rx: 8, class: 'nightpart' }),
      WEEK.map((name, i) => text(0, y(i) + 4, name.slice(0, 3), { class: 'axis', 'text-anchor': 'start', 'aria-hidden': 'true' })),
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
      const when = x.days ? `, ${x.from === x.to ? nice(x.from) : `${nice(x.from)} ${L.to} ${nice(x.to)}`}` : ''
      return tap(S('g', {}, S('rect', { x: x0, y: y0, width: wide, height: 92, fill: 'transparent' }),
        text(x0, y0 + 40, x.days, { class: 'huge', 'text-anchor': 'start' }), text(x0 + String(x.days).length * 25 + 8, y0 + 40, name, { class: 'axis', 'text-anchor': 'start' }),
        pts.length > 1 && path(through(pts), walked ? 's1' : 'dash'), pts.map(p => dot(...p, walked ? radius : radius - 1, walked ? 'f1' : 'ring'))),
      `${name}: ${x.days} ${x.days === 1 ? L.day : L.days}${when}.`)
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
        `${i + 1}. ${t.title}, ${nice(t.date)}. ${t.text}`, `${nice(t.date)}: ${t.title}`)
    })
    rove(flags)
    const months = [...new Set(all.map(([w]) => w.slice(0, 7)))].filter(m => utc(m + '-01') >= from)
    return svg(W, base + 26, L.turns, path(curve + `L${pts.at(-1)[0]} ${base}L${pts[0][0]} ${base}Z`, 'under'), path(curve, 's1'), path(`M0 ${base}H${W}`, 'base'),
      months.map(m => text(x(utc(m + '-01')), base + 20, W < 520 ? monthName(m).slice(0, 1) : monthName(m).slice(0, 3), { class: 'axis', 'aria-hidden': 'true' })),
      !d.shared && text(0, base - high - 44, `${compact(top)} ${L.aWeek}`, { class: 'axis', 'text-anchor': 'start' }), flags)
  })
}

function busiest(d) {
  const cells = (d.week_hours || []).flatMap((day, i) => day.map((n, h) => [n, WEEK[i], h])).sort((a, b) => b[0] - a[0])
  return { day: cells[0]?.[1], hour: cells[0]?.[2] }
}

function journey(d, s) {
  const r = d.road, turns = (s.turns || []).filter(t => t.date >= d.covered.first && t.date <= d.covered.last)
  return [
    chartSection('calendar', { on: r.days_on, total: r.days_total, date: r.busiest.date && nice(r.busiest.date) }, L.calendar, ...calendar(d)),
    d.week_hours && chartSection('weekhours', busiest(d), L.busyHours, weekHours(d)),
    chartSection('walks', { walk: r.longest_walk.days, rest: r.longest_rest.days }, L.walkRest, chains(r)),
    turns.length ? chartSection('turns', { count: turns.length }, L.turns, turnCurve(d, turns)) : missing_(L.turns, 'turns'),
    howTo([READ.ray, READ.tap, SENTENCES.rest, turns.length > 0 && SENTENCES.reading]),
  ]
}

// ---- Achievements
// What was made, month by month. A tap shows that month's sentence; the biggest month is open at the start.
function made(d, lines) {
  const kinds = d.has_code ? { code: L.lines, features: L.added } : { [counted(d)[0]]: counted(d)[1] }
  let kind = Object.keys(kinds)[0], chosen = null
  const biggest = () => d.months.reduce((a, m, i) => m[kind] > d.months[a][kind] ? i : a, 0)
  const told = i => { const m = d.months[i], line = lines.find(x => x.month === m.month); return `${monthName(m.month)}: ${num(m[kind])} ${unit(m[kind], kinds[kind])}.${line ? ` ${line.text}` : ''}` }
  const chart = fluid(W => {
    const n = d.months.length, step = Math.min(120, W / n), left = (W - step * n) / 2 + step / 2, base = 230, top = Math.max(1, ...d.months.map(m => m[kind])), bw = clamp(step * .56, 8, 46), at = chosen ?? biggest()
    const nodes = rove(d.months.map((m, i) => {
      const x = left + i * step, v = m[kind], h = v / top * 190, r = Math.min(bw / 2, 5, h)
      return tap(S('g', { 'data-month': i, 'aria-current': i === at ? 'true' : null }, S('rect', { x: x - step / 2, y: 0, width: step, height: base, fill: 'transparent' }),
        h > 0 ? path(`M${x - bw / 2} ${base}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}Z`, i === at ? 'f1' : 'f2 faded') : dot(x, base - 6, 3, 'fm'),
        i === at && [text(x, base - h - 10, compact(v), { class: 'value' }), path(`M${x - 6} ${base + 34}l6-7l6 7Z`, 'f1')]), told(i), `${monthName(m.month)}: ${compact(v)}`)
    }))
    return svg(W, base + 36, `${kinds[kind]}: ${d.months.map(m => `${monthName(m.month)} ${m[kind]}`).join(', ')}.`,
      path(`M0 ${base}H${W}`, 'base'), nodes, d.months.map((m, i) => text(left + i * step, base + 21, monthName(m.month).slice(0, step < 34 ? 1 : 3), { class: 'axis', 'aria-hidden': 'true' })))
  })
  const of = $('p', { class: 'when' }, kinds[kind])
  const box = chartSection('made', { code: d.has_code }, L.months, d.has_code && $('div', { class: 'switch' }, $('div', {}, Object.keys(kinds).map(k => $('button', { type: 'button', 'aria-pressed': k === kind, onclick: e => {
    kind = k; chosen = null; e.target.parentElement.childNodes.forEach(b => b.setAttribute('aria-pressed', b === e.target)); of.textContent = kinds[k]; paint(chart, true); open_(biggest())
  } }, L[k]))), of), chart)
  const said = box.querySelector('.said')
  const open_ = i => { said.textContent = told(i); said.classList.remove('sr') }
  const choose = e => {
    const node = e.target.closest('[data-month]'); if (!node || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return
    e.preventDefault(); e.stopPropagation(); chosen = +node.dataset.month; opened?.shut(); opened = null; paint(chart, true); open_(chosen)
  }
  chart.addEventListener('click', choose); chart.addEventListener('keydown', choose)
  open_(biggest())
  return box
}

// How chats ended: one bar in four parts, and under it, in orange, how many of them still wait.
function endBar(q) {
  const kinds = [['done', q.done], ['mostly', q.mostly], ['notDone', q.not_done], ['talk', q.talk]].filter(k => k[1] > 0), all = Math.max(1, sum(kinds.map(k => k[1])))
  return fluid(W => {
    const high = 46
    let x = 0
    const nodes = kinds.map(([k, n]) => {
      const w = n / all * (W - 3 * (kinds.length - 1)), x0 = x; x += w + 3
      return tap(S('g', {}, S('rect', { x: x0, y: 0, width: Math.max(2, w), height: high, rx: 6, class: 'part-' + k }),
        w >= 26 && text(x0 + w / 2, high / 2 + 7, num(n), { class: 'inbar ' + (k === 'done' || k === 'notDone' ? 'on-dark' : '') })), `${num(n)} ${unit(n, L.chats)}: ${OUTCOMES[k].toLowerCase()}.`)
    })
    // Waiting chats can have ended any way, so they stand apart from the parts, one ring each.
    const rings = Math.min(q.waiting, Math.floor((W - 90) / 15))
    if (q.waiting) nodes.push(tap(S('g', {}, S('rect', { x: 0, y: high + 6, width: rings * 15 + 90, height: 30, fill: 'transparent' }),
      Array.from({ length: rings }, (_, i) => dot(7 + i * 15, high + 22, 5, 'ring-wait')),
      text(rings * 15 + 10, high + 27, `${num(q.waiting)} ${OUTCOMES.waiting.toLowerCase()}`, { class: 'value', 'text-anchor': 'start' })), `${num(q.waiting)} ${unit(q.waiting, L.chats)} ${L.waiting}.`))
    rove(nodes)
    return svg(W, high + (q.waiting ? 38 : 2), `${L.outcomes}: ${[...kinds, ['waiting', q.waiting]].map(([k, n]) => `${OUTCOMES[k]} ${n}`).join(', ')}.`, nodes)
  })
}
const endKey = q => $('div', { class: 'legend' }, [['done', q.done], ['mostly', q.mostly], ['notDone', q.not_done], ['talk', q.talk]].filter(k => k[1] > 0).map(([k]) => key(OUTCOMES[k], S('rect', { x: -7, y: -7, width: 14, height: 14, rx: 3, class: 'part-' + k }))))

// Four small lines, only the first and the last value written.
function craft(all) {
  const names = ['per_active_day', 'with_tests_pct', 'fix_pct', 'undo_pct']
  const said = (k, v) => v == null ? SENTENCES.notMeasured : k === 'per_active_day' ? String(v) : `${Math.round(v)}`
  return $('div', { class: 'four' }, names.map(k => {
    const have = all.map(c => [c.period, c[k]]).filter(h => h[1] != null), top = Math.max(1, ...have.map(h => h[1]))
    const told = `${L[k]}${k === 'per_active_day' ? '' : `, ${L.of} 100`}: ${have.map(([p, v]) => `${p} ${said(k, v)}`).join(', ') || SENTENCES.notMeasured}.`
    return $('div', {}, $('h3', {}, L[k]), fluid(W => {
      const w = Math.min(W, 260), x = i => 6 + (have.length > 1 ? i / (have.length - 1) : .5) * (w - 12), y = v => 76 - v / top * 46
      const pts = have.map(([, v], i) => [x(i), y(v)])
      const node = tap(S('g', {}, S('rect', { x: 0, y: 0, width: w, height: 92, fill: 'transparent' }), path(`M0 82H${w}`, 'base'), pts.length > 1 && path(through(pts), 's1'),
        have.length > 0 && [dot(...pts[0], 4.5, 'ring'), dot(...pts.at(-1), 6, 'f1'), text(0, pts[0][1] - 12, said(k, have[0][1]), { class: 'value soft-ink', 'text-anchor': 'start' }),
          have.length > 1 && text(w, pts.at(-1)[1] - 12, said(k, have.at(-1)[1]), { class: 'value', 'text-anchor': 'end' })]), told)
      node.setAttribute('tabindex', 0)
      return svg(w, 92, told, node)
    }), k !== 'per_active_day' && $('p', { class: 'of' }, `${L.of} 100`))
  }))
}

function achievements(d, s) {
  const lines = (s.months || []).filter(m => d.months.some(x => x.month === m.month))
  const found = d.has_code ? FINDINGS.changes({ changes: sum(d.months.map(m => m.commits)), features: sum(d.months.map(m => m.features)) }) : FINDINGS.chats({ chats: d.chats })
  return [
    made(d, lines),
    d.quests ? chartSection('ends', { done: d.quests.done, chats: d.quests.chats, waiting: d.quests.waiting, found }, L.outcomes, endBar(d.quests), endKey(d.quests)) : missing_(L.outcomes, 'quests'),
    d.craft?.length > 1 ? chartSection('craft', { found }, L.craft, craft(d.craft)) : missing_(L.craft, 'craft'),
    howTo([READ.tap, d.has_code && SENTENCES.moreCode, d.has_code && SENTENCES.reading]),
  ]
}

// ---- Character
const skyIcon = sky => S('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, sky === 'moon'
  ? path('M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z', 'f1')
  : [dot(12, 12, 5, 'f1'), path('M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2', 's1')])

// The round place for the type's own drawing. world.js draws it when it has one (`emblem(code)`); until then a ring.
function emblem(code, cls = '') {
  const box = $('div', { class: 'emblem ' + cls, 'aria-hidden': 'true' }), art = world.emblem?.(code)
  if (typeof art === 'string') box.innerHTML = art
  else box.append(art || S('svg', { viewBox: '0 0 100 100' }, dot(50, 50, 47, 'grid'), dot(50, 50, 40, 'dash'), path('M30 62L44 36L62 54L72 32', 's1'), [[30, 62], [44, 36], [62, 54], [72, 32]].map(([x, y]) => dot(x, y, 4.5, 'f1'))))
  return box
}

function kind(t) {
  const type = !t.first_steps && t.code && TYPES[t.code]
  const words = t.first_steps ? [$('p', { class: 'typename' }, FIRST_STEPS.name)]
    : type ? [$('p', { class: 'typename' }, type.name), $('p', { class: 'sign' }, $('span', { class: 'code' }, [...t.code].map(l => $('b', {}, l))), t.sky && skyIcon(t.sky), t.sky && $('span', { class: 'sr' }, SKY[t.sky].under))]
      : [empty('type')]
  return chartSection('kind', { gift: type?.gift, shadow: type?.shadow, first: t.first_steps }, L.who, $('div', { class: 'kind' }, emblem(type ? t.code : null), $('div', {}, words)))
}

// Where the line is in the middle: the way on the left, the way on the right, and the value at the far right.
const SCALE = { begin: ['P', 'M', 50], lead: ['C', 'F', 24], look: ['H', 'W', 60], move: ['R', 'B', 6] }
function sides(all) {
  return $('div', { class: 'sides' }, all.filter(s => SCALE[s.id]).map(s => {
    const [a, b, max] = SCALE[s.id], side = SIDES[s.id]
    const at = s.value != null ? s.value <= s.line ? s.value / s.line * 50 : 50 + Math.min(1, (s.value - s.line) / (max - s.line)) * 50 : s.letter ? (s.letter === a ? 22 : 78) : null
    const value = s.value == null ? (s.asked ? L.told : SENTENCES.notMeasured) : `${side.measure}: ${Math.round(s.value * 10) / 10}${s.id === 'begin' || s.id === 'look' ? '%' : ''}`
    const way = l => $('span', { class: l === s.letter ? 'mine' : null }, side.ways[l].name)
    const node = $('div', { class: 'side', tabindex: 0 }, $('div', { class: 'ways', 'aria-hidden': 'true' }, way(a), way(b)),
      $('div', { class: 'track' }, $('s'), at != null && $('i', { style: `left:${at}%`, class: s.close_call ? 'close' : s.value == null ? 'told' : null })),
      s.close_call && $('p', { class: 'when' }, L.closeCall))
    return tap(node, `${side.question} ${s.letter ? side.ways[s.letter].name : SENTENCES.notMeasured}. ${value}. ${side.line}.${s.close_call ? ` ${L.closeCall}.` : ''}`, value)
  }))
}

// Seven habits on one scale: from a ring at the start to a dot now. Red only where a habit fell.
function habitLines(habits) {
  return fluid(W => {
    const left = 82, right = W - 14, row = 36, y = i => i * row + row / 2
    const nodes = rove(habits.map((h, i) => {
      const x = p => left + (p - 1) / (h.max - 1) * (right - left), then = h.lit && h.first != null ? points(h, h.first) : null, name = HABITS[h.id].name
      const said = !h.lit ? L.unlit : h.first == null ? `${h.value} ${unit(h.value, UNITS[h.id])}` : `${L.before} ${h.first}, ${L.now} ${h.value} ${unit(h.value, UNITS[h.id])}`
      return tap(S('g', {}, S('rect', { x: 0, y: y(i) - row / 2, width: W, height: row, fill: 'transparent' }),
        text(0, y(i) + 5, HABITS[h.id].short, { class: 'axis', 'text-anchor': 'start' }),
        path(`M${left} ${y(i)}H${right}`, h.lit ? 'grid' : 'dash'), Array.from({ length: h.max }, (_, k) => dot(x(k + 1), y(i), 2.5, 'fq')),
        h.lit && then != null && then !== h.points && path(`M${x(then)} ${y(i)}H${x(h.points)}`, h.points < then ? 's-bad move' : 's1 move'),
        then != null && dot(x(then), y(i), 8.5, 'then'), h.lit && dot(x(h.points), y(i), 6, 'f1')), `${name}: ${h.lit ? `${h.points} ${L.of} ${h.max}. ` : ''}${said}.`, `${name}: ${said}`)
    }))
    return svg(W, habits.length * row + 24, L.habits, nodes,
      text(left, habits.length * row + 18, L.weak, { class: 'axis', 'text-anchor': 'start' }), text(right, habits.length * row + 18, L.strong, { class: 'axis', 'text-anchor': 'end' }))
  })
}

// One question at a time.
function pager(title, list) {
  let i = 0
  const q = $('p', { class: 'question', 'aria-live': 'polite' }, list[0]), dots = list.map((_, k) => $('i', { class: k ? null : 'on' }))
  const next = () => { i = (i + 1) % list.length; q.textContent = list[i]; dots.forEach((d, k) => d.classList.toggle('on', k === i)) }
  return $('div', { class: 'pager' }, $('h2', {}, title), q,
    list.length > 1 && $('div', { class: 'steps' }, $('button', { type: 'button', class: 'soft', onclick: next }, L.next), $('span', { class: 'dots', 'aria-hidden': 'true' }, dots)))
}

// One strength, one weakness or one piece of advice: its mark, its name, its line and, if it has one, its number.
function trait(k, x) {
  return $('div', { class: 'trait ' + k }, $('h3', {}, sign(k), $('span', { class: 'tale' }, x.title || L[k])), $('p', { class: 'tale' }, x.text),
    x.chart && fluid(W => drawn('good', x.chart, Math.min(W, 230))))
}
// A number drawn small, for a row.
function small(c) {
  if (!c) return sign('weakness')
  const v = main(c), share = c.kind === 'share', change = c.kind === 'change'
  const marks = change ? [path(`M10 ${56 - c.from / Math.max(c.from, c.to, 1) * 44}L74 ${56 - c.to / Math.max(c.from, c.to, 1) * 44}`, 's-grey'), dot(10, 56 - c.from / Math.max(c.from, c.to, 1) * 44, 4, 'ring-grey'), dot(74, 56 - c.to / Math.max(c.from, c.to, 1) * 44, 5, 'fm')]
    : Array.from({ length: share ? 100 : Math.min(48, Math.round(v)) }, (_, k) => dot(share ? 14 + (k % 10) * 6.2 : 7 + (k % 8) * 10, share ? 4 + Math.floor(k / 10) * 6.2 : 56 - Math.floor(k / 8) * 10, share ? (k < v ? 2.5 : 1.3) : 3.5, share && k >= v ? 'fq' : 'fm'))
  return S('svg', { viewBox: '0 0 84 84', class: 'small-chart', 'aria-hidden': 'true' }, marks,
    text(42, 80, change ? `${c.from} ${L.to} ${c.to}` : `${num(v)}${short(c) === `${L.of} 100` ? ` ${L.of} 100` : ''}`, { class: 'value' }))
}
// Each weakness with a line to the advice that answers it.
function answered(c) {
  const rows = c.weaknesses.map((w, i) => [w, c.own.weaknesses ? c.advice.find(a => a.for === w.id) : c.advice[i]])
  return $('div', { class: 'answers' }, rows.map(([w, a]) => $('div', { class: 'pairing' + (w.chart ? '' : ' unpictured') + (a ? '' : ' alone') },
    w.chart && small(w.chart), trait('weakness', { ...w, chart: null }), a && [$('i', { 'aria-hidden': 'true' }), trait('advice', a)])))
}

function character(d, s) {
  const c = character_(d, s)
  const t = d.type, missing = (d.missing || []).filter(m => SIDES[m]), type = !t.first_steps && t.code && TYPES[t.code]
  const mate = type && companion(t.code), start = d.habits.some(h => h.lit && h.first != null)
  return [
    kind(t),
    c.summary && $('section', {}, $('div', { class: 'story' }, $('p', { class: 'tale summary' }, c.summary), c.story && $('p', { class: 'tale' }, c.story))),
    !t.first_steps && missing.length > 0 && $('section', {}, pager(L.ask, missing.map(m => SIDES[m].ask))),
    c.strengths.length > 0 && chartSection('strengths', { own: c.own.strengths }, L.strengths, $('div', { class: 'traits' }, c.strengths.map(x => trait('strength', x)))),
    c.weaknesses.length > 0 && chartSection('shadows', { own: c.own.weaknesses }, c.advice.length ? L.shadows : L.weakness, answered(c)),
    $('section', { class: 'proof' }, $('h2', {}, L.proof), $('div', { class: 'both' },
      picture(null, 'part', 'sides', { close: t.sides.filter(x => x.close_call && SCALE[x.id]).length }, L.sides, sides(t.sides)),
      picture(null, 'part', 'habitlines', { ...strongest(d.habits), start }, L.then, habitLines(d.habits),
        start && $('div', { class: 'legend' }, key(L.start, dot(0, 0, 7, 'then')), key(L.now, dot(0, 0, 6, 'f1')))))),
    $('section', { class: 'last' }, $('div', { class: 'both' },
      mate && picture(null, 'part', 'mate', { name: TYPES[mate].name, line: TYPES[mate].line }, L.companion,
        $('div', { class: 'mate' }, emblem(mate, 'small'), $('div', {}, $('h3', {}, TYPES[mate].name), $('span', { class: 'code' }, [...mate].map(l => $('b', {}, l)))))),
      s.questions?.length ? pager(L.questions, s.questions) : empty('story'))),
    howTo([READ.tap, type && `${FAMILIES[type.family].name} ${FAMILIES[type.family].about}.`, t.sky && SKY[t.sky].means, ...(type ? t.near.map(closeTo) : []),
      t.first_guess && type && SENTENCES.firstGuess, d.habits.some(h => !h.lit) && SENTENCES.unlit, d.score ? SENTENCES.lines : SENTENCES.noScore, SENTENCES.notATest]),
  ]
}

// ---- Glimmers, Stumbles, Wisdom
// The number behind a part of the story: its chart, or else the first number in its sentence.
function counted_(x) {
  if (x.chart) return x.chart
  const share = /\b(\d+) of 100\b/.exec(x.text || ''), n = /\b\d+\b/.exec(x.text || '')
  return share ? { kind: 'share', value: +share[1], of: 100, unit: '' } : n ? { kind: 'count', value: +n[0], unit: '' } : null
}
const main = c => c ? c.kind === 'change' ? c.to : c.value : 0
const short = c => c.kind === 'share' || c.of === 100 || /\bof 100\b/.test(c.unit || '') ? `${L.of} 100` : (c.unit || '')
const rand = i => (Math.sin(i * 91.7) * 4375.85 % 1 + 1) % 1
// A part that opens its own sentence right under itself.
function opener(cls, sentence, key, ...kids) {
  const said = $('p', { class: 'said sr', 'aria-live': 'polite' }, sentence)
  const button = $('button', { type: 'button', class: 'open', 'aria-expanded': 'false', onclick: () => {
    hide(); open({ key, shut: () => { said.classList.add('sr'); button.setAttribute('aria-expanded', 'false') } }, () => { said.classList.remove('sr'); button.setAttribute('aria-expanded', 'true') })
  } }, kids)
  return $('li', { class: cls }, button, said)
}

// A light: the bigger the number, the bigger the light. The sparks around it count the number.
function light(c, first) {
  const v = main(c), R = first ? 54 : 40, C = 110, sparks = []
  const at = (turn, r) => [C + Math.sin(turn * 2 * Math.PI) * r, C - Math.cos(turn * 2 * Math.PI) * r]
  const of100 = c && short(c) === `${L.of} 100`
  if (of100) for (let k = 0; k < 100; k++) {
    const lit = k < v, before = c.kind === 'change' && k < c.from
    sparks.push(path(`M${at(k / 100, R + 9)}L${at(k / 100, R + (lit ? 22 : 13))}`, lit ? (before ? 'spark-was' : 'spark-on') : 'spark-off'))
  } else if (c) {
    const n = Math.min(Math.round(v), 120), r = R + 15
    for (let k = 0; k < n; k++) sparks.push(dot(...at(k / n, r), Math.min(4, Math.PI * r / n * .7), 'spark-dot'))
  }
  return S('svg', { viewBox: '0 0 220 220', 'aria-hidden': 'true' }, dot(C, C, R + 38, 'halo-light'), sparks, dot(C, C, R, 'core'),
    c && text(C, C + R * .18, num(v), { class: 'inlight', style: `font-size:${Math.round(R * .72)}px` }),
    c && text(C, C + R * .58, short(c), { class: 'inunit' }))
}

// A cracked stone: the bigger the number, the bigger the stone. The pebbles under it count the number.
function stone(c, first, i) {
  const v = main(c), R = first ? 68 : 52, W = 200, base = 150, cy = base - R * .72
  const shape = Array.from({ length: 11 }, (_, k) => {
    const a = k / 11 * 2 * Math.PI - Math.PI / 2, r = R * (.9 + rand(i * 13 + k) * .2)
    return [100 + Math.cos(a) * r * 1.12, Math.min(base, cy + Math.sin(a) * r * .8)]
  })
  const top = Math.min(...shape.map(p => p[1])), of100 = c && short(c) === `${L.of} 100`
  const n = !c ? 0 : of100 ? 100 : Math.min(Math.round(v), 100), across = of100 ? 25 : Math.min(20, n)
  const pebbles = Array.from({ length: n }, (_, k) => {
    const row = Math.floor(k / across), inRow = Math.min(across, n - row * across), x = 100 + (k % across - (inRow - 1) / 2) * (of100 ? 7.4 : 9.6), y = base + 16 + row * (of100 ? 7.4 : 10)
    const on = !of100 || k < v
    return dot(x, y, of100 ? (on ? 3 : 1.8) : 4, on ? 'pebble' : 'pebble-off')
  })
  const high = base + 22 + Math.ceil(n / (across || 1)) * (of100 ? 7.4 : 10)
  return S('svg', { viewBox: `0 0 ${W} ${high}`, 'aria-hidden': 'true' },
    S('ellipse', { cx: 100, cy: base + 1, rx: R * 1.35, ry: 7, class: 'shadow' }),
    path(through(shape) + 'Z', 'rock'),
    path(through([shape[0], shape[1], shape[2], [100 + R * .62, cy - R * .12], [100 - R * .2, cy - R * .5], shape[10]]) + 'Z', 'rocklit'),
    path(through([shape[3], shape[4], shape[5], shape[6], [100 + R * .25, cy + R * .52]]) + 'Z', 'rockdark'),
    path(through([shape[1], [100 + R * .5, cy - R * .42], [100 + R * .76, cy - R * .3], [100 + R * .7, cy], [shape[3][0] - 3, shape[3][1]]]), 'crack'),
    path(through([[100 + R * .76, cy - R * .3], [shape[2][0] - 4, shape[2][1] + 2]]), 'crack thin'),
    c && text(100, cy + R * .16, num(v), { class: 'onrock', style: `font-size:${Math.round(R * .58)}px` }),
    c && text(100, cy + R * .44, short(c), { class: 'onrock unit' }),
    pebbles)
}

function glimmers(d, s) {
  const all = s.glimmers || []
  return [
    all.length ? chartSection('lights', { found: s.findings?.glimmers }, L.lights,
      $('ul', { class: 'lights cluster n' + all.length }, all.map((g, i) => opener(i ? 'light' : 'light lead-one', g.text, 'light' + i, light(counted_(g), !i), $('span', { class: 'named' }, g.title))))) : $('section', {}, empty('glimmers')),
    howTo([READ.tap]),
  ]
}

function stumbles(d, s) {
  const all = s.stumbles || []
  return [
    all.length ? chartSection('stones', { found: s.findings?.stumbles }, L.stones,
      $('ul', { class: 'stones cluster n' + all.length }, all.map((x, i) => {
        const item = opener(i ? 'stone' : 'stone lead-one', x.text, 'stone' + i, stone(counted_(x), !i, i), $('span', { class: 'named' }, x.title))
        item.append($('p', { class: 'lesson' }, sign('advice'), $('span', { class: 'sr' }, L.lesson + ': '), x.lesson))
        return item
      }))) : $('section', {}, empty(d.shared && d.stumbles_shown === false ? 'kept' : 'stumbles')),
    howTo([READ.tap, SENTENCES.rest]),
  ]
}

// A lesson as a picture: how it was, and how it is now.
function beforeAfter(c) {
  if (c?.kind !== 'change') return null
  const of100 = short(c) === `${L.of} 100`, high = of100 ? 104 : 14 + Math.ceil(Math.min(60, Math.max(c.from, c.to)) / 10) * 9.4
  const field = (v, cls, x) => Array.from({ length: of100 ? 100 : Math.min(60, Math.round(v)) }, (_, k) =>
    dot(x + (k % 10) * 9.4, 8 + Math.floor(k / 10) * 9.4, of100 ? (k < v ? 3.6 : 2) : 3.6, of100 && k >= v ? 'fq' : cls))
  const side = (v, cls, x, word) => [field(v, cls, x), text(x + 42, high + 24, num(v), { class: 'huge' + (word === L.wasThen ? ' soft-ink' : '') }), text(x + 42, high + 44, word, { class: 'axis' })]
  return S('svg', { viewBox: `-5 0 240 ${high + 50}`, class: 'two-fields', 'aria-hidden': 'true' },
    side(c.from, 'fm', 0, L.wasThen), path(`M103 ${high / 2}h22M119 ${high / 2 - 6}l6 6l-6 6`, 's1'), side(c.to, 'f1', 142, L.now),
    text(115, high + 24, short(c), { class: 'axis' }))
}

// Every goal on one kind of scale: a dot for today, a flag for the goal.
function scales(goals) {
  const read = v => +(/\d+(\.\d+)?/.exec(String(v))?.[0] ?? NaN)
  const rows = goals.map(g => {
    const from = g.chart?.from ?? read(g.from), to = g.chart?.to ?? read(g.to), of100 = /of 100\b/.test(`${g.to} ${g.chart?.unit || ''}`)
    return { ...g, a: from, b: to, max: of100 ? 100 : Math.max(from, to) * 1.25 || 1 }
  })
  return fluid(W => {
    const high = 92, nodes = rove(rows.map((g, i) => {
      const y = i * high, x = v => 12 + clamp(v / g.max, 0, 1) * (W - 24), ok = Number.isFinite(g.a) && Number.isFinite(g.b)
      const [a, b] = ok ? [x(g.a), x(g.b)] : [12, W - 12], apart = Math.abs(b - a) < 30
      return tap(S('g', {}, S('rect', { x: 0, y, width: W, height: high - 8, fill: 'transparent' }),
        text(0, y + 18, g.title, { class: 'goalname', 'text-anchor': 'start' }),
        path(`M12 ${y + 50}H${W - 12}`, 'base'), ok && path(`M${a} ${y + 50}H${b}`, 'trailway'),
        dot(a, y + 50, 8, 'f1'), path(`M${b} ${y + 52}v-24`, 's1'), path(`M${b} ${y + 28}h18l-5 6l5 6h-18Z`, 'f1'),
        text(apart ? a - 4 : a, y + 76, ok ? num(g.a) : g.from, { class: 'value', 'text-anchor': ok ? apart ? 'end' : 'middle' : 'start' }),
        text(apart ? b + 4 : b, y + 76, ok ? num(g.b) : g.to, { class: 'value', 'text-anchor': ok ? apart ? 'start' : 'middle' : 'end' }),
        g.max === 100 && text(W, y + 18, `${L.of} 100`, { class: 'axis', 'text-anchor': 'end' })),
      `${g.title}: ${L.today.toLowerCase()} ${g.from}, ${L.goal.toLowerCase()} ${g.to}.`)
    }))
    return svg(W, rows.length * high - 6, L.goals, nodes)
  })
}

function carry(sentence) {
  const label = $('span', { 'data-t': L.copy, 'aria-live': 'polite' }, L.copy)
  return $('li', {}, $('p', {}, sentence), $('button', { type: 'button', class: 'soft', onclick: () => copy(sentence, label) }, label))
}

// The first sentence of a lesson names it; a tap opens all of it.
function wisdom(d, s) {
  const lessons = s.lessons || [], found = typeof s.findings?.wisdom === 'object' ? s.findings.wisdom.text : s.findings?.wisdom
  return [
    lessons.length ? chartSection('lessons', { found }, L.lessons, $('ul', { class: 'lessons' }, lessons.map((x, i) =>
      opener('lesson-item', x.text, 'lesson' + i, $('span', { class: 'named' }, (x.text.match(/^[^.?!:]+/) || [x.text])[0]), beforeAfter(x.chart))))) : $('section', {}, empty('lessons')),
    s.goals?.length ? chartSection('goals', { count: s.goals.length }, L.goals, scales(s.goals),
      $('div', { class: 'legend' }, key(L.today, dot(0, 0, 6, 'f1')), key(L.goal, path('M-4 7V-7', 's1'), path('M-4-7H7L4-3.500L7 0H-4Z', 'f1')))) : $('section', {}, empty('goals')),
    $('section', {}, s.carry?.length ? [$('h2', {}, L.carry), $('ul', { class: 'carry' }, s.carry.map(carry))] : empty('story')),
    howTo([READ.tap, SENTENCES.reading]),
  ]
}

export const PAGES = { recap, journey, achievements, character, glimmers, stumbles, wisdom }
