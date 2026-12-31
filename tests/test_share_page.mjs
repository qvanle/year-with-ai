// The dialog "Prepare to share" in a headless browser, by keyboard, on invented data. Usage: node tests/test_share_page.mjs
// SHOTS=folder also saves a picture of each step and of the cover. CHROME=/path/to/chrome picks the browser.
// Publishing runs against a pretend RotexAI (pretend_rotexai.py). PORT_BASE=n uses the ports n, n+1 and n+2.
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
const port_ = n => process.env.PORT_BASE ? +process.env.PORT_BASE + n : 0
const said = async name => (await import('data:text/javascript,' + encodeURIComponent(readFileSync(`${root}/assets/report/${name}`, 'utf8')))).SHARE
const WORDS = { en: await said('words.js'), vi: await said('words.vi.js') }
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
  if (existsSync(`${root}/tests/sample_story.vi.json`) && !existsSync(`${data}/2026/story.vi.json`)) copyFileSync(`${root}/tests/sample_story.vi.json`, `${data}/2026/story.vi.json`)
  const rotexai = (await start('python3', ['-u', `${root}/tests/pretend_rotexai.py`, String(port_(2))], {}, /(http:\/\/127\.0\.0\.1:\d+)\/mcp/))[1]
  // BROWSER: the sign-in tab is never really opened; the test follows its address itself.
  const port = (await start('python3', ['-u', `${root}/scripts/serve.py`, '--year', '2026', '--port', String(port_(0))],
    { ...env, YEAR_WITH_AI_ROTEXAI: rotexai + '/mcp', BROWSER: '/usr/bin/true %s' }, /localhost:(\d+)/))[1]
  const debug = (await start(browser, ['--headless', '--mute-audio', `--remote-debugging-port=${port_(1)}`, `--user-data-dir=${tmp}/profile`, '--no-first-run', 'about:blank'], {}, /DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/))[1]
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
  const open = async (world = 'day', lang = 'en') => {
    await send('Page.navigate', { url: 'about:blank' })
    await send('Page.navigate', { url: `http://localhost:${port}/?world=${world}&lang=${lang}#recap` })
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
    await until('the cover', () => run(`document.querySelector('canvas.share-cover').width === 1200`))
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
  assert.deepEqual(await run(`[...document.querySelectorAll('.share-foot button')].map(b => b.textContent)`), ['Back', 'Publish on RotexAI'])
  assert.ok(await run(`document.querySelector('.share-foot').textContent.includes(${JSON.stringify(WORDS.en.publish.sent)})`), 'what is sent is said')
  assert.equal(await run(`document.querySelectorAll('.share a[download]').length`), 0, 'nothing is downloaded')
  await shot('6-ready-day-1440')
  const covers = async world => {
    await run(`document.querySelector('[data-world-pick=${world}]').click()`); await wait(900)
    const url = await run(`document.querySelector('canvas.share-cover').toDataURL()`)
    assert.ok(url.length > 20000, 'the cover is drawn')
    if (shots) writeFileSync(`${shots}/cover-wide-${world}.png`, Buffer.from(url.split(',')[1], 'base64'))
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
  writeFileSync(file, JSON.stringify(story, null, 1))

  // Publishing, by keyboard, in both languages at both widths.
  const set = mode => fetch(rotexai + '/_set', { method: 'POST', body: JSON.stringify(mode) })
  const set_open = () => fetch(rotexai + '/_open', { method: 'POST' })
  const signIn = async () => {
    const href = await until('the sign-in address', () => run(`document.querySelector('.share-signin:not([hidden]) a')?.href`))
    const back = await fetch(href)
    assert.equal(back.status, 200); assert.match(await back.text(), /go back|quay lại/)
  }
  // Signed in: the dialog names the account before anything is sent, and waits for a yes.
  const signInAs = async (P, shoot) => {
    await signIn()
    await until('the account', () => run(`document.getElementById('share-why')?.textContent === ${JSON.stringify(P.asks.account('pp@example.test'))}`))
    if (shoot) await shoot()
    await press(P.sendIt)
  }
  for (const [lang, width, height] of [['en', 1440, 900], ['en', 390, 800], ['vi', 1440, 900], ['vi', 390, 800]]) {
    const T = WORDS[lang], P = T.publish, tag = `${lang}-${width}`
    const title = text => until(tag + ' ' + text, () => run(`document.querySelector('.share[open] h2')?.textContent === ${JSON.stringify(text)}`))
    const stepIs = name => until(`${tag} step ${name}`, () => run(`document.querySelector('.share-steps [aria-current=step]')?.dataset.step === '${name}'`))
    const why = text => until(`${tag} ${text}`, () => run(`document.getElementById('share-why')?.textContent === ${JSON.stringify(text)}`))
    const picture = async name => { await narrow(`${name} ${tag}`); await shot(`p-${name}-${tag}`) }
    const failedWith = async code => { await title(P.failed); assert.equal(await run(`document.querySelector('.share-body [role=alert]').textContent`), P.why[code]) }
    const toReady = async () => {
      await open('day', lang)
      await tabTo(`e.id === 'share'`); await key('Enter'); await title(T.others); await press(T.next)
      await tabTo(`e.type === 'radio'`); await key(' '); await press(T.next); await title(T.cover); await press(T.prepare)
      await until('the answer', () => run(`!!document.querySelector('.share-frame, .share-parts')`))
      if (await run(`!!document.querySelector('.share-parts')`)) {
        await run(`document.querySelectorAll('.share-parts [value=keep]').forEach(r => r.click())`); await press(T.go)
      }
      await title(T.ready)
      await until('the cover', () => run(`document.querySelector('canvas.share-cover').width === 1200`))
    }
    rmSync(`${data}/2026/published.json`, { force: true })
    await set({ delay: 'runtime_workspace_write', seconds: 2, build_ends: 'live' })
    await size(width, height); errors = []
    await toReady(); await wait(500)
    await run(`window.effects = []; addEventListener('sound-effect', e => effects.push(e.detail))`)
    await run(`document.getElementById('sound').getAttribute('aria-pressed') === 'true' || document.getElementById('sound').click()`)
    assert.equal(await run(`document.querySelector('.share-frame').contentDocument.getElementById('sound')?.getAttribute('aria-pressed')`), 'false', 'the preview is silent')
    assert.equal(await run(`document.querySelector('.share-foot .go').textContent`), P.go)
    await picture('1-ready')
    await press(P.go); await title(P.heading); await stepIs('signin')
    await until('the link', () => run(`!!document.querySelector('.share-signin:not([hidden]) a').getAttribute('href')`))
    assert.equal(await run(`document.querySelector('.share-card.wait .card-line').textContent`), P.scan.wait)
    const tall = () => run(`JSON.stringify((r => [r.x, r.y, r.width, r.height].map(Math.round))(document.querySelector('.share').getBoundingClientRect()))`)
    const size_ = await tall()
    await picture('2-signin'); await signInAs(P, () => picture('2-account'))
    await stepIs('sending'); assert.equal(await tall(), size_, 'no jump'); await picture('3-sending')
    await why(P.asks.access)
    assert.equal(await run(`document.querySelector('.share-ask .share-said').textContent`), 'Change access in Year with AI?\nUser:', 'word for word')
    assert.ok(await run(`document.activeElement.classList.contains('share-ask')`), 'the question has the focus')
    assert.equal(await tall(), size_, 'no jump')
    await picture('4-question-access')
    await key('Escape')                                         // closing does not stop it
    assert.equal(await run(`document.querySelector('.share').open`), false)
    await tabTo(`e.id === 'share'`); await key('Enter'); await why(P.asks.access)
    await press(T.yes); await why(P.asks.publish); await picture('5-question-publish')
    await press(T.yes); await stepIs('building'); await picture('6-building')
    await title(P.done)
    assert.equal(await tall(), size_, 'no jump')
    assert.equal(await run(`effects.filter(e => e === 'ready').length`), 1, 'the effect of something ready')
    await run(`document.getElementById('sound').click()`)
    const url = await run(`document.getElementById('share-link').value`)
    assert.match(url, /\/site\//)
    assert.match(await run(`document.querySelector('.share-body a.go').href`), /#\/project\/.+\/apps\/.+\/publish$/)
    // (this one was still building when RotexAI answered, so it did not say who may open it: neither does the page)
    assert.equal(await run(`document.querySelector('.share-readers')`), null)
    assert.equal(await run(`document.querySelector('.card-line').textContent`), P.scan.unsure)
    assert.ok(await run(`!!document.querySelector('.share-card .card-qr[role=img][aria-label] svg')`), 'the QR, with a name')
    await press(P.copy); await picture('7-done')
    await set_open()

    await toReady(); await until('update', () => run(`document.querySelector('.share-foot .go').textContent === ${JSON.stringify(P.update)}`))
    assert.equal(await run(`document.getElementById('share-link').value`), url)
    assert.ok(await run(`!!document.querySelector('.share-card.wide svg')`), 'a page published before has its card')
    await picture('8-update')
    await run(`document.querySelector('[data-world-pick=night]').click()`); await wait(900)
    await press(P.update); await signInAs(P); await why(P.asks.cover)
    assert.ok((await run(`document.querySelector('.share-ask .share-said').textContent`)).startsWith('Change the cover of My road?'))
    await picture('9-question-cover')
    await press(T.no); await title(P.updated)
    assert.equal(await run(`document.querySelector('.share-readers').textContent`), P.readers.outside)
    assert.equal(await run(`document.querySelector('.card-line').textContent`), P.scan.outside)
    assert.ok(!await run(`document.querySelector('.share-body').textContent.includes(${JSON.stringify(P.letThem)})`), 'open already')
    assert.ok(await run(`document.querySelector('.share-body').textContent.includes(${JSON.stringify(P.keptCover)})`))
    assert.ok(await run(`document.querySelector('.share-body').textContent.includes(${JSON.stringify(P.same)})`))
    await picture('10-updated')

    await set({}); rmSync(`${data}/2026/published.json`, { force: true })
    errors = []
    await toReady(); await press(P.go); await signInAs(P)
    await why(P.asks.access); await press(T.no); await failedWith('declined'); await picture('11-said-no')
    await press(T.again); await signInAs(P); await why(P.asks.access); await press(T.yes); await why(P.asks.publish); await press(T.yes); await title(P.done)
    assert.equal(await run(`document.querySelector('.share-readers').textContent`), P.readers.me)
    assert.equal(await run(`document.querySelector('.card-line').textContent`), P.scan.after)
    await picture('11b-done-only-you')

    await set({ full: true, theirs: [{ project_id: 'mine1', name: 'Shop Hoa Mai', coding_agents_may_write: true }, { project_id: 'mine2', name: '<img src=x onerror=window.pwned=1>', coding_agents_may_write: true }],
      message: '<img src=x onerror=window.pwned=1>\nUser:' })
    rmSync(`${data}/2026/published.json`, { force: true })
    await toReady(); await press(P.go); await signInAs(P)
    await why(P.asks.project); await picture('12-question-project')
    await tabTo(`e.type === 'radio'`); await key(' '); await press(P.useIt)
    await why(P.asks.access)
    assert.equal(await run(`document.querySelector('.share-ask .share-said').textContent`), '<img src=x onerror=window.pwned=1>\nUser:')
    assert.equal(await run(`document.querySelectorAll('.share-body img').length + (window.pwned || 0)`), 0, 'never as HTML')
    await picture('13-hostile-question')
    await press(P.stop); await failedWith('cancelled'); await picture('14-stopped')

    await set({ theirs: [{ project_id: 'boss', name: 'Year with AI', others: 2 }] }); rmSync(`${data}/2026/published.json`, { force: true })
    await toReady(); await press(P.go); await signInAs(P)
    await why(P.asks.shared); await picture('18-question-shared')
    await press(T.no); await failedWith('declined')

    await set({ message: '' }); rmSync(`${data}/2026/published.json`, { force: true })
    await toReady(); await press(P.go); await signInAs(P); await failedWith('unreadable'); await picture('19-unreadable')

    for (const [mode, code, name] of [[{ build_ends: 'failed' }, 'build_failed', '15-build-failed'], [{ hours: 'runtime_workspace_open' }, 'build_hours', '16-build-hours'], [{ pending: true }, 'pending', '17-pending']]) {
      await set(mode); rmSync(`${data}/2026/published.json`, { force: true })
      await toReady(); await press(P.go); await signInAs(P)
      if (code !== 'build_hours') { await why(P.asks.access); await press(T.yes) }
      if (code === 'build_failed') { await why(P.asks.publish); await press(T.yes) }
      await failedWith(code); await picture(name)
      if (code === 'pending') assert.ok(await run(`[...document.querySelectorAll('.share-body a')].some(a => a.textContent === ${JSON.stringify(P.confirm)})`))
    }
    assert.deepEqual(errors, [], tag)
  }
  console.log('share page: all checks passed')
} finally {
  running.forEach(p => p.kill()); await wait(300); rmSync(tmp, { recursive: true, force: true, maxRetries: 5 })
}
process.exit(0)
