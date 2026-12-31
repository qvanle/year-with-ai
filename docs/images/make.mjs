// Makes every picture of the READMEs again, from the page's own drawings and from the page itself.
// Usage: node docs/images/make.mjs [data-folder]
// The data folder holds an invented traveller (2026/journey.json and story.json). Without one, a sample is made.
// Never point it at your own data: the pictures are public. Needs Node 22+, Python 3.9+ and Chrome.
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

// ---- the portraits: round, as SVG, straight from people.js ----
const { emblem, DRAWN } = await import(join(root, 'assets/report/people.js'))
for (const code of DRAWN) {
  const svg = emblem(code, 'day').replace(/^(<svg[^>]*>)([^]*)<\/svg>$/, '$1<clipPath id="round"><circle cx="100" cy="100" r="100"/></clipPath><g clip-path="url(#round)">$2</g></svg>')
  writeFileSync(join(out, `${code.toLowerCase()}.svg`), svg + '\n')
}

// ---- the invented traveller ----
const data = join(tmp, 'data')
if (process.argv[2]) {
  const given = realpathSync(process.argv[2]), own = join(homedir(), '.year-with-ai')
  if (existsSync(own) && (given + sep).startsWith(realpathSync(own) + sep)) throw new Error('that is your own data; give an invented one')
  cpSync(given, data, { recursive: true })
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
  let n = 0; const asked = new Map(), errors = []
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) asked.get(m.id)(m.result); else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description) }
  const send = (method, params = {}) => new Promise(r => { asked.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })) })
  const run = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value
  await send('Runtime.enable'); await send('Page.enable')
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  const open = async (url, width, height, ready) => {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
    await send('Page.navigate', { url: 'about:blank' }); await send('Page.navigate', { url })
    await until(url, () => run(ready)).catch(e => { throw new Error([e.message, ...errors].join('\n')) }); await wait(900)
  }
  const shot = async (name, quality) => writeFileSync(join(out, name), Buffer.from((await send('Page.captureScreenshot', { format: 'webp', quality })).data, 'base64'))

  for (const lang of ['en', 'vi']) {
    for (const world of ['day', 'night']) {
      await open(`http://127.0.0.1:${files.address().port}/hero?lang=${lang}&world=${world}`, 1400, 640, 'window.ready')
      await shot(`hero-${lang}-${world}.webp`, 84)
    }
    // Four pictures of the page: the first sight, a good moment, what to do differently, and the mirror at the end.
    const to = css => `scrollTo(0, document.querySelector('${css}').getBoundingClientRect().top + scrollY - 40)`
    for (const [name, tab, world, move, high] of [['recap', 'recap', 'day', to('#body > *'), 748],
      ['glimmers', 'glimmers', 'day', to('#body > *:nth-child(2)'), 748],
      ['wisdom', 'wisdom', 'day', to('#body > *:nth-child(2)'), 758],
      ['mirror', 'character', 'night', 'scrollTo(0, document.documentElement.scrollHeight)', 780]]) {
      await open(`http://localhost:${port}/?world=${world}&lang=${lang}&at=10:00#${tab}`, 1200, high, `!!document.querySelector('.pilgrim') && !!document.querySelector('#body > *')`)
      if (move) { await run(move); await wait(1600) }
      await shot(`${name}-${lang}.webp`, 72)
    }
  }
  if (errors.length) throw new Error(errors.join('\n'))
  ws.close()
  const made = readdirSync(out).filter(f => /\.(webp|svg)$/.test(f))
  console.log(`${made.length} pictures, ${Math.round(made.reduce((t, f) => t + statSync(join(out, f)).size, 0) / 1024)} KB`)
} finally {
  files.close(); children.forEach(c => c.kill()); await wait(300)
  rmSync(tmp, { recursive: true, force: true })
}
