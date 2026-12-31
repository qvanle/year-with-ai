// A small QR encoder (ISO/IEC 18004): bytes, error level H or Q, up to 220 bytes, far more than a page's address.
// Nothing from outside. From version 7 a square that readers steer by sits in the very middle, where the mark goes; so
// up to version 6 is taken whenever the text fits, at level H (58 bytes) or else at Q (74 bytes).

// For each level and version: check bytes in one block, and how many blocks; `bits` are the level's name in the code.
const LEVELS = {
  H: { bits: 2, check: [17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24], blocks: [1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18] },
  Q: { bits: 3, check: [13, 22, 18, 26, 18, 24], blocks: [1, 1, 2, 2, 4, 4] },
}
const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
  (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2]

// Reed-Solomon over GF(256) with the polynomial 0x11D.
function times(a, b) {
  let out = 0
  for (let i = 7; i >= 0; i--) { out = (out << 1) ^ ((out >>> 7) * 0x11d); out ^= ((b >>> i) & 1) * a }
  return out
}

function remainder(data, degree) {
  const divisor = new Array(degree).fill(0)
  divisor[degree - 1] = 1
  for (let i = 0, root = 1; i < degree; i++, root = times(root, 2))
    for (let j = 0; j < degree; j++) { divisor[j] = times(divisor[j], root); if (j + 1 < degree) divisor[j] ^= divisor[j + 1] }
  const out = new Array(degree).fill(0)
  for (const byte of data) {
    const factor = byte ^ out.shift()
    out.push(0)
    divisor.forEach((d, i) => { out[i] ^= times(d, factor) })
  }
  return out
}

// How many bytes a version holds, data and check together.
export function capacity(version) {
  let bits = (16 * version + 128) * version + 64
  if (version >= 2) { const n = Math.floor(version / 7) + 2; bits -= (25 * n - 10) * n - 55 }
  if (version >= 7) bits -= 36
  return Math.floor(bits / 8)
}

// The data and check bytes of all blocks, woven together as they are read from the square.
function codewords(bytes, version, level) {
  const blocks = level.blocks[version - 1], check = level.check[version - 1], total = capacity(version), room = total - blocks * check
  const bits = []
  const put = (value, length) => { for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1) }
  put(4, 4); put(bytes.length, version < 10 ? 8 : 16)
  bytes.forEach(b => put(b, 8))
  put(0, Math.min(4, room * 8 - bits.length))
  put(0, (8 - bits.length % 8) % 8)
  for (let pad = 0xec; bits.length < room * 8; pad ^= 0xec ^ 0x11) put(pad, 8)
  const data = Array.from({ length: room }, (_, i) => bits.slice(i * 8, i * 8 + 8).reduce((n, b) => n * 2 + b, 0))
  // The last blocks hold one data byte more.
  const short = Math.floor(room / blocks), long = room % blocks
  const parts = []
  for (let i = 0, at = 0; i < blocks; i++) {
    const length = short + (i >= blocks - long ? 1 : 0), part = data.slice(at, at += length)
    parts.push({ data: part, check: remainder(part, check) })
  }
  const out = []
  for (let i = 0; i <= short; i++) for (const p of parts) if (i < p.data.length) out.push(p.data[i])
  for (let i = 0; i < check; i++) for (const p of parts) out.push(p.check[i])
  return out
}

export function alignments(version) {
  if (version === 1) return []
  const n = Math.floor(version / 7) + 2, step = Math.ceil((version * 4 + 4) / (n * 2 - 2)) * 2
  const out = [6]
  for (let at = version * 4 + 10; out.length < n; at -= step) out.splice(1, 0, at)
  return out
}

// The square with its fixed parts: `dark` is what is drawn, `fixed` is where no data goes.
function frame(version, level) {
  const size = version * 4 + 17
  const dark = Array.from({ length: size }, () => new Array(size).fill(false)), fixed = dark.map(row => row.slice())
  const set = (x, y, on) => { if (x >= 0 && y >= 0 && x < size && y < size) { dark[y][x] = !!on; fixed[y][x] = true } }
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0) }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]])
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4) }
  const at = alignments(version), last = at.length - 1
  at.forEach((cy, j) => at.forEach((cx, i) => {
    if (i === 0 && j === 0 || i === 0 && j === last || i === last && j === 0) return
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1)
  }))
  if (version >= 7) {
    let rest = version
    for (let i = 0; i < 12; i++) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25)
    const word = version << 12 | rest
    for (let i = 0; i < 18; i++) { const x = size - 11 + i % 3, y = Math.floor(i / 3); set(x, y, (word >>> i) & 1); set(y, x, (word >>> i) & 1) }
  }
  format(set, size, level, 0)
  return { size, dark, fixed, set }
}

// The fifteen bits that say the level and the mask, twice.
function format(set, size, level, mask) {
  const data = level.bits << 3 | mask
  let rest = data
  for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >>> 9) * 0x537)
  const word = (data << 10 | rest) ^ 0x5412, bit = i => (word >>> i) & 1
  for (let i = 0; i <= 5; i++) set(8, i, bit(i))
  set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8))
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i))
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i))
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i))
  set(8, size - 8, 1)
}

