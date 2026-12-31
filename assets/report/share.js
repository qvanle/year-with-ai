// "Prepare to share": a dialog on the private page, and the cover picture. serve.py makes the shared folder with
// share.py; nothing goes to the internet before the last button (publish.js). All text goes in as text, never as HTML.
import { TABS, TYPES, SKY, FIRST_STEPS, short, num, SHARE as T } from './words.js'
import * as world from './world.js'
import { emblem } from './people.js'
import { play } from './sound.js'
import { publishing } from './publish.js'

const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v != null && v !== false) e.setAttribute(k, v === true ? '' : v)
  e.append(...kids.flat(9).filter(k => k != null && k !== false))
  return e
}

// ---- the cover picture ----

export const SIZES = { wide: [1200, 630], square: [1080, 1080] }
const FACTS = T.facts
const INK = { day: { text: '#0e1a24', soft: '#3b4754', page: '#ffffff', accent: '#2445e8' }, night: { text: '#eaf4ee', soft: '#c4d8d1', page: '#071a1c', accent: '#a9b8ff' } }
const SANS = '"Plus Jakarta Sans", system-ui, sans-serif', MONO = '"JetBrains Mono", ui-monospace, monospace'
const drawings = new Map()

// An SVG drawing as a picture a canvas can take.
function picture(svg, w, h) {
  return new Promise((done, failed) => {
    const url = URL.createObjectURL(new Blob([svg.replace('<svg ', `<svg width="${w}" height="${h}" `)], { type: 'image/svg+xml' })), img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); done(img) }
    img.onerror = () => { URL.revokeObjectURL(url); failed(new Error(T.drawFailed)) }
    img.src = url
  })
}

// What drifts or flies would end up behind the words, and so would the river of the wide picture.
const calm = (svg, wide) => {
  const out = svg.replace(/<g class="(?:drift|fly)"[^]*?<\/g>/g, '')
  return wide ? out.replace(/<path [^>]*fill="#62b1df"[^>]*\/>/g, '') : out
}

// Lines of at most `width` px; a word that is wider alone stays on its own line.
function wrap(ctx, text, width) {
  const lines = []
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = lines.length ? lines[lines.length - 1] + ' ' + word : word
    if (lines.length && ctx.measureText(next).width <= width) lines[lines.length - 1] = next; else lines.push(word)
  }
  return lines
}

// The largest size at which the text fits in `most` lines.
function fit(ctx, text, weight, size, width, most) {
  for (; ; size -= 2) {
    ctx.font = `${weight} ${size}px ${SANS}`
    const lines = wrap(ctx, text, width)
    if (size <= 24 || lines.length <= most && lines.every(l => ctx.measureText(l).width <= width)) return { size, lines: lines.slice(0, most) }
  }
}

function mark(ctx, x, y, k, ink) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k)
  ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.roundRect(1, 1, 24, 24, 6); ctx.stroke()
  ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(10, 9.6); ctx.lineTo(16, 12.2); ctx.moveTo(16.2, 14.2); ctx.lineTo(10.8, 17.4); ctx.stroke()
  for (const [cx, cy, fill] of [[8, 9, '#2445e8'], [18, 13, '#2445e8'], [9, 18.5, '#f26a1b']]) { ctx.fillStyle = ink === INK.night.text && fill === '#2445e8' ? INK.night.accent : fill; ctx.beginPath(); ctx.arc(cx, cy, 2.4, 0, 7); ctx.fill() }
  ctx.restore()
}

