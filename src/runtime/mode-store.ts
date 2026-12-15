import type { Mode } from '../types.ts'
import { MODE_ATTRIBUTES } from './mode-attributes.gen.ts'

export const MODE_STORAGE_KEY = 'tw-fuse-mode'
export type ModeChoice = Mode | 'system'

const DARK_QUERY = '(prefers-color-scheme: dark)'
const inBrowser = () => typeof document !== 'undefined'

// Storage can throw (private mode, blocked by policy): the mode still switches, it is just not
// remembered
function stored(): ModeChoice {
  try {
    const saved = localStorage.getItem(MODE_STORAGE_KEY)
    return saved === 'light' || saved === 'dark' ? saved : 'system'
  } catch {
    return 'system'
  }
}
// jsdom (Vitest / Jest) has no matchMedia: system reads as light there
const hasMatchMedia = () => typeof matchMedia === 'function'
const resolve = (choice: ModeChoice): Mode => {
  if (choice !== 'system') {
    return choice
  }

  return hasMatchMedia() && matchMedia(DARK_QUERY).matches ? 'dark' : 'light'
}

function apply(mode: Mode) {
  const html = document.documentElement
  html.dataset.mode = mode
  for (const attribute of MODE_ATTRIBUTES) {
    html.setAttribute(attribute, mode)
  }

  html.classList.toggle('dark', mode === 'dark')
  html.style.colorScheme = mode
}

let choice: ModeChoice = 'system'
const listeners = new Set<() => void>()

// runs at import in a browser; client-only apps have no ModeScript, so the mode is set before the
// first render
export function initMode(): void {
  choice = stored()
  if (!document.documentElement.dataset.mode) {
    apply(resolve(choice))
  }

  if (hasMatchMedia()) {
    matchMedia(DARK_QUERY).addEventListener('change', () => {
      if (choice === 'system') {
        apply(resolve('system'))
      }
    })
  }
}

if (inBrowser()) {
  initMode()
}

export function setMode(mode: ModeChoice): void {
  choice = mode
  try {
    localStorage.setItem(MODE_STORAGE_KEY, mode)
  } catch {
    /* not remembered */
  }

  apply(resolve(mode))
  for (const listener of listeners) {
    listener()
  }
}

export const getChoice = () => choice
export const subscribeChoice = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const subscribeMode = (listener: () => void) => {
  const observer = new MutationObserver(listener)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] })

  return () => observer.disconnect()
}
/** light on the server */
export const readMode = (): Mode =>
  inBrowser() && document.documentElement.dataset.mode === 'dark' ? 'dark' : 'light'
