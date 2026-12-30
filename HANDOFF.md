# Nyxx handoff

Last updated: 2026-12-30
Repo: `C:\Users\HP\Desktop\Nyxx\Nyxx` (branch `main`, Git Bash on Windows)

## Current state

- `VERSION = '6.10.0'`, `SCHEMA_VERSION = 48` in `worker.js`. Patch 9 release edits are in the release commit on `main`. Checked 2026-12-30.
- `origin/main` is `3b2358f` (v6.9.0, schema 47). All commits after it are new for v6.10.0.
- Nothing has been pushed or tagged. The release commit is local. Push and tag (`v6.10.0`) only after the user confirms.
- Reviews done during development were DOM and computed-style checks in the mock browser. No screenshot or visual look review was done.

## Completed work and commits

Recent commits (newest first), all on `main`, none pushed:

| Commit | Summary |
|---|---|
| (release commit) | **Patch 9: v6.10.0 release.** Fresh-install UI scale defaults are now 8 (PC) and 9 (phone); phone `.nav-label` keeps a fixed 35px min-height at every scale level. Bumps `VERSION` to `6.10.0` (`SCHEMA_VERSION` stays 48: `format` columns were already added in Patch 8), updates README, KB (both copies), settings hint, `release_notes.txt`, `version.json` hash/notes, `installer.html` worker hash and tests. Upgrade 47→48 and schema auto-heal verified with a temporary bun:sqlite test. Mock checked at 1440x900 and 390x844 in light and dark. |
| `fcaf6f1` | **Tabbar arrow padding and UI scale steps.** Hidden tabbar arrows collapse to zero width and cancel the tabbar gap. UI scale 0-10 now scales one compact CSS base with even ~6% steps (level 10 is no longer the old CSS jump). Fresh defaults: phone 8, PC 7; `REQUIRED_SETTINGS` uses the constants; mock defaults, KB, README and `testUiScale` updated. |
| `c745857` | **Patch 8: Markdown payload tests.** Added `testPatch8Markdown` covering save validation, `sendRichMessage` + variable escaping, inline rich results, HTML caption conversion, plain fallback without retry, broadcast send/edit, and unchanged HTML path. |
| `5c54518` | **Patch 8: format UI, preview and docs.** Format selector in command, featured and broadcast UIs; Markdown preview renderer; hints, KB (both copies), README and MCP featured descriptions updated. |
| `1fd7c65` | **Patch 8: inline, broadcast, forward and featured.** Inline command/featured rich results, broadcast/forward format handling, featured formatted sends. |
| `10e04bf` | **Patch 8: send/edit for commands and captions.** `sendRichMarkdown`, `sendFormattedMessage`, `editTextMessageByFormat`; command text/caption paths, media captions converted to sanitized HTML. |
| `c27f2ff` | **Patch 8: storage and helpers.** `SCHEMA_VERSION = 48`, additive `format` column on `commands`, `featured_replies`, `broadcast_history`; Markdown helpers, validation, API/MCP/export-import field wiring. |
| `9921bbc` | **MCP category gate test and empty-list fix.** `executeMcpTool` keeps an empty category array; added `testMcpCategoryGate`. |
| `c72a67d` | **MCP category gate.** Disabled categories are rejected before per-tool `require*` checks. |
| `ce6cd08` | **Update HANDOFF.md** after the Patch 7 fixes and the UI scale change. |
| `606734f` | **UI scale 0-10.** Levels are now 0-10: 10 = original size, 2 = compact default (old level 4), 0 = smallest. Levels 0-1 shrink the compact look and stack wide grids with 2-column stats; levels 3-9 grow smoothly toward the original. Updated constants, KB, README and tests. |
| `8be8c4b` | **Patch 7: `get_command` description.** MCP catalog now lists all returned fields (media, flow, ACL, password, expiry). |
| `2b8eeb3` | **Patch 7: MCP special users.** Added read-only `list_group_special_users` tool so read-only tokens can list special users; `manage_group_special_users` stays in `write`. MCP tool count is 116. |
| `33bb071` | **Patch 7: provider setup help.** Summary and body now list OpenRouter and Custom. |
| `5cba68f` | **Patch 7: AI fallback providers.** Main fallback picker now offers `custom` and shows a Base URL field for it (backend already supported it). KB claim "7 providers + 5 fallbacks" is now true for the picker too. |
| `9d648b0` | **Patch 7: claims audit report.** Updated `HANDOFF.md` with the findings; no code or text changed. |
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
- `testPatch8Markdown` (`c745857`): Markdown validation, `sendRichMessage` payload, inline `rich_message`, caption HTML conversion, plain fallback, broadcast and broadcast edit payloads, HTML regression.

## Approved decisions

