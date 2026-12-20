# Token file

The `theme` of `tw-fuse.config.ts` can be the path of a token file in the DTCG format instead of an object:
`theme: './design.dtcg.json'` (from the project folder). The file is then the whole theme, never merged with an
object; library-only data stays in `extensions` in the config. Every field is optional. A palette has all 11 steps;
two are shown here:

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

- A step group (all 11 steps, 50 … 950) is a palette; an alias (`{color.brand}`) or a Tailwind palette name is a
  colour. A step group no alias points at is a colour of its own name: `color.success` as 11 steps gives
  `bg-success`.
- `radius` is three sizes, or one (`{ "$value": "12px" }`), which means the same as `radius: 12` in the config.
- `motion` is `theme.motion`: `duration` in `ms` or `s`, `easing` a `cubicBezier` of four numbers. A keyword such as
  `ease` works only in the config.
- Refused with an error: a colour that points at one step (`{color.brand.600}`), a step that aliases another step,
  `oklch` colours. Nested groups (`color.brand.light.500`) are ignored: the `$schema` flags them in the editor.
- Errors and warnings name the path in the file (`./design.dtcg.json: color.brand.100`).

## Moving a theme from the config to a file

`theme` takes one or the other, never both. Replace the whole object with the path and move every field: what you
leave out falls back to the default. `library`, `extensions`, `layers`, `outDir`, `ssr`, `defaultMode` and
`breakpoints` stay in the config.

| In the config                        | In the file                                                        |
| ------------------------------------ | ------------------------------------------------------------------ |
| `primary: 'brand'`                   | `"color": { "primary": { "$value": "{color.brand}" } }`            |
| `palettes: { brand: { 50: '#…' } }`  | `"color": { "brand": { "50": { "$value": "#…" } } }`, all 11 steps |
| `colors: { success: 'emerald' }`     | `"color": { "success": { "$value": "emerald" } }`                  |
| `radius: 12`                         | `"radius": { "$value": "12px" }`                                   |
| `font: 'Inter, sans-serif'`          | `"font": { "sans": { "$value": ["Inter", "sans-serif"] } }`        |
| `motion: { duration: 200 }`          | `"motion": { "duration": { "$value": "200ms" } }`                  |
| `override: { dark: { input: '…' } }` | `"override": { "dark": { "input": { "$value": "…" } } }`           |

One hex colour works on the colour itself: `"primary": { "$value": "#7c63ff" }` gives 11 steps with yours at 500, as
`bg-primary-500`. An alias needs a palette written out: `{color.brand}` is an error while `brand` is one hex colour.
