// Chakra's bare `@layer chakra.reset` (no `;`) merges with the next rule in Emotion's server output
// and drops chakra.base
export const closeLayerStatements = (css: string) =>
  css.replace(/(@layer [\w.,\s-]+?)(?=@|$)/g, '$1;')
