#!/usr/bin/env python3
"""Nyxx panel mock server. Put next to worker.js and run: python nyxx_mock.py
Options: --worker PATH  --port 8787  --no-open
worker.js is re-read on every page load, so just refresh after editing."""
import argparse, json, re, time, webbrowser, threading
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse, unquote

STATE = {"scenario": "normal", "delay": 0, "count": 12, "phone_ui_scale": 8, "pc_ui_scale": 7}
OVERRIDES = {}  # "/api/path" -> custom JSON, set from the debug panel
CHAT_EXTRA = {}  # session_key -> {session_key, title, mode, size_bytes, updated_at, messages}
CHAT_DELETED = set()

def unescape(s):
    simple = {"n": "\n", "t": "\t", "r": "\r", "b": "\b", "f": "\f", "v": "\v", "0": "\0", "\n": ""}
    def sub(m):
        e = m.group(1)
        if len(e) > 1:
            return chr(int(e[1:].strip("{}"), 16))
        return simple.get(e, e)
    out = re.sub(r"\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|[\s\S])", sub, s)
    return out.encode("utf-16", "surrogatepass").decode("utf-16", "replace")

def js_const(src, name):
    """Turn a simple `const NAME = {...}|[...];` literal into Python data."""
    lit = re.search(r"const %s = ([\[{][\s\S]*?\n?[\]}]);" % name, src).group(1)
    def tok(m):
        if m.group(1):
            return json.dumps(unescape(m.group(1)[1:-1]))
        if m.group(2):
            return json.dumps(m.group(2)) + ":"
        return m.group(3)
    lit = re.sub(r"""('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")|([^\s{}\[\],:'"]+)\s*:|,(\s*[}\]])""", tok, lit)
    return json.loads(lit)

def load_module(path, url_path):
    """Serve /js/<name>.js the way the Worker does, from CLIENT_MODULES."""
    src = path.read_text(encoding="utf-8")
    const = re.search(r"'%s':\s*(\w+)" % re.escape(url_path), src).group(1)
    body = re.search(r"^const %s = `((?:\\[\s\S]|[^`\\])*)`" % const, src, re.M).group(1)
    consts = dict(re.findall(r"^const (VERSION|SCHEMA_VERSION|PHONE_UI_SCALE|PC_UI_SCALE) = '?([\w.]+)'?;", src, re.M))
    return unescape(re.sub(r"(?<!\\)\$\{(\w+)\}", lambda x: consts.get(x.group(1), x.group(0)), body))

def load_chat_html(path):
    src = path.read_text(encoding="utf-8")
    m = re.search(r"const CHAT_HTML = `([\s\S]*?</html>)`;", src)
    if not m:
        raise ValueError("CHAT_HTML not found in " + str(path))
    consts = dict(re.findall(r"^const (VERSION|SCHEMA_VERSION|PHONE_UI_SCALE|PC_UI_SCALE) = '?([\w.]+)'?;", src, re.M))
    body = m.group(1)
    body = re.sub(r"(?<!\\)\$\{(\w+)\}", lambda x: consts.get(x.group(1), x.group(0)), body)
    return unescape(body)

def load_html(path):
    src = path.read_text(encoding="utf-8")
    m = re.search(r"const DASHBOARD_HTML = `([\s\S]*?</html>)\s*`;", src)
    if not m:
        raise ValueError("DASHBOARD_HTML not found in " + str(path))
    consts = dict(re.findall(r"^const (VERSION|SCHEMA_VERSION|PHONE_UI_SCALE|PC_UI_SCALE) = '?([\w.]+)'?;", src, re.M))
    body = m.group(1)
    for expr, val in (("GROUP_ALIAS_DEFS", lambda: js_const(src, "GROUP_ALIAS_DEFS")),
                      ("Object.keys(LOCK_NAMES_EN)", lambda: list(js_const(src, "LOCK_NAMES_EN"))),
                      ("Object.keys(LOCK_NAMES_FA)", lambda: list(js_const(src, "LOCK_NAMES_FA")))):
        token = "${JSON.stringify(%s)}" % expr
        if token in body:
            # re-escape backslashes so unescape() below leaves the JSON intact
            body = body.replace(token, json.dumps(val(), ensure_ascii=False).replace("\\", "\\\\"))
    body = re.sub(r"(?<!\\)\$\{(\w+)\}", lambda x: consts.get(x.group(1), x.group(0)), body)
    body = body.replace("__NYXX_PHONE_UI_SCALE__", str(STATE.get("phone_ui_scale", consts.get("PHONE_UI_SCALE", "8"))))
    body = body.replace("__NYXX_PC_UI_SCALE__", str(STATE.get("pc_ui_scale", consts.get("PC_UI_SCALE", "7"))))
    html = unescape(body)
    cut = html.rfind("</body>")
    return html[:cut] + DEBUG_UI + html[cut:]

