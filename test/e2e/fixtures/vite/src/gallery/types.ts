import type { ReactNode } from 'react'

// Nearly every component of a library, by name. inline: all on one page. overlays: open from the start, so one per page
export type Gallery = { inline: Record<string, ReactNode>; overlays: Record<string, ReactNode> }
export const ROLES = ['primary', 'danger', 'success', 'warning', 'info'] as const
export const noop = () => {}
// a flat grey picture: no network, and text over it has a known ground
export const PICTURE = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="%23444"/></svg>'
