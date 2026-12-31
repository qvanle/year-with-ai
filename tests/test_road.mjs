// The traveller on the road behind Recap. Usage: node tests/test_road.mjs. CHROME=/path/to/chrome picks the browser.
// Fails when he leaves the window or the road, or walks over writing or a chart; less motion must keep him still.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url)), tmp = mkdtempSync(join(tmpdir(), 'ywa-road-'))
const cached = () => [join(homedir(), 'Library/Caches/ms-playwright'), join(homedir(), '.cache/ms-playwright')].filter(existsSync)
  .flatMap(d => readdirSync(d, { recursive: true }).map(f => join(d, f))).filter(f => /\/(chrome-)?headless[-_]shell$/.test(f))
const browser = process.env.CHROME || cached().at(-1) || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(existsSync)
if (!browser) { console.log('road: no Chrome found, set CHROME. Skipped.'); process.exit(0) }

const wait = ms => new Promise(r => setTimeout(r, ms))
async function until(what, f) { for (let i = 0; i < 100; i++) { try { const v = await f(); if (v) return v } catch {} await wait(100) } throw new Error('timed out: ' + what) }
const running = []
function start(cmd, args, env, pattern) {
  const p = spawn(cmd, args, { env: { ...process.env, ...env } }); running.push(p)
  let said = ''
  p.stdout.on('data', d => said += d); p.stderr.on('data', d => said += d)
  return until(cmd, () => said.match(pattern))
}
const freePort = async () => { const { createServer } = await import('node:net'); return new Promise(r => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)) }) }) }

// Where his feet are, how far that is from the road, and what his body covers.
function probe() {
  const man = document.querySelector('.pilgrim'), way = document.querySelector('.land .way'), svg = way.ownerSVGElement.getBoundingClientRect()
  const at = new DOMMatrix(getComputedStyle(man).transform), panel = document.getElementById('panel').getBoundingClientRect(), k = man.querySelector('svg').getAttribute('width') / 38
  const x = panel.left + at.m41 + (man.firstChild.style.transform.includes('-1') ? 20 : 18) * k, y = panel.top + at.m42 + 34 * k
  let off = Infinity
  for (let a = 0, n = way.getTotalLength(); a <= n; a += 4) { const p = way.getPointAtLength(a); off = Math.min(off, Math.hypot(p.x + svg.left - x, p.y + svg.top - y)) }
  const over = [...document.querySelectorAll('#body p, #body h2, #body h3, #body li, #body button, #body summary, #body a, #body svg text, #body svg path, #body svg circle, .words h1, .words p')].filter(e => {
    if (e.closest('.sr, details:not([open]) > :not(summary)') || !e.getClientRects().length || e.getAttribute('fill') === 'transparent' || e.classList.contains('none')) return false
    let r = e.getBoundingClientRect()
    if (e.matches('p, h1, h2, h3, li, summary')) { const g = document.createRange(); g.selectNodeContents(e); r = g.getBoundingClientRect() }
    return r.width && r.left < x + 11 * k && r.right > x - 11 * k && r.top < y && r.bottom > y - 30 * k
  }).map(e => e.tagName + ' ' + e.textContent.slice(0, 30))
  return { screen: Math.round(y / innerHeight * 100), off: Math.round(off), over: over.slice(0, 3), walking: man.classList.contains('walking'), wide: document.documentElement.scrollWidth > innerWidth }
}

