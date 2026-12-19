import { layerStatement } from './layers.ts'
import {
  STEPS,
  type ColorSet,
  type Mode,
  type Motion,
  type Neutral,
  type ResolvedTokens,
} from '../types.ts'

const NEUTRAL_KEYS: (keyof Neutral)[] = [
  'background',
  'foreground',
  'surface',
  'muted',
  'mutedForeground',
  'border',
  'input',
  'disabledForeground',
  'ring',
]

const SET_KEYS: (keyof ColorSet)[] = ['DEFAULT', 'foreground', 'hover', 'active', 'subtle']
const RADIUS_KEYS = ['sm', 'md', 'lg'] as const
export const PX_PER_REM = 16
const FUSE_PREFIX = '--fuse-'
const COLOR_PREFIX = '--color-'
const INDENT = { rootRule: 4, themeBlock: 2 }
const UPPERCASE_LETTER = /[A-Z]/g

const toKebabCase = (key: string) =>
  key.replace(UPPERCASE_LETTER, letter => `-${letter.toLowerCase()}`)

const setName = (color: string, key: keyof ColorSet) =>
  key === 'DEFAULT' ? color : `${color}-${toKebabCase(key)}`

const indent = (lines: string[], width: number) =>
  lines.map(line => `${' '.repeat(width)}${line}`).join('\n')

function colorVars(tokens: ResolvedTokens, mode: Mode): string[] {
  const { neutral, sets } = tokens.color[mode]
  const setVars = ([name, set]: [string, ColorSet]) =>
    SET_KEYS.map(key => `${FUSE_PREFIX}${setName(name, key)}: ${set[key]};`)
  return [
    ...NEUTRAL_KEYS.map(key => `${FUSE_PREFIX}${toKebabCase(key)}: ${neutral[key]};`),
    ...Object.entries(sets).flatMap(setVars),
  ]
}

function scaleVars(tokens: ResolvedTokens): string[] {
  return [
    ...RADIUS_KEYS.map(key => `${FUSE_PREFIX}radius-${key}: ${tokens.radius[key]}px;`),
    ...Object.entries(tokens.z).map(([layer, value]) => `${FUSE_PREFIX}z-${layer}: ${value};`),
    `${FUSE_PREFIX}focus-width: ${tokens.focus.width}px;`,
    `${FUSE_PREFIX}focus-offset: ${tokens.focus.offset}px;`,
    `${FUSE_PREFIX}font-sans: ${tokens.font.sans};`,
  ]
}

// Tailwind already ships its palettes; only the theme's own palettes need classes
const ownScaleVars = (tokens: ResolvedTokens): string[] =>
  tokens.ownPalettes.flatMap(name =>
    STEPS.map(step => `${COLOR_PREFIX}${name}-${step}: ${tokens.palettes[name][step]};`),
  )

function themeVars(tokens: ResolvedTokens): string[] {
  const colors = Object.keys(tokens.color.light.sets)
  const neutralVar = (key: keyof Neutral) =>
    `${COLOR_PREFIX}${toKebabCase(key)}: var(${FUSE_PREFIX}${toKebabCase(key)});`
  const setVar = (color: string, key: keyof ColorSet) =>
    `${COLOR_PREFIX}${setName(color, key)}: var(${FUSE_PREFIX}${setName(color, key)});`
  return [
    ...NEUTRAL_KEYS.map(neutralVar),
    ...colors.flatMap(color => SET_KEYS.map(key => setVar(color, key))),
    ...ownScaleVars(tokens),
    ...RADIUS_KEYS.map(key => `--radius-${key}: var(${FUSE_PREFIX}radius-${key});`),
    // bare `rounded` reads Tailwind's deprecated --radius (0.25rem): the middle step instead
    `--radius: var(${FUSE_PREFIX}radius-md);`,
    `--spacing: ${tokens.spacing / PX_PER_REM}rem;`,
    `--font-sans: var(${FUSE_PREFIX}font-sans);`,
  ]
}

const REDUCED_MOTION = `
  @media (prefers-reduced-motion: reduce) {
    :root { ${FUSE_PREFIX}duration: 0s; }
  }`

// Tailwind's transition-* at the library's speed, through a variable so reduced motion can stop it
const motionVars = (motion?: Motion) =>
  motion
    ? {
        root: [
          `${FUSE_PREFIX}duration: ${motion.duration}ms;`,
          `${FUSE_PREFIX}easing: ${motion.easing};`,
        ],
        theme: [
          `--default-transition-duration: var(${FUSE_PREFIX}duration);`,
          `--default-transition-timing-function: var(${FUSE_PREFIX}easing);`,
        ],
        reduced: REDUCED_MOTION,
      }
    : { root: [], theme: [], reduced: '' }

// The library's breakpoints replace Tailwind's, under the library's names
const breakpointVars = (breakpoints?: Record<string, number>) =>
  breakpoints
    ? [
        '--breakpoint-*: initial;',
        ...Object.entries(breakpoints).map(
          ([name, px]) => `--breakpoint-${name}: ${px / PX_PER_REM}rem;`,
        ),
      ]
    : []

export function emitCss(
  tokens: ResolvedTokens,
  order: string[],
  header: string,
  library: {
    import?: string
    bridge?: string
    ssr?: string
    motion?: Motion
    breakpoints?: Record<string, number>
  } = {},
): string {
  const motion = motionVars(library.motion)
  const rootVars = [...scaleVars(tokens), ...motion.root, ...colorVars(tokens, 'light')]
  return `${header}
${layerStatement(order)}
@import "tailwindcss";
${library.import ? `@import "${library.import}";\n` : ''}
@layer base {
  :root {
${indent(rootVars, INDENT.rootRule)}
  }
  :root[data-mode=dark] {
${indent(colorVars(tokens, 'dark'), INDENT.rootRule)}
  }
  *, ::after, ::before, ::backdrop, ::file-selector-button { border-color: var(--fuse-border); }
  body { background: var(--fuse-background); color: var(--fuse-foreground); font-family: var(--fuse-font-sans); }${motion.reduced}
}

/* Utilities: bg-background, text-foreground, bg-muted, text-muted-foreground, border-border, border-input, ring-ring,
   bg-primary, text-primary-foreground, hover:bg-primary-hover, bg-primary-subtle, text-danger, … */
@theme inline {
${indent([...themeVars(tokens), ...motion.theme, ...breakpointVars(library.breakpoints)], INDENT.themeBlock)}
}

@custom-variant dark (&:where(:root[data-mode=dark], :root[data-mode=dark] *));
${library.bridge ? `\n${library.bridge}` : ''}${library.ssr ?? ''}`
}
