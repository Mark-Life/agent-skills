---
name: browser
description: "Use whenever a task needs a real browser: a logged-in site, a page to click through, a UI to test."
version: 1.0.0
---

# Browser

The `executor-browse` MCP server (CLI: `sq`) controls the user's browsers, signed in with their synced logins.

1. `browser_status` lists the connected browsers, paired devices and identities. An identity is one set of logins: pick the one whose account fits the task.
2. `browser_open_tab` in the user's real browser, since many sites block headless ones: `target: "extension"`, or `target: "<device>"` with `peerTarget: "extension"` for another machine. Pass the same `identity` and target, plus `strict: true`, on every call.
3. Work only in the tab you opened. Close it when you finish or give up.

- **Screenshots and custom JavaScript:** use `target: "headless"`. The extension refuses both. Headless is also the choice when no real browser is connected.
- **Paired devices** show as `headless` in `browser_status` even when their real browser is connected. Try `extension` first.
- **`Tab unavailable`** after opening or clicking: the page is still loading. Retry after 2 seconds.
- **Login, 2FA or captcha:** `browser_request_login`, then continue once the user hands back.
- **Fallback** when `executor-browse` does not work: the `agent-browser` CLI.
