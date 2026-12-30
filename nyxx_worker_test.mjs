// Integration checks for the Phase 2 Telegram payloads.
// Runs worker.js with an in-memory D1 (via bun:sqlite) and a fake Telegram API.
// Usage: "$FREEBUFF_BUN" nyxx_worker_test.mjs
import { Database } from 'bun:sqlite';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from './worker.js';

const ORIGIN = 'http://nyxx.test';
const db = new Database(':memory:');

function normalizeParam(v) {
    if (v === undefined) return null;
    if (typeof v === 'boolean') return v ? 1 : 0;
    return v;
}

function d1Statement(sql, params) {
    return {
        sql,
        params,
        bind(...next) { return d1Statement(sql, next.map(normalizeParam)); },
        async first(col) {
            const stmt = db.prepare(sql);
            const row = stmt.get(...params);
            if (!row) return null;
            if (col !== undefined) return row[col];
            return { ...row };
        },
        async all() {
            const stmt = db.prepare(sql);
            const rows = stmt.all(...params).map(r => ({ ...r }));
            return { results: rows, success: true, meta: { changes: 0 } };
        },
        async run() {
            const stmt = db.prepare(sql);
            const info = stmt.run(...params);
            return { success: true, meta: { changes: info.changes, last_row_id: Number(info.lastInsertRowid) } };
        },
        async raw() {
            const stmt = db.prepare(sql);
            const rows = stmt.values(...params);
            return rows.map(r => Array.from(r));
        },
    };
}

const D1 = {
    prepare(sql) { return d1Statement(sql, []); },
    async batch(stmts) {
        const out = [];
        for (const s of stmts) {
            const head = String(s.sql || '').trim().toLowerCase();
            if (head.startsWith('select') || head.startsWith('with') || head.startsWith('pragma')) out.push(await s.all());
            else out.push(await s.run());
        }
        return out;
    },
    async exec(sql) { db.exec(sql); return { count: 1 }; },
};

const env = { DB: D1 };
const captured = [];
let telegramHandler = async (method, payload) => {
    if (method === 'getMe') return { ok: true, result: { id: 999, is_bot: true, first_name: 'Nyxx', username: 'nyxx_test_bot' } };
    if (method === 'getWebhookInfo') return { ok: true, result: { url: '', pending_update_count: 0 } };
    if (method === 'setWebhook' || method === 'setMyCommands') return { ok: true, result: true };
    if (method === 'copyMessage' || method === 'sendMessage') return { ok: true, result: { message_id: 7000 + captured.length } };
    if (method === 'forwardMessage') return { ok: true, result: { message_id: 8000 + captured.length, text: payload && payload.text } };
    return { ok: true, result: true };
};
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opts) => {
    const u = String(url);
    const m = u.match(/\/bot[^/]+\/([A-Za-z0-9_]+)/);
    if (!m) return realFetch(url, opts);
    const method = m[1];
    let payload = {};
    if (opts && typeof opts.body === 'string') {
        try { payload = JSON.parse(opts.body); } catch (e) {}
    }
    captured.push({ method, payload });
    const resp = await telegramHandler(method, payload);
    return new Response(JSON.stringify(resp), { status: resp && resp.ok === false ? 400 : 200, headers: { 'Content-Type': 'application/json' } });
};

async function call(path, opts = {}) {
    const headers = Object.assign({ Origin: ORIGIN }, opts.headers || {});
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    if (opts.cookie) headers.Cookie = opts.cookie;
    if (opts.csrf) headers['X-Nyxx-CSRF'] = opts.csrf;
    const req = new Request(ORIGIN + path, {
        method: opts.method || (opts.body !== undefined ? 'POST' : 'GET'),
        headers,
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
    return worker.fetch(req, env);
}
async function json(res) { return await res.json(); }
function lastCall(method) { return captured.filter(c => c.method === method).slice(-1)[0]; }
function calls(method) { return captured.filter(c => c.method === method); }

async function boot() {
    const st = await call('/api/status');
    assert.equal(st.status, 200);
    // Setup with a fake bot token so the worker sets/caches the bot settings itself.
    const setup = await call('/api/setup', { body: { username: 'admin', adminPassword: 'testpass123', botToken: '123456:TEST-TOKEN-abcdefghijklmnopqrstuvwxyz' } });
    assert.equal(setup.status, 200, JSON.stringify(await json(setup)));
    const login = await call('/api/login', { body: { username: 'admin', password: 'testpass123' } });
    assert.equal(login.status, 200, 'login failed');
    const cookie = (login.headers.get('Set-Cookie') || '').split(';')[0];
    assert.ok(cookie.startsWith('session='));
    const sess = await json(await call('/api/check_session', { cookie }));
    assert.ok(sess.logged_in && sess.csrf, 'missing session/csrf');
    return { cookie, csrf: sess.csrf };
}

let session = null;
async function getSessionCtx() {
    if (!session) session = await boot();
    return session;
}

async function testForward() {
    const { cookie, csrf } = await getSessionCtx();
    D1.prepare('INSERT OR REPLACE INTO users (id, username, first_name, private_started) VALUES (?, ?, ?, 1)').bind(1001, 'tester', 'Tester').run();
    const buttons = {
        v: 2,
        inline: [
            [
                { text: 'Google', type: 'url', value: 'https://example.com' },
                { text: 'Copy', type: 'copy', value: 'CODE-123', style: 'success' },
            ],
            [
                { text: 'Info', type: 'alert', value: 'Popup!' },
                { text: 'Run', type: 'command', value: '/hello', style: 'primary' },
            ],
        ],
    };
    const buttonsJson = JSON.stringify(buttons);
    D1.prepare("INSERT INTO dm_messages (chat_id, message_id, direction, source, kind, text, buttons_json) VALUES (1001, 42, 'out', 'admin', 'text', 'Pick one', ?)").bind(buttonsJson).run();

    // 1. Copy mode with buttons_json omitted by the client: recover from stored row and pass reply_markup.
    captured.length = 0;
    const res = await call('/api/messages/forward', {
        cookie, csrf,
        body: {
            mode: 'copy', saveToMemory: true,
            source: { sourceType: 'dm', chatId: 1001, messageId: 42, kind: 'text', text: 'Pick one', buttons_json: '' },
            targets: [{ type: 'user', id: 1001, title: 'Tester' }],
        },
    });
    const data = await json(res);
    assert.equal(res.status, 200, JSON.stringify(data));
    assert.equal(data.results[0].ok, true, JSON.stringify(data.results[0]));
    const cp = lastCall('copyMessage');
    assert.ok(cp, 'copyMessage was not called');
    assert.ok(cp.payload.reply_markup && Array.isArray(cp.payload.reply_markup.inline_keyboard), 'copyMessage missing reply_markup');
    const rows = cp.payload.reply_markup.inline_keyboard;
    assert.equal(rows.length, 2, 'button rows changed');
    assert.equal(rows[0][0].url, 'https://example.com');
    assert.deepEqual(rows[0][1].copy_text, { text: 'CODE-123' });
    assert.equal(rows[0][1].style, 'success');
    assert.equal(rows[1][0].callback_data, 'ALERT:Popup!');
    assert.equal(rows[1][1].callback_data, '/hello');
    assert.equal(rows[1][1].style, 'primary');

    // 2. Forward mode: no reply_markup is added, and stored target history has no buttons.
    captured.length = 0;
    const fwd = await call('/api/messages/forward', {
        cookie, csrf,
        body: {
            mode: 'forward', saveToMemory: true,
            source: { sourceType: 'dm', chatId: 1001, messageId: 42, kind: 'text', text: 'Pick one', buttons_json: '' },
            targets: [{ type: 'user', id: 1001, title: 'Tester' }],
        },
    });
    const fdata = await json(fwd);
    assert.equal(fdata.results[0].ok, true, JSON.stringify(fdata.results[0]));
    const fm = lastCall('forwardMessage');
    assert.ok(fm, 'forwardMessage was not called');
    assert.equal(fm.payload.reply_markup, undefined, 'forwardMessage must not get reply_markup');
    const fwdRows = (await D1.prepare("SELECT buttons_json FROM dm_messages WHERE chat_id = ? AND message_id >= 8000 ORDER BY id DESC LIMIT 1").bind(1001).all()).results;
    assert.ok(fwdRows.length === 0 || !fwdRows[0].buttons_json, 'forwarded history should not claim buttons');

    // 3. copyMessage failure falls back to re-send with reply_markup.
    captured.length = 0;
    telegramHandler = async (method, payload) => {
        if (method === 'getMe') return { ok: true, result: { id: 999, is_bot: true, first_name: 'Nyxx', username: 'nyxx_test_bot' } };
        if (method === 'copyMessage') return { ok: false, error_code: 400, description: 'Bad copy' };
        if (method === 'sendMessage') return { ok: true, result: { message_id: 7100 } };
        return { ok: true, result: true };
    };
    const fb = await call('/api/messages/forward', {
        cookie, csrf,
        body: {
            mode: 'copy', saveToMemory: false,
            source: { sourceType: 'dm', chatId: 1001, messageId: 42, kind: 'text', text: 'Pick one', buttons_json: '' },
            targets: [{ type: 'user', id: 1001, title: 'Tester' }],
        },
    });
    const fbdata = await json(fb);
    assert.equal(fbdata.results[0].ok, true, JSON.stringify(fbdata.results[0]));
    const sent = lastCall('sendMessage');
    assert.ok(sent && sent.payload.reply_markup, 'fallback sendMessage missing reply_markup');
    assert.equal(sent.payload.reply_markup.inline_keyboard.length, 2);
    telegramHandler = async (method) => {
        if (method === 'getMe') return { ok: true, result: { id: 999, is_bot: true, first_name: 'Nyxx', username: 'nyxx_test_bot' } };
        if (method === 'copyMessage') return { ok: true, result: { message_id: 7200 } };
        if (method === 'sendMessage') return { ok: true, result: { message_id: 7200 } };
        return { ok: true, result: true };
    };
    console.log('PASS forward: copyMessage reply_markup, stored button recovery, fallback, forward mode');
}

async function sendWebhook(update) {
    const secret = (await D1.prepare("SELECT value FROM settings WHERE key = 'webhook_secret'").first()).value;
    const res = await worker.fetch(new Request(ORIGIN + '/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': secret },
        body: JSON.stringify(update),
    }), env);
    assert.equal(res.status, 200);
}

