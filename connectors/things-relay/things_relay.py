#!/usr/bin/env python3
"""things-relay: reach the official Things tools on your Mac from Claude anywhere.

Cultured Code ships an official MCP server inside Things for Mac
(`thingscli mcp`). It speaks over stdin/stdout, so only programs on that
Mac can use it. This relay starts that server and offers the same tools
over HTTP, behind a token, so a remote MCP client (a custom connector on
claude.ai, Claude on a phone) can use them.

It never opens Things' database and never talks to Things Cloud. Every
call goes to Cultured Code's own tool. Standard library only.

    things_relay.py token     create or show the access token
    things_relay.py check     start Things' tool once, list what would be offered
    things_relay.py serve     run the relay on 127.0.0.1:8765
"""
import argparse
import hmac
import json
import os
import queue
import secrets
import subprocess
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

VERSION = "0.1.0"
THINGSCLI = "/Applications/Things3.app/Contents/MacOS/thingscli"
TOKEN_FILE = os.path.expanduser("~/.config/things-relay/token")
PROTOCOLS = ("2025-06-18", "2025-03-26")
MAX_BODY = 1024 * 1024

# Only tools named here are ever offered. Tools that control Things' windows,
# take screenshots or change settings are left out, and so is any tool a later
# Things version adds, until it is listed here. GetThingsCloudStatus is left out
# because its answer includes the account's private Mail to Things address.
READ_TOOLS = ("FindItems", "GetListContents", "GetAppInfo")
EDIT_TOOLS = ("CreateOrUpdateItems", "DuplicateItems", "ReorderItems",
              "CreateNextCopiesOfRepeatingItems")
DELETE_TOOLS = ("DeleteItems",)


def allowed_tools(mode, allow_delete=False):
    names = set(READ_TOOLS)
    if mode == "edit":
        names.update(EDIT_TOOLS)
        if allow_delete:
            names.update(DELETE_TOOLS)
    return names


class RelayError(Exception):
    pass


class Child:
    """One long-lived `thingscli mcp` process, restarted when it stops."""

    def __init__(self, cmd, timeout=60):
        self.cmd = list(cmd)
        self.timeout = timeout
        self.lock = threading.Lock()  # guards start, the id counter and writes
        self.proc = None
        self.waiting = {}
        self.next_id = 0
        self.info = {}
        self.tools = []

    def _read(self, proc):
        for line in proc.stdout:
            try:
                msg = json.loads(line)
            except ValueError:
                continue
            # Requests and notifications from the server have nowhere to go.
            if not isinstance(msg, dict) or "method" in msg:
                continue
            waiter = self.waiting.pop(msg.get("id"), None)
            if waiter is not None:
                waiter.put(msg)
        proc.wait()  # reaped before anyone is told, so the next call restarts it
        for waiter in list(self.waiting.values()):
            waiter.put(None)
        self.waiting.clear()

    def _write(self, obj):
        try:
            self.proc.stdin.write(json.dumps(obj) + "\n")
            self.proc.stdin.flush()
        except (OSError, ValueError):
            raise RelayError("the Things command-line tool stopped")

    def _post(self, method, params):
        self.next_id += 1
        waiter = queue.Queue(1)
        self.waiting[self.next_id] = waiter
        self._write({"jsonrpc": "2.0", "id": self.next_id, "method": method,
                     "params": params or {}})
        return self.next_id, waiter

    def _wait(self, posted):
        rid, waiter = posted
        try:
            msg = waiter.get(timeout=self.timeout)
        except queue.Empty:
            self.waiting.pop(rid, None)
            raise RelayError("Things did not answer in time")
        if msg is None:
            raise RelayError("the Things command-line tool stopped")
        return msg

    def _ensure(self):
        if self.proc is not None and self.proc.poll() is None:
            return
        try:
            self.proc = subprocess.Popen(
                self.cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL, text=True, encoding="utf-8", bufsize=1)
        except OSError as e:
            self.proc = None
            raise RelayError("could not start %s: %s" % (self.cmd[0], e.strerror or e))
        threading.Thread(target=self._read, args=(self.proc,), daemon=True).start()
        init = self._wait(self._post("initialize", {
            "protocolVersion": PROTOCOLS[0], "capabilities": {},
            "clientInfo": {"name": "things-relay", "version": VERSION}}))
        if "error" in init:
            raise RelayError("Things refused to start a session: %s"
                             % init["error"].get("message", "unknown error"))
        self.info = init.get("result") or {}
        self._write({"jsonrpc": "2.0", "method": "notifications/initialized"})
        tools, cursor = [], None
        while True:
            page = self._wait(self._post("tools/list", {"cursor": cursor} if cursor else {}))
            result = page.get("result") or {}
            tools += result.get("tools") or []
            cursor = result.get("nextCursor")
            if not cursor:
                break
        self.tools = tools

    def describe(self):
        with self.lock:
            self._ensure()
            return self.info, self.tools

    def call(self, method, params):
        with self.lock:
            self._ensure()
            posted = self._post(method, params)
        return self._wait(posted)

    def stop(self):
        if self.proc is not None and self.proc.poll() is None:
            self.proc.terminate()


