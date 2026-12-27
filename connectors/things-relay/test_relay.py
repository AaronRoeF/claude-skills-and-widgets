#!/usr/bin/env python3
"""Tests for things-relay. They run against a stand-in for Things' tool, so
they need neither Things nor a network, and they never touch real tasks.

    python3 test_relay.py
"""
import contextlib
import io
import json
import os
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import things_relay as relay  # noqa: E402

FAKE = r'''
import json, sys
TOOLS = ["FindItems", "GetListContents", "GetAppInfo", "GetThingsCloudStatus",
         "CreateOrUpdateItems", "DuplicateItems", "ReorderItems",
         "CreateNextCopiesOfRepeatingItems", "DeleteItems", "ShowList",
         "ScreenshotWindow", "SetSettings", "SomeFutureTool"]
for line in sys.stdin:
    m = json.loads(line)
    if "id" not in m:
        continue
    meth, p = m["method"], m.get("params") or {}
    if meth == "initialize":
        r = {"protocolVersion": "2025-06-18", "capabilities": {"tools": {}},
             "serverInfo": {"name": "Things", "version": "3.26"}, "instructions": "Be careful."}
    elif meth == "tools/list":
        r = {"tools": [{"name": n, "description": n, "inputSchema": {"type": "object"}} for n in TOOLS]}
    elif meth == "tools/call":
        if p.get("arguments", {}).get("die"):
            sys.exit(0)
        r = {"content": [{"type": "text", "text": json.dumps({"called": p["name"], "args": p.get("arguments")})}]}
    else:
        print(json.dumps({"jsonrpc": "2.0", "id": m["id"], "error": {"code": -32601, "message": "nope"}}), flush=True)
        continue
    print(json.dumps({"jsonrpc": "2.0", "id": m["id"], "result": r}), flush=True)
'''
TOKEN = "t" * 40


class RelayTest(unittest.TestCase):
    mode, allow_delete = "edit", False

    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        fake = os.path.join(cls.tmp.name, "fake_things.py")
        with open(fake, "w") as f:
            f.write(FAKE)
        cls.child = relay.Child([sys.executable, fake], timeout=10)
        cfg = relay.Config(TOKEN, cls.mode, cls.allow_delete)
        cls.server = relay.make_server("127.0.0.1", 0, cfg, cls.child)
        cls.url = "http://127.0.0.1:%d" % cls.server.server_address[1]
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.child.stop()
        cls.tmp.cleanup()

    def http(self, body=None, method="POST", path="/mcp", token=TOKEN, headers=None):
        data = None if body is None else json.dumps(body).encode()
        req = urllib.request.Request(self.url + path, data=data, method=method)
        if token:
            req.add_header("Authorization", "Bearer " + token)
        if data is not None:
            req.add_header("Content-Type", "application/json")
        for k, v in (headers or {}).items():
            req.add_header(k, v)
        try:
            with urllib.request.urlopen(req, timeout=15) as r:
                raw = r.read()
                return r.status, (json.loads(raw) if raw else None)
        except urllib.error.HTTPError as e:
            raw = e.read()
            return e.code, (json.loads(raw) if raw else None)

    def rpc(self, method, params=None, rid=1):
        return self.http({"jsonrpc": "2.0", "id": rid, "method": method, "params": params or {}})

    def names(self):
        return {t["name"] for t in self.rpc("tools/list")[1]["result"]["tools"]}