def ago(mins):
    return (datetime.now(timezone.utc) - timedelta(minutes=mins)).strftime("%Y-%m-%d %H:%M:%S")

def chat_seed_messages(key, mode, long):
    if key == "chat:support:welcome":
        return [
            {"role": "user", "content": "How do inline buttons work?"},
            {"role": "assistant", "content": "Open **Commands**, edit a command, and use the Inline keyboard builder on the Keyboards tab. You can add Command, URL, Callback, Copy text, Web App and other button types." + long,
             "toolCalls": [{"name": "search_docs", "ok": True}]},
            {"role": "user", "content": "Can I show different buttons to different users?"},
            {"role": "assistant", "content": "Yes. Open **Button visibility** under the button builder and pick Everyone, Admins only, Admins + Moderators, Group admins or Specific users." + long},
        ]
    if key == "chat:bot_ai:test":
        return [
            {"role": "user", "content": "Who are you?"},
            {"role": "assistant", "content": "I am the mocked Bot AI reply for @nyxx_demo_bot. This text follows the prompt and knowledge base set in the Bot AI tab." + long},
            {"role": "user", "content": "Show a code block example"},
            {"role": "assistant", "content": "Here is a small example:" + long + "\n```js\nconsole.log('hello from Nyxx');\n```"},
        ]
    if key == "chat:mcp:tools":
        return [
            {"role": "user", "content": "Show me the bot stats"},
            {"role": "assistant", "content": "I called the MCP tools to read the bot overview." + long,
             "toolCalls": [{"name": "get_overview", "ok": True}, {"name": "update_command", "error": "Mock tool failure example"}]},
        ]
    return [{"role": "user", "content": "Hello"}, {"role": "assistant", "content": "Mock reply." + long}]

def chat_seed():
    if STATE["scenario"] == "empty":
        return []
    return [
        {"session_key": "chat:support:welcome", "title": "Welcome to Nyxx Support", "mode": "support", "size_bytes": 2048, "updated_at": ago(4)},
        {"session_key": "chat:bot_ai:test", "title": "Bot persona test", "mode": "bot_ai", "size_bytes": 1024, "updated_at": ago(20)},
        {"session_key": "chat:mcp:tools", "title": "MCP tool check", "mode": "mcp", "size_bytes": 4096, "updated_at": ago(60)},
    ]

def chat_session_list():
    rows = [s for s in chat_seed() if s["session_key"] not in CHAT_DELETED]
    rows += [{"session_key": s["session_key"], "title": s["title"], "mode": s["mode"],
              "size_bytes": s["size_bytes"], "updated_at": s["updated_at"]} for s in CHAT_EXTRA.values()
             if s["session_key"] not in CHAT_DELETED]
    rows.sort(key=lambda s: s["updated_at"], reverse=True)
    return rows

def chat_session_detail(key):
    if key in CHAT_DELETED:
        return None
    long = (" This is a long mock message. " * 12) if STATE["scenario"] == "long" else ""
    if key in CHAT_EXTRA:
        s = CHAT_EXTRA[key]
        return {"sessionKey": key, "title": s["title"], "mode": s["mode"], "messages": s["messages"]}
    for s in chat_seed():
        if s["session_key"] == key:
            return {"sessionKey": key, "title": s["title"], "mode": s["mode"],
                    "messages": chat_seed_messages(key, s["mode"], long)}
    return None

def chat_mock_reply(mode, message):
    long = (" This is a long mock reply so the chat bubble must wrap correctly on narrow screens." * 4) if STATE["scenario"] == "long" else ""
    if mode == "mcp":
        return ("Done. I checked the bot and ran the requested MCP tools." + long,
                [{"name": "get_overview", "ok": True}, {"name": "send_message", "error": "Mock tool failure example"}])
    if mode == "bot_ai":
        return ("This is a mocked Bot AI reply from your prompt and knowledge bases." + long, [])
    return ("This is a mocked Nyxx Support reply about: " + message[:80] + long, [{"name": "search_docs", "ok": True}])

