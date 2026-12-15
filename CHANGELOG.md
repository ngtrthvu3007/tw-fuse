# Changelog

## 0.1.0 (2026-12-15)

First release, from GitHub Releases (not on npm yet).

- `npx tw-fuse init`: checks that Tailwind v4 is set up, asks for the library and the primary colour, writes
  `tw-fuse.config.ts`, installs the library, generates the three files and points your CSS entry at
  `tw-fuse.css`. Next.js App Router apps get `ssr: 'next'`.
- `tw-fuse generate [--watch]`: `tw-fuse.css`, `theme.ts`, `provider.tsx` in `tw-fuse/` (or `outDir`).
- Libraries: antd 6, MUI 9, Mantine 9, Chakra UI 3, each with a Next.js App Router entry.
- Theme: Tailwind palettes or your own 11 steps, steps picked for WCAG 2.2 contrast in light and dark, or a DTCG
  token file.
- `tw-fuse/react`: `useTheme`, `useToken`, `setMode`; `tw-fuse/next`: `ModeScript`.
