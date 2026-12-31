// The last step of "Prepare to share": publish on RotexAI, and the steps as they happen. serve.py does the work and
// holds the sign-in; this page only starts it, watches it, passes on a yes or a no and stops it. RotexAI's words go in
// as text, never as HTML.
import { SHARE as T, TYPES, FIRST_STEPS } from './words.js'
import { play } from './sound.js'
import { emblem } from './people.js'
import { qrSvg } from './qr.js'

const P = T.publish
const STEPS = ['signin', 'place', 'sending', 'building', 'ready']
const SAID = ['plan_limit', 'no_place', 'build_hours', 'build_failed', 'failed']    // RotexAI's own words add something

// Made by the program at this page's press: without it the program tells no sign-in link and takes no answer.
const RUN = 'year-with-ai-run'
let run = ''
try { run = sessionStorage.getItem(RUN) || '' } catch {}

async function ask(path, body = {}) {
  const { token } = await (await fetch('token.json')).json()
  const r = await fetch('publish/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Share-Token': token }, body: JSON.stringify({ ...body, run }) })
  const got = await r.json()
  if (got.run) { run = got.run; try { sessionStorage.setItem(RUN, run) } catch {} }
  return got
}

// `ui` is the dialog of share.js: {el, button, show, dialog, body}. `traveller` is {type, title}: the type of data.json
// and the cover's own first words.
export function publishing({ el, button, show, dialog, body, traveller }) {
  let key = '', marker = null, timer = 0, seen = true, updating = false, going = false, start = () => {}

  const out = (href, text, kind) => el('a', { href, target: '_blank', rel: 'noopener noreferrer', class: kind }, text)
  const status = () => ask('status').catch(() => null)

  async function send(path, what) {
    let v
    try { v = await ask(path, what) } catch { v = null }
    if (!dialog.open) return
    if (!v) return failed({ code: 'silent', again: true })
    if (!v.ok) return failed({ code: v.error, again: false })
    render(v)
  }

  const toStart = () => { seen = true; start() }

  // ---- the card: the QR and the link, in RotexAI's look ----

  const code = traveller.type.first_steps ? null : traveller.type.code
  const cards = new Map()                                  // one for each link: it draws itself in only once

  // RotexAI's mark and name, as the page's header draws them.
  const logo = () => {
    const holder = el('p', { class: 'card-brand' })
    holder.innerHTML = '<svg width="20" height="20" viewBox="0 0 26 26" fill="none"><rect x="1" y="1" width="24" height="24" rx="6" stroke="#0e1a24" stroke-width="1.6"/><path d="M10 9.6l6 2.6M16.2 14.2l-5.4 3.2" stroke="#0e1a24" stroke-width="1.3"/><circle cx="8" cy="9" r="2.4" fill="#2445e8"/><circle cx="18" cy="13" r="2.4" fill="#2445e8"/><circle cx="9" cy="18.5" r="2.4" fill="#f26a1b"/></svg><span class="word">Rotex<span class="ai">AI</span><i></i></span>'
    return holder
  }
  const head = () => el('div', { class: 'card-head' },
    logo(),
    el('p', { class: 'card-name' }, code ? TYPES[code].name : FIRST_STEPS.name), el('p', { class: 'card-sub' }, traveller.title))

  // What the line under the QR may say: who can read, only as RotexAI told it.
  const friends = who => who === 'signed_in' ? P.scan.signed_in : who === 'public' ? P.scan.public : who === 'outside' ? P.scan.outside : who ? P.scan.after : P.scan.unsure

  // Without a link: the traveller, and where the QR will be.
  function card(url, who, wide) {
    if (!url) {
      const picture = el('div', { class: 'card-qr', 'aria-hidden': 'true' })
      picture.innerHTML = emblem(code || 'FIRST', 'day', true)
      return el('div', { class: 'share-card wait' }, head(), picture, el('p', { class: 'card-line' }, P.scan.wait))
    }
    let made = cards.get(url)
    if (!made) {
      const svg = qrSvg(url), picture = svg && el('div', { class: 'card-qr draw', role: 'img', 'aria-label': P.scan.picture })
      if (svg) picture.innerHTML = svg
      const link = el('input', { type: 'text', readonly: true, value: url, id: 'share-link', 'aria-label': P.link, onfocus: () => link.select() })
      const said = el('span', { role: 'status' })
      const copy = button(P.copy, async () => {
        try { await navigator.clipboard.writeText(url); said.textContent = P.copied } catch { link.focus(); link.select() }
      })
      const line = el('p', { class: 'card-line' })
      made = { line, node: el('div', { class: 'share-card' }, head(), picture, el('div', { class: 'card-link' }, link, el('div', { class: 'card-copy' }, copy, said), line)) }
      cards.set(url, made)
    } else made.node.querySelector('.card-qr')?.classList.remove('draw')
    made.node.classList.toggle('wide', !!wide)
    made.line.textContent = friends(who)
    return made.node
  }

  // The words on the left, the card on the right (under them on a phone).
  const beside = (left, right) => el('div', { class: 'share-pub' }, el('div', { class: 'share-left' }, left), right)

  function failed(v) {
    key = ''
    const words = v.code === 'silent' ? T.silent : P.why[v.code] || P.why.failed
    show(P.failed, [beside([
      el('p', { role: 'alert' }, words),
      v.message && SAID.includes(v.code) && el('div', {}, el('p', { class: 'share-label' }, P.says), el('p', { class: 'share-said' }, v.message)),
      v.link && el('p', {}, out(v.link, P.confirm)),
    ], v.published && card(v.published))], toStart, v.again && button(T.again, () => send('start', { again: true }), true))
  }

  function done(v) {
    const who = v.readers?.who, open = who === 'signed_in' || who === 'public' || who === 'outside'     // as RotexAI told it
    show(updating ? P.updated : P.done, [beside([
      v.unchanged && el('p', {}, P.same),
      v.cover === false && el('p', {}, P.noCover),
      v.cover === 'kept' && el('p', {}, P.keptCover),
      v.cover === 'unreadable' && el('p', {}, P.unshownCover),
      who && el('p', { class: 'share-readers' }, who === 'members' ? P.readers.members(v.readers.count) : P.readers[who]),
      !open && el('p', {}, P.letThem),
      el('p', {}, out(v.open, P.open, 'go')),
    ], card(v.url, who))], toStart, button(T.done, () => dialog.close()))
    if (going) play('ready')                                 // once, when the steps end here
    going = false
  }

  function question(q) {
    let buttons, more = null
    const reply = (yes, project) => { buttons.forEach(b => b.disabled = true); send('answer', { id: q.id, yes, project }) }
    if (q.kind === 'project' || q.kind === 'shared') {
      let picked = null
      const use = button(P.useIt, () => reply(true, picked), true)
      use.disabled = true
      more = el('div', { class: 'share-row', role: 'radiogroup', 'aria-label': P.asks[q.kind] }, q.choices.map(c =>
        el('label', { class: 'share-pick' }, el('input', { type: 'radio', name: 'share-project', value: c.id, onchange: () => { picked = c.id; use.disabled = false } }), c.id ? c.name : P.newProject)))
      buttons = [use, button(T.no, () => reply(false))]
    } else if (q.kind === 'account') buttons = [button(P.sendIt, () => reply(true), true), button(T.no, () => reply(false))]
    else buttons = [button(T.yes, () => reply(true), true), button(T.no, () => reply(false))]
    return el('div', { class: 'share-ask', role: 'group', tabindex: -1, 'aria-labelledby': 'share-why' },
      el('p', { id: 'share-why', class: 'share-label' }, q.kind === 'account' ? P.asks.account(q.account) : P.asks[q.kind]),
      q.message && el('p', { class: 'share-said' }, q.message), more, el('div', { class: 'share-row' }, buttons))
  }

  // One poll at a time, only while the steps are on the screen.
  function watch(on) {
    clearTimeout(timer)
    timer = setTimeout(async () => {
      if (!dialog.open || !on.isConnected) return
      const v = await status()
      if (!dialog.open || !on.isConnected) return
      if (v?.ok) render(v); else watch(on)
    }, 700)
  }

  function render(v) {
    if (v.state === 'idle') return start()
    seen = false
    if (v.state !== 'running') {
      clearTimeout(timer)
      return v.state === 'done' ? done(v) : failed(v)
    }
    going = true
    const now = [v.question?.id, v.stopping, v.mine].join()
    if (now !== key || !marker?.isConnected) {
      key = now
      marker = el('ol', { class: 'share-steps' }, STEPS.map(s => el('li', { 'data-step': s }, P.steps[s])))
      const stop = button(P.stop, () => { stop.disabled = true; send('cancel') })
      stop.disabled = !!v.stopping
      const box = v.question && question(v.question)
      // A question stands first, above the steps.
      show(P.heading, [beside([box, marker,
        el('p', { class: 'share-now share-hidden', role: 'status' }),
        el('p', { class: 'share-preparing', role: 'status' }),
        el('div', { class: 'share-signin' }, el('p', {}, P.signin), el('p', {}, el('a', { target: '_blank', rel: 'noopener noreferrer' }, P.signinOpen))),
        !v.mine && el('p', {}, P.elsewhere),
        el('p', { class: 'share-note' }, v.stopping ? P.stopping : P.away),
      ], el('div', { class: 'share-slot' }))], null, stop)
      box?.focus({ preventScroll: true })
    }
    // The card: waiting, then the QR as soon as the link is known.
    const slot = body.querySelector('.share-slot'), url = v.published || ''
    if (slot.dataset.url !== url || !slot.firstChild) { slot.dataset.url = url; slot.replaceChildren(card(url || null)) }
    const at = STEPS.indexOf(v.step)
    marker.querySelectorAll('li').forEach((li, i) => {
      li.className = i < at ? 'past' : ''
      if (i === at) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current')
    })
    const said = body.querySelector('.share-now'), words = v.question ? P.asking : P.steps[v.step]
    if (said.textContent !== words) said.textContent = words
    const preparing = body.querySelector('.share-preparing'), wait = v.preparing ? P.preparing : ''
    if (preparing.textContent !== wait) preparing.textContent = wait
    const signin = body.querySelector('.share-signin')
    signin.hidden = !v.signin
    if (v.signin) signin.querySelector('a').href = v.signin
    watch(marker)
  }

  return {
    status,
    card: url => card(url, null, true),                     // of a page published before
    // The dialog was opened: where publishing is, if there is anything to tell, else the first step.
    async open(first) {
      start = first
      body.replaceChildren()
      const v = await status()
      if (!dialog.open) return
      if (v?.ok && (v.state === 'running' || v.state !== 'idle' && !seen)) { marker = null; render(v) } else first()
    },
    send(what, published) { updating = !!published; key = ''; marker = null; seen = false; return send('start', what) },
  }
}
