// "Prepare to share": a dialog on the private page, and the cover picture. serve.py makes the shared folder with
// share.py; nothing here goes to the internet. All text goes in as text, never as HTML.
import { TABS, TYPES, SKY, FIRST_STEPS, short } from './words.js'
import * as world from './world.js'

const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v != null && v !== false) e.setAttribute(k, v === true ? '' : v)
  e.append(...kids.flat(9).filter(k => k != null && k !== false))
  return e
}

// ---- the cover picture ----

export const SIZES = { wide: [1200, 630], square: [1080, 1080] }
const FACTS = { days_on: 'days on the road', longest_walk: 'days longest walk', longest_rest: 'days longest rest', chats: 'chats', messages: 'messages', talk_hours: 'hours of talk', features: 'features added', commits: 'saved changes' }
const INK = { day: { text: '#0e1a24', soft: '#3b4754', page: '#ffffff', accent: '#2445e8' }, night: { text: '#eaf4ee', soft: '#c4d8d1', page: '#071a1c', accent: '#a9b8ff' } }
const SANS = '"Plus Jakarta Sans", system-ui, sans-serif', MONO = '"JetBrains Mono", ui-monospace, monospace'
const drawings = new Map()

// An SVG drawing as a picture a canvas can take.
function picture(svg, w, h) {
  return new Promise((done, failed) => {
    const url = URL.createObjectURL(new Blob([svg.replace('<svg ', `<svg width="${w}" height="${h}" `)], { type: 'image/svg+xml' })), img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); done(img) }
    img.onerror = () => { URL.revokeObjectURL(url); failed(new Error('The picture could not be drawn.')) }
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
  let emblem = null
  if (code && world.emblem) emblem = await picture(world.emblem(code, sky), 120, 120).catch(() => null)
  const scene = await drawings.get(key)
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = ink.page; ctx.fillRect(0, 0, W, H)
  ctx.drawImage(scene, 0, 0)
  const fade = ctx.createLinearGradient(0, top - 46, 0, top + 2)
  fade.addColorStop(0, ink.page + '00'); fade.addColorStop(1, ink.page)
  ctx.fillStyle = fade; ctx.fillRect(0, top - 46, W, 48); ctx.fillStyle = ink.page; ctx.fillRect(0, top + 1, W, H - top)

  // The words stand on the sky, left of the light and the tree.
  const width = wide ? 660 : 730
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
  const line = fit(ctx, kind ? kind.line : FIRST_STEPS.line, 600, wide ? 32 : 40, wide ? 620 : 640, 2)
  ctx.fillStyle = ink.text; y += 16
  for (const l of line.lines) ctx.fillText(l, M, y += line.size * 1.3)
  if (emblem) ctx.drawImage(emblem, W - M - 120, M, 120, 120)

  // Three numbers on the ground, and who made it.
  const col = wide ? 250 : (W - 2 * M) / 3, big = wide ? 62 : 80, small = wide ? 22 : 26
  const base = wide ? H - M - 24 : top + 72
  cover.facts.forEach(({ key, value }, i) => {
    const x = M + i * col
    ctx.fillStyle = ink.text; ctx.font = `800 ${big}px ${SANS}`; ctx.fillText(value.toLocaleString('en-US'), x, base)
    ctx.fillStyle = ink.soft; ctx.font = `600 ${small}px ${SANS}`; ctx.fillText(FACTS[key], x, base + small + 14, col - 16)
  })
  const by = wide ? base + small + 14 : H - M + 10
  ctx.font = `700 ${wide ? 22 : 26}px ${SANS}`
  const made = 'Made with RotexAI', at = W - M - ctx.measureText(made).width
  ctx.fillStyle = ink.text; ctx.fillText(made, at, by)
  mark(ctx, at - 40, by - 23, 1.15, ink.text)
  return canvas
}

// ---- the dialog ----

const value = (d, key) => key === 'features' || key === 'commits' ? d.months.reduce((n, m) => n + m[key], 0) : key.startsWith('longest') ? d.road[key].days : key === 'days_on' ? d.road.days_on : d[key]
const NAMED = { turns: 'Turning point', glimmers: 'Glimmer', stumbles: 'Stumble', lessons: 'Lesson', goals: 'Goal', questions: 'Question', carry: 'Sentence to copy', strengths: 'Strength', weaknesses: 'Weakness', advice: 'Advice' }
const CONCLUSIONS = { good: 'Better', gap: 'Weaker', next: 'Next' }
const MONTHS = 'January February March April May June July August September October November December'.split(' ')