// `cover`: {title, facts: [{key, value}]}; `type`: the type of data.json.
export async function drawCover(canvas, { size, sky, cover, type }) {
  const [W, H] = SIZES[size], wide = size === 'wide', ink = INK[sky], M = 64, band = wide ? 150 : 230, top = H - band
  const code = type.first_steps ? null : type.code, kind = code ? TYPES[code] : null
  await Promise.all([`800 80px ${SANS}`, `600 30px ${SANS}`, `700 30px ${MONO}`].map(f => document.fonts.load(f)))
  // The square looks closer at the place, so the things in it stay large.
  // By day it is set a little low, so the words have calm sky; the fire of the night stands lower by itself.
  const dw = wide ? W : 900, dh = Math.round((top + (sky === 'day' ? 70 : wide ? 18 : 4)) * dw / W), key = [size, sky].join()
  if (!drawings.has(key)) drawings.set(key, picture(calm(world.scene('recap', sky, dw, dh), wide), W, Math.round(dh * W / dw)))
  // The person stands large at the right, over the words' height in the wide picture and over the ground in the square.
  const tall = wide ? 500 : 520
  const person = await picture(emblem(code || 'FIRST', sky, true).replace(' width="200" height="200"', ''), tall, tall).catch(() => null)
  const scene = await drawings.get(key)
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = ink.page; ctx.fillRect(0, 0, W, H)
  ctx.drawImage(scene, 0, 0)
  const fade = ctx.createLinearGradient(0, top - 46, 0, top + 2)
  fade.addColorStop(0, ink.page + '00'); fade.addColorStop(1, ink.page)
  ctx.fillStyle = fade; ctx.fillRect(0, top - 46, W, 48); ctx.fillStyle = ink.page; ctx.fillRect(0, top + 1, W, H - top)

  // Behind the person a soft round of the page's colour, so the outline holds against the place.
  const [px, py] = wide ? [W - tall - 6, top + 36 - tall] : [W - tall + 6, top + 8 - tall]
  if (person) {
    const halo = ctx.createRadialGradient(px + tall / 2, py + tall * .55, tall * .1, px + tall / 2, py + tall * .55, tall * .5)
    halo.addColorStop(0, ink.page + 'd0'); halo.addColorStop(.6, ink.page + '80'); halo.addColorStop(1, ink.page + '00')
    ctx.fillStyle = halo; ctx.fillRect(px, py, tall, tall)
    ctx.drawImage(person, px, py, tall, tall)
  }

  // The words stand on the sky, left of the person.
  const width = wide ? 620 : 730
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'
  let y = M
  if (cover.title) {
    const t = fit(ctx, cover.title, 600, 34, width, 1)
    ctx.fillStyle = ink.soft; ctx.fillText(t.lines[0], M, y += 30); y += 18
  }
  const name = fit(ctx, kind ? kind.name : FIRST_STEPS.name, 800, wide ? 80 : 112, width, 1)
  ctx.fillStyle = ink.text
  for (const l of name.lines) ctx.fillText(l, M - 3, y += name.size * 1.02)
  y += 26
  if (code) {
    const r = wide ? 26 : 31
    let x = M + r
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeStyle = ink.accent; ctx.lineWidth = 3
    for (const [i, letter] of [...code].entries()) {
      ctx.beginPath(); ctx.arc(x, y + r, r, 0, 7); ctx.stroke()
      if (i < 3) { ctx.beginPath(); ctx.moveTo(x + r, y + r); ctx.lineTo(x + r + 16, y + r); ctx.stroke() }
      ctx.fillStyle = ink.text; ctx.font = `700 ${r}px ${MONO}`; ctx.fillText(letter, x, y + r + 2)
      x += 2 * r + 16
    }
    ctx.textAlign = 'left'
    if (type.sky) { ctx.font = `700 ${wide ? 30 : 34}px ${SANS}`; ctx.fillText(SKY[type.sky].under, x - r + 12, y + r + 2) }
    ctx.textBaseline = 'alphabetic'; y += 2 * r
  }
  const line = fit(ctx, kind ? kind.line : FIRST_STEPS.line, 600, wide ? 32 : 40, wide ? 620 : 540, wide ? 2 : 3)
  ctx.fillStyle = ink.text; y += 16
  for (const l of line.lines) ctx.fillText(l, M, y += line.size * 1.3)

  // Three numbers on the ground, and who made it.
  const col = wide ? 250 : (W - 2 * M) / 3, big = wide ? 62 : 80, small = wide ? 22 : 26
  const base = wide ? H - M - 24 : top + 72
  cover.facts.forEach(({ key, value }, i) => {
    const x = M + i * col
    ctx.fillStyle = ink.text; ctx.font = `800 ${big}px ${SANS}`; ctx.fillText(num(value), x, base)
    ctx.fillStyle = ink.soft; ctx.font = `600 ${small}px ${SANS}`; ctx.fillText(FACTS[key], x, base + small + 14, col - 16)
  })
  const by = wide ? base + small + 14 : H - M + 10
  ctx.font = `700 ${wide ? 22 : 26}px ${SANS}`
  const made = T.made, at = W - M - ctx.measureText(made).width
  ctx.fillStyle = ink.text; ctx.fillText(made, at, by)
  mark(ctx, at - 40, by - 23, 1.15, ink.text)
  return canvas
}

