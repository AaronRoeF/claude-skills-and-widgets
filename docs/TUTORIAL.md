# Build and install a Claude widget on iOS

You build these widgets by talking to Claude. Claude writes the code, checks it at every size, and publishes it to your account as a private artifact. The Claude app then offers it to iOS as a widget.

## What you need

- An iPhone or iPad on **iOS 26.4 or later**.
- The **newest Claude app**, updated from its App Store page.
- A Claude plan that includes widget building. It is in beta on Pro, Max and Ultra.

## Part 1: Build a widget

### Option A: Describe a new one

1. Open the Claude app and start a new typed chat.
2. Say what you want in plain words. A good request names four things:
   - **What it shows.** "My next three calendar events."
   - **When it changes.** "A new one each day at midnight."
   - **What you can tap.** "A Next button and a heart to save favorites."
   - **How it should look.** "Ivory background, dark text, green and blue accents."
3. Claude builds it and replies with a card for the widget. Tap the card to see a picture of each size.

The request that produced Daily Principle is saved word for word in [`widget.json`](../widgets/daily-principle/widget.json) under `prompt`. Use it as a model.

### Option B: Start from a widget in this repo

These files are not installed by copying them onto your phone. Claude publishes a widget into your own account, so you ask Claude to make your copy.

1. Open the widget's folder here, for example [`widgets/daily-principle`](../widgets/daily-principle).
2. Copy the contents of `widget.js` and `widget.json`.
3. In a new Claude chat, paste both and write: "Make this as a Home Screen widget for my iPhone."
4. Ask for your changes in the same message or afterward. For Daily Principle, swap the `MINE` list for your own lines.

### Change it later

Open the widget under Artifacts in the Claude app and type what to change in the box on its page. Claude publishes a new version of the same widget. Your Home Screen picks it up without you adding it again.

## Part 2: Install it

### Home Screen

1. Touch and hold an empty spot on the Home Screen until the icons jiggle.
2. Tap **Edit**, then **Add Widget**.
3. Choose **Claude**, then **Widgets**. Pick a size and tap **Add Widget**.
4. Touch and hold the new widget, tap **Edit Widget**, and choose the widget you built.

### Lock Screen

1. Touch and hold the Lock Screen, then tap **Customize**.
2. Add **Widgets** from Claude.
3. Tap it to choose your widget.

Lock Screen support depends on the widget. Daily Principle has it.

### Settings

Some widgets have settings. Touch and hold the widget and tap **Edit Widget**. Daily Principle has one, **Library**: your own lines plus quotes, or your own lines alone.

## How a widget works

| Part of `widget.js` | Job |
| --- | --- |
| `initialState` | The widget's saved data, as plain JSON |
| `render(ctx)` | Draws one picture for the current size (`ctx.family`) |
| `actions` | What runs when you tap a button |
| `load(ctx)` | Fetches fresh data on a schedule (`refreshMinutes`) |
| `timeline(ctx)` | Moments when the picture should change by itself, such as midnight |
| `settings` | Choices shown under Edit Widget |
| `lockScreen` | The Lock Screen versions |

iOS shows a widget as a snapshot. Code runs only when the widget reloads or when you tap a button. So a widget cannot scroll, take typed text, play sound, or send a notification.

## If something goes wrong

- **Claude has no "Widgets" under Add Widget.** Update the Claude app on its App Store page and check that you are on iOS 26.4 or later.
- **Claude is missing from Add Widget entirely.** iOS hides an app's widgets while Require Face ID is on for that app. Turn it off from the menu on the Claude icon. This also unlocks your chats.
- **Your widget is not in the list under Edit Widget.** Open the chat that made it in the Claude app, tap the widget's card, tap Review, Allow or Fix with Claude if one shows, then add the widget again.
- **Settings do not appear.** Remove the widget from the Home Screen and add it again.