// A path of share.py ("goals o1 title") as a name a person knows, with the id that can be left out, if it has one.
function item(path, story) {
  const [a, b, c] = path.split(' ')
  const nth = (list, id) => { const i = (list || []).findIndex(x => x.id === id); return i < 0 ? '' : ' ' + (i + 1) }
  const of = (key, name, id) => ({ key, name, id })
  if (a === 'title') return of(a, 'Your cover title')
  if (a === 'headline') return of(a, 'The headline')
  if (a === 'conclusion' || a === 'findings') return of(`${a} ${b}`, a === 'conclusion' ? `Recap, ${CONCLUSIONS[b]}` : `The finding about ${b}`)
  if (a === 'months') return of(`${a} ${b}`, `The month ${MONTHS[+String(b).slice(5) - 1] || ''}`.trim())
  if (a === 'questions' || a === 'carry') return of(`${a} ${b}`, `${NAMED[a]} ${b}`)
  if (a === 'character') return NAMED[b] ? of(`${b} ${c}`, NAMED[b] + nth(story.character?.[b], c), c === '?' ? null : c) : of(`${a} ${b}`, b === 'story' ? 'Your story' : 'Your summary')
  if (NAMED[a]) return of(`${a} ${b}`, NAMED[a] + nth(story[a], b), b === '?' ? null : b)
  return of(path, 'A part of your story')
}
const HOLDS = what => what === 'words that are too long' ? 'is too long' : what.startsWith('it repeats') ? 'repeats something you are not showing' : `holds ${what}`

// The sentence with the shared numbers and words marked.
function marked(text, why) {
  if (!why.length) return text
  const terms = why.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  return text.split(new RegExp(`\\b((?:${terms})s?)\\b`, 'i')).map((t, i) => i % 2 ? el('mark', {}, t) : t)
}

export function offer(data, story) {
  if (data.shared || document.getElementById('share')) return
  // Only serve.py gives a token, so without it there is nothing to open.
  fetch('token.json').then(r => r.ok ? r.json() : null).then(t => { if (t?.token) build(data, story) }).catch(() => {})
}