class EditMode(RelayTest):
    def test_no_token_is_refused(self):
        self.assertEqual(self.http({"jsonrpc": "2.0", "id": 1, "method": "ping"}, token=None)[0], 401)
        self.assertEqual(self.http({"jsonrpc": "2.0", "id": 1, "method": "ping"}, token="x" * 40)[0], 401)

    def test_other_paths_do_not_exist(self):
        self.assertEqual(self.http(method="GET", path="/.well-known/oauth-protected-resource", token=None)[0], 404)
        self.assertEqual(self.http(method="GET", path="/", token=TOKEN)[0], 404)

    def test_get_is_not_offered(self):
        self.assertEqual(self.http(method="GET")[0], 405)

    def test_foreign_origin_is_refused(self):
        body = {"jsonrpc": "2.0", "id": 1, "method": "ping"}
        self.assertEqual(self.http(body, headers={"Origin": "https://evil.example"})[0], 403)
        self.assertEqual(self.http(body, headers={"Origin": "https://claude.ai"})[0], 200)

    def test_initialize(self):
        status, body = self.rpc("initialize", {"protocolVersion": "2025-03-26"})
        self.assertEqual(status, 200)
        result = body["result"]
        self.assertEqual(result["protocolVersion"], "2025-03-26")
        self.assertEqual(result["capabilities"], {"tools": {}})
        self.assertIn("Be careful.", result["instructions"])
        self.assertEqual(self.rpc("initialize", {"protocolVersion": "1999-01-01"})[1]["result"]["protocolVersion"],
                         "2025-06-18")

    def test_unsupported_version_header(self):
        self.assertEqual(self.http({"jsonrpc": "2.0", "id": 1, "method": "ping"},
                                   headers={"MCP-Protocol-Version": "1999-01-01"})[0], 400)

    def test_notifications_get_202(self):
        self.assertEqual(self.http({"jsonrpc": "2.0", "method": "notifications/initialized"}), (202, None))

    def test_batches_and_junk_are_refused(self):
        self.assertEqual(self.http([{"jsonrpc": "2.0", "id": 1, "method": "ping"}])[0], 400)
        req = urllib.request.Request(self.url + "/mcp", data=b"{not json", method="POST",
                                     headers={"Authorization": "Bearer " + TOKEN})
        with self.assertRaises(urllib.error.HTTPError) as cm:
            urllib.request.urlopen(req, timeout=15)
        self.assertEqual(cm.exception.code, 400)

    def test_only_listed_tools_are_offered(self):
        self.assertEqual(self.names(), set(relay.READ_TOOLS) | set(relay.EDIT_TOOLS))

    def test_call_passes_through_with_the_callers_id(self):
        status, body = self.rpc("tools/call", {"name": "FindItems", "arguments": {"title": "milk"}}, rid="abc")
        self.assertEqual((status, body["id"]), (200, "abc"))
        self.assertEqual(json.loads(body["result"]["content"][0]["text"]),
                         {"called": "FindItems", "args": {"title": "milk"}})

    def test_held_back_tools_cannot_be_called(self):
        for name in ("DeleteItems", "ScreenshotWindow", "SetSettings", "SomeFutureTool", None):
            body = self.rpc("tools/call", {"name": name, "arguments": {}})[1]
            self.assertEqual(body["error"]["code"], -32602, name)

    def test_other_methods_are_not_found(self):
        self.assertEqual(self.rpc("resources/list")[1]["error"]["code"], -32601)

    def test_child_is_restarted(self):
        body = self.rpc("tools/call", {"name": "FindItems", "arguments": {"die": True}})[1]
        self.assertEqual(body["error"]["code"], -32603)
        body = self.rpc("tools/call", {"name": "GetAppInfo", "arguments": {}})[1]
        self.assertIn("result", body)


class ReadMode(RelayTest):
    mode = "read"

    def test_read_mode_offers_no_changes(self):
        self.assertEqual(self.names(), set(relay.READ_TOOLS))
        body = self.rpc("tools/call", {"name": "CreateOrUpdateItems", "arguments": {}})[1]
        self.assertEqual(body["error"]["code"], -32602)


class DeleteAllowed(RelayTest):
    allow_delete = True

    def test_delete_is_opt_in(self):
        self.assertIn("DeleteItems", self.names())
        self.assertNotIn("ScreenshotWindow", self.names())


class Units(unittest.TestCase):
    def test_delete_never_in_read_mode(self):
        self.assertNotIn("DeleteItems", relay.allowed_tools("read", allow_delete=True))

    def test_token_command_writes_a_private_file(self):
        with tempfile.TemporaryDirectory() as d, contextlib.redirect_stdout(io.StringIO()):
            path = os.path.join(d, "sub", "token")
            relay.main(["token", "--token-file", path])
            first = open(path).read().strip()
            self.assertGreaterEqual(len(first), 40)
            self.assertEqual(os.stat(path).st_mode & 0o777, 0o600)
            relay.main(["token", "--token-file", path])
            self.assertEqual(open(path).read().strip(), first)
            relay.main(["token", "--new", "--token-file", path])
            self.assertNotEqual(open(path).read().strip(), first)

    def test_missing_tool_is_a_clear_error(self):
        with self.assertRaises(relay.RelayError):
            relay.Child(["/nonexistent/thingscli", "mcp"]).describe()


if __name__ == "__main__":
    unittest.main(verbosity=1)