- **Users page:** primary action is Refresh. Broadcast, Check all reachable, and Delete unreachable (danger) are in the header More menu.
- **Patch 4 save model:** forms either auto-save or use a sticky save bar, never both. Memory & D1 policy and auto-remove controls auto-save on change (no Save button). Explicit sticky save bars stay on DM Rules, Group, Channel, Contact, Business, Force Join, Bot AI, Permissions, Bot Profile, Web App and Automatic cleanup. Menu keeps "Save locally" and "Sync to Telegram".
- **Destructive actions:** live in More menus or Danger zone cards only. Group and Channel Leave buttons are in the Danger zone cards.
- **Mobile:** hide the WebGL orb and status pill text at ≤1020px (pills keep `aria-label`). Hide the static page heading at ≤900px because the topbar shows the page name; dynamic user/group/channel titles stay. Inputs stay 16px on ≤640px so iOS does not zoom.
- **UI scale (user request):** `PHONE_UI_SCALE` = 9 (phones) and `PC_UI_SCALE` = 8 (PC) are the fresh-install defaults (user choice; PC 8 gives a 16.06px body, phone 9 gives a 14.74px body). Levels 0-10 all scale the same compact CSS with an even ~6% factor ladder (`[0.680, 0.720, 0.762, 0.807, 0.854, 0.904, 0.956, 1.012, 1.071, 1.134, 1.200]`), so adjacent steps look alike. Levels 0-1 also stack `.grid-2`/`.grid-3` in one column with 2-column stats. On phones, `.nav-label` (and the compact nav style) keeps a fixed `min-height: 35px` at every scale level; the rule is appended unscaled after the scaled phone CSS. `KB.txt`, embedded KB, README and `testUiScale` match.
- **Bot mentions:** any visible `@bot` username mention opens the bot in Telegram. Chat bubbles and pills are skipped by the text decorator.
- **Patch 5 sitemap (approved and implemented):** new Bot group, unified page names, one MCP setup page (Bot AI tab is "Tool Calling"), one Contact entry (Inbox → Contact Settings), one DM tab (DM Rules), and clear Export / Import (JSON) labels. Internal setting keys, JSON `type` values, filenames and API routes did not change.
- **Patch 6:** deferred by the user's choice. Do not implement it.
- **Patch 7:** report first. Fix code or text only after the user chooses.
- **Patch 8:** check the current official Telegram Bot API docs first. List all call sites and wait for approval before coding.
- **Patch 9:** report and wait. Push and tag only after the user confirms.
- Do not commit the user's `980`→`1020` breakpoint edit or `AGENTS.md` unless asked.

## Open audit findings and known issues

- **Patch 7 (claims vs. reality): fixed.** All four partial claims are fixed in commits `5cba68f`, `33bb071`, `2b8eeb3`, `8be8c4b`.
  - Checked: `KB.txt` / embedded `NYXX_SUPPORT_KB` claims, all MCP tool catalog entries against `executeMcpTool` cases (categories, scopes, `require*` calls), and the 59 `<summary>` help sections. Field hints (151) and hint banners (70) were spot-checked only.
  - Works: 7 featured kinds count (17), 7 mini-games, 21 EN + 21 FA aliases, 15 group template options, anti-raid defaults (on, 10/min), temp message ≤25s, Business 7-day retention defaults, Inbox 3 tabs and Business 4 tabs, Flow limits (25 steps / 30 jumps / 5 visits, rating 2-10), 5 fallbacks cap, MCP 4 categories / 9 scopes, inline off for mod/broadcast/post/report/mcp, 116 MCP tools all have a matching execute case and matching category gate.
  - Fixed partials: main fallback picker now offers `custom` with a Base URL field; provider setup help lists OpenRouter and Custom; read-only `list_group_special_users` MCP tool added (read scope, groups); `get_command` description lists all returned fields.
  - Missing: none found in the checked claims.
