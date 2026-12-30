<div align="center">

<img src="https://cdn.jsdelivr.net/gh/Mahan07dev/Nyxx@main/logo.webp" width="120" alt="Nyxx Logo">

<h1>Nyxx</h1>

<p><b>A self-hosted Telegram bot builder for Cloudflare Workers — dashboard, Bot AI, and MCP server included.</b></p>

<p>
<a href="https://mahan07dev.github.io/Nyxx/installer">🚀 One-Click Installer</a> ·
<a href="https://github.com/Mahan07dev/Nyxx/releases">Releases</a> ·
<a href="https://t.me/nyxx_official_channel">Telegram</a>
</p>

<p>
<img src="https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white" alt="Cloudflare Workers">
<img src="https://img.shields.io/badge/Cloudflare-D1-F38020?logo=cloudflare&logoColor=white" alt="Cloudflare D1">
<img src="https://img.shields.io/badge/Telegram-Bot_API-26A5E4?logo=telegram&logoColor=white" alt="Telegram Bot API">
<img src="https://img.shields.io/badge/MCP-Model_Context_Protocol-black" alt="MCP">
<a href="LICENSE"><img src="https://img.shields.io/badge/License-Nyxx_License-blue" alt="Nyxx License"></a>
<a href="https://deepwiki.com/mahan07dev/Nyxx"><img src="https://img.shields.io/badge/Ask-DeepWiki-blue?logo=readthedocs" alt="Ask DeepWiki"></a>
</p>

</div>

<hr>

<h2>Quick Start</h2>

<p>The fastest way to install Nyxx is the automated installer — no CLI, no wrangler, no manual setup:</p>

<h3>👉 <a href="https://mahan07dev.github.io/Nyxx/installer">https://mahan07dev.github.io/Nyxx/installer</a></h3>

<p>The wizard creates the Worker, creates and binds the D1 database, uploads the latest code, registers the daily Cron Trigger (<code>0 3 * * *</code>) for Automatic cleanup, and gives you your dashboard URL. It also handles updates and deletion of existing panels.</p>

<hr>

<h2>Features</h2>

