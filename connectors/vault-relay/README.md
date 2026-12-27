# Vault Relay for Obsidian

Ask Claude about your Obsidian vault from your phone or the web. Your notes stay on your computer, and the folders you call private stay out of reach.

## Why it exists

An Obsidian vault is a folder of Markdown files on your computer. Claude Code on that computer can read it. Claude on your phone cannot. The usual fixes are to copy the notes into a service or to hand over the whole disk.

Vault Relay is a smaller door. It runs on your computer and offers four things: search the vault, read a note, list a folder, and see what changed lately. It cannot write, move or delete, because it has no tool that does.

It reads the vault's files directly, so Obsidian doesn't have to be open and no plugin is needed. Any other folder of Markdown works too. It is not made or endorsed by Obsidian.

![Claude reaches a relay on your computer through one HTTPS address. The relay checks the path, the web origin, the key and an allow-list before anything private is touched.](../../docs/private-relay.svg)

## Before you start

- A computer that stays on, with your Obsidian vault on it.
- Python 3.9 or later.
- A way to give it a public HTTPS address, such as Tailscale Funnel or a Cloudflare tunnel.
- A Claude plan that allows custom connectors.

## Set up

### 1. Get the file and make a key

```sh
git clone https://github.com/AaronRoeF/claude-skills-and-widgets.git
cd claude-skills-and-widgets/connectors/vault-relay
python3 vault_relay.py token
```

That makes a long random key and prints where it is kept. It never prints the key.

### 2. Say what to share and what to keep private

```sh
echo "~/Documents/My Vault" > ~/.config/vault-relay/vault
printf 'Journal\nHealth\nWork/Clients\n' > ~/.config/vault-relay/blocked.txt
```

The first line is the path to your Obsidian vault, the folder that holds `.obsidian`. Each line of `blocked.txt` is a folder inside it. Everything under it disappears from search, lists and reads. The relay will not start without this file. An empty one shares everything, so that sharing everything is something you decided.

Folders that start with a dot, including Obsidian's own `.obsidian` settings, and files named like credentials are never served.

### 3. Start it and check the lock

```sh
python3 vault_relay.py serve
```

In a second window, with no key, you should see `401`:

```sh
curl -s -o /dev/null -w '%{http_code}\n' -X POST http://127.0.0.1:8766/mcp
```

### 4. Give it a public HTTPS address

```sh
tailscale funnel --bg --set-path /vault http://127.0.0.1:8766
```

Your connector address is then `https://your-mac.your-tailnet.ts.net/vault/mcp`. Using `--set-path` lets this sit beside [Things Relay](../things-relay) on one address.

### 5. Add it to Claude

1. On claude.ai, open the connectors page, click **Add**, then **Add custom connector**.
2. Paste the address, ending in `/mcp`.
3. Under **Sign-in method**, choose **API key**, and under **Send as**, choose **Authorization: Bearer**.
4. Paste the key. On a Mac, `tr -d '\n' < ~/.config/vault-relay/token | pbcopy` puts it on your clipboard.
5. In a new chat, ask: "Search my Obsidian vault for the garden plan."

Then try to read something you blocked. Claude should say there is no such note.

## Keep it running

On a Mac, save this as `~/Library/LaunchAgents/com.example.vault-relay.plist` with your own path, then run `launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.example.vault-relay.plist`.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>com.example.vault-relay</string>
  <key>ProgramArguments</key><array>
    <string>/usr/bin/python3</string>
    <string>/PATH/TO/vault_relay.py</string>
    <string>serve</string>
  </array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardErrorPath</key><string>/tmp/vault-relay.log</string>
</dict></plist>
```

If your vault lives in iCloud Drive, Documents or the Desktop, macOS may stop a background program from reading them until you allow it under Privacy & Security.

## Safety, plainly

- **The key is the lock.** Anyone with the address and the key can read every note you did not block.
- **If the key leaks,** run `python3 vault_relay.py token --new`, restart the relay, and paste the new key into Claude.
- **What Claude reads joins the chat,** and is stored with that chat like anything else you paste.
- **Notes can carry instructions.** If you clip web pages into your vault, a page could contain text aimed at Claude. The relay tells Claude that notes are data. Be careful about which other tools you allow in the same chat.
- **The log** records which tool ran and which path was asked for. It never records a search or a key.
- **To close the door,** stop the relay or run `tailscale funnel --https=443 --set-path /vault off`.

## How it is specified and tested

[SPEC.md](SPEC.md) lists every requirement beside the one test that proves it.

```sh
python3 test_relay.py
python3 ../check_specs.py
```

## Credits

Designed and directed by **af** ([aaronfulkerson.com](https://aaronfulkerson.com)), built with Claude. MIT license, like the rest of this repo.
