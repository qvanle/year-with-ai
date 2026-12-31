// The fourteen places, drawn in SVG from shared layers: sky, light, three ridges of land, and one motif each.
// One unit is one pixel. The drawing is 520 units high (y 520 is the bottom); the motif stands around x 970.

const DAY = {
  sky: ['#ffffff', '#d3e9fa', '#fdeecb'], far: '#ddefe3', mid: '#b5dcc3', near: '#82be9a', deep: '#5f9f80',
  leaf: '#3f7d66', leaf2: '#559678', trunk: '#6d5240', trail: '#f6e7c1', water: '#62b1df', water2: '#c4e6f9', light: '#ffd466',
  ink: '#0e1a24', stone: '#c3bcae', stone2: '#9d968b', cloth: '#f4e4b8', cloth2: '#c9736b', blue: '#4a63c9', mist: '#ffffff', page: '#ffffff', gap: '#41705f',
}
const NIGHT = {
  sky: ['#071a1c', '#10343a', '#35736c'], far: '#1c5650', mid: '#14403f', near: '#0f3032', deep: '#0b2527',
  leaf: '#0a2224', leaf2: '#12383a', trunk: '#1a2b2a', trail: '#3d706a', water: '#2d6568', water2: '#75a9a3', light: '#f5e9a3',
  ink: '#eaf4ee', stone: '#4a6b68', stone2: '#2f4d4c', cloth: '#35625c', cloth2: '#7d5a66', blue: '#5868a8', mist: '#b9dbd2', page: '#071a1c', gap: '#041214',
}

const f = n => Math.round(n * 10) / 10
function random(seed) { let a = seed * 2654435761 >>> 0; return () => { a = a + 0x6d2b79f5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const circle = (x, y, r, fill, more = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" ${more}/>`
const oval = (x, y, rx, ry, fill, more = '') => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" ${more}/>`
const shape = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`
const line = (d, stroke, width, more = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${f(width)}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`

// A ridge is a soft wave with a few hills of its own. It can be asked how high it is at any x.
function ridge(seed, base, amp, hills = []) {
  const r = random(seed), a = r() * 7, b = r() * 7, p = 190 + r() * 90
  return x => base + amp * Math.sin(x / p + a) + amp * .4 * Math.sin(x / (p * .43) + b) - hills.reduce((s, [c, h, w]) => s + h * Math.exp(-(((x - c) / w) ** 2)), 0)
}
const land = (at, v, fill) => { let d = `M${f(v.x0 - 60)} 540`; for (let x = v.x0 - 60; x <= v.x0 + v.w + 72; x += 12) d += `L${f(x)} ${f(at(x))}`; return shape(d + 'V540Z', fill) }

// A way through the land, from near to far: points of [x, y, width], joined smoothly.
function way(points) {
  const out = [], P = i => points[Math.max(0, Math.min(points.length - 1, i))]
  for (let i = 0; i < points.length - 1; i++) for (let s = 0; s <= 14; s++) {
    const t = s / 14, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]
    out.push([0, 1, 2].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)))
  }
  return out
}
function ribbon(points, fill, more = '') {
  const P = way(points), L = [], R = []
  P.forEach(([x, y, w], i) => { const [ax, ay] = P[Math.max(0, i - 1)], [bx, by] = P[Math.min(P.length - 1, i + 1)], n = Math.hypot(bx - ax, by - ay) || 1
    const dx = -(by - ay) / n * w / 2, dy = (bx - ax) / n * w / 2 * .45; L.push(`${f(x + dx)} ${f(y + dy)}`); R.unshift(`${f(x - dx)} ${f(y - dy)}`) })
  return shape(`M${L.join('L')}L${R.join('L')}Z`, fill, more)
}

// The traveller: pointed hood, long cloak in the wind, staff. No face. By night the cloak stays dark, with a warm rim on the
// side of the moon (always to the right of the figure) and a lantern on the staff. The menu's figure ('currentColor') is
// drawn once, so its own style rules change it with the world.
let figures = 0, bare = false
export function traveller(x, y, s, ink) {
  // In the world behind the page there is one walking traveller; the place only marks where he starts.
  if (bare) return `<circle class="stand" cx="${f(x)}" cy="${f(y)}" r="0"/>`
  const menu = ink === 'currentColor', night = ink === NIGHT.ink, id = 'w' + ++figures
  const tail = 'M1 -1C-3 3 -5 8 -12.5 13.5Q-9.5 13.5 -8.5 16Q-5.5 14.5 -3 18Q0 15.5 2.5 17Z'
  const cloak = 'M-3.5 -19H3C5.5 -13 6 -7 7.5 -1Q4.5 -2.5 2 -.3Q-.5 -2.5 -3.5 -.5C-7 -5 -6.5 -14 -3.5 -19Z'
  const hood = 'M-6.5 -28.5C-1 -30 4 -28 4.5 -23C4.8 -20 4 -18.5 3 -17H-4C-4.5 -21 -4 -25.5 -6.5 -28.5Z'
  const paint = menu ? 'class="tm-body"' : `fill="${night ? '#051113' : ink}"`
  // In the menu at night the whole outline is lit: a line drawn first, under the fill, so no seams show inside.
  const body = paint => `<g ${paint}><g transform="translate(-2 -18)"><g class="t-wind"><path d="${tail}"/></g></g><path d="${cloak}"/><path d="${hood}"/></g>`
  const figure = menu ? body('class="tm-line"') + body('class="tm-body"') : body(paint)
  const rim = night ? `<g fill="none" stroke="#f3cf7c" stroke-linecap="round" stroke-linejoin="round"><path d="M-5 -28.9C0 -29.6 4 -27.3 4.5 -23C4.8 -20 4 -18.5 3.4 -17.5C5.4 -12.5 6.2 -7 7.4 -1.4" stroke-width="1.3"/><path d="M-4.6 -16C-7.5 -11 -9 -6 -14 -3" stroke-width=".6" opacity=".6"/></g>` : ''
  const staff = `<path d="M8.6 -27L8 0M2.5 -14.5L8.3 -13" fill="none" stroke-linecap="round" stroke-width="1.6" ${menu ? 'class="tm-staff"' : `stroke="${night ? '#b89d6a' : ink}"`}/>`
  const lamp = `<radialGradient id="${id}"><stop offset="0" stop-color="#ffe9a6" stop-opacity=".75"/><stop offset=".4" stop-color="#ffd978" stop-opacity=".25"/><stop offset="1" stop-color="#ffd978" stop-opacity="0"/></radialGradient>` +
    `<circle cx="12" cy="-21" r="${menu ? 8 : 17}" fill="url(#${id})"/><path d="M8.6 -27q3.6 -1.6 3.4 3" fill="none" stroke="#b89d6a" stroke-width="1"/><path d="M10.2 -24h3.6l.9 4.6q-2.7 2 -5.4 0z" fill="#ffe9a6"/>`
  const style = '<style>' + (menu ? '.walker svg{overflow:visible}.tm-body{fill:var(--brand-ink)}.tm-staff{stroke:var(--brand-ink)}.tm-lamp,.tm-line{display:none}' +
    ':root[data-world=night] .tm-body{fill:#14383b}:root[data-world=night] .tm-line{display:inline;fill:#ffe3a0;stroke:#ffe3a0;stroke-width:2.6;stroke-linejoin:round}:root[data-world=night] .tm-staff{stroke:#ffe3a0}:root[data-world=night] .tm-lamp{display:inline}' : '') +
    '@media(prefers-reduced-motion:no-preference){.t-wind{animation:t-wind 3.2s ease-in-out infinite alternate}}@keyframes t-wind{to{transform:rotate(7deg)}}</style>'
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${s})">${style}${figure}${rim}${staff}${menu ? `<g class="tm-lamp">${lamp}</g>` : night ? `<g class="t-lamp">${lamp}</g>` : ''}</g>`
}