def chat_post(path, raw):
    try:
        b = json.loads(raw or b"{}")
    except Exception:
        b = {}
    parts = path.split("/")  # ['', 'api', 'chat', 'sessions', <key>, 'send'|'rename']
    if len(parts) >= 6 and parts[4] == "new" and parts[5] == "send":
        mode = b.get("mode") if b.get("mode") in ("support", "bot_ai", "mcp") else "support"
        text = str(b.get("message") or "")
        key = "chat:%s:mock%d" % (mode, int(time.time() * 1000))
        reply, tools = chat_mock_reply(mode, text)
        CHAT_EXTRA[key] = {"session_key": key, "title": (text or "New chat")[:60], "mode": mode,
                            "size_bytes": len(text) + len(reply), "updated_at": ago(0),
                            "messages": [{"role": "user", "content": text}, {"role": "assistant", "content": reply, "toolCalls": tools}]}
        return {"success": True, "sessionKey": key, "response": reply, "toolCalls": tools}
    if len(parts) >= 6 and parts[5] == "send":
        key = unquote(parts[4])
        mode = b.get("mode") if b.get("mode") in ("support", "bot_ai", "mcp") else (key.split(":")[1] if key.count(":") >= 2 else "support")
        text = str(b.get("message") or "")
        reply, tools = chat_mock_reply(mode, text)
        s = CHAT_EXTRA.get(key)
        if not s:
            seed = chat_session_detail(key)
            s = {"session_key": key, "title": (seed or {}).get("title", "Chat"), "mode": (seed or {}).get("mode", mode),
                 "size_bytes": 0, "updated_at": ago(0), "messages": list((seed or {}).get("messages", []))}
            CHAT_EXTRA[key] = s
        s["messages"] += [{"role": "user", "content": text}, {"role": "assistant", "content": reply, "toolCalls": tools}]
        s["updated_at"] = ago(0)
        return {"success": True, "sessionKey": key, "response": reply, "toolCalls": tools}
    if len(parts) >= 6 and parts[5] == "rename":
        key = unquote(parts[4])
        title = str(b.get("title") or "Chat")[:60]
        s = CHAT_EXTRA.get(key)
        if not s:
            seed = chat_session_detail(key)
            s = {"session_key": key, "title": title, "mode": (seed or {}).get("mode", "support"),
                 "size_bytes": 0, "updated_at": ago(0), "messages": list((seed or {}).get("messages", []))}
            CHAT_EXTRA[key] = s
        s["title"] = title
        return {"success": True}
    return {"success": True, "results": []}

