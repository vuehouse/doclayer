# Security Policy

Below you can find the security policy for the DocLayer project.

## Supported versions

We release security fixes for published `@vuehouse/*` packages on npm.

Development branches may change without prior notice.

| Version                                 | Supported        |
| --------------------------------------- | ---------------- |
| 0.1.x (latest on npm)                   | Yes              |
| Older than 0.1.0                        | No               |
| Unreleased `develop` / feature branches | Best effort only |

## Reporting a vulnerability

**Do not** open a public GitHub issue for security problems (including dependency chains, leaked credentials, or exploit details).

Please report privately using one of these:

1. **GitHub (preferred):** open the repository **Security** tab and choose **Report a vulnerability** (private security advisory).
2. **Email:** [hello@vue.house](mailto:hello@vue.house) with subject `DocLayer security` and enough detail to reproduce.

Include when you can:

- affected package or area (e.g. `@vuehouse/dl`, docs app, CLI),
- version or commit hash,
- steps to reproduce and expected impact,
- any suggested fix (optional).

## What to expect

We aim to acknowledge reports within a few business days. We may ask follow-up questions and will coordinate disclosure with you when a fix is available.

## Out of scope

- Issues in deployments or third-party services you configure yourself (hosting, API keys in your `.env`, custom forks without upstream reproduction).
- Social engineering, rate limiting, or denial-of-service testing against production systems without prior written agreement.
- Bugs already fixed on `develop` that are not yet released (we still appreciate a heads-up).

## Safe harbor

We support good-faith research that follows this policy and avoids harm to users and data. Do not access accounts or data that are not yours. For full security guidence follow the [documentation](https://doclayer.dev/docs/advanced/security).

License for the project: MIT (see [LICENSE.md](../LICENSE.md) in the repository root).