async function testInlineButtons() {
    const { cookie, csrf } = await getSessionCtx();
    D1.prepare('INSERT OR REPLACE INTO users (id, username, first_name, private_started, role) VALUES (?, ?, ?, 1, ?)').bind(1000, 'inlineuser', 'Inline User', 'admin').run();
    D1.prepare("INSERT OR REPLACE INTO commands (command, content, enabled, access_level, response_type) VALUES ('/hello', 'Hello <b>inline</b>', 1, 'everyone', 'text')").run();

    const extra = { buttons_per_row: 3, allow_copy_text: true, allow_web_app: true, protect_content: false };
    const created = await call('/api/featured', {
        cookie, csrf,
        body: {
            command: '/menu', kind: 'buttons', content: 'Use /menu', success_text: '', failure_text: '',
            access_level: 'everyone', allowed_users: '', disallowed_users: '', allowed_chat_types: '', allowed_chat_ids: '',
            extra_config: JSON.stringify(extra), admin_only: 0, delete_user_message: 0, inline_enabled: 1, enabled: 1,
            button_style: 'danger',
        },
    });
    assert.equal(created.status, 200, JSON.stringify(await json(created)));
    // Keep command buttons visible regardless of menu-sync state for this payload test.
    const hideOff = await call('/api/settings/hide_unauthorized_commands', { cookie, csrf, body: { enabled: false } });
    assert.equal(hideOff.status, 200);

    const query = 'Pick | [green]Google:https://example.com | Copy:copy:CODE | Run:/hello || Info:alert:Popup! | Toast:toast:Saved! | Say hi:Hi! | App:webapp:https://app.example.com';
    captured.length = 0;
    await sendWebhook({
        update_id: 501,
        inline_query: { id: 'iq-1', from: { id: 1000, first_name: 'Inline User', username: 'inlineuser' }, query, offset: '', chat_type: 'private' },
    });
    const ans = lastCall('answerInlineQuery');
    assert.ok(ans, 'answerInlineQuery was not called');
    let item = ans.payload.results.find(r => r.id.startsWith('feat_'));
    if (!item) {
        // Two results may exist only if another featured row survived; print for debugging.
        throw new Error('buttons inline result missing: ' + JSON.stringify(ans.payload.results));
    }
    assert.ok(item.reply_markup && Array.isArray(item.reply_markup.inline_keyboard), 'inline result has no keyboard: ' + JSON.stringify(item));
    const kbRows = item.reply_markup.inline_keyboard;
    assert.equal(kbRows.length, 2, 'explicit || rows not kept: ' + JSON.stringify(kbRows));
    assert.equal(kbRows[0].length, 3);
    assert.equal(kbRows[1].length, 3, 'web_app should be omitted without collapsing the rest of the row');
    const flat = kbRows.flat();
    const google = flat.find(b => b.text === 'Google');
    const copy = flat.find(b => b.text === 'Copy');
    const hello = flat.find(b => b.text === 'Run');
    const alert = flat.find(b => b.text === 'Info');
    const toast = flat.find(b => b.text === 'Toast');
    const hi = flat.find(b => b.text === 'Say hi');
    const app = flat.find(b => b.text === 'App');
    assert.equal(google.url, 'https://example.com');
    assert.equal(google.style, 'success');
    assert.deepEqual(copy.copy_text, { text: 'CODE' });
    assert.equal(copy.style, 'danger');
    assert.equal(hello.callback_data, '/hello');
    assert.equal(alert.callback_data, 'ALERT:Popup!');
    assert.equal(toast.callback_data, 'TOAST:Saved!');
    assert.equal(hi.callback_data, 'Hi!');
    assert.equal(app, undefined, 'web_app must be omitted in inline results');
    assert.equal(flat.some(b => b.url === 'https://app.example.com'), false, 'web_app must not be converted to a URL in inline results');

    // Group inline query: Web App falls back to URL and rows use buttons_per_row when no explicit rows.
    captured.length = 0;
    await sendWebhook({
        update_id: 502,
        inline_query: { id: 'iq-2', from: { id: 1000, first_name: 'Inline User', username: 'inlineuser' }, query: 'Group pick | A:https://a.example | B:https://b.example | C:https://c.example | D:https://d.example', offset: '', chat_type: 'supergroup' },
    });
    const gans = lastCall('answerInlineQuery');
    const gitem = gans && gans.payload.results.find(r => r.id.startsWith('feat_'));
    assert.ok(gitem && gitem.reply_markup, 'group inline result missing keyboard');
    assert.equal(gitem.reply_markup.inline_keyboard.length, 2, 'buttons_per_row=3 not applied: ' + JSON.stringify(gitem.reply_markup.inline_keyboard));
    assert.deepEqual(gitem.reply_markup.inline_keyboard.map(r => r.length), [3, 1]);
    captured.length = 0;
    await sendWebhook({
        update_id: 503,
        inline_query: { id: 'iq-3', from: { id: 1000, first_name: 'Inline User', username: 'inlineuser' }, query: 'App only | App:webapp:https://app.example.com', offset: '', chat_type: 'supergroup' },
    });
    const witem = lastCall('answerInlineQuery').payload.results.find(r => r.id.startsWith('feat_'));
    assert.ok(witem, 'web_app-only inline result should still be returned');
    assert.equal(witem.reply_markup, undefined, 'web_app-only inline result should have no keyboard');
    assert.equal(JSON.stringify(witem).includes('app.example.com'), false, 'web_app must not be converted to a URL');

    // Switches OFF: copy: and webapp: entries are not turned into dead callbacks or buttons.
    D1.prepare('UPDATE featured_replies SET extra_config = ? WHERE command = ?').bind(JSON.stringify(Object.assign({}, extra, { allow_copy_text: false, allow_web_app: false })), '/menu').run();
    captured.length = 0;
    await sendWebhook({
        update_id: 504,
        inline_query: { id: 'iq-4', from: { id: 1000, first_name: 'Inline User', username: 'inlineuser' }, query: 'Off | Copy:copy:CODE | App:webapp:https://app.example.com | Keep:https://keep.example', offset: '', chat_type: 'private' },
    });
    const offItem = lastCall('answerInlineQuery').payload.results.find(r => r.id.startsWith('feat_'));
    const offFlat = offItem.reply_markup.inline_keyboard.flat();
    assert.deepEqual(offFlat.map(b => b.text), ['Keep'], 'disabled button types were still emitted: ' + JSON.stringify(offFlat));

    // Command callback on an inline-sent message edits via inline_message_id.
    captured.length = 0;
    await sendWebhook({
        update_id: 505,
        callback_query: { id: 'cb-cmd', from: { id: 1000, first_name: 'Inline User', username: 'inlineuser' }, inline_message_id: 'INLINE_MSG_1', chat_instance: 'ci-1', data: '/hello' },
    });
    const editCmd = calls('editMessageText').slice(-1)[0];
    assert.ok(editCmd, 'command callback did not call editMessageText; calls=' + JSON.stringify(captured.map(c => c.method)));
    assert.equal(editCmd.payload.inline_message_id, 'INLINE_MSG_1');
    assert.ok(String(editCmd.payload.text || '').includes('Hello <b>inline</b>'), 'unexpected edit text: ' + editCmd.payload.text);

    // Alert and toast callbacks work on inline messages.
    captured.length = 0;
    await sendWebhook({ update_id: 506, callback_query: { id: 'cb-alert', from: { id: 1000, first_name: 'Inline User' }, inline_message_id: 'INLINE_MSG_1', chat_instance: 'ci-1', data: 'ALERT:Popup!' } });
    const alertAns = calls('answerCallbackQuery').slice(-1)[0];
    assert.equal(alertAns.payload.text, 'Popup!');
    assert.equal(alertAns.payload.show_alert, true);
    captured.length = 0;
    await sendWebhook({ update_id: 507, callback_query: { id: 'cb-toast', from: { id: 1000, first_name: 'Inline User' }, inline_message_id: 'INLINE_MSG_1', chat_instance: 'ci-1', data: 'TOAST:Saved!' } });
    const toastAns = calls('answerCallbackQuery').slice(-1)[0];
    assert.equal(toastAns.payload.text, 'Saved!');
    assert.equal(toastAns.payload.show_alert, false);

    // Plain text callback on an inline message delivers the text to the user's private chat.
    captured.length = 0;
    await sendWebhook({ update_id: 508, callback_query: { id: 'cb-text', from: { id: 1000, first_name: 'Inline User' }, inline_message_id: 'INLINE_MSG_1', chat_instance: 'ci-1', data: 'Hi!' } });
    const dm = lastCall('sendMessage');
    assert.ok(dm, 'plain inline callback did not send a message; calls=' + JSON.stringify(captured.map(c => c.method)));
    assert.equal(String(dm.payload.chat_id), '1000');
    assert.equal(dm.payload.text, 'Hi!');
    assert.ok(calls('answerCallbackQuery').length >= 1, 'callback query was not answered');

    console.log('PASS inline buttons: all types, colors, rows, switches, webapp omission, inline_message_id callbacks');
}

