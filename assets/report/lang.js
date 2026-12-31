// Picks the language before any word is loaded: the pages import './words.js' and './tales.js', and an import map
// points both at the Vietnamese files when Vietnamese is shown, so only one language is ever loaded.
(async () => {
  const KEY = 'year-with-ai-lang', asked = new URLSearchParams(location.search).get('lang')
  const get = name => fetch(name).then(r => r.ok ? r.json() : null).catch(() => null)
  const [data, story] = await Promise.all([get('data.json'), get('story.json')])
  const main = story ? story.lang === 'vi' ? 'vi' : 'en' : null, other = main === 'vi' ? 'en' : 'vi'
  // A shared page says which languages it has. The private page asks serve.py which story files there are.
  const both = !!story && (data?.langs ? data.langs.length > 1 : !!(await get('langs.json'))?.files.includes(`story.${other}.json`))
  let saved = null
  try { saved = localStorage.getItem(KEY) } catch {}
  const want = [asked, saved, navigator.language.startsWith('vi') ? 'vi' : 'en'].find(l => l === 'en' || l === 'vi')
  const now = !story || both ? want : main
  // share.html, the page as one file, holds its scripts in itself and says where each one is.
  if (now === 'vi' || window.oneFile) {
    const map = document.createElement('script')
    map.type = 'importmap'; map.textContent = JSON.stringify({ imports: window.oneFile?.(now) || { './words.js': './words.vi.js', './tales.js': './tales.vi.js' } })
    document.head.append(map)
  }
  document.documentElement.lang = now
  window.lang = {
    both, story: both && now !== main ? `story.${now}.json` : 'story.json',
    change: () => {
      try { localStorage.setItem(KEY, now === 'vi' ? 'en' : 'vi') } catch {}
      const url = new URL(location.href); url.searchParams.delete('lang'); history.replaceState(null, '', url); location.reload()
    },
  }
  // share.py copies what a script imports, so the Vietnamese files are named as imports here; this is never run.
  const copied = () => [import('./words.vi.js'), import('./tales.vi.js')]
  const packed = window.oneFile && 'ywa/app.js'
  await (packed ? import(packed) : import('./app.js'))
})()
