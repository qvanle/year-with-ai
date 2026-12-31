// share.html, the page as one file, opened from the disk in a headless browser: every tab, both languages, no errors,
// no request to anywhere. Usage: node tests/test_one_file.mjs my-year-with-ai.html   (test_share.py runs it)
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const cached = () => [join(homedir(), 'Library/Caches/ms-playwright'), join(homedir(), '.cache/ms-playwright')].filter(existsSync)
  .flatMap(d => readdirSync(d, { recursive: true }).map(f => join(d, f))).filter(f => /\/(chrome-)?headless[-_]shell$/.test(f))
const browser = process.env.CHROME || cached().at(-1) || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(existsSync)
if (!browser) { console.log('one file: no Chrome found, set CHROME. Skipped.'); process.exit(0) }

const file = pathToFileURL(resolve(process.argv[2])).href, tmp = mkdtempSync(join(tmpdir(), 'ywa-one-'))
const wait = ms => new Promise(r => setTimeout(r, ms))
async function until(what, f) { for (let i = 0; i < (process.env.CI ? 400 : 100); i++) { try { const v = await f(); if (v) return v } catch {} await wait(100) } throw new Error('timed out: ' + what) }
const running = spawn(browser, ['--headless', '--mute-audio', '--remote-debugging-port=0', `--user-data-dir=${tmp}`, '--no-first-run', ...(process.env.CI ? ['--no-sandbox', '--disable-dev-shm-usage'] : []), 'about:blank'])   // GitHub's machines let no program make its own sandbox
try {
  let said = ''; running.stderr.on('data', d => said += d)
  const port = (await until('the browser', () => said.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/)))[1]
  const page = await until('a page', async () => (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'))
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r)
  let id = 0; const pending = new Map(), errors = [], asked = []
  ws.onmessage = e => {
    const m = JSON.parse(e.data)
    if (m.id) return pending.get(m.id)(m.result)
    if (m.method === 'Network.requestWillBeSent') asked.push(m.params.request.url)
    if (m.method === 'Runtime.exceptionThrown' || m.params.type === 'error' && m.method === 'Runtime.consoleAPICalled' || m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(JSON.stringify(m.params).slice(0, 400))
  }
  const send = (method, params = {}) => new Promise(r => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
  const run = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true })).result.value
  for (const d of ['Runtime', 'Log', 'Page', 'Network']) await send(d + '.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 800, deviceScaleFactor: 1, mobile: false })

  const tabs = ['recap', 'journey', 'achievements', 'character', 'glimmers', 'stumbles', 'wisdom']
  for (const lang of ['en', 'vi']) {
    await send('Page.navigate', { url: 'about:blank' })
    await send('Page.navigate', { url: `${file}?lang=${lang}#recap` })
    await until(`the page in ${lang}: ${errors.join()}`, () => run(`document.documentElement.lang === '${lang}' && !!document.querySelector('#body > *')`))
    assert.ok(await run(`!!document.getElementById('lang') && !document.getElementById('share')`), 'both languages, and no Share button')
    for (const tab of tabs) {
      await run(`location.hash = '${tab}'`)
      await until(`${tab} in ${lang}: ${errors.join()}`, () => run(`document.getElementById('tab-${tab}').getAttribute('aria-selected') === 'true' && !!document.querySelector('#body > *') && !document.querySelector('#body > .loading')`))
      await wait(150)
      if (tab === 'character') await until(`the mirror at the end of ${tab} in ${lang}: ${errors.join()}`, () => run(`!!document.querySelector('.mirror .mirror-share') && !!document.querySelector('.mirror .mirror-start')`))
      else assert.equal(await run(`document.querySelectorAll('.mirror').length`), 0, `a mirror on ${tab}`)
    }
    assert.ok(await run(`document.fonts.check('600 20px "Plus Jakarta Sans"')`), 'the font is in the file')
    if (process.env.SHOTS) writeFileSync(`${process.env.SHOTS}/one-file-${lang}.png`, Buffer.from((await send('Page.captureScreenshot')).data, 'base64'))
  }
  assert.deepEqual(errors, [])
  assert.deepEqual(asked.filter(u => !/^(file|data|blob):/.test(u) && u !== 'about:blank'), [], 'no request to anywhere')
  assert.ok(asked.filter(u => u.startsWith('file:')).every(u => u.split(/[?#]/)[0] === file), 'no other file is read')
  console.log('one file: all tabs open from the disk in both languages')
} finally {
  running.kill(); await wait(300); rmSync(tmp, { recursive: true, force: true })
}
