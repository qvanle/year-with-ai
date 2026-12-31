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
  // ---- Wanderers: start and wonder
  // The Riddle Solver: at the stone door, seen half from the side, one arm reaching high to chalk on it.
  PCWR: {
    place: c => shape('M-4 146Q60 130 110 140T204 132V204H-4Z', c.mid) + shape('M96 172V58Q96 12 146 12T196 58V172Z', c.stone2) + shape('M108 172V62Q108 26 146 26T184 62V172Z', c.stone) + line('M146 28V170', c.stone2, 2.5) + line('M160 58q14 -2 10 12q-3 9 -14 6q-8 -4 -2 -11', c.snow, 2.5) + line('M158 96h16M160 108l12 12', c.snow, 2.5) + shape('M-4 170Q100 160 204 172V204H-4Z', c.near),
    person: c => line('M70 146L58 178M86 146L100 176', c.boot, 11) + line('M58 179h-10M100 177h11', c.boot, 8) +
      // a short patched tunic and a satchel
      shape('M64 92Q82 80 98 90L104 154Q78 164 54 152Z', c.ochre) + `<rect x="62" y="122" width="14" height="13" rx="2" fill="${c.plum}" transform="rotate(8 69 128)"/>` + line('M62 92L106 138', c.wood, 4) + `<rect x="92" y="130" width="28" height="24" rx="6" fill="${c.wood}"/>` +
      // the chalk arm, high
      line('M92 96Q122 84 134 50', c.ochre, 11) + mitt(c, 135, 48, 7, 20) + line('M139 44L150 30', c.snow, 7) + circle(155, 24, 2, c.snow) + circle(160, 34, 1.5, c.snow) +
      line('M68 98Q46 110 52 130', c.ochre, 11) + mitt(c, 54, 132, 7, 20) +
      face(c, 82, 68, 13.5, 3) + shape('M66 82Q82 96 98 80L102 92Q84 106 64 92Z', c.teal) + shape('M64 88Q40 90 30 108Q48 100 66 100Z', c.teal) +
      // a shock of spiky hair
      shape('M66 66L56 48L71 52L68 32L82 45L90 26L93 46L108 34L101 54L114 56L97 64Q92 52 80 53Q70 54 66 66Z', c.wood),
  },
  // The Herbalist: in the wet fields, bent over, a great basket of leaves on the back.
  PCWB: {
    place: c => shape('M-4 118Q50 100 110 114T204 104V204H-4Z', c.mid) + shape('M-4 146Q100 132 204 148V204H-4Z', c.near) + [[30, 156, 30], [160, 160, 34], [100, 188, 46]].map(([x, y, w]) => oval(x, y, w, 7, c.water, 'opacity=".75"')).join('') + [[14, 140], [44, 134], [170, 138], [188, 150], [150, 186], [30, 182]].map(([x, y]) => line(`M${x} ${y}q-3 -10 -9 -14M${x} ${y}v-18M${x} ${y}q3 -10 9 -13`, c.leaf, 2.5) + circle(x, y - 20, 3, c.wall)).join(''),
    person: c => line('M100 138L90 178M118 136L134 176', c.boot, 11) + line('M90 179h-11M134 177h10', c.boot, 8) +
      // the basket on the back, spilling leaves
      [[122, 44, -30], [142, 34, 0], [162, 42, 30], [134, 50, -60], [170, 58, 60], [152, 52, 10]].map(([x, y, a]) => `<g transform="rotate(${a} ${x} ${y})">${oval(x, y, 8, 18, c.green)}${line(`M${x} ${y - 12}v26`, c.leaf, 1.5)}</g>`).join('') +
      shape('M114 58H178L166 120Q146 128 124 120Z', c.sand2) + line('M118 74H175M121 90H172M123 106H169M132 60L138 122M160 60L154 122', c.wood, 2.5) + line('M113 59H179', c.wood, 7) +
      // the back bent low
      shape('M62 102Q92 72 128 92Q142 116 128 144Q108 152 92 140Q82 122 64 122Z', c.green) + line('M110 86Q102 110 112 142', c.wood, 6) +
      line('M78 112Q52 132 46 158', c.green, 11) + mitt(c, 45, 161, 7.5, 20) + line('M44 168q-2 10 -10 14M46 168q2 10 8 13', c.leaf, 3) + oval(34, 182, 5, 9, c.green, 'transform="rotate(40 34 182)"') +
      face(c, 58, 90, 13, -3) + shape('M66 102Q76 112 88 102L86 116Q74 122 62 110Z', c.ochre) +
      // a soft wide hat with a drooping brim and a sprig
      shape('M32 86Q36 58 62 62Q86 66 86 92Q72 80 58 80Q44 78 32 86Z', c.sand) + line('M38 76Q60 66 82 82', c.ochre, 4) + line('M76 68q8 -14 18 -14', c.leaf, 2.5) + oval(94, 52, 7, 4, c.green, 'transform="rotate(-25 94 52)"'),
  },
  // The Deep Diver: sitting on the jetty at the green lake, legs hanging, a pearl held up and a breathing reed in the other hand.
  PFWR: {
    place: c => shape('M-4 96Q40 66 90 90T204 80V204H-4Z', c.mid) + shape('M-4 112H204V204H-4Z', c.day ? '#57b59c' : '#1f5f58') + line('M16 132h30M150 128h36M22 190h34M128 186h24', c.snow, 2, 'opacity=".55"') + [[10, 112], [20, 116], [182, 108], [192, 114]].map(([x, y]) => line(`M${x} ${y}v-30`, c.leaf, 3) + oval(x, y - 34, 3.5, 9, c.wood)).join(''),
    shadow: false,
    person: c => // the jetty
      `<rect x="70" y="140" width="138" height="13" rx="3" fill="${c.wood}"/>` + line('M130 152v44M176 152v44', c.wood, 9) +
      line('M108 136Q76 134 74 158L72 180M122 138Q94 140 92 162L94 184', c.slate, 12) + oval(69, 186, 8, 5, c.boot) + oval(94, 190, 8, 5, c.boot) +
      shape('M100 82Q118 74 132 84Q140 112 136 140Q118 148 100 140Q94 112 100 82Z', c.teal) + line('M99 122Q118 130 138 122', c.boot, 6) + line('M116 84v34', c.paper, 2) +
      // the pearl, raised and shining
      line('M104 92Q74 90 62 66', c.teal, 11) + mitt(c, 61, 68, 7.5, 40) + glow(c, 58, 46, 40, .9) + (c.day ? circle(58, 46, 22, c.lit, 'opacity=".55"') : '') + circle(58, 46, 14, c.snow) + circle(53, 41, 4.5, '#ffffff') +
      // the reed
      line('M128 94Q152 108 156 126', c.teal, 11) + line('M160 140L170 46', c.green, 7) + line('M165 96h6M168 70h6', c.leaf, 3) + mitt(c, 156, 128, 7.5, -90) +
      face(c, 116, 62, 13.5, -2) + shape('M100 76Q116 90 132 76L134 86Q116 98 98 86Z', c.blue) +
      // wet hair slicked back, round goggles pushed up
      shape('M101 60Q98 40 118 40Q138 42 134 64Q138 74 148 78Q132 82 128 58Q116 48 101 60Z', c.boot) + line('M101 52Q117 44 133 52', c.metal, 4) + circle(108, 49, 6.5, c.water, `stroke="${c.metal}" stroke-width="2.5"`) + circle(125, 49, 6.5, c.water, `stroke="${c.metal}" stroke-width="2.5"`),
  },
  // The Cloud Chaser: running through the barley in the wind, the red kite high on its string.
  PFWB: {
    place: c => [[40, 40, 22], [62, 36, 15], [122, 88, 18]].map(([x, y, r]) => oval(x, y, r, r * .55, c.day ? '#ffffff' : '#2d5d5c', 'opacity=".85"')).join('') + shape('M-4 138Q50 120 110 134T204 122V204H-4Z', c.sand2) + shape('M-4 164Q100 146 204 166V204H-4Z', c.sand) + Array.from({ length: 24 }, (_, i) => { const x = 4 + i * 8.6, y = 168 + (i * 7) % 26; return line(`M${x} ${y + 20}q2 -16 12 -28`, c.ochre, 2) + oval(x + 14, y - 11, 2.5, 7, c.ochre, `transform="rotate(38 ${x + 14} ${y - 11})"`) }).join(''),
    shadow: false,
    person: c => // the kite and its string
      line('M106 66Q134 80 156 56', c.paper, 1.8) + shape('M164 6L192 34L160 66L140 30Z', c.red) + line('M164 6L160 66M140 30L192 34', c.paper, 2.5) + line('M160 66q-6 14 6 22t-2 24', c.red, 2) + [[165, 82, 30], [166, 100, -30]].map(([x, y, a]) => shape(`M${x - 7} ${y - 4}L${x} ${y}L${x + 7} ${y - 4}V${y + 4}L${x} ${y}L${x - 7} ${y + 4}Z`, c.ochre, `transform="rotate(${a} ${x} ${y})"`)).join('') +
      // running: one leg out in front, one kicked up behind
      line('M84 136L112 150L114 176M76 136L54 154L30 144', c.boot, 11) + line('M114 177h11M30 144l-5 -9', c.boot, 8) +
      shape('M70 90Q86 80 98 92L96 138Q80 146 66 136Z', c.blue) + shape('M68 116L40 136L68 134Z', c.blue) +
      line('M92 94Q114 92 106 68', c.blue, 10) + mitt(c, 106, 66, 7, -30) + line('M74 98Q54 112 40 104', c.blue, 10) + mitt(c, 38, 103, 6.5, 90) +
      face(c, 86, 66, 13, 3) + shape('M72 78Q86 90 100 78L102 88Q86 100 70 88Z', c.ochre) + shape('M74 82Q46 76 20 90Q40 90 46 98Q58 86 78 92Z', c.ochre) +
      // long hair streaming
      shape('M99 58Q94 42 78 46Q52 46 26 62Q48 58 52 66Q38 72 36 80Q58 68 72 72Q72 56 86 54Q94 54 99 58Z', c.plum),
  },
  // ---- Skywatchers: plan and wonder
  // The Lorekeeper: at the ruined abbey by the marsh, on one knee, a lantern held up over the road unrolled on the ground.
  MCWR: {
    place: c => shape('M-4 140Q50 126 100 136T204 130V204H-4Z', c.mid) + [[14, 46, 22], [44, 62, 18], [150, 58, 20], [178, 40, 24]].map(([x, h, w]) => shape(`M${x} 140v${-h}Q${x + w / 2} ${140 - h - w} ${x + w} ${140 - h}V140Z`, c.stone) + shape(`M${x + w * .28} ${140 - h + 18}v-10a${w * .22} ${w * .22} 0 0 1 ${w * .44} 0v10Z`, c.deep)).join('') + line('M62 80Q100 40 130 84', c.stone2, 8) +
      shape('M-4 150Q100 136 204 154V204H-4Z', c.water) + line('M14 164h26M146 172h34M30 192h22', c.snow, 2, 'opacity=".6"') + shape('M20 204Q60 164 120 172Q170 176 190 204Z', c.near) + [[18, 168], [28, 174], [180, 166], [170, 176]].map(([x, y]) => line(`M${x} ${y}v-22`, c.leaf, 2.5) + oval(x, y - 24, 3, 7, c.wood)).join(''),
    person: c => line('M84 142L112 152L116 176M92 146L68 174L44 176', c.boot, 12) + line('M116 178h12M44 178h-6', c.boot, 8) +
      shape('M80 84Q98 74 112 86L118 150Q96 160 66 150Q70 110 80 84Z', c.blue) + [104, 118, 132].map(y => circle(98, y, 3, c.metal)).join('') + shape('M76 86Q96 100 116 86L124 108Q112 100 98 108Q82 100 68 110Z', c.plum) +
      // the lantern arm, raised
      line('M108 98Q134 96 146 68', c.blue, 11) + mitt(c, 147, 66, 7, -20) + line('M147 60q0 -10 9 -10t9 10v6', c.metal2, 3) + glow(c, 165, 82, 34, .9) + shape('M153 66h24l4 8v24q-16 8 -32 0v-24Z', c.metal) + `<rect x="156" y="76" width="18" height="20" rx="3" fill="${c.lit}"/>` + line('M165 76v20', c.metal2, 2.5) +
      // the road unrolled from the other hand
      line('M82 100Q62 116 66 132', c.blue, 11) + shape('M60 134Q76 138 74 148Q66 168 90 176Q120 182 150 178L152 192Q108 198 74 188Q42 176 58 148Z', c.paper) + line('M66 144Q58 170 88 182Q116 190 142 185', c.copper, 2.5, 'stroke-dasharray="5 5"') + `<rect x="148" y="174" width="9" height="22" rx="4.5" fill="${c.wood}"/><rect x="57" y="128" width="20" height="9" rx="4.5" fill="${c.wood}"/>` + mitt(c, 68, 134, 7, 40) +
      face(c, 96, 64, 13.5, -1, true) +
      // a soft round cap with two long flaps
      shape('M79 62Q76 38 97 37Q118 38 115 62Q106 50 97 50Q87 50 79 62Z', c.ochre) + shape('M80 56Q72 72 76 88Q84 84 84 62ZM114 56Q122 72 118 88Q110 84 110 62Z', c.ochre) + circle(97, 36, 4.5, c.red),
  },
  // The Mapmaker: outside the crossroads inn, the chart held wide between both hands, the brass compass hanging from the belt.
  MCWB: {
    place: c => shape('M-4 130Q60 112 120 126T204 120V204H-4Z', c.mid) + `<rect x="128" y="70" width="62" height="62" fill="${c.wall}"/>` + shape('M120 74L159 40L198 74Z', c.roof) + [[138, 84], [166, 84], [166, 108]].map(([x, y]) => `<rect x="${x}" y="${y}" width="14" height="14" rx="2" fill="${c.lit}"/>`).join('') + `<rect x="138" y="108" width="14" height="24" rx="7" fill="${c.wood}"/>` + glow(c, 156, 96, 46, .4) +
      line('M30 148V66', c.wood, 6) + shape('M30 70h32l7 7l-7 7h-32Z', c.sand2) + shape('M30 90H2l-7 7l7 7h28Z', c.sand2) + shape('M-4 156Q100 140 204 158V204H-4Z', c.near) + line('M20 204Q90 164 204 180M96 204Q100 168 40 150', c.sand, 8),
    person: c => line('M90 154L84 178M110 154L118 178', c.boot, 11) + line('M84 179h-9M118 179h10', c.boot, 8) +
      shape('M84 82Q100 74 116 82L122 160Q100 168 78 160Z', c.teal) + line('M80 124Q100 130 120 124', c.wood, 6) +
      // both arms spread to hold the chart wide
      line('M88 90Q56 92 42 112', c.teal, 11) + line('M112 90Q144 92 158 112', c.teal, 11) +
      shape('M38 104Q70 114 100 104T162 104L166 140Q132 132 100 142T34 140Z', c.paper) + line('M50 128Q66 112 82 126T120 120Q136 112 150 126', c.copper, 2.5, 'stroke-dasharray="4 4"') + line('M58 116l6 7m0 -7l-6 7', c.red, 3) + circle(126, 116, 5, 'none', `stroke="${c.water}" stroke-width="2.5"`) + line('M36 104L32 140M164 104L168 140', c.wood, 7) + mitt(c, 36, 122, 7.5, 60) + mitt(c, 164, 122, 7.5, -110) +
      // the brass compass on its cord
      line('M100 130V150', c.metal2, 2.5) + circle(100, 164, 15, c.metal) + circle(100, 164, 10.5, c.paper) + shape('M100 154l4 10h-8Z', c.red) + shape('M100 174l-4 -10h8Z', c.slate) + circle(100, 149, 3.5, 'none', `stroke="${c.metal}" stroke-width="2.5"`) +
      face(c, 100, 62, 13.5) + circle(95.4, 61, 5.5, 'none', `stroke="${c.metal}" stroke-width="2"`) + circle(104.6, 61, 5.5, 'none', `stroke="${c.metal}" stroke-width="2"`) + shape('M84 76Q100 88 116 76L118 86Q100 98 82 86Z', c.paper) +
      // a wide eyeshade over a high tuft of hair
      shape('M86 52Q84 34 100 38Q102 26 112 30Q122 36 115 54Q108 44 98 46Q90 46 86 52Z', c.wood) + shape('M82 53Q100 42 118 53L130 58Q100 50 70 58Z', c.green),
  },
  // The Star Reader: standing in a small boat at night sea, the face turned up, the astrolabe hanging from a raised hand.
  MFWR: {
    place: c => shape('M-4 130H204V204H-4Z', c.water) + (c.day ? '' : circle(70, 48, 2.5, c.light) + circle(104, 30, 2, c.light) + line('M70 48L104 30L128 56', c.light, 1, 'opacity=".5"')) + shape('M-4 130Q30 112 60 130Z', c.far) + line('M12 146h30M150 140h36M20 184h26M160 192h30', c.snow, 2, 'opacity=".55"'),
    shadow: false,
    person: c => line('M92 148L88 170M108 148L114 170', c.boot, 11) +
      // a long coat that flares at the foot
      shape('M86 80Q100 72 114 80Q118 110 130 166Q100 174 70 166Q82 110 86 80Z', c.slate) + line('M100 84V170', c.metal, 2) + shape('M84 82Q100 96 116 82L118 74Q100 84 82 74Z', c.red) +
      line('M90 92Q70 112 74 128', c.slate, 11) + mitt(c, 75, 130, 7) +
      // the astrolabe, hung high from the other hand
      line('M110 92Q138 88 146 52', c.slate, 11) + mitt(c, 147, 50, 7, -20) + line('M148 56V68', c.metal2, 2.5) + circle(148, 94, 26, c.metal) + circle(148, 94, 19, c.paper) + circle(148, 94, 19, 'none', `stroke="${c.metal2}" stroke-width="2"`) + circle(153, 90, 10, 'none', `stroke="${c.metal2}" stroke-width="2.5"`) + line('M130 104L166 84M148 75v38', c.metal2, 3) + circle(148, 94, 3.5, c.wood) +
      // the boat they stand in
      shape('M26 154Q46 162 100 162T174 150Q166 186 134 192H62Q34 182 26 154Z', c.wood) + line('M30 158Q100 172 172 154', c.ochre, 4) + line('M46 174Q100 184 156 172', c.boot, 2, 'opacity=".5"') + line('M20 194q20 -8 40 0t40 0t40 0t40 0', c.snow, 3, 'opacity=".7"') +
      face(c, 101, 60, 13, 2) +
      // a tall soft knit cap that falls to one side, with a bobble
      shape('M87 54Q88 34 106 34Q124 34 136 52Q122 48 116 54Q102 46 87 54Z', c.blue) + line('M87 53Q101 46 115 53', c.paper, 6) + circle(137, 55, 6, c.paper),
  },
  // The Navigator: in the lamp room, the great lighthouse lamp held in both arms.
  MFWB: {
    place: c => shape('M-4 128H204V204H-4Z', c.water) + shape('M100 96L-4 58V100ZM100 96L204 56V100Z', c.light, 'opacity=".35"') + [16, 62, 138, 184].map(x => line(`M${x} -4V150`, c.stone2, 7)).join('') + line('M-4 22H204', c.stone2, 8) + shape('M-4 150H204V204H-4Z', c.stone) + line('M-4 150H204', c.wood, 7),
    person: c => line('M86 158L82 178M114 158L118 178', c.boot, 13) + line('M82 179h-9M118 179h9', c.boot, 9) +
      // broad shoulders under a short cape
      shape('M80 92Q100 80 120 92L130 162Q100 170 70 162Z', c.blue) + shape('M62 116Q70 80 100 78Q130 80 138 116Q120 104 100 106Q80 104 62 116Z', c.slate) + circle(100, 90, 4, c.metal) +
      // the lamp: a lens of rings in a brass cage, carried against the body
      glow(c, 100, 136, 62, .8) + shape('M80 134L8 108V166ZM120 134L192 108V166Z', c.light, 'opacity=".75"') + `<rect x="78" y="112" width="44" height="50" rx="14" fill="${c.lit}"/>` + [124, 136, 148].map(y => line(`M80 ${y}Q100 ${y + 7} 120 ${y}`, c.metal2, 2.5)).join('') + circle(100, 138, 8, c.snow) + shape('M72 112Q100 92 128 112Z', c.metal) + circle(100, 99, 5, c.metal) + `<rect x="72" y="160" width="56" height="11" rx="3" fill="${c.metal}"/>` + line('M80 112V160M120 112V160', c.metal, 4) +
      line('M74 108Q52 134 74 154', c.blue, 12) + line('M126 108Q148 134 126 154', c.blue, 12) + mitt(c, 76, 154, 8, 80) + mitt(c, 124, 154, 8, -130) +
      face(c, 100, 62, 13.5) + shape('M84 74Q100 88 116 74L120 86Q100 98 80 86Z', c.red) +
      // a flat keeper's cap with a short peak
      shape('M80 43Q82 25 100 25Q120 25 122 41L118 47H84Z', c.slate) + line('M83 45H119', c.metal, 5) + shape('M84 47Q100 52 116 47L120 52Q100 56 80 52Z', c.boot),
  },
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
  const behind = alone ? '' : sky(c) + one.place(c), shadow = alone || one.shadow === false ? '' : oval(100, 182, 58, 7, c.leaf, 'opacity=".35"')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">${behind}${shadow}${glow(c, 101, 100, 90, .16)}${one.person(c)}</svg>`
}
export const DRAWN = Object.keys(PEOPLE)