// ---- the dialog ----

// "Share with a friend" at the end of the road. A shared page hands its own address to the phone's share sheet, or
// copies it ('copied'); the person's own page opens "Prepare to share".
export async function shareFriend(data) {
  if (!data.shared) return document.getElementById('share')?.click()
  const link = { title: document.title, url: location.href.split('#')[0] }
  try {
    if (navigator.share) return void await navigator.share(link)
    await navigator.clipboard.writeText(link.url)
    return 'copied'
  } catch (e) { if (e.name !== 'AbortError') console.warn(e) }
}

const value = (d, key) => key === 'features' || key === 'commits' ? d.months.reduce((n, m) => n + m[key], 0) : key.startsWith('longest') ? d.road[key].days : key === 'days_on' ? d.road.days_on : d[key]
const NAMED = T.named

// A path of share.py ("goals o1 title") as a name a person knows, with the id that can be left out, if it has one.
function item(path, story) {
  const [a, b, c] = path.split(' ')
  const nth = (list, id) => { const i = (list || []).findIndex(x => x.id === id); return i < 0 ? '' : ' ' + (i + 1) }
  const of = (key, name, id) => ({ key, name, id })
  if (a === 'title') return of(a, T.coverTitle)
  if (a === 'headline') return of(a, T.headline)
  if (a === 'conclusion' || a === 'findings') return of(`${a} ${b}`, a === 'conclusion' ? T.verdict(b) : T.finding(TABS.find(t => t.id === b)?.name || b))
  if (a === 'reads') return of(`${a} ${b}`, T.reading)
  if (a === 'months') return of(`${a} ${b}`, T.month(+String(b).slice(5) - 1))
  if (a === 'questions' || a === 'carry') return of(`${a} ${b}`, `${NAMED[a]} ${b}`)
  if (a === 'character') return NAMED[b] ? of(`${b} ${c}`, NAMED[b] + nth(story.character?.[b], c), c === '?' ? null : c) : of(`${a} ${b}`, b === 'story' ? T.ownStory : T.ownSummary)
  if (NAMED[a]) return of(`${a} ${b}`, NAMED[a] + nth(story[a], b), b === '?' ? null : b)
  return of(path, T.somePart)
}

// The sentence with the shared numbers and words marked.
function marked(text, why) {
  if (!why.length) return text
  const terms = [...why].sort((a, b) => b.length - a.length).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  // \b knows no Vietnamese letters, so the ends of a word are letters and numbers of any language.
  return text.normalize('NFC').split(new RegExp(`(?<![\\p{L}\\p{N}])((?:${terms})s?)(?![\\p{L}\\p{N}])`, 'iu')).map((t, i) => i % 2 ? el('mark', {}, t) : t)
}

// Which side of a question to read: the page's language, unless the part has none or only the other one has the words.
function side(a, main, page) {
  const sides = a.other ? { [main]: a, [a.other.lang]: a.other } : { [a.lang || main]: a }
  const mine = sides[page], [lang, theirs] = Object.entries(sides).find(([l]) => l !== page) || []
  if (!mine) return { text: theirs.text, why: theirs.why, lang }
  // The page's language is always read; a line says so when only the other one has the words.
  return { text: mine.text, why: mine.why, lang: page, other: !mine.why.length && theirs?.why.length ? lang : null }
}

// The titles of the hidden stumbles a part points to, or of the weaknesses when it points to no stumble.
function pointed(like, story) {
  const titles = list => (list || []).filter(x => like.includes(x.id)).map(x => x.title || x.text || x.id)
  const falls = titles(story.stumbles)
  return (falls.length ? falls : titles(story.character?.weaknesses)).slice(0, 2)
}