<h3>Bot engine</h3>
<ul>
  <li>Nested commands with folders and breadcrumbs</li>
  <li><b>Session-scoped nested navigation</b> — reply keyboard buttons and Back actions resolve against the user's active command chain, so multilingual folders (<code>/en</code> vs <code>/fa</code>) no longer cross-talk</li>
  <li><b>Multi-argument commands</b> — <code>/start</code>, <code>/start fa</code> and <code>/start fa game</code> can coexist; Nyxx resolves the longest match and passes trailing text into <code>{{args}}</code> / <code>{{arg1}}</code></li>
  <li><b>Edit current message</b> — per-command toggle with individual trigger checkboxes (<b>Inline button</b>, <b>Reply button</b>, <b>Typed /command</b>) to edit the bot's message in place, with automatic fallback when media types change</li>
  <li><b>Per-command passwords</b> — lock individual commands behind a password prompt with customizable Dismiss and automatic Back buttons</li>
  <li><b>Command Templates &amp; Batch Edit</b> — one-click starter packs (Edit-in-Place Menu, Proxy Seller Bot, Support FAQ Desk, Protected Digital Store) plus multi-select batch editing for access, edit-in-place, protect content, inline queries, and Force Join</li>
  <li><b>DM Auto-Answers &amp; Filters</b> — private-chat-only keyword, exact, regex, and multi-file Media Library auto-answers alongside slash commands</li>
  <li><b>Telegram Business (Chat Automation)</b> — connect your Telegram Business account (no Premium required) for Business inbox management (with a reversible Inbox pause switch), Allowed Users connection access control, edit/delete tracking, scheduled away messages, multi-file auto-answer rules, and Inherit/Custom AI auto-replies (Draft &amp; Approve or Auto-send)</li>
  <li><b>Custom Popup alert &amp; Toast buttons</b> — inline buttons can open native Telegram centered popup alerts or top toast banners with custom text and placeholders</li>
  <li>Custom auto-back controls — separate toggles and custom back-button labels for both reply keyboards and inline keyboards</li>
  <li><b>Proxy sharing &amp; testing</b> — share MTProto/SOCKS5 buttons and test live ping, IP, location, ISP, and TLS secret details with <code>PROXY:</code> / <code>PROXY_MSG:</code> callbacks or <code>{{proxy_info:...}}</code></li>
  <li>Nine reply types: text, photo, video, animation, voice, audio, document, round video, sticker</li>
  <li><b>Message format: HTML or Markdown</b> — per-message Format selector in the Command, Featured and Broadcast editors. Markdown text uses Telegram Rich Markdown (up to 32768 chars); Markdown media captions convert a supported subset (bold, italic, strikethrough, spoiler, inline code, fenced code, links, headings, quotes, lists) to sanitized Telegram HTML and stay within the 1024-char caption limit; unsupported syntax is rejected on save, user variables are escaped, failed rich sends fall back to readable plain text, and Business chats stay HTML only</li>
  <li><b>Multi-media attachments</b> — attach up to 10 compatible items per message via smart <code>sendMediaGroup</code> batching</li>
  <li><b>Media upload</b> through the dashboard (stored on Telegram via <code>file_id</code>) or direct URLs</li>
  <li><b>Command arguments</b> — <code>{{args}}</code>, <code>{{arg1}}</code>, <code>{{arg2}}</code>, … insert the user's input into replies (HTML-escaped)</li>
  <li>Inline and reply keyboards built visually with <b>full row &amp; layout control</b> — add buttons to specific rows, move them left/right/up/down, set <b>per-button colors</b> (blue / green / red), edit reply-keyboard actions inline, and configure <b>per-button visibility</b> (Everyone / Admins only / Admins + Moderators / <b>Group admins</b> / Specific users + allow/deny lists; hidden in DMs/reply keyboards and enforced on tap in shared groups/channels) with live preview; button text syntax uses <code>;;</code> or a newline for rows (saved <code>||</code> rows still parse), and invalid or disabled button syntax is rejected on save with the bad entries named (Web App buttons are omitted in groups and inline results with a save warning)</li>
  <li><b>Export / Import (JSON) — one button per section opens an Export / Copy / Import / Paste modal</b> — shared <code>nyxx</code> JSON envelope with validation, diff preview &amp; confirmation, and Media Library <code>file_id</code> checks across Command &amp; Message modals, Groups, Channels, Menus, Featured, Auto-Answers, Proxies, Games, Accounts, and <b>every single-instance settings section</b> (Bot AI, Business, Automatic cleanup, Contact, Force Join, Bot Profile, Permissions, Broadcast pacing, DM Filters/Auto-Answers, Memory policies, General &amp; UI, Custom Domain, Flood Protection, Log cleanup, Media Storage, Web App, MCP) — secrets are never exported and never blanked on import</li>
  <li><b>Scoped &amp; localized Telegram menus with "All" scope, Command Hiding &amp; Group Templates</b> — <b>Menu &amp; Featured</b> is split into <b>Menus</b> and <b>Featured Commands</b> sub-tabs. Manage separate command lists per scope (<b>All</b>, Default, DMs, Groups, Group admins) and language (All, Persian, English), toggle <b>Hide commands from users without permission</b> (ON by default, filtering scoped menus, inline queries, and buttons per user), configure <b>per-scope</b> and <b>per-menu-command</b> permission gates including <b>Group admins</b> (using Telegram group creator/admin status, kept separate from global Nyxx Admins/Mods), apply <b>Group template</b> presets with overwrite diff preview &amp; one-step Undo, save locally or sync to Telegram, copy between scopes, and browse in <b>Compact mode</b> (ON by default)</li>
  <li>Telegram menu commands and <b>17 featured command types</b> (DM, Buttons, Anonymous Box, Native Poll, Media Library Search, Live Proxy Tester, AI Transform, Temp Self-Destruct Message, Quick Group Moderation, User Inspector, Chat Broadcast, Channel Post, MCP Agent, Group Report, ID Card, Random Picker, and Suggestion Box) — each with per-command <b>Allowed &amp; Disallowed user IDs</b>; <b>Buttons</b> featured commands have a visual builder beside the text syntax (rows, types, colors, per-button visibility, preview) and keep existing text losslessly</li>
  <li>Featured Buttons commands and inline <code>buttons</code> queries support every button type (URL, copy text, command/callback, popup alert, toast; Web App buttons only in private chats, omitted in groups and inline results without URL fallback), <code>[blue]</code> / <code>[green]</code> / <code>[red]</code> label prefixes, default button color, and row breaks with <code>;;</code> or a newline (<code>||</code> is still parsed for saved data; Telegram spoilers remove it, so chat replies with an error suggesting <code>;;</code>). The Featured Buttons editor has a Visual builder (rows, types, colors, per-button visibility, live preview) and a Text syntax mode; it loads existing text losslessly, saves canonical <code>;;</code> text, and stores the builder rows and visibility in <code>buttons_json</code> with text fallback. Sending the command alone sends the saved message with its buttons and hides buttons the user cannot see; taps on restricted buttons are blocked. The copy/webapp switches are enforced, invalid or disabled button syntax blocks Save with the bad entries named, and <code>web_app</code> entries return save warnings.</li>
  <li>Granular access control: per-command access levels (everyone, specific users, moderator+, admin), <b>allowed &amp; disallowed user IDs</b>, <b>chat-type gates</b> (multi-select Private DM / Group / Supergroup / Channel) &amp; <b>exact chat IDs / <code>@usernames</code></b>, expiry dates, plus <b>per-message inline button batch restrictions</b></li>
  <li><b>Inline query support (<code>@bot</code>)</b> — toggle inline search per command, per featured command, per mini-game and globally in Permissions (requires <code>/setinline</code> in <code>@BotFather</code>). Optional inline settings stay collapsed until clicked and include a project-style <b>Who can see it</b> scope (Everyone / Specific users / Moderator+ / Group admins / Admin only), allowed and disallowed user IDs, and allowed chat types (empty = everywhere). Results appear in every chat type by default and follow the item's inline scope, not the Telegram menu scope or command chat gates. Suggestion Box vote buttons work on inline-sent cards too, with separate counts per chat.</li>
  <li><b>Protect content</b> — prevent forwarding and saving on commands, DMs, group announcements and broadcasts</li>
  <li><b>Locked Start menu button</b> — published to Telegram on setup and protected against accidental deletion with a click-countdown guard</li>
  <li><b>Interactive Flows</b> — a Flow tab in the command editor collects user input step by step (text, numbers, choices, media) and branches on it with conditions and actions.</li>
</ul>

<h3>Mini-games</h3>
<ul>
  <li><b>7 built-in games</b> — Neon Snake, Corsairs, Brick Breaker, Sky Dash, Neon Blocks, Minesweeper, and Cyber Runner, launchable by URL, inline query, or bot buttons</li>
  <li><b>Sound effects &amp; Tap-to-Play</b> — built-in Web Audio API retro synth sounds with a mute toggle, plus a Tap-to-Play overlay so games never auto-start</li>
  <li><b>3-row Telegram game card &amp; Top 10 leaderboards</b> — Launch, My Score (personal best, chat rank &amp; plays), and Top 10 chat leaderboard, plus cooldown-limited personal-best announcements</li>
  <li><b>Granular controls</b> — per-game enable switch, inline query toggle, access level, Allowed/Disallowed user IDs, and chat-type / exact-chat gates</li>
  <li><b>Games domain &amp; access gate</b> — a master switch for the <code>/games</code> web domain plus an <b>Allow direct browser access</b> toggle. Both are <b>OFF</b> by default, so <code>/games</code> opens only through signed links from the Telegram bot (or for a signed-in dashboard admin)</li>
  <li><b>Gates enforced everywhere</b> — per-game access levels, user lists and chat gates apply in the Telegram game hub, <code>/games</code>, score submission, and leaderboards; <code>/games</code> only lists the games a user may play, and fully blocked users are denied</li>
</ul>

