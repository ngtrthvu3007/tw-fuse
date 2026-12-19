// Emotion's server output merges Chakra's bare `@layer chakra.reset` (no `;`) with the next rule
export const closeLayerStatements = (css: string) =>
  css.replace(/(@layer [\w.,\s-]+?)(?=@|$)/g, '$1;')
