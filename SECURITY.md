# Security notes

## Hosted proxy and OAuth relay (trust)

The installer's "Default proxy" and the dashboard's "Connect Cloudflare" button use a hosted
Cloudflare Worker (`proxy.js`). It forwards your API requests to Cloudflare and, for OAuth, holds
your access token in its D1 database for up to 5 minutes until your own Nyxx worker collects it
(single use, deleted on collection). It does not keep tokens after that, but you are trusting
whoever operates it. If that matters, self-host it (below) or use the API token method.

Since v4.9.6 the relay also supports **refresh tokens**: it requests `offline_access` by default
(with automatic fallback) and exposes `POST /oauth/refresh`. Expired access tokens are refreshed
automatically in `/api/oauth/status`, so the dashboard shows the real connection state
(Auto-refresh ON / No refresh token / Session expired).

## Self-hosting the proxy / relay

1. Create a Worker from `proxy.js`.
2. For OAuth: create a D1 database and bind it as `DB` (tables are created automatically).
3. Create your own Cloudflare OAuth client; set its redirect URL to `https://<your-proxy>/oauth/callback`.
4. Variables (all optional): `CF_OAUTH_CLIENT_ID`, `RELAY_ALLOWED_CALLBACKS` (e.g. `*.workers.dev`),
   `ALLOWED_HOSTS` / `ALLOW_ALL` (proxy allow-list). Bind a Rate Limiting namespace as `RATE_LIMITER` to throttle abuse.
   The relay requests `offline_access` by default so panels stay connected after the access token expires;
   set `RELAY_REQUEST_REFRESH=false` to turn that off. Your OAuth client must allow the `refresh_token` grant
   (Manage Account → OAuth clients); if Cloudflare rejects the scope the relay retries once without it.
   `ALLOW_HTTP=true` lets the proxy forward plain http targets (https only by default).
5. In `worker.js` set `RELAY_BASE` (or the `RELAY_BASE` variable) to your proxy URL, and update
   `DEFAULT_PROXY` / `OAUTH.CLIENT_ID` / `OAUTH.REDIRECT_URI` in `installer.html`.

**Upgrading to v4.9.6?** Redeploy `proxy.js` so the new `/oauth/refresh` endpoint and
`offline_access` flow are active. Ensure your Cloudflare OAuth client has the **Refresh Token
grant** enabled if you want automatic refresh. The default hosted relay is updated automatically.

## How the relay is protected

- No shared secret exists in source. Each login is bound to the Nyxx worker that started it via a
  private verifier (only its SHA-256 is sent to the relay).
- The relay shows a confirmation page naming the host that will receive the sign-in result.
- State and exchange codes are single use (atomic delete), expire server-side, and callbacks must be
  `https://<host>/oauth/callback`.
- Refresh tokens are stored per‑login and are only exchanged for a new access token through
  `POST /oauth/refresh`; they are never exposed to the client.

## Reporting a vulnerability

Open a private security advisory on the GitHub repository, or contact the maintainer directly.
Please do not file public issues for undisclosed vulnerabilities.

## Flow actions

Command flows can run actions with the bot's own rights:

- `grant_access` and `revoke` only add or remove a user ID in a command's or Media Library item's `allowed_users` list. Flows cannot change access levels, roles or admin status.
- `admin_review` sends Approve/Deny buttons to admins. The decision runs only inside a group where the bot is an administrator, and never against a chat admin, the group owner or a Nyxx admin.
- `http_request` accepts HTTPS URLs only, rejects local and private hosts, has a 5 second timeout, and stores the response text (up to 2000 characters) in a flow variable.
- Flow variables are saved per user or per chat in the settings table. Treat them as bot data: they are included in backups and are not encrypted separately.
- Preview in the Flow tab runs on the page only. It never sends messages and never performs access, moderation or HTTP actions.

Review a flow's actions before you enable it. Templates do not change permissions until the command is saved and a user runs it.

## Inline query visibility

Inline query results (commands, featured commands and mini-games) are filtered on the server for each request. The item's inline scope controls access: `everyone`, `specific` with allowed/disallowed user IDs, `moderator`, `group_admins` or `admin`. Allowed chat types add an optional chat-context gate, and admins pass the user scope but still respect the chat-type gate. The global `inline_queries` permission, global bot access gate, blocked users and the item's own access level are checked too. Inline queries do not include a chat ID, so exact chat-ID gates are not applied to inline results. Suggestion vote counters on inline-sent cards are keyed by the callback's `chat_instance` (stored in a positive reserved `chat_id` range, so each chat keeps separate counts and orphan cleanup does not remove them) together with a hash of `inline_message_id` in the `featured_votes` table.