<h3>Channels &amp; media library</h3>
<ul>
  <li><b>Channels tab</b> — auto-discovers channels when the bot is promoted or receives posts; manual connect via <code>@username</code> or <code>-100…</code> ID</li>
  <li><b>Channel post composer &amp; history</b> — rich HTML posts, multi-media albums, inline buttons, silent posts, <code>protect_content</code> posts, plus edit / pin / delete from the dashboard</li>
  <li><b>Channel automation</b> — <b>Parse HTML in new channel posts</b>, auto-signature footer, auto-attach inline buttons, auto-capture media into the library, auto-pin new posts, one-click use as media storage channel</li>
  <li><b>Infinite Telegram archiving</b> — use a channel, group (with one-click <b>Use as Media Storage</b>), or your own DM as storage; the "delete after upload" switch defaults to OFF so files stay archived</li>
  <li><b>Reindex storage chat</b> — scan and import existing media from your storage channel, group, or supergroup with range selection, duplicate skipping, and live progress tracking</li>
  <li><b>2 GB auto-capture</b> — post media (up to 2 GB) into the storage chat or send it to the bot as an admin and Nyxx records the <code>file_id</code>, filename, size and caption, bypassing the 45 MB Bot API upload limit</li>
  <li><b>Access control &amp; expiry</b> — restrict commands and linked media to specific users, or set <code>expires_at</code>; admins always retain access</li>
  <li><b>Modern library UI</b> — list, grid and detailed views, lazy loading, bulk actions (validate, <b>Delete invalid</b>, grant / revoke access, set expiry, delete)</li>
</ul>

