# Meditation Streak

One tap on your Home Screen to mark that you sat today, and a streak that stays in front of you.

<p>
  <img src="preview/small.svg" alt="Small" height="162">
  <img src="preview/medium.svg" alt="Medium" height="162">
</p>
<p>
  <img src="preview/large.svg" alt="Large" height="358">
  <img src="preview/lock-screen.svg" alt="Lock Screen" height="250">
</p>

The pictures show a first day, before anything is marked.

## Why

**The problem.** A daily practice dies quietly. You miss a morning, nothing reminds you, and a week later the habit is gone. Meditation apps track it for you, but only after you open the app, find the screen and sit through whatever it wants to show you first.

**What's in it for you.**

- **Logging takes one tap.** Tap "Here now" on the Home Screen. No app to open.
- **The streak is where you already look.** It sits on your Home Screen and Lock Screen, so a missed day is visible the same day, while you can still fix it.
- **You see the pattern, not only today.** Flip from this week to the month to the last six months and find out how often you really sit.

**Who it's for.** Anyone with one daily practice to keep: meditation, breathwork, prayer, journaling. **Who it isn't for.** Anyone who wants timers, guided sessions or reminders. A widget can't ring or notify you.

## How

**Get it.** You need an iPhone or iPad on iOS 26.4 or later and the newest Claude app.

1. Copy the contents of `widget.js` and `widget.json` from this folder.
2. In a new Claude chat, paste both and write: "Make this as a Home Screen widget for my iPhone."
3. Add "Widgets" from Claude to your Home Screen, touch and hold it, tap Edit Widget, and choose Meditation Streak.

The full walkthrough is in [the tutorial](../../docs/TUTORIAL.md).

**Use it.**

- Tap **Here now** after you sit. The check bounces, and the button becomes **Undo** in case you tapped by mistake.
- Missed logging a day you did sit? In the week view, tap that day's bead to mark it. Tap again to clear it.
- Tap the view button to cycle **Week**, **Month** and **6 mo**. The arrows step back in time and forward again.

**How it works.** The widget keeps a log of the days you marked and counts back from today. If you haven't sat yet today, the streak still shows yesterday's count, so it doesn't drop to zero until the day is over. It moves to the new day at midnight.

It calls no website, uses no location, has no connector and never asks Claude anything. `widget.json` lists an empty `hosts` array, and the Claude app holds a widget to that list.

## What

**What you get.**

| Size | Shows |
| --- | --- |
| Small | The streak, a string of seven beads for the last seven days with today ringed, and Here now |
| Medium | The streak and the view browser: the week as seven tappable beads, or counts by week or by month |
| Large | The streak with a line on where you stand, Here now, the view browser, your best streak and total sessions |
| Extra large (iOS 27 or later) | Everything in large, plus a second view held open beside the one you're browsing |
| Lock Screen | Round: a lotus or a check over the streak. Rectangle: the streak and whether you've sat today. Inline: the streak |
| Control Center | A Here now control |

The line under the streak changes with where you are: "Begin today," "Keep it going," "Present today," or "Begin again today" after a break.

**Files.**

- `widget.js`: the widget
- `widget.json`: name, original request, look, and update schedule
- `preview/`: a picture of each size

**Limits.**

- One practice per widget. For a second habit, make a second copy.
- No reminders, timers or sound. Use the Clock or Reminders app for an alert.
- Medium has no Here now button. Tap today's bead there.
- The log is kept in the widget's own saved state. It isn't written to Health or any other app.

**Make it yours.**

- Change the words. "Here now," "Present today" and the rest are plain strings in `widget.js`.
- Change the palette. The colors are set in one `system({...})` call: ivory `#FAF9F5`, slate `#141413`, green `#10BA87`, blue `#00B0FF`.
- Pair it with the [LANTERN Meditation](../../skills/lantern-meditation) skill in this repo, which gives you something to sit with.

## Credits

Designed and directed by **af** ([aaronfulkerson.com](https://aaronfulkerson.com)), built with Claude. MIT license, like the rest of this repo.
