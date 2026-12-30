# AGENTS.md

Nyxx is an open-source Telegram bot with a web admin panel, running as a Cloudflare Worker with a D1 database. Users self-host it and upgrade in place.

This file holds lasting rules only. Read the code for current versions, features and structure.

## Before you change anything
- `worker.js` is very large. Search for the relevant symbols and read only those parts.
- Trace the whole path: UI, client function, API route, handler, database, Telegram call.
- Reuse existing helpers, components and CSS variables before adding new ones.
- For large or ambiguous work, propose a short plan and wait for approval.

## Editing
- Make targeted edits. Never rewrite or reformat unrelated code.
- Client HTML, CSS and JS live inside server template strings. Escape backticks, `${` and backslashes correctly, and check both the inline script and lazy-loaded modules.
- Functions used by inline `onclick` handlers must be reachable on `window`.

## Compatibility
- Existing installations and saved data must keep working.
- Database changes are additive, with a migration and a schema version bump.
- Don't break API shapes, command syntax, stored JSON or callback data without a fallback.

## Security
- Never log or expose bot tokens, API keys, sessions or password hashes.
- Keep authentication, CSRF and permission checks on every route that needs them.
- Escape all user content before rendering it in the panel or sending it to Telegram.

## Telegram
- Check the current official Bot API docs before using or changing any method or field.
- Respect length, caption and callback data limits, and handle API errors.
- A feature may behave differently in private, group, channel, inline and business contexts. Verify each one it claims to support.

## UI
- Works on mobile and desktop, in light and dark themes, with keyboard access.
- Keep terms, button placement and component styles consistent.
- Handle loading, empty, error and long-content states.
- The panel must only claim what the code actually does.

## When behavior changes
Update the related in-panel hints, help text, support assistant knowledge base, tool descriptions and README.

## Before finishing
1. Syntax check: `cp worker.js /tmp/check.mjs && node --check /tmp/check.mjs`. This does not check code inside template strings.
2. If `nyxx_mock.py` is present, run it, open the affected tabs and check the browser console. Update its mock data if an API response changed.
3. Report what changed, what you tested and what you could not test.
