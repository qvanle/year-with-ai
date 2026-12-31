// The people under the hood: one function for each type, so that each can be changed alone. A person is drawn in a box of
// 200 x 200 with their own place behind them. `place` is the picture behind, `person` the figure and what they carry: the
// person alone must be recognisable as a black outline at 64 px.

const DAY = {
  sky: ['#cfe6fa', '#fdf0d2'], far: '#c9e3d2', mid: '#a9d3b8', near: '#82be9a', deep: '#5f9f80', leaf: '#3f7d66', stone: '#c3bcae', stone2: '#9d968b',
  snow: '#ffffff', water: '#62b1df', light: '#ffd466', sand: '#efd9a7', sand2: '#e0bd7f', wall: '#fff6dc', roof: '#c9736b', wood: '#6d5240', metal: '#d9a441', metal2: '#a97724',
  copper: '#c98257', copper2: '#8f5233', paper: '#fff6dc', red: '#b4534d', blue: '#4a63c9', green: '#4f8a6c', plum: '#76577e', ochre: '#c68c3e', teal: '#2f7d86', slate: '#3d4a55',
  mist: '#b7d2d0', mist2: '#93b4b6', ink: '#22333d', boot: '#2b2a2e', lit: '#fff0b0',
}
const NIGHT = {
  sky: ['#08191f', '#24555a'], far: '#1b504d', mid: '#153f40', near: '#0f3234', deep: '#0b2729', leaf: '#0a2325', stone: '#4a6b68', stone2: '#33504e',
  snow: '#b9d4cd', water: '#2d6568', light: '#f5e9a3', sand: '#3d5248', sand2: '#2c4039', wall: '#3a5c58', roof: '#5b4550', wood: '#4f3f36', metal: '#d6ab57', metal2: '#9a7636',
  copper: '#b87a55', copper2: '#7b4a33', paper: '#d9d2b8', red: '#8f4a4a', blue: '#4d61ab', green: '#3c7260', plum: '#66507a', ochre: '#9d7439', teal: '#2c6a72', slate: '#46586a',
  mist: '#cfe8e2', mist2: '#a3c8c3', ink: '#14252b', boot: '#10191c', lit: '#fbe79a',
}

const f = n => Math.round(n * 10) / 10
const shape = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`
const line = (d, stroke, width, more = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
const circle = (x, y, r, fill, more = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" ${more}/>`
const oval = (x, y, rx, ry, fill, more = '') => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" ${more}/>`
// Under the hood is mist: every face and hand has the same pale, unreal tone, so no one has a skin colour. Eyes are two
// small marks of ink, or closed as two arcs.
function face(c, x, y, r, dx = 0, closed = false) {
  const eye = ex => closed ? line(`M${f(ex - r * .16)} ${f(y)}q${f(r * .16)} ${f(r * .17)} ${f(r * .32)} 0`, c.ink, f(r * .11)) : circle(ex, y, r * .12, c.ink)
  return (c.day ? '' : circle(x, y, r * 1.5, c.mist, 'opacity=".16"')) +
    shape(`M${x - r} ${y - r * .15}C${x - r} ${y - r * 1.35} ${x + r} ${y - r * 1.35} ${x + r} ${y - r * .15}C${x + r} ${y + r * .7} ${x + r * .45} ${y + r * 1.1} ${x} ${y + r * 1.1}C${x - r * .45} ${y + r * 1.1} ${x - r} ${y + r * .7} ${x - r} ${y - r * .15}Z`, c.mist) +
    shape(`M${x + r * .3} ${y - r}C${x + r * 1.15} ${y - r * .6} ${x + r} ${y + r * .8} ${x + r * .1} ${y + r * 1.08}C${x + r * .72} ${y + r * .4} ${x + r * .75} ${y - r * .35} ${x + r * .3} ${y - r}Z`, c.mist2, 'opacity=".55"') +
    eye(x - r * .34 + dx) + eye(x + r * .34 + dx)
}
// A mitten hand; `a` turns the thumb.
const mitt = (c, x, y, r, a = 0) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${a})">${oval(0, 0, r, r * 1.2, c.mist)}${oval(-r * .9, -r * .1, r * .42, r * .62, c.mist, 'transform="rotate(-28)"')}</g>`
const sky = c => `<linearGradient id="${c.id}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.sky[0]}"/><stop offset="1" stop-color="${c.sky[1]}"/></linearGradient><rect width="200" height="200" fill="url(#${c.id}-sky)"/>` +
  (c.day ? circle(160, 40, 17, c.light) : circle(160, 40, 13, c.light) + [[24, 26], [52, 14], [90, 30], [122, 12], [182, 74], [34, 62], [140, 66]].map(([x, y]) => circle(x, y, 1, '#eaf4ee', 'opacity=".7"')).join(''))
