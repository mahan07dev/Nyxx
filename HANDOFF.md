# Nyxx handoff

Last updated: 2026-12-30
Repo: `C:\Users\HP\Desktop\Nyxx\Nyxx` (branch `main`, Git Bash on Windows)

## Current state

- `VERSION = '6.9.0'`, `SCHEMA_VERSION = 47` in `worker.js`. No release bump yet.
- `HEAD` is `6969669` (Patch 5). Working tree changes:
  - `worker.js`: 7 uncommitted lines that change the mobile breakpoint from `980` to `1020` (4 `@media` rules and 3 JS checks). This is the user's own edit. Do not commit it unless the user asks.
  - `AGENTS.md`: untracked project instructions. Do not commit it unless the user asks.
- Nothing has been pushed or tagged. Push and tag only after the user confirms.
- Reviews done during development were DOM and computed-style checks in the mock browser. No screenshot or visual look review was done.

## Completed work and commits

Recent commits (newest first), all on `main`, none pushed:

| Commit | Summary |
|---|---|
| (this commit) | **Patch 7: claims audit report only.** Updated `HANDOFF.md` with the findings; no code or text changed, waiting for the user choice. |
| `6969669` | **Patch 5: navigation.** Split System into **Bot** (Bot Profile, Permissions, Settings) and **System** (Backup, Automatic cleanup, Activity Log, Trace, Update). Unified nav, page heading and topbar names: Inbox, Bot AI, MCP Tools, Memory & D1, Permissions, Trace, Update. Merged the Commands DM tabs into **DM Rules** (Auto-Answers card + DM Filters card, one sticky bar with both save buttons). Renamed the Bot AI "MCP Tools" tab to **Tool Calling**. Replaced "Retention", "AI Assistant" and bare "JSON" labels. Kept old `contact` and `notifications` page ids as silent redirects to Inbox tabs. Updated `KB.txt`, embedded KB, `README.md`, `CONTRIBUTING.md`, and tests. |
| `517448c` | **Compact UI, mobile pills/orb, bot links.** Hid the WebGL orb and status pill text at ≤1020px. Added a compact size scale on desktop and phones (tokens, cards, buttons, inputs, tabs, lists, stats, dialogs, nav, help boxes, chat). Bot `@username` mentions open `https://t.me/<bot>`: bot status pill, Overview Bot card and Bot connection row, Business setup username, and other dashboard text via `linkifyBotMentions`. |
| `e3b1b10` | **Patch 4: shared UI components.** One primary header action plus a More menu, no destructive header buttons, destructive actions in More menus or Danger zone cards. Labelled dialogs (`aria-labelledby`), Tab trap, Escape close, focus return. Tabs get tab roles, `aria-selected`, roving tabindex and arrow keys. One save model per page (sticky bar or auto-save). List names wrap to two lines. Mobile hides the duplicate static page heading. Updated docs and tests. |
| `e938a40` | Visual Featured Buttons builder. |
| `b9a9da7` | Patch 3: polish keyboard builders. |
| `af42376` | Patch 3: omit `web_app` buttons from inline results and warn on save. |
| `4e1286e` | Patch 3: use `;;` for button rows and reject spoiler input. |
| `6f4a7d6` | Phase 2: finish Forward modal, builders and Featured Buttons UI. |
| `bcd4df0` | Phase 2: reject invalid or disabled button syntax on save. |
| `dffca30` | Phase 2: support all button types in inline buttons queries. |
| `f151c58` | Phase 2: keep buttons when copying forwarded messages. |
| `13e56ca` | UI Phase 1. |

Test coverage added in the recent work:
- `testForward`, `testInlineButtons`, `testRowSeparatorAndSpoiler`, `testFeaturedSaveValidation`, `testFeaturedBuilderModel` (earlier patches).
- `testPatch4UiSharedComponents` (`e3b1b10`).
- `testPatch5Navigation` (`6969669`).

## Approved decisions

- **Users page:** primary action is Refresh. Broadcast, Check all reachable, and Delete unreachable (danger) are in the header More menu.
- **Patch 4 save model:** forms either auto-save or use a sticky save bar, never both. Memory & D1 policy and auto-remove controls auto-save on change (no Save button). Explicit sticky save bars stay on DM Rules, Group, Channel, Contact, Business, Force Join, Bot AI, Permissions, Bot Profile, Web App and Automatic cleanup. Menu keeps "Save locally" and "Sync to Telegram".
- **Destructive actions:** live in More menus or Danger zone cards only. Group and Channel Leave buttons are in the Danger zone cards.
- **Mobile:** hide the WebGL orb and status pill text at ≤1020px (pills keep `aria-label`). Hide the static page heading at ≤900px because the topbar shows the page name; dynamic user/group/channel titles stay. Inputs stay 16px on ≤640px so iOS does not zoom.
- **Bot mentions:** any visible `@bot` username mention opens the bot in Telegram. Chat bubbles and pills are skipped by the text decorator.
- **Patch 5 sitemap (approved and implemented):** new Bot group, unified page names, one MCP setup page (Bot AI tab is "Tool Calling"), one Contact entry (Inbox → Contact Settings), one DM tab (DM Rules), and clear Export / Import (JSON) labels. Internal setting keys, JSON `type` values, filenames and API routes did not change.
- **Patch 6:** deferred by the user's choice. Do not implement it.
- **Patch 7:** report first. Fix code or text only after the user chooses.
- **Patch 8:** check the current official Telegram Bot API docs first. List all call sites and wait for approval before coding.
- **Patch 9:** report and wait. Push and tag only after the user confirms.
- Do not commit the user's `980`→`1020` breakpoint edit or `AGENTS.md` unless asked.

## Open audit findings and known issues

