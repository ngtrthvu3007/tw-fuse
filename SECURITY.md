# Security

## Supported versions

Only the latest release of tw-fuse gets fixes. Update with `npm i tw-fuse@latest`, then run `npx tw-fuse generate`.

## Reporting a vulnerability

Found a normal bug, like a hard-to-read colour, a broken component or a confusing doc? Please
[open a public issue](https://github.com/ngtrthvu3007/tw-fuse/issues/new/choose). The more people see it, the better.

A security hole is the one exception. Report it privately, so it can be fixed before anyone can misuse it:
[Report a vulnerability](https://github.com/ngtrthvu3007/tw-fuse/security/advisories/new).

Say what you found, how to reproduce it, and which version you used. You'll get a reply within a week. Once a fix is
out, the advisory is published with credit to you, unless you'd rather stay anonymous.

## What tw-fuse touches

- `init` and `generate` read your project. `init` writes `tw-fuse.config.ts`, and `generate` writes the files in
  `tw-fuse/` (`init` runs it once for you). When you say yes, `init` also edits your CSS entry and app root.
- They run your package manager to add or remove packages only when you pass `--yes` or answer yes.
- The runtime (`FuseProvider`, `ModeScript`, the hooks) runs in your app. `ModeScript` is an inline script: with a
  strict Content-Security-Policy, pass it your nonce.
- Releases are published from GitHub Actions with npm provenance.