const pine = (x, y, h, fill) => shape(`M${f(x)} ${f(y - h)}C${f(x + h * .08)} ${f(y - h * .7)} ${f(x + h * .3)} ${f(y - h * .28)} ${f(x + h * .25)} ${f(y - h * .1)}Q${f(x)} ${f(y + h * .04)} ${f(x - h * .25)} ${f(y - h * .1)}C${f(x - h * .3)} ${f(y - h * .28)} ${f(x - h * .08)} ${f(y - h * .7)} ${f(x)} ${f(y - h)}Z`, fill) + line(`M${f(x)} ${f(y - h * .1)}v${f(h * .12)}`, fill, h * .05 + 1)
// Trees that stand in small groups on a ridge, away from the middle of the motif.
function grove(c, at, seed, fill, size, spots) {
  const r = random(seed)
  return spots.map(([x, n]) => Array.from({ length: n }, (_, i) => { const px = x + i * size * .42 + r() * 8, h = size * (.65 + r() * .55); return pine(px, at(px) + 5, h, fill) }).join('')).join('')
}
// On a wide screen the things of a place stand a little larger, each on its own foot.
const big = (c, x, y, k, content) => c.wide ? `<g transform="translate(${f(x)} ${f(y)}) scale(${k}) translate(${f(-x)} ${f(-y)})">${content}</g>` : content
// A leaf mass is an irregular, bumpy round; its lit side follows its own edge, towards the sun or moon at the right.
function mass([x, y, rx, ry], seed, fill, lit) {
  const r = random(seed), n = 9
  const pts = Array.from({ length: n }, (_, i) => { const a = -2.3 + (i + (r() - .5) * .5) / n * 2 * Math.PI, k = .86 + r() * .22; return [a, x + rx * k * Math.cos(a), y + ry * k * Math.sin(a)] })
  const bump = i => { const [a, px, py] = pts[i % n], [b, qx, qy] = pts[(i + 1) % n], m = (a + (b < a ? b + 2 * Math.PI : b)) / 2, k = 1.14 + r() * .14
    return `Q${f(x + rx * k * Math.cos(m))} ${f(y + ry * k * Math.sin(m))} ${f(qx)} ${f(qy)}` }
  const edge = pts.map((_, i) => bump(i)), at = i => `${f(pts[i][1])} ${f(pts[i][2])}`, to = (i, k) => `${f(x + (pts[i][1] - x) * k)} ${f(y + (pts[i][2] - y) * k)}`
  return shape(`M${at(0)}${edge.join('')}Z`, fill) + shape(`M${at(0)}${edge.slice(0, 4).join('')}C${to(4, .35)} ${to(2, .5)} ${at(0)}Z`, lit)
}
const crown = (masses, seed, fill, lit) => masses.map((m, i) => mass(m, seed + i, fill, lit)).join('')

const glow = (c, x, y, r, strength = 1, more = '') => circle(x, y, r, `url(#${c.id}-glow)`, `opacity="${strength}" ${more}`)
const mist = (c, x, y, rx, ry, strength) => oval(x, y, rx, ry, `url(#${c.id}-mist)`, `opacity="${strength}" class="mist"`)
const spark = (x, y, r, fill, more = '') => shape(`M${f(x)} ${f(y - r)}Q${f(x)} ${f(y)} ${f(x + r)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y + r)}Q${f(x)} ${f(y)} ${f(x - r)} ${f(y)}Q${f(x)} ${f(y)} ${f(x)} ${f(y - r)}Z`, fill, more)
function fireflies(c, seed, n, x, y, w, h, k = 1) {
  const r = random(seed)
  return Array.from({ length: n }, () => { const px = x + r() * w, py = y + r() * h, s = (1.4 + r() * 1.6) * k
    return `<g class="fly" style="animation-delay:-${f(r() * 9)}s;animation-duration:${f(7 + r() * 6)}s">${glow(c, px, py, s * 6, .8)}${circle(px, py, s, c.p.light)}</g>` }).join('')
}
function lantern(c, x, y, s) {
  return glow(c, x, y + 7 * s, 30 * s, .9, 'class="flicker"') + line(`M${f(x)} ${f(y - 4 * s)}v${f(5 * s)}`, c.p.stone, 1.2 * s) +
    shape(`M${f(x - 5 * s)} ${f(y + 2 * s)}Q${f(x)} ${f(y - 2 * s)} ${f(x + 5 * s)} ${f(y + 2 * s)}Q${f(x + 8 * s)} ${f(y + 9 * s)} ${f(x + 4 * s)} ${f(y + 14 * s)}H${f(x - 4 * s)}Q${f(x - 8 * s)} ${f(y + 9 * s)} ${f(x - 5 * s)} ${f(y + 2 * s)}Z`, c.p.light)
}

