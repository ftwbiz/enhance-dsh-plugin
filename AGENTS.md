# Agent guide

This file is for AI agents working in a DeepSeek Harness session. It covers installation, verification, and the rules for changing this repository. For human instructions, see [README.md](README.md).

## Install into DeepSeek Harness

Use the DeepSeek Harness `plugin_manager` tool. Do not edit the profile's `package.json` or `cordis.patch.yml` by hand.

1. Clone the repository to a local path and keep the absolute path.
2. Check the clone remote is `https://github.com/ftwbiz/enhance-dsh-plugin` and the checked-out commit is on `main`.
3. Call `plugin_manager` with `action: "install_bundle"` and `target: "<absolute path to this repository>"`. Explain the path to the user before confirming any approval prompt.
4. Accept a successful result only when `application` is `"applied"` and `warnings` is empty. Stop and report the exact error otherwise.
5. Verify the plugin row. Call `plugin_manager` with `action: "list_plugins"` and find the entry with `moduleName: "@local/enhance-voice"` and `entryId: "include:enhance-voice"`. If it is disabled, call `set_plugin` with `target: "include:enhance-voice"` and `enabled: true`.
6. Ask the user to reload the DeepSeek Harness window if the caption does not appear. The client bundle is reloaded through the plugin manager on later enables.
7. Verify behavior: send one test message and confirm the reply either opens a centered caption or shows the **Enhance** action and the **Enhance on** switch in the composer dock. Check that the switch is on.

If `plugin_manager` is unavailable, do not fall back to editing profile files. Tell the user to install from the plugin index in Plugins → Experimental → Custom plugin indexes, or follow the README.

## Install from the market index

The public index is:

https://raw.githubusercontent.com/ftwbiz/enhance-dsh-plugin/main/index.json

The index installs a commit-pinned Git source. Never change it to a branch reference. If the user wants the Discover listing, they must turn on **Custom plugin indexes** and add that URL in Discover → Manage index sources. Do not install from an untrusted fork.

## Do not

- Do not edit the profile's `package.json` or `cordis.patch.yml` directly.
- Do not force-push, rewrite published tags, or delete releases.
- Do not ask the user to paste tokens into chat. Use their local credential helper or local secret file.
- Do not install scraped or forked code. Verify the remote URL first.
- Do not add network calls, analytics, or remote scripts to the plugin.

## Repository rules

- `client.js` is a single dependency-free DSH client module. It uses React text nodes or `textContent`, never `innerHTML`, `eval`, or `new Function`.
- Speech uses the system `speechSynthesis` engine. The plugin makes no outbound network requests.
- `npm run check` and `npm test` must pass before any change is proposed.
- Changing behavior requires a version bump, a `CHANGELOG.md` entry, a regenerated `index.json` (commit-pinned), and a new tag. See [CONTRIBUTING.md](CONTRIBUTING.md).
- The index currently points at the release commit recorded in `index.json`. Do not move it without a release.

## User-visible behavior contract

- Every new assistant reply opens a square centered caption with the active word highlighted.
- Controls: Prev, Pause, Play, Next, Exit; ArrowLeft, ArrowRight, Space, Escape; and the **Enhance on/off** switch in the composer dock.
- Speech strips punctuation and uses the selected voice from the caption header.
- The first latest reply seen when a session opens is not auto-read.
