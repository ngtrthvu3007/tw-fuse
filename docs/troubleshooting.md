---
description: "Common tw-fuse errors and what to do: the message you see, why it happens and how to fix it."
---

# Troubleshooting

Common problems: the message you see, and what to do.

## `tw-fuse.config.ts not found; run npx tw-fuse init`

You ran `generate` before `init`, or from another folder. Run it from your project root, or run
`npx tw-fuse init` first.

## `tw-fuse.config.ts cannot load: …`

tw-fuse found your config but Node couldn't run it. The text after `cannot load:` is Node's own error. Usually it's one
of these:

- A typo or syntax error in the file.
- An import Node can't find: a path alias such as `@/…`, or a relative import without its extension. Write
  `'./tokens.ts'`, not `'./tokens'`.
- TypeScript that Node can't strip, such as an `enum`. Use a plain object instead.
- An old Node. tw-fuse needs 22.18 or later.

## `file … not found (a path to a DTCG token file)`

`theme` in `tw-fuse.config.ts` is a path, and there's no file there. The path is relative to your project folder, for
example `theme: './design.dtcg.json'`. Check the spelling, or see [Token files](./token-file).

## `tailwindcss ^4 not found`

tw-fuse sits on top of Tailwind v4. Set Tailwind up for your bundler first (Vite, Next.js…), then run `init` again.

## `react ^19 not found`

tw-fuse needs React 19. If the message says `(installed: 18…)`, update React first, then run `init` again.

## `… is out of date: run npx tw-fuse generate`

You changed `tw-fuse.config.ts` (or updated tw-fuse), and the files in `tw-fuse/` no longer match. Run
`npx tw-fuse generate`. In CI, `npx tw-fuse generate --check` catches this before it ships.

## `… edited by hand, replaced: change tw-fuse.config.ts instead`

Someone edited a file in `tw-fuse/`. `generate` wrote it again, so the edit is gone. Put the change in
`tw-fuse.config.ts` (or in `extensions` for a library-only setting) and run `generate`.

## `Packages of another library are still installed`

You switched `library`, but the old library's packages are still in `package.json`. `generate` prints the commands to
remove them and add the new ones. Run them, or answer yes when it asks.

## My buttons are not exactly my brand colour

That's on purpose. When your colour is too light for white text, tw-fuse uses a darker step so the label stays
readable, and `generate` tells you when it does. To use your exact colour anyway, see
[Why the button is not exactly your brand colour](./theme#why-the-button-is-not-exactly-your-brand-colour).

## The page flashes white in dark mode (Next.js)

Your root layout needs `<ModeScript />` in `<head>` and `suppressHydrationWarning` on `<html>`. See
[Next.js](./nextjs).

## My mode switch does nothing

Something else is setting the mode too. tw-fuse sets the class on `<html>`, so another dark-mode package such as
`next-themes` fights with it: use one or the other. With Mantine, `setColorScheme` does nothing, because tw-fuse owns
the colour scheme. Change the mode with tw-fuse's `setMode` instead. See [Libraries](./libraries).

## `next build` fails with antd and `cacheComponents`

antd reads random values and the clock while it renders. Wrap the app in `Suspense` with `connection()`, as shown in
[antd with `cacheComponents`](./nextjs#antd-with-cachecomponents).

## A Tailwind class doesn't change a library component

Check that your CSS entry imports the generated file by a relative path, for example
`@import "../tw-fuse/tw-fuse.css";`, instead of `@import "tailwindcss";`. That file imports Tailwind for you and sets
the layer order that lets your classes win without `!`.

Some parts sit outside every layer, like antd's `.anticon`: put the class on a wrapper instead. [Libraries](./libraries)
lists these for each library.

## Still stuck?

[Open an issue](https://github.com/ngtrthvu3007/tw-fuse/issues/new/choose) with what `generate` printed and a
screenshot. It helps, even if you're not sure it's a bug. See [Report a bug](./reporting-bugs).
