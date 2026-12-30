# Contributing to Nyxx

Thanks for your interest in Nyxx!

---

## 💬 Ideas, Feedback & Forking

I don't accept direct cooperation or pull requests on this project. However, if you have any **ideas, suggestions, or bug reports**, feel free to share them with me in any way you prefer:

### 👉 [@nyxx_official_channel](https://t.me/nyxx_official_channel) · [GitHub Issues](https://github.com/Mahan07dev/Nyxx/issues)

If you want to work on the project, modify it, or build your own features, you are welcome to **fork the repository** and work independently on your own fork under the [Nyxx License](LICENSE) (keep the creator credit and Nyxx branding).

---

## Ways to help

- 🐛 **Report bugs** — open an issue with steps to reproduce
- 💡 **Suggest features** — share your ideas on Telegram or GitHub Issues
- 🧪 **Test releases** — try new versions and report breakage
- 📣 **Share the project** — star the repo, tell a friend
- 🍴 **Fork & build** — fork the repository to work on your own version

---

## Before you start

- **Ideas & bugs** — open an issue or message me on Telegram
- **Code changes** — fork the repository and work on your own fork (direct PRs / cooperation are not accepted)

Please read the [README](README.md) if you want to understand how the project is structured.

---

## Reporting bugs

Include:

1. What you expected
2. What actually happened
3. Steps to reproduce
4. Your environment (browser, Nyxx version from the dashboard, region if relevant)
5. Screenshots or logs if helpful

**Security issues** — do not open a public issue. Contact me on Telegram instead.

---

## Suggesting features

- Explain what you want and why
- Describe how it might fit the existing dashboard, if possible
- Check the [README](README.md) first

Not every idea will fit the project's scope, but I'll explain my reasoning when declining.

---

## Development

Three core files, no build step:

| File | Purpose |
|---|---|
| `worker.js` | Bot engine, dashboard, REST API, AI, MCP server, `/chat` UI |
| `installer.html` | Install / update / delete wizard |
| `proxy.js` | CORS proxy + optional OAuth relay |

### Testing locally

1. Create a Cloudflare Worker and a D1 database, bind the database as `DB`
2. Deploy `worker.js`, open the worker URL, and complete the setup wizard
3. For the installer, open `installer.html` in a browser; for the proxy, deploy `proxy.js` to a Worker

When testing changes, verify the core flows:

- Setup wizard, login, and dashboard navigation (desktop & mobile, light & dark)
- Commands, keyboards, Force Join, Media Library, Proxies, Web App Host, Broadcast/DM sending, and Telegram Business (Chat Automation)
- Group moderation, Flood Protection, Channels, and Mini-Games
- Bot AI, `/chat`, and the `/mcp` JSON-RPC endpoint
- Settings, Permissions/Accounts, Automatic cleanup, Backup/Restore, per-section Export / Import (JSON), and Schema auto-heal
- Installer deploy, Cron Trigger setup, and in-dashboard updates

---

## Code style

- Plain JavaScript (ES2020+), no build step, no runtime dependencies in `worker.js`
- Never bypass CSRF checks, webhook secret validation, or password hashing
- Keep schema migrations non-destructive (`Settings → Schema health → Run auto-heal` must stay in sync)
- Never leak stack traces or secrets to clients

---

## Commit messages

```
<area>: <short summary>
```

Examples: `ai: fix streaming throttle`, `installer: add cron setup step`, `docs: simplify contributing guide`.
---

## Forking the project

Direct cooperation and pull requests are not accepted on this repository. If you'd like to work on Nyxx yourself:

1. Fork the repo on GitHub
2. Make whatever changes or experiments you want on your fork
3. Keep the [LICENSE](LICENSE), the creator attribution, and the Nyxx name and logo intact when distributing (no rebranding)

---

## License

By contributing, you agree your changes will be licensed under the same [Nyxx License](LICENSE) that covers the project.

---

## Questions?

- **Telegram** — [@nyxx_official_channel](https://t.me/nyxx_official_channel)
- **GitHub Issues** — https://github.com/Mahan07dev/Nyxx/issues