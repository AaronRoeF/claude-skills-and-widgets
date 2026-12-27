"""Tests for vault-relay. They use a made-up vault in a temp folder and only talk to loopback.

    python3 test_relay.py
"""
import http.client
import json
import os
import subprocess
import sys
import tempfile
import threading
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
TMP = os.path.realpath(tempfile.mkdtemp())
VAULT, CONFIG, KEY = os.path.join(TMP, "vault"), os.path.join(TMP, "config"), "t" * 40


def put(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        f.write(text)


for rel in ("projects/garden/plan.md", "private/diary.md", "Work/Clients/a.md", ".hidden/n.md", "projects/garden/my-token.json"):
    put(os.path.join(VAULT, rel), "tomato PRIVATEWORD" if rel != "projects/garden/plan.md" else "tomato beds")
put(os.path.join(VAULT, "long.md"), "x" * 50000)
put(os.path.join(TMP, "outside.md"), "PRIVATEWORD")
os.symlink(os.path.join(TMP, "outside.md"), os.path.join(VAULT, "link.md"))
os.symlink(os.path.join(VAULT, "private"), os.path.join(VAULT, "projects/garden/peek"))
put(os.path.join(CONFIG, "vault"), VAULT)
put(os.path.join(CONFIG, "blocked.txt"), "# mine\nprivate\nwork/clients/\n")
os.environ["VAULT_RELAY_CONFIG"] = CONFIG
sys.path.insert(0, HERE)
import vault_relay as relay  # noqa: E402

relay.load_settings()
LOG = []
relay.log = LOG.append
SERVER = relay.ThreadingHTTPServer(("127.0.0.1", 0), relay.Handler)
SERVER.token, SERVER.daemon_threads = KEY, True
threading.Thread(target=SERVER.serve_forever, daemon=True).start()


def send(method="POST", path="/mcp", key=KEY, rpc="tools/list", params=None, **headers):
    c = http.client.HTTPConnection("127.0.0.1", SERVER.server_address[1], timeout=10)
    if key:
        headers["Authorization"] = "Bearer " + key
    c.request(method, path, json.dumps({"jsonrpc": "2.0", "id": 1, "method": rpc, "params": params or {}}), headers)
    r = c.getresponse()
    data = r.read()
    c.close()
    return r.status, json.loads(data) if data else None


def call(name, **args):
    result = send(rpc="tools/call", params={"name": name, "arguments": args})[1]["result"]
    return result["isError"], result["content"][0]["text"]


class Relay(unittest.TestCase):
    def test_the_right_key_opens_it(self):
        self.assertEqual(send()[0], 200)

    def test_no_key_or_a_wrong_key_is_refused(self):
        self.assertEqual([send(key=None)[0], send(key="wrong")[0]], [401, 401])

    def test_other_paths_do_not_exist(self):
        self.assertEqual([send(path="/")[0], send(path="/.well-known/oauth-authorization-server", key=None)[0]], [404, 404])

    def test_a_foreign_web_page_is_refused(self):
        self.assertEqual(send(Origin="https://evil.example")[0], 403)

    def test_every_tool_only_reads(self):
        tools = send()[1]["result"]["tools"]
        self.assertEqual(sorted(t["name"] for t in tools), ["vault_list", "vault_read", "vault_recent", "vault_search"])
        self.assertTrue(all(t["annotations"]["readOnlyHint"] for t in tools))

    def test_a_note_can_be_found_and_read(self):
        self.assertIn("projects/garden/plan.md", call("vault_search", query="tomato beds")[1])
        self.assertEqual(call("vault_read", path="projects/garden/plan.md"), (False, "tomato beds"))

    def test_a_blocked_note_cannot_be_read(self):
        for path in ("private/diary.md", "PRIVATE/diary.md", "Work/Clients/a.md", "projects/../private/diary.md"):
            bad, text = call("vault_read", path=path)
            self.assertTrue(bad, path)
            self.assertNotIn("PRIVATEWORD", text)

    def test_blocked_notes_never_show_in_search_or_lists(self):
        self.assertIn("1 notes match", call("vault_search", query="tomato")[1])
        shown = "".join(call(t, **a)[1] for t, a in (("vault_list", {}), ("vault_list", {"folder": "work"}), ("vault_recent", {}),
                                                    ("vault_list", {"folder": "projects/garden"}), ("vault_search", {"query": "tomato"})))
        self.assertIn("plan.md", shown)
        for word in ("private", "clients", "hidden", "token", "link.md", "peek"):
            self.assertNotIn(word, shown.lower())

    def test_paths_and_links_cannot_leave_the_vault(self):
        for path in ("../outside.md", TMP + "/outside.md", "link.md", "projects/garden/peek/diary.md", "/etc/hosts", "a\x00b", 7, None):
            self.assertTrue(call("vault_read", path=path)[0], path)

    def test_credential_files_and_dot_folders_are_never_served(self):
        self.assertTrue(call("vault_read", path="projects/garden/my-token.json")[0])
        self.assertTrue(call("vault_read", path=".hidden/n.md")[0])

    def test_a_long_note_comes_in_parts(self):
        self.assertIn("offset 40000 of 50000", call("vault_read", path="long.md")[1])
        self.assertEqual(len(call("vault_read", path="long.md", offset=40000)[1]), 10000)

    def test_the_log_never_holds_a_search_or_the_key(self):
        del LOG[:]
        call("vault_search", query="tomato")
        send(key="wrongkey")
        self.assertEqual(len(LOG), 2)
        self.assertNotIn("tomato", "".join(LOG))
        self.assertNotIn("wrongkey", "".join(LOG))

    def test_it_will_not_start_without_a_block_list(self):
        config = os.path.join(TMP, "bare")
        put(os.path.join(config, "vault"), VAULT)
        put(os.path.join(config, "token"), KEY)
        r = subprocess.run([sys.executable, os.path.join(HERE, "vault_relay.py"), "serve"], capture_output=True, text=True,
                           timeout=20, env=dict(os.environ, VAULT_RELAY_CONFIG=config))
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("blocked.txt", r.stderr)

    def test_the_token_file_is_private_and_never_printed(self):
        config = os.path.join(TMP, "fresh")
        r = subprocess.run([sys.executable, os.path.join(HERE, "vault_relay.py"), "token"], capture_output=True, text=True,
                           timeout=20, env=dict(os.environ, VAULT_RELAY_CONFIG=config))
        path = os.path.join(config, "token")
        self.assertEqual(os.stat(path).st_mode & 0o777, 0o600)
        with open(path) as f:
            self.assertNotIn(f.read().strip(), r.stdout + r.stderr)


if __name__ == "__main__":
    unittest.main()
