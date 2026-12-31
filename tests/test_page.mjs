// Opens every tab in a headless browser, with the three kinds of history in both worlds. Usage: node tests/test_page.mjs
// In both languages. Fails on console errors, sideways scroll, cut or overlapping words, English on the Vietnamese page, or an empty tab. CHROME=/path/to/chrome picks the browser.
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

// Everything a person reads or hears on the Vietnamese page that is not Vietnamese. A syllable without its marks has one
// start, up to three vowels and one of a few endings, which English words mostly do not.
function foreign() {
  const syllable = /^(ngh|ng|nh|ch|gh|gi|kh|ph|th|tr|qu|[bcdghklmnpqrstvx])?[aeiouy]{1,3}(ng|nh|ch|[cmnpt])?$/
  const out = [document.title], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let n; (n = walk.nextNode());) if (!n.parentElement.closest('script, style, #lang, .code, b')) out.push(n.textContent)
  for (const e of document.querySelectorAll('[aria-label]:not(#lang), [title]')) out.push(e.getAttribute('aria-label') || e.getAttribute('title'))
  const fine = /^(RotexAI|Rotex|AI|journey|py|git|k|file|[MPCFWHRB]{4}|[MPCFWHRB]|T|Th|CN)$/
  return [...new Set(out.flatMap(t => t.match(/\p{L}+/gu) || []).filter(w => !fine.test(w) && !syllable.test(w.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd'))))]
}
// Words that stick out of their box or their drawing, or lie on one another. A text's box is higher than its letters,
// so lines that are stacked may share a little of it.
function crowded() {
  const out = [], box = e => e.getBoundingClientRect()
  for (const e of document.querySelectorAll('header *, #panel *')) {
    if (e.closest('svg, .sr, .trail') || !e.getClientRects().length || !e.clientWidth || !e.textContent.trim()) continue
    if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible') out.push('cut: ' + e.textContent.slice(0, 40))
    const r = box(e); if (e.children.length === 0 && (r.right > innerWidth + 1 || r.left < -1)) out.push('off the page: ' + e.textContent.slice(0, 40))
  }
  for (const svg of document.querySelectorAll('#body svg')) {
    const s = box(svg), texts = [...svg.querySelectorAll('text')].filter(t => t.textContent.trim() && t.getClientRects().length)
    texts.forEach((t, i) => {
      const a = box(t)
      if (a.left < s.left - 2 || a.right > s.right + 2) out.push(`out of its drawing: ${t.textContent} by ${Math.round(Math.max(s.left - a.left, a.right - s.right))}px in ${svg.closest('[data-chart]')?.dataset.chart || svg.getAttribute('class')}`)
      for (const u of texts.slice(i + 1)) { const b = box(u); if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > .45 * Math.min(a.height, b.height)) out.push(`overlap: ${t.textContent} / ${u.textContent}`) }
    })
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
  const run = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true })).result.value
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable')
  const size = width => send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: width < 700 })
  await size(360)

  const tabs = ['recap', 'journey', 'achievements', 'glimmers', 'stumbles', 'wisdom', 'character']
  for (const kind of ['full', 'short', 'nocode']) {
    const data = `${tmp}/${kind}`, env = { YEAR_WITH_AI_DATA: data }
    execFileSync('python3', [`${root}/tests/make_sample.py`, data, kind])
    execFileSync('python3', [`${root}/scripts/journey.py`, '--year', '2026'], { env: { ...process.env, ...env } })
    mkdirSync(`${data}/2026`, { recursive: true }); copyFileSync(`${root}/tests/sample_story.json`, `${data}/2026/story.json`)
    // One history has an English story only: no switch, and Vietnamese is never half shown.
    if (kind !== 'nocode') copyFileSync(`${root}/tests/sample_story.vi.json`, `${data}/2026/story.vi.json`)
    const port = await freePort()
    await start('python3', [`${root}/scripts/serve.py`, '--year', '2026', '--port', String(port)], env, /localhost/)
    await until('the server', async () => (await fetch(`http://localhost:${port}/data.json`)).ok)
    for (const lang of kind === 'nocode' ? ['en'] : ['en', 'vi']) for (const world of ['day', 'night']) for (const tab of tabs) {
      const where = `${kind}, ${lang}, ${world}, ${tab}`, long = lang === 'vi' ? 1.7 : 1
      await send('Page.navigate', { url: 'about:blank' })
      await send('Page.navigate', { url: `http://localhost:${port}/?world=${world}&lang=${lang}#${tab}` })
      await until(where, () => run(`!!document.querySelector('#body > *')`)); await wait(150)
      assert.ok(await run(`document.getElementById('body').innerText.trim().length`) > 40, `empty tab: ${where}`)
      assert.equal(await run(`[...document.querySelectorAll('.fluid')].filter(e => !e.querySelector('svg')).length`), 0, `a picture is missing: ${where}`)
      assert.doesNotMatch(await run(`document.getElementById('body').textContent`), /\[object|undefined|NaN/, where)
      // The person's own page never invites them to make one.
      assert.equal(await run(`document.querySelectorAll('#make, .yours, .mirror-make').length`), 0, `an invitation on the own page, ${where}`)
      // The mirror stands at the end of Character, and on no other tab.
      if (tab === 'character') await until(`the mirror, ${where}`, () => run(`!!document.querySelector('.mirror .mirror-share') && !!document.querySelector('.mirror .mirror-start')`))
      else assert.equal(await run(`document.querySelectorAll('.mirror').length`), 0, `a mirror, ${where}`)
      assert.ok(await run('document.documentElement.scrollWidth') <= 360, `sideways scroll: ${where}`)
      assert.deepEqual(errors, [], where)
      assert.equal(await run('document.documentElement.lang'), lang, where)
      assert.equal(await run(`!!document.getElementById('lang')`), kind !== 'nocode', `the switch, ${where}`)
      if (lang === 'vi') assert.deepEqual(await run(`(${foreign})()`), [], `not Vietnamese: ${where}`)
      if (world === 'day') for (const width of [1440, 1217, 768, 390, 360]) {
        await size(width); await wait(250)
        assert.ok(await run('document.documentElement.scrollWidth') <= width, `sideways scroll at ${width}: ${where}`)
        assert.deepEqual(await run(`(${crowded})()`), [], `crowded at ${width}: ${where}`)
      }
      // Every chart says what it shows in whole sentences; nothing opens or closes, and no button turns pages.
      const charts = await run(`[...document.querySelectorAll('[data-chart]')].map(p => [p.dataset.chart, p.querySelector('.say')?.textContent || '', p.querySelector('.read')?.textContent || ''])`)
      charts.forEach(([chart, say, read]) => {
        // The verdicts carry the sentences of the story; strengths and shadows have none of their own.
        if (!['good', 'gap', 'next', 'strengths', 'shadows', 'mate', 'kind'].includes(chart)) assert.ok(say && say.split(/\s+/).length <= 25 * long, `${chart} says too much or nothing: ${say}, ${where}`)
        assert.ok(read.split(/\s+/).length <= 14 * long, `${chart} says too long how to read it: ${read}, ${where}`)
      })
      assert.equal(await run(`document.querySelectorAll('[aria-expanded], details').length`), 0, `something opens: ${where}`)
      assert.equal(await run(`[...document.querySelectorAll('#body button')].filter(b => /^(Next|Previous|Sau|Trước)$/.test(b.textContent)).length`), 0, `a button turns pages: ${where}`)
      if (tab === 'recap') assert.ok(charts.length >= 8, where)
      // A short history shows no empty parts: the short sample added no feature and has one quarter of code.
      if (kind === 'short' && tab === 'achievements') assert.deepEqual(await run(`[document.querySelectorAll('.switch button, #body .empty').length, !!document.querySelector('[data-chart=craft]'), /(^| )0 (feature|tính năng)/.test(document.getElementById('body').textContent)]`), [0, false, false], where)
      if (tab === 'recap') assert.doesNotMatch(await run(`document.querySelector('[data-chart=hours] svg .mid-hour').textContent`), /%/, where)
      // Wisdom solves: each lesson with its parts, and no sentence of it twice.
      if (tab === 'wisdom') assert.equal(await run(`[...document.querySelectorAll('.lesson-stop')].filter(l => l.querySelectorAll('.steps-list li').length === 3 && l.querySelector('.bubble.good') && l.querySelector('.paste button')).length`), 3, where)
      // The box of a day stands clear of its square and reads as rows, not as one sentence.
      if (tab === 'journey') {
        const seen = await run(`(() => { const m = [...document.querySelectorAll('[data-chart=calendar] .hit')].find(e => /: .*\\d/.test(e.getAttribute('aria-label'))); m.scrollIntoView({ block: 'center', behavior: 'instant' }); m.dispatchEvent(new MouseEvent('click', { bubbles: true })); const t = document.getElementById('tip').getBoundingClientRect(), r = m.getBoundingClientRect(); return [!!document.querySelector('#tip .tip-row b'), t.bottom <= r.top || t.top >= r.bottom, t.left >= 0 && t.right <= innerWidth, m.classList.contains('held')] })()`)
        assert.deepEqual(seen, [true, true, true, true], `the box of a day, ${where}`)
        await run(`scrollTo(0, 0); document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))`)
      }
      // No tap changes the height of a section. Marks are drawn again by some taps, so they are found by number.
      const heights = () => run(`[...document.querySelectorAll('#body > section')].map(s => Math.round(s.getBoundingClientRect().height))`)
      const before = await heights(), targets = `[...document.querySelectorAll('#body [role=button], #body button')]`
      for (let i = 0, n = await run(`${targets}.length`); i < n; i++) {
        await run(`${targets}[${i}].dispatchEvent(new MouseEvent('click', { bubbles: true }))`)
        assert.deepEqual(await heights(), before, `a tap moves the page: ${where}, ${await run(`${targets}[${i}].getAttribute('aria-label') || ${targets}[${i}].textContent`)}`)
      }
      assert.deepEqual(errors, [], where)
    }
    // Through the gates from the first tab to the last: each one opens at its top. Then the switch changes the language.
    await size(1217); await send('Page.navigate', { url: `http://localhost:${port}/?world=day#recap` })
    for (const next of tabs.slice(1)) {
      await until(`a gate to ${next}, ${kind}`, () => run(`document.querySelector('.gate')?.hash === '#${next}'`))
      await run(`document.querySelector('.gate').scrollIntoView(); document.querySelector('.gate').click()`); await wait(100)
      await until(`the walk to ${next}, ${kind}`, () => run(`!document.querySelector('.walk')`)); await wait(150)
      assert.equal(await run('location.hash'), '#' + next, kind)
      assert.ok(await run('scrollY') < 5, `the gate opens ${next} away from its top, ${kind}`)
    }
    // "See how to do it" on Recap opens the first lesson of Wisdom where it stands.
    await run(`location.hash = 'recap'`); await wait(200); await until('recap', () => run(`!document.querySelector('.walk') && !!document.querySelector('a[data-stop]')`))
    await run(`document.querySelector('.verdict a[data-stop]').click()`); await wait(200)
    await until(`the walk to the lesson, ${kind}`, () => run(`!document.querySelector('.walk')`)); await wait(300)
    assert.deepEqual(await run(`[location.hash, Math.abs(document.querySelector('section.lesson-stop').getBoundingClientRect().top - 24) < 60]`), ['#wisdom', true], `the first lesson, ${kind}`)
    await run(`location.hash = 'character'`); await wait(200); await until('character', () => run(`!document.querySelector('.walk')`))
    // At the mirror: a change of the world or of the window draws it once, its button opens "Prepare to share", and
    // "Back to the start" leads to the top of Recap.
    await until(`the mirror, ${kind}`, () => run(`!!document.querySelector('.mirror .mirror-share')`))
    await run(`window.drawn = 0; new MutationObserver(all => all.forEach(m => m.addedNodes.forEach(n => n.classList?.contains('mirror') && drawn++))).observe(document.getElementById('panel'), { childList: true })`)
    await run(`document.getElementById('world').click()`); await wait(500)
    assert.equal(await run('drawn'), 1, `the mirror after a change of the world, ${kind}`)
    await size(390); await wait(500)
    assert.equal(await run('drawn'), 2, `the mirror after a change of the window, ${kind}`)
    assert.equal(await run(`document.querySelectorAll('.mirror').length`), 1, kind)
    await run(`document.getElementById('world').click()`); await size(1217); await wait(500)
    await run(`scrollTo(0, 1e6); document.querySelector('.mirror-share').click()`); await wait(200)
    assert.ok(await run(`!!document.querySelector('dialog.share[open]')`), `the share button of the mirror, ${kind}`)
    await run(`document.querySelector('dialog.share').close(); document.querySelector('.mirror-start').click()`); await wait(200)
    await until(`the walk back to the start, ${kind}`, () => run(`!document.querySelector('.walk')`)); await wait(200)
    assert.deepEqual(await run(`[location.hash, scrollY < 5, document.querySelectorAll('.mirror, .at-mirror').length, document.querySelector('.pilgrim').getBoundingClientRect().top < innerHeight]`), ['#recap', true, 0, true], `back to the start, ${kind}`)
    if (kind !== 'nocode') {
      const was = await run('document.documentElement.lang')
      await run(`document.getElementById('lang').click()`); await wait(500)
      await until('the other language', () => run(`document.documentElement.lang !== '${was}' && !!document.querySelector('#body > *')`))
      await send('Page.navigate', { url: `http://localhost:${port}/#recap` }); await wait(500)
      assert.notEqual(await run('document.documentElement.lang'), was, 'the choice is remembered')
      await run(`localStorage.clear()`)
    }
    await size(360)
  }
  console.log('page: all checks passed')
} finally {
  running.forEach(p => p.kill()); await wait(300); rmSync(tmp, { recursive: true, force: true, maxRetries: 5 })
}
process.exit(0)