// Each place gives the hills of its ridges (the same by day and by night) and draws its motif over them.
const PLACES = {
  // A hilltop with the whole land in view; by night a campfire in a clearing.
  recap: { seed: 3, far: [[250, 55, 200], [1330, 70, 190]], near: c => c.day ? [[970, 128, 165]] : [], draw(c) {
    const { p, near, v } = c
    if (c.day) {
      const top = near(958), { mid, far } = c
      const field = (x, w, fill) => shape(`M${x - w} ${f(mid(x - w) + 20)}Q${x} ${f(mid(x) + 6)} ${x + w} ${f(mid(x + w) + 18)}Q${x} ${f(mid(x) + 38)} ${x - w} ${f(mid(x - w) + 20)}Z`, fill)
      const house = (x, y) => shape(`M${x - 8} ${y}v-10l8 -8l8 8v10z`, '#fff6dc') + shape(`M${x - 11} ${y - 9}l11 -11l11 11z`, p.cloth2)
      return field(250, 90, '#d5e9bd') + field(505, 70, p.cloth) + field(1250, 90, p.cloth) + field(720, 60, '#d5e9bd') +
        ribbon([[600, f(far(600) + 6), 3], [690, f(mid(690) + 6), 8], [560, f(mid(560) + 28), 12], [650, 456, 18], [540, 500, 28], [590, 560, 46]], p.water) +
        house(392, f(mid(392) + 8)) + house(418, f(mid(418) + 12)) + house(1170, f(mid(1170) + 14)) + ribbon([[880, 545, 62], [990, 470, 34], [925, 420, 22], [985, 380, 13], [952, top + 4, 7]], p.trail) +
        grove(c, near, 8, p.deep, 30, [[760, 4], [1190, 3], [330, 3]]) +
        big(c, 1003, top + 8, 1.15, line(`M1003 ${f(top + 8)}C1000 ${f(top - 30)} 1008 ${f(top - 50)} 1003 ${f(top - 78)}`, p.trunk, 9) + line(`M1003 ${f(top - 40)}l-17 -22M1005 ${f(top - 55)}l16 -18`, p.trunk, 4.5) +
        crown([[1008, top - 118, 46, 32], [974, top - 88, 38, 27], [1036, top - 90, 37, 28]], 61, p.leaf, '#62a583')) +
        oval(1005, top + 8, 40, 6, p.deep, 'opacity=".5"') + traveller(948, top + 7, 1.15, p.ink)
    }
    const y = 455
    return grove(c, x => near(x) + 2, 12, p.leaf2, 120, [[742, 3], [1108, 4]]) + grove(c, x => near(x) + 30, 4, p.leaf, 78, [[715, 2], [1170, 3], [300, 3]]) +
      ribbon([[800, 545, 60], [850, 500, 34], [915, 470, 20], [955, 462, 14]], p.trail, 'opacity=".55"') +
      big(c, 960, y + 8, 1.25, oval(975, y + 6, 150, 30, p.mid) + glow(c, 975, y - 20, 190, .75, 'class="flicker"') + oval(975, y + 6, 74, 14, p.light, 'opacity=".22"') +
      [-30, -16, 0, 16, 30].map(d => oval(975 + d, y + 9 - Math.abs(d) * .12, 9, 5.5, p.stone)).join('') +
      line(`M952 ${y + 4}l46 -10M952 ${y - 6}l46 10`, '#5a3d30', 8) +
      `<g class="flicker">${shape(`M975 ${y - 66}C988 ${y - 42} 1002 ${y - 30} 996 ${y - 12}Q990 ${y + 3} 975 ${y + 2}Q958 ${y + 3} 954 ${y - 13}C950 ${y - 30} 966 ${y - 34} 965 ${y - 46}Q973 ${y - 40} 975 ${y - 31}Q980 ${y - 46} 975 ${y - 66}Z`, '#efbc5c')}${shape(`M976 ${y - 38}C986 ${y - 22} 990 ${y - 16} 986 ${y - 7}Q982 ${y + 1} 975 ${y}Q965 ${y} 964 ${y - 10}C963 ${y - 20} 973 ${y - 24} 976 ${y - 38}Z`, '#fbf0b4')}</g>` +
      circle(968, y - 80, 1.8, p.light) + circle(983, y - 96, 1.4, p.light) + circle(976, y - 116, 1, p.light) +
      shape(`M880 ${y + 14}q18 -12 40 -2l-4 9q-20 5 -36 -7z`, p.trunk) + traveller(908, y + 4, 1.45, p.ink))
  } },
  // A long road with flags; by night the same road under hanging lanterns.
  journey: { seed: 11, far: [[1035, -26, 90], [860, 40, 110], [1210, 48, 130]], near: () => [], draw(c) {
    const { p, mid } = c, end = mid(1035)
    const wide = x => c.wide ? 968 + (x - 968) * 1.4 : x
    const road = [[900, 560, 150], [975, 488, 88], [1070, 446, 56], [990, 408, 34], [930, 385, 22], [990, 362, 13], [1035, end + 3, 6]].map(([x, y, w]) => [wide(x), y, w])
    const posts = [[1052, 500, 1.35, 1], [884, 462, 1.1, -1], [1122, 440, .92, 1], [922, 412, .72, -1], [1028, 400, .6, 1], [894, 382, .48, -1], [1012, 366, .38, 1]].map(([x, y, s, side]) => [wide(x), y, s, side]).reverse()
    return grove(c, c.near, 21, c.day ? p.deep : p.leaf, 44, [[700, 4], [1225, 4], [390, 2]]) + ribbon(road, p.trail) + line(`M${way(road).map(q => `${f(q[0])} ${f(q[1])}`).join('L')}`, c.day ? '#fff8e4' : p.water2, 2, 'stroke-dasharray="1 16" opacity=".8"') +
      posts.map(([x, y, s, side], i) => {
        const k = s * (c.wide ? 1.28 : 1), h = 94 * k, t = y - h
        if (c.day) return oval(x, y, 9 * k, 2.5 * k, p.deep) + line(`M${x} ${y}V${f(t)}`, p.trunk, 3.6 * k) +
          shape(`M${x} ${f(t)}q${f(16 * k * side)} ${f(-6 * k)} ${f(44 * k * side)} ${f(6 * k)}q${f(-18 * k * side)} ${f(5 * k)} ${f(-44 * k * side)} ${f(22 * k)}z`, i % 2 ? p.blue : p.cloth2)
        return line(`M${x} ${y}V${f(t + 10 * k)}Q${x} ${f(t)} ${f(x - side * 22 * k)} ${f(t + 2 * k)}`, c.p.water2, 4 * k) + oval(x - side * 14 * k, y, 26 * k, 5 * k, p.light, 'opacity=".16"') + lantern(c, x - side * 22 * k, t + 6 * k, k * 1.65)
      }).join('') + traveller(968, 493, 1.5, p.ink)
  } },
  // A camp with tents and open bags; by night treasures under a great tree.
  achievements: { seed: 17, far: [[380, 45, 190], [1180, 40, 160]], near: () => [], draw(c) {
    const { p, near } = c, g = 462
    const trail = ribbon([[800, 550, 66], [860, 494, 36], [960, 476, 22], [1090, 446, 14], [1105, 418, 9], [1060, 390, 4]], p.trail, c.day ? '' : 'opacity=".6"')
    const sack = (x, y, s, fill) => oval(x, y + 1, 30 * s, 6 * s, p.deep, 'opacity=".6"') + shape(`M${x - 17 * s} ${y - 34 * s}C${x - 36 * s} ${y - 14 * s} ${x - 30 * s} ${y + 3 * s} ${x} ${y + 2 * s}C${x + 30 * s} ${y + 3 * s} ${x + 36 * s} ${y - 14 * s} ${x + 17 * s} ${y - 34 * s}Z`, fill) +
      oval(x, y - 34 * s, 18 * s, 6 * s, p.trunk) + shape(`M${x - 18 * s} ${y - 34 * s}q${-12 * s} ${-12 * s} ${2 * s} ${-18 * s}q${6 * s} ${10 * s} ${20 * s} ${12 * s}z`, fill)
    if (c.day) {
      const tent = (x, y, w, h, fill) => oval(x + 6, y, w * .72, 9, p.deep, 'opacity=".55"') + shape(`M${x - w / 2} ${y}Q${x - w * .16} ${y - h * .45} ${x} ${y - h}Q${x + w * .2} ${y - h * .45} ${x + w * .62} ${y - 6}Z`, fill) +
        shape(`M${x - w * .2} ${y}Q${x - 3} ${y - h * .45} ${x} ${y - h * .74}Q${x + 6} ${y - h * .4} ${x + w * .2} ${y}Z`, p.trunk) + shape(`M${x} ${y - h * .74}Q${x + 6} ${y - h * .4} ${x + w * .2} ${y}l${w * .09} -1Q${x + 8} ${y - h * .5} ${x} ${y - h * .74}Z`, '#fff6dc') +
        line(`M${x} ${y - h}v-16`, p.trunk, 3) + shape(`M${x} ${y - h - 16}l24 6l-24 7z`, p.blue)
      return trail + grove(c, near, 6, p.deep, 58, [[690, 3], [1210, 4], [360, 3]]) + big(c, 975, g + 26, 1.25, tent(1045, g - 12, 170, 128, p.cloth) + tent(880, g - 34, 112, 82, p.cloth2) +
        sack(990, g + 22, 1.15, '#b9906a') + circle(982, g - 20, 9, p.light) + circle(998, g - 17, 7, '#fff6dc') + line(`M1003 ${g - 16}l12 -30`, p.blue, 6) +
        sack(1062, g + 30, .9, p.blue) + line(`M1052 ${g - 1}l-6 -24M1064 ${g - 2}l5 -28`, '#fff6dc', 6) +
        oval(1098, g + 36, 12, 4, p.deep) + circle(1098, g + 30, 6, p.light) + circle(1112, g + 33, 5, p.light) + traveller(916, g + 24, 1.5, p.ink))
    }
    const wood = '#8a6248', gold = '#e9c569'
    return trail + grove(c, near, 6, p.leaf, 52, [[680, 3], [1250, 4], [360, 3]]) + big(c, 975, g + 26, 1.18,
      shape('M1000 470C1024 440 1018 390 1006 340L1052 340C1040 390 1040 440 1074 470Q1040 462 1032 470Q1014 460 1000 470Z', p.trunk) + line('M1018 370Q980 340 940 336M1038 362Q1080 332 1122 332M1028 350L1030 290', p.trunk, 12) +
      crown([[1028, 252, 82, 46], [960, 282, 72, 48], [1100, 280, 70, 46], [915, 322, 52, 36], [1142, 320, 48, 36], [1030, 314, 82, 42]], 71, p.leaf, '#184442') +
      lantern(c, 930, 352, 1.2) + lantern(c, 1132, 362, 1.1) + lantern(c, 1085, 368, .8) +
      glow(c, 975, g - 12, 110, .9) + shape(`M934 ${g - 22}h84v36q-42 8 -84 0z`, wood) + shape(`M934 ${g - 22}q4 -38 20 -44h56q16 8 8 44q-6 -22 -16 -22h-52q-10 2 -16 22z`, '#6b4a38') + oval(976, g - 22, 42, 9, '#3a2a22') +
      crown([[956, g - 24, 9], [972, g - 29, 11], [991, g - 25, 9], [1003, g - 22, 6]].map(([x, y, r]) => [x, y, r, r]), 3, gold, p.light) + spark(966, g - 46, 9, p.light) + spark(1000, g - 38, 6, p.light) +
      line(`M955 ${g - 21}v34M997 ${g - 21}v34`, gold, 4) + circle(976, g - 4, 4.5, gold) +
      shape(`M1062 ${g + 22}c-22 -6 -20 -34 -4 -42v-10h-5v-5h20v5h-5v10c18 8 18 36 -6 42z`, p.blue) + line(`M1049 ${g + 2}q13 6 27 0`, gold, 3) +
      [[1024, 24], [1036, 26], [1030, 21], [916, 18], [928, 22]].map(([x, d]) => oval(x, g + d, 9, 4, gold)).join('') + sack(895, g + 8, .95, '#8c735c') + circle(895, g - 27, 7, gold) + traveller(850, g + 22, 1.5, p.ink))
  } },
  // A still lake with two peaks in it: the sun at noon, or the moon.
  character: { seed: 23, far: [[330, 40, 180]], near: () => [], noNear: true, draw(c) {
    const { p, v, far, mid } = c, top = 380, bottom = 494, sunX = 985
    const edge = x => bottom + 7 * Math.sin(x / 130 + 1) - 80 * Math.exp(-(((x - (v.x0 - 30)) / 130) ** 2))
    let water = `M${v.x0 - 60} ${top}H${v.x0 + v.w + 60}`
    for (let x = v.x0 + v.w + 60; x >= v.x0 - 60; x -= 12) water += `L${f(x)} ${f(edge(x))}`
    const k = c.wide ? 1.2 : 1, at = (x, y) => `${f(sunX + (x - 985) * k)} ${f(top + (y - top) * k)}`
    const peak = (pts, fill) => shape(`M${at(...pts[0])}C${at(...pts[1])} ${at(...pts[2])} ${at(...pts[3])}Q${at(...pts[4])} ${at(...pts[5])}C${at(...pts[6])} ${at(...pts[7])} ${at(...pts[8])}Z`, fill)
    const blue = c.day ? ['#8fb6cc', '#739db8'] : ['#2b5f62', '#1f4a4f'], snow = c.day ? '#fdfdfb' : '#cfe6de'
    const cap = (x, y) => shape(`M${at(x - 26, y + 34)}Q${at(x - 12, y + 14)} ${at(x - 6, y + 2)}Q${at(x, y - 3)} ${at(x + 7, y + 3)}Q${at(x + 16, y + 18)} ${at(x + 30, y + 36)}L${at(x + 14, y + 29)}L${at(x + 4, y + 40)}L${at(x - 6, y + 28)}L${at(x - 16, y + 38)}Z`, snow)
    const hills = peak([[720, top], [800, 350], [845, 260], [882, 236], [895, 226], [908, 238], [950, 290], [1000, 350], [1080, top]], blue[0]) + cap(895, 231) +
      peak([[900, top], [990, 355], [1035, 285], [1072, 262], [1085, 252], [1098, 264], [1135, 310], [1180, 355], [1260, top]], blue[1]) + cap(1085, 257)
    const shore = grove(c, () => top + 1, 31, c.day ? p.leaf2 : p.leaf, 40, [[742, 5], [1160, 5], [430, 3], [195, 2], [1330, 3]])
    const bank = line(`M${v.x0 - 60} ${top + 1}H${v.x0 + v.w + 60}`, c.day ? p.near : p.deep, 6)
    const r = random(5), sunY = top + 62
    return `<clipPath id="${c.id}-lake">${shape(water + 'Z', '#000')}</clipPath>` + hills + shape(water + 'Z', `url(#${c.id}-water)`) +
      `<g clip-path="url(#${c.id}-lake)"><g transform="translate(0 ${2 * top}) scale(1 -1)" opacity="${c.day ? .6 : .7}">${land(x => Math.min(mid(x), top), v, p.mid)}${hills}${shore}</g>` +
      glow(c, sunX, sunY, 80, .8) + circle(sunX, sunY, c.day ? 24 : 19, c.day ? '#ffe28c' : p.light) +
      [-9, 2, 12, 21].map((d, i) => line(`M${sunX - 30 + i * 3} ${sunY + d}h${60 - i * 6}`, p.water, 2.4, 'opacity=".85"')).join('') +
      Array.from({ length: 20 }, (_, i) => { const y = top + 12 + i * 5.2, x = v.x0 + r() * v.w; return line(`M${f(x)} ${f(y)}h${f(12 + r() * 38)}`, p.water2, 1.6, 'opacity=".7"') }).join('') + '</g>' +
      bank + shore + land(x => edge(x) + 2, v, p.near) + ribbon([[790, 560, 62], [830, 524, 36], [880, 503, 14]], p.trail) +
      [-1, 0, 1, 2, 3, 4, 5].map(i => line(`M${1125 + i * 9} ${f(edge(1140) + 14)}q${f(i - 2)} -20 ${f(i * 1.6 - 3)} ${-30 - (i % 3 + 3) % 3 * 9}`, p.leaf, 2.4) + (i % 2 ? oval(1125 + i * 10.6 - 3, edge(1140) - 16 - (i % 3) * 9, 3, 8, p.trunk) : '')).join('') +
      oval(866, 494, 30, 7, p.stone) + traveller(862, 491, 1.55, p.ink)
  } },
  // A river full of sunlight; by night a meadow of fireflies.
  glimmers: { seed: 29, far: [[760, 36, 140], [1200, 50, 150]], near: () => [], draw(c) {
    const { p, mid, near, v } = c, r = random(9), head = mid(1040) + 3
    if (c.day) {
      const river = [[860, 560, 350], [1010, 494, 240], [1055, 450, 150], [925, 418, 96], [912, 392, 58], [1012, 368, 30], [1042, head, 7]], P = way(river)
      return ribbon(river.map(([x, y, w]) => [x, y, w * 1.18]), '#e9dcae') + ribbon(river.map(([x, y, w]) => [x, y, w * 1.06]), p.deep, 'opacity=".7"') + ribbon(river, `url(#${c.id}-water)`) + glow(c, 990, 460, 150, .75) +
        P.filter((_, i) => i % 2 === 0).map(([x, y, w]) => { const n = x + (r() - .5) * w * .7; return line(`M${f(n - w * .07)} ${f(y)}h${f(w * .14)}`, r() > .4 ? '#fff' : '#ffe9a6', 1.6 + w / 90) }).join('') +
        [[975, 470, 16], [1048, 446, 12], [922, 500, 14], [948, 418, 10], [1052, 492, 11], [920, 392, 7], [1090, 470, 8], [1000, 368, 5]].map(([x, y, s]) => spark(x, y, s, '#fff')).join('') +
        grove(c, near, 14, p.deep, 50, [[705, 4], [1180, 4], [380, 3]]) + [[842, 454, 1], [1185, 494, 1.3], [780, 484, .8]].map(([x, y, s]) => oval(x, y, 20 * s, 11 * s, p.stone) + oval(x + 14 * s, y + 4 * s, 12 * s, 7 * s, p.stone2)).join('') + traveller(815, 470, 1.5, p.ink)
    }
    const flowers = Array.from({ length: 150 }, () => { const x = v.x0 + r() * v.w, y = near(x) + 8 + r() * r() * 90, h = 8 + r() * 16
      return line(`M${f(x)} ${f(y)}q${f(-2 + r() * 4)} ${f(-h * .6)} ${f(-6 + r() * 12)} ${f(-h)}M${f(x + 4)} ${f(y)}q1 ${f(-h * .4)} 6 ${f(-h * .6)}`, r() > .5 ? p.leaf2 : p.far, 1.8) + (r() > .72 ? circle(x, y - h - 2, 2.4, r() > .5 ? '#cfe6de' : p.light) : '') }).join('')
    const bloom = (x, y, h, lean) => line(`M${x} ${y}q${lean * .2} ${-h * .6} ${lean} ${-h}`, p.leaf2, 2.4) + glow(c, x + lean, y - h, 13, .55) + [0, 72, 144, 216, 288].map(a => circle(x + lean + 4.6 * Math.cos(a / 57.3), y - h + 3 * Math.sin(a / 57.3), 2.8, '#cfe6de')).join('') + circle(x + lean, y - h, 2.4, p.light)
    const tufts = [[800, 500], [850, 478], [985, 486], [1040, 505], [1105, 474], [1150, 500], [720, 488], [560, 505], [1260, 492], [330, 500]].map(([x, y], i) =>
      [-4, -3, -2, -1, 0, 1, 2, 3, 4].map(k => line(`M${x + k * 3} ${y + 14}q${k * 2} ${-22} ${k * 7} ${-38 + Math.abs(k) * 5}`, k % 2 ? p.leaf : p.leaf2, 2.6)).join('') +
      (i % 3 === 1 ? '' : bloom(x + 4, y + 8, 48 + i % 4 * 7, i % 2 ? 12 : -10))).join('')
    return ribbon([[870, 560, 80], [975, 495, 44], [1010, 455, 26], [940, 424, 16], [985, 398, 9], [1040, head, 4]], p.trail, 'opacity=".6"') +
      grove(c, x => mid(x) + 2, 14, p.near, 70, [[700, 4], [1185, 4], [380, 3]]) + glow(c, 985, 440, 230, .5) + flowers + tufts +
      fireflies(c, 41, 6, 850, 335, 270, 125, 1.9) + traveller(920, 498, 1.5, p.ink)
  } },
  // A broken bridge over a gap; by night roots and thorns in the mist.
  stumbles: { seed: 37, far: [[800, 75, 110], [1130, 95, 120]], near: () => [], draw(c) {
    const { p, near, v } = c
    if (c.day) {
      const deck = 410, shade = '#8b8274', face = '#d3ccbd'
      // One half of the arch, from its cliff to the break; `d` is 1 on the left and -1 on the right.
      const half = (x, d) => shape(`M${x} ${deck - 4}H${x + 92 * d}l${-9 * d} 9l${12 * d} 7l${-15 * d} 6l${4 * d} 8C${x + 46 * d} ${deck + 30} ${x + 14 * d} ${deck + 56} ${x + 6 * d} ${deck + 104}L${x} ${deck + 104}Z`, face) +
        line(`M${x + 84 * d} ${deck + 24}C${x + 44 * d} ${deck + 32} ${x + 16 * d} ${deck + 56} ${x + 7 * d} ${deck + 100}`, shade, 9) +
        [22, 44, 66].map(n => line(`M${x + n * d} ${deck + 8}l${-3 * d} 11`, shade, 2)).join('') + line(`M${x} ${deck - 3}H${x + 90 * d}`, '#f1ebdd', 7) +
        [6, 34, 62].map(n => line(`M${x + n * d} ${deck - 6}v-22`, p.trunk, 3.6)).join('') + line(`M${x + 4 * d} ${deck - 26}H${x + 64 * d}` + (d > 0 ? 'q18 3 20 24' : ''), p.trunk, 3.6)
      const cliff = (x, d) => shape(`M${x - 270 * d} 560C${x - 220 * d} ${deck + 96} ${x - 110 * d} ${deck - 6} ${x} ${deck - 4}L${x + 8 * d} ${deck + 40}L${x - 4 * d} ${deck + 62}L${x + 22 * d} ${deck + 100}L${x + 14 * d} 560Z`, p.stone) +
        shape(`M${x} ${deck - 4}L${x + 8 * d} ${deck + 40}L${x - 4 * d} ${deck + 62}L${x + 22 * d} ${deck + 100}L${x + 14 * d} 560H${x - 30 * d}L${x - 22 * d} ${deck + 80}L${x - 36 * d} ${deck + 40}Z`, p.stone2) +
        line(`M${x - 140 * d} ${deck + 66}q${40 * d} -10 ${70 * d} 0M${x - 110 * d} ${deck + 90}q${30 * d} -8 ${56 * d} 2`, p.stone2, 3)
      const block = [[962, 440, 12, 20], [998, 468, 8, -30], [974, 494, 6, 40]].map(([x, y, s, a]) => `<rect x="${x - s}" y="${y - s}" width="${s * 2}" height="${s * 1.6}" rx="3" fill="${face}" transform="rotate(${a} ${x} ${y})"/>`).join('')
      return grove(c, near, 18, p.deep, 42, [[660, 3], [1250, 3], [350, 3]]) + big(c, 975, 505, 1.15,
        shape(`M858 ${deck}H1092L1080 560H870Z`, `url(#${c.id}-gap)`) + ribbon([[950, 560, 30], [995, 514, 18], [968, 492, 10], [984, 480, 4]], p.water) +
        cliff(858, 1) + cliff(1092, -1) + half(852, 1) + half(1098, -1) + block +
        ribbon([[720, 548, 58], [770, 466, 30], [850, deck - 2, 18]], p.trail) + ribbon([[1100, deck - 2, 18], [1165, 405, 13], [1125, 382, 6]], p.trail) +
        [[770, 506, 15], [794, 512, 8], [1162, 454, 18], [1186, 462, 10], [1130, 505, 7]].map(([x, y, s]) => shape(`M${x - s} ${y + s * .5}l${s * .4} ${-s}l${s} ${-s * .2}l${s * .7} ${s * .8}l${-s * .2} ${s * .5}z`, p.stone2)).join('') +
        traveller(893, deck - 1, 1.5, p.ink))
    }
    // A root is thick at the trunk and thin far from it, with a little moonlight along its back.
    const taper = (pts, fill, dy = 0, more = '') => { const P = way(pts), L = [], R = []
      P.forEach(([x, y, w], i) => { const [ax, ay] = P[Math.max(0, i - 1)], [bx, by] = P[Math.min(P.length - 1, i + 1)], n = Math.hypot(bx - ax, by - ay) || 1, dx = -(by - ay) / n * w / 2, up = (bx - ax) / n * w / 2
        L.push(`${f(x + dx)} ${f(y + dy + up)}`); R.unshift(`${f(x - dx)} ${f(y + dy - up)}`) })
      return shape(`M${L.join('L')}L${R.join('L')}Z`, fill, more) }
    const root = pts => taper(pts, p.stone, -1.4, 'opacity=".8"') + taper(pts, p.gap, .6)
    // Where a root goes into the ground, earth lies over it.
    const earth = (x, y, w) => shape(`M${x - w} ${y + 8}C${x - w * .4} ${y - 6} ${x + w * .4} ${y - 6} ${x + w} ${y + 8}Z`, p.near)
    // A thorny cane: the thorns grow out of its sides, all along it.
    const cane = (pts, w) => { const P = way(pts.map(([x, y]) => [x, y, w]))
      return P.map(([x, y], i) => { if (i % 5 !== 2) return ''
        const [ax, ay] = P[i - 1], n = Math.hypot(x - ax, y - ay) || 1, tx = (x - ax) / n, ty = (y - ay) / n, side = i % 10 === 2 ? 1 : -1, k = 1 - i / P.length * .45
        return shape(`M${f(x - tx * 5)} ${f(y - ty * 5)}L${f(x + (-ty * side * 17 + tx * 7) * k)} ${f(y + (tx * side * 17 + ty * 7) * k)}L${f(x + tx * 5)} ${f(y + ty * 5)}Z`, p.gap) }).join('') +
        ribbon(pts.map(([x, y], i) => [x, y - 1.5, w * (1 - i / pts.length * .7)]), p.stone) + ribbon(pts.map(([x, y], i) => [x, y + 1, w * (1 - i / pts.length * .7)]), p.gap) }
    return grove(c, x => c.mid(x) + 6, 19, p.near, 66, [[690, 3], [1215, 4], [380, 3]]) +
      ribbon([[850, 560, 74], [930, 500, 40], [1000, 470, 24], [955, 430, 13], [1000, 395, 6]], p.trail) +
      mist(c, 830, 420, 320, 34, .7) + mist(c, 1190, 404, 280, 32, .6) + big(c, 1000, 505, 1.12,
      shape('M1096 506C1112 450 1092 420 1104 374Q1098 350 1070 334Q1040 328 1022 298Q1048 318 1076 316Q1064 290 1070 262Q1082 300 1102 324Q1112 290 1100 262Q1128 290 1124 330Q1140 300 1176 294Q1180 272 1196 260Q1192 292 1204 300Q1162 312 1140 352C1128 400 1144 456 1172 506Z', p.gap) +
      line('M1103 372C1094 420 1110 448 1100 500', p.stone, 3, 'opacity=".7"') +
      root([[1136, 430, 14], [1122, 478, 25], [1096, 497, 20], [1068, 500, 15], [1042, 511, 9]]) + root([[1022, 512, 8], [994, 490, 12], [964, 489, 9], [942, 508, 5]]) +
      earth(1038, 508, 22) + earth(1020, 509, 13) + earth(942, 505, 16) + root([[918, 508, 5], [898, 496, 5], [878, 508, 1]]) + earth(918, 507, 10) +
      root([[1136, 445, 14], [1124, 490, 24], [1096, 512, 18], [1062, 521, 13], [1016, 518, 7], [976, 530, 1]]) +
      root([[1132, 436, 14], [1148, 480, 25], [1170, 497, 20], [1198, 496, 13], [1226, 510, 8]]) + root([[1244, 510, 7], [1264, 495, 7], [1288, 508, 1]]) + earth(1224, 508, 18) + earth(1244, 509, 10) +
      cane([[790, 520], [800, 456], [845, 428], [888, 450], [896, 486], [874, 494]], 9) + cane([[760, 516], [790, 484], [830, 474], [856, 440], [848, 414]], 7) +
      cane([[1230, 516], [1224, 450], [1186, 414], [1146, 430], [1140, 466], [1160, 476]], 9)) +
      mist(c, 960, 520, 300, 24, .35) + traveller(c.wide ? 918 : 925, 462, 1.5, p.ink)
  } },
  // The top of the mountain; by night the oldest tree in the forest.
  wisdom: { seed: 43, far: [[420, 50, 200], [1260, 40, 150]], near: () => [], draw(c) {
    const { p, near, mid, v } = c
    if (c.day) {
      const x = 975, y = 240
      return big(c, x, 520, 1.12, shape(`M700 560C820 470 900 400 942 300Q955 262 ${x - 12} ${y + 4}Q${x} ${y - 4} ${x + 14} ${y + 3}C1040 300 1080 372 1260 560Z`, '#7f9fb4') +
        shape(`M${x} ${y - 1}Q${x + 8} ${y} ${x + 14} ${y + 3}C1040 300 1080 372 1260 560H1060C1050 450 1005 380 1012 330Q985 290 ${x} ${y - 1}Z`, '#6a8ba3') +
        shape(`M943 299Q956 262 ${x - 12} ${y + 4}Q${x} ${y - 4} ${x + 14} ${y + 3}Q1014 274 1032 310L1010 300L998 318L982 297L966 316L958 298Z`, '#fdfdfb') +
        land(x => Math.max(near(x), 452 - 30 * Math.exp(-(((x - 850) / 150) ** 2))), v, p.near) + grove(c, x => Math.max(near(x), 456), 25, p.deep, 46, [[720, 5], [1110, 5], [360, 3]]) +
        ribbon([[900, 560, 50], [1000, 494, 26], [925, 440, 17], [1008, 390, 12], [950, 340, 8], [990, 292, 6], [x - 2, y + 5, 3]], p.trail) +
        oval(x + 17, y + 6, 9, 4.5, p.stone2) + oval(x + 17, y, 6.5, 3.5, p.stone) + oval(x + 17, y - 5, 4, 2.6, p.stone2) + traveller(x - 5, y + 2, 1.2, p.ink))
    }
    return grove(c, x => mid(x) + 4, 27, p.near, 74, [[705, 4], [1200, 4], [370, 3]]) +
      ribbon([[790, 560, 70], [870, 505, 36], [952, 490, 20], [975, 468, 13]], p.trail, 'opacity=".7"') + big(c, 995, 505, 1.12, glow(c, 990, 380, 240, .3) +
      shape('M850 498C905 494 940 470 944 420C948 380 936 352 912 330L962 344Q968 312 958 290L992 330Q1006 310 1008 284Q1030 318 1026 342L1070 318C1046 354 1038 388 1044 424C1050 470 1084 492 1140 500Q1090 506 1062 494Q1060 510 1036 514Q1032 496 1010 490Q990 506 958 512Q960 494 946 488Q912 506 850 498Z', p.trunk) +
      line('M975 480C966 440 978 400 968 362M1012 478C1022 440 1008 410 1018 372M944 420Q930 385 905 368', p.stone2, 3.5) +
      crown([[1008, 250, 84, 46], [938, 282, 78, 52], [1078, 280, 76, 50], [882, 326, 52, 36], [1126, 322, 56, 38], [1000, 306, 92, 42]], 81, p.leaf, '#184442') +
      shape('M977 470Q974 418 996 414Q1016 420 1013 470Z', p.gap) + glow(c, 995, 452, 44, 1, 'class="flicker"') + shape('M983 470Q981 430 996 427Q1009 431 1007 470Z', p.light) +
      [[880, 358, 26], [926, 352, 46], [1078, 350, 36], [1120, 346, 22]].map(([x, y, d]) => line(`M${x} ${y}v${d}`, p.stone, 1) + lantern(c, x, y + d, .75)).join('') + traveller(930, 505, 1.55, p.ink))
  } },
}

