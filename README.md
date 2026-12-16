# Enhance captions

Big, centered, word-highlighted captions with a voice for every DeepSeek Harness reply. Made by [@ftwbiz on X](https://x.com/ftwbiz).

## What it does

- Every new assistant reply opens a square-ish centered caption.
- The sentence being spoken is highlighted in amber, word by word.
- The caption advances automatically and reads aloud in a British female voice by default.
- Any voice installed on your system can be chosen from the caption header. The choice is saved.
- Speech strips punctuation, so semicolons and dashes are not read out.

## Controls

- Header buttons: Prev, Pause, Next, Exit.
- Keys: Left and Right skip, Space pauses, Esc exits.
- The **Enhance** action on a message replays it. **Stop** closes the caption.
- An **Enhance on / off** switch in the composer dock turns the whole feature off and on. The choice is saved.

## Install

Add this index URL in DeepSeek Harness under Plugins → Custom plugin indexes → Add index source:

https://raw.githubusercontent.com/ftwbiz/enhance-dsh-plugin/main/index.json

Then open Discover, find Enhance captions, and install.

Requirements: DeepSeek Harness 0.2.2-rc.5 or newer. Uses the built-in speech synthesis. No server and no network access are needed.

Follow the build on X: [@ftwbiz](https://x.com/ftwbiz)
