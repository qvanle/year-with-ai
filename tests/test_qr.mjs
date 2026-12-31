// The QR encoder against known answers, and read back by a decoder written here. Usage: node tests/test_qr.mjs
// The known answers were compared, module for module, with another encoder (Python's `qrcode`): every mask, versions 1
// to 15. Reading with a phone's kind of reader was proved by hand with two of them; this keeps the code itself right.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const { qr, qrSvg, alignments, capacity, QUIET } = await import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../assets/report/qr.js', import.meta.url), 'utf8')))
const rows = m => m.map(r => r.map(Number).join(''))
const hash = m => createHash('sha256').update(rows(m).join('\n')).digest('hex').slice(0, 16)

assert.deepEqual(rows(qr('a', 0)), KNOWN_A())
for (const [text, mask, size, want] of KNOWN()) { const m = qr(text, mask); assert.equal(m.length, size, text); assert.equal(hash(m), want, `${text.length} bytes, mask ${mask}`) }

// ---- the way back: format bits, mask, the walk through the square, the blocks, Reed-Solomon, the bytes ----
const exp = [1]; for (let i = 1; i < 255; i++) exp.push((exp[i - 1] << 1) ^ (exp[i - 1] >= 128 ? 0x11d : 0))
const log = new Map(exp.map((v, i) => [v, i]))
const at = (poly, x) => poly.reduce((sum, c) => (sum && exp[(log.get(sum) + x) % 255]) ^ c, 0)
const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
  (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2]
const BLOCKS = { H: [1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18], Q: [1, 1, 2, 2, 4, 4] }
const CHECK = { H: [17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24], Q: [13, 22, 18, 26, 18, 24] }

function read(m) {
  const size = m.length, version = (size - 17) / 4
  const where = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]]
  const word = where.reduce((n, [x, y], i) => n | (m[y][x] << i), 0) ^ 0x5412
  const level = { 2: 'H', 3: 'Q' }[word >> 13], mask = (word >> 10) & 7
  const near = [6, ...alignments(version)]
  const fixed = (x, y) => (x < 9 && y < 9) || (x >= size - 8 && y < 9) || (x < 9 && y >= size - 8) || x === 6 || y === 6 ||
    version >= 7 && (x >= size - 11 && y < 6 || y >= size - 11 && x < 6) ||
    version > 1 && near.slice(1).some(cy => near.slice(1).some(cx => Math.abs(x - cx) <= 2 && Math.abs(y - cy) <= 2 &&
      !(cx === 6 && cy === 6 || cx === 6 && cy === size - 7 || cx === size - 7 && cy === 6)))
  const bits = []
  let up = true
  for (let right = size - 1; right > 0; right -= 2, up = !up) {
    if (right === 6) right--
    for (let i = 0; i < size; i++) for (const x of [right, right - 1]) {
      const y = up ? size - 1 - i : i
      if (!fixed(x, y)) bits.push(Number(m[y][x]) ^ (MASKS[mask](x, y) === 0 ? 1 : 0))
    }
  }
  const total = capacity(version), words = Array.from({ length: total }, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8).join(''), 2))
  const blocks = BLOCKS[level][version - 1], check = CHECK[level][version - 1], room = total - blocks * check, short = Math.floor(room / blocks)
  const parts = Array.from({ length: blocks }, () => [])
  let k = 0
  for (let i = 0; i <= short; i++) parts.forEach((p, b) => { if (i < short || b >= blocks - room % blocks) p.push(words[k++]) })
  const lengths = parts.map(p => p.length)
  for (let i = 0; i < check; i++) parts.forEach(p => p.push(words[k++]))
  parts.forEach(p => { for (let i = 0; i < check; i++) assert.equal(at(p, i), 0, 'a block with its check bytes divides') })
  const data = parts.flatMap((p, b) => p.slice(0, lengths[b])).map(v => v.toString(2).padStart(8, '0')).join('')
  assert.equal(data.slice(0, 4), '0100')
  const wide = version < 10 ? 8 : 16, count = parseInt(data.slice(4, 4 + wide), 2)
  const bytes = Array.from({ length: count }, (_, i) => parseInt(data.slice(4 + wide + i * 8, 12 + wide + i * 8), 2))
  return { text: new TextDecoder().decode(new Uint8Array(bytes)), level, version }
}

const page = host => `https://0c9e1f2a-1b2c-4d5e-8f90-123456789abc.${host}/`
for (const n of [1, 7, 14, 24, 34, 44, 57, 58, 59, 60, 61, 69, 73, 74, 75, 90, 119, 150, 200, 220]) {
  const text = 'https://x.rotexai.com/'.repeat(12).slice(0, n)
  assert.equal(read(qr(text)).text, text, `${n} bytes`)
}
assert.equal(read(qr('Một năm cùng AI')).text, 'Một năm cùng AI')
// A page's address stays in a small square without the one in the middle, where the mark goes.
for (const host of ['cdn.rotexai.com', 'staging-cdn.rotexai.com']) { const got = read(qr(page(host))); assert.deepEqual([got.level, got.version], ['Q', 6], host) }
assert.deepEqual([read(qr('a')).level, read(qr('x'.repeat(58))).level, read(qr('x'.repeat(75))).level], ['H', 'H', 'H'])
assert.equal(qr('x'.repeat(400)), null); assert.equal(qrSvg('x'.repeat(400)), null)

const svg = qrSvg(page('cdn.rotexai.com')), size = qr(page('cdn.rotexai.com')).length + 2 * QUIET
assert.ok(QUIET === 4 && svg.includes(`viewBox="-4 -4 ${size} ${size}"`), 'a quiet zone of four modules')
assert.ok(svg.includes('<g ') && !qrSvg('x'.repeat(90)).includes('<g '), 'the mark, unless a steering square is in the middle')
assert.ok(!svg.includes('rotexai'), 'the text is never in the markup')
// Ink and the corners' blue on white: 7:1 at least.
const light = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((n, c, i) => n + c * [.2126, .7152, .0722][i], 0)
for (const colour of ['#0e1a24', '#2342e0']) assert.ok(svg.includes(colour) && 1.05 / (light(colour) + .05) >= 7, colour)
console.log('qr: all checks passed')

function KNOWN_A() {
  return ['111111101001101111111', '100000100110101000001', '101110100101101011101', '101110101011101011101', '101110100000001011101', '100000100101001000001', '111111101010101111111', '000000000010000000000', '001011101001010001001', '001100010100010000110', '011010101101000010001', '100101000110101000100', '110010101100001010101', '000000001010110101011', '111111100010011101111', '100000101111011111000', '101110101100001101101', '101110100010111000110', '101110101011010010001', '100000100010111000110', '111111100000111010111']
}
function KNOWN() {
  return [
    ["a", 3, 21, '58fa5a02237b79e0'],
    ["HELLO WORLD", 1, 25, '6f6b8575c966491e'],
    ["https://rotexai.com/", 2, 29, 'c392fddb913759a4'],
    ["https://0c9e1f2a-1b2c-4d5e-8f90-123456789abc.cdn.rotexai.com/", 0, 41, '95cd904d5ac9b47f'],
    ["https://0c9e1f2a-1b2c-4d5e-8f90-123456789abc.staging-cdn.rotexai.com/", 5, 41, 'f248f3411bbacc81'],
    ["Năm cùng AI", 4, 25, 'a3785548bf9ef682'],
    ["zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz", 6, 57, 'b21532187fbb9f51'],
    ["zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz", 7, 77, '4aee8082054221c4'],
  ]
}
