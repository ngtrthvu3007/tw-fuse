---
name: tw-fuse-switch
description: Move a tw-fuse project from one component library to another (antd, MUI, Mantine, Chakra UI), keeping the Tailwind theme. Use when the user asks to switch, migrate or replace their component library in a project that has tw-fuse.config.ts.
---

# Switch the component library

tw-fuse keeps the shared theme (`theme`) across libraries. What belongs to one library (`extensions.<library>`)
and the app's own components do not move by themselves.

## Where the facts are

1. Find the installed package's folder from the project:
   `node -p "require('path').resolve(require.resolve('tw-fuse'), '../..')"` (in a workspace it may be hoisted to the root).
2. Read `docs/libraries.md` there for what each library's `extensions` accepts and what each one cannot do.
3. If that folder has no `docs/`, read
   `https://github.com/ngtrthvu3007/tw-fuse/blob/v<version>/docs/libraries.md` with the `version` in that folder's `package.json`.

## Steps

1. Read `tw-fuse.config.ts`. Note the old library and what is under `extensions.<old>`.
2. Change `library` to the new one.
3. Move what still applies from `extensions.<old>` into `extensions.<new>`, in the new library's own shape (read
   `docs/libraries.md`). Remove `extensions.<old>`: another library's key is a type error and stops `generate`.
   If nothing applies, say so to the user rather than guessing an equivalent.
4. Run `npx tw-fuse generate`. It removes the old library's packages and adds the new one's (it asks first unless
   `--yes`; with `--no-install` it prints the commands for the user). Then it rewrites the three generated files.
5. Fix what its warnings name, and run it again until it prints none you did not intend.
6. The app's components still use the old library. Find every file that imports it (search for its package names,
   for example `antd`, `@mui/`, `@mantine/`, `@chakra-ui/`), and **list them for the user** with the components each
   one uses and a count. Rewrite them only once the user says so, file by file, and run the app after each group.
7. Run `npx tw-fuse generate --check` (exit 0) and look at a page in light and dark mode.

## Rules

- Never change the generated files in `tw-fuse/` by hand.
- Do not rewrite the app's components before the user agrees: it can be most of the codebase.
- The Tailwind classes in the app (`bg-primary`, `rounded-md`…) need no change: they read the same theme.