<h3>Force Join &amp; Proxies</h3>
<ul>
  <li><b>Force Join tab</b> — require users to join selected channels or groups globally (Commands, AI, Featured commands, Inline callbacks) or per command, with custom warning messages, invite buttons, and a live <b>Check</b> button</li>
  <li><b>Proxies tab</b> — built for proxy publishers &amp; sellers: <b>Compact UI</b> (ON by default) &amp; card view, <b>Bulk Paste</b> with live line validation &amp; deduplication, enable/disable stock toggle, tags/plans, expiry dates, multi-format copy (<code>t.me</code>, <code>tg://</code>, <code>host:port</code>) &amp; <code>.txt</code> export, <b>Prune offline</b>, one-step <b>Undo</b> on delete, and bulk command publishing</li>
</ul>

<h3>Users &amp; groups</h3>
<ul>
  <li>User management with roles (user / moderator / admin) and manual <b>Add a user</b> / <b>Connect a group</b> tools</li>
  <li>Block users entirely or only from the AI</li>
  <li><b>Upgraded chat previews &amp; Message Forwarding</b> — shared chat renderer with Telegram HTML and Markdown formatting, media albums/lightbox, button grids, edit history, and a <b>Forward</b> action on every bubble to forward (with attribution) or copy (no attribution, with <code>file_id</code>/text fallback) to multiple users, groups, and channels, optionally saving to target chat history. Messages with buttons default to Copy and keep their buttons; unreachable or inactive targets cannot be selected</li>
  <li>Per-user direct messages (send / edit / delete with full media) and AI memory (view / edit / delete)</li>
  <li><b>Contact inbox</b> — collects messages from DM featured commands, with topbar &amp; sidebar unread indicators, per-message read tracking, 3-button admin DM notifications (Reply / Dismiss / Mark as seen), search, and stats</li>
  <li><b>Web Push notifications</b> — VAPID-authenticated push alerts delivered even when the dashboard is closed, with subscribe/unsubscribe, optional message-preview toggle, a test button, and the Nyxx icon on every notification</li>
  <li><b>Contact automation</b> — admin notifications, auto-reply, away mode, and per-user rate limits</li>
  <li><b>Group subtypes</b> — detects regular groups, supergroups, <b>Forums</b> (replies stay inside active topics via <code>message_thread_id</code>), <b>Comments / Discussion</b> (auto-comment on new channel posts &amp; exempt linked forwards), and <b>Direct Messages Groups</b> (admin alerts &amp; auto-reply)</li>
  <li><b>Group Access Policy</b> — control who can add your bot to groups (<b>Require Approval</b> by default on fresh installs, Open, or Admins Only) with instant DM Approve / Leave buttons</li>
  <li><b>Group management suite</b> — 30+ media &amp; content locks, welcome/goodbye with optional auto-delete, private-sendable rules, captcha, warn system with auto-action, slow mode, scheduled night mode, anti-raid, new-member probation &amp; forced add, reputation (<code>+</code> / <code>-</code> / <code>منفی</code> &amp; <code>/top</code>), 38 English &amp; Persian word moderation aliases + a live <code>/aliases</code> list command plus an optional switch (off by default) that adds enabled aliases to the group's Telegram menu, link/forward/word-blacklist/multi-file auto-answer filters, max message length, anti-bot, and service-message cleanup</li>
  <li><b>Group templates &amp; chat</b> — apply a <b>Recommended template</b> modal with 15 toggleable sections and live current-vs-template preview, save any group's configuration as a starter template for new groups, copy settings between groups, apply to all groups, and send/edit/delete announcements from the Group Chat tab</li>
  <li><b>Anti-flood escalation (per-group &amp; global)</b> — Global Flood Protection defaults to ON (<code>30/min</code>, admins/moderators exempt) on fresh installs, with per-group <code>inherit</code>, <code>on</code>, or <code>off</code> and mute/cooldown → kick → ban escalation</li>
  <li><b>DM Filters &amp; Rules</b> — standalone private-chat blacklist, link filter, max length, slow mode, and <code>/rules</code> in Settings</li>
  <li>Per-group &amp; global permission overrides (plus Global Bot Access Gate) for commands, featured commands, AI, callbacks, rules, and MCP — each with multi-line <b>Allowed &amp; Disallowed user IDs</b></li>
  <li>Broadcast with visual <b>Audience Builder</b> (base audience pills + include/exclude IDs + custom picker), any media type, keyboards, delivery pacing, and newest-first history</li>
  <li>Automatic unreachable-user detection when Telegram reports blocked / deactivated users</li>
</ul>

<h3>Bot AI</h3>
<ul>
  <li>7 providers: OpenAI, Gemini, DeepSeek, Groq, OpenRouter, Ollama, Custom</li>
  <li>Primary + up to 5 fallback providers</li>
  <li>Streaming replies, strict mode, RTL support, knowledge bases</li>
  <li>Conversation memory (message-count and character-bounded), per-user and global rate limits (global cap defaults to <code>30/min</code> on fresh installs)</li>
  <li><b>Memory &amp; D1</b> — one place to manage everything the bot stores: private and group AI memory limits, <b>Save Business AI memory</b> toggle, direct-message save policy, <b>Save user list</b> toggle (stops automatic user-list saving; DM approval users are still saved), <b>Save group member activity</b> toggle, D1 storage breakdown, per-part clear actions (private AI, group AI, all AI, direct messages, Business AI, group member index, everything), auto-remove rules (policy and auto-remove changes save automatically), and memory JSON export/import</li>
  <li><b>Faster replies</b> — the typing indicator and AI memory writes run in the background, independent D1 reads run together, rate-limit updates use one query, and history trimming runs as a single delete</li>
  <li>Playground, suggested questions, and MCP tool integration</li>
  <li><b>Parallel MCP tool execution</b> — multiple tool calls in a single round-trip</li>
</ul>

<h3>MCP server</h3>
<ul>
  <li>Full JSON-RPC 2.0 server at <code>/mcp</code> (Streamable HTTP)</li>
  <li><b>90+ tools</b> across four action categories (<code>read</code> / <code>write</code> / <code>outbound</code> / <code>dangerous</code>) and <b>9 feature scopes</b> (Overview &amp; Profile, Commands &amp; DM Rules, Users &amp; Permissions, Groups/Channels/Force Join, Telegram Business, Media/Proxies/Games/WebApp, Contact &amp; Inbox, AI &amp; Memory, System &amp; Automatic cleanup) with live tool counts and per-scope previews</li>
  <li><b>Lite Mode:</b> compacts tool schemas, trims history, and exposes only core tools (~16 max, ~80% fewer tokens) for weak or 4k–8k context AI models</li>
  <li><b>Read:</b> stats, users, DMs, reachability, commands, featured commands, scoped menus, AI settings, groups, group settings/memory/reputation/strikes/special users, channels, Telegram Business overview/inbox/chat, media library, proxies, mini-games, permissions, Force Join, Contact/Inbox, DM filters/auto-answers, logs, broadcasts, schema health, WebApp files</li>
  <li><b>Write:</b> commands (all nine reply types, media bundles, chat gates), featured commands, scoped menus (save / sync / reset), AI settings, system settings, bot profile &amp; WebApp files, group &amp; channel settings, Business config/profile/mark-read, user / channel approvals, media validation, roles, blocks, proxies, mini-games, permissions, Force Join, retention &amp; schema auto-heal</li>
  <li><b>Outbound:</b> send DM, broadcast, group message, channel post, Business reply &amp; approved Business AI drafts</li>
  <li><b>Dangerous:</b> delete user/unreachable users, clear AI/DM/inbox/log/group memory, leave/remove groups or channels, delete Business messages, purge Business logs, delete media, run cleanup — all require <code>confirm: true</code> and are off by default</li>
  <li>Bearer-token auth with hashed tokens, session memory, and rate limiting</li>
  <li>Multi-mode chat UI at <code>/chat</code> — switch between <b>Nyxx built-in support</b>, <b>Your Bot's AI</b>, and <b>MCP</b> right from the composer (also reachable via the <b>Nyxx AI support</b> button)</li>
  <li>Works with Claude Desktop, Cursor, Cline, and any MCP-compatible client</li>
</ul>

<h3>Dashboard</h3>
<ul>
  <li>Responsive UI, light &amp; dark themes, mobile friendly. Page headers show one primary action plus a <b>More</b> menu for secondary and destructive actions; dialogs share one labelled header, trap Tab focus, close on Escape and return focus to the trigger; tabs support roles and arrow keys; forms either auto-save or use a sticky save bar, never both. Controls and spacing use a compact scale on desktop and phones; <b>Settings → General &amp; UI → Interface scale</b> controls the live phone and PC sizes, saved in the D1 database as <code>phone_ui_scale</code> and <code>pc_ui_scale</code> (<code>PHONE_UI_SCALE</code> and <code>PC_UI_SCALE</code> at the top of <code>worker.js</code> are the defaults), from 0 (smallest) to 10 (largest), with even steps of about 6% per level (defaults: 8 for PC, 9 for phones); levels 0-1 stack wide grids; on phones status pills show icons only, the WebGL orb is hidden, and controls keep a min-height and min-width of 35px or less (sidebar group labels stay a fixed 35px, and no scaled phone value grows past 35px); wide tabbars show fading edge arrows on PC and phones with smooth scroll, keyboard, swipe, drag and wheel support, and hidden arrows take no space; every <code>@bot</code> username mention opens the bot in Telegram</li>
  <li><b>Custom Domain manager</b> — attach your own Cloudflare domain (1-click via OAuth/API token or manual fallback), verify live HTTPS/D1 reachability, set your primary panel URL redirect with a <code>?fallback=1</code> escape hatch, and sync your Telegram webhook</li>
  <li><b>Lightweight WebGL visual layer</b> — subtle ambient topographic dot-grid shader, activity pulse ripples, topbar status orb (Idle/Busy/Error), and login/loading perspective shader (30fps-capped, auto-disabled on mobile, low-core CPUs, reduced motion, or non-WebGL browsers)</li>
  <li><b>Clean, cohesive navigation</b> — <b>Inbox</b> (Messages, Contact Settings, Push Alerts), <b>Commands</b> (Slash Commands, DM Rules), <b>Community</b>, <b>Content</b> (including Web App Host), <b>AI &amp; Data</b> (Bot AI with its Tool Calling tab, MCP Tools, Memory &amp; D1), <b>Bot</b> (Bot Profile, Permissions, Settings), and <b>System</b> (Backup, Automatic cleanup, Activity Log, Trace, Update). Nav, headings and topbar titles use the same names</li>
  <li><b>Navigation style presets</b> — switch live between visual styles (Classic, Modern Pills, Frosted Glass, Compact) and structures (Top Bar default with category dropdowns, Grouped, Flat List). On narrow PC widths the Top Bar compacts first (logo only, icon-only Nyxx Support button) and moves trailing groups into a <b>More</b> dropdown menu instead of overflowing</li>
  <li><b>Unified bulk progress modals</b> — live item counts, progress bars, and cancellation across reachability checks, deleting unreachable users, media validation/bulk edits, storage reindexing, and multi-wave broadcasts</li>
  <li><b>Safe &amp; privacy-first fresh-install defaults</b> — on fresh D1 setups, Automatic cleanup is <b>ON</b> (with a <code>0 3 * * *</code> Cron Trigger provisioned by the installer), Group Access Policy is <b>Require Approval</b>, Global Flood Protection is <b>ON</b> (<code>30/min</code>, admins/moderators exempt), AI Global Rate Limit is <code>30/min</code>, and memory/DM-saving options (<code>ai_memory</code>, <code>ai_group_memory</code>, <code>mcp_memory_limit</code>, <code>dm_save_private</code>, <code>dm_save_featured</code>) default to <b>OFF</b>, while user-list and member-index saving (<code>save_user_list</code>, <code>save_group_members</code>, <code>save_business_memory</code>) default to <b>ON</b> and can be turned off in Memory &amp; D1. The Mini-Games domain, direct browser access, and all 7 games also start <b>disabled</b></li>
  <li><b>Overview Getting Started checklist</b> — guides initial setup including connecting the bot token, adding an admin as bot owner, creating a command, and adding the bot to a group</li>
  <li><b>Searchable command combobox</b> — parent-folder and button-command pickers filter large command sets live and accept custom commands or argument variants</li>
  <li>Live status indicators and toast notifications, with errors surfaced as toasts above modals instead of inline boxes</li>
  <li><b>Encrypted Backup &amp; Restore</b> — full or selective snapshots with optional <b>AES-256-GCM passphrase encryption</b> for AI &amp; Business AI keys and sensitive secrets, covering commands, media library, groups, channels, Telegram Business data, proxies, game scores, and community records</li>
  <li><b>Installable PWA</b> — dynamic <code>manifest.webmanifest</code> driven by the worker version with circular <code>any</code> &amp; <code>maskable</code> SVG icons and origin-isolated caches</li>
  <li><b>D1 Storage Breakdown</b> — live database size and per-table row counts inside the Memory tab</li>
  <li>Scheduled cleanup via Cloudflare Cron (provisioned automatically by the installer)</li>
  <li>Activity log with auto-delete and search</li>
  <li><b>Schema health</b> — dry-run drift report and one-click auto-heal (tables, columns, indexes, settings, backfills, and safe cleanup of expired / orphaned rows)</li>
  <li><b>Webhook diagnostics</b> — Telegram API latency, registered URL, pending updates, last error</li>
  <li><b>Media storage</b> setting for upload hosting</li>
  <li><b>Bot Profile</b> — live avatar preview, capability badges, DM Menu Button (Commands / Default / Web App — Telegram supports the chat menu button only in private DMs), and Suggested Default Admin Rights for Groups &amp; Channels</li>
  <li><b>Web App Host</b> — a built-in multi-page Mini App host at <code>/app/*</code> with a FileZilla-style <b>Site Explorer</b> (folder tree, file sizes, per-file URL copy), code editor with Telegram SDK / theme / MainButton snippets, live mobile &amp; desktop preview, starter templates, and JSON import/export. <b>Save &amp; Publish /app</b> is in the sticky save bar; <b>Open Live</b> is the header primary action</li>
  <li><b>Browser &amp; Recovery tools</b> — reset Service Workers, clear caches/localStorage, and test connectivity directly from Settings or the pre-login screen (no password required)</li>
  <li><b>Username + password login &amp; Accounts manager</b> — create tab-restricted accounts and rename accounts without resetting passwords</li>
  <li><b>Safe concurrent editing</b> — version-checked saves detect conflicts instead of silently overwriting concurrent edits</li>
  <li><b>Full System Language support (English &amp; Farsi)</b> — a global language plus <b>14 per-section</b> and per-group/per-channel English/فارسی overrides covering core &amp; welcome, commands, featured commands, contact, moderation, captcha, reputation, flood protection, Force Join, mini-games, media, proxies, AI prompts, and MCP prompts</li>
  <li><b>Flexible Automatic cleanup &amp; storage sync</b> — enabled by default on fresh installs, every cleanup option in <b>System → Automatic cleanup</b> is optional (<code>0</code> = keep forever), includes mini-game leaderboard scores, and stays synced with Memory and Activity Log</li>
  <li>In-dashboard updates with automatic webhook secret rotation, 15s propagation lock timer, and automatic cache/SW refresh</li>
  <li>Factory reset</li>
</ul>

<hr>

<h2>Installation</h2>

<h3>1. Automated (recommended)</h3>
<p>Use the installer: <a href="https://mahan07dev.github.io/Nyxx/installer">https://mahan07dev.github.io/Nyxx/installer</a></p>

<h3>2. Manual with wrangler</h3>

<pre><code># wrangler.toml
name = "nyxx"
main = "worker.js"
compatibility_date = "2026-08-16"

[[d1_databases]]
binding = "DB"
database_name = "nyxx"
database_id = "&lt;your-d1-database-id&gt;"
</code></pre>

<pre><code>npx wrangler deploy
</code></pre>

<p>Open the worker URL and complete the setup wizard. The database schema is created automatically on first run.</p>

<h3>3. Manual with your own proxy</h3>
<p>Deploy <code>proxy.js</code> to a Cloudflare Worker, update the proxy URL inside <code>installer.html</code>, and use the installer as normal. This removes any dependency on the hosted proxy.</p>
<p>To also self-host the <b>Connect Cloudflare</b> OAuth relay, bind a D1 database as <code>DB</code>, create your own Cloudflare OAuth client, and point <code>RELAY_BASE</code> in <code>worker.js</code> (or the <code>RELAY_BASE</code> variable) at your proxy. Full steps are in <a href="SECURITY.md">SECURITY.md</a>.</p>

<hr>

<h2>Updating</h2>

<p>Open the <b>Update</b> tab in your dashboard. Nyxx will:</p>
<ol>
  <li>Check <code>version.json</code> for the latest release</li>
  <li>Validate your Cloudflare credentials (OAuth or API token)</li>
  <li>Download and validate the new <code>worker.js</code></li>
  <li>Deploy it and rotate the webhook secret automatically</li>
</ol>

<p>Your bot token, D1 data, and configuration stay intact. You can also force-redeploy the current version if a deployment feels broken.</p>

<blockquote>
<p><b>Upgrading from a version before 4.9.4?</b> The <b>Connect Cloudflare</b> button in the dashboard stops working until the worker is updated, because the OAuth relay no longer uses a shared secret. Update once through the installer (OAuth or API token); everything else keeps working in the meantime.</p>
<p><b>Upgrading to 4.9.6?</b> The schema moves to version <b>22</b> (adds the <code>channels</code> table plus <code>media_items_json</code>, <code>protect_content</code>, <code>auto_back</code> and <code>back_label</code> columns through non-destructive migrations). If you self-host <code>proxy.js</code>, redeploy it and make sure your Cloudflare OAuth client allows the <b>refresh token</b> grant so automatic token refresh works.</p>
<p><b>Upgrading to 4.9.7?</b> The schema moves to version <b>23</b> (adds <code>edit_message</code>, <code>inline_auto_back</code>, <code>inline_back_label</code> on <code>commands</code> and <code>contact_msg_id</code> on <code>contact_pending_reply</code> via non-destructive migrations).</p>
<p><b>Upgrading to 4.9.8?</b> The schema moves to version <b>24</b> (adds <code>last_msg_id</code>, <code>last_chat_id</code>, <code>last_msg_kind</code> on <code>sessions</code> for cross inline/reply message editing).</p>
<p><b>Upgrading to 4.9.9?</b> The schema moves to version <b>25</b> (adds <code>proxies</code> and <code>inline_acl</code> tables plus command passwords, edit triggers, disallowed users, and Force Join overrides via non-destructive migrations).</p>
<p><b>Upgrading to 5.0.0?</b> The schema moves to version <b>26</b> (adds <code>chat_subtype</code> and <code>linked_chat_id</code> on <code>groups</code>, <code>muted_until</code> on <code>group_strikes</code>, and <code>global_antiflood_*</code> defaults via non-destructive migrations).</p>
<p><b>Upgrading to 5.0.2?</b> The schema moves to version <b>27</b> (adds <code>allowed_users</code>, <code>disallowed_users</code>, and <code>extra_config</code> on <code>featured_replies</code> via non-destructive migrations).</p>
<p><b>Upgrading to 5.0.3?</b> No database migration is required. Browser notifications are optional and configured per browser in the new <b>Notifications</b> tab.</p>
<p><b>Upgrading to 5.3.0?</b> The schema moves to version <b>29</b> (adds <code>allowed_chat_types</code>, <code>allowed_chat_ids</code>, and <code>inline_enabled</code> on <code>commands</code> and <code>featured_replies</code> via non-destructive migrations). To use inline queries, enable <code>/setinline</code> in <code>@BotFather</code>.</p>
<p><b>Upgrading to 6.0.0?</b> The schema moves to version <b>37</b> (adds the Mini-Games domain gate and migrates your saved Mini-Games settings). Installs that already had a game enabled keep the <code>/games</code> domain ON; direct browser access stays OFF, so <code>/games</code> links must come from the bot. Installs that never saved Mini-Games settings now start with every game disabled. Group &amp; Channel chat menu buttons are removed from <b>Bot Profile</b> (Telegram only supports the DM button) — use <b>Menu &amp; Featured → Menus</b> for group and admin command lists. After updating, hard-refresh once so the new service worker takes over.</p>
<p><b>Upgrading to 6.1.0?</b> The schema moves to version <b>38</b> (seeds the new Custom Domain settings via a non-destructive migration). Adds <b>Settings → Custom Domain</b>, reorganizes Inbox/Contact/Notifications and DM Filters into cleaner parent/child tabs, fixes WebGL premultiplied-alpha rendering, and bumps the service worker cache to <code>r39</code>. If you want 1-click Custom Domain attachment via Cloudflare OAuth, make sure your OAuth client includes <code>Workers Routes:Edit</code> and <code>Zone:Read</code> (or use an API token / manual setup).</p>
<p><b>Upgrading to 6.2.0?</b> The schema moves to version <b>40</b> (adds Telegram Business tables, <code>ai_messages.namespace</code>, and MCP <code>mcp_scopes</code>/<code>mcp_lite_mode</code> settings via non-destructive migrations, plus automatic <code>setWebhook</code> re-registration for Business updates). Upgrades DM and Group auto-answer rules with multi-file Media Library attachments (existing single-file rules stay compatible) and adds <b>Messaging → Business</b> with 7-day default retention and a separate <code>business</code> memory namespace. Service Worker cache bumps to <code>r40</code>.</p>
<p><b>Upgrading to 6.3.0?</b> The schema moves to version <b>42</b> (adds <code>inline_acl.buttons_acl_json</code>, <code>menu_command_scopes.access_level</code>/<code>allowed_users</code>/<code>disallowed_users</code>, plus <code>biz_inbox_enabled</code>, <code>biz_connect_access</code>, and <code>biz_connect_allowed_users</code> settings via non-destructive migrations). Existing Business connections, buttons, and menu scopes continue working with default settings. Service Worker cache bumps to <code>v6.3.0-r44</code>.</p>
<p><b>Upgrading to 6.4.0?</b> No database migration beyond schema 42 is required. Adds the prepended <b>All</b> menu scope per language, mobile-polished chat bubbles &amp; action buttons, black PWA theme &amp; origin-isolated installed Web Apps (multiple Nyxx panels installed on the same phone stay independent), and a dedicated <b>JSON</b> tab inside Command and Message modals. Service Worker cache bumps to <code>v6.4.0-r45</code> (origin-isolated).</p>
<p><b>Upgrading to 6.5.0?</b> The schema moves to version <b>46</b> (adds <code>enabled</code>, <code>expires_at</code>, undo snapshots, and default settings keys via non-destructive migrations). Adds <b>Hide commands from users without permission</b> and the <b>Group admins</b> gate across commands/menus/buttons/games, <b>Menu &amp; Featured</b> group templates with diff preview &amp; Undo, <b>Recommended Group Template</b> per-section toggles, the <b>Proxies</b> overhaul with Compact UI, circular PWA icons synced to the worker version, and <b>Copy / Paste / Export / Import JSON</b> across every single-instance settings section. Service Worker cache bumps to <code>v6.5.0</code> (origin-isolated).</p>
<p><b>Upgrading to 6.10.0?</b> The schema moves to version <b>48</b> (adds <code>format</code> defaulting to <code>'html'</code> on <code>commands</code>, <code>featured_replies</code> and <code>broadcast_history</code> via non-destructive migrations). Existing commands, featured commands and broadcasts keep sending as HTML. Adds per-message <b>HTML / Markdown</b> format with Telegram Rich Markdown, the visual <b>Featured Buttons</b> builder, keyboard builder polish, the mode-neutral <b>Forward</b> modal, unified dashboard UI components (one primary header action plus a More menu, labelled dialogs that trap Tab focus, consistent save models, unified navigation names), the compact panel UI with icon-only phone pills and <b>@bot</b> links, <b>Settings → General &amp; UI → Interface scale</b> for PC and phone saved in D1 (0-10 with even ~6% steps, fresh defaults 8 PC / 9 phone), smoother tabbar arrows, and a top bar that compacts and moves trailing groups into a <b>More</b> menu down to the 768px breakpoint. Upgrading keeps your saved scale values. Service Worker cache follows <code>v6.10.0</code>.</p>
<p><b>Upgrading to 6.9.0?</b> No database migration: the schema stays at <b>47</b>. Adds the <b>System → Trace</b> dry-run simulator with decision traces, in-memory chat rendering of bot replies (media placeholders and clickable inline buttons that simulate <code>callback_query</code>), per-bubble trace timelines and <b>Copy trace JSON</b>. Trace steps are instrumented across the webhook pipeline without changing behavior; pure-logic steps report <code>null</code> ms and show a dash, while D1, Telegram and fetch steps report measured ms. Sub-admins can be granted the new <b>Trace Simulator</b> area. The <b>Memory &amp; D1</b> tab is a full memory hub with toggles for each saving part (AI private/group memory, Business AI memory, user list, group member activity, direct messages), per-part clear buttons and memory JSON policies. Bot replies are faster: memory writes and the typing indicator run in the background, independent D1 reads run together, rate-limit updates use one query, and trimming uses one delete statement. No new settings need migration (defaults are inserted automatically). Service Worker cache follows <code>v6.9.0</code>.</p>
<p><b>Upgrading to 6.8.1?</b> No database migration: the schema stays at <b>47</b>. This maintenance release optimizes D1 settings reads and caching: adds batched <code>getSettingsMany()</code> lookups, restricts <code>settingsCache</code> to small hot config keys via <code>HOT_SETTING_KEYS</code>, avoids unnecessary <code>epoch:settings</code> invalidations on ephemeral/blob/AI writes, raises epoch polling from <code>100ms</code> to <code>1000ms</code>, includes the <code>ai</code> epoch in the Overview ETag, and fixes missing cache-epoch bumps on user/channel/inactive-user deletes.</p>
<p><b>Upgrading to 6.8.0?</b> No database migration: the schema stays at <b>47</b>. This release fixes inline query visibility and scopes: inline results now use the item's own inline scope (everyone, specific users, moderator+, group admins, admin only) with allowed/disallowed user IDs and optional allowed chat types, and no longer get filtered by Telegram menu scopes or command chat gates. The optional inline settings stay collapsed until clicked, the "Who can see it" control matches the other permission scopes in the project, mini-game inline customization is saved again, and Suggestion Box voting works on inline-sent cards in DMs, groups and channels. Service Worker cache follows <code>v6.8.0</code>.</p>
<p><b>Upgrading to 6.6.0?</b> The schema moves to version <b>47</b> (adds <code>commands.flow_json</code>, <code>sessions.flow_state</code>, the <code>featured_votes</code> table, and a retention setting via non-destructive migrations). Adds the <b>Flow</b> tab, the single <b>JSON</b> button per section, the live <code>/aliases</code> command with optional menu sync, and four new featured command types. Service Worker cache bumps to <code>v6.6.0</code>.</p>
</blockquote>

<p>If the dashboard ever shows <b>"Database schema is out of date"</b> after an update, open <b>Settings → Schema health → Run auto-heal</b> — it fixes missing tables, columns, indexes and settings without touching live data.</p>

<hr>

<h2>Media storage</h2>

<p>Media uploaded through the dashboard is stored on Telegram and referenced by <code>file_id</code>. Storage is configured inside the <b>Media Library</b> tab:</p>

<ol>
  <li>Start a chat with your bot (or use any group the bot is in)</li>
  <li>Open <b>Media Library</b> and choose a channel, group, or your own private DM as the storage chat</li>
  <li>The bot verifies permissions and either uploads directly (up to 45 MB through the dashboard) or indexes media posted to the storage chat (up to 2 GB)</li>
</ol>

<p>Files are kept by default — the bot posts them to the storage chat, records the <code>file_id</code>, and leaves them archived. Direct URLs still work everywhere; the storage option is only for files that don't already have a stable public URL.</p>

<hr>

<h2>Security</h2>

<ul>
  <li>API tokens stay in your browser during install and are forwarded to Cloudflare's API through the CORS proxy (hosted default or your own). The proxy never stores them</li>
  <li><b>In-dashboard updater</b> stores the Cloudflare token / OAuth session in your own D1 database, never on a third-party server</li>
  <li><b>OAuth refresh</b> — the relay requests <code>offline_access</code> by default (with automatic fallback) and exposes <code>POST /oauth/refresh</code>; expired tokens refresh automatically and the UI reports the real connection state</li>
  <li>PBKDF2 password hashing (SHA-256, 100k iterations)</li>
  <li>Webhook secret tokens, rotated automatically on updates</li>
  <li><b>CSRF protection</b> — every mutating API request requires a session-bound token (<code>X-Nyxx-CSRF</code>)</li>
  <li><b>Distributed session invalidation</b> — changing the admin password signs out every browser on every worker isolate immediately</li>
  <li>HttpOnly, SameSite session cookies</li>
  <li>MCP bearer tokens hashed in D1, shown only once</li>
  <li>CORS proxy hardened against SSRF (allow-list + DNS-over-HTTPS resolution), no upstream redirects or cookies, sandboxed responses, optional rate limiting</li>
  <li><b>OAuth relay with no shared secret</b> — each login is bound to the worker that started it (PKCE-style verifier), requires a confirmation click naming the receiving host, and uses single-use, short-lived (≤ 5 min) exchange codes</li>
  <li>The hosted proxy/relay is operated by the maintainer; if you would rather not trust it, <a href="SECURITY.md">self-host it</a> or use the API token method</li>
  <li>Standard security headers on all responses (CSP, HSTS, X-Frame-Options, etc.)</li>
  <li>Destructive MCP tools require explicit <code>confirm: true</code> and are off by default</li>
  <li><b><code>ADMIN_PASS</code> environment variable</b> — an optional master override / recovery path for the D1 admin password</li>
</ul>

<hr>

<h2>Requirements</h2>

<ul>
  <li>A free Cloudflare account</li>
  <li>A Telegram bot token from <a href="https://t.me/BotFather">@BotFather</a></li>
  <li>A modern web browser</li>
</ul>

<p>Cloudflare's free plan is sufficient for most personal projects.</p>

<hr>

<h2>FAQ</h2>

<details>
<summary><b>Is Nyxx free?</b></summary>
<p>Yes, and it's designed to run on Cloudflare's free tier.</p>
</details>

<details>
<summary><b>Do I need a VPS?</b></summary>
<p>No. Everything runs on Cloudflare Workers.</p>
</details>

<details>
<summary><b>Is my Cloudflare token stored?</b></summary>
<p>Not by the installer. When you use the in-dashboard updater, the token (or OAuth session) is stored in your own D1 database. With <b>Connect Cloudflare</b>, the hosted relay holds the access token for up to 5 minutes until your worker collects it (single use), then deletes it. Since 4.9.6 the relay can also hold a refresh token so your connection survives access-token expiry. See <a href="SECURITY.md">SECURITY.md</a> for the trust model and how to self-host the relay.</p>
</details>

<details>
<summary><b>Which AI providers are supported?</b></summary>
<p>OpenAI, Gemini, DeepSeek, Groq, OpenRouter, Ollama (local), and any OpenAI-compatible API — with up to 5 fallbacks.</p>
</details>

<details>
<summary><b>What is MCP?</b></summary>
<p>Model Context Protocol — an open standard from Anthropic that lets AI agents call tools exposed by a server. Nyxx ships a full MCP server so Claude Desktop, Cursor, and Cline can manage your bot in natural language.</p>
</details>

<details>
<summary><b>How do I send videos, voice notes, or documents?</b></summary>
<p>Commands, direct messages, group announcements, channel posts and broadcasts all support nine reply types, and can attach up to 10 compatible items as an album. Use a direct URL, upload through the Media Library, or post the file into your Telegram storage chat (up to 2 GB) and let auto-capture record it.</p>
</details>

<details>
<summary><b>How do command arguments work?</b></summary>
<p>Add <code>{{args}}</code> (everything after the command) or <code>{{arg1}}</code>, <code>{{arg2}}</code>, … to a command's content. Example: a command <code>/echo</code> with content <code>You said: {{args}}</code> replies <code>You said: hello world</code> when the user types <code>/echo hello world</code>. You can also register <code>/start fa</code> as its own command — Nyxx picks the longest match. Input is HTML-escaped so it can never inject tags.</p>
</details>

<details>
<summary><b>Can I color the buttons?</b></summary>
<p>Yes. In the keyboard builders, pick a color per button (Default, Blue, Green, Red) and arrange rows freely. In Buttons featured commands, prefix any label with <code>[blue]</code>, <code>[green]</code> or <code>[red]</code>, or set a default color in the command editor.</p>
</details>

<details>
<summary><b>What happens if a migration fails?</b></summary>
<p>The schema is normally kept up-to-date automatically. If a migration ever fails silently, use <b>Settings → Schema health → Run auto-heal</b> — it inspects the actual database and creates any missing tables, columns, indexes or settings, and cleans up expired / orphaned rows. Safe to run multiple times.</p>
</details>

<details>
<summary><b>Can I customize the worker?</b></summary>
<p>Yes. <code>worker.js</code> is source-available and meant to be modified. The <a href="LICENSE">Nyxx License</a> lets you modify, use and even sell it, as long as you keep the creator credit and the Nyxx branding (no rebranding).</p>
</details>

<hr>

<h2>Repository Structure</h2>

<table>
  <thead>
    <tr>
      <th align="left">File</th>
      <th align="left">Purpose</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="left"><code>worker.js</code></td>
      <td align="left">The Nyxx panel — bot engine, dashboard, REST API, AI, MCP server, <code>/chat</code> UI</td>
    </tr>
    <tr>
      <td align="left"><code>installer.html</code></td>
      <td align="left">The install / update / delete wizard</td>
    </tr>
    <tr>
      <td align="left"><code>proxy.js</code></td>
      <td align="left">Hardened CORS proxy + central OAuth relay (OAuth needs a D1 binding named <code>DB</code>)</td>
    </tr>
    <tr>
      <td align="left"><code>SECURITY.md</code></td>
      <td align="left">Trust model, self-hosting the proxy / relay, vulnerability reporting</td>
    </tr>
    <tr>
      <td align="left"><code>version.json</code></td>
      <td align="left">Release metadata</td>
    </tr>
    <tr>
      <td align="left"><code>logo.webp</code></td>
      <td align="left">Project logo</td>
    </tr>
  </tbody>
</table>

<hr>

<h2>Contributing</h2>

<p>I don't accept direct cooperation or pull requests on this project, but if you have any ideas, feedback, or bug reports, feel free to share them with me in any way — such as <a href="https://t.me/nyxx_official_channel">@nyxx_official_channel</a> on Telegram or <a href="https://github.com/Mahan07dev/Nyxx/issues">GitHub Issues</a>.</p>

<p>If you'd like to work on the project yourself, you're welcome to <b>fork the repository</b> and build on your own fork under the <a href="LICENSE">Nyxx License</a>.</p>

<p>See <a href="CONTRIBUTING.md">CONTRIBUTING.md</a> for details.</p>

<hr>

<h2>License</h2>

<p><a href="LICENSE">Nyxx License 1.0</a> — free to use, modify, distribute, and even sell, with two conditions:</p>
<ul>
  <li><b>Keep the credit:</b> <code>Nyxx was created by Mahan (https://github.com/Mahan07dev)</code> must stay visible in the README, the dashboard, the installer, and any page where it is distributed or sold</li>
  <li><b>Keep the brand:</b> the Nyxx name and logo must stay; no rebranding or presenting it as your own product</li>
</ul>
<p>Versions before 6.0.0 were released under the MIT License and remain available under it.</p>

<hr>

<h2>Contact</h2>

<ul>
  <li><b>GitHub</b> — <a href="https://github.com/Mahan07dev">@Mahan07dev</a></li>
  <li><b>Telegram</b> — <a href="https://t.me/nyxx_official_channel">@nyxx_official_channel</a></li>
</ul>

<div align="center">

<p>Nyxx was created by <a href="https://github.com/Mahan07dev">Mahan (@Mahan07dev)</a> — made with ❤️ using Cloudflare Workers &amp; the Telegram Bot API.</p>

<p>⭐ Star the repo if you find it useful.</p>

</div>