# Contributing

Thank you. Small, clear changes are the easiest to take in.

**One rule comes first: never put a real chat in this repository.** Not in a test, not in an issue, not in a pull request. Tests use invented data only. No real names of people, clients, projects or systems.

## What you need

Python 3.9 or newer and git. The word tests also need Node.js 22 or newer. The skill itself uses the Python standard library and plain HTML, CSS and JavaScript: no packages.

## Run the tests

```bash
python3 tests/test_journey.py
python3 tests/test_readers.py
python3 tests/test_share.py
python3 tests/test_publish.py
node tests/test_words.mjs
node tests/test_qr.mjs
node tests/test_tales.mjs
node tests/test_tales_vi.mjs
```

These also run on every push and pull request. Four more tests open the page in a headless Chrome. Run them when you change the page; `CHROME=/path/to/chrome` picks the browser.

```bash
node tests/test_page.mjs
node tests/test_road.mjs
node tests/test_share_page.mjs
```

The fourth, `tests/test_one_file.mjs`, is run by `test_share.py`.

To see the page with invented data:

```bash
export YEAR_WITH_AI_DATA="$(mktemp -d)"
python3 tests/make_sample.py "$YEAR_WITH_AI_DATA" full
python3 scripts/journey.py --year 2026
cp tests/sample_story.json "$YEAR_WITH_AI_DATA/2026/story.json"
cp tests/sample_story.vi.json "$YEAR_WITH_AI_DATA/2026/story.vi.json"
python3 scripts/serve.py --year 2026
```

## Add an AI tool

Only tools that run on the person's own computer and keep their history there. Read [`references/tools.md`](references/tools.md), then add a reader to `scripts/readers.py` and invented examples to `tests/test_readers.py`. Open the history read only. Say in the pull request what the tool's history does not show.

## Add a language

The page speaks English and Vietnamese. A language touches these places:

- `assets/report/words.<lang>.js` and `assets/report/tales.<lang>.js`, with the same keys as `words.js` and `tales.js`;
- `assets/report/lang.js`, which picks the language;
- `scripts/share.py`, which checks the story and builds what is shared;
- `references/story.md`, the rules for writing a story;
- tests like `test_words.mjs` and `test_tales_vi.mjs`, and an invented story in that language.

Write the words as a person would say them. Please open an issue first, so we can agree on the names of the sixteen travellers.

## Pictures in the README

`node docs/images/make.mjs <folder with invented data>` makes every picture and the film again. It needs Node 22, Python 3.9, Chrome and `img2webp`. Never point it at your own data.

## Security

Found a leak? Do not open an issue. See [SECURITY.md](SECURITY.md).