// What of the content is outside every clearing, or touched by a tree, a house or the road.
function covered() {
  const cores = [...document.querySelectorAll('.land [data-core]')], svg = cores[0].ownerSVGElement, way = document.querySelector('.land .way'), bad = []
  const things = [...document.querySelectorAll('.land .tree, .land .pine, .land .house, .land .gateway, .land .mark, .gate')].map(e => [e.getAttribute('class'), e.getBoundingClientRect()]), o = svg.getBoundingClientRect(), road = [], half = way.getAttribute('stroke-width') / 2
  for (let a = 0, n = way.getTotalLength(); a <= n; a += 4) { const p = way.getPointAtLength(a); road.push([p.x + o.left, p.y + o.top]) }
  const inside = (x, y) => cores.some(c => c.isPointInFill(new DOMPoint(x - o.left, y - o.top))), range = document.createRange()
  const check = (r, what, bare) => {
    if (r.width < 2 || r.height < 2) return
    if (!bare && ![[r.left + 1, r.top + 1], [r.right - 1, r.top + 1], [r.left + 1, r.bottom - 1], [r.right - 1, r.bottom - 1]].every(([x, y]) => inside(x, y))) bad.push('outside the clearing: ' + what)
    else if (things.some(([, t]) => t.left < r.right && t.right > r.left && t.top < r.bottom && t.bottom > r.top)) bad.push(things.find(([, t]) => t.left < r.right && t.right > r.left && t.top < r.bottom && t.bottom > r.top)[0] + ' touches: ' + what)
    else if (road.some(([x, y]) => x > r.left - half && x < r.right + half && y > r.top - half && y < r.bottom + half)) bad.push('the road touches: ' + what)
  }
  for (const e of document.querySelectorAll('#body *')) {
    if (e.closest('.sr, details:not([open]) > :not(summary), defs, .emblem svg') || !e.getClientRects().length) continue
    // (the rim of the round year picture stands in a round clearing: its corners are not writing)
    if (e instanceof SVGElement) { if (e.matches('text') || e.matches('path, circle, rect') && !e.closest('.year') && e.getAttribute('fill') !== 'transparent' && !e.classList.contains('none') && !e.classList.contains('wide')) check(e.getBoundingClientRect(), e.tagName + ' ' + e.textContent.slice(0, 20) + ' ' + e.getAttribute('class')) }
    else for (const n of e.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { range.selectNodeContents(n); for (const r of range.getClientRects()) check(r, n.textContent.trim().slice(0, 30)) }
  }
  // The gate (or the mirror) is well below the last clearing.
  const gate = document.querySelector('.land .gateway, .mirror-art').getBoundingClientRect()
  const low = Math.max(...cores.map(c => c.getBoundingClientRect().bottom))
  if (gate.top < low + 40) bad.push(`the gate or mirror is ${Math.round(gate.top - low)} px below the last clearing`)
  return bad.slice(0, 5)
}

// Right after a tab opens: the place in the page, the land behind the whole window, the traveller at the start.
function opened() {
  const way = document.querySelector('.land .way'), svg = way.ownerSVGElement.getBoundingClientRect(), panel = document.getElementById('panel').getBoundingClientRect()
  const man = document.querySelector('.pilgrim'), at = new DOMMatrix(getComputedStyle(man).transform), k = man.querySelector('svg').getAttribute('width') / 38, p = way.getPointAtLength(0)
  const x = panel.left + at.m41 + (man.firstChild.style.transform.includes('-1') ? 20 : 18) * k, y = panel.top + at.m42 + 34 * k
  return { y: Math.round(scrollY), land: svg.top <= panel.top + 1 && svg.bottom >= innerHeight, start: Math.hypot(p.x + svg.left - x, p.y + svg.top - y) <= 8,
    title: document.querySelector('.words h1').textContent, tab: document.querySelector('[aria-selected=true]').textContent }
}

try {
  const env = { YEAR_WITH_AI_DATA: tmp }
  execFileSync('python3', [`${root}/tests/make_sample.py`, tmp, 'full'])
  execFileSync('python3', [`${root}/scripts/journey.py`, '--year', '2026'], { env: { ...process.env, ...env } })
  execFileSync('cp', [`${root}/tests/sample_story.json`, `${tmp}/2026/story.json`])
  const port = await freePort()
  await start('python3', [`${root}/scripts/serve.py`, '--year', '2026', '--port', String(port)], env, /localhost/)
  await until('the server', async () => (await fetch(`http://localhost:${port}/data.json`)).ok)
  const debug = (await start(browser, ['--headless', '--mute-audio', '--remote-debugging-port=0', `--user-data-dir=${tmp}/profile`, '--no-first-run', 'about:blank'], {}, /DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/))[1]
  const page = await until('a page', async () => (await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()).find(t => t.type === 'page'))
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r)
  let id = 0; const pending = new Map(), errors = []
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) return pending.get(m.id)(m.result); if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description) }
  const send = (method, params = {}) => new Promise(r => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
  const run = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value
  await send('Runtime.enable'); await send('Page.enable')

  let slowest = 0
  for (const motion of ['no-preference', 'reduce']) {
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: motion }] })
    for (const [width, height] of [[1440, 900], [768, 900], [390, 844]]) for (const world of ['day', 'night']) {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 })
      await send('Page.navigate', { url: 'about:blank' })
      await send('Page.navigate', { url: `http://localhost:${port}/?world=${world}#recap` })
      await until('the world', () => run(`!!document.querySelector('.pilgrim') && !!document.querySelector('.land .way')`)); await wait(500)
      for (const part of [0, 25, 50, 75, 100]) {
        await run(`scrollTo(0, ${part / 100} * (document.documentElement.scrollHeight - innerHeight))`); await wait(100)
        const from = Date.now()
        await until('standing', () => run(`!document.querySelector('.pilgrim.walking')`)); await wait(100)
        slowest = Math.max(slowest, Date.now() - from)
        const s = await run(`(${probe})()`), where = `${width}, ${world}, ${motion}, ${part}%: ${JSON.stringify(s)}`
        assert.ok(s.off <= 8, 'off the road: ' + where)
        assert.deepEqual(s.over, [], 'over writing or a chart: ' + where)
        assert.ok(!s.wide, 'sideways scroll: ' + where)
        assert.ok(!s.walking, 'still walking: ' + where)
        assert.ok(motion === 'reduce' ? s.screen >= 0 && s.screen <= 100 : s.screen >= 35 && s.screen <= 75, 'out of view: ' + where)
      }
      assert.deepEqual(errors, [])
    }
  }
  // Every text and drawing lies in its clearing, and no tree, house or road touches it; also with one explanation open.
  await send('Emulation.setEmulatedMedia', { features: [] })
  for (const tab of ['recap', 'journey', 'achievements', 'glimmers', 'stumbles', 'wisdom', 'character']) for (const [width, height] of [[1440, 900], [768, 900], [390, 844]]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 })
    await send('Page.navigate', { url: 'about:blank' })
    await send('Page.navigate', { url: `http://localhost:${port}/?world=day#${tab}` })
    await until('the world', () => run(`!!document.querySelector('.pilgrim') && !!document.querySelector('.land [data-core]')`)); await wait(1300)
    for (const state of ['closed', 'open']) {
      if (state === 'open') { if (!await run(`!!document.querySelector('#body .explain')`)) continue; await run(`document.querySelector('#body .explain').click()`); await wait(500) }
      assert.deepEqual(await run(`(${covered})()`), [], `${tab}, ${width}, explanation ${state}`)
    }
  }
  // The land follows the page: every section grows and shrinks, the window changes its width, the reader zooms.
  const follows = async where => {
    await wait(300)
    const s = await run(`(${probe})()`)
    assert.ok(s.off <= 8, `the traveller is off the road, ${where}: ${JSON.stringify(s)}`)
    const c = await run(`(${covered})()`); if (c.length) console.log("AT", where, c, await run(`JSON.stringify([innerWidth, document.getElementById("body").className, document.querySelector("#body rect.l4").getBoundingClientRect(), [...document.querySelectorAll("#body > *")].map(s => s.dataset.side + " " + Math.round(s.getBoundingClientRect().width) + " " + s.scrollWidth)])`)); assert.deepEqual(c, [], where)
  }
  const size = (width, height, deviceScaleFactor) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: width < 500 })
  for (const tab of ['recap', 'journey', 'achievements', 'glimmers', 'stumbles', 'wisdom', 'character']) {
    await size(1217, 730, 2)
    await send('Page.navigate', { url: 'about:blank' })
    await send('Page.navigate', { url: `http://localhost:${port}/?world=day#${tab}` })
    await until('the world', () => run(`!!document.querySelector('.pilgrim') && !!document.querySelector('.land [data-core]')`)); await wait(1300)
    await run(`scrollTo(0, document.documentElement.scrollHeight * .6)`); await follows(`${tab}, 1217 x 730`)
    const sections = await run(`document.querySelectorAll('#body > *').length`)
    for (let i = 0; i < sections; i++) for (const extra of [120, 40]) {
      await run(`document.querySelectorAll('#body > *')[${i}].style.paddingBottom = '${extra}px'`)
      await follows(`${tab}, section ${i} with ${extra} px more`)
    }
    for (const [width, height, scale] of [[1000, 730, 2], [1500, 800, 2], [974, 584, 2.5], [1521, 912, 1.6], [390, 844, 3], [1217, 730, 2]]) {
      await size(width, height, scale); await follows(`${tab}, ${width} x ${height} at ${scale}`)
    }
  }
  // A tab opens at its top, whichever way it is opened; Back and Forward return to where the reader was.
  await size(1217, 730, 2)
  await send('Page.navigate', { url: 'about:blank' }); await send('Page.navigate', { url: `http://localhost:${port}/?world=day#recap` })
  await until('the world', () => run(`!!document.querySelector('.pilgrim') && !!document.querySelector('.land .way')`)); await wait(800)
  const atTop = async where => {
    // The walk to the next tab changes the page behind its mist; the page is looked at when the walk has ended.
    await wait(100); await until(where, () => run(`!document.querySelector('.walk')`)); await wait(100)
    const s = await run(`(${opened})()`)
    assert.deepEqual(s, { y: 0, land: true, start: true, title: s.title, tab: s.tab }, `${where}: ${JSON.stringify(s)}`)
    assert.equal(s.title, s.tab, where)
  }
  const press = async (selector, by) => {
    if (by === 'keyboard') {
      await run(`document.querySelector('${selector}').focus({ preventScroll: true })`)
      for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: type === 'keyDown' ? '\r' : undefined })
    } else {
      // (the menu is at the top of the page and a gate at its end: bring the thing into view first, as a reader does)
      const [x, y] = await run(`(() => { const e = document.querySelector('${selector}'); e.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })()`)
      for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
    }
  }
  const tabs = ['recap', 'journey', 'achievements', 'glimmers', 'stumbles', 'wisdom', 'character'], end = () => run(`scrollTo({ top: 1e6, behavior: 'instant' })`)
  for (const by of ['mouse', 'keyboard']) {
    for (const tab of [...tabs.slice(1), 'recap']) { await end(); await press(`#tab-${tab}`, by); await atTop(`menu ${tab}, ${by}`) }
    for (const tab of tabs.slice(1)) { await end(); await wait(100); await press('.gate', by); await atTop(`gate to ${tab}, ${by}`) }
    await press('#tab-recap', by); await atTop('back to recap'); await wait(400)
    const arrows = await run(`document.querySelectorAll('#body a[href^="#"]:not([data-stop])').length`)
    for (let i = 0; i < arrows; i++) {
      await run(`document.querySelectorAll('#body a[href^="#"]:not([data-stop])')[${i}].dataset.test = 'arrow'`)
      await press('[data-test=arrow]', by); await atTop(`arrow ${i}, ${by}`)
      await press('#tab-recap', by); await atTop('back to recap'); await wait(400)
    }
  }
  await run(`scrollTo({ top: 700, behavior: 'instant' })`); await wait(200)
  await run(`location.hash = 'journey'`); await atTop('journey')
  await run(`scrollTo({ top: 500, behavior: 'instant' })`); await wait(200)
  await run('history.back()'); await wait(600)
  assert.equal(await run('location.hash + Math.round(scrollY)'), '#recap700', 'Back')
  await run('history.forward()'); await wait(600)
  assert.equal(await run('location.hash + Math.round(scrollY)'), '#journey500', 'Forward')
  assert.deepEqual(errors, [])
  console.log(`road: all checks passed, slowest to stand still ${slowest} ms`)
} finally {
  running.forEach(p => p.kill()); await wait(300); rmSync(tmp, { recursive: true, force: true, maxRetries: 5 })
}
process.exit(0)
