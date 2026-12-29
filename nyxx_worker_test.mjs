// Integration checks for the Phase 2 Telegram payloads.
// Runs worker.js with an in-memory D1 (via bun:sqlite) and a fake Telegram API.
// Usage: "$FREEBUFF_BUN" nyxx_worker_test.mjs
import { Database } from 'bun:sqlite';
import assert from 'node:assert/strict';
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

async function testForward() {
    const { cookie, csrf } = await boot();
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

try {
    await testForward();
} catch (e) {
    console.error(e);
    process.exitCode = 1;
}