function build(data, story) {
  const opener = el('button', { id: 'share', type: 'button', 'aria-haspopup': 'dialog' }, 'Share')
  document.getElementById('world').before(opener)
  const body = el('div', { class: 'share-body' }), foot = el('div', { class: 'share-foot' })
  const dialog = el('dialog', { class: 'share', 'aria-labelledby': 'share-title' },
    el('div', { class: 'share-head' }, el('p', { id: 'share-title' }, 'Prepare to share'), el('button', { type: 'button', class: 'share-close', 'aria-label': 'Close', onclick: () => dialog.close() }, '\u00d7')),
    body, foot)
  document.body.append(dialog)
  dialog.addEventListener('close', () => opener.focus())
  const state = { stumbles: null, out: new Set(), title: short(data.covered.months) ? 'My road with AI' : 'My year with AI', facts: ['days_on', 'longest_walk', 'chats'], extra: new Set(), kept: new Set(), answer: null }
  const sky = () => document.documentElement.dataset.world

  const button = (label, onclick, primary) => el('button', { type: 'button', class: primary ? 'go' : 'soft', onclick }, label)
  function show(heading, parts, back, next) {
    const h = el('h2', { tabindex: -1 }, heading)
    body.replaceChildren(h, ...parts.filter(Boolean))
    foot.replaceChildren(back ? button('Back', back) : el('span'), next || el('span'))
    body.scrollTop = 0; h.focus()
  }

  // 1. What others see.
  function see() {
    show('What others will see', [
      el('ul', { class: 'share-tabs' }, TABS.map(t => el('li', {}, t.name))),
      el('p', {}, 'Your messages, project names and keys are never on it.'),
    ], null, button('Next', stumbles, true))
  }

  // 2. Stumbles: an answer is needed, and none is filled in.
  function stumbles() {
    const next = button('Next', cover, true); next.disabled = state.stumbles == null
    const list = el('ul', { class: 'share-ticks' }, (story.stumbles || []).map(s => {
      const box = el('input', { type: 'checkbox', value: s.id, onchange: () => box.checked ? state.out.delete(s.id) : state.out.add(s.id) })
      box.checked = !state.out.has(s.id)
      return el('li', {}, el('label', {}, box, el('span', {}, s.title || s.text || s.id)))
    }))
    list.hidden = state.stumbles !== true
    const answer = (label, v) => {
      const radio = el('input', { type: 'radio', name: 'share-stumbles', value: label.toLowerCase(), onchange: () => { state.stumbles = v; list.hidden = !v; next.disabled = false } })
      radio.checked = state.stumbles === v
      return el('label', { class: 'share-pick' }, radio, label)
    }
    show('Show your stumbles to others?', [el('div', { class: 'share-row', role: 'radiogroup', 'aria-label': 'Show your stumbles to others?' }, answer('Yes', true), answer('No', false)), list], see, next)
  }

  // 3. The cover, drawn as it is chosen.
  function cover() {
    const next = button('Prepare', prepare, true)
    const canvas = el('canvas', { class: 'share-cover', role: 'img', 'aria-label': 'Your cover picture' })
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
      } }, el('b', {}, value(data, key).toLocaleString('en-US')), ' ' + FACTS[key])
      return chip
    })
    const press = () => chips.forEach(c => { const on = state.facts.includes(c.dataset.fact); c.setAttribute('aria-pressed', on); c.classList.toggle('full', !on && state.facts.length === 3) })
    press()
    const title = el('input', { type: 'text', maxlength: 80, value: state.title, id: 'share-name', oninput: () => { state.title = title.value.trim(); paint() } })
    show('Your cover', [canvas, el('label', { for: 'share-name' }, 'Title'), title, el('p', { class: 'share-label' }, 'Pick three numbers'), el('div', { class: 'share-chips' }, chips)], stumbles, next)
    paint()
  }

  // 4. share.py checks the words and makes the folder.
  async function prepare() {
    show('Checking your words', [el('p', { role: 'status' }, 'One moment.')])
    const leave_out = [...state.out, ...state.extra].filter(id => state.stumbles || !(story.stumbles || []).some(s => s.id === id))
    let answer
    try {
      const { token } = await (await fetch('token.json')).json()
      const r = await fetch('share', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Share-Token': token },
        body: JSON.stringify({ stumbles: state.stumbles, leave_out, title: state.title, facts: state.facts }) })
      answer = await r.json()
    } catch { answer = { ok: false, error: 'The report program does not answer. Start it again.', hits: [] } }
    if (!dialog.open) return
    state.answer = answer
    if (!answer.ok) return refused(answer)
    compare(answer)
  }

  function refused({ error, hits }) {
    const lines = [...new Set((hits || []).map(h => {
      const it = item(h.item, story)
      return `${it.name} ${HOLDS(h.what)}. ${it.key === 'title' ? 'Change the title.' : 'Ask your AI to change it.'}`
    }))]
    show('Nothing was made', [lines.length ? el('ul', { class: 'share-hits', role: 'alert' }, lines.map(l => el('li', {}, l))) : el('p', { role: 'alert' }, error)],
      cover, button('Try again', prepare, true))
  }

  // Sentences that may still tell a stumble, and names that may be private. One answer for each part.
  function compare(answer) {
    const parts = new Map()
    const add = (path, text, why = []) => {
      if (state.kept.has(path + '|' + text)) return
      const it = item(path, story)
      if (!parts.has(it.key)) parts.set(it.key, { ...it, texts: [], marks: [], why: [] })
      const p = parts.get(it.key); p.marks.push(path + '|' + text); p.why.push(...why); if (text) p.texts.push(text)
    }
    answer.ask.forEach(a => add(a.item, a.text, a.why))
    // A part that only reads like a stumble comes without its words.
    answer.similar.forEach(s => {
      const [name, id] = s.item.split(' '), x = (answer.see.story[name] || []).find(v => v.id === id)
      const words = x && [x.title, x.text, x.from, x.to].filter(Boolean).join('. ')
      add(s.item, words || '')
    })
    const names = answer.look.filter(n => !state.kept.has('name|' + n))
    if (!parts.size && !names.length) return ready(answer)

    const choice = new Map(), next = button('Continue', () => {
      for (const [key, p] of parts) if (choice.get(key) === 'out') state.extra.add(p.id); else p.marks.forEach(m => state.kept.add(m))
      names.forEach(n => state.kept.add('name|' + n))
      return [...choice.values()].includes('out') ? prepare() : ready(answer)
    }, true)
    const note = el('p', { class: 'share-note', role: 'status' })
    const check = () => {
      const left = parts.size - choice.size, change = [...choice.values()].includes('change')
      next.disabled = left > 0 || change
      note.textContent = change ? 'Ask your AI to change it, then prepare again.' : left ? `${left} to answer` : ''
    }
    const rows = [...parts].map(([key, p], n) => {
      const radio = (label, v) => el('label', { class: 'share-pick' }, el('input', { type: 'radio', name: 'share-part-' + n, value: v, onchange: () => { choice.set(key, v); check() } }), label)
      return el('li', {}, el('fieldset', {}, el('legend', {}, p.name), p.texts.map(t => el('p', {}, marked(t, p.why))),
        el('div', { class: 'share-row' }, p.id ? radio('Leave out', 'out') : radio('Change it', 'change'), radio('Keep', 'keep'))))
    })
    const rest = parts.size > 3 && button('Keep all the others', () => {
      body.querySelectorAll('.share-parts li').forEach((li, i) => { const key = [...parts.keys()][i]; if (!choice.has(key)) { li.querySelector('[value=keep]').checked = true; choice.set(key, 'keep') } })
      check()
    })
    show(parts.size ? 'Does this still tell a stumble?' : 'Are these names private?', [
      parts.size && el('ul', { class: 'share-parts' }, rows), rest,
      answer.more > 0 && el('p', {}, `${answer.more} more ${answer.more === 1 ? 'part shares' : 'parts share'} a word or number. Look for ${answer.more === 1 ? 'it' : 'them'} in the preview.`),
      names.length && parts.size && el('h3', {}, 'Are these names private?'),
      names.length && el('ul', { class: 'share-tabs' }, names.map(n => el('li', {}, n))),
      names.length && el('p', {}, 'If one is private, ask your AI to take it out. Continue if none is.'),
      note,
    ], cover, next)
    check()
  }

  // 5. Ready: the page as others get it, the picture and the file.
  function ready(answer) {
    let look = sky()
    const frame = el('iframe', { class: 'share-frame', title: 'The shared page' })
    const facts = answer.see.data.cover, type = answer.see.data.type
    const canvases = Object.keys(SIZES).map(size => [size, el('canvas', { class: 'share-cover ' + size, role: 'img', 'aria-label': `The ${size} cover picture` })])
    let drawn = Promise.resolve()
    const worlds = ['day', 'night'].map(w => el('button', { type: 'button', class: 'share-chip', 'data-world-pick': w, onclick: () => see(w) }, w === 'day' ? 'Day' : 'Night'))
    function see(w) {
      look = w
      worlds.forEach(b => b.setAttribute('aria-pressed', b.dataset.worldPick === w))
      frame.src = `share/?world=${w}`
      canvases.forEach(([size, c]) => { drawn = drawn.then(() => drawCover(c, { size, sky: w, cover: facts, type })).catch(e => console.warn(e)) })
    }
    const save = size => () => canvases.find(c => c[0] === size)[1].toBlob(blob => {
      const url = URL.createObjectURL(blob)
      el('a', { href: url, download: `my-year-with-ai-${data.year}-${size}-${look}.png` }).click()
      setTimeout(() => URL.revokeObjectURL(url), 10000)
    }, 'image/png')
    show('Ready', [
      el('div', { class: 'share-row', role: 'group', 'aria-label': 'World' }, worlds), frame,
      el('h3', {}, 'Save the cover picture'),
      el('div', { class: 'share-covers' }, canvases.map(([size, c]) => el('figure', {}, c, button(size === 'wide' ? 'Wide' : 'Square', save(size))))),
      el('a', { class: 'soft share-zip', href: 'share.zip', download: `my-year-with-ai-${data.year}.zip` }, 'Save the page as one file'),
      el('p', { class: 'share-note' }, 'Nothing is on the internet yet.'),
      // The step that publishes the page goes here.
      el('div', { class: 'share-publish' }),
    ], cover, button('Done', () => dialog.close(), true))
    see(look)
  }

  opener.addEventListener('click', () => { state.extra.clear(); state.kept.clear(); dialog.showModal(); see() })
}
