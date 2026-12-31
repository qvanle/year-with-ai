// Opens every tab in a headless browser, with the three kinds of history in both worlds. Usage: node tests/test_page.mjs
// Fails on console errors, sideways scroll at 360 px, or an empty tab. CHROME=/path/to/chrome picks the browser.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url)), tmp = mkdtempSync(join(tmpdir(), 'ywa-page-'))
const cached = () => [join(homedir(), 'Library/Caches/ms-playwright'), join(homedir(), '.cache/ms-playwright')].filter(existsSync)
  .flatMap(d => readdirSync(d, { recursive: true }).map(f => join(d, f))).filter(f => /\/(chrome-)?headless[-_]shell$/.test(f))
const browser = process.env.CHROME || cached().at(-1) || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(existsSync)
if (!browser) { console.log('page: no Chrome found, set CHROME. Skipped.'); process.exit(0) }

const wait = ms => new Promise(r => setTimeout(r, ms))
async function until(what, f) { for (let i = 0; i < 100; i++) { try { const v = await f(); if (v) return v } catch {} await wait(100) } throw new Error('timed out: ' + what) }

// The words a person sees on the page: no explanations, numbers, month names, warnings or screen-reader text.
function visible() {
  const months = /^(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/
  const out = [], walk = document.createTreeWalker(document.getElementById('panel'), NodeFilter.SHOW_TEXT)
  for (let n; (n = walk.nextNode());) {
    const e = n.parentElement
    if (e.closest('.sr, .explain, .kept, .how, .warning, .tale, .day-only, .night-only, defs') || !e.getClientRects().length) continue
    out.push(...n.textContent.split(/\s+/).filter(w => /[A-Za-z]{2}/.test(w) && !months.test(w)))
  }
  return out
}
const running = []
// Starts a program and reads the port or address it prints.
function start(cmd, args, env, pattern) {
  const p = spawn(cmd, args, { env: { ...process.env, ...env } }); running.push(p)
  let said = ''
  p.stdout.on('data', d => said += d); p.stderr.on('data', d => said += d)
  return until(cmd, () => said.match(pattern))
}
const freePort = async () => { const { createServer } = await import('node:net'); return new Promise(r => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)) }) }) }

try {
  const debug = (await start(browser, ['--headless', '--remote-debugging-port=0', `--user-data-dir=${tmp}/profile`, '--no-first-run', 'about:blank'], {}, /DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/))[1]
  const page = await until('a page', async () => (await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()).find(t => t.type === 'page'))
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r)
  let id = 0, errors = []; const pending = new Map()
  ws.onmessage = e => {
    const m = JSON.parse(e.data)
    if (m.id) return pending.get(m.id)(m.result)
    if (m.method === 'Runtime.exceptionThrown' || m.params.type === 'error' && m.method === 'Runtime.consoleAPICalled' || m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(JSON.stringify(m.params).slice(0, 300))
  }
  const send = (method, params = {}) => new Promise(r => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
  const run = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true })).result.value
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 800, deviceScaleFactor: 1, mobile: true })

  const tabs = ['recap', 'journey', 'achievements', 'glimmers', 'stumbles', 'wisdom', 'character']
  for (const kind of ['full', 'short', 'nocode']) {
    const data = `${tmp}/${kind}`, env = { YEAR_WITH_AI_DATA: data }
    execFileSync('python3', [`${root}/tests/make_sample.py`, data, kind])
    execFileSync('python3', [`${root}/scripts/journey.py`, '--year', '2026'], { env: { ...process.env, ...env } })
    mkdirSync(`${data}/2026`, { recursive: true }); copyFileSync(`${root}/tests/sample_story.json`, `${data}/2026/story.json`)
    const port = await freePort()
    await start('python3', [`${root}/scripts/serve.py`, '--year', '2026', '--port', String(port)], env, /localhost/)
    await until('the server', async () => (await fetch(`http://localhost:${port}/data.json`)).ok)
    for (const world of ['day', 'night']) for (const tab of tabs) {
      const where = `${kind}, ${world}, ${tab}`
      await send('Page.navigate', { url: 'about:blank' })
      await send('Page.navigate', { url: `http://localhost:${port}/?world=${world}#${tab}` })
      await until(where, () => run(`!!document.querySelector('#body > *')`)); await wait(150)
      assert.ok(await run(`document.getElementById('body').innerText.trim().length`) > 40, `empty tab: ${where}`)
      assert.equal(await run(`[...document.querySelectorAll('.fluid')].filter(e => !e.querySelector('svg')).length`), 0, `a picture is missing: ${where}`)
      assert.doesNotMatch(await run(`document.getElementById('body').textContent`), /\[object|undefined|NaN/, where)
      assert.ok(await run('document.documentElement.scrollWidth') <= 360, `sideways scroll: ${where}`)
      assert.deepEqual(errors, [], where)
      // Every chart has both lines, nothing opens or closes, and the words stay few.
      const charts = await run(`[...document.querySelectorAll('[data-chart]')].map(p => [p.dataset.chart, p.querySelector('.say')?.textContent || '', p.querySelector('.read')?.textContent || ''])`)
      charts.forEach(([chart, say, read]) => {
        assert.ok(say && say.split(/\s+/).length <= 12, `${chart} says too much or nothing: ${say}, ${where}`)
        assert.ok(read && read.split(/\s+/).length <= 10, `${chart} has no short way to read it: ${read}, ${where}`)
      })
      assert.equal(await run(`document.querySelectorAll('[aria-expanded], details').length`), 0, `something opens: ${where}`)
      const seen = await run(`(${visible})()`)
      const most = tab === 'recap' ? 60 : 90
      assert.ok(seen.length <= most, `${seen.length} visible words, at most ${most}, ${where}: ${seen.join(' ')}`)
      if (tab === 'recap') assert.ok(charts.length >= 8, where)
      // No tap changes the height of a section. Marks are drawn again by some taps, so they are found by number.
      const heights = () => run(`[...document.querySelectorAll('#body > section')].map(s => Math.round(s.getBoundingClientRect().height))`)
      const before = await heights(), targets = `[...document.querySelectorAll('#body [role=button], #body button')]`
      for (let i = 0, n = await run(`${targets}.length`); i < n; i++) {
        await run(`${targets}[${i}].dispatchEvent(new MouseEvent('click', { bubbles: true }))`)
        assert.deepEqual(await heights(), before, `a tap moves the page: ${where}, ${await run(`${targets}[${i}].getAttribute('aria-label') || ${targets}[${i}].textContent`)}`)
      }
      assert.deepEqual(errors, [], where)
    }
  }
  console.log('page: all checks passed')
} finally {
  running.forEach(p => p.kill()); await wait(300); rmSync(tmp, { recursive: true, force: true, maxRetries: 5 })
}
process.exit(0)