async function testRowSeparatorAndSpoiler() {
    const { cookie, csrf } = await getSessionCtx();
    const baseBody = {
        command: '/rows', kind: 'buttons', content: 'Use /rows', success_text: '', failure_text: '',
        access_level: 'everyone', allowed_users: '', disallowed_users: '', allowed_chat_types: '', allowed_chat_ids: '',
        extra_config: JSON.stringify({ buttons_per_row: 3, allow_copy_text: true, allow_web_app: true }),
        admin_only: 0, delete_user_message: 0, inline_enabled: 1, enabled: 1, button_style: '',
    };
    const created = await call('/api/featured', { cookie, csrf, body: baseBody });
    assert.equal(created.status, 200, JSON.stringify(await json(created)));

    // Inline: ;; row break, ;; kept inside a URL and copy text, old || still parsed.
    captured.length = 0;
    await sendWebhook({
        update_id: 520,
        inline_query: { id: 'iq-rows', from: { id: 1000, first_name: 'Inline User', username: 'inlineuser' }, query: 'Sep | A:https://a.example/x;;y | B:copy:one;;two ;; C:https://c.example | D:https://d.example', offset: '', chat_type: 'private' },
    });
    const rItem = lastCall('answerInlineQuery').payload.results.find(r => r.id.startsWith('feat_'));
    assert.ok(rItem && rItem.reply_markup, ';; inline result missing keyboard');
    const rRows = rItem.reply_markup.inline_keyboard;
    assert.deepEqual(rRows.map(r => r.length), [2, 2], ';; row layout wrong: ' + JSON.stringify(rRows));
    assert.equal(rRows[0][0].url, 'https://a.example/x;;y', 'URL with ;; was split');
    assert.deepEqual(rRows[0][1].copy_text, { text: 'one;;two' }, 'copy text with ;; was split');
    assert.equal(rRows[1][0].url, 'https://c.example');
    assert.equal(rRows[1][1].url, 'https://d.example');

    // Chat: ;; works and preserves ;; inside URL / copy text.
    captured.length = 0;
    await sendWebhook({
        update_id: 521,
        message: {
            message_id: 9101, date: Math.floor(Date.now() / 1000),
            chat: { id: 1000, type: 'private' }, from: { id: 1000, first_name: 'Inline User', username: 'inlineuser' },
            text: '/rows Hi | A:https://a.example/x;;y | B:copy:one;;two ;; C:https://c.example',
        },
    });
    const chatSent = lastCall('sendMessage');
    assert.ok(chatSent && chatSent.payload.reply_markup, 'chat ;; command missing keyboard: ' + JSON.stringify(captured.slice(-3)));
    const chatRows = chatSent.payload.reply_markup.inline_keyboard;
    assert.deepEqual(chatRows.map(r => r.length), [2, 1], 'chat ;; row layout wrong: ' + JSON.stringify(chatRows));
    assert.equal(chatRows[0][0].url, 'https://a.example/x;;y');
    assert.deepEqual(chatRows[0][1].copy_text, { text: 'one;;two' });
    assert.equal(chatRows[1][0].url, 'https://c.example');

    // Chat: a spoiler entity returns an error that suggests ;;.
    captured.length = 0;
    await sendWebhook({
        update_id: 522,
        message: {
            message_id: 9102, date: Math.floor(Date.now() / 1000),
            chat: { id: 1000, type: 'private' }, from: { id: 1000, first_name: 'Inline User', username: 'inlineuser' },
            text: '/rows Hi | A:https://a.example hush',
            entities: [{ type: 'spoiler', offset: 33, length: 4 }],
        },
    });
    const spoilSent = lastCall('sendMessage');
    assert.ok(spoilSent, 'spoiler command did not reply');
    const spoilText = String(spoilSent.payload.text || '');
    assert.ok(spoilText.includes(';;'), 'spoiler error did not suggest ;;: ' + spoilText);
    assert.ok(/spoiler/i.test(spoilText), 'spoiler error did not mention spoiler: ' + spoilText);
    assert.equal(spoilSent.payload.reply_markup, undefined, 'spoiler error should not send a keyboard');

    console.log('PASS row separator: ;; rows, ;; in URL/copy text, old || rows, spoiler error');
}

async function testFeaturedSaveValidation() {
    const { cookie, csrf } = await getSessionCtx();
    const extraOn = JSON.stringify({ buttons_per_row: 3, allow_copy_text: true, allow_web_app: true });
    const legacyContent = 'Legacy | BadNoColon | Copy:copy:';
    D1.prepare("INSERT INTO featured_replies (command, kind, content, extra_config, enabled, inline_enabled, access_level, button_style) VALUES ('/legacy', 'buttons', ?, ?, 1, 0, 'everyone', '')").bind(legacyContent, extraOn).run();
    const legacyId = (await D1.prepare("SELECT id FROM featured_replies WHERE command = '/legacy'").first()).id;

    // Existing command toggle must not be blocked and must not rewrite content.
    const toggle = await call('/api/featured/' + legacyId, { method: 'PUT', cookie, csrf, body: { enabled: 0 } });
    assert.equal(toggle.status, 200, JSON.stringify(await json(toggle)));
    let row = await D1.prepare('SELECT content, enabled FROM featured_replies WHERE id = ?').bind(legacyId).first();
    assert.equal(row.content, legacyContent, 'toggle changed existing content');
    assert.equal(row.enabled, 0, 'toggle did not update enabled');

    // Full save with bad/empty syntax is rejected and names the entries; stored row is unchanged.
    const badUpdate = await call('/api/featured/' + legacyId, {
        method: 'PUT', cookie, csrf,
        body: {
            command: '/legacy', kind: 'buttons', content: legacyContent, success_text: '', failure_text: '',
            access_level: 'everyone', allowed_users: '', disallowed_users: '', allowed_chat_types: '', allowed_chat_ids: '',
            extra_config: extraOn, admin_only: 0, delete_user_message: 0, inline_enabled: 0, enabled: 1, button_style: '',
        },
    });
    const badJson = await json(badUpdate);
    assert.equal(badUpdate.status, 400, 'bad featured buttons save was accepted: ' + JSON.stringify(badJson));
    const badMsg = badJson.error || '';
    assert.ok(badMsg.includes('BadNoColon (missing "Label:value")'), 'missing entry name in: ' + badMsg);
    assert.ok(badMsg.includes('Copy:copy: (copy text is empty)'), 'missing copy entry in: ' + badMsg);
    row = await D1.prepare('SELECT content, enabled FROM featured_replies WHERE id = ?').bind(legacyId).first();
    assert.equal(row.content, legacyContent, 'rejected save changed stored content');
    assert.equal(row.enabled, 0, 'rejected save changed stored enabled state');

    const baseBody = {
        command: '/badnew', kind: 'buttons', content: '', success_text: '', failure_text: '',
        access_level: 'everyone', allowed_users: '', disallowed_users: '', allowed_chat_types: '', allowed_chat_ids: '',
        admin_only: 0, delete_user_message: 0, inline_enabled: 0, enabled: 1, button_style: '',
    };
    async function postBad(content, extra, need) {
        const res = await call('/api/featured', { cookie, csrf, body: Object.assign({}, baseBody, { content, extra_config: JSON.stringify(extra) }) });
        assert.equal(res.status, 400, 'accepted: ' + content);
        const msg = (await json(res)).error || '';
        for (const bit of need) assert.ok(msg.includes(bit), 'expected ' + bit + ' in: ' + msg);
    }
    await postBad('Hi | Copy:copy:CODE', { buttons_per_row: 3, allow_copy_text: false, allow_web_app: true }, ['Copy:copy:CODE', 'copy buttons are disabled']);
    await postBad('Hi | App:webapp:https://app.example.com', { buttons_per_row: 3, allow_copy_text: true, allow_web_app: false }, ['App:webapp:https://app.example.com', 'webapp buttons are disabled']);
    await postBad('Hi | BadApp:webapp:nope', { buttons_per_row: 3, allow_copy_text: true, allow_web_app: true }, ['BadApp:webapp:nope', 'web app URL must start with https://']);
    await postBad('"Hi" {}(https://x.example) {Copy}(copy:)', { buttons_per_row: 3, allow_copy_text: true, allow_web_app: true }, ['{}(https://x.example) (missing button label)', '{Copy}(copy:) (copy text is empty)']);

    const good = await call('/api/featured', {
        cookie, csrf,
        body: Object.assign({}, baseBody, {
            command: '/goodnew', content: 'Ok | [green]Go:https://go.example | C:copy:TXT || S:Hi!',
            extra_config: JSON.stringify({ buttons_per_row: 2, allow_copy_text: true, allow_web_app: true }),
        }),
    });
    assert.equal(good.status, 200, JSON.stringify(await json(good)));

    // Panel save with ;; rows and a web_app button succeeds, keeps content, and returns a warning.
    const warnContent = 'Warn | App:webapp:https://app.example.com | Keep:https://keep.example ;; Next:/hello';
    const warnSave = await call('/api/featured', {
        cookie, csrf,
        body: Object.assign({}, baseBody, {
            command: '/warnapp', content: warnContent,
            extra_config: JSON.stringify({ buttons_per_row: 3, allow_copy_text: true, allow_web_app: true }),
        }),
    });
    const warnData = await json(warnSave);
    assert.equal(warnSave.status, 200, JSON.stringify(warnData));
    assert.ok(Array.isArray(warnData.warnings) && warnData.warnings.some(w => w.includes('App:webapp:https://app.example.com') && /inline results/i.test(w)), 'missing web_app warning: ' + JSON.stringify(warnData));
    const warnRow = await D1.prepare("SELECT content FROM featured_replies WHERE command = '/warnapp'").first();
    assert.equal(warnRow.content, warnContent, 'save changed ;;/webapp content');
    console.log('PASS featured save validation: names bad/disabled entries, rejects save, keeps existing rows, warns on web_app');
}

