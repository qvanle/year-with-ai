// The end of the road: a standing mirror in the meadow. The traveller stops in front of it, seen from behind, and the
// glass shows who walked under the hood: the portrait of their type. road.js calls `mirror` when the last tab is drawn.
import { TYPES, FIRST_STEPS, TEXT } from './words.js'
import { emblem } from './people.js'
import { shareFriend } from './share.js'

// Where a friend goes to make their own. A shared page links here in the header, under each gate and at the mirror.
export const SKILL = 'https://year-with-ai.rotexai.com/'
const still = matchMedia('(prefers-reduced-motion: reduce)')
const f = n => Math.round(n * 10) / 10
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e }
let data = null, now = null, cleared = false, watcher = null

// How large the mirror is in this window, and the room it needs above the end of the road and under it. It is made
// lower in a low window, so that mirror and button are seen together.
export function mirrorSize(width, height) {
  const narrow = width < 700, below = narrow ? 214 : 176
  const h = Math.round(Math.min(narrow ? 360 : 560, Math.max(330, height - below - 40)))
  return { w: Math.round(h * (narrow ? .722 : .75)), h, below, narrow }
}

export function mirror(page, end, world) {
  const size = end && mirrorSize(page.clientWidth, innerHeight)
  const key = end && [world, document.documentElement.lang, page.clientWidth, size.w, size.h].join()
  const place = box => { box.style.left = page.clientWidth / 2 + 'px'; box.style.top = f(end[1] - size.h - 22) + 'px' }
  // A road that only moved (a section above grew) moves the mirror; it is not drawn again.
  if (now && now.key === key && now.box.isConnected) { now.end = end; return place(now.box) }
  now?.box.remove(); page.classList.remove('at-mirror'); watcher?.disconnect(); now = null
  if (!end) return
  const box = el('div', 'mirror' + (size.narrow ? ' small' : ''))
  place(box); box.style.width = size.w + 'px'
  now = { key, box, page, end }
  page.append(box)
  data ||= fetch('data.json').then(r => r.json())
  data.then(d => { if (now?.box === box) fill(box, d, size, world) }).catch(e => console.warn(e))
}

// The box around the person alone, in the 200 units of the portrait.
function bounds(code) {
  const probe = el('div')
  probe.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0'
  probe.innerHTML = emblem(code, 'day', true)
  document.body.append(probe)
  const b = probe.firstChild.getBBox()
  probe.remove()
  return b
}

function fill(box, d, { w, h, narrow }, world) {
  const night = world === 'night', first = !d.type || d.type.first_steps || !d.type.code, code = first ? 'FIRST' : d.type.code
  const name = first ? FIRST_STEPS.name : TYPES[code].name
  const art = el('div', 'mirror-art')
  art.setAttribute('role', 'img'); art.setAttribute('aria-label', TEXT.inMirror(name))
  const rim = narrow ? 15 : 23, gw = w - 2 * rim, gh = h - 2 * rim - (narrow ? 8 : 12)
  const glass = el('div', 'mirror-glass'), who = el('div', 'mirror-who'), plate = el('div', 'mirror-plate', el('strong', '', name))
  glass.style.cssText = `left:${rim}px;top:${rim}px;width:${gw}px;height:${gh}px`
  if (!first) plate.append(el('span', 'mirror-code', ...[...code].map(l => el('b', '', l))))
  // The person stands in their own place, in full length, two thirds as high as the glass.
  const b = bounds(code), under = narrow ? 84 : 116, scale = Math.min(.66 * gh / b.height, .95 * gw / b.width), s = 200 * scale
  const left = s > gw ? Math.min(0, Math.max(gw - s, gw / 2 - (b.x + b.width / 2) * scale)) : (gw - s) / 2
  const top = gh - under - (b.y + b.height) * scale
  who.innerHTML = emblem(code, world).replace('width="200" height="200"', `width="${f(s)}" height="${f(s)}"`)
  who.style.cssText = `left:${f(left)}px;top:${f(top)}px;width:${f(s)}px;height:${f(s)}px`
  const sky = who.querySelector('linearGradient stop')?.getAttribute('stop-color') || (night ? '#0a1b22' : '#cfe6fb')
  glass.style.background = sky
  if (top > 0 || s < gw) who.classList.add('soft')
  const mist = el('div', 'mirror-mist')
  if (cleared || still.matches) mist.hidden = true
  // The view is cut to the glass in a box of its own, without words, so no line of text stands in a box that cuts.
  const view = el('div', 'mirror-view', who, mist)
  glass.append(view, plate)
  art.innerHTML = frame(w, h, night)
  art.append(glass)
  art.insertAdjacentHTML('beforeend', front(w, h, night))
  for (const e of art.children) e.setAttribute('aria-hidden', 'true')
  box.replaceChildren(art, behind(now.end[0] - now.page.clientWidth / 2 + w / 2, h + 22, narrow ? 1.13 : 1.87, night), acts(d))
  now.mist = mist
  watch()
}

