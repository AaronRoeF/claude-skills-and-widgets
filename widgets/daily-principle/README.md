# Daily Principle

One line a day: 42 principles shown with no name, mixed with 22 classic quotes that carry their author's name.

Widget by **af** ([aaronfulkerson.com](https://aaronfulkerson.com)). The 42 principles are a personal list. Some echo sayings that have been around a long time, so none of them carries an author's name. A name appears only where the author is verified.

<p>
  <img src="preview/small.svg" alt="Small" height="162">
  <img src="preview/medium.svg" alt="Medium" height="162">
</p>
<p>
  <img src="preview/large.svg" alt="Large" height="358">
  <img src="preview/lock-screen.svg" alt="Lock Screen" height="214">
</p>

## What it does

- **A new line each day** at local midnight, in a shuffled order. Nothing repeats until every line has been shown.
- **Next** draws another when today's does not land.
- **Heart** saves a favorite. Favorites come back about twice as often.
- **Copy** (medium and larger) opens a small page with the line and a Copy button. iOS gives widgets no way to write to the clipboard, so the copy takes two taps. See [Copy page](#copy-page).
- **A practice question** in the large size: one short, concrete question for acting on the line today, written by Claude once per line per day.
- **A margin rule** fills as you move through the round, with "12 of 64 this round" in medium.
- **Library setting**: "Mine + quotes" or "My principles".
- **Lock Screen**: the line of the day, or a compass icon in the round slot.

## Look

af's palette, from [aaronfulkerson.com](https://aaronfulkerson.com): ivory `#FAF9F5`, slate `#141413`, green `#10BA87`, blue `#00B0FF`, and gray for second-level text. Dark mode swaps ivory and slate.

## Copy page

`copy/index.html` is a static page served by GitHub Pages. The widget links to it with the line after the `#`; the page shows that line and copies it, with the author's name when it has one, such as `Simplify, simplify. — Henry David Thoreau`. A principle copies as the line alone. Opened with no line, it lists every line, each one tap to copy.

The page shows only lines found in `quotes.json`, so a link cannot put other words on it. `quotes.json` is written from `widget.js`:

```
node widgets/daily-principle/quotes.mjs
```

Run it after any change to the lines and commit both files. To serve the page, turn on GitHub Pages for the repo: Settings, Pages, Deploy from a branch, `main`, `/ (root)`.

## Make it yours

Replace the `MINE` array at the top of `widget.js` with your own lines, and edit `QUOTES` as `[text, author]` pairs. Run `quotes.mjs`, and point `COPY` in `widget.js` at your own copy page. Then follow [the tutorial](../../docs/TUTORIAL.md) to build and install your copy.

## Files

- `widget.js`: the widget
- `widget.json`: name, original request, look, and update schedule
- `quotes.json`: every line, with its author where one is verified, written by `quotes.mjs`
- `copy/index.html`: the copy page
- `preview/`: a picture of each size, with sample values
