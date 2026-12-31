// The walk from one tab to the next: the traveller goes through the gate, mist covers the window, the page changes behind
// it, and the mist opens on the new road. Only transform and opacity move. Any click, key or scroll ends it at once.
const still = matchMedia('(prefers-reduced-motion: reduce)'), root = document.documentElement
const STOPS = ['pointerdown', 'keydown', 'wheel', 'touchstart']
const EASE = 'cubic-bezier(.45,0,.55,1)'
let end = null

export const walking = () => !!end
export const arrive = () => end?.()

const make = (cls, into = document.body) => { const e = document.createElement('div'); e.className = cls; e.setAttribute('aria-hidden', 'true'); into.append(e); return e }
const middle = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] }
// A round piece of mist, 400 px wide, set on a point; it is only ever scaled and faded.
function round(layer, cls, [x, y]) {
  const e = make(cls, layer)
  e.style.left = x - 200 + 'px'; e.style.top = y - 200 + 'px'
  return e
}
const reach = ([x, y]) => Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
// Three short steps on the way, as keyframes of the traveller's own drawing.
const steps = (x0, y0, x1, y1, more = {}) => Array.from({ length: 7 }, (_, i) => ({ translate: `${x0 + (x1 - x0) * i / 6}px ${y0 + (y1 - y0) * i / 6 - (i % 2 ? 6 : 0)}px`, ...more[i] }))

// `gate`: the gate that was taken, or null. `onward`: the way along the trail. `swap` changes the page.
export function walk({ gate, onward, swap }) {
  arrive()
  if (still.matches || document.hidden) return swap()
  const moves = [], timers = []
  let swapped = false
  const move = (e, frames, ms, delay = 0, easing = EASE) => e && moves.push(e.animate(frames, { duration: ms, delay, easing, fill: 'both' }))
  const later = (f, ms) => timers.push(setTimeout(f, ms))
  const layer = make('walk'), cover = gate ? 500 : 250, total = gate ? 900 : 600
  // `translate` moves him on the page, on top of the place road.js gives him and whichever way he faces.
  const man = () => document.querySelector('.pilgrim'), selected = () => document.querySelector('.trail [aria-selected=true] i')
  const change = () => { if (!swapped) { swapped = true; swap() } }
  let dot = null, from = null

  if (gate) {
    const [x, y] = middle(gate), mouth = [x, y - 60]
    const traveller = man()
    if (traveller) {
      const [mx, my] = middle(traveller)
      move(traveller, steps(0, 0, x - mx, y - 50 - my, { 0: { opacity: 1 }, 4: { opacity: 1 }, 6: { opacity: 0 } }), 320, 0, 'linear')
    }
    for (const side of document.querySelectorAll('.land .gateway [data-leaf]')) move(side, [{ translate: '0 0', opacity: 1 }, { translate: `${side.dataset.leaf * 46}px 0`, opacity: .4 }], 300)
    const k = reach(mouth) / 140
    move(round(layer, 'mist-rise', mouth), [{ transform: 'scale(.1)', opacity: 0 }, { opacity: 1, offset: .4 }, { transform: `scale(${k})`, opacity: 1 }], 350, cover - 350)
  } else {
    move(make('mist-pass', layer), [{ transform: `translateX(${onward ? '-100%' : '100%'})`, opacity: .6 }, { transform: 'translateX(0)', opacity: 1 }], cover)
    from = selected()
    if (from) {
      // The trail stands at the top of the page, where the reader will be when the mist opens.
      const [x, y] = middle(from)
      dot = make('walk-dot'); dot.style.left = x - 6 + 'px'; dot.style.top = y - 6 + scrollY + 'px'
      root.classList.add('walking-on')
    }
  }

  later(() => {
    change()
    // What draws itself in on a first look is already there when the mist opens.
    for (const a of document.getElementById('body').getAnimations({ subtree: true })) try { a.finish() } catch {}
    // Two frames for the charts and the road to be drawn under the mist.
    requestAnimationFrame(() => requestAnimationFrame(() => { if (end === stop) reveal() }))
  }, cover)

  function reveal() {
    const traveller = man(), ms = total - cover
    let start = [innerWidth / 2, innerHeight / 2]
    if (traveller) {
      start = middle(traveller)
      if (gate) move(traveller, steps(-start[0] - 30, 0, 0, 0), ms, 0, 'linear')
    }
    // Far layers of the place settle less, near ones more.
    const layers = [...document.querySelectorAll('.land > div:last-child > svg:first-child > *, .land > div:last-child > .fly')]
    layers.forEach((e, i) => move(e, [{ translate: `0 ${3 + 11 * i / layers.length}px` }, { translate: '0 0' }], ms, 0, 'ease-out'))
    if (gate) {
      layer.querySelector('.mist-rise')?.remove()
      const k = reach(start) / 190
      move(round(layer, 'mist-open', start), [{ transform: `scale(${k})`, opacity: 1 }, { opacity: .8, offset: .35 }, { transform: `scale(${k * 9})`, opacity: 0 }], ms, 0, 'ease-in')
    } else {
      const mist = layer.querySelector('.mist-pass')
      move(mist, [{ transform: 'translateX(0)', opacity: 1 }, { transform: `translateX(${onward ? '100%' : '-100%'})`, opacity: .6 }], ms)
      const to = selected()
      if (dot && to) move(dot, [{ translate: '0 0' }, { translate: `${middle(to)[0] - parseFloat(dot.style.left) - 6}px 0` }], ms)
    }
    // Timed from here, so a slow page never cuts the opening short.
    later(stop, ms)
  }

  function stop() {
    if (end !== stop) return
    end = null
    timers.forEach(clearTimeout)
    for (const e of STOPS) removeEventListener(e, stop, true)
    change()
    moves.forEach(a => a.cancel())
    layer.remove(); dot?.remove(); root.classList.remove('walking-on')
  }

  // Night: a few fireflies in the dark of the wood.
  if (root.dataset.world === 'night') for (let i = 0; i < 9; i++) {
    const fly = make('walk-fly', layer)
    fly.style.left = (i * 37 + 11) % 97 + '%'; fly.style.top = (i * 53 + 17) % 89 + '%'
    move(fly, [{ opacity: 0, translate: '0 0' }, { opacity: 1, offset: .5 }, { opacity: 0, translate: `${i % 2 ? 14 : -14}px -22px` }], total - 80, i * 12)
  }
  end = stop
  for (const e of STOPS) addEventListener(e, stop, { capture: true, passive: true })
}
