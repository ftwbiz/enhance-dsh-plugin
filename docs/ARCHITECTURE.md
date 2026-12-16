# Architecture

Enhance captions is a DeepSeek Harness bundle with a small host row and a single client module. The host row exists so the bundle can be inserted by Cordis; all visible behavior lives in the web client.

## Bundle layout

| File | Role |
| --- | --- |
| `cordis.patch.yml` | Inserts the `enhance-voice` row. |
| `index.js` | Host entry. Its `apply()` is intentionally empty. |
| `client.js` | Module loader bundle. Registers slots, renders the caption, drives speech. |
| `index.json` | Plugin market index consumed by DSH Discover. |
| `locale/*.json` | Plugin title and description for the settings UI. |

The client plugin injects `slots` and `locale`. It registers two entries:

- `conversation.chat.assistant-actions` - an **Enhance** action on each finalized assistant message.
- `conversation.composer.dock` - an **Enhance on / off** master switch.

## Finding reply text

The action entry receives `messageId` and the session's `useChat` selector hook. The plugin walks `snapshot.nodes`, finds the `turn-tail` closing node (or an `assistant-step` final node) whose `finalNode.messageId` matches, and joins its text blocks. Code fences and markdown markers are removed for the caption and for speech.

## Caption state

All caption state lives in one module-level observable store with a `useSyncExternalStore` subscription. State includes the active message id, sentence index, total, visibility, paused flag, and the highlighted word index. The overlay is portaled to `document.body`, so it is not clipped by chat layout, and its background dims the rest of the app without capturing pointer events.

Auto-show is per session. The first latest reply seen when a session mounts is skipped so old history is not read aloud. Each later reply that becomes the latest message starts the caption.

## Speech

The plugin uses the web client's `window.speechSynthesis`. Each sentence becomes one `SpeechSynthesisUtterance`. Word highlighting listens to `onboundary`; if a voice never emits boundary events, a light timer advances the highlight at a reading pace. Preferred default voice order is Google UK English Female, Serena, Kate, Sonia, and other en-GB candidates; any installed voice can be chosen from the dropdown. The voice list is warmed at plugin activation and refreshed on `voiceschanged`. The choice is stored in `localStorage` as `enhance-voice-v2` with a legacy `enhance-voice-name` fallback. The plugin matches by voice URI, exact name, case-insensitive name, and close names, waits briefly for the chosen voice at caption start, and restarts the current sentence when the selection changes. If the voice is genuinely unavailable the dropdown labels it as unavailable instead of silently substituting another voice.

Before speaking, text is reduced to letters, numbers, spaces, and apostrophes, so punctuation is not read out. The displayed caption keeps the original punctuation.

## Controls and keyboard

- Prev / Next jump one sentence and cancel the current utterance.
- Pause cancels the current utterance; Play restarts the current sentence.
- Exit cancels speech, clears timers, and hides the overlay.
- `ArrowLeft`, `ArrowRight`, `Space`, and `Escape` mirror the buttons. Keyboard handling is ignored while an input, textarea, or contenteditable element has focus, except Escape.

## Privacy properties

- The client bundle contains no `fetch`, `XMLHttpRequest`, `WebSocket`, or remote script loading.
- UI text is inserted through React text nodes. There is no `innerHTML`, `eval`, or `new Function`.
- Locally stored values are the voice identity (`enhance-voice-v2`, with legacy `enhance-voice-name`) and `enhance-enabled`.
- The host entry performs no I/O.

## Repository automation

- `npm run check` syntax-checks both entries.
- `npm test` validates package files, the market index, the referenced commit, and a set of static security constraints.
- `.github/workflows/ci.yml` runs the checks on Node 20 and 22.
- `.github/workflows/codeql.yml` runs CodeQL for JavaScript/TypeScript.
- `.github/workflows/release.yml` creates a GitHub release when a `v*` tag is pushed.