async function testFeaturedBuilderModel() {
    const { cookie, csrf } = await getSessionCtx();
    const extraOn = JSON.stringify({ buttons_per_row: 3, allow_copy_text: true, allow_web_app: true });
    const model = {
        v: 2, message: 'Menu text',
        rows: [
            [
                { text: 'Visible', type: 'url', value: 'https://v.example', style: 'primary' },
                { text: 'Hidden', type: 'text', value: 'Secret', vis: 'specific', vis_allowed: '9999' },
            ],
            [
                { text: 'Copy', type: 'copy_text', value: 'CODE', style: 'success' },
            ],
        ],
    };
    const content = 'Menu text | [blue]Visible:https://v.example | Hidden:Secret ;; [green]Copy:copy:CODE';
    const baseBody = {
        command: '/menub', kind: 'buttons', content, success_text: '', failure_text: '',
        access_level: 'everyone', allowed_users: '', disallowed_users: '', allowed_chat_types: '', allowed_chat_ids: '',
        extra_config: extraOn, admin_only: 0, delete_user_message: 0, inline_enabled: 0, enabled: 1, button_style: '',
        buttons_json: JSON.stringify(model),
    };
    const created = await call('/api/featured', { cookie, csrf, body: baseBody });
    assert.equal(created.status, 200, JSON.stringify(await json(created)));
    const listData = await json(await call('/api/featured', { cookie }));
    const saved = listData.items.find(i => i.command === '/menub');
    assert.ok(saved && saved.buttons_json, 'builder model was not saved on create');
    const savedModel = JSON.parse(saved.buttons_json);
    assert.equal(savedModel.rows.length, 2, 'saved model rows changed');
    assert.equal(savedModel.rows[0][0].style, 'primary');
    assert.equal(savedModel.rows[0][1].vis, 'specific');
    assert.equal(savedModel.rows[0][1].vis_allowed, '9999');
    assert.equal(savedModel.rows[1][0].type, 'copy_text');

    // Sending the saved command alone sends the saved message with buttons and hides restricted buttons.
    captured.length = 0;
    await sendWebhook({
        update_id: 530,
        message: {
            message_id: 9301, date: Math.floor(Date.now() / 1000),
            chat: { id: 2000, type: 'private' }, from: { id: 2000, first_name: 'Plain User', username: 'plainuser' },
            text: '/menub',
        },
    });
    const sentPlain = lastCall('sendMessage');
    assert.ok(sentPlain && sentPlain.payload.reply_markup, 'saved menu did not send a keyboard: ' + JSON.stringify(captured.slice(-3)));
    assert.equal(sentPlain.payload.text, 'Menu text');
    const plainRows = sentPlain.payload.reply_markup.inline_keyboard;
    assert.deepEqual(plainRows.map(r => r.length), [1, 1], 'hidden button was not omitted: ' + JSON.stringify(plainRows));
    assert.equal(plainRows[0][0].text, 'Visible');
    assert.equal(plainRows[0][0].url, 'https://v.example');
    assert.equal(plainRows[0][0].style, 'primary');
    assert.equal(plainRows[1][0].text, 'Copy');
    assert.deepEqual(plainRows[1][0].copy_text, { text: 'CODE' });
    assert.equal(plainRows[1][0].style, 'success');

    // The allowed user sees the restricted button.
    captured.length = 0;
    await sendWebhook({
        update_id: 531,
        message: {
            message_id: 9302, date: Math.floor(Date.now() / 1000),
            chat: { id: 9999, type: 'private' }, from: { id: 9999, first_name: 'Allowed User', username: 'alloweduser' },
            text: '/menub',
        },
    });
    const sentAllowed = lastCall('sendMessage');
    const allowedRows = sentAllowed.payload.reply_markup.inline_keyboard;
    assert.deepEqual(allowedRows.map(r => r.length), [2, 1], 'allowed user did not see all buttons: ' + JSON.stringify(allowedRows));

    // Tap ACL for the restricted button is stored for the sent message that shows it.
    const aclRow = await D1.prepare('SELECT buttons_acl_json FROM inline_acl WHERE chat_id = ? ORDER BY rowid DESC LIMIT 1').bind(9999).first();
    assert.ok(aclRow && String(aclRow.buttons_acl_json || '').includes('Secret'), 'button tap ACL was not stored: ' + JSON.stringify(aclRow));

    // Partial update keeps the builder model.
    const toggle = await call('/api/featured/' + saved.id, { method: 'PUT', cookie, csrf, body: { enabled: 0 } });
    assert.equal(toggle.status, 200, JSON.stringify(await json(toggle)));
    const afterToggle = await D1.prepare('SELECT buttons_json, enabled FROM featured_replies WHERE id = ?').bind(saved.id).first();
    assert.equal(afterToggle.enabled, 0);
    assert.ok(afterToggle.buttons_json && afterToggle.buttons_json.includes('Hidden'), 'partial update cleared buttons_json');

    // Full update with a new model stores it; saving without buttons_json keeps text fallback.
    const updated = await call('/api/featured/' + saved.id, {
        method: 'PUT', cookie, csrf,
        body: Object.assign({}, baseBody, {
            enabled: 1,
            content: 'Menu text | Only:https://only.example',
            buttons_json: JSON.stringify({ v: 2, message: 'Menu text', rows: [[{ text: 'Only', type: 'url', value: 'https://only.example' }]] }),
        }),
    });
    assert.equal(updated.status, 200, JSON.stringify(await json(updated)));
    const updatedRow = await D1.prepare('SELECT content, buttons_json FROM featured_replies WHERE id = ?').bind(saved.id).first();
    assert.equal(updatedRow.content, 'Menu text | Only:https://only.example');
    assert.ok(updatedRow.buttons_json && updatedRow.buttons_json.includes('https://only.example'));

    // Legacy text-only buttons row still sends buttons when the command is sent alone.
    const legacy = await call('/api/featured', {
        cookie, csrf,
        body: Object.assign({}, baseBody, {
            command: '/legacytext', content: 'Legacy menu | Go:https://go.example', buttons_json: null,
        }),
    });
    assert.equal(legacy.status, 200, JSON.stringify(await json(legacy)));
    const legacyRow = await D1.prepare("SELECT buttons_json FROM featured_replies WHERE command = '/legacytext'").first();
    assert.equal(legacyRow.buttons_json, null, 'text-only save should keep buttons_json null');
    captured.length = 0;
    await sendWebhook({
        update_id: 532,
        message: {
            message_id: 9303, date: Math.floor(Date.now() / 1000),
            chat: { id: 2000, type: 'private' }, from: { id: 2000, first_name: 'Plain User', username: 'plainuser' },
            text: '/legacytext',
        },
    });
    const legacySent = lastCall('sendMessage');
    assert.ok(legacySent && legacySent.payload.reply_markup, 'text-only saved buttons did not send a keyboard');
    assert.equal(legacySent.payload.text, 'Legacy menu');
    assert.equal(legacySent.payload.reply_markup.inline_keyboard[0][0].url, 'https://go.example');
    console.log('PASS featured builder model: buttons_json save/keep, per-button visibility, tap ACL, text fallback');
}

