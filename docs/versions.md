---
description: "How to update tw-fuse, how its versions work, and which Node, React, Tailwind CSS, Next.js, antd, MUI, Mantine and Chakra UI versions it supports."
---

<script setup>
import pkg from '../package.json'
</script>

# Updating & versions

The latest version is **{{ pkg.version }}**. These docs are for it.

## What tw-fuse works with

| | Version |
| --- | --- |
| Node | 22.18 or later |
| React | 19 |
| Tailwind CSS | 4 |
| Next.js (optional) | 16, App Router |
| antd | 6 |
| MUI | 9.1+ |
| Mantine | 9 |
| Chakra UI | 3 |

## How versions work

tw-fuse is still below 1.0. Until then, a new minor version (0.5, 0.6…) can change how things look or what the config
accepts. The [changelog](./releases) lists what to check under "Changed: look at these in your app". Patch versions
(0.4.1, 0.4.2…) only fix and add things.

## Updating

::: code-group

```sh [npm]
npm i tw-fuse@latest
npx tw-fuse generate
```

```sh [pnpm]
pnpm add tw-fuse@latest
pnpm exec tw-fuse generate
```

```sh [yarn]
yarn add tw-fuse@latest
yarn tw-fuse generate
```

```sh [bun]
bun add tw-fuse@latest
bunx tw-fuse generate
```

:::

Then read the changelog for any versions you skipped. Only the latest version gets fixes.

## Older docs

Each release's docs are on GitHub at its tag, for example
[v0.4.0](https://github.com/ngtrthvu3007/tw-fuse/tree/v0.4.0/docs). The installed package also carries the reference
pages for its own version (Theme, Libraries, Next.js and Token files) in `node_modules/tw-fuse/docs/`. For the
rest, use the GitHub tag.
