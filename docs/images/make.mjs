// Makes every picture of the READMEs again, from the page's own drawings and from the page itself.
// Usage: node docs/images/make.mjs [data-folder] [--no-film]
// The data folder holds an invented traveller (2026/journey.json and story.json). Without one, a sample is made.
// Never point it at your own data: the pictures are public. Needs Node 22+, Python 3.9+, Chrome, and img2webp (libwebp)
// for the film. It runs one browser and one encoder, one after the other.
import { spawn, execFileSync } from 'node:child_process'
import { cpSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createServer as socket } from 'node:net'
import { homedir, tmpdir } from 'node:os'
import { dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const out = dirname(fileURLToPath(import.meta.url)), root = resolve(out, '../..')
const tmp = mkdtempSync(join(tmpdir(), 'ywa-pictures-')), children = []
const wait = ms => new Promise(r => setTimeout(r, ms))
async function until(what, f) { for (let i = 0; i < 150; i++) { try { const v = await f(); if (v) return v } catch {} await wait(100) } throw new Error('timed out: ' + what) }

// ---- the people, straight from people.js ----
const { emblem, DRAWN } = await import(join(root, 'assets/report/people.js'))
// ---- badges, the cards of the travellers and the strip "how it works": our own SVG drawings ----
const load = lang => import(join(root, `assets/report/words${lang === 'vi' ? '.vi' : ''}.js`))
const x = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const FONT = `font-family="'Plus Jakarta Sans',-apple-system,'Segoe UI',Helvetica,Arial,sans-serif"`
const THEME = {
  light: { pill: '#ffffff', line: '#c4e3c2', ink: '#0e1a24', soft: '#3b4754', leaf: '#3f7d66', sun: '#e59a1f', box: '#f1f8ef', out: '#c2571b', land: '#3f7d66' },
  dark: { pill: '#0d2628', line: '#27514e', ink: '#eaf4ee', soft: '#c4d8d1', leaf: '#8fd0ad', sun: '#ffd466', box: '#0f2b2d', out: '#ffab73', land: '#75a9a3' },
}
// A rough width of a line of text, enough to size a box; textLength then makes the words fit it exactly.
const wide = (t, size) => Math.round([...t].reduce((n, c) => n + (/[iIlj.,:;'| ]/.test(c) ? .3 : /[mwMW]/.test(c) ? .86 : /[A-ZĐ0-9]/.test(c) ? .66 : .54), 0) * size)
const BADGES = {
  en: { licence: 'MIT licence', python: 'Python 3.9+', deps: 'No dependencies', local: 'Runs on your computer', langs: 'English and Vietnamese' },
  vi: { licence: 'Giấy phép MIT', python: 'Python 3.9+', deps: 'Không cần cài thư viện', local: 'Chạy trên máy bạn', langs: 'Tiếng Anh và tiếng Việt' },
}
for (const [lang, set] of Object.entries(BADGES)) for (const [key, text] of Object.entries(set)) for (const [name, c] of Object.entries(THEME)) {
  const w = wide(text, 12)
  writeFileSync(join(out, `badge-${key}-${lang}-${name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="${w + 34}" height="24" role="img" aria-label="${x(text)}"><rect x=".5" y=".5" width="${w + 33}" height="23" rx="11.5" fill="${c.pill}" stroke="${c.line}"/><circle cx="13" cy="12" r="4" fill="${key === 'local' ? c.sun : c.leaf}"/><text x="23" y="16" ${FONT} font-size="12" font-weight="600" fill="${c.ink}" textLength="${w}" lengthAdjust="spacingAndGlyphs">${x(text)}</text></svg>\n`)
}

// A card: the portrait with its name below on a light label, which reads on a light page and on a dark one.
const lines = (name, most) => name.split(' ').reduce((l, word) => (l.length && wide(l.at(-1) + ' ' + word, 22) <= most ? l[l.length - 1] += ' ' + word : l.push(word), l), [])
for (const lang of ['en', 'vi']) {
  const { TYPES, FIRST_STEPS } = await load(lang)
  for (const code of DRAWN) {
    const name = code === 'FIRST' ? FIRST_STEPS.name : TYPES[code].name, two = lines(name, 176)
    const inner = emblem(code, 'day').replace(/^<svg[^>]*>|<\/svg>$/g, '')
    writeFileSync(join(out, `card-${code.toLowerCase()}-${lang}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="262" viewBox="0 0 200 262" role="img" aria-label="${x(name)}"><clipPath id="round"><circle cx="100" cy="100" r="96"/></clipPath><g clip-path="url(#round)">${inner}</g><circle cx="100" cy="100" r="97" fill="none" stroke="#c4e3c2" stroke-width="3"/>` +
      `<rect x="3" y="203" width="194" height="${two.length * 25 + 8}" rx="14" fill="#f1f8ef" stroke="#c4e3c2"/>` +
      two.map((l, i) => `<text x="100" y="${226 + i * 25}" text-anchor="middle" ${FONT} font-size="21" font-weight="700" fill="#0e1a24"${wide(l, 21) > 182 ? ' textLength="182" lengthAdjust="spacingAndGlyphs"' : ''}>${x(l)}</text>`).join('') + '</svg>\n')
  }
}

// How it works: four steps inside the line of "your computer", and the one arrow that leaves it.
const HOW = {
  en: { mine: 'On your computer', steps: [['Your history', 'the chats your AI', 'tools already keep'], ['Counting', 'days, hours and', 'code, by script'], ['Your AI', 'marks a sample and', 'writes the story'], ['The page', 'opens in your', 'browser']], out: ['The company behind your AI', 'sees the part your AI reads'] },
  vi: { mine: 'Trên máy của bạn', steps: [['Lịch sử', 'trò chuyện mà công cụ', 'AI đã lưu sẵn'], ['Đếm', 'ngày, giờ và mã,', 'do chương trình đếm'], ['AI của bạn', 'chấm vài tin nhắn mẫu', 'và viết câu chuyện'], ['Trang', 'mở ra trong', 'trình duyệt']], out: ['Công ty làm ra AI của bạn', 'thấy phần mà AI của bạn đọc'] },
}
for (const [lang, t] of Object.entries(HOW)) for (const [name, c] of Object.entries(THEME)) for (const narrow of [false, true]) {
  const [W, H] = narrow ? [400, 700] : [920, 330], size = narrow ? 17 : 14.5
  const box = i => narrow ? [24, 58 + i * 128, 270, 100] : [28 + i * 220, 60, 200, 126]
  const say = (tx, ty, text, sz, fill, weight = 500, anchor = 'middle') => `<text x="${tx}" y="${ty}" text-anchor="${anchor}" ${FONT} font-size="${sz}" font-weight="${weight}" fill="${fill}">${x(text)}</text>`
  const arrow = (d, color) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
  let body = narrow ? `<rect x="8" y="10" width="384" height="560" rx="22" fill="none" stroke="${c.land}" stroke-width="2.5" stroke-dasharray="9 7"/>` : `<rect x="8" y="12" width="904" height="200" rx="22" fill="none" stroke="${c.land}" stroke-width="2.5" stroke-dasharray="9 7"/>`
  body += say(narrow ? 28 : 30, 40, t.mine, narrow ? 18 : 16, c.leaf, 800, 'start')
  t.steps.forEach(([head, one, two], i) => {
    const [bx, by, bw, bh] = box(i), mid = bx + bw / 2
    body += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="16" fill="${c.box}" stroke="${i === 2 ? c.out : c.line}" stroke-width="${i === 2 ? 2 : 1}"/>` +
      `<circle cx="${bx + 22}" cy="${by + 22}" r="12" fill="${c.leaf}"/>` + say(bx + 22, by + 27, String(i + 1), 13, c.box, 800) +
      say(mid, by + (narrow ? 34 : 50), head, size + 5, c.ink, 800) + say(mid, by + (narrow ? 62 : 84), one, size, c.soft) + say(mid, by + (narrow ? 84 : 106), two, size, c.soft)
    if (i < 3) body += narrow ? arrow(`M${mid} ${by + bh + 6}v16m-6 -7l6 7l6 -7`, c.land) : arrow(`M${bx + bw + 3} ${by + bh / 2}h14m-6 -6l6 6l-6 6`, c.land)
  })
  const [bx, by, bw, bh] = box(2)
  if (narrow) body += arrow(`M${bx + bw} ${by + bh / 2}h62q16 0 16 16V606q0 16 -16 16h-4m8 -8l-8 8l8 8`, c.out) +
    `<rect x="24" y="592" width="334" height="90" rx="16" fill="none" stroke="${c.out}" stroke-width="2"/>` + say(191, 630, t.out[0], 18, c.ink, 800) + say(191, 658, t.out[1], 16, c.soft)
  else body += arrow(`M${bx + bw / 2} ${by + bh}V246m-8 -9l8 9l8 -9`, c.out) + `<rect x="${bx - 80}" y="254" width="${bw + 160}" height="66" rx="16" fill="none" stroke="${c.out}" stroke-width="2"/>` + say(bx + bw / 2, 281, t.out[0], 17, c.ink, 800) + say(bx + bw / 2, 305, t.out[1], 14.5, c.soft)
  writeFileSync(join(out, `how-${lang}-${name}${narrow ? '-narrow' : ''}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>\n`)
}

// ---- the invented traveller ----
const data = join(tmp, 'data'), film = !process.argv.includes('--no-film'), given = process.argv.slice(2).find(a => !a.startsWith('--'))
if (given) {
  const given_ = realpathSync(given), own = join(homedir(), '.year-with-ai')
  if (existsSync(own) && (given_ + sep).startsWith(realpathSync(own) + sep)) throw new Error('that is your own data; give an invented one')
  cpSync(given_, data, { recursive: true })
} else {
  execFileSync('python3', [join(root, 'tests/make_sample.py'), data, 'full'])
  execFileSync('python3', [join(root, 'scripts/journey.py'), '--year', '2026'], { env: { ...process.env, YEAR_WITH_AI_DATA: data } })
  mkdirSync(join(data, '2026'), { recursive: true })
  for (const [from, to] of [['sample_story.json', 'story.json'], ['sample_story.vi.json', 'story.vi.json']]) copyFileSync(join(root, 'tests', from), join(data, '2026', to))
}

// ---- the hero: one place of world.js, four people of people.js ----
const HERO = { en: ['Who were you', 'with AI this year?'], vi: ['Năm nay, bạn là ai', 'khi làm với AI?'] }
const hero = `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:J;src:url(/assets/report/fonts/PlusJakartaSans-Variable.ttf);font-weight:200 800}
body{margin:0;width:1400px;height:640px;overflow:hidden;position:relative}svg{display:block}#land{position:absolute;inset:0}.who{position:absolute}
h1{position:absolute;left:76px;top:70px;margin:0;font:800 84px/1.12 J,sans-serif;letter-spacing:-.02em;color:#0e1a24}.night h1{color:#eaf4ee}</style>
<div id="land"></div><h1></h1><script type="module">
import { scene } from '/assets/report/world.js'
import { emblem } from '/assets/report/people.js'
const q = new URLSearchParams(location.search), world = q.get('world')
if (q.has('foot')) {
  // The road at the end of the day: the night's own place, a strip of it.
  document.body.style.cssText = 'width:1400px;height:260px'
  land.innerHTML = scene('journey', 'night', 1400, 420).replace('<svg ', '<svg width="1400" height="420" style="margin-top:-160px" ')
  document.querySelector('h1').remove()
  window.ready = true
} else {
document.body.className = world
land.innerHTML = scene('recap', world, 1400, 640).replace('<svg ', '<svg width="1400" height="640" ').replace(/<rect [^>]*-fade\\)"\\/>/, '')
document.querySelector('h1').innerHTML = ${JSON.stringify(HERO)}[q.get('lang')].join('<br>')
// code, middle of the person, where the feet stand, size of the 200 unit drawing
for (const [code, x, y, s] of [['MCWR', 205, 612, 300], ['PFWB', 500, 596, 270], ['MCHR', world === 'night' ? 745 : 800, 618, 330], ['PCWB', 1180, 612, 300]]) {
  const e = document.createElement('div'); e.className = 'who'; e.innerHTML = emblem(code, world, true).replace('width="200" height="200"', 'width="' + s + '" height="' + s + '"')
  document.body.append(e)
  const b = e.firstChild.getBBox(), k = s / 200
  e.style.left = x - (b.x + b.width / 2) * k + 'px'; e.style.top = y - (b.y + b.height) * k + 'px'
}
await document.fonts.ready
// No cloud behind the question: one that would lie there drifts to the right of it.
const words = document.querySelector('h1').getBoundingClientRect()
let free = words.right + 90
for (const cloud of document.querySelectorAll('#land .drift')) {
  const c = cloud.getBoundingClientRect()
  if (c.left > words.right + 24 || c.top > words.bottom + 24 || c.bottom < words.top - 24) continue
  cloud.parentNode.insertBefore(Object.assign(document.createElementNS('http://www.w3.org/2000/svg', 'g'), {}), cloud).append(cloud)
  cloud.parentNode.setAttribute('transform', 'translate(' + (free - c.left) + ' 0)')
  free += c.width + 60
}
window.ready = true
}
</script>`

const TYPES = { '.js': 'text/javascript', '.ttf': 'font/ttf' }
const files = createServer((req, res) => {
  const path = new URL(req.url, 'http://x').pathname
  if (path === '/hero') return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(hero)
  const file = join(root, path)
  if (!file.startsWith(join(root, 'assets') + sep) || !existsSync(file)) return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': TYPES[file.slice(file.lastIndexOf('.'))] || 'application/octet-stream' }).end(readFileSync(file))
})

// ---- a headless browser ----
const cached = () => [join(homedir(), 'Library/Caches/ms-playwright'), join(homedir(), '.cache/ms-playwright')].filter(existsSync)
  .flatMap(d => readdirSync(d, { recursive: true }).map(f => join(d, f))).filter(f => /\/(chrome-)?headless[-_]shell$/.test(f))
const browser = process.env.CHROME || cached().at(-1) || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(existsSync)
const free = () => new Promise(r => { const s = socket().listen(0, () => { const { port } = s.address(); s.close(() => r(port)) }) })

try {
  if (!browser) throw new Error('no Chrome found, set CHROME')
  await new Promise(r => files.listen(0, '127.0.0.1', r))
  const port = await free()
  children.push(spawn('python3', [join(root, 'scripts/serve.py'), '--year', '2026', '--port', String(port)], { env: { ...process.env, YEAR_WITH_AI_DATA: data }, stdio: 'ignore' }))
  await until('the page server', async () => (await fetch(`http://localhost:${port}/data.json`)).ok)
  const chrome = spawn(browser, ['--headless', '--remote-debugging-port=0', `--user-data-dir=${join(tmp, 'chrome')}`, '--hide-scrollbars', '--no-first-run', 'about:blank'])
  children.push(chrome)
  let said = ''; chrome.stderr.on('data', d => said += d)
  const debug = await until('the browser', () => /ws:\/\/127\.0\.0\.1:(\d+)/.exec(said)?.[1])
  const target = await until('a tab', async () => (await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()).find(t => t.type === 'page'))
  const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r)
  let n = 0, screen = null; const asked = new Map(), errors = []
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) asked.get(m.id)(m.result); else if (m.method === 'Page.screencastFrame') screen?.(m.params); else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description) }
  const send = (method, params = {}) => new Promise(r => { asked.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })) })
  const run = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value
  await send('Runtime.enable'); await send('Page.enable')
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  const open = async (url, width, height, ready) => {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
    await send('Page.navigate', { url: 'about:blank' }); await send('Page.navigate', { url })
    await until(url, () => run(ready)).catch(e => { throw new Error([e.message, ...errors].join('\n')) }); await wait(900)
  }
  const shot = async (name, quality, clip) => writeFileSync(join(out, name), Buffer.from((await send('Page.captureScreenshot', { format: 'webp', quality, ...(clip && { clip }) })).data, 'base64'))

  // ---- the film: the real page, walked through once. Frames come as the browser paints them. ----
  const record = async (lang, url, ready) => {
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
    await open(url, 900, 560, ready)
    // The ring around a heading is for a keyboard; in a film it reads as a mistake.
    await run(`document.head.insertAdjacentHTML('beforeend', '<style>h1:focus,h1:focus-visible{outline:none}</style>')`)
    const frames = []
    screen = p => { frames.push({ at: p.metadata.timestamp, data: p.data }); send('Page.screencastFrameAck', { sessionId: p.sessionId }) }
    const glide = (to, ms) => run(`new Promise(done => { const from = scrollY, to = ${to}, t0 = performance.now(); const step = t => { const k = Math.min(1, (t - t0) / ${ms}), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; scrollTo(0, from + (to - from) * e); k < 1 ? requestAnimationFrame(step) : done() }; requestAnimationFrame(step) })`)
    const end = 'document.documentElement.scrollHeight - innerHeight'
    await send('Page.startScreencast', { format: 'jpeg', quality: 85, everyNthFrame: 2 })
    await run('scrollBy(0, 1)'); await wait(900)
    await glide(`Math.min(${end}, 1500)`, 2600); await wait(400)
    await glide(end, 1300); await wait(300)
    await run(`document.querySelector('a.gate').click()`); await wait(1500)
    await run(`location.hash = 'wisdom'`); await wait(900)
    await glide(`document.querySelector('#body > *:nth-child(2)').getBoundingClientRect().top + scrollY - 40`, 900); await wait(1100)
    await run(`location.hash = 'character'`); await wait(900)
    await run(`scrollTo(0, ${end} - 520)`); await glide(end, 1100); await wait(1800)
    await send('Page.stopScreencast'); screen = null
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    // Eight frames a second are enough; the last one stays a while before the film starts again.
    const kept = frames.filter((f, i) => !i || Math.floor(f.at * 8) !== Math.floor(frames[i - 1].at * 8))
    const dir = join(tmp, 'film-' + lang); mkdirSync(dir)
    // Twelve seconds at most: a slow computer records a longer walk, which then plays a little faster.
    const pace = Math.min(1, 10.4 / (kept.at(-1).at - kept[0].at))
    const list = kept.map((f, i) => { const file = join(dir, `${String(i).padStart(4, '0')}.jpg`); writeFileSync(file, Buffer.from(f.data, 'base64')); return ['-d', String(i + 1 < kept.length ? Math.max(20, Math.round((kept[i + 1].at - f.at) * 1000 * pace)) : 1400), file] })
    // Lower the quality until the film is light enough.
    for (const q of [62, 50, 40, 30, 22]) {
      execFileSync('img2webp', ['-loop', '0', '-lossy', '-q', String(q), '-m', '4', ...list.flat(), '-o', join(out, `film-${lang}.webp`)], { stdio: 'ignore' })
      if (statSync(join(out, `film-${lang}.webp`)).size < 2.1e6) break
    }
    console.log(`film-${lang}: ${kept.length} frames, ${Math.round(((kept.at(-1).at - kept[0].at) * pace + 1.4) * 10) / 10} s, ${Math.round(statSync(join(out, `film-${lang}.webp`)).size / 1024)} KB`)
  }

  const page = (lang, tab, world) => `http://localhost:${port}/?world=${world}&lang=${lang}&at=10:00#${tab}`
  const there = `!!document.querySelector('.pilgrim') && !!document.querySelector('#body > *')`
  await open(`http://127.0.0.1:${files.address().port}/hero?foot=1&world=night&lang=en`, 1400, 260, 'window.ready')
  await shot('foot.webp', 82)
  for (const lang of ['en', 'vi']) {
    for (const world of ['day', 'night']) {
      await open(`http://127.0.0.1:${files.address().port}/hero?lang=${lang}&world=${world}`, 1400, 640, 'window.ready')
      await shot(`hero-${lang}-${world}.webp`, 82)
    }
    // Six cells: a crop of the middle of each tab, at the thing it is about.
    for (const [name, tab, world, at] of [['recap', 'recap', 'day', '#body > *'], ['journey', 'journey', 'day', '#body > *:nth-child(2)'],
      ['glimmers', 'glimmers', 'day', '#body > *:nth-child(2)'], ['stumbles', 'stumbles', 'day', '#body > *:nth-child(2)'],
      ['wisdom', 'wisdom', 'day', '#body > *:nth-child(2)'], ['character', 'character', 'night', '.mirror-art']]) {
      await open(page(lang, tab, world), 620, 900, there)
      if (at === '.mirror-art') { await run('scrollTo(0, document.documentElement.scrollHeight)'); await wait(1600) }
      // The window is narrow, so the whole width of the page fits in the crop and its words stay large.
      await run(`document.querySelector('.pilgrim').style.visibility = 'hidden'`)
      const [left, width, top, high] = await run(`(() => { const e = document.querySelector('${at}') || document.querySelector('#body > *'), r = e.getBoundingClientRect(); return [r.left, r.width, r.top + scrollY, r.height] })()`)
      await run(`scrollTo(0, ${top} - 60)`); await wait(1200)
      // The mirror is shown whole.
      const whole = name === 'character', w = Math.min(620, whole ? (high + 24) / .74 : width + 36), x = Math.max(0, Math.min(620 - w, whole ? left + width / 2 - w / 2 : left - 18))
      await shot(`cell-${name}-${lang}.webp`, 74, { x, y: Math.max(0, top - (whole ? 12 : 16)), width: w, height: Math.round(w * .74), scale: 480 / w })
    }
  }
  if (film) for (const lang of ['en', 'vi']) await record(lang, page(lang, 'recap', 'day'), there)
  if (errors.length) throw new Error(errors.join('\n'))
  ws.close()
  const made = readdirSync(out).filter(f => /\.(webp|svg)$/.test(f))
  console.log(`${made.length} pictures, ${Math.round(made.reduce((t, f) => t + statSync(join(out, f)).size, 0) / 1024)} KB`)
} finally {
  files.close(); children.forEach(c => c.kill()); await wait(300)
  rmSync(tmp, { recursive: true, force: true })
}