function testPatch4UiSharedComponents() {
    const src = readFileSync(new URL('./worker.js', import.meta.url), 'utf8');
    const html = src.slice(src.indexOf('const DASHBOARD_HTML'), src.indexOf('const CHAT_HTML'));
    assert.ok(html.length > 100000, 'DASHBOARD_HTML not found');

    // Every dialog has a labelled title; no opener lacks aria-labelledby.
    const openers = html.match(/<div class="modal hidden"[^>]*>/g) || [];
    assert.ok(openers.length >= 25, 'modal openers missing');
    for (const op of openers) assert.ok(op.includes('aria-labelledby='), 'modal without aria-labelledby: ' + op);
    for (const op of openers) {
        const id = /aria-labelledby="([^"]+)"/.exec(op)[1];
        assert.ok(html.includes('id="' + id + '"'), 'missing dialog title id ' + id);
    }

    // Page headers: one primary action, at most one More menu, no destructive button.
    let heads = 0;
    for (let i = html.indexOf('<div class="page-head">'); i >= 0; i = html.indexOf('<div class="page-head">', i + 1)) {
        let depth = 0, j = i, end = i;
        do {
            const open = html.indexOf('<div', j), close = html.indexOf('</div>', j);
            if (open >= 0 && open < close) { depth++; j = open + 4; }
            else { depth--; j = close + 6; end = j; }
        } while (depth > 0 && j > 0);
        const block = html.slice(i, end);
        heads++;
        assert.ok((block.match(/btn btn-primary/g) || []).length <= 1, 'more than one primary action in page head');
        assert.ok((block.match(/page-more-btn/g) || []).length <= 1, 'more than one More menu in page head');
        assert.ok(!block.includes('btn-danger'), 'destructive button in page head: ' + block.slice(0, 200));
    }
    assert.ok(heads >= 20, 'page heads not found');

    // Duplicate save buttons removed; save behaviour is one model per page.
    const webappHead = html.slice(html.indexOf('<section class="page" id="page-webapp">'), html.indexOf('<div class="wa-ide"'));
    assert.ok(!webappHead.includes('wa-save-top') && !webappHead.includes('saveWebAppAll'), 'webapp header still duplicates Publish');
    assert.ok(html.includes('onclick="saveWebAppAll()">'));
    const gamesHead = html.slice(html.indexOf('<section class="page" id="page-games">'), html.indexOf('<section class="page" id="page-games">') + 1200);
    assert.ok(!gamesHead.includes('saveGamesConfig'), 'Mini-Games header still duplicates Save');
    const fjHead = html.slice(html.indexOf('<section class="page" id="page-forcejoin">'), html.indexOf('<section class="page" id="page-forcejoin">') + 1200);
    assert.ok(!fjHead.includes('saveForceJoin'), 'Force Join header still duplicates Save');
    assert.ok(!html.includes('onclick="saveAutoRemove()"'), 'Memory still has the duplicate auto-remove Save button');
    assert.ok(html.includes('id="arm-dm-value"') && /id="arm-dm-value"[^>]*onchange="saveMemPolicies\(\)"/.test(html), 'arm dm value is not auto-saved');
    assert.ok(/id="arm-dm-unit"[^>]*onchange="saveMemPolicies\(\)"/.test(html), 'arm dm unit is not auto-saved');

    // Destructive actions live in More menus or Danger zones.
    assert.ok(/class="danger" onclick="deleteUnreachableUsers\(\)"/.test(html), 'Delete unreachable is not a danger menu item');
    assert.ok(/class="danger" onclick="resetCurrentMenuScope\(\)"/.test(html), 'Reset scope is not a danger menu item');
    assert.ok(/class="danger" onclick="clearAllContactMessages\(\)"/.test(html), 'Clear all messages is not a danger menu item');
    assert.ok(html.includes('id="gm-leave-btn"') && html.indexOf('id="gm-leave-btn"') > html.indexOf('id="gm-pane-general"'), 'Group Leave is not in the Danger zone tab');

    // Shared focus handling, dropdown aria state and tabs accessibility.
    assert.ok(src.includes('function modalFocusables('), 'focus trap helper missing');
    assert.ok(src.includes('observeModalState'), 'modal state observer missing');
    assert.ok(src.includes('_nyxxReturnFocus'), 'focus restore missing');
    assert.ok(src.includes('function initTabbarA11y()'), 'tabbar a11y init missing');
    assert.ok(src.includes("bar.setAttribute('role', 'tablist')"), 'tablist role missing');
    assert.ok(src.includes("b.setAttribute('aria-selected'"), 'aria-selected sync missing');
    assert.ok(src.includes("'ArrowRight'") && src.includes("'ArrowLeft'"), 'tab arrow keys missing');
    assert.ok(src.includes('function scheduleTabbarArrows'), 'tabbar arrow rAF scheduler missing');
    assert.ok(src.includes("if (row[1] || !el.contains(document.activeElement)) return;"), 'hidden tabbar arrow focus handling missing');
    assert.ok(src.includes("bar.scrollTo({ left: target, behavior: reduceMotion ? 'auto' : 'smooth' })"), 'smooth tabbar arrow scroll missing');
    assert.ok(src.includes('.tabbar-arrow.hidden { display: inline-flex !important; width: 0; min-width: 0; min-height: 0; height: 0; padding: 0; opacity: 0; pointer-events: none; overflow: hidden; }'), 'tabbar arrow fade and collapse CSS missing');
    assert.ok(src.includes('.tabbar-arrow-l.hidden { margin-left: 0; margin-right: -2px; }') && src.includes('.tabbar-arrow-r.hidden { margin-left: -2px; margin-right: 0; padding-left: 0; }'), 'hidden tabbar arrows must cancel the tabbar gap and take no space');
    assert.ok(!src.includes('@media (hover: none) and (pointer: coarse) { .tabbar-arrow { display: none !important; } }'), 'tabbar arrows are still hidden on touch screens');
    assert.ok(src.includes("btn.setAttribute('aria-expanded', 'true')"), 'dropdown aria-expanded missing');
    assert.ok(/function toggleAutoRemove\(\) \{[^}]*show\(\$\('arm-settings'\), on\);[^}]*saveMemPolicies\(\)/.test(src), 'auto-remove toggle does not auto-save');

    // Mobile polish: icon-only pills, hidden orb, duplicate static page titles hidden, names wrap, compact scale.
    assert.ok(src.includes('.pill .txt { display: none; }'), 'mobile status labels must be hidden');
    assert.ok(src.includes('.nyxx-orb-wrap { display: none !important; }'), 'mobile orb is not hidden');
    assert.ok(src.includes('.page-head .lead > h1:not([id]) { display: none; }'), 'duplicate mobile page title rule missing');
    assert.ok(src.includes('-webkit-line-clamp: 2;'), 'long names do not wrap');
    assert.ok(src.includes('Compact scale: smaller controls and spacing'), 'compact scale CSS missing');
    assert.ok(src.includes('--fs-body: 13px;') && src.includes('--h-control: 35px;'), 'compact mobile tokens missing');

    // Bot @username mentions link to Telegram.
    assert.ok(src.includes('function botMentionLink(') && src.includes('function botTgUrl('), 'bot mention link helpers missing');
    assert.ok(src.includes('function linkifyBotMentions('), 'bot mention decorator missing');
    assert.ok(src.includes('id="pill-bot" onclick="openBotInTelegram()"'), 'bot status pill does not open the bot');
    assert.ok(src.includes('$(' + "'biz-setup-bot-user'" + ').innerHTML = botMentionLink('), 'business setup bot username is not a link');

    // Docs updated.
    const kb = readFileSync(new URL('./KB.txt', import.meta.url), 'utf8');
    assert.ok(kb.includes('Dashboard UI patterns:'), 'KB missing UI patterns line');
    assert.ok(kb.includes('Memory & D1 policy and auto-remove controls auto-save on change'), 'KB missing memory auto-save note');
    assert.ok(src.includes('Dashboard UI patterns:'), 'embedded KB missing UI patterns line');
    console.log('PASS patch 4 shared UI: labelled dialogs, header overflow, tabs aria, focus handling, save model, mobile labels');
}

