// Warnings for library theme data (extensions) that sets what tw-fuse already sets from the theme
import { MODES, type Issue, type Mode, type ResolvedTokens } from '../types.ts'

type Tree = Record<string, unknown>
type Build = (tokens: ResolvedTokens) => object
type ModeColors = ResolvedTokens['color'][Mode]

const PROBE = '#010203'
const isTree = (value: unknown): value is Tree =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

// Chakra wraps a token: { value: … } is one value, whatever is inside
const isBranch = (value: unknown): value is Tree => isTree(value) && !('value' in value)

function sharedPaths(theirs: Tree, ours: Tree, above: string[] = []): string[][] {
  return Object.keys(theirs)
    .filter(key => key in ours)
    .flatMap(key => {
      const path = [...above, key]
      const [their, our] = [theirs[key], ours[key]]
      return isBranch(their) && isBranch(our) ? sharedPaths(their, our, path) : [path]
    })
}

const valueAt = (tree: unknown, path: string[]): unknown =>
  path.reduce<unknown>((node, key) => (isTree(node) ? node[key] : undefined), tree)

const everyMode = (tokens: ResolvedTokens, change: (colors: ModeColors) => ModeColors) => ({
  ...tokens,
  color: Object.fromEntries(
    MODES.map(mode => [mode, change(tokens.color[mode])]),
  ) as ResolvedTokens['color'],
})

/**
 * The theme name a value comes from, for the override that changes the library and Tailwind together:
 * the one whose change reaches it (two names can hold the same colour: ring and primary).
 */
function themeNameOf(tokens: ResolvedTokens, build: Build, path: string[]) {
  const { neutral, sets } = tokens.color.light
  const reaches = (change: (colors: ModeColors) => ModeColors) =>
    String(JSON.stringify(valueAt(build(everyMode(tokens, change)), path))).includes(PROBE)
  const slots = Object.entries(sets).flatMap(([name, set]) =>
    Object.keys(set).map(slot => ({ name, slot })),
  )

  const inNeutral = Object.keys(neutral).find(name =>
    reaches(colors => ({ ...colors, neutral: { ...colors.neutral, [name]: PROBE } })),
  )
  const inSets = slots.find(({ name, slot }) =>
    reaches(({ sets: all, ...colors }) => ({
      ...colors,
      sets: { ...all, [name]: { ...all[name], [slot]: PROBE } },
    })),
  )

  return inNeutral ?? (inSets && `${inSets.name}.${inSets.slot}`)
}

/**
 * library: the key under extensions. build: what the provider sets, in the shape of the library's own
 * theme. outcome: who wins, said to the user.
 */
export function ownedWarnings(
  tokens: ResolvedTokens,
  extensions: Tree | undefined,
  { library, build, outcome }: { library: string; build: Build; outcome: string },
): Issue[] {
  return sharedPaths(extensions ?? {}, build(tokens) as Tree).map(path => {
    const name = themeNameOf(tokens, build, path)
    const fix = name ? `theme.override.<mode>.${name} changes both` : 'set it in theme'
    const message = `tw-fuse sets it from the theme: ${outcome}; ${fix}`

    return { level: 'warning', path: `extensions.${library}.${path.join('.')}`, message }
  })
}
