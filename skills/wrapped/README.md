# Wrapped

A year in review for one relationship, written from your own texts and mail and delivered as a run of iMessages with a few GIFs. One word picks the mode:

| You say | You get |
| --- | --- |
| `wrap Dana Reyes` | **Nice** (the default) |
| `wrap nice Dana Reyes` | **Nice** |
| `wrap mean Dana Reyes` | **Mean** |

- **Nice** uses the year's own messages to show the person how much you love, admire and respect them, with a couple of jokes.
- **Mean** is a roast, mostly of you.

An invented example of nice, to show the shape:

> In May she asked what you can't eat before she cooked for you.
>
> Sep 12 you told her the offer came through. Her reply, inside a minute: "About time."
>
> A joke, because you asked for one: Feb 4 you sent her 31 messages before breakfast. She answered all 31.
>
> She opened 19 of your 26 conversations this year. You noticed.

## What makes it work

- **Receipts, not adjectives.** `bin/wrapped-stats` counts everything, and every line stands on one of its numbers or on something that was really said.
- **A quote is a setup, never the joke.** One bit per text, a punchline in each joke, a GIF that fits the bit.
- **It never says what the other person felt.** Only what they wrote and when.
- **It goes to your phone first.** `bin/wrapped-send` will not text anyone else unless you have read that exact version and said send.

## Dependencies

| Needs | Why | Where |
| --- | --- | --- |
| **exo-mesh** v0.7.0 or later | The local, read-only replica of your mail and iMessage. The skill calls `exo-mesh relationship` and `exo-mesh conversation` | [github.com/AaronRoeF/exo-mesh](https://github.com/AaronRoeF/exo-mesh) |
| macOS with Messages signed in | Reading your texts and sending the Wrapped | built in |
| Python 3.9 or later | The two tools in `bin/`. Standard library only | [python.org](https://www.python.org/downloads/) |
| Claude with a shell | Runs the skill | [Claude Code](https://claude.com/claude-code) |
| Tenor | Where the GIFs come from. No account or key | [tenor.com](https://tenor.com) |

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

- The tools cover one person at a time. A group thread has to be read straight from the local message replica, and there is no "who did I text most" ranking.
- Texts and mail only. Calls and time spent in the same room are invisible, so a quiet year in the data may have been a year spent in person.

## Check it

```bash
bash tests/test-wrapped.sh     # 34 checks; uses a fake exo-mesh and a fake osascript, sends nothing
```