class Config:
    def __init__(self, token, mode="edit", allow_delete=False, path="/mcp",
                 origins=("https://claude.ai", "https://claude.com"), log=None):
        self.token = token
        self.mode = mode
        self.allowed = allowed_tools(mode, allow_delete)
        self.path = "/" + path.strip("/")
        self.origins = set(origins)
        self.log = log or (lambda line: None)


class Handler(BaseHTTPRequestHandler):
    server_version = "things-relay/" + VERSION
    protocol_version = "HTTP/1.1"
    timeout = 30

    def log_message(self, *args):
        pass

    def _reply(self, status, body=None, headers=()):
        data = b"" if body is None else json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        if body is not None:
            self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        for name, value in headers:
            self.send_header(name, value)
        self.end_headers()
        self.wfile.write(data)

    def _gate(self):
        cfg = self.server.cfg
        # Anything but the one endpoint does not exist, so sign-in discovery
        # probes get a plain 404 and learn nothing.
        if self.path.split("?", 1)[0].rstrip("/") != cfg.path:
            self.close_connection = True
            self._reply(404)
            return False
        origin = self.headers.get("Origin")
        if origin and origin not in cfg.origins:
            self.close_connection = True
            self._reply(403, {"error": "origin not allowed"})
            return False
        auth = self.headers.get("Authorization", "")
        given = auth[7:].strip() if auth[:7].lower() == "bearer " else ""
        if not hmac.compare_digest(given.encode("utf-8"), cfg.token.encode("utf-8")):
            time.sleep(0.5)
            self.close_connection = True
            cfg.log("401 %s" % self.command)
            self._reply(401, {"error": "missing or wrong token"},
                        [("WWW-Authenticate", 'Bearer realm="things-relay"')])
            return False
        return True

    def do_GET(self):
        if self._gate():
            self._reply(405, headers=[("Allow", "POST")])

    do_DELETE = do_GET

    def do_POST(self):
        if not self._gate():
            return
        cfg = self.server.cfg
        try:
            length = int(self.headers.get("Content-Length", ""))
        except ValueError:
            self.close_connection = True
            return self._reply(411)
        if length < 0 or length > MAX_BODY:
            self.close_connection = True
            return self._reply(413)
        version = self.headers.get("MCP-Protocol-Version")
        if version and version not in PROTOCOLS:
            self.rfile.read(length)
            return self._reply(400, {"error": "unsupported MCP-Protocol-Version"})
        try:
            msg = json.loads(self.rfile.read(length).decode("utf-8"))
        except ValueError:
            return self._reply(400, self._error(None, -32700, "the body is not JSON"))
        if not isinstance(msg, dict):
            return self._reply(400, self._error(None, -32600, "send one message per request"))
        if "method" not in msg or "id" not in msg:
            return self._reply(202)  # a notification or a response: nothing to answer
        rid, method, params = msg["id"], msg["method"], msg.get("params") or {}
        if not isinstance(params, dict):
            return self._reply(200, self._error(rid, -32602, "params must be an object"))
        try:
            body = self._handle(cfg, rid, method, params)
        except RelayError as e:
            cfg.log("%s failed: %s" % (method, e))
            body = self._error(rid, -32603, str(e))
        self._reply(200, body)

    @staticmethod
    def _error(rid, code, message):
        return {"jsonrpc": "2.0", "id": rid, "error": {"code": code, "message": message}}

    def _handle(self, cfg, rid, method, params):
        child = self.server.child
        if method == "ping":
            return {"jsonrpc": "2.0", "id": rid, "result": {}}
        if method == "initialize":
            info, _ = child.describe()
            asked = params.get("protocolVersion")
            note = ("You are reaching Things on one Mac through a relay. It offers %s. "
                    "Tools that control Things' windows are not offered%s."
                    % ("read-only tools" if cfg.mode == "read" else "read and edit tools",
                       "" if "DeleteItems" in cfg.allowed else ", and neither is deleting"))
            cfg.log("initialize")
            return {"jsonrpc": "2.0", "id": rid, "result": {
                "protocolVersion": asked if asked in PROTOCOLS else PROTOCOLS[0],
                "capabilities": {"tools": {}},
                "serverInfo": {"name": "things-relay", "version": VERSION},
                "instructions": ((info.get("instructions") or "") + "\n\n" + note).strip()}}
        if method == "tools/list":
            _, tools = child.describe()
            offered = [t for t in tools if t.get("name") in cfg.allowed]
            return {"jsonrpc": "2.0", "id": rid, "result": {"tools": offered}}
        if method == "tools/call":
            name = params.get("name")
            if name not in cfg.allowed:
                cfg.log("tools/call %s refused" % name)
                return self._error(rid, -32602, "Unknown tool: %s" % name)
            answer = child.call("tools/call", params)
            cfg.log("tools/call %s %s" % (name, "error" if "error" in answer else "ok"))
            answer["id"] = rid
            return answer
        return self._error(rid, -32601, "Method not found: %s" % method)


