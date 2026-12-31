// The world behind the whole page: the place of the tab at the top, one road down to a gate, and the traveller who walks it
// as the reader scrolls. Drawn once for a page size and world; scrolling only moves the traveller (transform).
import * as wording from './words.js'
import { TABS } from './words.js'
import { scene, traveller } from './world.js'
import { mirror, mirrorSize, SKILL } from './mirror.js'

const f = n => Math.round(n * 10) / 10
function random(seed) { let a = seed * 2654435761 >>> 0; return () => { a = a + 0x6d2b79f5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const still = matchMedia('(prefers-reduced-motion: reduce)')

const DAY = {
  ground: ['#82be9a', '#a6d3b0', '#c4e3c2', '#d9ecc4', '#b9dec2'], swell: ['#8fc4a2', '#cbe6c0', '#e8efb4'], wheat: '#ecdfa0', field: '#aed59c',
  leaf: '#3f7d66', leaf2: '#62a583', pine: '#5f9f80', trunk: '#6d5240', road: '#f6e7c1', edge: '#d9bf8a', water: '#62b1df', shine: '#d5eefa',
  wall: '#fff6dc', roof: '#c9736b', stone: '#c3bcae', flag: '#4a63c9', off: '#e8e4d8', light: '#ffd466', ink: '#0e1a24',
}
const NIGHT = {
  ground: ['#0f3032', '#123a3b', '#0f3134', '#143b3a', '#0c292b'], swell: ['#1a4c49', '#0c2a2d', '#1d4f46'], wheat: '#1f4540', field: '#164038',
  leaf: '#091f21', leaf2: '#245a55', pine: '#0a2224', trunk: '#33504c', road: '#3d706a', edge: '#27514e', water: '#2d6568', shine: '#75a9a3',
  wall: '#2b4f4c', roof: '#4d3d46', stone: '#4a6b68', flag: '#5868a8', off: '#2f4d4c', light: '#f5e9a3', ink: '#eaf4ee',
}

let now = null, watching = null // `now`: what is drawn and where the road goes
// How far down the road the bridge is from the traveller, in px, for the sound of the river.
export const toBridge = () => now?.bridge && now.y != null ? now.bridge.y - now.y : null

export function lay(page, sections, tab, world) {
  const body = sections[0]?.parentElement || page.querySelector('#body')
  if (!watching) {
    // The land follows every change of size or place before the next paint: a resize callback runs after layout.
    const again = () => { if (now) lay(now.page, [...now.body.children], now.tab, now.world) }
    watching = new ResizeObserver(again)
    watching.observe(body); watching.observe(page)
    new MutationObserver(again).observe(body, { childList: true })
    document.fonts.ready.then(again); document.fonts.addEventListener('loadingdone', again)
    addEventListener('scroll', () => follow(), { passive: true }); addEventListener('resize', () => follow()); still.addEventListener('change', () => follow(true))
  }
  sections.forEach(s => watching.observe(s))
  // Room under the last clearing for the gate, or for the mirror that stands at the end of the last tab; and under the
  // end of the road, enough page to see it whole (the mirror has its buttons there).
  const narrow = page.clientWidth < 700, size = tab === TABS.at(-1).id ? mirrorSize(page.clientWidth, innerHeight) : null
  const room = size ? size.h + 22 + 88 : 64 + 40 + (narrow ? 82 : 114)
  place(body, sections, page.clientWidth)
  body.style.paddingBottom = room + (size ? size.below : Math.max(130, Math.round(innerHeight * .32))) + 'px'
  const at = page.getBoundingClientRect()
  const box = e => { const r = e.getBoundingClientRect(); return { l: r.left - at.left, t: r.top - at.top, r: r.right - at.left, b: r.bottom - at.top } }
  const parts = sections.map(s => ({ s, box: box(s), tight: tight(s, box), round: s.matches('.sunrise') ? [...s.querySelectorAll('.year, h2, .explain, .more, .said, .sunsays')].filter(e => !e.closest('.sr')).map(e => tight(e, box)) : null, side: s.dataset.side })).filter(p => p.box.b > p.box.t)
  // (offsetHeight, not scrollHeight: the traveller and the gate must not hold a shorter page open)
  const W = page.clientWidth, H = page.offsetHeight, hero = page.querySelector('.scene').offsetHeight
  const key = JSON.stringify([tab, world, document.documentElement.lang, W, H, hero, parts.map(p => [p.box, p.tight, p.round]), room, innerHeight].flat())
  if (now?.key === key) return
  const fresh = !now || now.tab !== tab, turned = now && now.world !== world
  now = { key, page, body, tab, world, W, H, hero, parts, room, mirror: size, lit: fresh ? new Set() : now.lit, x: now?.x, y: fresh ? null : now.y, face: now?.face ?? 1 }
  draw(turned)
  // Stand on the new road at once, in this same frame.
  cancelAnimationFrame(frame); frame = 0; before = 0
  step(performance.now(), true)
}

// Where each section stands: the wide pictures in the middle, the others in turn left and right of the road.
function place(body, sections, W) {
  const lane = W >= 1100 ? 0 : W >= 700 ? 76 : 44
  body.classList.add('road'); body.classList.toggle('laned', !!lane); body.style.setProperty('--lane', lane + 'px')
  let turn = 0
  sections.forEach(s => {
    const wide = s.matches('.sunrise,.verdicts,.headline,.warning,.habits-with,.allinall') || s.querySelector('.verdicts,.versus') || s.querySelector('[data-chart=sun],[data-chart=calendar]')
    s.dataset.side = lane ? 'lane' : wide ? 'mid' : turn++ % 2 ? 'right' : 'left'
  })
}

// The box around what a section really shows: its writing, the marks of its drawings and its painted shapes. Not the
// boxes of the layout, which are often much wider or lower than what is in them.
function tight(s, box) {
  const all = [], add = r => { if (r.width > 1 && r.height > 1) all.push(box({ getBoundingClientRect: () => r })) }, range = document.createRange()
  for (const e of [s, ...s.querySelectorAll('*')]) {
    if (e.closest('.sr, details:not([open]) > :not(summary), defs, .emblem svg') || !e.getClientRects().length) continue
    if (e instanceof SVGElement) {
      if (e.matches('path, circle, rect, line, ellipse, text, polygon') && e.getAttribute('fill') !== 'transparent' && !e.classList.contains('none') && !e.classList.contains('wide')) add(e.getBoundingClientRect())
      continue
    }
    for (const n of e.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { range.selectNodeContents(n); for (const r of range.getClientRects()) add(r) }
    const c = getComputedStyle(e)
    if (e !== s && (e.matches('i, s, b, button, .more, .emblem, summary') || c.backgroundColor !== 'rgba(0, 0, 0, 0)' || c.borderTopWidth !== '0px')) add(e.getBoundingClientRect())
  }
  if (!all.length) return box(s)
  return { l: Math.min(...all.map(r => r.l)), t: Math.min(...all.map(r => r.t)), r: Math.max(...all.map(r => r.r)), b: Math.max(...all.map(r => r.b)) }
}

// ---- The road: down beside each section, across between two sections.
function route(start) {
  const { W, H, parts } = now, narrow = W < 700, lane = W < 1100
  const wrap = Math.min(1120, W - 48), margin = (W - wrap) / 2
  let flip = 0
  parts.forEach(p => {
    if (lane) p.x = narrow ? 30 : margin + 30
    else if (p.side === 'left') p.x = margin + wrap * .81
    else if (p.side === 'right') p.x = margin + wrap * .19
    else p.x = flip++ % 2 ? Math.max(44, margin * .5) : W - Math.max(44, margin * .5)
  })
  const end = [W / 2 + (now.mirror ? 0 : narrow ? 22 : lane ? 38 : 0), Math.max(0, ...parts.map(p => p.box.b)) + now.room]
  const sway = lane ? (narrow ? 5 : 14) : 44
  let [x, y] = start, d = `M${f(x)} ${f(y)}`, k = 1
  const across = (nx, ny) => { const h = (ny - y) * .72; d += `C${f(x)} ${f(y + h)} ${f(nx)} ${f(ny - h)} ${f(nx)} ${f(ny)}`; x = nx; y = ny }
  const down = (bx, by, sway) => {
    const n = Math.max(1, Math.round((by - y) / 230)), step = (by - y) / n
    for (let i = 0; i < n; i++) { const nx = i === n - 1 ? bx : bx + sway * (k = -k); d += `C${f(x)} ${f(y + step * .5)} ${f(nx)} ${f(y + step * .5)} ${f(nx)} ${f(y + step)}`; x = nx; y += step }
  }
  parts.forEach(p => {
    const top = Math.max(p.box.t - 6, y + 30)
    // The road winds only as far as there is room beside what the section shows.
    const gap = p.x < p.tight.l ? p.tight.l - p.x : p.x - p.tight.r
    across(p.x, top); if (p.box.b + 6 > y) down(p.x, p.box.b + 6, Math.max(0, Math.min(sway, gap - (narrow ? 16 : 26))))
  })
  across(end[0], Math.max(end[1], y + 40))
  return { d, end: [x, y], margin, wrap }
}

// A point every 7 px along the road, which is one M and then only C. Worked out here: the browser's getPointAtLength
// reads the whole path at every call, which on a long tab was most of the time of a redraw.
function along(d, gap = 7) {
  const v = d.match(/-?[\d.]+/g).map(Number), points = [{ x: v[0], y: v[1] }]
  let [x, y] = v, left = gap
  for (let i = 2; i < v.length; i += 6) {
    const [ax, ay, bx, by, cx, cy] = v.slice(i, i + 6), n = Math.ceil((Math.hypot(ax - x, ay - y) + Math.hypot(bx - ax, by - ay) + Math.hypot(cx - bx, cy - by)) / 3) || 1
    let px = x, py = y
    for (let k = 1; k <= n; k++) {
      const t = k / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t
      const qx = a * x + b * ax + c * bx + e * cx, qy = a * y + b * ay + c * by + e * cy
      let l = Math.hypot(qx - px, qy - py)
      while (l >= left) { const r = left / l; px += (qx - px) * r; py += (qy - py) * r; points.push({ x: px, y: py }); l -= left; left = gap }
      left -= l; px = qx; py = qy
    }
    x = cx; y = cy
  }
  return points
}

const tree = (x, y, h, C) => `<path d="M${f(x)} ${f(y)}v${f(-h * .5)}" stroke="${C.trunk}" stroke-width="${f(h * .09)}" stroke-linecap="round"/>` + leaves(x, y - h * .68, h * .38, h * .32, C.leaf) + leaves(x + h * .06, y - h * .76, h * .24, h * .19, C.leaf2)
function leaves(x, y, rx, ry, fill) {
  let d = '', last
  for (let i = 0; i <= 8; i++) { const a = i / 8 * 6.283 - 2, p = [x + rx * Math.cos(a), y + ry * Math.sin(a)]
    d += i ? `Q${f(x + rx * 1.3 * Math.cos(a - .39))} ${f(y + ry * 1.3 * Math.sin(a - .39))} ${f(p[0])} ${f(p[1])}` : `M${f(p[0])} ${f(p[1])}`; last = p }
  return `<path d="${d}Z" fill="${fill}"/>`
}
const pine = (x, y, h, fill) => `<path d="M${f(x)} ${f(y - h)}C${f(x + h * .08)} ${f(y - h * .7)} ${f(x + h * .3)} ${f(y - h * .28)} ${f(x + h * .25)} ${f(y - h * .1)}Q${f(x)} ${f(y + h * .04)} ${f(x - h * .25)} ${f(y - h * .1)}C${f(x - h * .3)} ${f(y - h * .28)} ${f(x - h * .08)} ${f(y - h * .7)} ${f(x)} ${f(y - h)}Z" fill="${fill}"/>`
const oval = (x, y, rx, ry, fill, more = '') => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" ${more}/>`
const house = (x, y, s, C, night) => `<path d="M${f(x - 14 * s)} ${f(y)}v${f(-18 * s)}h${f(28 * s)}v${f(18 * s)}z" fill="${C.wall}"/><path d="M${f(x - 20 * s)} ${f(y - 16 * s)}L${f(x)} ${f(y - 34 * s)}L${f(x + 20 * s)} ${f(y - 16 * s)}z" fill="${C.roof}"/><path d="M${f(x - 4 * s)} ${f(y)}v${f(-10 * s)}h${f(8 * s)}v${f(10 * s)}z" fill="${night ? C.light : C.trunk}"/>`
const rock = (x, y, s, C) => oval(x, y, 13 * s, 8 * s, C.stone) + oval(x + 10 * s, y + 3 * s, 8 * s, 5 * s, C.stone, 'opacity=".75"')
const tuft = (x, y, s, fill) => `<path d="M${f(x)} ${f(y)}q${f(-2 * s)} ${f(-8 * s)} ${f(-7 * s)} ${f(-12 * s)}M${f(x)} ${f(y)}v${f(-15 * s)}M${f(x)} ${f(y)}q${f(2 * s)} ${f(-8 * s)} ${f(7 * s)} ${f(-11 * s)}" fill="none" stroke="${fill}" stroke-width="${f(2 * s)}" stroke-linecap="round"/>`

// Ground, river, fields, woods and houses: whatever stands keeps clear of the sections and of the road.
function country(C, road, points, night) {
  const { W, H, hero, parts, tab } = now, narrow = W < 700, r = random(TABS.findIndex(t => t.id === tab) * 17 + 5)
  const g = C.ground, top = hero - 2, tall = H - top, gate = road.end[1]
  let out = `<linearGradient id="land-g" x1="0" y1="0" x2="0" y2="1">${g.map((c, i) => `<stop offset="${f(i ? .08 + (i - 1) * .92 / (g.length - 2) : 0)}" stop-color="${c}"/>`).join('')}</linearGradient><rect x="0" y="${top}" width="${W}" height="${f(tall)}" fill="url(#land-g)"/>`
  // hills, one behind the other: a soft crest, a lighter rim and, later, trees standing on it
  const crests = []
  for (let y = hero + 150, i = 0; y < H - 60; y += 340 + r() * 110, i++) {
    const a = r() * 6, b = r() * 6, amp = 34 + r() * 30, len = W / (1.4 + r()), line = x => y + amp * Math.sin(x / len * 3 + a) + amp * .35 * Math.sin(x / 97 + b)
    let d = `M-20 ${f(line(-20))}`; for (let x = 0; x <= W + 30; x += 24) d += `L${f(x)} ${f(line(x))}`
    out += `<path d="${d}V${f(y + 290)}H-20Z" fill="url(#land-h${i % C.swell.length})"/><path d="${d}" fill="none" stroke="${C.shine}" stroke-width="2" opacity="${night ? .16 : .0}"/>`
    crests.push(line)
  }
  out = C.swell.map((c, i) => `<linearGradient id="land-h${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset=".25" stop-color="${c}" stop-opacity=".75"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`).join('') + out
  const near = (x, y, gap) => points.some(p => Math.abs(p.y - y) < 40 + gap && Math.abs(p.x - x) < gap)
  // How far a clearing and its soft edge reach: nothing is put where it would be half covered.
  const reach = narrow ? [40, 34] : [108, 78]
  const taken = parts.flatMap(p => p.round ? p.round.map((q, k) => k ? q : { l: q.l - (q.r - q.l) * .12, r: q.r + (q.r - q.l) * .12, t: q.t - (q.b - q.t) * .06, b: q.b + (q.b - q.t) * .06 }) : [p.tight])
  if (now.mirror) taken.push({ l: W / 2 - now.mirror.w * .8, r: W / 2 + now.mirror.w * .8, t: gate - now.mirror.h - 40, b: gate + now.mirror.below })
  const clear = (x, y, w, h) => !taken.some(q => x + w > q.l - reach[0] && x - w < q.r + reach[0] && y > q.t - reach[1] && y - h < q.b + reach[1]) && !near(x, y, w + 34) && !near(x, y - h, w + 34) && !(Math.abs(y - gate) < 170 && Math.abs(x - road.end[0]) < 190)
  // the river: across the whole page below a section's top, where the road runs straight and takes a bridge over it
  const tallest = parts.filter(p => p.box.b - p.box.t > 240)
  const over = tallest[Math.floor(tallest.length * .45)]
  // With the road in one lane, the river runs in the gap between two sections, in full view.
  const riverY = over ? over.box.t + (W < 1100 ? -(narrow ? 38 : 48) : 110) : hero + tall * .5, wide = narrow ? 34 : 62
  const flow = x => riverY + (W < 1100 ? 9 : 34) * Math.sin(x / (W / 5) + 1) + (W < 1100 ? 4 : 14) * Math.sin(x / 90)
  let water = `M-30 ${f(flow(-30))}`; for (let x = 0; x <= W + 40; x += 20) water += `L${f(x)} ${f(flow(x))}`
  const stroke = (d, color, width, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
  out += stroke(water, C.edge, wide + 12, 'opacity=".5"') + stroke(water, C.water, wide) + stroke(water, C.shine, 3, `stroke-dasharray="18 46" opacity=".8" transform="translate(0 ${-wide * .18})"`) + stroke(water, C.shine, 2, `stroke-dasharray="10 70" opacity=".7" transform="translate(30 ${wide * .2})"`)
  // fields below the river, then what stands on the land
  const zone = y => y < riverY - 60 ? 'wood' : y < riverY + tall * .28 ? 'farm' : 'meadow'
  if (!narrow) for (let i = 0; i < 70; i++) {
    const x = r() * W, y = riverY + 110 + r() * Math.max(0, gate - riverY - 260), w = 60 + r() * 90
    if (zone(y) !== 'farm' || !clear(x, y + 16, w * .7, 30)) continue
    const wheat = r() < .5
    out += `<g transform="rotate(${f(-8 + r() * 16)} ${f(x)} ${f(y)})">${oval(x, y, w, w * .24, wheat ? C.wheat : C.field)}${[-2, -1, 0, 1, 2].map(k => stroke(`M${f(x - w * .7)} ${f(y + k * w * .07)}h${f(w * 1.4)}`, wheat ? C.edge : C.pine, 1.5, 'opacity=".55"')).join('')}</g>`
  }
  const things = [], small = narrow ? .6 : 1
  const put = (kind, x, y, h) => {
    if (y > H - 14 || Math.abs(y - flow(x)) < wide * .75 + (kind === 'tuft' ? 4 : h * .3) || !clear(x, y, kind === 'house' ? 24 * small : kind === 'tuft' ? 8 : h * .36, h)) return
    things.push([y, `<g class="${kind}">` + (kind === 'pine' ? pine(x, y, h, C.pine) : kind === 'tree' ? tree(x, y, h, C) : kind === 'house' ? house(x, y, h / 34, C, night) : kind === 'rock' ? rock(x, y, h / 16, C)
      : tuft(x, y, h / 14, C.pine) + (night ? '' : oval(x + 9, y - 14, 3, 3, C.wall) + oval(x - 8, y - 10, 2.5, 2.5, C.light))) + '</g>'])
  }
  // trees along the crests
  crests.forEach(line => { for (let x = r() * 60; x < W; x += 150 + r() * 260) { const n = 2 + Math.floor(r() * 5), h = (20 + r() * 14) * small; for (let i = 0; i < n; i++) put('pine', x + i * h * .5, line(x + i * h * .5) + 4, h * (.75 + r() * .5)) } })
  // woods, hamlets and meadows: things stand together, with calm ground between the groups
  const step = narrow ? 170 : 215
  for (let y = hero + 40, row = 0; y < H; y += step, row++) for (let x = narrow ? W - 4 : (row % 2) * 110 + 20; x < W + 40; x += narrow ? 999 : 232) {
    const cx = x + (narrow ? 0 : r() * 90 - 45), cy = y + r() * step * .7, z = zone(cy), dice = r()
    const around = (n, rx, ry) => Array.from({ length: n }, () => [cx + (r() - .5) * rx * small, cy + (r() - .5) * ry * small])
    if (z === 'wood') around(narrow ? 5 : 9, 150, 110).forEach(([px, py], i) => put(i % 3 ? 'pine' : 'tree', px, py, (i % 3 ? 62 + r() * 46 : 66 + r() * 30) * small))
    else if (z === 'farm' && dice < .4) { around(3, 120, 60).forEach(([px, py]) => put('house', px, py, (32 + r() * 10) * small)); around(3, 190, 90).forEach(([px, py]) => put('tree', px, py, (46 + r() * 30) * small)) }
    else if (dice < .6) around(3, 110, 70).forEach(([px, py]) => put('tree', px, py, (48 + r() * 46) * small))
    else if (dice < .9) around(5, 120, 60).forEach(([px, py], i) => put(i ? 'tuft' : 'rock', px, py, (14 + r() * 6) * small))
  }
  out += things.sort((a, b) => a[0] - b[0]).map(t => t[1]).join('')
  if (night) out += Array.from({ length: 16 }, () => { const x = r() * W, y = hero + r() * (tall - 80); return oval(x, y, 11, 11, 'url(#land-glow)') + oval(x, y, 2, 2, C.light) }).join('')
  // the bridge, where the road meets the river
  const meet = points.find((p, i) => i && p.y > hero && Math.abs(p.y - flow(p.x)) < 8)
  now.bridge = meet ? { x: meet.x, y: meet.y } : null
  return out
}

function bridge(C) {
  if (!now.bridge) return ''
  const { x, y } = now.bridge, narrow = now.W < 700, w = narrow ? 13 : 27, h = narrow ? 30 : 56
  const rail = d => `<path d="M${f(x + d * w)} ${f(y - h)}q${d * 9} ${h} 0 ${2 * h}" fill="none" stroke="${C.trunk}" stroke-width="${narrow ? 3 : 5}" stroke-linecap="round"/>` + [-.9, -.3, .3, .9].map(k => `<path d="M${f(x + d * (w + 4.5 * (1 - k * k)))} ${f(y + k * h)}v-9" stroke="${C.trunk}" stroke-width="3" stroke-linecap="round"/>`).join('')
  return `<rect x="${f(x - w)}" y="${f(y - h)}" width="${2 * w}" height="${2 * h}" rx="4" fill="${C.stone}"/>` + Array.from({ length: 7 }, (_, i) => `<path d="M${f(x - w + 3)} ${f(y - h + 10 + i * (2 * h - 20) / 6)}h${2 * w - 6}" stroke="${C.trunk}" stroke-width="1.5" opacity=".45"/>`).join('') + rail(-1) + rail(1)
}

// The calm ground under a section: an uneven round, wide enough that its soft edge stays outside the writing.
function mist({ l, t, r, b }, i, narrow) {
  const rnd = random(i + 3), pad = narrow ? 22 : 48, x0 = l - pad, y0 = t - pad * .8, x1 = r + pad, y1 = b + pad * .8, bend = Math.min(narrow ? 18 : 64, (y1 - y0) / 3)
  const pts = [], side = (ax, ay, bx, by, nx, ny) => { const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 150)); for (let k = 0; k < n; k++) { const q = k / n, o = rnd() * (narrow ? 8 : 26); pts.push([ax + (bx - ax) * q + nx * o, ay + (by - ay) * q + ny * o]) } }
  // (a point near each corner keeps the round from cutting into what it lies under)
  const corner = (x, y) => pts.push([x, y])
  side(x0 + bend, y0, x1 - bend, y0, 0, -1); corner(x1 - 4, y0 + 4); side(x1, y0 + bend, x1, y1 - bend, 1, 0); corner(x1 - 4, y1 - 4); side(x1 - bend, y1, x0 + bend, y1, 0, 1); corner(x0 + 4, y1 - 4); side(x0, y1 - bend, x0, y0 + bend, -1, 0); corner(x0 + 4, y0 + 4)
  const mid = (a, c) => `${f((a[0] + c[0]) / 2)} ${f((a[1] + c[1]) / 2)}`
  const d = `M${mid(pts.at(-1), pts[0])}${pts.map((p, k) => `Q${f(p[0])} ${f(p[1])} ${mid(p, pts[(k + 1) % pts.length])}`).join('')}Z`
  return soft(`<path d="${d}"`, narrow)
}
// Strokes from wide to thin build the edge up along a smooth curve (no blur filter: that is too slow while scrolling).
const soft = (shape, narrow) => {
  const n = narrow ? 14 : 28, wide = narrow ? 40 : 88, alpha = i => .96 * (i / n) ** 2 * (3 - 2 * i / n)
  return Array.from({ length: n }, (_, i) => `${shape} fill="none" stroke="var(--mist)" stroke-width="${f(wide * (n - i) / n)}" stroke-linejoin="round" opacity="${Math.min(1, (alpha(i + 1) - alpha(i)) / (1 - alpha(i)) / .92).toFixed(3)}"/>`).join('') + `${shape} fill="var(--mist)" data-core="1"/>`
}

// A flag by day, a lamp by night, beside each section; it lights when the traveller has passed.
function posts(C, night) {
  const narrow = now.W < 700, s = narrow ? .5 : 1
  return now.parts.map((p, i) => {
    const side = narrow ? 1 : now.W < 1100 || p.side === 'right' || p.x < now.W / 2 ? -1 : 1
    const x = p.x + (narrow ? -22 : side * 48), y = p.box.t + (narrow ? 40 : 76)
    p.post = y
    const pole = `<path d="M${f(x)} ${f(y)}v${f(-48 * s)}" stroke="${night ? C.stone : C.trunk}" stroke-width="${f(4 * s)}" stroke-linecap="round"/>`
    const flag = fill => `<path d="M${f(x)} ${f(y - 48 * s)}q${f(side * 12 * s)} ${f(-5 * s)} ${f(side * 30 * s)} ${f(5 * s)}q${f(-side * 14 * s)} ${f(4 * s)} ${f(-side * 30 * s)} ${f(17 * s)}z" fill="${fill}"/>`
    const lamp = fill => `<path d="M${f(x - 6 * s)} ${f(y - 56 * s)}h${f(12 * s)}l${f(2 * s)} ${f(11 * s)}q${f(-8 * s)} ${f(7 * s)} ${f(-16 * s)} 0z" fill="${fill}"/>`
    return '<g class="mark">' + pole + (night ? lamp(C.off) : flag(C.off)) + `<g class="post${now.lit.has(i) ? ' lit' : ''}" data-post="${i}">${night ? oval(x, y - 48 * s, 34 * s, 34 * s, 'url(#land-glow)') + lamp(C.light) : flag(i % 2 ? C.roof : C.flag)}</g></g>`
  }).join('')
}

function gateway(C, [x, y], night) {
  if (night) C = { ...C, trunk: C.stone }
  const s = now.W < 700 ? .72 : 1, post = d => `<path d="M${f(x + d * 46 * s)} ${f(y + 8)}v${f(-82 * s)}" stroke="${C.trunk}" stroke-width="${f(11 * s)}" stroke-linecap="round"/>`
  const fence = d => [1, 2, 3, 4].map(i => `<path d="M${f(x + d * (46 + i * 34) * s)} ${f(y + 8 + i * 3)}v${f(-30 * s)}" stroke="${C.trunk}" stroke-width="${f(5 * s)}" stroke-linecap="round"/>`).join('') + [14, 26].map(h => `<path d="M${f(x + d * 46 * s)} ${f(y + 8 - h * s)}l${f(d * 140 * s)} 12" stroke="${C.trunk}" stroke-width="${f(3 * s)}" fill="none"/>`).join('')
  return '<g class="gateway">' + [-1, 1].map(d => `<g data-leaf="${d}">${fence(d)}</g>`).join('') + post(-1) + post(1) + `<path d="M${f(x - 56 * s)} ${f(y - 70 * s)}Q${f(x)} ${f(y - 112 * s)} ${f(x + 56 * s)} ${f(y - 70 * s)}" fill="none" stroke="${C.trunk}" stroke-width="${f(8 * s)}" stroke-linecap="round"/>` +
    (night ? [-46, 46].map(d => oval(x + d * s, y - 80 * s, 26 * s, 26 * s, 'url(#land-glow)') + oval(x + d * s, y - 80 * s, 5 * s, 7 * s, C.light)).join('') : '') + '</g>'
}

function draw(fade) {
  const { page, tab, world, W, H, hero } = now, night = world === 'night', C = night ? NIGHT : DAY
  let land = page.querySelector(':scope > .land')
  if (!land) { land = document.createElement('div'); land.className = 'land'; land.setAttribute('aria-hidden', 'true'); page.prepend(land) }
  // The place of the tab, at the top. It marks where the traveller starts.
  const top = scene(tab, world, W, hero, true).replace('<svg ', `<svg width="${W}" height="${hero}" `)
  const probe = document.createElement('div')
  probe.innerHTML = `${top}<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"></svg>`
  land.append(probe)
  const mark = probe.querySelector('.stand'), svg = probe.lastChild, m = mark?.getScreenCTM(), o = svg.getScreenCTM()
  const start = mark ? [m.a * mark.cx.baseVal.value + m.e - o.e, m.d * mark.cy.baseVal.value + m.f - o.f] : [W * .7, hero * .7]
  const road = route(start)
  const points = along(road.d)
  points.push({ x: road.end[0], y: road.end[1] })
  const wide = W < 700 ? 15 : 30, line = (color, width, more = '') => `<path d="${road.d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
  const under = country(C, road, points, night)
  const clearings = now.parts.map((p, i) => !p.round ? mist(p.tight, i, W < 700 || p.tight.b - p.tight.t < 60) : p.round.map((q, k) => k ? mist(q, i + k, true)
    : soft(`<ellipse cx="${f((q.l + q.r) / 2)}" cy="${f((q.t + q.b) / 2)}" rx="${f((q.r - q.l) * (W < 700 ? .58 : .62))}" ry="${f((q.b - q.t) * .55)}"`, W < 700)).join('')).join('')
  svg.insertAdjacentHTML('beforeend', `<radialGradient id="land-glow"><stop offset="0" stop-color="${C.light}" stop-opacity=".8"/><stop offset=".5" stop-color="${C.light}" stop-opacity=".22"/><stop offset="1" stop-color="${C.light}" stop-opacity="0"/></radialGradient>` +
    under + `<g class="clearing">${clearings}</g>`)
  svg.insertAdjacentHTML('beforeend', line(C.edge, wide + 6, 'class="way"') + line(C.road, wide) + line(night ? C.shine : '#fff8e4', 2, 'stroke-dasharray="1 15" opacity=".8"') + bridge(C) + (now.bridge ? line(C.road, wide * .55, 'opacity=".0"') : ''))
  const front = document.createElement('div'); front.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${posts(C, night)}${now.mirror ? '' : gateway(C, road.end, night)}</svg>`
  probe.append(...front.childNodes)
  if (fade) probe.className = 'in'
  const old = [...land.children].filter(e => e !== probe)
  fade ? setTimeout(() => old.forEach(e => e.remove()), 1300) : old.forEach(e => e.remove())
  lift(probe.firstChild)
  bake(svg)
  now.points = points; now.start = points[0].y; now.end = road.end
  walker(C, night); gateLink(road.end)
  mirror(page, now.mirror ? road.end : null, world)
}

// Safari's engine paints a whole drawing again at every frame in which something inside it moves. So each firefly of the
// place becomes a small element of its own over the drawing, which moves on its own layer.
function lift(svg) {
  const { x: left, y: top } = svg.viewBox.baseVal
  svg.after(...[...svg.querySelectorAll('.fly')].map(g => {
    const [glow, dot] = g.children, x = dot.cx.baseVal.value - left, y = dot.cy.baseVal.value - top
    const r = glow.r.baseVal.value, s = dot.r.baseVal.value, light = dot.getAttribute('fill'), i = document.createElement('i'), core = document.createElement('b')
    i.className = 'fly'
    // (the glow of the drawing at its strength of .8, and on it the dot, a round of its own so that its edge stays round)
    Object.assign(i.style, { left: x - r + 'px', top: y - r + 'px', width: 2 * r + 'px', height: 2 * r + 'px', animationDelay: g.style.animationDelay, animationDuration: g.style.animationDuration,
      background: `radial-gradient(circle closest-side, ${light}ad, ${light}39 45%, ${light}00)` })
    Object.assign(core.style, { inset: r - s + 'px', background: light })
    i.append(core)
    g.remove()
    return i
  }))
}

// Firefox paints a drawing as tall as the page again while it is scrolled, which halves its frames. So the land, where
// nothing moves, is shown as pictures of itself about a screen high. The drawing stays under them, unpainted, for what
// reads its shapes. A page still changing its size is waited for.
let baking = 0
function bake(svg) {
  clearTimeout(baking)
  baking = setTimeout(async () => {
    const W = +svg.getAttribute('width'), H = +svg.getAttribute('height'), tall = 768, whole = `height="${H}" viewBox="0 0 ${W} ${H}"`
    const text = new XMLSerializer().serializeToString(svg).replaceAll('var(--mist)', getComputedStyle(svg).getPropertyValue('--mist').trim())
    const pictures = Array.from({ length: Math.ceil(H / tall) }, (_, i) => {
      // (one pixel over the next, so that no seam shows at any zoom)
      const y = i * tall, h = Math.min(tall + 1, H - y), img = new Image(W, h)
      img.alt = ''; img.style.top = y + 'px'
      img.src = URL.createObjectURL(new Blob([text.replace(whole, `height="${h}" viewBox="0 ${y} ${W} ${h}"`)], { type: 'image/svg+xml' }))
      return img
    })
    const ready = await Promise.all(pictures.map(img => img.decode())).then(() => true, () => false)
    pictures.forEach(img => URL.revokeObjectURL(img.src))
    if (ready && svg.isConnected) { svg.after(...pictures); svg.style.visibility = 'hidden' }
  }, 150)
}

function walker(C, night) {
  let w = document.querySelector('.pilgrim')
  if (!w) { w = document.createElement('div'); w.className = 'pilgrim'; w.setAttribute('aria-hidden', 'true'); now.page.append(w) }
  const k = now.W < 700 ? 1.13 : 1.87
  if (w.dataset.as !== now.world + k) { w.dataset.as = now.world + k; w.innerHTML = `<div><svg width="${f(38 * k)}" height="${f(36 * k)}" viewBox="-18 -34 38 36">${traveller(0, 0, 1, night ? NIGHT.ink : DAY.ink)}</svg></div>` }
  now.k = k; now.man = w
}

function gateLink([x, y]) {
  let a = now.page.querySelector(':scope > .gate')
  const next = TABS[TABS.findIndex(t => t.id === now.tab) + 1]
  let line = now.page.querySelector(':scope > .yours')
  if (!next) { line?.remove(); return a?.remove() }
  if (!a) { a = document.createElement('a'); a.className = 'gate'; now.page.append(a) }
  a.href = '#' + next.id; a.textContent = wording.TEXT?.onTo?.(next.name) ?? `On to ${next.name}`
  a.style.left = x + 'px'; a.style.top = y + 26 + 'px'
  // On a shared page, one quiet line under the gate. It stands in the room below the road and moves nothing.
  if (!document.documentElement.classList.contains('shared')) return
  if (!line) {
    line = document.createElement('p'); line.className = 'yours'
    const see = document.createElement('a'); see.href = SKILL; see.target = '_blank'; see.rel = 'noopener'; see.textContent = wording.TEXT.seeYours
    line.append(wording.TEXT.yoursToo + ' ', see); now.page.append(line)
  }
  line.style.left = x + 'px'; line.style.top = y + 26 + a.offsetHeight + 10 + 'px'
  line.style.maxWidth = 2 * Math.min(x, now.W - x) - 24 + 'px'
}

// ---- Walking: the scroll says how far down the road, and the traveller comes there softly.
let frame = 0, before = 0
function target() {
  const root = document.documentElement, room = root.scrollHeight - innerHeight, part = room > 0 ? Math.min(1, Math.max(0, scrollY / room)) : 0
  // In the middle of the page he is at the middle of the window; near the two ends he goes over to where the road begins and ends.
  const top = now.page.getBoundingClientRect().top + scrollY, at = part * room, ramp = innerHeight * .5
  const first = (top + now.start) / innerHeight - .5, last = (top + now.end[1] - room) / innerHeight - .5
  let y = room <= 0 ? now.start : at - top + innerHeight * (.5 + first * Math.max(0, 1 - at / ramp) + last * Math.max(0, 1 - (room - at) / ramp))
  y = Math.min(now.end[1], Math.max(now.start, y))
  if (still.matches) {
    // Without motion he stands beside the section in view.
    const mid = scrollY + innerHeight / 2 - (now.page.getBoundingClientRect().top + scrollY)
    const at = now.parts.findLast(p => p.box.t < mid)
    y = part > .98 ? now.end[1] : part < .02 || !at ? now.start : Math.min(Math.max(mid, at.box.t + 60), at.box.b)
  }
  return y
}
function spot(y) {
  const p = now.points
  let a = 0, b = p.length - 1
  while (b - a > 1) { const m = a + b >> 1; p[m].y < y ? a = m : b = m }
  const t = Math.min(1, Math.max(0, (y - p[a].y) / (p[b].y - p[a].y || 1)))
  return p[a].x + (p[b].x - p[a].x) * t
}
function follow(jump) {
  if (!now?.points) return
  if (jump === true && now.y == null) before = 0
  if (!frame) frame = requestAnimationFrame(t => step(t, jump === true))
}
function step(time, jump) {
  frame = 0
  const to = target(), gap = before ? Math.min(200, time - before) : 16
  const from = now.y ?? to
  now.y = jump || still.matches ? to : from + (to - from) * (1 - Math.exp(-gap / 80))
  const moving = !still.matches && Math.abs(to - now.y) > .8
  if (!moving) now.y = to
  const x = spot(now.y), ahead = spot(now.y + 14) - spot(now.y - 14)
  if (Math.abs(ahead) > 3) now.face = Math.sign(ahead) * (to < from - .5 ? -1 : 1)
  const k = now.k, m = now.man
  // (where the road sways to the edge of the page, he stays inside it)
  m.style.transform = `translate3d(${f(Math.min(now.W - 38 * k, x - (now.face > 0 ? 18 : 20) * k))}px,${f(now.y - 34 * k)}px,0)`
  m.firstChild.style.transform = `scaleX(${now.face})`
  m.classList.toggle('walking', moving)
  now.parts.forEach((p, i) => { if (!now.lit.has(i) && now.y >= p.post - 20) { now.lit.add(i); now.page.querySelectorAll(`[data-post="${i}"]`).forEach(e => e.classList.add('lit')) } })
  before = moving ? time : 0
  if (moving) frame = requestAnimationFrame(t => step(t))
}
