<p align="center">
  <img src="icon.png" width="96" height="96" alt="Enhance captions icon">
</p>

<h1 align="center">Enhance captions</h1>

<p align="center"><strong>Big, centered, word-highlighted captions with a voice for every DeepSeek Harness reply.</strong></p>

<p align="center">
  <a href="https://github.com/ftwbiz/enhance-dsh-plugin/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/ftwbiz/enhance-dsh-plugin/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/ftwbiz/enhance-dsh-plugin/releases"><img alt="Release" src="https://img.shields.io/github/v/release/ftwbiz/enhance-dsh-plugin?label=release"></a>
  <a href="LICENSE"><img alt="License MIT" src="https://img.shields.io/github/license/ftwbiz/enhance-dsh-plugin"></a>
  <a href="https://github.com/ftwbiz/enhance-dsh-plugin/security/policy"><img alt="Security policy" src="https://img.shields.io/badge/security-policy-2f6fed"></a>
  <img alt="DeepSeek Harness >=0.2.2-rc.5" src="https://img.shields.io/badge/DeepSeek%20Harness-%E2%89%A50.2.2--rc.5-2f6fed">
  <a href="https://x.com/ftwbiz"><img alt="Follow @ftwbiz on X" src="https://img.shields.io/badge/X-@ftwbiz-000000?logo=x&logoColor=white"></a>
</p>

<p align="center">
  <img src="assets/preview.png" alt="The Enhance captions overlay centered over a chat: a large sentence with the active word underlined in amber, voice dropdown and Prev, Pause, Next, Exit controls, and an @ftwbiz credit." width="880">
</p>
<p align="center"><em>The caption overlay in action. One sentence at a time, the spoken word highlighted, any system voice available.</em></p>

## Highlights

- **Centered, square caption** - reading stays in one place, never tucked into a corner.
- **Word-level highlight** - the word being spoken is underlined in amber.
- **Any voice** - pick from every voice your system exposes, including the default British female voice.
- **Voice that sticks** - remembers the voice by URI and name, preloads the list, waits for it at caption start, and labels it unavailable rather than silently switching.
- **Read or skim** - Prev, Pause/Play, Next, and Exit buttons, plus arrow, space, and Escape shortcuts.
- **Quiet when you need it** - the Enhance on/off switch in the composer dock turns everything off and remembers it.
- **Private by design** - no network calls, no analytics, no accounts. Speech is generated locally by the system voice engine.

## Install

1. Open **Plugins** in DeepSeek Harness.
2. Under **Experimental**, turn on **Custom plugin indexes**.
3. Open **Discover** and choose **Add index source**.
4. Paste this URL:

   ```text
   https://raw.githubusercontent.com/ftwbiz/enhance-dsh-plugin/main/index.json
   ```

5. Find **Enhance captions** and install it.

The index is validated by DSH when you add it. Every install asks for confirmation before anything runs.

## Controls

| Action | Control |
| --- | --- |
| Read again | **Enhance** on any assistant message |
| Close the caption | **Exit** button or `Esc` |
| Pause / resume | **Pause** / **Play** button or `Space` |
| Previous sentence | **Prev** button or `Left Arrow` |
| Next sentence | **Next** button or `Right Arrow` |
| Turn the plugin off or on | **Enhance on / off** in the composer dock |
| Change voice | Voice dropdown in the caption header |

## How it works

The plugin registers a client entry in the `conversation.chat.assistant-actions` slot and reads the final text of an assistant reply from the chat snapshot. It splits the reply into sentences, shows one at a time in a portal overlay, highlights the spoken word using speech boundary events, and falls back to a reading timer when a voice does not report boundaries.

It also adds a master switch to `conversation.composer.dock`. Voice choice is stored in `localStorage` as `enhance-voice-v2` with the legacy `enhance-voice-name` key still read. The enabled state uses `enhance-enabled`. No data leaves the machine.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the technical walkthrough.

## Compatibility

| Component | Version |
| --- | --- |
| DeepSeek Harness | `>=0.2.2-rc.5` |
| Plugin package | 1.7.2 |
| Node.js for development | `>=20` |

The host half of the bundle is a no-op. Rendering and speech run in the web client.

## Security and privacy

- No network requests, telemetry, or third-party services.
- All UI is built with React text nodes or `textContent`.
- No `eval`, no `new Function`, no remote scripts.
- `localStorage` holds the selected voice identity and the on/off preference. The plugin warms the voice list when it loads, then waits briefly for the chosen voice before speaking.
- GitHub-hosted CI runs syntax checks, repository/index validation, static security checks, and CodeQL.

Read [SECURITY.md](SECURITY.md) and [PRIVACY.md](PRIVACY.md). Please report vulnerabilities privately through GitHub Security Advisories, not in a public issue.

## Development

```sh
git clone https://github.com/ftwbiz/enhance-dsh-plugin.git
cd enhance-dsh-plugin
npm run check
npm test
```

To load the plugin locally, point DeepSeek Harness at this folder with its local bundle install flow, then reload the client. To regenerate the market index for a release:

```sh
npm run build:index
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the release steps and code standards.

## Agent installation

AI agents in a DeepSeek Harness session should follow [AGENTS.md](AGENTS.md). Use the plugin manager tool to install this folder as a local bundle. Do not edit profile files by hand. For a published install, add the market index above.

## License

[MIT](LICENSE) (c) 2026 ftwbiz. Built for DeepSeek Harness. Follow updates on [X](https://x.com/ftwbiz).
