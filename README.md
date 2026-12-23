# Claude iOS Widgets

Home Screen and Lock Screen widgets for iPhone and iPad, built by describing them to Claude. No Xcode, no developer account, no App Store review.

Each widget here is two small files: `widget.js` (what it draws and does) and `widget.json` (its name, the request that made it, and what it is allowed to reach). The Claude app runs them and iOS draws them as native widgets.

## Widgets

| Widget | What it does | Sizes |
| --- | --- | --- |
| [Daily Principle](widgets/daily-principle) | One principle or classic quote a day, a Next button, favorites, and a daily practice question | Small, medium, large, extra large, Lock Screen |

<p>
  <img src="widgets/daily-principle/preview/small.svg" alt="Daily Principle, small" height="162">
  <img src="widgets/daily-principle/preview/medium.svg" alt="Daily Principle, medium" height="162">
</p>

## Build and install

The full walkthrough is in [docs/TUTORIAL.md](docs/TUTORIAL.md). The short version:

1. Update to iOS 26.4 or later and the newest Claude app.
2. In a Claude chat, describe the widget you want, or hand Claude a widget from this repo and ask for your own copy.
3. Add "Widgets" from Claude to your Home Screen and choose the widget.

## Credits

Widgets designed and directed by **af** ([aaronfulkerson.com](https://aaronfulkerson.com)), built with Claude. The color palette is af's, from his blog.

## Layout

```
widgets/<name>/widget.js      the widget
widgets/<name>/widget.json    its manifest
widgets/<name>/preview/       pictures of each size
docs/TUTORIAL.md              how to build and install
```
