# Security policy

## Supported versions

| Version | Supported |
| --- | --- |
| 1.7.x | Yes |
| Earlier | No |

## Reporting a vulnerability

Do not open a public issue for a security problem. Report it privately through GitHub:

https://github.com/ftwbiz/enhance-dsh-plugin/security/advisories/new

Please include:

- a description of the issue and its impact
- steps to reproduce, or a minimal proof of concept
- the DeepSeek Harness version and operating system
- any relevant logs, with secrets removed

I aim to acknowledge reports within 3 business days and to agree on a disclosure timeline with you. Please give me a reasonable window to ship a fix before publishing details.

## Scope

This repository contains a DeepSeek Harness client plugin. In scope:

- the client bundle, host stub, manifest, and repository automation
- injection or data-exfiltration issues in the caption overlay
- unsafe handling of chat content, voice names, or local settings
- leaked credentials in the repository or its history

Out of scope:

- vulnerabilities in DeepSeek Harness itself, the operating system, or installed voices
- issues that require a compromised local account or malicious browser extension
- findings from automated scanners without a practical impact

Good-faith research is welcome. Please avoid tests that degrade other users, and never access data that does not belong to you.

## Security posture

- No network requests are made by the plugin.
- No secrets are stored in the repository.
- CI runs `node --test`, syntax checks, and a static check that forbids `eval`, `new Function`, `innerHTML`, and network APIs in the client bundle.
- CodeQL runs on every push and weekly.
- Dependabot alerts, secret scanning, push protection, and private vulnerability reporting are enabled on the repository.

If you believe a token was exposed, revoke it immediately in GitHub settings and open a private advisory if the exposure affects this repository.