// An arch: straight sides, a round head.
const arch = (x, y, w, h, r = 14) => `M${f(x)} ${f(y + h - r)}V${f(y + h * .34)}A${f(w / 2)} ${f(h * .34)} 0 0 1 ${f(x + w)} ${f(y + h * .34)}V${f(y + h - r)}q0 ${r} ${-r} ${r}H${f(x + r)}q${-r} 0 ${-r} ${-r}Z`

function frame(w, h, night) {
  const [wood, dark, light] = night ? ['#aebfc4', '#6d858d', '#eef7f5'] : ['#9a6a47', '#6d4a31', '#c8946a']
  const rim = w < 300 ? 15 : 23, foot = h - 6
  const tree = (x, y, s) => `<path d="M${f(x)} ${f(y - 74 * s)}C${f(x + 8 * s)} ${f(y - 52 * s)} ${f(x + 24 * s)} ${f(y - 22 * s)} ${f(x + 19 * s)} ${f(y - 8 * s)}Q${f(x)} ${f(y + 3 * s)} ${f(x - 19 * s)} ${f(y - 8 * s)}C${f(x - 24 * s)} ${f(y - 22 * s)} ${f(x - 8 * s)} ${f(y - 52 * s)} ${f(x)} ${f(y - 74 * s)}Z" fill="${night ? '#0d2a2c' : '#6ea98a'}" opacity=".8"/>`
  return `<svg class="mirror-frame" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
    tree(-w * .2, h * .78, 1.1) + tree(-w * .09, h * .81, .7) + tree(w * 1.13, h * .72, .9) + tree(w * 1.24, h * .76, .6) +
    (night ? `<radialGradient id="mirror-moon"><stop offset=".45" stop-color="#cfe8e4" stop-opacity=".34"/><stop offset="1" stop-color="#cfe8e4" stop-opacity="0"/></radialGradient><ellipse cx="${w / 2}" cy="${h / 2}" rx="${f(w * .82)}" ry="${f(h * .64)}" fill="url(#mirror-moon)"/>` : '') +
    `<ellipse cx="${w / 2}" cy="${foot + 4}" rx="${f(w * .66)}" ry="${f(w * .07)}" fill="#04181a" opacity="${night ? .5 : .2}"/>` +
    // two feet, the frame, its bevel and the knob at the head
    [-1, 1].map(d => { const x = w / 2 + d * (w / 2 - rim * .7); return `<path d="M${f(x)} ${f(h - rim * 2.6)}q${f(d * rim * .2)} ${f(rim * 1.8)} ${f(d * rim * 1.1)} ${f(rim * 2.45)}h${f(-d * rim * 2)}q${f(d * rim * .1)} ${f(-rim)} ${f(-d * rim * .2)} ${f(-rim * 1.6)}Z" fill="${dark}"/>` }).join('') +
    `<path d="${arch(0, 0, w, h - 8, 20)}" fill="${wood}"/><path d="${arch(rim * .28, rim * .28, w - rim * .56, h - 8 - rim * .56, 18)}" fill="none" stroke="${light}" stroke-width="${f(rim * .16)}"/>` +
    `<path d="${arch(rim * .72, rim * .72, w - rim * 1.44, h - 8 - rim * 1.44, 17)}" fill="none" stroke="${dark}" stroke-width="${f(rim * .22)}"/>` +
    `<circle cx="${w / 2}" cy="0" r="${f(rim * .55)}" fill="${wood}" stroke="${light}" stroke-width="2"/><circle cx="${w / 2}" cy="${f(-rim * .75)}" r="${f(rim * .28)}" fill="${light}"/>` +
    [.42, .56, .7].map(p => [rim / 2, w - rim / 2].map(x => `<path d="M${f(x)} ${f(h * p - 7)}l${f(rim * .2)} 7l${f(-rim * .2)} 7l${f(-rim * .2)} -7Z" fill="${light}"/>`).join('')).join('') + '</svg>'
}

// What grows over the foot by day, and what flies around by night.
function front(w, h, night) {
  const k = w < 300 ? .68 : 1
  const leaf = (x, y, a, c) => `<path d="M0 0Q${f(11 * k)} ${f(-9 * k)} ${f(24 * k)} 0Q${f(11 * k)} ${f(9 * k)} 0 0Z" fill="${c}" transform="translate(${f(x)} ${f(y)}) rotate(${a})"/>`
  const flower = (x, y, r, c) => [0, 72, 144, 216, 288].map(a => `<circle cx="${f(x + r * Math.cos(a * Math.PI / 180))}" cy="${f(y + r * Math.sin(a * Math.PI / 180))}" r="${f(r * .8)}" fill="${c}"/>`).join('') + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * .62)}" fill="#ffd466"/>`
  const vine = d => {
    const x = v => d < 0 ? v : w - v, tall = d < 0 ? 1 : .68
    return `<path d="M${f(x(34 * k))} ${h - 4}C${f(x(-6 * k))} ${f(h - 24 * k)} ${f(x(16 * k))} ${f(h - 82 * k * tall)} ${f(x(2))} ${f(h - 148 * k * tall)}" fill="none" stroke="${night ? '#1d4a43' : '#3f7d66'}" stroke-width="${f(4 * k)}" stroke-linecap="round"/>` +
      [[24, 14, -150], [8, 40, -35], [6, 68, -160], [9, 98, -30], [4, 126, -140], [1, 146, -80], [42, 6, -20], [62, 4, -55]].map(([dx, dy, a], i) => leaf(x(dx * k), h - dy * k * (dx > 30 ? 1 : tall), d < 0 ? a : 180 - a, night ? (i % 2 ? '#245a55' : '#1d4a43') : (i % 2 ? '#62a583' : '#3f7d66'))).join('') +
      (night ? '' : flower(x(16 * k), h - 24 * k, 6 * k, '#fff6dc') + flower(x(4 * k), h - 84 * k * tall, 4.6 * k, '#f3a7a0') + flower(x(48 * k), h - 11 * k, 4.2 * k, '#f3a7a0') + flower(x(-14 * k), h - 8 * k, 5 * k, '#a9b8ff'))
  }
  const grass = Array.from({ length: 13 }, (_, i) => { const x = -26 + i * (w + 52) / 12, y = h + (i % 3) * 3 - 2; return `<path d="M${f(x)} ${y}q-2 -9 -7 -13M${f(x)} ${y}q0 -11 2 -17M${f(x)} ${y}q3 -8 8 -11" fill="none" stroke="${night ? '#245a55' : '#62a583'}" stroke-width="2" stroke-linecap="round"/>` }).join('')
  const flies = night ? [[-.14, .2], [-.08, .55], [1.1, .34], [1.16, .66], [1.04, .1], [-.18, .8], [.12, .96], [.94, .92]].map(([x, y], i) => `<g class="mirror-fly" style="animation-delay:-${i * 1.3}s"><circle cx="${f(w * x)}" cy="${f(h * y)}" r="7" fill="#f5e9a3" opacity=".18"/><circle cx="${f(w * x)}" cy="${f(h * y)}" r="2.2" fill="#f5e9a3"/></g>`).join('') : ''
  return `<svg class="mirror-front" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${grass}${vine(-1)}${vine(1)}${flies}</svg>`
}

