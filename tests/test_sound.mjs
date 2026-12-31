// The sound of the place, in Chromium, Firefox and WebKit on invented data. Usage: node tests/test_sound.mjs
// Needs Playwright, as scroll_speed.mjs does: PLAYWRIGHT=/path/to/node_modules/playwright-core names it.
// SOUNDS=folder also renders a minute each of day, night, lake and bridge there as WAV files. A test cannot hear them.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const from = process.env.PLAYWRIGHT
const playwright = await import(from ? pathToFileURL(join(from, 'index.mjs')).href : 'playwright-core').catch(() => null)
if (!playwright) { console.log('sound: no Playwright, set PLAYWRIGHT. Skipped.'); process.exit(0) }

const root = fileURLToPath(new URL('..', import.meta.url)), tmp = mkdtempSync(join(tmpdir(), 'ywa-sound-')), data = `${tmp}/data`
const env = { ...process.env, YEAR_WITH_AI_DATA: data }
execFileSync('python3', [`${root}/tests/make_sample.py`, data, 'full'])
execFileSync('python3', [`${root}/scripts/journey.py`, '--year', '2026'], { env })
mkdirSync(`${data}/2026`, { recursive: true }); copyFileSync(`${root}/tests/sample_story.json`, `${data}/2026/story.json`)
copyFileSync(`${root}/tests/sample_story.vi.json`, `${data}/2026/story.vi.json`)
// The shared page as one file, under its own strict rules.
execFileSync('python3', ['-c', `
import sys; sys.path.insert(0, sys.argv[1]); import serve, share
share.share(2026, {"stumbles": False, "title": "", "facts": ["days_on", "chats", "messages"]})
open(sys.argv[2], "wb").write(serve.one_file(serve.DATA + "/2026/share/public"))`, `${root}/scripts`, `${tmp}/one.html`], { env })
const server = spawn('python3', ['-u', `${root}/scripts/serve.py`, '--year', '2026', '--port', '0'], { env })
const address = await new Promise(done => { let said = ''; for (const out of [server.stdout, server.stderr]) out.on('data', d => { const m = (said += d).match(/http:\/\/[^\s]+?:\d+/); if (m) done(m[0]) }) })

// Counts the live audio contexts and listens to what reaches the speakers.
const tap = () => {
  window.heard = []
  for (const name of ['AudioContext', 'webkitAudioContext']) if (window[name]) window[name] = class extends window[name] { constructor() { super(); window.heard.push(this) } }
  const connect = AudioNode.prototype.connect
  AudioNode.prototype.connect = function (to, ...more) {
    if (window.heard.includes(this.context) && to === this.context.destination) { this.context.ear ||= this.context.createAnalyser(); this.context.ear.fftSize = 2048; connect.call(this, this.context.ear); this.context.mute = this.context.createGain(); this.context.mute.gain.value = 0; connect.call(this.context.mute, to) }
    // Nobody at this computer hears a test: what would reach the speakers goes through a volume of zero.
    return connect.call(this, window.heard.includes(this.context) && to === this.context.destination ? this.context.mute : to, ...more)
  }
}
// (the browser itself is silent too, as far as each one can be told)
const SILENT = { chromium: { args: ['--mute-audio'] }, firefox: { firefoxUserPrefs: { 'media.volume_scale': '0.0' } } }
const contexts = page => page.evaluate(() => window.heard.length)
const state = page => page.evaluate(() => window.heard[0]?.state)
const level = page => page.evaluate(() => { const d = new Float32Array(2048); window.heard[0].ear.getFloatTimeDomainData(d); return Math.hypot(...d) / Math.sqrt(d.length) })
const sounds = async page => { await page.waitForFunction(() => window.heard[0]?.state === 'running', null, { timeout: 5000 }); await page.waitForTimeout(1500); assert.ok(await level(page) > .001, 'no sound') }
const quiet = async page => { await page.waitForFunction(() => window.heard[0].state === 'suspended', null, { timeout: 8000 }) }
const hide = (page, hidden) => page.evaluate(h => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })) }, hidden)
const pressed = page => page.getAttribute('#sound', 'aria-pressed')

async function open(browser, url, before = []) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } }), errors = []
  // (WebKit says the line about ResizeObserver when the road is drawn again after a change of tab, with or without sound.)
  const note = text => text.startsWith('ResizeObserver loop') || errors.push(text)
  page.on('pageerror', e => note(e.message)); page.on('console', m => m.type() === 'error' && note(m.text()))
  for (const f of [tap, ...before]) await page.addInitScript(f)
  await page.goto(url); await page.waitForSelector('#body > *')
  return { page, errors }
}

