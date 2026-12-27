# Things Relay

Read and edit your Things to-dos from Claude on your phone or on the web, not only on your Mac.

## Why it exists

Things 3.26 gave Claude two ways in, and each stops short:

- **Things Cloud connector.** Works from anywhere, but it can only add new to-dos. It cannot read your lists or change what is there.
- **The tool inside Things for Mac.** It can read, create, edit, move, reorder and complete. But it only answers programs running on that same Mac.

So on your phone, Claude can add "buy milk" and nothing else. It cannot tell you what is in Today, move a task to Someday, or tick one off.

Things Relay closes that gap. It runs on your Mac, starts Cultured Code's own tool, and offers the same tools at a web address that only your token opens. You add that address to Claude once as a custom connector. After that, Claude on any device can work your real lists.

![Claude reaches a relay on your computer through one HTTPS address. The relay checks the path, the web origin, the key and an allow-list before anything private is touched.](../../docs/private-relay.svg)

## What you get

| From Claude, anywhere | Cloud connector | Things Relay |
| --- | --- | --- |
| Add a to-do | Yes | Yes |
| Read Today, Inbox, a project, an area | No | Yes |
| Search your to-dos | No | Yes |
| Edit, move, schedule, tag, complete | No | Yes |
| Create projects, areas, headings, tags | No | Yes |
| Reorder a list | No | Yes |
| Delete forever | No | Off unless you turn it on |

## What it is, and is not

- It is a pass-through. Every call goes to `thingscli`, the tool Cultured Code ships inside Things for Mac.
- It never opens Things' database and never talks to Things Cloud. Cultured Code asks third parties not to do either.
- It is not made or endorsed by Cultured Code. Things is their product and their trademark. Their feature is in beta, so this may need changes when it changes.
- It is one file of standard-library Python. Nothing to install.

## Before you start

- A Mac that stays on, with **Things for Mac 3.26 or later** open. See Cultured Code's page, [Using AI Apps with Things](https://culturedcode.com/things/support/articles/8842121/).
- Python 3.9 or later. macOS has it once Apple's command line tools are installed.
- A way to give your Mac a public HTTPS address. Step 4 shows two.
- A Claude plan that allows custom connectors.

## Set up

### 1. Get the file and make a token

```sh
git clone https://github.com/AaronRoeF/claude-skills-and-widgets.git
cd claude-skills-and-widgets/connectors/things-relay
python3 things_relay.py token
```

That prints a long random token and keeps it in `~/.config/things-relay/token`, readable only by you. The token is the key to your to-dos. Treat it like a password.

### 2. Check that Things answers

```sh
python3 things_relay.py check
```

You should see `Things tool answered: Things 3.26` and two lists: the tools the relay will offer and the ones it holds back.

### 3. Start the relay

```sh
python3 things_relay.py serve
```

It listens on `127.0.0.1:8765`, which only your own Mac can reach. Nothing is public yet.

### 4. Give it a public HTTPS address

Claude's servers call your connector, so the address must be reachable from the internet on the standard HTTPS port. Pick one.

**Tailscale Funnel** (a steady address):

```sh
tailscale funnel --bg 8765
tailscale funnel status
```

The status shows your address, which looks like `https://your-mac.your-tailnet.ts.net`. Funnel has to be allowed for your tailnet first; Tailscale walks you through it the first time.

**Cloudflare Tunnel** (no account needed for a quick try; the address changes on every start):

```sh
cloudflared tunnel --url http://127.0.0.1:8765
```

Your connector address is that address plus `/mcp`, for example `https://your-mac.your-tailnet.ts.net/mcp`.

### 5. Add it to Claude

1. On claude.ai, open the connectors page, click **Add**, then **Add custom connector**.
2. Paste the address from step 4, ending in `/mcp`.
3. Under **Sign-in method**, choose **API key**.
4. Paste your token. Under **Send as**, choose **Authorization: Bearer**.
5. Save. Then, in a new chat, ask: "What's in my Things Today list?"

Connectors you add on claude.ai are also available in the Claude mobile apps.

In Claude Code on another computer:

```sh
claude mcp add --transport http things-relay https://YOUR-ADDRESS/mcp \
  --header "Authorization: Bearer YOUR-TOKEN"
```

## How much to allow

| Start it with | Claude can |
| --- | --- |
| `serve --mode read` | Look only: search and read lists |
| `serve` | Also create, edit, move, reorder and complete. This is the default |
| `serve --allow-delete` | Also delete forever. Cannot be undone |

Three kinds of tools are never offered, in any mode: the ones that move and resize Things' windows, the one that takes screenshots of them, and the ones that read or change Things' settings. A remote Claude has no use for them. The same goes for any tool a future Things version adds, until this file lists it.

## Keep it running

To start the relay whenever you log in, save this as `~/Library/LaunchAgents/com.example.things-relay.plist`, with your own path in it:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>com.example.things-relay</string>
  <key>ProgramArguments</key><array>
    <string>/usr/bin/python3</string>
    <string>/PATH/TO/things_relay.py</string>
    <string>serve</string>
  </array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardErrorPath</key><string>/tmp/things-relay.log</string>
</dict></plist>
```

Then run `launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.example.things-relay.plist`.

## Safety, plainly

This puts a door to your to-dos on the internet. Know what guards it.

- **The token is the lock.** Anyone who has the address and the token can read and change your to-dos, up to the mode you chose. Without the token every request is refused, and the relay answers nothing else.
- **If the token leaks,** run `python3 things_relay.py token --new`, restart the relay, and paste the new token into the connector.
- **Deleting is off** unless you start it with `--allow-delete`. In the default mode Claude can still complete, cancel or trash items. Those can be undone in Things.
- **Claude asks before it acts.** Claude shows each tool call for your approval. Think before you choose "Allow always" for the tools that change things.
- **The relay logs tool names, never your to-dos.** A log line looks like `tools/call FindItems ok`.
- **To close the door,** stop the relay or turn the public address off (`tailscale funnel reset`).

## Limits

- It works only while your Mac is awake, you are logged in, and the relay is running.
- Each call is one request and one answer. There is no streaming.
- It is tested with Things 3.26 on macOS. Cultured Code's feature is in beta.

## Specification and tests

[SPEC.md](SPEC.md) lists every requirement beside the one test that proves it.

```sh
python3 test_relay.py
python3 ../check_specs.py
```

The tests run against a stand-in for Things' tool. They need no Things, no network, and they never touch real to-dos.

## Credits

Designed and directed by **af** ([aaronfulkerson.com](https://aaronfulkerson.com)), built with Claude. MIT license, like the rest of this repo. Things is a trademark of Cultured Code GmbH & Co. KG; this project is independent of them.
