# Wrapped

A Spotify-Wrapped-style year in review for one friendship, written from your own texts and mail. It is funny for six cards, then honest, then kind, and it arrives on your phone as a run of iMessages with a few GIFs.

An invented example, to show the shape:

> **Cold open.** Half of your 2026 with Dana happened on two days. Both were arguments about sourdough.
>
> **Awards.** *The 7 AM Filibuster* goes to you, for 31 messages before breakfast on Feb 4. *Most Patient Person in California* goes to Dana, who answered all 31.
>
> **The turn.** In May she asked what you can't eat before she cooked for you. She opened 19 of your 26 conversations this year.
>
> **Next year.** She invited you to dinner on Oct 3 and it still has no date. Give it one.

## What makes it work

- **No receipt, no joke.** `bin/wrapped-stats` counts everything, and every joke has to stand on one of its numbers or on a quote from the year.
- **You take the hardest hits.** It is your phone and you are the reader.
- **The turn has no jokes.** It never says what someone felt, only what they wrote and when.
- **It goes to your phone first.** `bin/wrapped-send` will not text anyone else unless you have read that exact version and said send.

## What you need

- A Mac with Messages signed in.
- [exo-mesh](https://github.com/AaronRoeF/exo-mesh) installed and synced. It keeps a local, read-only replica of your mail and iMessage, and it is where the numbers come from.
- Python 3.9 or later. No packages to install.
- Claude with a shell, such as Claude Code.

## Set up

1. Copy this folder to `~/.claude/skills/wrapped/`.
2. Tell the sender your own iMessage handle, in your shell profile:
   ```bash
   export WRAPPED_SELF="+15555550100"      # your own number or Apple ID
   export WRAPPED_PREFIX="🤖 "             # optional: starts every text, so you can tell an assistant wrote it
   ```
3. If `exo-mesh` is not on your PATH, set `EXO_MESH_BIN` to where it lives.
4. Ask Claude: `wrap Dana Reyes` (nice, the default) or `wrap mean Dana Reyes` (a roast).

The first send asks macOS for permission to control Messages.

## What leaves your Mac

- **Your messages do not.** The stats and the transcript are built locally. Transcripts are written to `~/.cache/wrapped/`; delete them when you are done.
- **GIF searches do.** The skill searches Tenor with generic words only ("tumbleweed", "slow clap"), never a name or anything from your messages.
- **The Wrapped goes to you.** Sending it to the friend is a separate step that needs your yes.

## Limits

- One person at a time. No group chats and no "who did I text most" ranking.
- Texts and mail only. Calls and time spent in the same room are invisible, so a quiet year in the data may have been a year spent in person.

## Check it

```bash
bash tests/test-wrapped.sh     # 33 checks; uses a fake exo-mesh and a fake osascript, sends nothing
```
