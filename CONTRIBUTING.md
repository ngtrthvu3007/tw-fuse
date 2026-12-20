# Contributing

```bash
npm install
npm run check
```

| Script                          | What it does                                                                                                  |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `npm run check`                 | Biome (format + lint), `tsc`, unit tests: run it before a commit                                              |
| `npm run format`                | fixes formatting                                                                                              |
| `npm test`                      | unit tests (`test/unit/`, same tree as `src/`)                                                                |
| `npm run coverage`              | unit tests with coverage; fails under 100% of lines in `src/**/*.ts`                                          |
| `npm run size`                  | builds, then checks the size budgets, the run-time import rule and the package exports                        |
| `npm run e2e -- <lib> [--next]` | Playwright against the Vite fixture, or the Next.js one with `--next`                                         |
| `npm run codegen`               | rewrites `src/runtime/mode-attributes.gen.ts` from the adapter manifests (runs before test, build, typecheck) |

## The gallery

`npm run e2e -- <lib> gallery` opens nearly every component of a library and checks, in light and dark:

- text contrast: 4.5:1 at rest (axe), 4:1 under the pointer and while pressed;
- controls that stand out (3:1), ticks and chosen segments that show, checkboxes that are not circles;
- keyboard focus that shows on every stop (3:1), in the page and in each overlay; menus and lists after an arrow key;
- popups that zoom or slide in: their text reads no worse on any frame of it than at rest;
- the same at rest with three other themes: a yellow, a gray and a hex colour.

What a library does on purpose is listed with its reason in `test/e2e/gallery.spec.ts`; an entry that no longer
matches fails the test. So does a component the library exports and the gallery lacks.

Run it after every update of a library, and look at the screenshots too (`SHOTS=<folder>`): the rules do not see
everything.

## Other browsers

`npx playwright install chromium` before the first `npm run e2e`; for the others, `npx playwright install webkit firefox`, then `BROWSER=webkit npm run e2e -- <lib>` (or `firefox`). The hover
check runs in Chromium only.

## Lint

The rules (names of two letters or more, no magic numbers, functions up to 30 lines, no nested ternaries)
are in `biome.json`.

## Adding a library

Nothing in `src/` outside `src/adapters/` changes; the CLI, the config check, the build entries and the size
script read the registry.

1. A folder `src/adapters/<lib>/` with `manifest.ts` (the `Adapter` object of `src/adapters/contract.ts`),
   `translate.ts`, `provider.tsx` and `next.tsx`.
2. In the registry `src/adapters/index.ts`, three entries: the manifest in `adapters`, the library's theme options type
   in `LibraryExtensions` (the type of `extensions.<lib>`), and in `OwnThemeKeys` the top-level keys only its theme has
   (`never` if none; with keys, also `themeMarks` in the manifest).
3. `package.json`: the two `exports` entries (`./<lib>`, `./<lib>/next`; `npm run size` fails until they are
   there), the library's packages in `peerDependencies` + `peerDependenciesMeta` (optional), so the build keeps
   them external, and in `devDependencies` for the tests.
4. `npm run codegen` if the manifest sets `modeAttributes`.
5. An e2e kit: `test/e2e/fixtures/vite/src/kits/<lib>.tsx`, and a gallery of its components:
   `test/e2e/fixtures/vite/src/gallery/<lib>.tsx`. Then its entries in `SELECTORS` (`test/e2e/probe.ts`), `UNSEEN` and
   `PACKAGES` (`test/e2e/gallery.spec.ts`), `SERVER_HTML` (`test/e2e/ssr.spec.ts`), and its kit in the Next fixture
   (`test/e2e/fixtures/next/app/page.tsx`).

`test/unit/adapters/fifth-adapter.test.ts` shows a fifth library going through `generate` with only steps 1–2.

## Releasing

1. Every library: `npm run e2e -- <lib>` in Chromium, WebKit and Firefox, and `npm run e2e -- <lib> --next`.
2. The version in `package.json` (`npm version <x> --no-git-tag-version`), the date in `CHANGELOG.md`, then `UPDATE_GOLDEN=1 node --test test/unit/cli/golden.test.ts`: the generated files carry the
   version.
3. `npm run check && npm run coverage && npm run size`, then `npm pack`.
4. Install the `.tgz` in an app outside this repository and run `init` there.
5. Push, wait for CI on Ubuntu and Windows, then publish a GitHub release tagged `v<version>` on that commit:
   `publish.yml` checks, builds and publishes it to npm with provenance. (The very first version was published by hand:
   npm trusted publishing needs the package to exist.)
