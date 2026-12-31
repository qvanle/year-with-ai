<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-en-night.webp">
  <img src="docs/images/hero-en-day.webp" width="100%" alt="Who were you with AI this year? Four travellers on the road in their own world.">
</picture>

# year-with-ai

**A skill for your AI assistant that reads the chats on your computer and shows how you worked with AI over the year.**

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/badge-licence-en-dark.svg"><img src="docs/images/badge-licence-en-light.svg" height="24" alt="MIT licence"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/badge-python-en-dark.svg"><img src="docs/images/badge-python-en-light.svg" height="24" alt="Python 3.9 or newer"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/badge-deps-en-dark.svg"><img src="docs/images/badge-deps-en-light.svg" height="24" alt="No dependencies"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/badge-local-en-dark.svg"><img src="docs/images/badge-local-en-light.svg" height="24" alt="Runs on your computer"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/badge-langs-en-dark.svg"><img src="docs/images/badge-langs-en-light.svg" height="24" alt="English and Vietnamese"></picture>
<a href="https://github.com/qvanle/year-with-ai/actions/workflows/tests.yml"><img src="https://github.com/qvanle/year-with-ai/actions/workflows/tests.yml/badge.svg" height="24" alt="State of the tests"></a>
</p>

<p>
<a href="https://year-with-ai.rotexai.com/">Website</a> ·
<a href="#quick-start">Quick start</a> ·
<a href="#the-16-travellers">The travellers</a> ·
<a href="#privacy">Privacy</a> ·
<a href="#faq">FAQ</a> ·
<a href="README.vi.md">Tiếng Việt</a>
</p>

<img src="docs/images/film-en.webp" width="100%" alt="The page of an invented traveller: down the Recap tab, through the gate, to Wisdom and to the mirror at the end">

</div>

## Quick start

Send this to your AI:

> Install year-with-ai for me from this address: https://year-with-ai.rotexai.com

Or from GitHub, it is the same code:

> Install year-with-ai for me from this address: https://github.com/qvanle/year-with-ai

Or install it yourself. You need Python 3.9 or newer and git. In each command below you can also use `https://year-with-ai.rotexai.com` in place of the GitHub address.

<details>
<summary>Claude Code</summary>

```bash
git clone https://github.com/qvanle/year-with-ai ~/.claude/skills/year-with-ai
```

</details>

<details>
<summary>Codex</summary>

```bash
git clone https://github.com/qvanle/year-with-ai ~/.agents/skills/year-with-ai
```

</details>

<details>
<summary>Other tools</summary>

Clone it anywhere, then tell your AI: *"Read ~/year-with-ai/SKILL.md and show me my year with AI."*

```bash
git clone https://github.com/qvanle/year-with-ai ~/year-with-ai
```

</details>

Then tell your AI: *"Use the year-with-ai skill and show me my year with AI."*