def mock(path):
    empty = STATE["scenario"] == "empty"
    n = 0 if empty else STATE["count"]
    long = " with a very long name that should truncate or wrap correctly" if STATE["scenario"] == "long" else ""
    names = ["Sara", "Ali", "Maya", "John", "نگار", "Reza", "Lena", "Omid"]
    name = lambda i: names[i % len(names)] + long
    rng = range(n)
    users = [{"ai_count": i * 3, "dm_count": i * 5, "id": 1000 + i, "first_name": name(i), "username": f"user{i}", "role": "user", "approved": 1,
              "block_type": "full" if i == 3 else None, "private_started": 1, "last_active": ago(i * 37)} for i in rng]
    groups = [{"ai_count": i * 2, "dm_count": i, "id": -100200 - i, "title": f"{name(i)}'s group", "username": f"group{i}", "type": "supergroup",
               "chat_subtype": "supergroup", "member_count": 40 + i * 13, "is_active": 1, "approved": int(i != 2),
               "ai_state": "on", "last_active": ago(i * 50), "settings_json": "{}"} for i in rng]
    channels = [dict(g, id=-100900 - i, title=f"{name(i)} channel", type="channel") for i, g in enumerate(groups)]
    buttons = json.dumps({"v": 2, "inline": [[{"text": "Website", "type": "url", "value": "https://example.com", "style": "primary"},
               {"text": "Copy code", "type": "copy", "value": "NYXX", "style": "success"}],
               [{"text": "Help", "type": "command", "value": "/help", "style": "danger"}]]})
    msgs = [{"id": i, "message_id": 50 + i, "chat_id": 1000, "direction": "out" if i % 2 else "in", "kind": "text",
             "text": ("<b>Welcome!</b> Pick an option." if i % 2 else "Hello, how does this work?") + long,
             "buttons_json": buttons if i % 2 else "", "source": "admin", "created_at": ago((n - i) * 3)} for i in rng]
    cmds = [{"command": c, "response_type": "text", "content": f"<b>{c[1:].title()}</b> reply text{long}", "enabled": int(i != 4),
             "parent": "", "class": "", "dataset": "", "media_items_json": "", "buttons_json": buttons if i % 3 == 0 else "",
             "access_level": "everyone", "updated_at": ago(i * 90)}
            for i, c in enumerate(["/start", "/help", "/about", "/price", "/vip", "/proxy", "/rules", "/contact"][:n])]
    logs = [{"id": i, "action": f"Mock action #{i}{long}", "admin": "admin", "timestamp": ago(i * 11), "created_at": ago(i * 11)} for i in rng]
    history = [{"id": i, "message": f"Broadcast {i}{long}", "kind": "text", "sent": 30 + i, "failed": i % 3, "total": 33 + i,
                "status": "done", "created_at": ago(i * 600)} for i in rng]
    stats = dict(users_total=n * 104, users_private=n * 91, groups_total=n, groups_active=max(n - 1, 0), commands_total=len(cmds),
                 commands_enabled=max(len(cmds) - 1, 0), admins_total=2, ai_enabled=True, ai_memory_count=n * 7,
                 ai_replies_24h=n * 3, bot_linked=not empty, bot_username="nyxx_demo_bot")
    account = {"username": "admin", "role": "owner", "is_owner": True, "permissions": ["*"]}
    table = {
        "status": {"d1_bound": True, "admin_password_set": True, "tg_configured": True, "bot_username": "nyxx_demo_bot"},
        "check_session": {"logged_in": True, "csrf": "mock", "account": account},
        "overview": {"stats": stats, "logs": logs[:6]},
        "commands": {"commands": cmds}, "featured": {"items": [], "has_template_undo": False},
        "menu_commands": {"scopes": [], "menu": [], "configured": False, "has_template_undo": False},
        "users": {"users": users, "total": n, "total_pages": 1, "dm_access_policy": "open"},
        "groups": {"groups": groups, "group_access_policy": "open"},
        "channels": {"channels": channels, "channel_access_policy": "open"},
        "forward/targets": {"users": users, "groups": groups, "channels": channels},
        "logs": {"logs": logs}, "logs/settings": {"settings": {}},
        "broadcast/history": {"history": history}, "broadcast/settings": {"settings": {}},
        "cron": {"settings": {"cron_enabled": "1"}, "last_run": {"at": ago(5)}},
        "settings": {"phone_ui_scale": STATE.get("phone_ui_scale", 8), "pc_ui_scale": STATE.get("pc_ui_scale", 7)},
        "settings/global_defaults": {"settings": {}}, "ai_settings": {"settings": {"ai_display_name": "Nyxx"}},
        "contact/settings": {"settings": {}}, "contact/stats": {"unread": min(n, 2), "today": n, "week": n * 4, "total": n * 9, "messages": n},
        "contact/messages": {"messages": msgs},
        "memory/overview": {"users": users, "groups": groups, "business": [], "totals": {"ai": n, "dm": n, "users": n, "groups": n, "biz_ai": 0, "business_chats": 0}},
        "memory/auto_remove": {"enabled": False},
        "media/library": {"items": [{"id": i, "file_id": f"mock{i}", "media_type": "document", "title": f"File {i}{long}",
                          "file_name": f"file{i}.pdf", "file_size": 20480 * (i + 1), "created_at": ago(i * 70)} for i in rng]},
        "force_join": {"config": {"enabled": False, "channels": []}},
        "proxies": {"proxies": [{"id": i, "label": f"Proxy {i}{long}", "server": f"10.0.0.{i}", "port": 443,
                     "link": "https://t.me/proxy?server=10.0.0.1&port=443&secret=dd00", "enabled": 1, "status": "ok"} for i in rng]},
        "games/config": {"config": {"games": {}}}, "games/leaderboard": {"scores": []},
        "business/overview": {"connections": [], "bot_username": "nyxx_demo_bot"}, "business/inbox": {"drafts": [], "conversations": []},
        "permissions": {"permissions": [], "acl": {}, "global_bot_access": {}}, "admins": {"admins": [account]},
        "accounts": {"accounts": [account]}, "mcp/tokens": {"tokens": []}, "mcp/sessions": {"sessions": []},
        "mcp/calls": {"calls": []}, "mcp/settings": {"settings": {}}, "chat/sessions": {"sessions": []},
        "webapp": {"files": [], "settings": {}}, "version": {"version": "mock", "current": "mock"}, "bot_info": {"info": {}},
    }
    p = path[len("/api/"):].strip("/")
    if p in table:
        return table[p]
    parts = p.split("/")
    if parts[0] == "commands" and len(parts) >= 2:
        wanted = "/" + unquote(parts[1]).lstrip("/")
        found = next((c for c in cmds if c["command"] == wanted), None)
        return {"command": found}
    mem = [{"id": i, "role": "user" if i % 2 == 0 else "assistant",
            "content": ("Mock memory question %d" if i % 2 == 0 else "Mock memory answer %d" + long) % i,
            "created_at": ago(i * 15)} for i in rng]
    if parts[0] == "users":
        if p.endswith("/chat_history") or "/ai_messages" in p:
            return {"user": (users or [{}])[0], "messages": mem}
        return {"user": (users or [{}])[0], "messages": msgs, "history": msgs}
    if parts[0] in ("groups", "channels"):
        item = (groups if parts[0] == "groups" else channels) or [{}]
        if p.endswith("/memory"):
            return {"messages": mem}
        return {parts[0][:-1]: item[0], "settings": {}, "bot_rights": {}, "messages": msgs}
    return {"success": True, "messages": msgs if "chat" in p else [], "items": []}

