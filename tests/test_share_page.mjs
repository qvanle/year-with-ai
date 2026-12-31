// The dialog "Prepare to share" in a headless browser, by keyboard, on invented data. Usage: node tests/test_share_page.mjs
// SHOTS=folder also saves a picture of each step and of the covers. CHROME=/path/to/chrome picks the browser.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url)), tmp = mkdtempSync(join(tmpdir(), 'ywa-share-')), shots = process.env.SHOTS
const cached = () => [join(homedir(), 'Library/Caches/ms-playwright'), join(homedir(), '.cache/ms-playwright')].filter(existsSync)
  .flatMap(d => readdirSync(d, { recursive: true }).map(f => join(d, f))).filter(f => /\/(chrome-)?headless[-_]shell$/.test(f))
const browser = process.env.CHROME || cached().at(-1) || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(existsSync)
if (!browser) { console.log('share page: no Chrome found, set CHROME. Skipped.'); process.exit(0) }

const wait = ms => new Promise(r => setTimeout(r, ms))
async function until(what, f) { for (let i = 0; i < 100; i++) { try { const v = await f(); if (v) return v } catch {} await wait(100) } throw new Error('timed out: ' + what) }
const running = []
function start(cmd, args, env, pattern) {
  const p = spawn(cmd, args, { env: { ...process.env, ...env } }); running.push(p)
  let said = ''
  p.stdout.on('data', d => said += d); p.stderr.on('data', d => said += d)
  return until(cmd, () => said.match(pattern))
}

