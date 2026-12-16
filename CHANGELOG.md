# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.7.3] - 2026-12-16

### Added

- `AGENTS.md` with agent-safe installation, verification, and repository rules.

### Fixed

- Voice choice no longer falls back to the British default when the voice list is late or a name lookup misses. The choice is stored by voice URI plus name, the list is preloaded, and the caption waits briefly for the chosen voice.
- Selecting a voice restarts the current sentence in that voice, and the dropdown shows an unavailable voice instead of silently losing the selection.

## [1.7.2] - 2026-12-16

### Added

- Open-source repository files: MIT license, security policy, privacy notice, contribution guide, code of conduct, architecture notes.
- Automated CI with repository and index validation, syntax checks, and static security checks.
- CodeQL and Dependabot workflows, issue forms, and pull request template.
- Preview image for the README and social sharing.

### Changed

- Caption credit is a clickable `@ftwbiz` link to X.
- Package metadata now declares the MIT license, repository, and compatibility range.

## [1.7.1] - 2026-12-16

### Added

- First public repository and plugin index listing.
- Master Enhance on/off switch in the composer dock.
- Voice picker in the caption header.

### Changed

- Caption is square-ish and centered; the spoken word is highlighted in amber.
- Caption controls: Prev, Pause, Next, Exit; keyboard shortcuts.
- Speech strips punctuation before speaking.

## [1.7.0] - 2026-12-15

### Added

- Initial client plugin: centered auto-advancing captions with speech synthesis.
