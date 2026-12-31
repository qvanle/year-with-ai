// The trail of tabs, the two worlds and the headings. All text goes in as text, never as HTML.
import { TABS, opening } from './words.js'
import { scene, traveller } from './world.js'

const $ = (t, p = {}, ...kids) => { const e = document.createElement(t); set(e, p); e.append(...kids.flat().filter(k => k != null && k !== false)); return e }
const S = (t, p = {}, ...kids) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); set(e, p); e.append(...kids.flat()); return e }
function set(e, p) { for (const [k, v] of Object.entries(p)) if (v == null) continue; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v) }
const tip = document.getElementById('tip'), num = n => n.toLocaleString('en-US')
const hint = text => ({ onpointerenter: e => show(e, text), onpointermove: e => show(e, text), onpointerleave: hide, onfocus: e => show(e, text), onblur: hide })
function show(e, text) { const r = e.target.getBoundingClientRect(); tip.textContent = text; tip.hidden = false; const x = e.clientX || r.x + r.width / 2, y = e.clientY || r.y; tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, x - tip.offsetWidth / 2)) + 'px'; tip.style.top = Math.max(8, y - tip.offsetHeight - 14) + 'px' }
function hide() { tip.hidden = true }
async function copy(text, label) { try { await navigator.clipboard.writeText(text); label.textContent = 'Copied' } catch { label.textContent = 'Select the text and copy it by hand' } setTimeout(() => label.textContent = label.dataset.t, 2200) }
const copyLabel = (tag, text) => $(tag, { 'data-t': text, 'aria-live': 'polite' }, text)

const root = document.documentElement, list = document.querySelector('.trail'), panel = document.getElementById('panel')
const box = panel.querySelector('.scene'), art = box.querySelector('.art'), button = document.getElementById('world')
let data = null, at = 'recap', world = window.clock.world(), drawn = ''

const walker = $('span', { class: 'walker', 'aria-hidden': 'true' }); walker.innerHTML = `<svg width="26" height="30" viewBox="-12 -29 26 30">${traveller(0, 0, 1, 'currentColor')}</svg>`
const tabs = TABS.map((t, i) => $('button', { type: 'button', role: 'tab', id: 'tab-' + t.id, 'aria-controls': 'panel', onclick: () => go(t.id), onkeydown: e => {
  const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key]
  if (k == null) return
  e.preventDefault(); const n = (k + TABS.length) % TABS.length; go(TABS[n].id); tabs[n].focus()
} }, $('i'), t.name))
list.append(...tabs, walker)

function go(id) { if (id !== at) location.hash = id }

// Puts the trail right: the open stop, the traveller, and the stop kept in view on a phone.
function walk() {
  const tab = tabs.find(t => t.id === 'tab-' + at)
  tabs.forEach(t => { t.setAttribute('aria-selected', t === tab); t.tabIndex = t === tab ? 0 : -1 })
  walker.style.left = tab.offsetLeft + tab.offsetWidth / 2 + 'px'
  list.scrollTo({ left: tab.offsetLeft + tab.offsetWidth / 2 - list.clientWidth / 2 })
}

// A new drawing comes in over the old one; `fade` is for the change between day and night.
function draw(fade) {
  const w = art.clientWidth, h = art.clientHeight, key = [at, world, w, h].join()
  if (!w || key === drawn) return
  drawn = key
  const layer = $('div', { class: fade ? 'in' : null }); layer.innerHTML = scene(at, world, w, h)
  if (!fade) return art.replaceChildren(layer)
  art.append(layer); setTimeout(() => { while (art.firstChild !== art.lastChild) art.firstChild.remove() }, 1300)
}

function words() {
  const months = data?.covered.months ?? 12, tab = TABS.find(t => t.id === at)
  box.querySelector('h1').textContent = tab.name
  box.querySelector('p').textContent = opening(at, world, months)
  panel.setAttribute('aria-labelledby', 'tab-' + at)
}

function sync(fade) {
  root.dataset.world = world
  const other = world === 'day' ? 'night' : 'day', label = `Show the ${other} world`
  button.setAttribute('aria-label', label); button.title = label
  button.innerHTML = world === 'day'
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" fill="currentColor"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.6" fill="currentColor"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
  words(); draw(fade)
}

function open() {
  const id = location.hash.slice(1)
  if (id === 'main') return
  at = TABS.some(t => t.id === id) ? id : 'recap'
  box.classList.toggle('tall', at === 'recap'); walk(); words(); draw(false)
}

const tick = () => { const w = window.clock.world(); if (w !== world) { world = w; sync(true) } }
const everyMinute = () => setTimeout(() => { tick(); everyMinute() }, 60000 - window.clock.now() % 60000 + 50)
button.addEventListener('click', () => { world = world === 'day' ? 'night' : 'day'; window.clock.hold(world); sync(true) })
addEventListener('visibilitychange', tick)
addEventListener('hashchange', () => { open(); hide() })
new ResizeObserver(() => { walk(); draw(false) }).observe(document.body)
open(); sync(false); everyMinute(); requestAnimationFrame(() => root.classList.add('ready'))

fetch('data.json').then(r => r.ok ? r.json() : Promise.reject()).then(d => { data = d; document.title = `My year with AI ${d.year}`; words() })
  .catch(() => document.getElementById('body').replaceChildren($('p', { class: 'loading' }, 'No report data for this year. Run journey.py first.')))