It works with AI tools that run on your own computer and keep their history there; chats on a website such as claude.ai or chatgpt.com are not read. More on the website: [how to start](https://year-with-ai.rotexai.com/#start), and [with commands](https://year-with-ai.rotexai.com/#dev).

## Why

A year with AI leaves thousands of messages and no picture of how you work. This skill reads them back. It shows what you do well, what keeps going wrong, and what to do differently in your next chat.

## What you get

A page on your own computer, with seven tabs, in day and night. These pictures show an invented traveller.

<table>
<tr>
<td width="50%" valign="top"><img src="docs/images/cell-recap-en.webp" width="100%" alt="A sun with one ray for each day of the year"><br><b>When you worked</b><br>Days, hours and weeks of your year, at a glance.</td>
<td width="50%" valign="top"><img src="docs/images/cell-journey-en.webp" width="100%" alt="A grid of the hours of the week, with the busiest ones largest"><br><b>What happened</b><br>The road from your first week to your last.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/images/cell-glimmers-en.webp" width="100%" alt="A good moment of the year, told step by step"><br><b>Good moments</b><br>What went well, told as it happened, and how to do it again.</td>
<td width="50%" valign="top"><img src="docs/images/cell-stumbles-en.webp" width="100%" alt="A problem that came back, with what it cost"><br><b>What went wrong</b><br>The falls that came back, and how to notice them early.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/images/cell-wisdom-en.webp" width="100%" alt="A lesson with what happened, why, and how to fix it"><br><b>How to fix it</b><br>Lessons with a sentence to copy into your next request.</td>
<td width="50%" valign="top"><img src="docs/images/cell-character-en.webp" width="100%" alt="A mirror that shows the traveller of the year"><br><b>Who you are</b><br>One of 16 travellers, waiting in the mirror at the end.</td>
</tr>
</table>

## The 16 travellers

The way you work points to one of them. Select one to read its story.

<p align="center"><b>Skywatchers</b> · plans the way first and often asks why<br>
<a href="https://year-with-ai.rotexai.com/mcwr/"><img src="docs/images/card-mcwr-en.svg" width="23%" alt="The Lorekeeper"></a>
<a href="https://year-with-ai.rotexai.com/mcwb/"><img src="docs/images/card-mcwb-en.svg" width="23%" alt="The Mapmaker"></a>
<a href="https://year-with-ai.rotexai.com/mfwr/"><img src="docs/images/card-mfwr-en.svg" width="23%" alt="The Star Reader"></a>
<a href="https://year-with-ai.rotexai.com/mfwb/"><img src="docs/images/card-mfwb-en.svg" width="23%" alt="The Navigator"></a>
</p>

<p align="center"><b>Roadmakers</b> · plans the way first, then sees it through<br>
<a href="https://year-with-ai.rotexai.com/mchr/"><img src="docs/images/card-mchr-en.svg" width="23%" alt="The Pathfinder"></a>
<a href="https://year-with-ai.rotexai.com/mchb/"><img src="docs/images/card-mchb-en.svg" width="23%" alt="The Quartermaster"></a>
<a href="https://year-with-ai.rotexai.com/mfhr/"><img src="docs/images/card-mfhr-en.svg" width="23%" alt="The Bridge Builder"></a>
<a href="https://year-with-ai.rotexai.com/mfhb/"><img src="docs/images/card-mfhb-en.svg" width="23%" alt="The Caravan Leader"></a>
</p>

<p align="center"><b>Wanderers</b> · starts straight away and often asks why<br>
<a href="https://year-with-ai.rotexai.com/pcwr/"><img src="docs/images/card-pcwr-en.svg" width="23%" alt="The Riddle Solver"></a>
<a href="https://year-with-ai.rotexai.com/pcwb/"><img src="docs/images/card-pcwb-en.svg" width="23%" alt="The Herbalist"></a>
<a href="https://year-with-ai.rotexai.com/pfwr/"><img src="docs/images/card-pfwr-en.svg" width="23%" alt="The Deep Diver"></a>
<a href="https://year-with-ai.rotexai.com/pfwb/"><img src="docs/images/card-pfwb-en.svg" width="23%" alt="The Cloud Chaser"></a>
</p>

<p align="center"><b>Riders</b> · starts straight away, then sees it through<br>
<a href="https://year-with-ai.rotexai.com/pchr/"><img src="docs/images/card-pchr-en.svg" width="23%" alt="The Trailblazer"></a>
<a href="https://year-with-ai.rotexai.com/pchb/"><img src="docs/images/card-pchb-en.svg" width="23%" alt="The Firestarter"></a>
<a href="https://year-with-ai.rotexai.com/pfhr/"><img src="docs/images/card-pfhr-en.svg" width="23%" alt="The Sailor"></a>
<a href="https://year-with-ai.rotexai.com/pfhb/"><img src="docs/images/card-pfhb-en.svg" width="23%" alt="The Storm Rider"></a>
</p>

<p align="center"><a href="https://year-with-ai.rotexai.com/first/"><img src="docs/images/card-first-en.svg" width="23%" alt="The First Steps"></a><br>
For fewer than 14 days on the road.</p>

## How it works

<p align="center">
<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/images/how-en-dark-narrow.svg">
  <source media="(max-width: 600px)" srcset="docs/images/how-en-light-narrow.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/how-en-dark.svg">
  <img src="docs/images/how-en-light.svg" width="100%" alt="Four steps on your computer: your history, counting by script, your AI marks a sample and writes the story, the page opens. One arrow leaves the computer: the company behind your AI sees the part your AI reads. Publishing, described below, happens only when you press its button.">
</picture>
</p>

The page has a **Share** button. You choose what others see, check the sentences and look at the preview. Then **Publish on RotexAI** puts the page online in your own RotexAI account.

The page has quiet written music over the sounds of the place (wind, birds, crickets, water) and short soft effects, all made in your browser. The page is silent until you press the speaker button beside the sun and moon; if you leave the sound on, it comes back on your next visit at your first click or key.

## Put it online with RotexAI

Publishing is optional. The skill works fully without it, and you do not have to connect your AI to RotexAI for it.

1. Press **Share**, then **Publish on RotexAI**.
2. A RotexAI tab opens. Sign in, or make a free account, and allow "Year with AI on this computer".
3. Back on your page you see each step. RotexAI's own questions are shown word for word, in English, and you answer yes or no.
4. Before anything is sent you see which account it goes to. A new page is not open to people outside its project, and the page tells you who can read it when RotexAI says so. To let people who sign in read it, press **Open RotexAI** and choose that there yourself. Then copy your link.

Publishing again updates the same page at the same link.

## Privacy

The page and all files are made and kept on your computer. Your own AI tool reads a part of your old chats to write the story, so they go to that AI's company the same way as when you wrote them. Only when you press **Publish on RotexAI** are the finished page and its cover (title, three numbers and picture) sent to your own RotexAI account. Your chats and private files are never sent there, and the published page holds no messages, project names or keys.

| What | Where it goes |
| --- | --- |
| Your history, the counts, the marks, the story and the page | They stay on your computer |
| The finished page and its cover | To your own RotexAI account, only when you press **Publish on RotexAI** |
| The part of your old chats that your AI reads | To your AI's company, as when you wrote them |
| Messages, project or client names, keys, paths, the private warning | Never into what you share |

## Works with

| Tool | State |
| --- | --- |
| Claude Code, also inside apps such as Orca | Tested |
| Codex | Tested on a few short chats |
| Antigravity CLI | Tested on a few chats |
| Goose | Tested on a few very short chats |
| Gemini CLI, Qwen Code, Cursor agent transcripts, Copilot CLI, Pi | Experimental |
| OpenCode, Cursor app chats, Windsurf, Cline, Roo, Kilo, Aider | Found, not read yet |
| Other tools on your computer | Through the import format |

What each one shows and misses: [`references/tools.md`](references/tools.md).

## FAQ

<details>
<summary>How long does it take?</summary>

The quick journey gives a first page in a few minutes. The full reading marks all messages and chats, and takes longer.

</details>

<details>
<summary>Does it cost anything?</summary>

The skill is free under the MIT licence. Your AI tool does the reading and writing, so it counts in that tool's usual usage. The full reading uses more of it.

</details>

<details>
<summary>Can it read claude.ai or chatgpt.com?</summary>

No. It reads only tools that run on your computer and keep their history there.

</details>

<details>
<summary>Is it a personality test?</summary>

No. It reads habits in how you worked. It does not measure your worth or the time you saved. This is the first version, and the lines between the types may move once.

</details>

<details>
<summary>How do I delete everything?</summary>

If you turned on the monthly run, first run `scripts/install_monthly.sh --remove`. Then delete the folder `~/.year-with-ai/` (or the one in `YEAR_WITH_AI_DATA`) and the skill's folder. A page you published stays in your RotexAI account until you delete it there.

</details>

<details>
<summary>Can I share it without the stumbles?</summary>

Yes. The Share steps ask first. Say no, and the stumbles, your own weaknesses and what came from them are left out. You can also leave out single stumbles.

</details>

<details>
<summary>Which AI do I need?</summary>

One that runs on your computer and keeps its history there. See the table above.

</details>

## Roadmap

- [x] Publish your journey with RotexAI and open it to people who sign in
- [ ] Read more tools
- [ ] Two years side by side, from 2027

## Contributing

Fixes and new readers are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) says how to run the tests and how to add a tool or a language. Never put a real chat in a test or an issue. Found a leak? Report it privately, as [SECURITY.md](SECURITY.md) says.

If the page told you something about your year, a star helps others find it.

<div align="center">

<img src="docs/images/foot.webp" width="100%" alt="A road with lamps in the night forest, and the traveller walking it">

Made by <a href="https://rotexai.com">RotexAI</a> · <a href="LICENSE">MIT licence</a>

</div>
