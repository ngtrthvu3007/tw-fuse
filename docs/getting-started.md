---
description: "Install tw-fuse, run npx tw-fuse init, and Tailwind CSS v4 and your component library (antd, MUI, Mantine or Chakra UI) share one theme."
---

# Getting started

Install tw-fuse, run `init`, and Tailwind and your component library share one theme.

![Changing the primary colour, the radius and the mode: Tailwind's classes and MUI's components change together](./media/mui.gif)

## Install

<!--@include: ../README.md#quick-start-->

## Set your theme

`init` wrote `tw-fuse.config.ts`. Change it whenever you like:

```ts
// tw-fuse.config.ts
import type { Config } from 'tw-fuse'

export default {
  library: 'mui',
  theme: {
    primary: 'teal', // a Tailwind palette, or your own '#hex'
    colors: { success: 'green', warning: 'amber', info: 'sky' },
    radius: 12,
  },
} satisfies Config
```

Then run `npx tw-fuse generate`. It writes three files into `tw-fuse/`: `tw-fuse.css` for Tailwind, `theme.ts` for
your library, and `provider.tsx` for your app root. Commit them, and don't edit them by hand: the next `generate`
replaces them. Every option is on the [Theme](./theme) page.

## Use it

Style with Tailwind's classes and your library's components as usual. Both follow the theme:

```tsx
<button className="bg-primary text-primary-foreground rounded-md">Save</button>
<Button variant="contained">Save</Button>
```

A dark mode switch:

```tsx
import { useTheme } from 'tw-fuse/react'

function ModeSwitch() {
  const { resolvedMode, setMode } = useTheme() // the choice is remembered across visits
  return <button onClick={() => setMode(resolvedMode === 'dark' ? 'light' : 'dark')}>Toggle dark mode</button>
}
```

All the class names, and `useToken()` for theme values in JavaScript, are in [Theme](./theme#class-names).

## Commands

<!--@include: ../README.md#commands-->

## Uninstall

<!--@include: ../README.md#uninstall-->

## Next

- Using Next.js? Read [Next.js](./nextjs).
- See what your library follows, and its known limits: [Libraries](./libraries).
- Stuck? [Troubleshooting](./troubleshooting).