let count = 0
// `open`: the place is the top of a longer world, so it has no road or fade of its own.
export function scene(id, world, width, height, open = false) {
  const place = PLACES[id], day = world === 'day', p = day ? DAY : NIGHT, uid = 's' + ++count
  const y0 = 520 - height, narrow = width < 600, tall = id === 'recap'
  // The window on the drawing: all of it on a wide screen, more and more around the motif on a narrow one.
  const x0 = width >= 1440 ? 720 - width / 2 : Math.round(Math.max(0, Math.min(1440 - width, 970 - width * (narrow ? .5 : .68))))
  const v = { x0, w: width, y0 }, s = place.seed
  const c = { id: uid, day, p, v, wide: width >= 1100, far: ridge(s, 342, 17, place.far), mid: ridge(s + 1, 390, 15), near: ridge(s + 2, 446, 13, place.near({ day })) }
  const r = random(s + 100)
  bare = open
  const lx = id === 'character' ? 985 : x0 + width * (narrow ? .84 : ['achievements', 'wisdom'].includes(id) && !day ? (narrow ? .9 : .87) : .8), ly = id === 'character' ? (narrow ? y0 + 175 : y0 + (width >= 1100 ? 108 : 100)) : y0 + (tall ? (narrow ? (open ? 250 : 180) : 130) : (narrow ? (['achievements', 'wisdom'].includes(id) && !day ? 110 : 160) : 105))
  const stop = (o, color, a = 1) => `<stop offset="${o}" stop-color="${color}" stop-opacity="${a}"/>`
  const grad = (name, stops, attrs = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${uid}-${name}" ${attrs}>${stops}</linearGradient>`
  const defs = `<defs>${grad('sky', stop(0, p.sky[0]) + stop(.42, p.sky[1]) + stop(1, p.sky[2]), `gradientUnits="userSpaceOnUse" x1="0" y1="${y0}" x2="0" y2="390"`)}
    ${grad('fade', stop(0, p.page, 0) + stop(1, p.page))}${grad('outfade', stop(0, '#fff') + stop(1, '#000'), 'gradientUnits="userSpaceOnUse" x1="0" y1="452" x2="0" y2="518"')}${grad('water', stop(0, p.water2) + stop(1, p.water))}${grad('gap', stop(0, p.gap) + stop(1, day ? '#24463d' : '#020b0c'))}
    <radialGradient id="${uid}-glow">${stop(0, p.light, .85)}${stop(.45, p.light, .28)}${stop(1, p.light, 0)}</radialGradient>
    <radialGradient id="${uid}-mist">${stop(0, p.mist, day ? .85 : .42)}${stop(.6, p.mist, day ? .45 : .2)}${stop(1, p.mist, 0)}</radialGradient></defs>`

  let sky = `<rect x="${x0}" y="${y0}" width="${width}" height="${height}" fill="url(#${uid}-sky)"/>`
  if (day) {
    sky += glow(c, lx, ly, 130, .95) + circle(lx, ly, narrow ? 24 : 34, p.light)
    const cloud = (x, y, k) => { const puffs = (dy, shrink, fill) => [[-34, 2, 32, 15], [2, -8, 33, 24], [34, 3, 30, 14]].map(([dx, cy, rx, ry]) => oval(x + dx * k, y + (cy + dy) * k, (rx - shrink) * k, (ry - shrink) * k, fill)).join('')
      return `<g class="drift" opacity=".85">${puffs(0, 0, '#d5e6f5')}${puffs(-3.5, 2.5, '#eef6fd')}${puffs(-6, 7, '#fff')}</g>` }
    sky += narrow ? cloud(x0 + width * .2, y0 + 185, .7) : cloud(x0 + width * .46, y0 + (tall ? 130 : 80), 1.1) + cloud(x0 + width * .93, y0 + (tall ? 230 : 175), .8) + cloud(x0 + width * .14, y0 + (tall ? 240 : 185), .65)
  } else {
    sky += Array.from({ length: Math.round(width / 16) }, () => { const x = x0 + r() * width, y = y0 + 8 + r() * r() * 250
      // No star behind the words.
      return y < y0 + 190 && x < x0 + (narrow ? width : Math.max(width * .5, 520)) ? '' : circle(x, y, .6 + r() * .9, p.ink, `opacity="${f(.25 + r() * .6)}"`) }).join('')
    const m = narrow ? 19 : 27
    sky += glow(c, lx, ly, m * 4, .55) + circle(lx, ly, m, p.light) + circle(lx - m * .3, ly - m * .2, m * .2, '#e6d98f') + circle(lx + m * .25, ly + m * .3, m * .28, '#e6d98f') + circle(lx + m * .35, ly - m * .35, m * .11, '#e6d98f')
  }
  let body = sky + land(c.far, v, p.far) + mist(c, x0 + width * .3, 372, width * .45 + 120, 28, day ? .9 : .7) + mist(c, x0 + width * .85, 356, 300, 24, day ? .8 : .6) +
    land(c.mid, v, p.mid) + mist(c, x0 + width * .62, 424, width * .4 + 120, 26, day ? .7 : .5) + (place.noNear ? '' : land(c.near, v, p.near)) + (open ? `<mask id="${uid}-out" maskUnits="userSpaceOnUse" x="${x0}" y="${y0}" width="${width}" height="${height}"><rect x="${x0}" y="${y0}" width="${width}" height="${height}" fill="url(#${uid}-outfade)"/></mask><g mask="url(#${uid}-out)">${place.draw(c)}</g>` : place.draw(c)) +
    (day ? '' : fireflies(c, s + 7, 12, x0 + 20, 300, width - 40, 170)) +
    (open ? '' : `<rect x="${x0}" y="494" width="${width}" height="27" fill="url(#${uid}-fade)"/>`)
  if (open && id === 'recap') body = body.replace(new RegExp(`<path [^>]*fill="${p.water}"[^>]*/>`, 'g'), '')
  if (open) body = body.replace(new RegExp(`<path [^>]*(fill="${p.trail}"|stroke-dasharray="1 16")[^>]*/>`, 'g'), '')
  bare = false
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${width} ${height}" preserveAspectRatio="xMidYMax slice" focusable="false">${defs}${body}</svg>`
}
