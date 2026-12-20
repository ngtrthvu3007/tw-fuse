---
description: "Keep your tw-fuse theme in a DTCG design token file and point tw-fuse.config.ts at it."
---

# Token files

Your theme can live in a DTCG token file. Set `theme` in `tw-fuse.config.ts` to the file's path, relative to your
project folder: `theme: './design.dtcg.json'`.

The file is the whole theme. It is never merged with a theme object. Library-only settings stay in `extensions` in the
config. Every field is optional. A palette needs all 11 steps; the example shows two:

```json
{
  "$schema": "./node_modules/tw-fuse/schema/dtcg.schema.json",
  "color": {
    "brand": { "50": { "$value": "#f3f4fe" }, "…": {}, "950": { "$value": "#1e1b4b" } },
    "primary": { "$value": "{color.brand}" },
    "success": { "$value": "emerald" }
  },
  "radius": { "sm": { "$value": "6px" }, "md": { "$value": "8px" }, "lg": { "$value": "12px" } },
  "font": { "sans": { "$value": ["Be Vietnam Pro", "sans-serif"] } },
  "spacing": { "$value": "4px" },
  "focus": { "width": { "$value": "2px" }, "offset": { "$value": "2px" } },
  "z": { "modal": { "$value": 1400 }, "popover": { "$value": 1500 } },
  "motion": {
    "duration": { "$type": "duration", "$value": "200ms" },
    "easing": { "$type": "cubicBezier", "$value": [0.4, 0, 0.2, 1] }
  },
  "override": { "dark": { "mutedForeground": { "$value": "{color.gray.300}" } } }
}
```

## The rules

Colours:

- A step group (all 11 steps, 50 … 950) is a palette.
- An alias (`{color.brand}`) or a Tailwind palette name is a colour.
- A step group that no alias points at is a colour with its own name. `color.success` as 11 steps gives `bg-success`.
- One hex colour works too. `"primary": { "$value": "#7c63ff" }` gives 11 steps with yours at 500 (`bg-primary-500`).
- An alias needs a palette written out in full. If `brand` is one hex colour, `{color.brand}` is an error.

Other tokens:

- `radius` is three sizes, or one (`{ "$value": "12px" }`). One size works like `radius: 12` in the config.
- `motion` matches `theme.motion`. `duration` is in `ms` or `s`. `easing` is a `cubicBezier` of four numbers; keywords
  such as `ease` only work in the config.

What fails:

- These are errors: a colour that points at one step (`{color.brand.600}`), a step that aliases another step, and
  `oklch` colours.
- Nested groups (`color.brand.light.500`) are ignored. With `$schema` set, your editor flags them.
- Errors and warnings name the place in the file, for example `./design.dtcg.json: color.brand.100`.

## Moving a theme from the config to a file

`theme` takes an object or a path, never both. Swap the whole object for the path and move every field into the file.
Anything you leave out goes back to the default.

These stay in the config: `library`, `extensions`, `layers`, `outDir`, `ssr`, `defaultMode` and `breakpoints`.

| In the config                        | In the file                                                        |
| ------------------------------------ | ------------------------------------------------------------------ |
| `primary: 'brand'`                   | `"color": { "primary": { "$value": "{color.brand}" } }`            |
| `palettes: { brand: { 50: '#…' } }`  | `"color": { "brand": { "50": { "$value": "#…" } } }`, all 11 steps |
| `colors: { success: 'emerald' }`     | `"color": { "success": { "$value": "emerald" } }`                  |
| `radius: 12`                         | `"radius": { "$value": "12px" }`                                   |
| `font: 'Inter, sans-serif'`          | `"font": { "sans": { "$value": ["Inter", "sans-serif"] } }`        |
| `motion: { duration: 200 }`          | `"motion": { "duration": { "$value": "200ms" } }`                  |
| `override: { dark: { input: '…' } }` | `"override": { "dark": { "input": { "$value": "…" } } }`           |