export function offer(data, story) {
  if (data.shared || document.getElementById('share')) return
  // Only serve.py gives a token, so without it there is nothing to open.
  fetch('token.json').then(r => r.ok ? r.json() : null).then(t => { if (t?.token) build(data, story) }).catch(() => {})
}

function build(data, story) {
  const opener = el('button', { id: 'share', type: 'button', 'aria-haspopup': 'dialog' }, T.open)
  document.getElementById('world').before(opener)
  const body = el('div', { class: 'share-body' }), foot = el('div', { class: 'share-foot' })
  const dialog = el('dialog', { class: 'share', 'aria-labelledby': 'share-title' },
    el('div', { class: 'share-head' }, el('p', { id: 'share-title' }, T.heading), el('button', { type: 'button', class: 'share-close', 'aria-label': T.close, onclick: () => dialog.close() }, '\u00d7')),
    body, foot)
  document.body.append(dialog)
  // The focus goes back to the button that was used, without moving the page.
  let used = opener
  document.addEventListener('click', e => { const b = e.target.closest?.('#share,.mirror-share'); if (b && e.isTrusted) used = b }, true)   // not the click passed on to #share
  dialog.addEventListener('close', () => (used.isConnected ? used : opener).focus({ preventScroll: true }))
  const state = { stumbles: null, out: new Set(), title: short(data.covered.months) ? T.myRoad : T.myYear, facts: ['days_on', 'longest_walk', 'chats'], extra: new Set(), kept: new Set(), answer: null }
  const sky = () => document.documentElement.dataset.world

  const button = (label, onclick, primary) => el('button', { type: 'button', class: primary ? 'go' : 'soft', onclick }, label)
  function show(heading, parts, back, next) {
    const h = el('h2', { tabindex: -1 }, heading)
    body.replaceChildren(h, ...parts.filter(Boolean))
    foot.replaceChildren(back ? button(T.back, back) : el('span'), next || el('span'))
    body.scrollTop = 0; h.focus()
  }
  const pub = publishing({ el, button, show, dialog, body, traveller: { type: data.type, title: short(data.covered.months) ? T.myRoad : T.myYear } })

  // 1. What others see.
  function see() {
    show(T.others, [
      el('ul', { class: 'share-tabs' }, TABS.map(t => el('li', {}, t.name))),
      el('p', {}, T.private),
    ], null, button(T.next, stumbles, true))
  }

  // 2. Stumbles: an answer is needed, and none is filled in.
  function stumbles() {
    const next = button(T.next, cover, true); next.disabled = state.stumbles == null
    const list = el('ul', { class: 'share-ticks' }, (story.stumbles || []).map(s => {
      const box = el('input', { type: 'checkbox', value: s.id, onchange: () => box.checked ? state.out.delete(s.id) : state.out.add(s.id) })
      box.checked = !state.out.has(s.id)
      return el('li', {}, el('label', {}, box, el('span', {}, s.title || s.text || s.id)))
    }))
    list.hidden = state.stumbles !== true
    const answer = (label, v) => {
      const radio = el('input', { type: 'radio', name: 'share-stumbles', value: v ? 'yes' : 'no', onchange: () => { state.stumbles = v; list.hidden = !v; next.disabled = false } })
      radio.checked = state.stumbles === v
      return el('label', { class: 'share-pick' }, radio, label)
    }
    show(T.stumbles, [el('div', { class: 'share-row', role: 'radiogroup', 'aria-label': T.stumbles }, answer(T.yes, true), answer(T.no, false)), list], see, next)
  }

  // 3. The cover, drawn as it is chosen.
  function cover() {
    const next = button(T.prepare, prepare, true)
    const canvas = el('canvas', { class: 'share-cover', role: 'img', 'aria-label': T.coverPicture })
    let drawn = Promise.resolve()
    const paint = () => {
      next.disabled = state.facts.length !== 3
      const facts = state.facts.map(key => ({ key, value: value(data, key) }))
      drawn = drawn.then(() => drawCover(canvas, { size: 'wide', sky: sky(), type: data.type, cover: { title: state.title, facts } })).catch(e => console.warn(e))
    }
    const keys = Object.keys(FACTS).filter(k => data.has_code || k !== 'features' && k !== 'commits')
    const chips = keys.map(key => {
      const chip = el('button', { type: 'button', class: 'share-chip', 'aria-pressed': 'false', 'data-fact': key, onclick: () => {
        const i = state.facts.indexOf(key)
        if (i >= 0) state.facts.splice(i, 1); else if (state.facts.length < 3) state.facts.push(key)
        press(); paint()
      } }, el('b', {}, num(value(data, key))), ' ' + FACTS[key])
      return chip
    })
    const press = () => chips.forEach(c => { const on = state.facts.includes(c.dataset.fact); c.setAttribute('aria-pressed', on); c.classList.toggle('full', !on && state.facts.length === 3) })
    press()
    const title = el('input', { type: 'text', maxlength: 80, value: state.title, id: 'share-name', oninput: () => { state.title = title.value.trim(); paint() } })
    show(T.cover, [canvas, el('label', { for: 'share-name' }, T.titleField), title, el('p', { class: 'share-label' }, T.pick), el('div', { class: 'share-chips' }, chips)], stumbles, next)
    paint()
  }

  // 4. share.py checks the words and makes the folder.
  async function prepare() {
    show(T.checking, [el('p', { role: 'status' }, T.moment)])
    const leave_out = [...state.out, ...state.extra].filter(id => state.stumbles || !(story.stumbles || []).some(s => s.id === id))
    let answer
    try {
      const { token } = await (await fetch('token.json')).json()
      const r = await fetch('share', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Share-Token': token },
        body: JSON.stringify({ stumbles: state.stumbles, leave_out, title: state.title, facts: state.facts }) })
      answer = await r.json()
    } catch { answer = { ok: false, error: T.silent, hits: [], own: true } }
    if (!dialog.open) return
    state.answer = answer
    if (!answer.ok) return refused(answer)
    compare(answer)
  }

  function refused({ error, hits, own }) {
    const lines = [...new Set((hits || []).map(h => {
      const it = item(h.item, story)
      return T.hit(it.name, h.what, it.key === 'title')
    }))]
    show(T.nothing, [lines.length ? el('ul', { class: 'share-hits', role: 'alert' }, lines.map(l => el('li', {}, l))) : el('p', { role: 'alert' }, own ? error : T.failed(error))],
      cover, button(T.again, prepare, true))
  }

  // Sentences that may still tell a stumble, and names that may be private. One answer for each part.
  function compare(answer) {
    const parts = new Map(), page = document.documentElement.lang, main = answer.see.story.lang
    // `kept` is what a "Keep" remembers, whichever language was read.
    const add = (path, kept, shown, like = [], moment, unread) => {
      if (state.kept.has(path + '|' + kept)) return
      const it = item(path, story)
      if (!parts.has(it.key)) parts.set(it.key, { ...it, texts: [], marks: [], like: [], moment, unread })
      const p = parts.get(it.key); p.marks.push(path + '|' + kept); p.like.push(...like); if (shown.text) p.texts.push(shown)
    }
    answer.ask.forEach(a => add(a.item, a.text, side(a, main, page), a.like, a.moment, a.unread))
    // A part that only reads like a stumble comes without its words.
    answer.similar.forEach(s => {
      const [name, id] = s.item.split(' ')
      const found = [answer.see.story, answer.see.other].filter(Boolean).map(v => {
        const x = (v[name] || []).find(y => y.id === id)
        return { lang: v.lang, why: [], text: x && [x.title, x.text, x.from, x.to].filter(Boolean).join('. ') || '' }
      }).filter(v => v.text)
      add(s.item, found[0]?.text || '', found.find(v => v.lang === page) || found[0] || { text: '' }, s.like)
    })
    const names = answer.look.filter(n => !state.kept.has('name|' + n))
    if (!parts.size && !names.length) return ready(answer)

    const choice = new Map(), next = button(T.go, () => {
      for (const [key, p] of parts) if (choice.get(key) === 'out') state.extra.add(p.id); else p.marks.forEach(m => state.kept.add(m))
      names.forEach(n => state.kept.add('name|' + n))
      return [...choice.values()].includes('out') ? prepare() : ready(answer)
    }, true)
    const note = el('p', { class: 'share-note', role: 'status' })
    const check = () => {
      const left = parts.size - choice.size, change = [...choice.values()].includes('change')
      next.disabled = left > 0 || change
      note.textContent = change ? T.changeFirst : left ? T.left(left) : ''
    }
    const rows = [...parts].map(([key, p], n) => {
      const radio = (label, v) => el('label', { class: 'share-pick' }, el('input', { type: 'radio', name: 'share-part-' + n, value: v, onchange: () => { choice.set(key, v); check() } }), label)
      const falls = pointed(p.like, story), reason = falls.length ? T.points(falls) : p.moment ? T.realMoment : p.unread && T.unread
      return el('li', {}, el('fieldset', {}, el('legend', {}, p.name), reason && el('p', { class: 'share-why' }, reason),
        p.texts.map(t => [t.lang !== page && el('p', { class: 'share-lang' }, T.inLang[t.lang]), el('p', { lang: t.lang }, marked(t.text, t.why)), t.other && el('p', { class: 'share-lang' }, T.otherReads[t.other])]),
        el('div', { class: 'share-row' }, p.id ? radio(T.out, 'out') : radio(T.change, 'change'), radio(T.keep, 'keep'))))
    })
    const rest = parts.size > 3 && button(T.keepRest, () => {
      body.querySelectorAll('.share-parts li').forEach((li, i) => { const key = [...parts.keys()][i]; if (!choice.has(key)) { li.querySelector('[value=keep]').checked = true; choice.set(key, 'keep') } })
      check()
    })
    show(parts.size ? T.stillTells : T.names, [
      parts.size && el('ul', { class: 'share-parts' }, rows), rest,
      answer.more > 0 && el('p', {}, T.more(answer.more)),
      names.length && parts.size && el('h3', {}, T.names),
      names.length && el('ul', { class: 'share-tabs' }, names.map(n => el('li', {}, n))),
      names.length && el('p', {}, T.namesHow),
      note,
    ], cover, next)
    check()
  }

  // 5. Ready: the page as others get it, its cover picture, and the button that publishes it.
  function ready(answer) {
    let look = sky()
    const frame = el('iframe', { class: 'share-frame', title: T.sharedPage })
    const facts = answer.see.data.cover, type = answer.see.data.type
    const canvas = el('canvas', { class: 'share-cover', role: 'img', 'aria-label': T.coverPicture })
    let drawn = Promise.resolve(), published = null
    const worlds = ['day', 'night'].map(w => el('button', { type: 'button', class: 'share-chip', 'data-world-pick': w, onclick: () => see(w) }, w === 'day' ? T.day : T.night))
    function see(w) {
      look = w
      worlds.forEach(b => b.setAttribute('aria-pressed', b.dataset.worldPick === w))
      frame.src = `share/?world=${w}&lang=${document.documentElement.lang}`
      drawn = drawn.then(() => drawCover(canvas, { size: 'wide', sky: w, cover: facts, type })).catch(e => console.warn(e))
    }
    // The picture goes as it is drawn now.
    const go = button(T.publish.go, async () => {
      go.disabled = true
      await drawn
      pub.send({ name: facts.title || (short(data.covered.months) ? T.myRoad : T.myYear), facts: facts.facts.map(f => `${num(f.value)} ${FACTS[f.key]}`),
        image: canvas.toDataURL('image/png').split(',')[1], lang: document.documentElement.lang, mark: answer.mark,
        drawn: { sky: look, lang: document.documentElement.lang, cover: facts, type: { code: type.code, sky: type.sky, first_steps: type.first_steps } } }, published)
    }, true)
    const note = el('p', { class: 'share-note' }, T.notYet)
    show(T.ready, [
      el('div', { class: 'share-row', role: 'group', 'aria-label': T.world }, worlds), frame,
      el('h3', {}, T.coverPicture), canvas, note,
    ], cover, go)
    const sent = el('div', { class: 'share-sent' }, el('p', {}, T.publish.sent))
    foot.prepend(sent)
    see(look)
    pub.status().then(v => {
      published = v?.published || null
      if (!published || !go.isConnected) return
      go.textContent = T.publish.update
      note.remove()
      body.querySelector('h2').after(pub.card(published))
    })
  }

  opener.addEventListener('click', () => { state.extra.clear(); state.kept.clear(); dialog.showModal(); pub.open(see) })
}