// The hooded traveller from behind, small, at the foot of the mirror. Feet at (x, y) in the mirror's box.
function behind(x, y, k, night) {
  const e = el('div', 'mirror-back'), ink = night ? '#051113' : '#0e1a24'
  e.setAttribute('aria-hidden', 'true')
  e.style.left = f(x - 20 * k) + 'px'; e.style.top = f(y - 36 * k) + 'px'
  e.innerHTML = `<svg width="${f(40 * k)}" height="${f(40 * k)}" viewBox="-20 -36 40 40">` +
    `<ellipse cx="0" cy="0" rx="12" ry="2.6" fill="#04181a" opacity=".28"/>` +
    (night ? `<radialGradient id="mirror-lamp"><stop offset="0" stop-color="#ffe9a6" stop-opacity=".7"/><stop offset="1" stop-color="#ffd978" stop-opacity="0"/></radialGradient><circle cx="13" cy="-17" r="15" fill="url(#mirror-lamp)"/>` : '') +
    `<path d="M11 -30L11 0" stroke="${night ? '#b89d6a' : ink}" stroke-width="1.7" stroke-linecap="round"/>` +
    `<path d="M-4 -3v3M4 -3v3" stroke="${ink}" stroke-width="3.4" stroke-linecap="round"/>` +
    `<path d="M-6 -19H6C9 -13 10 -7 10 -2Q6 -4 3 -1.6Q0 -3.6 -3 -1.6Q-6 -4 -10 -2C-10 -7 -9 -13 -6 -19Z" fill="${ink}"/>` +
    `<path d="M0 -32C5 -30 7.5 -25 6.5 -19Q3 -16 0 -13.5Q-3 -16 -6.5 -19C-7.5 -25 -5 -30 0 -32Z" fill="${ink}" stroke="${night ? '#f3cf7c' : '#3b4754'}" stroke-width="${night ? .8 : .6}"/>` +
    `<path d="M0 -29V-16" stroke="${night ? '#7d6a44' : '#3b4754'}" stroke-width=".6"/>` +
    (night ? `<path d="M11 -21h3.6l.9 4.6q-2.7 2 -5.4 0z" fill="#ffe9a6" transform="translate(-.8 0)"/>` : '') + '</svg>'
  return e
}

