# Daily Principle

One line a day: af's 42 life principles, mixed with 22 classic quotes that carry their author's name.

By **af** ([aaronfulkerson.com](https://aaronfulkerson.com)). The principles are his own words.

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
- **A practice question** in the large size: one short, concrete question for acting on the line today, written by Claude once per line per day.
- **A margin rule** fills as you move through the round, with "12 of 64 this round" in medium.
- **Library setting**: "Mine + quotes" or "My principles".
- **Lock Screen**: the line of the day, or a compass icon in the round slot.

## Look

af's palette, from [aaronfulkerson.com](https://aaronfulkerson.com): ivory `#FAF9F5`, slate `#141413`, green `#10BA87`, blue `#00B0FF`, and gray for second-level text. Dark mode swaps ivory and slate.

## Make it yours

Replace the `MINE` array at the top of `widget.js` with your own lines, and edit `QUOTES` as `[text, author]` pairs. Then follow [the tutorial](../../docs/TUTORIAL.md) to build and install your copy.

## Files

- `widget.js`: the widget
- `widget.json`: name, original request, look, and update schedule
- `preview/`: a picture of each size, with sample values
