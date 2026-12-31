// How smoothly the long tabs scroll, beside an empty page of the same height on the same machine at the same moment.
// Usage: node tests/scroll_speed.mjs [rounds]. Needs Playwright with its Firefox and WebKit, which the skill itself does
// not: PLAYWRIGHT=/path/to/node_modules/playwright-core names it. Numbers from a busy machine say little.
// SOUND=1 presses the speaker button first, so that the page scrolls with its sound on.
import { execFileSync, spawn } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { loadavg, tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const from = process.env.PLAYWRIGHT
const playwright = await import(from ? pathToFileURL(join(from, 'index.mjs')).href : 'playwright-core').catch(() => null)
if (!playwright) { console.log('scroll speed: no Playwright, set PLAYWRIGHT. Skipped.'); process.exit(0) }

const root = fileURLToPath(new URL('..', import.meta.url)), data = mkdtempSync(join(tmpdir(), 'ywa-scroll-'))
const env = { ...process.env, YEAR_WITH_AI_DATA: data }, rounds = +process.argv[2] || 3
execFileSync('python3', [`${root}/tests/make_sample.py`, data, 'full'])
execFileSync('python3', [`${root}/scripts/journey.py`, '--year', '2026'], { env })
mkdirSync(`${data}/2026`, { recursive: true }); copyFileSync(`${root}/tests/sample_story.json`, `${data}/2026/story.json`)
const server = spawn('python3', ['-u', `${root}/scripts/serve.py`, '--year', '2026', '--port', '0'], { env })
const address = await new Promise(done => { let said = ''; for (const out of [server.stdout, server.stderr]) out.on('data', d => { const m = (said += d).match(/http:\/\/[^\s]+?:\d+/); if (m) done(m[0]) }) })

// Scrolls 40 px at each frame and says how long each frame took.
const scroll = () => new Promise(done => {
  const took = [], room = document.documentElement.scrollHeight - innerHeight
  let last, i = 0
  const frame = now => { if (last) took.push(now - last); last = now; scrollTo({ top: Math.min(room, ++i * 40), behavior: 'instant' }); i < 90 ? requestAnimationFrame(frame) : done(took) }
  scrollTo(0, 0); setTimeout(() => requestAnimationFrame(frame), 100)
})

// Nobody at this computer hears a test: what would reach the speakers goes through a volume of zero.
const mute = () => { const connect = AudioNode.prototype.connect
  AudioNode.prototype.connect = function (to, ...more) { const c = this.context
    if (to !== c.destination || c instanceof OfflineAudioContext) return connect.call(this, to, ...more)
    if (!c.mute) { c.mute = c.createGain(); c.mute.gain.value = 0; connect.call(c.mute, to) }
    return connect.call(this, c.mute) } }

let slow = false
try {
  for (const engine of ['firefox', 'webkit']) {
    const browser = await playwright[engine].launch(engine === 'firefox' ? { firefoxUserPrefs: { 'media.volume_scale': '0.0' } } : {})
    for (const [width, height] of [[1440, 900], [390, 844]]) for (const tab of ['recap', 'character']) {
      const got = { blank: [], page: [] }, seen = []
      let tall = 6000
      for (let r = 0; r < rounds; r++) for (const what of ['page', 'blank']) {
        const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 })
        await page.addInitScript(mute)
        if (what === 'page') {
          await page.goto(`${address}/?world=day#${tab}`); await page.waitForSelector('#body > *')
          seen.push(await page.evaluate(() => performance.now()))
          if (process.env.SOUND) await page.click('#sound')
          await page.waitForTimeout(1500); tall = await page.evaluate(() => document.documentElement.scrollHeight)
        } else await page.setContent(`<body style="height:${tall}px;background:#a6d3b0">x`)
        got[what].push(...await page.evaluate(scroll)); await page.close()
      }
      const fps = t => 1000 * t.length / t.reduce((a, b) => a + b, 0), share = fps(got.page) / fps(got.blank)
      slow ||= share < .85
      console.log(`${engine.padEnd(7)} ${String(width).padStart(4)} ${tab.padEnd(9)} ${fps(got.page).toFixed(0)} fps, empty page ${fps(got.blank).toFixed(0)}, slowest frame ${Math.max(...got.page).toFixed(0)} ms, first sight ${Math.round(Math.max(...seen))} ms`)
    }
    await browser.close()
  }
} finally { server.kill(); rmSync(data, { recursive: true, force: true }) }
console.log(`load ${loadavg()[0].toFixed(0)}. ${slow ? 'scroll speed: SLOWER than 85% of an empty page' : 'scroll speed: within 15% of an empty page'}`)
process.exit(slow ? 1 : 0)
