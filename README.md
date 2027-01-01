# Claude Skills and Widgets

Things built with Claude that you can copy: skills that teach Claude a job, connectors that give Claude a new place to work, and Home Screen and Lock Screen widgets for iPhone and iPad.

## Skills

A skill is a folder of instructions, and sometimes small tools, that Claude loads when a request matches it.

| Skill | What it does | Needs |
| --- | --- | --- |
| [Wrapped](skills/wrapped) | A year in review for one relationship, from your own texts and mail. `wrap nice` (the default) shows the person how much you love, admire and respect them, with a couple of jokes; `wrap mean` is a roast. Texted with GIFs | A Mac, Messages, [exo-mesh](https://github.com/AaronRoeF/exo-mesh) |
| [LANTERN Meditation](skills/lantern-meditation) | A guided breathing meditation built on your own daily affirmations and one wisdom story, taught in seven moves so it lands. One move per turn; say "let's begin" to start | Nothing extra. Works in typed chat, designed for voice |
| [Consumer Claims](skills/consumer-claims) | Gets you made whole when a company breaks a commitment: builds the claim, argues it with the reps in your voice, escalates, and keeps the record | Nothing extra |

## Connectors

A connector gives Claude tools for a place it could not reach before. You run it, then add its address to Claude once.

| Connector | What it does | Needs |
| --- | --- | --- |
| [Things Relay](connectors/things-relay) | Read and edit your Things to-dos from Claude on your phone or the web. The official cloud connector can only add; this one passes Claude through to the full tool inside Things for Mac, behind your own token | A Mac that stays on with Things 3.26 or later, Python 3.9 or later, a public HTTPS address such as Tailscale Funnel |
| [Vault Relay for Obsidian](connectors/vault-relay) | Search and read your Obsidian vault from Claude on your phone or the web. Read-only, and the folders you block do not exist as far as Claude can tell | A computer that stays on with your Obsidian vault, Python 3.9 or later, a public HTTPS address such as Tailscale Funnel |

Both relays follow one design: [one narrow public door to private tools](docs/private-relay.svg). Each has a `SPEC.md` that ties every requirement to a test.

## Widgets

Widgets are built by describing them to Claude. No Xcode, no developer account, no App Store review.

Each widget here is two small files: `widget.js` (what it draws and does) and `widget.json` (its name, the request that made it, and what it is allowed to reach). The Claude app runs them and iOS draws them as native widgets.

| Widget | What it does | Sizes |
| --- | --- | --- |
| [Daily Principle](widgets/daily-principle) | One principle or classic quote a day, a Next button, favorites, a copy button, and a daily practice question | Small, medium, large, extra large, Lock Screen |
| [Meditation Streak](widgets/meditation-streak) | One tap to mark that you sat today, a streak, and week, month and six-month views. Mark past days too | Small, medium, large, extra large, Lock Screen, Control Center |

<p>
  <img src="widgets/daily-principle/preview/small.svg" alt="Daily Principle, small" height="162">
  <img src="widgets/daily-principle/preview/medium.svg" alt="Daily Principle, medium" height="162">
</p>

### Build and install a widget

The full walkthrough is in [docs/TUTORIAL.md](docs/TUTORIAL.md). The short version:

1. Update to iOS 26.4 or later and the newest Claude app.
2. In a Claude chat, describe the widget you want, or hand Claude a widget from this repo and ask for your own copy.
3. Add "Widgets" from Claude to your Home Screen and choose the widget.

## Credits

Skills, connectors and widgets designed and directed by **af** ([aaronfulkerson.com](https://aaronfulkerson.com)), built with Claude. The color palette is af's, from his blog.

## Layout

```
skills/<name>/SKILL.md        the skill
skills/<name>/bin/            its tools, when it has any
connectors/<name>/            a connector: one program, its spec, its tests, its README
connectors/check_specs.py     checks that every requirement has a test
widgets/<name>/widget.js      the widget
widgets/<name>/widget.json    its manifest
widgets/<name>/preview/       pictures of each size
widgets/<name>/copy/          a web page the widget opens, when it has one
docs/TUTORIAL.md              how to build and install
docs/README-TEMPLATE.md       the Why, How, What shape every README here follows
```