DEBUG_UI = r"""
<style>
#mk-btn{position:fixed;left:12px;bottom:12px;width:44px;height:44px;border-radius:50%;border:0;background:#7c3aed;color:#fff;font-size:20px;z-index:99999;cursor:pointer}
#mk-box{position:fixed;left:12px;bottom:64px;width:270px;max-height:75vh;overflow:auto;padding:12px;border-radius:12px;background:#1c1c1e;color:#fff;font:13px system-ui;z-index:99999;display:none}
#mk-box label{display:block;margin:8px 0 2px}
#mk-box select,#mk-box input,#mk-box textarea,#mk-box button{width:100%;box-sizing:border-box;padding:6px;margin-bottom:4px;border-radius:6px;border:1px solid #555;background:#2c2c2e;color:#fff;font:inherit}
</style>
<button id="mk-btn" type="button" title="Mock tools">🛠</button>
<div id="mk-box">
<label>Scenario</label><select id="mk-scenario"><option>normal</option><option>empty</option><option>long</option><option>error</option></select>
<label>Items per list</label><input id="mk-count" type="number" min="0" max="500">
<label>API delay (ms)</label><input id="mk-delay" type="number" min="0" step="250">
<button id="mk-apply" type="button">Apply and reload</button>
<button id="mk-theme" type="button">Cycle theme</button>
<label>Override an endpoint</label><input id="mk-path" placeholder="/api/overview">
<textarea id="mk-json" rows="5" placeholder="JSON response"></textarea>
<button id="mk-load" type="button">Load current</button><button id="mk-save" type="button">Save override</button>
<button id="mk-reset" type="button">Reset all</button>
</div>
<script>
(function(){
var q=function(i){return document.getElementById('mk-'+i)};
var send=function(b){return fetch('/__mock',{method:'POST',body:JSON.stringify(b)})};
fetch('/__mock').then(function(r){return r.json()}).then(function(s){q('scenario').value=s.scenario;q('count').value=s.count;q('delay').value=s.delay});
q('btn').onclick=function(){q('box').style.display=q('box').style.display==='block'?'none':'block'};
var reload=function(){location.reload()};
q('apply').onclick=function(){send({scenario:q('scenario').value,count:+q('count').value,delay:+q('delay').value}).then(reload)};
q('theme').onclick=function(){if(window.cycleTheme)cycleTheme()};
q('load').onclick=function(){fetch(q('path').value).then(function(r){return r.text()}).then(function(t){q('json').value=t})};
q('save').onclick=function(){try{send({path:q('path').value,json:JSON.parse(q('json').value)}).then(reload)}catch(e){alert('Invalid JSON: '+e.message)}};
q('reset').onclick=function(){send({reset:true}).then(reload)};
})();
</script>
"""