const glow = (c, x, y, r, o = .55) => c.day ? '' : `<radialGradient id="${c.id}-g${x}"><stop offset="0" stop-color="${c.light}" stop-opacity="${o}"/><stop offset="1" stop-color="${c.light}" stop-opacity="0"/></radialGradient>` + circle(x, y, r, `url(#${c.id}-g${x})`)

// ---- Roadmakers: plan and deliver
const PEOPLE = {
  // The Pathfinder: at the mountain pass, mid-stride, a staff of ash taller than they are and the slate with the route.
  MCHR: {
    place: c => shape('M-4 150L46 62Q52 54 58 62L104 132L148 76Q154 68 160 76L204 140V204H-4Z', c.mid) + shape('M34 83L46 62Q52 54 58 62L73 85L64 80L57 90L50 79L42 88Z', c.snow) + shape('M139 88L148 76Q154 68 160 76L172 95L163 91L156 100L150 90Z', c.snow) +
      shape('M-4 160Q50 138 104 150T204 150V204H-4Z', c.near) + line('M112 204Q132 176 104 160T104 134', c.sand, 7) +
      [[22, 178], [176, 170]].map(([x, y]) => oval(x, y, 9, 5, c.stone2) + oval(x, y - 7, 7, 4, c.stone) + oval(x, y - 13, 4.5, 3, c.stone2)).join(''),
    person: c => line('M93 133L70 176M104 133L125 148L132 178', c.boot, 10) + line('M70 176h-9M132 178h11', c.boot, 8) +
      // a short travelling coat, leaning into the way
      shape('M94 76Q108 70 116 80Q120 96 116 116Q122 130 128 142Q108 150 76 142Q84 122 88 104Q86 86 94 76Z', c.green) + line('M96 112Q108 116 118 110', c.wood, 4.5) +
      shape('M92 82Q66 90 56 112Q76 104 90 106Z', c.teal) +
      // staff arm, far forward
      line('M112 86Q130 96 142 92', c.green, 10) + line('M146 40L139 178', c.wood, 6) + mitt(c, 143, 92, 5.5) + circle(146, 40, 5, c.wood) +
      // the other arm holds the slate out
      line('M96 86Q84 104 76 108', c.green, 10) + `<g transform="rotate(-10 62 112)"><rect x="46" y="98" width="31" height="25" rx="3" fill="${c.wood}"/><rect x="49" y="101" width="25" height="19" rx="1.5" fill="${c.slate}"/>${line('M52 116L58 108L64 112L70 104', c.paper, 2)}${circle(70, 104, 2, c.paper)}</g>` + mitt(c, 76, 110, 5) +
      face(c, 110, 62, 13, 2) + shape('M96 72Q110 82 123 74L126 84Q108 92 94 82Z', c.ochre) +
      // a flat hat with a wide straight brim and a tail of ribbon
      shape('M84 54Q110 46 140 53Q141 58 132 58Q110 54 90 60Q83 60 84 54Z', c.ochre) + shape('M97 51Q98 36 111 36Q123 37 124 50Q110 46 97 51Z', c.ochre) + line('M98 49Q110 45 123 48', c.red, 3.5) + line('M90 57Q80 66 70 66', c.red, 3),
  },
  // The Quartermaster: among seven camps on the high pass, square on their feet, a red book under one arm and the ring of keys held out.
  MCHB: {
    place: c => shape('M-4 120Q40 66 96 96Q140 46 204 92V204H-4Z', c.far) + shape('M-4 148Q60 118 120 132T204 122V204H-4Z', c.mid) +
      [[20, 128, 1], [42, 115, .8], [61, 110, .65], [146, 112, .65], [163, 107, .75], [182, 112, .9], [172, 136, 1.1]].map(([x, y, s]) => shape(`M${f(x - 12 * s)} ${y}L${x} ${f(y - 17 * s)}L${f(x + 12 * s)} ${y}Z`, c.wall) + shape(`M${f(x - 3.5 * s)} ${y}L${x} ${f(y - 9 * s)}L${f(x + 3.5 * s)} ${y}Z`, c.lit) + glow(c, x, y - 5, 15 * s, .5)).join('') +
      shape('M-4 168Q100 150 204 166V204H-4Z', c.near),
    person: c => line('M84 160L80 180M112 160L118 180', c.boot, 13) + line('M80 181h-8M118 181h9', c.boot, 8) +
      // a thick quilted coat with a standing collar and a belt
      shape('M76 88Q98 76 120 88Q137 110 134 140L138 164Q100 176 62 164L64 140Q60 110 76 88Z', c.plum) + line('M70 112Q98 124 130 112M66 130Q98 142 133 130M66 150Q100 161 134 150', c.ochre, 2, 'opacity=".75"') + line('M98 92V168M80 100L76 164M118 100L123 164', c.ochre, 1.5, 'opacity=".5"') + line('M65 140Q98 152 133 140', c.wood, 7) + `<rect x="91" y="139" width="14" height="13" rx="3" fill="${c.metal}"/>` +
      // the red book, clamped under one arm
      `<g transform="rotate(14 62 118)"><rect x="47" y="100" width="24" height="33" rx="3" fill="${c.red}"/><rect x="51" y="100" width="2.5" height="33" fill="${c.metal}"/><rect x="69" y="103" width="4" height="27" rx="1" fill="${c.paper}"/></g>` + line('M80 94Q56 104 58 122Q62 132 74 126', c.plum, 12) + mitt(c, 74, 125, 6) +
      // the other arm out, the great ring of keys hanging from the hand
      line('M116 94Q138 104 150 92', c.plum, 12) + circle(157, 118, 22, 'none', `stroke="${c.metal}" stroke-width="6.5"`) +
      [[143, 136, 24], [158, 142, 2], [173, 133, -28]].map(([x, y, a]) => `<g transform="rotate(${a} ${x} ${y})">${line(`M${x} ${y}v25M${x} ${y + 19}h9M${x} ${y + 25}h6`, c.metal2, 5)}${circle(x, y, 5.5, c.metal)}</g>`).join('') + mitt(c, 153, 94, 7, -30) +
      face(c, 98, 68, 15) + shape('M80 82Q98 96 117 82L120 93Q98 106 78 93Z', c.ochre) +
      // a wool cap with a rolled brim, and a pencil behind the ear
      shape('M81 58Q80 36 99 35Q119 36 117 58Z', c.red) + line('M81 57Q99 50 117 57', c.ochre, 8) + line('M92 40Q90 46 90 51M106 40Q108 46 108 51', c.ochre, 1.5) +
      line('M112 74L128 52', c.metal, 4.5) + line('M128 52l3 -4', c.ink, 3) +
      '',
  },
  // The Bridge Builder: above the gorge, tall in a straight robe, holding the arch on its copper plate high over the head.
  MFHR: {
    place: c => shape('M-4 88Q20 80 46 92L60 204H-4Z', c.mid) + shape('M204 82Q178 76 152 90L140 204H204Z', c.mid) + shape('M-4 110Q22 100 42 112L54 204H-4Z', c.deep) + shape('M204 106Q180 98 158 112L146 204H204Z', c.deep) +
      line('M76 204Q94 176 90 150T108 118', c.water, 9, 'opacity=".8"') + line('M38 114H162', c.stone2, 7) + line('M44 116Q100 182 156 116', c.stone, 6) + [70, 100, 130].map(x => line(`M${x} 117v${x === 100 ? 32 : 22}`, c.stone, 3.5)).join(''),
    person: c => shape('M88 92Q100 86 112 92L126 182Q100 190 74 182Z', c.blue) + line('M100 108V184', c.paper, 2.5) + line('M84 126Q100 132 116 126', c.ochre, 5) + line('M85 184h-9M115 184h9', c.boot, 8) +
      // both arms raised
      line('M92 96Q64 88 60 62', c.blue, 10) + line('M108 96Q136 88 140 62', c.blue, 10) +
      // the plate of copper with the whole arch scratched into it
      `<rect x="48" y="20" width="104" height="42" rx="4" fill="${c.copper}" stroke="${c.copper2}" stroke-width="3"/>` + line('M58 54Q100 8 142 54M56 40H144M76 40v4M100 31v9M124 40v4', c.paper, 2.5) + mitt(c, 60, 62, 6) + mitt(c, 140, 62, 6) +
      face(c, 100, 79, 12.5) + shape('M88 90Q100 99 112 90L114 97Q100 106 86 97Z', c.paper) +
      // cropped hair under a leather band that holds a brass measuring glass
      shape('M86 77Q85 62 100 62Q117 63 114 78Q108 70 100 70Q92 70 86 77Z', c.wood) + line('M86 72Q100 65 115 72', c.ochre, 4) + circle(116, 72, 7, c.paper, `stroke="${c.metal}" stroke-width="3"`),
  },
  // The Caravan Leader: standing on the high dune above the desert town, the bronze bell raised, a long striped blanket
  // over the shoulders and a wide travelling hat with its sand veil thrown back.
  MFHB: {
    place: c => shape('M-4 116Q40 96 90 112T204 102V204H-4Z', c.sand) + [[20, 108, 16, 20], [40, 104, 12, 14], [56, 110, 14, 24], [148, 104, 18, 18], [174, 102, 13, 28]].map(([x, y, w, h]) => `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h + 8}" fill="${c.wall}"/>` + shape(`M${x - w / 2} ${y - h}Q${x} ${y - h - w} ${x + w / 2} ${y - h}Z`, c.roof) + `<rect x="${x - 2}" y="${y - h + 6}" width="4" height="6" fill="${c.lit}"/>`).join('') +
      shape('M-4 142Q30 126 78 138Q130 152 204 128V204H-4Z', c.sand2) +
      [[20, 142, 1], [46, 148, .8], [178, 138, .9]].map(([x, y, k]) => shape(`M${f(x - 11 * k)} ${y}v${f(-6 * k)}C${f(x - 11 * k)} ${f(y - 19 * k)} ${f(x + 11 * k)} ${f(y - 19 * k)} ${f(x + 11 * k)} ${f(y - 6 * k)}V${y}Z`, c.paper) + `<rect x="${f(x - 13 * k)}" y="${y}" width="${f(26 * k)}" height="${f(3.5 * k)}" fill="${c.wood}"/>` + circle(x - 7 * k, y + 6 * k, 4 * k, c.wood) + circle(x + 7 * k, y + 6 * k, 4 * k, c.wood)).join('') +
      shape('M44 204Q66 170 104 176Q150 182 176 204Z', c.sand) + shape('M-4 190Q30 176 56 196L60 204H-4Z', c.sand),
    person: c => line('M86 150L78 177M106 150L118 177', c.boot, 11) + line('M78 178h-9M118 178h10', c.boot, 8) +
      // the sand veil, thrown back and lifted by the wind
      shape('M80 52Q50 56 28 84Q42 80 50 88Q40 96 38 108Q60 88 84 72Z', c.paper) +
      shape('M80 90Q96 82 112 90L118 158Q96 166 74 158Z', c.copper2) +
      // the blanket: long, striped, one end trailing
      shape('M82 86Q62 92 56 120L42 170L66 166L78 120L88 92Z', c.teal) + line('M52 140l20 5M48 152l21 5M56 126l20 5', c.ochre, 4) + shape('M108 88Q126 94 126 112L130 164L110 168L104 96Z', c.teal) + line('M108 132h19M109 144h19M110 156h19', c.ochre, 4) +
      line('M84 100Q68 118 70 132', c.copper2, 10) + mitt(c, 70, 135, 6.5, 20) + `<g transform="rotate(-24 70 135)"><rect x="56" y="130" width="20" height="10" rx="2" fill="${c.metal2}"/><rect x="74" y="128" width="18" height="14" rx="3" fill="${c.metal}"/></g>` +
      // the great bell, raised high
      line('M110 96Q138 96 148 74', c.copper2, 11) + line('M151 70v-14', c.wood, 7) + shape('M132 56Q134 20 151 20Q168 20 170 56L178 65H124Z', c.metal) + line('M131 54H171', c.metal2, 4) + circle(151, 70, 6, c.metal2) + line('M178 28q8 8 8 19M124 28q-8 8-8 19', c.metal, 3) + mitt(c, 149, 72, 7, -30) +
      face(c, 95, 68, 13) + shape('M81 80Q95 92 110 80L113 90Q95 102 78 90Z', c.ochre) +
      // the wide travelling hat
      shape('M62 58Q94 46 130 54Q130 62 120 61Q95 55 72 64Q62 66 62 58Z', c.wood) + shape('M80 54Q80 38 95 37Q111 38 112 52Q96 47 80 54Z', c.wood) + line('M81 52Q95 47 111 50', c.red, 4),
  },
}

let drawn = 0
/** The portrait of a type as an SVG of 200 x 200. `alone` leaves out the place: the outline test. */
export function emblem(code, world = 'day', alone = false) {
  const one = PEOPLE[code]
  if (!one) return ''
  const day = world === 'day', c = { ...(day ? DAY : NIGHT), day, id: `p${++drawn}` }
  const behind = alone ? '' : sky(c) + one.place(c), shadow = alone ? '' : oval(100, 182, 58, 7, c.leaf, 'opacity=".35"')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">${behind}${shadow}${glow(c, 101, 100, 90, .16)}${one.person(c)}</svg>`
}
export const DRAWN = Object.keys(PEOPLE)