def make_server(host, port, cfg, child):
    server = ThreadingHTTPServer((host, port), Handler)
    server.daemon_threads = True
    server.cfg = cfg
    server.child = child
    return server


def read_token(path):
    token = os.environ.get("THINGS_RELAY_TOKEN", "").strip()
    if not token and os.path.exists(path):
        with open(path) as f:
            token = f.read().strip()
    return token


def cmd_token(args):
    if args.new or not os.path.exists(args.token_file):
        os.makedirs(os.path.dirname(args.token_file), mode=0o700, exist_ok=True)
        fd = os.open(args.token_file, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w") as f:
            f.write(secrets.token_urlsafe(32) + "\n")
        os.chmod(args.token_file, 0o600)
    print(read_token(args.token_file))


def cmd_check(args):
    child = Child([args.thingscli, "mcp"], args.timeout)
    try:
        info, tools = child.describe()
    except RelayError as e:
        sys.exit("things-relay: %s" % e)
    finally:
        child.stop()
    server = info.get("serverInfo") or {}
    print("Things tool answered: %s %s" % (server.get("name", "?"), server.get("version", "?")))
    allowed = allowed_tools(args.mode, args.allow_delete)
    names = [t.get("name") for t in tools]
    print("offered in %s mode: %s" % (args.mode, ", ".join(n for n in names if n in allowed)))
    print("held back: %s" % ", ".join(n for n in names if n not in allowed))


def cmd_serve(args):
    token = read_token(args.token_file)
    if len(token) < 24:
        sys.exit("things-relay: no access token yet. Run: things_relay.py token")
    if not os.path.exists(args.thingscli):
        sys.exit("things-relay: %s not found. It needs Things for Mac 3.26 or later."
                 % args.thingscli)

    def log(line):
        sys.stderr.write("%s %s\n" % (time.strftime("%Y-%m-%dT%H:%M:%S"), line))
        sys.stderr.flush()

    cfg = Config(token, args.mode, args.allow_delete, args.path,
                 args.allow_origin or ("https://claude.ai", "https://claude.com"), log)
    child = Child([args.thingscli, "mcp"], args.timeout)
    server = make_server(args.host, args.port, cfg, child)
    if args.host not in ("127.0.0.1", "localhost", "::1"):
        log("warning: listening on %s without encryption; put HTTPS in front" % args.host)
    log("things-relay %s on http://%s:%d%s, %s mode, delete %s"
        % (VERSION, args.host, server.server_address[1], cfg.path, args.mode,
           "on" if args.allow_delete and args.mode == "edit" else "off"))
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        child.stop()


def main(argv=None):
    p = argparse.ArgumentParser(prog="things_relay.py", description=__doc__.split("\n")[0])
    p.add_argument("--version", action="version", version=VERSION)
    sub = p.add_subparsers(dest="cmd", required=True)

    def common(s):
        s.add_argument("--mode", choices=("read", "edit"), default="edit",
                       help="read: look only. edit: also create and change (default)")
        s.add_argument("--allow-delete", action="store_true",
                       help="also offer DeleteItems, which cannot be undone")
        s.add_argument("--thingscli", default=THINGSCLI, help=argparse.SUPPRESS)
        s.add_argument("--timeout", type=float, default=60, help="seconds to wait for Things")

    t = sub.add_parser("token", help="create or show the access token")
    t.add_argument("--new", action="store_true", help="replace the token with a new one")
    t.add_argument("--token-file", default=TOKEN_FILE)
    t.set_defaults(func=cmd_token)

    c = sub.add_parser("check", help="start Things' tool once and list what would be offered")
    common(c)
    c.set_defaults(func=cmd_check)

    s = sub.add_parser("serve", help="run the relay")
    common(s)
    s.add_argument("--host", default="127.0.0.1")
    s.add_argument("--port", type=int, default=8765)
    s.add_argument("--path", default="/mcp")
    s.add_argument("--token-file", default=TOKEN_FILE)
    s.add_argument("--allow-origin", action="append",
                   help="a browser origin allowed to call (default: claude.ai, claude.com)")
    s.set_defaults(func=cmd_serve)

    args = p.parse_args(argv)
    args.func(args)


if __name__ == "__main__":
    main()