- **Patch 7 (claims vs. reality): audit report delivered, waiting for user choice.** Do not change code or text yet.
  - Checked: `KB.txt` / embedded `NYXX_SUPPORT_KB` claims, all 115 MCP tool catalog entries against `executeMcpTool` cases (categories, scopes, `require*` calls), and the 59 `<summary>` help sections. Field hints (151) and hint banners (70) were spot-checked only.
  - Works: 7 featured kinds count (17), 7 mini-games, 21 EN + 21 FA aliases, 15 group template options, anti-raid defaults (on, 10/min), temp message ≤25s, Business 7-day retention defaults, Inbox 3 tabs and Business 4 tabs, Flow limits (25 steps / 30 jumps / 5 visits, rating 2-10), 5 fallbacks cap, MCP 4 categories / 9 scopes, inline off for mod/broadcast/post/report/mcp, 115 MCP tools all have a matching execute case and matching category gate.
  - Partial: KB says Bot AI has "7 providers + 5 fallbacks", but the main fallback picker offers 6 providers (no custom); the help summary "Provider setup tips (OpenAI, Gemini, DeepSeek, Groq, Ollama)" omits OpenRouter and custom. MCP `manage_group_special_users` is in the `write` category, but its `list` action only needs `read`, so a read-only token cannot list special users. `get_command` description is accurate but shorter than the returned fields (returns flow, ACLs, media_items too).
  - Missing: none found in the checked claims.
- **Patch 8 (Markdown) is not started.** All messages and captions are HTML only. There is no per-message Markdown option.
- **Patch 9 (release) is not started.**
  - `version.json` still has `version: 6.9.0` and `worker_sha256: 6d197c3c0014063ef41d5b43a91492a80baf99de4f32528f940107d585c57bf5`. `worker.js` has changed since that hash, so `worker_sha256` and `released` are stale until the release step.
  - `release_notes.txt` has not been updated for these patches.
  - `wrangler.jsonc` is ignored by `.gitignore` and exists locally; do not add it to git.
- **Docs sync:** `KB.txt` and the embedded `NYXX_SUPPORT_KB` in `worker.js` are copies. Change both together. The test checks a few KB strings only.
- **Labels kept on purpose:** internal names such as `getRetentionJsonData`, JSON `type: 'retention_settings'`, and the filename `nyxx-retention-…json` keep the old word for compatibility. Some prose, toasts (for example "Exported … JSON") and the MCP concept word "retention" remain.
- **Mock console noise:** the mock server does not serve `sw.js`, so the browser shows a `sw.js` 404 and a service worker registration warning. This is expected with the mock.
- **Syntax check limit:** `node --check worker.js` does not check code inside template strings. Check inline scripts too (see below).
- **Not touched:** `installer.html`, `proxy.js`, and `version.json` were not changed by Patches 4 and 5.

## How to run tests and the mock

All commands run from the repo root in Git Bash on Windows. `bun` may not be on PATH in Freebuff Desktop; use `"$FREEBUFF_BUN"`.

### Tests

```bash
"$FREEBUFF_BUN" nyxx_worker_test.mjs
```

This runs `worker.js` with an in-memory D1 (`bun:sqlite`) and a fake Telegram API. All 7 suites must print `PASS`. The last lines should be:

```
PASS featured builder model: ...
PASS patch 4 shared UI: ...
PASS patch 5 navigation: ...
```

Exit code is 0 when all pass, 1 on failure.

### Syntax checks

```bash
node --check worker.js
```

For the inline scripts inside the template strings, extract them with `nyxx_mock.load_html(Path('worker.js'))` in a temp Python script, run `node --check` on each `<script>` block, then delete all temp files. Python under Git Bash on Windows cannot see `/tmp`, so use workspace temp files and remove them. Check both the main inline script and the 3 lazy-loaded module strings (`AI_JS`, settings, etc.).

### Mock panel

```bash
python nyxx_mock.py --no-open --port 8787
```

Then open `http://127.0.0.1:8787/` in a browser. Options: `--worker PATH`, `--port 8787`, `--no-open`. Stop the server when done. The mock uses fake API data (for example bot username `nyxx_demo_bot`) and no real Telegram or D1. Check useful pages and the browser console; ignore only the existing `sw.js` 404 messages.

## Known limits and untested parts

- No screenshot or visual review was done for Patch 4, the compact UI, or Patch 5. Check desktop and phone layouts in light and dark themes by eye.
- No real phone or touch testing. Only a 390px viewport in the local Chromium mock was checked.
- No live Telegram test. Bot behavior, API shapes, stored data and callback data did not change in Patches 4 and 5; the server test uses a fake Telegram API.
- No real D1 migration test and no upgrade-from-previous-version test in this phase. Patch 9 must check the upgrade path.
- The mock browser is Chromium only. Firefox and Safari are untested.
- No push, tag, deploy or release check was done.

## Remaining patches

Patch 6 is deferred by the user's choice. Do not implement it.

### Patch 7: claims vs. reality

List every feature claim in hints, help, support KB and MCP tool descriptions. Trace each to code and mark works, partial or missing per context. Report first; after my choice, fix the code or the text.

### Patch 8: Markdown

Check current official Telegram Bot API docs. Add a per-message HTML (default) or Markdown option, using Rich Markdown where supported and valid fallback formatting for captions and other places. Cover send, edit, inline, broadcast, forward and preview, with safe escaping. List call sites and wait for approval before coding.

### Patch 9: release

Review all changes since the last release. Run syntax checks, tests and the mock on desktop and mobile, light and dark. Bump VERSION, and SCHEMA_VERSION only if the schema changed. Update README, changelog, support KB, hints and MCP descriptions to match the code. Check the upgrade path from the previous version and that no secrets or temporary files are tracked. Report and wait; push and tag only after I confirm.
