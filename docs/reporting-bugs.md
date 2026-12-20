---
description: "How to report a tw-fuse bug: what to check first and what to put in the issue."
---

# Report a bug

Found something off? Thank you, really. One person makes tw-fuse, so your reports are how it gets better. Small
things count too: if it looks wrong to you, open an issue.

## Before you open one

- Update to the latest version and run `npx tw-fuse generate`.
- Check [Troubleshooting](./troubleshooting) and the known limits in [Libraries](./libraries).
- Search the [open issues](https://github.com/ngtrthvu3007/tw-fuse/issues). Someone may have hit it already.

## Open an issue

[Open an issue on GitHub](https://github.com/ngtrthvu3007/tw-fuse/issues/new/choose). The form asks for:

- **Which library**: antd, MUI, Mantine or Chakra UI.
- **What happened and what you expected**, with a screenshot (light or dark mode, as it happens).
- **Your `tw-fuse.config.ts`.**
- **What `init` or `generate` printed**, if it's about them.
- **Versions**: tw-fuse, the library, React, Next.js if you use it, Node.

A short report with a screenshot is plenty. Have an idea instead? There's a form for those too.

## A security problem?

Report security holes privately, not as a public issue. [Security](./security) shows how.