class Handler(BaseHTTPRequestHandler):
    worker = None

    def log_message(self, *a):
        pass

    def reply(self, body, code=200, ctype="application/json"):
        data = (body if isinstance(body, str) else json.dumps(body)).encode("utf-8", "replace")
        self.send_response(code)
        self.send_header("Content-Type", ctype + "; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def handle_any(self):
        path = urlparse(self.path).path
        raw = self.rfile.read(int(self.headers.get("Content-Length") or 0))
        if path == "/__mock":
            if self.command == "POST":
                b = json.loads(raw)
                if b.get("reset"):
                    OVERRIDES.clear()
                    STATE.update(scenario="normal", delay=0, count=12)
                elif "path" in b:
                    OVERRIDES[b["path"]] = b["json"]
                else:
                    STATE.update({k: b[k] for k in STATE if k in b})
            return self.reply(STATE)
        if path.startswith("/api/"):
            time.sleep(STATE["delay"] / 1000)
            if STATE["scenario"] == "error" and path not in ("/api/status", "/api/check_session"):
                return self.reply({"error": "Mock server error"}, 500)
            if path == "/api/chat/sessions" and self.command == "GET":
                return self.reply({"sessions": chat_session_list(),
                                   "meta": {"botUsername": "nyxx_demo_bot", "aiConfigured": True, "mcpEnabled": True}})
            if path.startswith("/api/chat/sessions/"):
                parts = path.split("/")
                if self.command == "GET" and len(parts) == 5:
                    d = chat_session_detail(unquote(parts[4]))
                    if d is None:
                        return self.reply({"error": "Chat not found"}, 404)
                    return self.reply(d)
                if self.command == "DELETE" and len(parts) == 5:
                    key = unquote(parts[4])
                    CHAT_DELETED.add(key)
                    CHAT_EXTRA.pop(key, None)
                    return self.reply({"success": True})
                if self.command == "POST" and len(parts) == 6:
                    print("mock", self.command, path)
                    return self.reply(chat_post(path, raw))
            if self.command == "POST" and path == "/api/settings/ui_scale":
                try:
                    b = json.loads(raw or b"{}")
                except Exception:
                    b = {}
                def clamp_scale(v, fallback=2):
                    try:
                        n = int(round(float(v)))
                    except Exception:
                        return fallback
                    return max(0, min(10, n))
                phone = clamp_scale(b.get("phone_scale", b.get("phone_ui_scale", 8)))
                pc = clamp_scale(b.get("pc_scale", b.get("pc_ui_scale", 7)))
                STATE["phone_ui_scale"] = phone
                STATE["pc_ui_scale"] = pc
                return self.reply({"success": True, "phone_ui_scale": phone, "pc_ui_scale": pc})
            if self.command == "POST" and path == "/api/messages/forward":
                try:
                    b = json.loads(raw or b"{}")
                except Exception:
                    b = {}
                mode = b.get("mode") or "forward"
                results = []
                for t in (b.get("targets") or []):
                    # One mock user (ID 1003) is blocked, so show a visible failure too.
                    fail = t.get("type") == "user" and t.get("id") == 1003
                    results.append({"type": t.get("type"), "id": t.get("id"), "title": t.get("title"),
                                    "ok": not fail, "methodUsed": ("sendMessage" if mode == "copy" else "forwardMessage") if not fail else "",
                                    "error": "Forbidden: bot was blocked by the user" if fail else ""})
                print("mock", self.command, path, len(results), "targets")
                return self.reply({"success": True, "results": results})
            if self.command != "GET":
                print("mock", self.command, path)
                return self.reply({"success": True, "results": []})
            return self.reply(OVERRIDES.get(path, mock(path)))
        if path.startswith("/js/"):
            try:
                return self.reply(load_module(self.worker, path), ctype="application/javascript")
            except Exception as e:
                print("module error", path, e)
                return self.reply(str(e), 500, "text/plain")
        if path == "/":
            try:
                return self.reply(load_html(self.worker), ctype="text/html")
            except Exception as e:
                return self.reply(str(e), 500, "text/plain")
        if path == "/chat":
            if self.command != "GET":
                return self.reply({"error": "Method not allowed"}, 405)
            try:
                return self.reply(load_chat_html(self.worker), ctype="text/html")
            except Exception as e:
                print("chat html error", e)
                return self.reply(str(e), 500, "text/plain")
        self.reply("", 404, "text/plain")

    do_GET = do_POST = do_PUT = do_PATCH = do_DELETE = handle_any

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--worker", default=Path(__file__).with_name("worker.js"), type=Path)
    ap.add_argument("--port", default=8787, type=int)
    ap.add_argument("--no-open", action="store_true")
    args = ap.parse_args()
    if not args.worker.exists():
        raise SystemExit(f"worker.js not found: {args.worker} (use --worker PATH)")
    Handler.worker = args.worker
    url = f"http://127.0.0.1:{args.port}/"
    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    print("Nyxx mock panel:", url, "(Ctrl+C to stop)")
    if not args.no_open:
        threading.Timer(0.5, webbrowser.open, [url]).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
