# Contributing to Enhance captions

Thanks for helping improve Enhance captions. This project is small on purpose: a host stub, a single client bundle, a market index, and the repository checks that keep them honest.

## Before you start

- Open an issue for anything larger than a typo.
- Report security issues privately through [GitHub Security Advisories](https://github.com/ftwbiz/enhance-dsh-plugin/security/advisories/new), never in a public issue.
- By contributing, you agree that your contribution is licensed under the project's [MIT license](LICENSE).

## Development setup

Requirements: Node.js 20 or newer and DeepSeek Harness 0.2.2-rc.5 or newer.

```sh
git clone https://github.com/ftwbiz/enhance-dsh-plugin.git
cd enhance-dsh-plugin
npm run check
npm test
```

To test in the app, add this folder as a local bundle with the DeepSeek Harness plugin manager and reload the client. The market index points at `index.json`, so the installed and local builds use the same package name.

## Code standards

- Keep `client.js` dependency-free and runnable as a single DSH client module.
- Build UI with React text children or `textContent`. Never use `innerHTML`, `eval`, `new Function`, or remote scripts.
- Do not add network calls, analytics, or third-party trackers. Speech must stay on the local speech synthesis engine.
- Keep the caption accessible: buttons need labels, shortcuts must not fire while the user is typing, and the overlay must not trap focus.
- Preserve the on/off switch and the per-session first-reply skip: do not auto-speak old history when a session opens.
- Write plain English in docs. Short sentences. No marketing claims that are not implemented.

## Tests

```sh
npm run check   # syntax check
npm test        # repository, index, and static security checks
```

The index test reads the source commit recorded in `index.json` and compares it with `package.json`. Run `npm test` after committing release changes.

## Release steps

1. Update `version` in `package.json` and add a `CHANGELOG.md` entry.
2. Commit the code and documentation.
3. Run `npm run build:index` to write `index.json` for the new version and commit hash.
4. Commit `index.json`.
5. Tag the release (`git tag vX.Y.Z`) and push `main` and the tag.
6. Wait for CI, CodeQL, and the release workflow to finish. If the release workflow cannot create the release, create it from the tag.
7. Verify the index URL: `https://raw.githubusercontent.com/ftwbiz/enhance-dsh-plugin/main/index.json`.

## Pull requests

Keep each pull request focused. Include:

- what changed and why
- how it was tested, including the voice and operating system when relevant
- screenshots or a short clip for caption or control changes
- a note if the market index or package version needs an update

The pull request template asks for the same items.