let failed = false
try {
  for (const engine of ['chromium', 'firefox', 'webkit']) {
    const browser = await playwright[engine].launch(SILENT[engine])
    try {
      let { page, errors } = await open(browser, `${address}/?world=day&lang=en#recap`)
      // The page starts silent, and stays so through anything but the speaker button.
      assert.equal(await pressed(page), 'false'); assert.equal(await page.getAttribute('#sound', 'aria-label'), 'Sound on')
      await page.mouse.click(5, 400); await page.keyboard.press('a'); await page.mouse.wheel(0, 1500)
      await page.click('#tab-journey'); await page.click('#world'); await page.waitForTimeout(1200); await page.click('#world'); await page.waitForTimeout(500)
      assert.equal(await contexts(page), 0, 'sound that nobody asked for')
      await page.click('#sound'); await sounds(page); assert.equal(await pressed(page), 'true'); assert.equal(await page.getAttribute('#sound', 'aria-label'), 'Sound off')
      for (const tab of ['journey', 'character']) { await page.evaluate(t => location.hash = t, tab); await page.waitForTimeout(1200) }
      await page.click('#world'); await page.waitForTimeout(2500); assert.ok(await level(page) > .001, 'no sound by night')
      for (let y = 0; y < 8000; y += 400) { await page.mouse.wheel(0, 400); await page.waitForTimeout(40) }
      await hide(page, true); await quiet(page); await hide(page, false); await sounds(page)
      await page.click('#sound'); await quiet(page); assert.equal(await pressed(page), 'false'); assert.equal(await page.getAttribute('#sound', 'aria-label'), 'Sound on')
      await page.mouse.click(5, 400); await page.waitForTimeout(300); assert.equal(await state(page), 'suspended', 'a click started it again')
      await page.reload(); await page.waitForSelector('#body > *')
      assert.equal(await pressed(page), 'false', 'off is remembered')
      await page.mouse.click(5, 400); await page.keyboard.press('a'); await page.waitForTimeout(500); assert.equal(await contexts(page), 0, 'sound while off')
      await page.focus('#sound'); await page.keyboard.press('Enter'); await sounds(page); assert.equal(await pressed(page), 'true')
      // Left on: the next visit says so, and begins at the first action, as browsers allow it no earlier.
      await page.reload(); await page.waitForSelector('#body > *'); await page.waitForTimeout(500)
      assert.equal(await pressed(page), 'true', 'on is remembered'); assert.equal(await contexts(page), 0, 'sound before the first action')
      await page.mouse.click(5, 400); await sounds(page)
      assert.deepEqual(errors, []); await page.close()

      // In Vietnamese; and for one who left it on, a first press on the button only turns it off.
      ;({ page, errors } = await open(browser, `${address}/?world=night&lang=vi#recap`))
      assert.equal(await page.getAttribute('#sound', 'aria-label'), 'Bật tiếng')
      await page.click('#sound'); await sounds(page); assert.equal(await page.getAttribute('#sound', 'aria-label'), 'Tắt tiếng')
      await page.reload(); await page.waitForSelector('#body > *')
      await page.click('#sound'); await page.waitForTimeout(300); assert.equal(await contexts(page), 0, 'started and stopped'); assert.equal(await page.getAttribute('#sound', 'aria-label'), 'Bật tiếng')
      assert.deepEqual(errors, []); await page.close()

      // A narrow phone holds all the header buttons; storage refused; no Web Audio.
      ;({ page, errors } = await open(browser, `${address}/?lang=en`, [() => { Storage.prototype.getItem = Storage.prototype.setItem = () => { throw new Error('refused') } }]))
      await page.setViewportSize({ width: 360, height: 740 })
      assert.ok(await page.evaluate(() => [...document.querySelectorAll('.bar button, .brand')].every(e => e.closest('.trail') || e.getBoundingClientRect().right <= innerWidth)), 'the header is too wide')
      await page.click('#sound'); await sounds(page); assert.deepEqual(errors, []); await page.close()
      ;({ page, errors } = await open(browser, `${address}/`, [() => { delete window.AudioContext; delete window.webkitAudioContext; window.AudioContext = window.webkitAudioContext = undefined }]))
      assert.equal(await page.$('#sound'), null); await page.mouse.click(5, 400); assert.deepEqual(errors, []); await page.close()

      ;({ page, errors } = await open(browser, pathToFileURL(`${tmp}/one.html`).href))
      await page.mouse.click(5, 400); await page.waitForTimeout(300); assert.equal(await contexts(page), 0, 'the one file starts silent')
      await page.click('#sound'); await sounds(page); assert.deepEqual(errors, []); await page.close()

      // Each action asks for its effect once, and none while the sound is off.
      ;({ page, errors } = await open(browser, `${address}/?world=day&lang=en#recap`, [() => { window.effects = []; addEventListener('sound-effect', e => window.effects.push(e.detail)) }]))
      const asked = async (what, act, wanted, ms = 900) => {
        await page.evaluate(() => window.effects.length = 0); await act(); await page.waitForTimeout(ms)
        const got = await page.evaluate(() => window.effects.filter(e => e !== 'step'))
        assert.deepEqual(got.sort(), [...wanted].sort(), what)
      }
      const column = '#body [data-chart] .hit[data-v]'
      // A real click in the middle of a mark.
      const press = async () => {
        await page.waitForSelector(column, { state: 'attached' })
        const [x, y] = await page.$eval(column, e => { e.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })
        await page.mouse.click(x, y)
      }
      const walks = async () => { for (let i = 0; i < 25; i++) { await page.mouse.wheel(0, 160); await page.waitForTimeout(60) } }
      const actions = async on => {
        const say = list => on ? list : []
        await asked('a tab', () => page.click('#tab-journey'), say(['tap', 'tab']), 1600)
        await asked('to night', () => page.click('#world'), say(['dusk']), 1600)
        await asked('to day', () => page.click('#world'), say(['dawn']), 1600)
        await asked('a mark in a chart', press, say(['note']))
        await asked('the same by keyboard', async () => { await page.focus('#body .hit[tabindex="0"]'); await page.keyboard.press('Enter') }, say(['note']))
        await asked('hover', () => page.locator(column).nth(1).hover({ force: true }), [])
        await page.evaluate(() => window.effects.length = 0); await walks()
        const steps = await page.evaluate(() => window.effects.filter(e => e === 'step').length)
        on ? assert.ok(steps >= 2 && steps <= 8, `steps while walking: ${steps}`) : assert.equal(steps, 0)
        await page.evaluate(() => location.hash = 'character'); await page.waitForTimeout(1500)
        await asked('the mirror', () => page.evaluate(() => scrollTo({ top: 1e6, behavior: 'instant' })), say(['shimmer']), 2000)
        await asked('the mirror again in the same visit', async () => { await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(600); await page.evaluate(() => scrollTo({ top: 1e6, behavior: 'instant' })) }, [], 2000)
        await page.evaluate(() => { location.hash = 'recap' }); await page.waitForTimeout(1500)
        await asked('the share button', () => page.click('#share'), say(['tap']))
        const next = () => page.click('.share-foot .go')
        await next(); await page.check('.share input[value=no]'); await next()
        await page.evaluate(() => window.effects.length = 0)
        await (async () => {
          await next(); await page.waitForSelector('.share-frame, .share-parts')
          if (await page.$('.share-parts')) { await page.$$eval('.share-parts input[value=keep]', all => all.forEach(e => e.click())); await next() }
          await page.waitForSelector('.share-frame'); await page.waitForTimeout(600)
        })()
        assert.equal(await page.evaluate(() => window.effects.filter(e => e === 'ready').length), 0, 'ready')   // only once it is on RotexAI (test_share_page)
        await page.click('.share-close')
      }
      await page.click('#sound'); await sounds(page)
      assert.deepEqual(await page.evaluate(() => window.effects), [], 'the press that starts the sound taps nothing')
      await actions(true)
      await page.click('#sound'); await page.reload(); await page.waitForSelector('#body > *')
      await page.evaluate(() => location.hash = 'recap'); await page.waitForTimeout(1200)
      await actions(false)
      assert.equal(await contexts(page), 0, 'a context while off')
      assert.deepEqual(errors, []); await page.close()
      console.log(`sound: ${engine} passed`)
    } catch (e) { failed = true; console.log(`sound: ${engine} FAILED`, e.message, e.stack) } finally { await browser.close() }
  }

  // Each loop meets its own beginning no more roughly than its samples meet one another; and the minutes to listen to.
  const browser = await playwright.chromium.launch(SILENT.chromium)
  const page = await browser.newPage(); await page.goto(`${address}/?world=day`); await page.waitForSelector('#body > *')
  for (const kind of ['day', 'night', 'lake', 'bridge']) {
    const got = await page.evaluate(async ([kind, wanted]) => {
      const { soundscape } = await import('./sound.js'), rate = 48000, ctx = new OfflineAudioContext(2, rate * 60, rate), loops = []
      const make = ctx.createBufferSource.bind(ctx)
      ctx.createBufferSource = () => { const s = make(), start = s.start.bind(s); s.start = (...a) => { if (s.loop) loops.push(s.buffer.getChannelData(0)); start(...a) }; return s }
      const scape = soundscape(ctx), here = { world: kind === 'night' ? 'night' : 'day', tab: kind === 'lake' ? 'character' : 'recap', near: 0 }
      scape.set(here, 0); scape.volume(1, .7, 0); scape.volume(0, .3, 58)
      // The bridge: the traveller comes to it, crosses at the half minute and goes on.
      if (kind === 'bridge') for (let t = 5; t < 56; t++) scape.set({ ...here, near: Math.exp(-(((t - 30) / 10) ** 2)) }, t)
      scape.fill(60)
      const out = await ctx.startRendering()
      const seams = loops.map(d => { let most = 0; for (let i = 1; i < d.length; i++) most = Math.max(most, Math.abs(d[i] - d[i - 1])); return Math.abs(d[0] - d[d.length - 1]) / most })
      if (!wanted) return { seams }
      const n = out.length, wav = new DataView(new ArrayBuffer(44 + n * 4)), side = [out.getChannelData(0), out.getChannelData(1)]
      const text = (at, s) => [...s].forEach((c, i) => wav.setUint8(at + i, c.charCodeAt(0)))
      text(0, 'RIFF'); wav.setUint32(4, 36 + n * 4, true); text(8, 'WAVEfmt '); wav.setUint32(16, 16, true); wav.setUint16(20, 1, true); wav.setUint16(22, 2, true)
      wav.setUint32(24, rate, true); wav.setUint32(28, rate * 4, true); wav.setUint16(32, 4, true); wav.setUint16(34, 16, true); text(36, 'data'); wav.setUint32(40, n * 4, true)
      for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) wav.setInt16(44 + i * 4 + c * 2, Math.max(-1, Math.min(1, side[c][i])) * 32767, true)
      const bytes = new Uint8Array(wav.buffer)
      let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768))
      return { seams, wav: btoa(s) }
    }, [kind, !!process.env.SOUNDS])
    assert.ok(got.seams.length && got.seams.every(s => s <= 1), `a seam in ${kind}: ${got.seams}`)
    if (got.wav) { mkdirSync(process.env.SOUNDS, { recursive: true }); writeFileSync(`${process.env.SOUNDS}/${kind}.wav`, Buffer.from(got.wav, 'base64')) }
  }
  // Each effect alone: its peak and its length. Twice within 80 ms is once, and no seventh joins six.
  const table = await page.evaluate(async wanted => {
    const { soundscape } = await import('./sound.js'), rate = 48000
    const wav = out => {
      const n = out.length, v = new DataView(new ArrayBuffer(44 + n * 4)), side = [out.getChannelData(0), out.getChannelData(1)]
      const text = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)))
      text(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true)
      v.setUint32(24, rate, true); v.setUint32(28, rate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); text(36, 'data'); v.setUint32(40, n * 4, true)
      for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) v.setInt16(44 + i * 4 + c * 2, Math.max(-1, Math.min(1, side[c][i])) * 32767, true)
      const bytes = new Uint8Array(v.buffer)
      let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768))
      return btoa(s)
    }
    const rows = []
    for (const [file, name, value, times = [0]] of [['step-grass', 'step', false], ['step-wood', 'step', true], ['walk', 'step', false, [0, .42, .84, 1.26, 1.68, 2.1]],
      ['tab', 'tab'], ['dusk', 'dusk'], ['dawn', 'dawn'], ['tap', 'tap'], ['note-low', 'note', 0], ['note-high', 'note', 1], ['shimmer', 'shimmer'], ['ready', 'ready']]) {
      let peak = 0, end = 0, out
      // (several runs, as each is shaped a little by chance)
      for (let run = 0; run < 5; run++) {
        const ctx = new OfflineAudioContext(2, rate * 5, rate), scape = soundscape(ctx)
        scape.volume(1, .001, 0)
        times.forEach((t, i) => scape.effect(name, file === 'walk' ? i > 2 && i < 5 : value, .05 + t))
        out = await ctx.startRendering()
        for (const c of [0, 1]) out.getChannelData(c).forEach((v, i) => { peak = Math.max(peak, Math.abs(v)); if (Math.abs(v) > .001) end = Math.max(end, i) })
      }
      const ctx = new OfflineAudioContext(2, end + rate / 10, rate), part = ctx.createBuffer(2, end + rate / 10, rate)
      for (const c of [0, 1]) part.copyToChannel(out.getChannelData(c).subarray(0, part.length), c)
      rows.push({ file, peak: 20 * Math.log10(peak), length: end / rate - .05, wav: wanted && wav(part) })
    }
    const scape = soundscape(new OfflineAudioContext(2, rate, rate))
    const limits = [scape.effect('tap', 0, 1) > 0, scape.effect('tap', 0, 1.05), scape.effect('tap', 0, 1.2) > 0,
      ['dusk', 'dawn', 'shimmer', 'ready', 'tab', 'note', 'step'].map(n => scape.effect(n, 0, 3) > 0)]
    return { rows, limits }
  }, !!process.env.SOUNDS)
  assert.deepEqual(table.limits, [true, 0, true, [true, true, true, true, true, true, false]])
  for (const { file, peak, length, wav } of table.rows) {
    console.log(`  ${file.padEnd(10)} peak ${peak.toFixed(1)} dBFS, ${length.toFixed(2)} s`)
    assert.ok(peak < -9, `${file} is too loud`)
    if (wav) { mkdirSync(`${process.env.SOUNDS}/effects`, { recursive: true }); writeFileSync(`${process.env.SOUNDS}/effects/${file}.wav`, Buffer.from(wav, 'base64')) }
  }
  // The music: no gap where the round comes back, day turns to night without a cut and within 3 s, the piece ends on
  // its home chord at the mirror, the effects ask for the chord that sounds, and all buffers stay under 40 MB.
  const music = await page.evaluate(async () => {
    const { soundscape } = await import('./sound.js'), rate = 24000
    const quiet = (d, from, to) => { // the longest stretch without sound, in seconds
      let run = 0, most = 0
      for (let i = from * rate; i + 2400 <= to * rate; i += 2400) {
        let sum = 0
        for (let j = i; j < i + 2400; j++) sum += d[j] * d[j]
        run = Math.sqrt(sum / 2400) < 3e-4 ? run + .1 : 0; most = Math.max(most, run)
      }
      return most
    }
    let bytes = 0
    const run = async (seconds, plan) => {
      const ctx = new OfflineAudioContext(1, rate * seconds, rate), make = ctx.createBuffer.bind(ctx)
      bytes = 0
      ctx.createBuffer = (channels, length, sr) => { bytes += channels * length * 4; return make(channels, length, sr) }
      const scape = soundscape(ctx, 'music')
      scape.volume(1, .001, 0)
      const chords = plan(scape)
      return { d: (await ctx.startRendering()).getChannelData(0), chords }
    }
    const here = { world: 'day', tab: 'recap', near: 0 }, names = f => Math.round(69 + 12 * Math.log2(f / 440)) % 12
    const round = await run(130, s => { s.set(here, 0); s.fill(130) })
    const night = await run(30, s => { s.set(here, 0); s.fill(10); s.set({ ...here, world: 'night' }, 10); s.fill(30); return [s.chord(5, 48, 3).map(names), s.chord(26, 48, 3).map(names)] })
    const end = await run(40, s => { s.set(here, 0); s.fill(10); s.set({ ...here, tab: 'character', end: true }, 10); s.fill(40); return s.chord(30, 48, 3).map(names) })
    // Everything on one context: both worlds, the water, every effect.
    await run(40, s => {
      s.set({ ...here, tab: 'character', near: 1 }, 0); s.fill(20); s.set({ ...here, world: 'night', near: 1 }, 20); s.fill(40)
      for (const [i, name] of ['step', 'tab', 'dusk', 'dawn', 'tap', 'shimmer', 'ready'].entries()) s.effect(name, 0, 1 + i * 3)
      for (let i = 0; i <= 6; i++) s.effect('note', i / 6, 25 + i)
    })
    return { round: quiet(round.d, 1, 129), night: quiet(night.d, 1, 29), chords: night.chords, ended: quiet(end.d, 25, 40), before: quiet(end.d, 1, 16), home: end.chords, bytes }
  })
  assert.ok(music.round < .5, `a gap in the music: ${music.round} s`)
  assert.ok(music.night < .5, `a cut at nightfall: ${music.night} s`)
  assert.ok(music.before < .5 && music.ended > 10, `the ending: ${music.before} ${music.ended}`)
  assert.deepEqual([...music.home].sort((a, b) => a - b), [2, 6, 9], 'ends on D major')
  assert.deepEqual(music.chords, [[7, 11, 2], [6, 9, 1]], 'the chord that sounds: G in the second bar by day, F# minor in the eighth by night')
  console.log(`  buffers ${(music.bytes / 1e6).toFixed(1)} MB`)
  assert.ok(music.bytes < 40e6, 'the buffers are too large')
  await browser.close()
  if (!failed) console.log('sound: all checks passed')
} finally { server.kill(); rmSync(tmp, { recursive: true, force: true }) }
process.exit(failed ? 1 : 0)