// How hard a square is to read: long runs, blocks of one colour, shapes like a corner, too much of one colour.
function penalty(dark) {
  const size = dark.length
  let score = 0, on = 0
  for (const turned of [false, true]) for (let a = 0; a < size; a++) {
    let line = '', run = 0, colour = null
    for (let b = 0; b < size; b++) {
      const now = turned ? dark[b][a] : dark[a][b]
      line += now ? '1' : '0'
      if (now === colour) { run++; score += run === 5 ? 3 : run > 5 ? 1 : 0 } else { colour = now; run = 1 }
    }
    const around = `0000${line}0000`
    for (let i = around.indexOf('1011101'); i >= 0; i = around.indexOf('1011101', i + 1))
      score += 40 * ((around.slice(i - 4, i) === '0000') + (around.slice(i + 7, i + 11) === '0000'))
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (dark[y][x]) on++
    if (x && y && dark[y][x] === dark[y][x - 1] && dark[y][x] === dark[y - 1][x] && dark[y][x] === dark[y - 1][x - 1]) score += 3
  }
  return score + Math.floor(Math.abs(on * 20 - size * size * 10) / (size * size)) * 10
}

// The first version of a level that holds so many bytes, or 0.
const fits = (count, level) => level.check.findIndex((check, i) => count + (i < 9 ? 2 : 3) <= capacity(i + 1) - check * level.blocks[i]) + 1

/** The text as rows of true (ink) and false, without the quiet zone; null when it is too long. `mask` is for tests. */
export function qr(text, mask = null) {
  const bytes = [...new TextEncoder().encode(text)]
  const high = fits(bytes.length, LEVELS.H), small = high && high <= 6
  const level = !small && fits(bytes.length, LEVELS.Q) ? LEVELS.Q : LEVELS.H
  const version = fits(bytes.length, level)
  if (!version) return null
  const words = codewords(bytes, version, level)
  const make = m => {
    const { size, dark, fixed, set } = frame(version, level)
    // Two columns at a time from the right, up and then down, past the fixed parts and the timing column.
    let i = 0
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5
      for (let step = 0; step < size; step++) for (const x of [right, right - 1]) {
        const y = (right + 1) & 2 ? step : size - 1 - step
        if (fixed[y][x]) continue
        const bit = i < words.length * 8 ? (words[i >>> 3] >>> (7 - (i & 7))) & 1 : 0
        i++
        dark[y][x] = !!(bit ^ (MASKS[m](x, y) === 0))
      }
    }
    format(set, size, level, m)
    return dark
  }
  if (mask != null) return make(mask)
  return MASKS.map((_, m) => make(m)).map(dark => [penalty(dark), dark]).sort((a, b) => a[0] - b[0])[0][1]
}

// ---- the picture ----

// The corners in RotexAI blue, a shade deeper so that they keep 7:1 on white; the rest in ink.
const INK = '#0e1a24', CORNER = '#2342e0', PAPER = '#ffffff'
export const QUIET = 4

// RotexAI's mark as the brand draws it (26 x 26), in its own colours.
const MARK = `<rect x="1" y="1" width="24" height="24" rx="6" fill="none" stroke="${INK}" stroke-width="1.6"/><path d="M10 9.6l6 2.6M16.2 14.2l-5.4 3.2" stroke="${INK}" stroke-width="1.3"/><circle cx="8" cy="9" r="2.4" fill="#2445e8"/><circle cx="18" cy="13" r="2.4" fill="#2445e8"/><circle cx="9" cy="18.5" r="2.4" fill="#f26a1b"/>`

/** The code as an SVG, one unit a module, with its quiet zone and the mark in a clear field in the middle. Only numbers
    and fixed colours are in it, never the text. `px` is the wanted width: it is rounded down to whole modules. */
export function qrSvg(text, px = 232) {
  const dark = qr(text)
  if (!dark) return null
  const n = dark.length, all = n + 2 * QUIET
  // From version 7 (45 modules) to 13 (69) a square that readers steer by sits in the middle: then no mark covers it.
  const field = n >= 45 && n <= 69 ? 0 : Math.floor(n * .2) | 1, from = (n - field) / 2     // odd, so that it sits on the modules
  const corner = (x, y) => (x < 7 || x >= n - 7) && y < 7 || x < 7 && y >= n - 7
  let d = ''
  dark.forEach((row, y) => row.forEach((on, x) => {
    if (on && !corner(x, y) && !(x >= from && x < from + field && y >= from && y < from + field)) d += `M${x} ${y}h1v1h-1z`
  }))
  const eyes = [[0, 0], [n - 7, 0], [0, n - 7]].map(([x, y]) =>
    `<rect x="${x + .5}" y="${y + .5}" width="6" height="6" rx="1" fill="none" stroke="${CORNER}" stroke-width="1"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx=".5" fill="${CORNER}"/>`).join('')
  const width = all * Math.max(1, Math.floor(px / all))
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-QUIET} ${-QUIET} ${all} ${all}" width="${width}" height="${width}"><rect x="${-QUIET}" y="${-QUIET}" width="${all}" height="${all}" fill="${PAPER}"/>` +
    `<path d="${d}" fill="${INK}"/>${eyes}${field ? `<g transform="translate(${from + .5} ${from + .5}) scale(${(field - 1) / 26})">${MARK}</g>` : ''}</svg>`
}