function testPatch5Navigation() {
    const src = readFileSync(new URL('./worker.js', import.meta.url), 'utf8');
    const html = src.slice(src.indexOf('const DASHBOARD_HTML'), src.indexOf('const CHAT_HTML'));
    const nav = html.slice(html.indexOf('<aside class="sidebar"'), html.indexOf('</aside>'));
    const group = (name) => { const i = nav.indexOf('data-group="' + name + '"'); const j = nav.indexOf('</nav>', i); return nav.slice(i, j); };
    const pages = (g) => [...group(g).matchAll(/data-page="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(pages('bot'), ['botinfo', 'permissions', 'settings']);
    assert.deepEqual(pages('system'), ['backup', 'cron', 'logs', 'trace', 'update']);
    assert.deepEqual(pages('ai'), ['ai', 'mcp', 'memory']);
    assert.ok(!group('system').includes('data-page="botinfo"'), 'Bot Profile still in System');
    assert.ok(nav.includes('data-page="inbox"') && />Inbox<\/span>/.test(nav), 'Inbox label missing');

    // Page names match across nav, heading and topbar titles.
    const pt = src.slice(src.indexOf('var PAGE_TITLES = {'), src.indexOf('var currentPage'));
    const titles = {};
    for (const m of pt.matchAll(/(?:'([a-z-]+)'|([a-z]+)):\s*'([^']+)'/g)) titles[m[1] || m[2]] = m[3];
    const unesc = (t) => t.replace(/&amp;/g, '&').replace(/<[^>]+>/g, '').trim();
    const navLabels = {};
    for (const m of nav.matchAll(/data-page="([^"]+)"[^>]*>.*?<span>([^<]+)<\/span>/g)) navLabels[m[1]] = unesc(m[2]);
    let checked = 0;
    for (const [pid, label] of Object.entries(navLabels)) {
        assert.equal(titles[pid], label, 'topbar title mismatch for ' + pid);
        const sec = html.slice(html.indexOf('id="page-' + pid + '"'));
        const h = /<div class="page-head">[\s\S]*?<h1[^>]*>([\s\S]*?)<\/h1>/.exec(sec);
        assert.ok(h, 'missing page head for ' + pid);
        assert.equal(unesc(h[1]), label, 'heading mismatch for ' + pid);
        checked++;
    }
    assert.ok(checked >= 22, 'expected 22 nav pages, got ' + checked);
    assert.ok(!html.includes('Inbox &amp; Contact') && !html.includes('Admin &amp; Permissions'), 'old page name remains');
    assert.ok(html.includes('<h1>MCP Tools</h1>') && html.includes('<h1>Permissions</h1>'), 'MCP/Permissions headings wrong');
    assert.ok(titles.mcp === 'MCP Tools' && titles.permissions === 'Permissions' && titles.cron === 'Automatic cleanup', 'PAGE_TITLES not unified');

    // DM tabs merged; MCP tab renamed.
    assert.ok(html.includes('data-tab="dm-rules"') && !html.includes('data-tab="dm-answers"') && !html.includes('data-tab="dm-filters"'), 'DM tabs not merged');
    assert.ok(html.includes('id="cmd-pane-dm-rules"') && !html.includes('id="cmd-pane-dm-filters"'), 'DM pane not merged');
    assert.ok(src.includes("switchSubTab('page-commands', 'cmd-page-tabs', 'cmd-pane-', 'dm-rules')"), 'settings global jump not updated');
    const aiTabs = html.slice(html.indexOf('id="ai-tabs"'), html.indexOf('</div>', html.indexOf('id="ai-tabs"')));
    assert.ok(aiTabs.includes('> Tool Calling</button>') && !aiTabs.includes('> MCP Tools</button>'), 'Bot AI MCP tab not renamed');

    // Label fixes.
    const dash = html + src.slice(src.indexOf('var DATA_TRANSFER_REGISTRY = {'), src.indexOf('function openDataTransfer('));
    assert.ok(!html.includes('System → Retention') && !html.includes('>Retention (hours)<'), 'Retention label remains');
    assert.ok(!dash.includes('Retention Settings JSON') && !dash.includes('Telegram Business Retention') && !dash.includes('Retention Days'), 'Retention JSON labels remain');
    assert.ok(!dash.includes('AI Assistant'), 'AI Assistant label remains');
    assert.ok(!/<\/i>\s*JSON<\/button>/.test(html) && !html.includes('>JSON</span>'), 'bare JSON button label remains');
    assert.ok(html.includes('Export / Import') && src.includes("'Export / Import — "), 'Export / Import labels missing');
    assert.ok(!html.includes('JSON Data Transfer') && !html.includes('Open JSON Data Transfer'), 'old JSON transfer label remains');
    assert.ok(html.includes('<h1>Trace</h1>') && html.includes('<h1>Update</h1>'), 'Trace/Update headings missing');

    const kb = readFileSync(new URL('./KB.txt', import.meta.url), 'utf8');
    assert.ok(kb.includes('Bot: Bot Profile, Permissions, Settings | System: Backup, Automatic cleanup'), 'KB page map not updated');
    assert.ok(!kb.includes('AI Assistant') && !kb.includes('Inbox & Contact'), 'KB old names remain');
    assert.ok(kb.includes('DM Rules') && kb.includes('Export / Import (JSON)'), 'KB nav/label notes missing');
    console.log('PASS patch 5 navigation: Bot/System split, unified names, merged DM tab, Tool Calling, label cleanup');
}

function testTopbarNavAutoFit() {
    const src = readFileSync(new URL('./worker.js', import.meta.url), 'utf8');
    const kb = readFileSync(new URL('./KB.txt', import.meta.url), 'utf8');
    // Top bar nav adapts before the 768px hamburger mode: compact tier, then a More menu for trailing groups.
    assert.ok(src.includes('function refreshTopbarNav()') && src.includes('function runTopbarNavOverflow()'), 'topbar nav auto-fit functions missing');
    assert.ok(src.includes('window.refreshTopbarNav = refreshTopbarNav;'), 'window export must not replace the refresh function');
    assert.ok(!src.includes('window.refreshTopbarNav = scheduleTopbarNavRefresh'), 'window export replaces the refresh function');
    assert.ok(src.includes('function navOverflowGroup('), 'topbar More overflow group helper missing');
    assert.ok(src.includes("app.classList.add('nav-tb-compact')"), 'topbar compact tier class missing');
    assert.ok(src.includes("app.classList.add('nav-ovf')"), 'topbar overflow class missing');
    assert.ok(src.includes('sidebar.scrollWidth <= sidebar.clientWidth + 1'), 'topbar overflow measurement missing');
    assert.ok(src.includes('.app.nav-struct-topbar.nav-tb-compact .sidebar .brand > div { display: none; }'), 'compact tier must hide brand text');
    assert.ok(src.includes('.app.nav-struct-topbar.nav-tb-compact .sidebar .nyxx-ai-btn span { display: none; }'), 'compact tier must make support button icon-only');
    assert.ok(src.includes('.app.nav-struct-topbar.nav-ovf .sidebar .nav-group.nav-overflow { display: flex; }'), 'More dropdown CSS missing');
    assert.ok(src.includes('.app.nav-struct-topbar .sidebar .nav-overflow-head {'), 'More group headings CSS missing');
    assert.ok(src.includes("g.className = 'nav-group nav-overflow'") && src.includes("g.setAttribute('data-group', 'overflow')"), 'More group markup/ARIA missing');
    assert.ok(src.includes("if (typeof window.refreshTopbarNav === 'function') window.refreshTopbarNav();"), 'nav layout change does not refresh topbar overflow');
    assert.ok(src.includes("window.requestAnimationFrame(window.refreshTopbarNav)"), 'UI scale change does not refresh topbar overflow');
    assert.ok(src.includes('function syncNavOverflowBadges()') && src.includes('if (window.syncNavOverflowBadges) window.syncNavOverflowBadges();'), 'More menu badges are not synced');
    assert.ok(!src.includes('1070') && !src.includes('1020') && !src.includes('1021'), 'old 1020px breakpoint remains');
    assert.ok(src.includes('@media (min-width: 768px)') && src.includes('@media (max-width: 767px)'), '768px tablet breakpoint missing');
    assert.ok(src.includes("window.innerWidth >= 768") && src.includes("window.innerWidth < 768"), 'JS breakpoint checks not updated to 768px');
    assert.ok(src.includes('Applies to screens narrower than 768px.'), 'UI scale hint still shows old breakpoint');
    assert.ok(kb.includes('move trailing nav groups into a More dropdown menu'), 'KB missing topbar More overflow note');
    assert.ok(src.includes('move trailing nav groups into a More dropdown menu'), 'embedded KB missing topbar More overflow note');
    console.log('PASS topbar nav auto-fit: compact tier, More overflow, badge sync, docs');
}

async function testUiScale() {
    const src = readFileSync(new URL('./worker.js', import.meta.url), 'utf8');
    assert.ok(src.includes('const PHONE_UI_SCALE = 9;') && src.includes('const PC_UI_SCALE = 8;'), 'UI scale constants missing or wrong default');
    const html = src.slice(src.indexOf('const DASHBOARD_HTML'), src.indexOf('const CHAT_HTML'));
    const style = html.match(/<style id="nyxx-v496-ui">([\s\S]*?)<\/style>/);
    assert.ok(style && style[1].includes('/* ===== Compact scale'), 'compact style block missing');
    const script = html.match(/<script>\s*\(function \(\) \{\s*var DEFAULT_LEVEL = 8;[\s\S]*?<\/script>/);
    assert.ok(script, 'UI scale script missing');
    const code = script[0].replace(/^<script>/, '').replace(/<\/script>$/, '');
    let lastWin = null;
    const run = (phone, pc) => {
        const el = { textContent: style[1] };
        const win = {};
        const body = code.split("'__NYXX_PHONE_UI_SCALE__'").join(String(phone)).split("'__NYXX_PC_UI_SCALE__'").join(String(pc));
        new Function('document', 'window', body)({ getElementById: () => el }, win);
        lastWin = win;
        return el.textContent;
    };
    const def = run(9, 8);
    assert.ok(def.includes('@media (min-width: 768px)') && def.includes('@media (max-width: 767px)'), 'default scale must build PC and phone blocks');
    assert.ok(def.includes('--fs-body: 16.06px;') && def.includes('--fs-body: 14.74px;'), 'default levels must use the PC 8 and phone 9 factors');
    assert.ok(def.includes('.nav-label, .app.nav-style-compact .nav-label { min-height: 35px; }'), 'phone nav-label must have a fixed 35px min-height');
    assert.ok(!def.includes('.grid-2, .grid-3 { grid-template-columns: 1fr; }'), 'default levels must keep grid layout');
    const tiny = run(0, 0);
    assert.ok(tiny.includes('--fs-body: 10.2px;') && tiny.includes('--fs-body: 8.84px;'), 'level 0 must be smallest');
    assert.ok(tiny.includes('.nav-label, .app.nav-style-compact .nav-label { min-height: 35px; }') && !tiny.includes('min-height: 23.8px'), 'phone nav-label must stay 35px at every scale');
    assert.ok(tiny.includes('.grid-2, .grid-3 { grid-template-columns: 1fr; }') && tiny.includes('repeat(2, minmax(0, 1fr))'), 'level 0 must stack wide grids');
    // Every level scales the same compact CSS by an even ratio, so adjacent steps look alike.
    const bodySizes = [];
    for (let lv = 0; lv <= 10; lv++) {
        const m = run(lv, lv).match(/--fs-body: ([0-9.]+)px;/);
        assert.ok(m, 'missing PC body size for level ' + lv);
        bodySizes.push(Number(m[1]));
    }
    for (let lv = 1; lv <= 10; lv++) {
        const ratio = bodySizes[lv] / bodySizes[lv - 1];
        assert.ok(bodySizes[lv] > bodySizes[lv - 1], 'level ' + lv + ' must be larger than level ' + (lv - 1));
        assert.ok(ratio > 1.05 && ratio < 1.07, 'step ' + (lv - 1) + ' to ' + lv + ' must be about 6%, got ' + ratio.toFixed(3));
    }
    const nearTop = run(9, 9);
    assert.ok(nearTop.includes('@media (min-width: 768px)') && nearTop.includes('--fs-body: 17.01px;'), 'level 9 must be close to level 10');
    const top = run(10, 10);
    assert.ok(top.includes('--fs-body: 18px;') && top.includes('--fs-body: 15.6px;') && top.includes('.topbar { min-height: 60px;'), 'level 10 must be the scaled compact CSS, not a jump to the old CSS');
    const phoneGen = (s) => s.slice(s.indexOf('@media (max-width: 767px) {\n.content { max-width: 1040px; }'), s.lastIndexOf('@media (max-width: 420px) {'));
    const topPhone = phoneGen(top);
    assert.ok(!/(min-height|min-width): ?(3[6-9]|[4-9][0-9])px/.test(topPhone), 'phone min-height/min-width must never exceed 35px at level 10');
    const defPhone = phoneGen(def);
    assert.ok(!/(min-height|min-width): ?(3[6-9]|[4-9][0-9])px/.test(defPhone), 'phone min-height/min-width must never exceed 35px at default scale');
    assert.ok(defPhone.includes('min-height: 35px'), 'phone min-height values above 35px must be capped at 35px');
    assert.ok(src.includes('#cmd-pane-keyboards .btn-sm, #msg-pane-keyboards .btn-sm { min-height: 35px; min-width: 35px; }'), 'keyboard builder mobile targets must be 35px');
    assert.ok(src.includes('#featured-builder-wrap .btn-sm { min-height: 35px; min-width: 35px; }'), 'featured builder mobile targets must be 35px');
    assert.ok(src.includes('.kb-chip .arw, .kb-btn-card .arw { min-width: 35px; min-height: 35px; }'), 'coarse pointer button targets must be 35px');
    assert.ok(src.includes('min-height: 35px; min-width: 44px') === false && src.includes('min-width: 40px') === false, 'old 40px minimum sizes remain');
    const pcOnly = run(10, 0);
    const pcMark = '@media (min-width: 768px) {\n.content { max-width: 1040px; }';
    const phoneMark = '@media (max-width: 767px) {\n.content { max-width: 1040px; }';
    const pcBlockOf = (s) => s.slice(s.indexOf(pcMark), s.indexOf(phoneMark));
    const phoneBlockOf = (s) => s.slice(s.indexOf(phoneMark), s.lastIndexOf('@media (max-width: 420px) {'));
    assert.ok(pcBlockOf(pcOnly).includes('--fs-body: 10.2px;') && !pcBlockOf(pcOnly).includes('--fs-body: 15.6px;'), 'PC block must use the PC level only');
    const phoneOnly = run(0, 10);
    assert.ok(phoneBlockOf(phoneOnly).includes('--fs-body: 8.84px;') && !phoneBlockOf(phoneOnly).includes('--fs-body: 15.6px;') && !phoneBlockOf(phoneOnly).includes('--fs-body: 18px;'), 'phone block must use the phone level only');
    assert.ok(pcBlockOf(phoneOnly).includes('--fs-body: 18px;'), 'PC block must still render when phone level is 0');
    assert.equal(run(-3, 99), phoneOnly, 'levels below 0 and above 10 must clamp');
    assert.ok(lastWin && typeof lastWin.applyUiScale === 'function', 'runtime applyUiScale function missing');
    assert.deepEqual(lastWin.applyUiScale(0, 10), { phone: 0, pc: 10 }, 'runtime applyUiScale must clamp and return levels');
    assert.equal(lastWin.applyUiScale(5, 7).phone, 5);

    const { cookie, csrf } = await getSessionCtx();
    const defaults = await json(await call('/api/settings', { cookie }));
    assert.equal(defaults.phone_ui_scale, 9, 'default phone scale missing');
    assert.equal(defaults.pc_ui_scale, 8, 'default PC scale missing');
    const saved = await call('/api/settings/ui_scale', { cookie, csrf, body: { phone_scale: 5, pc_scale: 7 } });
    const savedData = await json(saved);
    assert.equal(saved.status, 200, JSON.stringify(savedData));
    assert.equal(savedData.phone_ui_scale, 5);
    assert.equal(savedData.pc_ui_scale, 7);
    const dbPhone = await D1.prepare("SELECT value FROM settings WHERE key = 'phone_ui_scale'").first();
    const dbPc = await D1.prepare("SELECT value FROM settings WHERE key = 'pc_ui_scale'").first();
    assert.equal(dbPhone && dbPhone.value, '5', 'phone scale not saved in D1');
    assert.equal(dbPc && dbPc.value, '7', 'PC scale not saved in D1');
    const after = await json(await call('/api/settings', { cookie }));
    assert.equal(after.phone_ui_scale, 5);
    assert.equal(after.pc_ui_scale, 7);
    const rootHtml = await (await call('/')).text();
    assert.ok(rootHtml.includes("Number('5')") && rootHtml.includes("Number('7')"), 'dashboard HTML did not inject saved scale values');
    const clamped = await json(await call('/api/settings/ui_scale', { cookie, csrf, body: { phone_scale: 99, pc_scale: -4 } }));
    assert.equal(clamped.phone_ui_scale, 10, 'phone scale must clamp to 10');
    assert.equal(clamped.pc_ui_scale, 0, 'PC scale must clamp to 0');
    await call('/api/settings/ui_scale', { cookie, csrf, body: { phone_scale: 9, pc_scale: 8 } });
    console.log('PASS UI scale: even 0-10 steps, phone 9 / PC 8 defaults, fixed 35px phone nav-label, runtime apply, D1 save/load and HTML injection, clamping');
}

async function testMcpCategoryGate() {
    const { cookie, csrf } = await getSessionCtx();
    const save = await call('/api/mcp/settings', { cookie, csrf, body: { mcp_enabled: '1', mcp_categories: [] } });
    assert.equal(save.status, 200, 'MCP settings save failed');
    const tokRes = await json(await call('/api/mcp/token/generate', { cookie, csrf, body: { label: 'gate-test' } }));
    assert.ok(tokRes.token, 'MCP token generation failed');
    const mcpCall = async (name, args) => {
        const res = await worker.fetch(new Request(ORIGIN + '/mcp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tokRes.token },
            body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args || {} } }),
        }), env);
        return await res.json();
    };
    // An empty category list must not fall back to read/write.
    let out = await mcpCall('get_stats');
    assert.ok(out.result && out.result.isError && out.result.content[0].text.includes('Read tools are disabled.'), 'empty categories must reject read tools');
    out = await mcpCall('update_cron_settings', { settings: {} });
    assert.ok(out.result && out.result.isError && out.result.content[0].text.includes('Write tools are disabled.'), 'empty categories must reject write tools');
    // A disabled category is rejected before the tool runs, even when another category is enabled.
    await call('/api/mcp/settings', { cookie, csrf, body: { mcp_categories: ['write'] } });
    out = await mcpCall('get_stats');
    assert.ok(out.result && out.result.isError && out.result.content[0].text.includes('Read tools are disabled.'), 'read must be rejected when only write is enabled');
    await call('/api/mcp/settings', { cookie, csrf, body: { mcp_categories: ['read'] } });
    out = await mcpCall('update_cron_settings', { settings: {} });
    assert.ok(out.result && out.result.isError && out.result.content[0].text.includes('Write tools are disabled.'), 'write must be rejected when only read is enabled');
    await call('/api/mcp/settings', { cookie, csrf, body: { mcp_categories: ['read', 'write'] } });
    console.log('PASS MCP category gate: empty and partial category lists enforced');
}

