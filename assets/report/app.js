// The trail of tabs, the two worlds and the headings. All text goes in as text, never as HTML.
import { TABS, opening, PAGE, SENTENCES, TEXT } from './words.js'
import { SKILL } from './mirror.js'
import { lay } from './road.js'
import { $, clear, hide, PAGES } from './charts.js'
import { offer } from './share.js'
import { walk as walkOn, walking, arrive } from './walk.js'
import './sound.js'

const root = document.documentElement, list = document.querySelector('.trail'), panel = document.getElementById('panel')
const box = panel.querySelector('.scene'), art = box.querySelector('.art'), button = document.getElementById('world')
const content = document.getElementById('body')
let data = null, story = {}, at = 'recap', world = window.clock.world(), drawn = ''

const tabs = TABS.map((t, i) => $('button', { type: 'button', role: 'tab', id: 'tab-' + t.id, 'aria-controls': 'panel', onclick: () => go(t.id), onkeydown: e => {
  const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key]
  if (k == null) return
  e.preventDefault(); byArrows = true; const n = (k + TABS.length) % TABS.length; go(TABS[n].id); tabs[n].focus()
} }, $('i'), t.name))
// The words of the frame, which index.html holds in English until here.
document.title = PAGE.title
document.querySelector('.skip').textContent = PAGE.skip
document.querySelector('.brand').setAttribute('aria-label', PAGE.brand)
list.setAttribute('aria-label', PAGE.trail)
// Both stories exist: a small switch beside the sun and moon.
if (window.lang.both) button.before($('button', { id: 'lang', type: 'button', 'aria-label': PAGE.other, onclick: window.lang.change },
  $(root.lang === 'vi' ? 'b' : 'span', {}, 'VI'), ' / ', $(root.lang === 'en' ? 'b' : 'span', {}, 'EN')))
list.append(...tabs)

function go(id) { if (id !== at) location.hash = id }

// Puts the trail right: the open stop, the traveller, and the stop kept in view on a phone.
function walk() {
  const tab = tabs.find(t => t.id === 'tab-' + at)
  tabs.forEach(t => { t.setAttribute('aria-selected', t === tab); t.tabIndex = t === tab ? 0 : -1 })
  list.scrollTo({ left: tab.offsetLeft + tab.offsetWidth / 2 - list.clientWidth / 2 })
}

// The pictures and short texts under the scene.
function fill() {
  if (!data) return
  clear(); content.replaceChildren(...PAGES[at](data, story).filter(Boolean))
}

// The world behind the page: road.js measures the sections and draws.
const draw = () => lay(panel, [...content.children], at, world)

function words() {
  const months = data?.covered.months ?? 12, tab = TABS.find(t => t.id === at)
  box.querySelector('h1').textContent = tab.name
  // On Recap the one sentence in the sky is the story's own headline.
  box.querySelector('p').textContent = at === 'recap' ? story.headline || '' : opening(at, world, months)
  // Under it, what the tab holds; on Recap, who the traveller is.
  box.querySelector('.holds').textContent = at !== 'recap' ? tab.holds : data?.shared ? SENTENCES.theyAre : SENTENCES.youAre
  panel.setAttribute('aria-labelledby', 'tab-' + at)
}

function sync(fade) {
  root.dataset.world = world
  const label = PAGE[world === 'day' ? 'night' : 'day']
  button.setAttribute('aria-label', label); button.title = label
  button.innerHTML = world === 'day'
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" fill="currentColor"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.6" fill="currentColor"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
  words(); draw()
}

function open() {
  const id = location.hash.slice(1)
  if (id === 'main') return
  at = TABS.some(t => t.id === id) ? id : 'recap'
  box.classList.toggle('tall', at === 'recap'); walk(); words(); fill(); draw()
}

// A tab opens at its top. Back and Forward return to where the reader was: each history entry is numbered, and its
// place is kept here while the reader scrolls.
// The heading shows that it has the focus only to someone who goes by keys.
let keys = false
addEventListener('keydown', () => keys = true, true)
addEventListener('pointerdown', () => keys = false, true)

history.scrollRestoration = 'manual'
const places = new Map()
let entry = history.state?.entry ?? Date.now(), byArrows = false
history.replaceState({ entry }, '')
addEventListener('scroll', () => places.set(entry, scrollY), { passive: true })
const top = y => scrollTo({ top: y, behavior: 'instant' })
// Goes back to a place; charts take their height a frame or two later, so it is asked for again until the reader moves.
function back(y) {
  let left = 3, moved = false
  const stop = () => moved = true, again = () => { if (moved) return; top(typeof y === 'function' ? y() : y); draw(); if (--left) requestAnimationFrame(again) }
  for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, stop, { once: true, passive: true })
  again()
}
// The gate that was taken, until the page it leads to is opened.
let gate = null, seek = null // `seek`: the place on that page where the reader should arrive
addEventListener('click', e => { if (!e.button && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) { gate = e.target.closest?.('a.gate') || null; seek = e.target.closest?.('a[data-stop]')?.dataset.stop || null } }, true)
function visit() {
  const taken = gate; gate = null
  // A second change during the walk goes straight to where it leads.
  if (walking()) arrive()
  if (location.hash === '#main' || history.state?.entry === entry) return
  const to = TABS.findIndex(t => t.id === location.hash.slice(1))
  walkOn({ gate: taken, onward: Math.max(0, to) > TABS.findIndex(t => t.id === at), swap: change })
}
function change() {
  if (location.hash === '#main') return
  const known = history.state?.entry
  if (known === entry) return
  const y = known == null ? 0 : places.get(known) || 0
  entry = known ?? Math.max(Date.now(), entry + 1)
  if (known == null) history.replaceState({ entry }, '')
  top(0); open(); hide()
  // The heading takes the focus, except while the arrow keys walk along the tabs.
  if (!byArrows) { const h = box.querySelector('h1'); h.classList.toggle('keys', keys); h.focus({ preventScroll: true }) }
  byArrows = false
  if (y) back(y)
  const stop = seek && content.querySelector(`section[data-stop="${CSS.escape(seek)}"]`)
  seek = null
  if (stop && !y) back(() => stop.getBoundingClientRect().top + scrollY - 24)
}

const tick = () => { const w = window.clock.world(); if (w !== world) { world = w; sync(true) } }
const everyMinute = () => setTimeout(() => { tick(); everyMinute() }, 60000 - window.clock.now() % 60000 + 50)
button.addEventListener('click', () => { world = world === 'day' ? 'night' : 'day'; window.clock.hold(world); sync(true) })
addEventListener('visibilitychange', tick)
addEventListener('hashchange', visit)
new ResizeObserver(walk).observe(document.body)
open(); sync(false); everyMinute(); requestAnimationFrame(() => root.classList.add('ready'))

// On a shared page only: the way to one's own, in the header. road.js adds a line under each gate.
function invite() {
  root.classList.add('shared')
  button.before($('a', { id: 'make', href: SKILL, target: '_blank', rel: 'noopener' }, TEXT.makeShort))
}

const read = url => fetch(url).then(r => r.ok ? r.json() : Promise.reject(new Error(url)))
Promise.all([read('data.json'), read(window.lang.story).catch(() => ({}))]).then(([d, t]) => { data = d; story = t; if (d.shared) invite(); document.title = `${PAGE.title} ${d.year}`; words(); fill(); draw(); offer(d, t) },
  () => content.replaceChildren($('p', { class: 'loading' }, PAGE.loading)))