// One button, and the quiet ways on.
function acts(d) {
  const row = el('div', 'mirror-acts'), share = el('button', 'mirror-share', TEXT.shareFriend), said = el('p', 'mirror-said')
  share.type = 'button'; said.setAttribute('role', 'status')
  share.addEventListener('click', async () => { if (await shareFriend(d) === 'copied') said.textContent = TEXT.linkCopied })
  const main = el('div', 'mirror-main', share)
  if (d.shared) { const make = el('a', 'mirror-make', TEXT.makeYours); make.href = SKILL; make.target = '_blank'; make.rel = 'noopener'; main.append(make) }
  const back = el('a', 'mirror-start', TEXT.backToStart)
  back.href = '#recap'
  row.append(main, said, back)
  return row
}

// The traveller has arrived when the walking one reaches the end of the road: then he is seen from behind, and the mist
// on the glass clears, once.
function watch() {
  const man = now.page.querySelector(':scope > .pilgrim')
  const look = () => {
    const y = /translate3d\([^,]+,\s*(-?[\d.]+)px/.exec(man?.style.transform || '')
    const there = !man || !!y && +y[1] + 34 * (now.page.clientWidth < 700 ? 1.13 : 1.87) >= now.end[1] - 46
    now.page.classList.toggle('at-mirror', there)
    if (there && !cleared) {
      cleared = true
      if (!now.mist.hidden) now.mist.classList.add('go')
    }
  }
  watcher?.disconnect()
  if (man) { watcher = new MutationObserver(look); watcher.observe(man, { attributes: true, attributeFilter: ['style'] }) }
  look()
}