- **Patch 8 (Markdown): implemented and committed in 5 phases (`c27f2ff`, `10e04bf`, `1fd7c65`, `5c54518`, `c745857`).** Approved rules: per-message `format` (`html` default / `markdown`); additive migration 48; rich text via `sendRichMessage`/`rich_message`; captions convert supported Markdown subset to sanitized Telegram HTML; unsupported syntax rejected on save; variables HTML-escaped; failed rich sends fall back to readable plain text without retry; Business stays HTML; format added to commands, featured replies, broadcast history; inline results use `input_message_content.rich_message`; preview supports Markdown.
  - **Still untested live:** see the live-test checklist below. Payload tests cover command send, inline command rich result, media caption, fallback, broadcast send/edit and HTML regression. Not payload-tested: media group/album captions, inline featured rich result, featured Markdown send in a chat, forward copy fallback with Markdown, command edit with Markdown, browser visual preview.
  - **Original call-site report (kept for reference):**
  - **Official docs check by user:** confirmed `sendRichMessage` (`rich_message`: one of `markdown`, `html`, `blocks`), `editMessageText` (one of `text` or `rich_message`), inline `InputRichMessageContent`, captions use `parse_mode` (HTML/MarkdownV2, 1024 chars after parsing), text 4096 / rich 32768 chars and 500 blocks, Rich Markdown is GFM-like and allows raw HTML with `||spoiler||`, web_app buttons private-chat only.
  - **Official docs check: NOT DONE.** Web search, page fetch and direct `curl` to `core.telegram.org` all failed in this session (network/tool unavailable). Before any coding, recheck: current `parse_mode` values (`HTML`, `MarkdownV2`, legacy `Markdown`), Rich Markdown support and which methods accept it, 4096 text / 1024 caption limits, escaping rules, inline result fields (`input_message_content.parse_mode` and caption `parse_mode`), edit methods, and `copyMessage`/`forwardMessage` (these do not take `parse_mode`).
  - **Current state:** all bot content is Telegram HTML (`parse_mode: 'HTML'` at 108 code spots). No message has a format selector. Helpers: `escapeTelegramHTML`, `sanitizeOwnerHtml`, `balanceTelegramHtml`, `htmlToPlain`, `htmlToLiteral`, `splitEscapedHtml`, `isHtmlParseError`. On HTML parse errors, most paths delete `parse_mode` and resend plain text.
  - **Data model:** no format/`parse_mode` column in `commands` (`31237`, migrations additive), `featured_replies`, `broadcast_history`, `dm_messages`, or auto-answer JSON. Adding a per-message format needs an additive migration and schema bump, plus UI, API, export/import and MCP `get_command` updates.
  - **Send call sites:**
    - `executeCommand()` (`55671`): command reply. Text via `sendRichText` (`55992`, `56087`, `56127`), media via `sendMultiMediaMessage` (`55991`, `56078`, `56110`). Flow steps and AI replies also call `sendRichText`.
    - `sendRichText()` (`46190`): shared text sender; splits at 4000 chars; HTML fallback. `sendMediaMessage()` (`46235`) and `sendMultiMediaMessage()` (`46350`): single media/caption, albums (`sendMediaGroup` caption `parse_mode` at `46390`), overflow captions via `sendRichText`. `sendGroupHtmlWithFallback()` (`38461`). `sendMessage()` (`46478`): generic HTML/plain helper.
    - `runAutoAnswers()` (`48046`) and `processTelegramUpdate` auto-replies/DM flows (`48100`, `49291`, `50356`). `handleExtendedFeaturedCommand()` (`53572`). Moderation built-ins (`50838`+). Games hub (`51952`+). `processAiReply()` (`56201`, streaming edit `56447`).
  - **Edit call sites:**
    - `performSingleChatEdit()` (`36394`): `editMessageText`/`editMessageMedia`/`editMessageCaption` with HTML (`36422`, `36461`).
    - `editChannelPost()` (`37622`): `37639`. `editBroadcastMessage()` (`38105`): `38182`-`38190`.
    - Callback edits: `handleExtendedFeaturedCallback()` (`54454`) at `54580`, `54760` (also `inline_message_id`); game callbacks (`51982`, `52021`, `52056`); group/channel/user approval callbacks (`49968`-`50032`, `50266`); pick result (`54531`).
  - **Inline call sites:** `handleInlineQueryUpdate()` (`51294`): command results (`51477`, `51493`), media captions (`51360`), featured/echo/AI/ID/pick results (`51477`-`51733`), and `applyInlineModeToInlineResult()` (`51280`) override caption/message_text with HTML. Inline callback edits use `parse_mode: 'HTML'`. Rich Markdown support in inline results is unverified.
  - **Broadcast call sites:** `handleBroadcast()` (`38009`) -> `broadcastToUser()` (`37979`) -> `sendRichText`/`sendMediaMessage`/`sendMultiMediaMessage`; text stored in `broadcast_history.message`. `editBroadcastMessage()` (`38105`) edits each recipient text/caption with HTML (`38182`-`38190`); album/type changes delete and resend.
  - **Forward call sites:** `forwardMessagesHandler()` (`57476`): forward mode uses `forwardMessage` (raw copy, no `parse_mode`); copy mode tries native `copyMessage`, then falls back to `sendRichText(...escapeTelegramHTML(text))` or `sendMultiMediaMessage` (`~57645`). Flow forwards at `55208`, `55310`; probe at `40686`. No formatting change reaches native forward/copy.
  - **Preview call sites:** client `renderTelegramHtmlPreview()` (`15317`) is used by `renderSingleChatBubbleHtml()` (`15584`) for Inbox, Broadcast history, chat previews and the Forward modal. It parses HTML only; Markdown preview needs a new renderer or converter. Command editor content field is at `7040` and hints Telegram HTML only.
  - **Docs/claims:** `KB.txt`, embedded KB, README, Command editor hint and AI system prompt currently say HTML only. Update them with any approved change.