async function testPatch8Markdown() {
    const { cookie, csrf } = await getSessionCtx();
    D1.prepare('INSERT OR REPLACE INTO users (id, username, first_name, private_started, role) VALUES (?, ?, ?, 1, ?)').bind(555, 'mduser', 'MD User', 'user').run();
    await call('/api/settings/hide_unauthorized_commands', { cookie, csrf, body: { enabled: false } });

    const badHtml = await call('/api/commands', { cookie, csrf, body: { command: '/mdbad', response_type: 'text', content: 'Hi <b>raw</b>', format: 'markdown', enabled: 1 } });
    assert.equal(badHtml.status, 400, 'raw HTML Markdown command was accepted');
    const badImg = await call('/api/commands', { cookie, csrf, body: { command: '/mdbad2', response_type: 'text', content: '![x](https://example.com/a.png)', format: 'markdown', enabled: 1 } });
    assert.equal(badImg.status, 400, 'Markdown image command was accepted');

    const mdBody = { command: '/mdtest', response_type: 'text', content: '**Hi** {{args}}', format: 'markdown', inline_enabled: 1, enabled: 1, access_level: 'everyone' };
    const created = await call('/api/commands', { cookie, csrf, body: mdBody });
    assert.equal(created.status, 200, JSON.stringify(await json(created)));
    const saved = await D1.prepare("SELECT format FROM commands WHERE command = '/mdtest'").first();
    assert.equal(saved.format, 'markdown');

    captured.length = 0;
    await sendWebhook({ update_id: 8801, message: { message_id: 501, date: 1700000000, chat: { id: 555, type: 'private' }, from: { id: 555, is_bot: false, first_name: 'MD User', username: 'mduser' }, text: '/mdtest [click](https://evil.example) *x* <b>raw</b>' } });
    const rich = lastCall('sendRichMessage');
    assert.ok(rich, 'markdown command did not call sendRichMessage; calls=' + JSON.stringify(captured.map(c => c.method)));
    assert.equal(rich.payload.rich_message && rich.payload.rich_message.markdown, '**Hi** \\[click\\]\\(https://evil.example\\) \\*x\\* \\<b\\>raw\\</b\\>');
    assert.ok(!/\[click\]\(/.test(rich.payload.rich_message.markdown), 'user variable turned into a Markdown link');
    assert.equal(rich.payload.parse_mode, undefined, 'sendRichMessage must not send parse_mode');

    captured.length = 0;
    await sendWebhook({ update_id: 8802, inline_query: { id: 'mdq1', from: { id: 555, is_bot: false, first_name: 'MD User', username: 'mduser' }, query: 'mdtest', offset: '' } });
    const iq = lastCall('answerInlineQuery');
    assert.ok(iq, 'inline query did not call answerInlineQuery');
    const mdItem = iq.payload.results.find(r => r.id.startsWith('cmd_'));
    assert.ok(mdItem && mdItem.input_message_content && mdItem.input_message_content.rich_message, 'inline Markdown result missing rich_message: ' + JSON.stringify(iq.payload.results));
    assert.ok(mdItem.input_message_content.rich_message.markdown.includes('**Hi**'));

    const capCreate = await call('/api/commands', { cookie, csrf, body: { command: '/mdcap', response_type: 'photo', content: '**Cap**', media_url: 'https://example.com/a.jpg', format: 'markdown', enabled: 1, access_level: 'everyone' } });
    assert.equal(capCreate.status, 200, JSON.stringify(await json(capCreate)));
    captured.length = 0;
    await sendWebhook({ update_id: 8803, message: { message_id: 502, date: 1700000000, chat: { id: 555, type: 'private' }, from: { id: 555, is_bot: false, first_name: 'MD User', username: 'mduser' }, text: '/mdcap' } });
    const photoCall = lastCall('sendPhoto');
    assert.ok(photoCall, 'markdown media command did not call sendPhoto; calls=' + JSON.stringify(captured.map(c => c.method)));
    assert.equal(photoCall.payload.parse_mode, 'HTML');
    assert.ok(String(photoCall.payload.caption || '').includes('<b>Cap</b>'), 'caption was not converted: ' + photoCall.payload.caption);

    const badCap = await call('/api/commands', { cookie, csrf, body: { command: '/mdcapbad', response_type: 'photo', content: '<b>cap</b>', media_url: 'https://example.com/a.jpg', format: 'markdown', enabled: 1 } });
    assert.equal(badCap.status, 400, 'raw HTML Markdown caption was accepted');

    // Caption variables are converted without double-escaping and without links/formatting.
    const capVarCreate = await call('/api/commands', { cookie, csrf, body: { command: '/mdcapvar', response_type: 'photo', content: '**Cap** {{args}}', media_url: 'https://example.com/a.jpg', format: 'markdown', enabled: 1, access_level: 'everyone' } });
    assert.equal(capVarCreate.status, 200, JSON.stringify(await json(capVarCreate)));
    captured.length = 0;
    await sendWebhook({ update_id: 8806, message: { message_id: 505, date: 1700000000, chat: { id: 555, type: 'private' }, from: { id: 555, is_bot: false, first_name: 'MD User', username: 'mduser' }, text: '/mdcapvar <x> & [a](https://e.example) *b*' } });
    const capVarCall = lastCall('sendPhoto');
    assert.ok(capVarCall, 'caption variable test did not call sendPhoto');
    assert.equal(capVarCall.payload.parse_mode, 'HTML');
    const capVar = String(capVarCall.payload.caption || '');
    assert.equal(capVar, '<b>Cap</b> &lt;x&gt; &amp; [a](https://e.example) *b*', 'caption variable conversion wrong: ' + capVar);
    assert.ok(!capVar.includes('&amp;lt;') && !capVar.includes('&amp;gt;') && !capVar.includes('&amp;amp;'), 'caption variables were double-escaped: ' + capVar);
    assert.ok(!capVar.includes('<a href') && !capVar.includes('<i>'), 'caption variable became a link or formatting: ' + capVar);

    const baseHandler = telegramHandler;
    telegramHandler = async (method) => {
        if (method === 'sendRichMessage') return { ok: false, error_code: 400, description: 'Bad rich message' };
        if (method === 'sendMessage') return { ok: true, result: { message_id: 7100 } };
        if (method === 'getMe') return { ok: true, result: { id: 999, is_bot: true, first_name: 'Nyxx', username: 'nyxx_test_bot' } };
        return { ok: true, result: true };
    };
    try {
        captured.length = 0;
        await sendWebhook({ update_id: 8804, message: { message_id: 503, date: 1700000000, chat: { id: 555, type: 'private' }, from: { id: 555, is_bot: false, first_name: 'MD User', username: 'mduser' }, text: '/mdtest hello' } });
        assert.equal(calls('sendRichMessage').length, 1, 'rich send must not be retried on API error');
        const plain = lastCall('sendMessage');
        assert.ok(plain, 'fallback sendMessage missing');
        assert.equal(plain.payload.parse_mode, undefined, 'fallback must send readable plain text');
        assert.ok(String(plain.payload.text || '').includes('Hi'), 'fallback text lost content: ' + plain.payload.text);
        assert.equal(calls('sendMessage').length, 1, 'fallback must not send duplicates');
    } finally {
        telegramHandler = baseHandler;
    }

    const badBc = await call('/api/broadcast', { cookie, csrf, body: { userIds: [555], message: '<script>x</script>', format: 'markdown' } });
    assert.equal(badBc.status, 400, 'invalid Markdown broadcast was accepted');
    const bcHandler = telegramHandler;
    telegramHandler = async (method) => {
        if (method === 'getMe') return { ok: true, result: { id: 999, is_bot: true, first_name: 'Nyxx', username: 'nyxx_test_bot' } };
        if (method === 'sendRichMessage') return { ok: true, result: { message_id: 9100 } };
        if (method === 'editMessageText') return { ok: true, result: true };
        return { ok: true, result: true };
    };
    try {
        captured.length = 0;
        const bc = await call('/api/broadcast', { cookie, csrf, body: { userIds: [555], message: '**Broadcast**', format: 'markdown' } });
        const bcData = await json(bc);
        assert.equal(bc.status, 200, JSON.stringify(bcData));
        const bcRich = lastCall('sendRichMessage');
        assert.ok(bcRich && bcRich.payload.rich_message && bcRich.payload.rich_message.markdown === '**Broadcast**', 'broadcast did not send rich_message markdown: ' + JSON.stringify(captured.slice(-3)));
        const bRow = await D1.prepare('SELECT id, format FROM broadcast_history ORDER BY id DESC LIMIT 1').first();
        assert.equal(bRow.format, 'markdown', 'broadcast_history format not stored');
        assert.ok(bcData.broadcast_id, 'broadcast_id missing: ' + JSON.stringify(bcData));

        captured.length = 0;
        const bEdit = await call('/api/broadcast/edit', { cookie, csrf, body: { broadcastId: bRow.id, message: '**Edited**', format: 'markdown' } });
        const bEditData = await json(bEdit);
        assert.equal(bEdit.status, 200, JSON.stringify(bEditData));
        const editCall = lastCall('editMessageText');
        assert.ok(editCall && editCall.payload.rich_message && editCall.payload.rich_message.markdown === '**Edited**', 'broadcast edit did not send rich_message: ' + JSON.stringify(captured.slice(-3)));
        assert.equal(editCall.payload.text, undefined, 'editMessageText must send exactly one of text or rich_message');
    } finally {
        telegramHandler = bcHandler;
    }

    captured.length = 0;
    const htmlCmd = await call('/api/commands', { cookie, csrf, body: { command: '/htmltest', response_type: 'text', content: '<b>HTML</b>', enabled: 1, access_level: 'everyone' } });
    assert.equal(htmlCmd.status, 200, JSON.stringify(await json(htmlCmd)));
    await sendWebhook({ update_id: 8805, message: { message_id: 504, date: 1700000000, chat: { id: 555, type: 'private' }, from: { id: 555, is_bot: false, first_name: 'MD User', username: 'mduser' }, text: '/htmltest' } });
    assert.ok(lastCall('sendMessage') && lastCall('sendMessage').payload.parse_mode === 'HTML', 'HTML command path changed');
    assert.equal(lastCall('sendRichMessage'), undefined, 'HTML command must not use sendRichMessage');
    console.log('PASS patch 8 Markdown: validation, sendRichMessage, inline rich results, HTML captions, plain fallback, broadcast and edit payloads');
}

try {
    await testForward();
    await testInlineButtons();
    await testRowSeparatorAndSpoiler();
    await testFeaturedSaveValidation();
    await testFeaturedBuilderModel();
    testPatch4UiSharedComponents();
    testPatch5Navigation();
    testTopbarNavAutoFit();
    await testUiScale();
    await testPatch8Markdown();
    await testMcpCategoryGate();
} catch (e) {
    console.error(e);
    process.exitCode = 1;
}