try {
  // DATA=folder takes invented data from there; without it a sample year is made.
  const data = `${tmp}/data`, env = { YEAR_WITH_AI_DATA: data }
  if (process.env.DATA) cpSync(process.env.DATA, data, { recursive: true })
  else {
    execFileSync('python3', [`${root}/tests/make_sample.py`, data, 'full'])
    execFileSync('python3', [`${root}/scripts/journey.py`, '--year', '2026'], { env: { ...process.env, ...env } })
    mkdirSync(`${data}/2026`, { recursive: true }); copyFileSync(`${root}/tests/sample_story.json`, `${data}/2026/story.json`)
  }
  const file = `${data}/2026/story.json`, story = JSON.parse(readFileSync(file, 'utf8'))
  const port = (await start('python3', ['-u', `${root}/scripts/serve.py`, '--year', '2026', '--port', '0'], env, /localhost:(\d+)/))[1]
  const debug = (await start(browser, ['--headless', '--mute-audio', '--remote-debugging-port=0', `--user-data-dir=${tmp}/profile`, '--no-first-run', 'about:blank'], {}, /DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/))[1]
  const page = await until('a page', async () => (await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()).find(t => t.type === 'page'))
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r)
  let id = 0, errors = []; const pending = new Map()
  ws.onmessage = e => {
    const m = JSON.parse(e.data)
    if (m.id) return pending.get(m.id)(m.result)
    if (m.method === 'Runtime.exceptionThrown' || m.params.type === 'error' && m.method === 'Runtime.consoleAPICalled' || m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(JSON.stringify(m.params).slice(0, 300))
  }
  const send = (method, params = {}) => new Promise(r => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
  const run = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable')

  const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700 })
  const KEYS = { Enter: [13, '\r'], Escape: [27], Tab: [9], ' ': [32, ' '], ArrowRight: [39] }
  const key = async k => {
    const [code, text] = KEYS[k], name = k === ' ' ? 'Space' : k
    await send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key: k, code: name, windowsVirtualKeyCode: code, text })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: name, windowsVirtualKeyCode: code }); await wait(60)
  }
  const focused = () => run(`(e => e.tagName + ' ' + (e.id || e.value || e.textContent.trim()))(document.activeElement)`)
  // Tab until the wanted thing has the focus, as a person without a mouse would.
  const tabTo = async test => { for (let i = 0; i < 90; i++) { if (await run(`(e => !!(${test}))(document.activeElement)`)) return; await key('Tab') } throw new Error('not reached by Tab: ' + test) }
  const press = async label => { await tabTo(`e.tagName === 'BUTTON' && e.textContent.trim() === ${JSON.stringify(label)}`); await key('Enter') }
  const heading = text => until(text, () => run(`document.querySelector('.share[open] h2')?.textContent === ${JSON.stringify(text)}`))
  const open = async (world = 'day') => {
    await send('Page.navigate', { url: 'about:blank' })
    await send('Page.navigate', { url: `http://localhost:${port}/?world=${world}#recap` })
    await until('the Share button', () => run(`!!document.getElementById('share') && !!document.querySelector('#body > *')`)); await wait(200)
  }
  const shot = async name => { if (shots) { await wait(350); writeFileSync(`${shots}/${name}.png`, Buffer.from((await send('Page.captureScreenshot')).data, 'base64')) } }
  const narrow = async where => assert.ok(await run(`(b => b.scrollWidth <= b.clientWidth)(document.querySelector('.share-body')) && document.documentElement.scrollWidth <= innerWidth`), 'sideways scroll: ' + where)
  if (shots) mkdirSync(shots, { recursive: true })

  // The whole way, by keyboard: each step at each size.
  const walk = async (world, width, height) => {
    const tag = `${world}-${width}`
    await size(width, height); await open(world)
    await tabTo(`e.id === 'share'`); await key('Enter'); await heading('What others will see')
    assert.ok(await run(`document.querySelector('.share').textContent.includes('Your messages, project names and keys are never on it.')`))
    await narrow(tag); await shot(`1-see-${tag}`)
    await key('Escape')
    assert.equal(await run(`document.querySelector('.share').open`), false, 'Escape closes')
    assert.equal(await focused(), 'BUTTON share', 'the focus returns')
    await key('Enter'); await heading('What others will see'); await press('Next')
    await heading('Show your stumbles to others?')
    assert.equal(await run(`document.querySelectorAll('.share input[type=radio]:checked').length`), 0, 'no answer filled in')
    assert.ok(await run(`document.querySelector('.share-foot .go').disabled`), 'no way on without an answer')
    await shot(`2-ask-${tag}`)
    await tabTo(`e.type === 'radio'`); await key(' ')
    assert.equal(await run(`document.querySelectorAll('.share-ticks input:checked').length`), story.stumbles.length)
    await narrow(tag); await shot(`3-ticks-${tag}`)
    await press('Next'); await heading('Your cover')
    await until('the live picture', () => run(`document.querySelector('canvas.share-cover').width === 1200`))
    await narrow(tag); await shot(`4-cover-${tag}`)
  }
  const finish = async (tag, stumbles) => {
    await press('Prepare')
    await until('the answer', () => run(`!!document.querySelector('.share-frame, .share-parts')`))
    if (await run(`!!document.querySelector('.share-parts')`)) {
      await narrow(tag); await shot(`5-check-${tag}`)
      if (!stumbles) assert.ok(await run(`document.querySelector('.share-foot .go').disabled`), 'each part needs an answer')
      await press('Keep all the others').catch(() => {})
      await press('Continue')
    }
    await heading('Ready')
    await until('the preview', () => run(`!!document.querySelector('.share-frame').contentDocument?.querySelector('#body > *')`))
    await until('the covers', () => run(`[...document.querySelectorAll('.share-covers canvas')].map(c => c.width + 'x' + c.height).join() === '1200x630,1080x1080'`))
    await wait(600)
  }

  await walk('day', 1440, 900)
  assert.deepEqual(errors, [])
  await finish('day-1440', true)

  // What a friend sees: the way to their own, on every tab. In the header, under the gate, and at the mirror.
  const invited = async () => {
    for (const tab of ['recap', 'journey', 'achievements', 'glimmers', 'stumbles', 'wisdom', 'character']) {
      await send('Page.navigate', { url: 'about:blank' })
      await send('Page.navigate', { url: `http://localhost:${port}/share/#${tab}` })
      const end = tab === 'character' ? '.mirror-make' : '.yours a'
      await until(`the invitation on ${tab}`, () => run(`!!document.getElementById('make') && !!document.querySelector('${end}')`))
      const links = await run(`[...document.querySelectorAll('#make, ${end}')].map(a => [a.href, a.target, a.rel].join(' '))`)
      assert.deepEqual(links, Array(2).fill('https://year-with-ai.rotexai.com/ _blank noopener'), tab)
      assert.equal(await run(`document.querySelectorAll('.yours').length`), tab === 'character' ? 0 : 1, tab)
    }
    await size(360, 740); await wait(300)
    assert.ok(await run(`document.documentElement.scrollWidth <= innerWidth && document.getElementById('sound').getBoundingClientRect().right <= innerWidth`), 'the header at 360')
    await size(1440, 900)
  }
  await invited()
  assert.deepEqual(errors, [])
  await walk('day', 1440, 900); await finish('day-1440', true)
  assert.ok(await run(`document.querySelector('.share').textContent.includes('Nothing is on the internet yet.')`))
  assert.equal(await run(`document.querySelector('.share-frame').contentDocument.getElementById('share')`), null, 'no button on the shared page')
  assert.equal(await run(`document.querySelector('.share-zip').getAttribute('href')`), 'share.html')
  assert.ok(await run(`fetch('share.html').then(r => r.text()).then(t => t.startsWith('<!doctype html>') && t.includes('const HELD'))`))
  await shot('6-ready-day-1440')
  const covers = async world => {
    await run(`document.querySelector('[data-world-pick=${world}]').click()`); await wait(900)
    for (const i of [0, 1]) {
      const url = await run(`document.querySelectorAll('.share-covers canvas')[${i}].toDataURL()`)
      assert.ok(url.length > 20000, 'the cover can be saved')
      if (!shots) continue
      const name = `cover-${i ? 'square' : 'wide'}-${world}`
      writeFileSync(`${shots}/${name}.png`, Buffer.from(url.split(',')[1], 'base64'))
      const small = await run(`(c => { const s = document.createElement('canvas'); s.width = 300; s.height = 300 * c.height / c.width; const x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, s.width, s.height); return s.toDataURL() })(document.querySelectorAll('.share-covers canvas')[${i}])`)
      writeFileSync(`${shots}/${name}-300.png`, Buffer.from(small.split(',')[1], 'base64'))
    }
  }
  await covers('day'); await covers('night')
  await run(`document.querySelector('.share-body').scrollTop = 9999`); await shot('7-ready-end-night-in-day-1440')

  if (shots) {
    await walk('day', 390, 800); await finish('day-390', true); await shot('6-ready-day-390')
    await run(`document.querySelector('.share-body').scrollTop = 9999`); await shot('7-ready-end-day-390')
    await walk('night', 1440, 900); await finish('night-1440', true); await shot('6-ready-night-1440')
  }

  // 360 px, stumbles off: every part to read again has its own answer.
  await size(360, 740); await open('night')
  await tabTo(`e.id === 'share'`); await key('Enter'); await heading('What others will see'); await press('Next')
  await tabTo(`e.type === 'radio'`); await key(' '); await key('ArrowRight')
  assert.equal(await run(`document.querySelector('.share input[type=radio]:checked').value`), 'no')
  await press('Next'); await heading('Your cover'); await narrow('360 cover')
  await finish('night-360', false); await narrow('360 ready'); await shot('6-ready-night-360')

  // Words that must not leave: the title, and a goal of the story.
  const refusal = async (change, title, line) => {
    const s = structuredClone(story); change(s); writeFileSync(file, JSON.stringify(s, null, 1))
    await size(width, 800); await open()
    await tabTo(`e.id === 'share'`); await key('Enter'); await press('Next'); await tabTo(`e.type === 'radio'`); await key(' '); await press('Next')
    await heading('Your cover')
    if (title) await run(`(e => { e.value = ${JSON.stringify(title)}; e.dispatchEvent(new Event('input')) })(document.getElementById('share-name'))`)
    await press('Prepare'); await heading('Nothing was made')
    assert.ok((await run(`[...document.querySelectorAll('.share-hits li')].map(l => l.textContent)`)).includes(line), line)
  }
  let width = 390
  errors = []
  await refusal(() => {}, 'see www.acme.com', 'Your cover title holds a web address. Change the title.')
  await refusal(s => s.lessons[1].title = 'Read www.acme.com', null, 'Lesson 2 holds a web address. Ask your AI to change it.')
  await shot('8-refused-day-390')
  assert.deepEqual(errors.filter(e => !e.includes('422')), [])
  console.log('share page: all checks passed')
} finally {
  running.forEach(p => p.kill()); await wait(300); rmSync(tmp, { recursive: true, force: true, maxRetries: 5 })
}
process.exit(0)