- **Patch 9 (release) is done in the local release commit (v6.10.0), not pushed or tagged.**
  - `version.json` has `version: 6.10.0`, `released: 2026-12-30`, new notes and the current `worker.js` SHA-256; `installer.html` has the same hash.
  - `release_notes.txt` is overwritten for v6.10.0 with all items since `3b2358f`.
  - Upgrade 47→48 and auto-heal were tested with a temporary bun:sqlite script (removed): an old v6.9.0 DB kept its rows, migration 48 added `format` with default `html`, auto-heal re-added dropped `format` columns, and a fresh install is schema 48 with scale 9/8.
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

This runs `worker.js` with an in-memory D1 (`bun:sqlite`) and a fake Telegram API. All 9 suites must print `PASS`. The last lines should be:

```
PASS featured builder model: ...
PASS patch 4 shared UI: ...
PASS patch 5 navigation: ...
PASS UI scale: even 0-10 steps, phone 9 / PC 8 defaults, fixed 35px phone nav-label, runtime apply, D1 save/load and HTML injection, clamping
PASS MCP category gate: empty and partial category lists enforced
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

### Patch 8: Markdown (implemented, awaiting live test)

Status: implemented in commits `c27f2ff` (storage/helpers), `10e04bf` (send/edit), `1fd7c65` (inline/broadcast/forward/featured), `5c54518` (UI/preview/docs), `c745857` (payload tests). Schema is 48. No live Telegram test yet.

Live-test checklist:

1. Upgrade test: deploy on an existing database. Confirm migration 48 adds `format` to `commands`, `featured_replies`, `broadcast_history`; existing commands, featured commands and broadcasts still send as HTML.
2. Command text (Markdown): save `/testmd` with Format = Markdown and `**bold** *italic* ~~strike~~ ||spoiler||`, inline code, fenced code, `> quote`, `# heading`, `- list`, and `[link](https://example.com)`. Send `/testmd` in DM, group and channel. Confirm `sendRichMessage` succeeds and text renders as Rich Markdown. Check formatting is not shown as raw symbols.
3. Variables: add `{{args}}` to the Markdown command. Send `/testmd <b>raw</b> *x*` and `[click](https://evil.example)`. Confirm raw HTML is not parsed as HTML and the text is readable.
4. Media caption (Markdown): save a photo/video/album command with Format = Markdown and caption `**cap** ||secret|| [link](https://example.com)`. Confirm caption renders styled via HTML and is at most 1024 chars after parsing. Try raw HTML `<b>x</b>`, a Markdown image, and a table. Confirm Save rejects them with a clear error.
5. Edit: use an inline/command edit flow on a Markdown command. Confirm `editMessageText` uses `rich_message` only (no `text`), and editing to a new Markdown message succeeds. Check a Markdown caption edit keeps HTML caption formatting.
6. Inline: enable inline for a Markdown command and a Markdown featured command. Send `@bot <query>` and tap each result in DM and group. Confirm `InputRichMessageContent` renders and does not fail.
7. Broadcast: send a Markdown broadcast to one test user and a small test list. Confirm delivery, history stores `format = markdown`, and the Edit action uses `editMessageText` with `rich_message`. Send a Markdown broadcast with an album/photo caption; confirm HTML caption conversion. Edit a broadcast that changes type or photo; confirm resend uses Markdown correctly.
8. Forward/Copy: forward and copy a Markdown command/broadcast message to a test user/group/channel. Confirm copy mode uses the stored format and plain fallback works when rich send fails.
9. Fallback: force a rich send failure (for example a temporary invalid rich payload or mock 400). Confirm the bot sends readable plain text once, logs the failure, and does not send duplicates. Confirm no retry loop.
10. Business: send the same Markdown command in a Business chat. Confirm it stays HTML-only (no `sendRichMessage`).
11. UI/preview: open Command, Featured and Broadcast editors. Confirm the Format selector saves and reloads. Check the chat history preview renders bold, italic, strike, spoiler, code, quote, list and links, and that HTML messages look the same as before.
12. Docs: check the in-panel hints, support KB, README and MCP tool descriptions match the deployed behavior.

### Deferred: Command editor full page

For now the Command editor stays as the `#cmd-modal` dialog. Moving it to a full page with no stacked dialogs is a probable future plan; do not code it unless the user asks.

### Patch 9: release (done locally, awaiting push/tag confirmation)

Release commit for v6.10.0 covers review, syntax checks, tests, mock checks on desktop/phone in light/dark, VERSION bump (SCHEMA_VERSION stays 48), README/KB/hints/MCP descriptions, `release_notes.txt`, `version.json`, `installer.html` hash and the upgrade/heal test. Push and tag only after the user confirms.
