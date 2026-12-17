import type { Mode } from '../types.ts'
import { MODE_ATTRIBUTES } from './mode-attributes.gen.ts'

export const MODE_STORAGE_KEY = 'tw-fuse-mode'
export type ModeChoice = Mode | 'system'

const DARK_QUERY = '(prefers-color-scheme: dark)'
// colours would otherwise fade at each component's own speed
const NO_TRANSITIONS = '*,*::before,*::after{transition:none!important}'
const inBrowser = () => typeof document !== 'undefined'
const isChoice = (value: unknown): value is ModeChoice =>
  value === 'light' || value === 'dark' || value === 'system'

let fallback: ModeChoice = 'system'
let choice: ModeChoice = 'system'
const listeners = new Set<() => void>()

// Storage can throw (private mode, blocked by policy): the mode still switches, it is just not
// remembered
function stored(): ModeChoice | null {
  try {
    const saved = localStorage.getItem(MODE_STORAGE_KEY)
    return isChoice(saved) ? saved : null
  } catch {
    return null
  }
}

// jsdom (Vitest / Jest) has no matchMedia: system reads as light there
const hasMatchMedia = () => typeof matchMedia === 'function'
const resolve = (mode: ModeChoice): Mode => {
  if (mode !== 'system') {
    return mode
  }

  return hasMatchMedia() && matchMedia(DARK_QUERY).matches ? 'dark' : 'light'
}

function apply(mode: Mode) {
  const html = document.documentElement
  html.dataset.mode = mode
  for (const attribute of MODE_ATTRIBUTES) {
    html.setAttribute(attribute, mode)
  }

  // Chakra's _light and _dark styles read these classes
  html.classList.toggle('dark', mode === 'dark')
  html.classList.toggle('light', mode === 'light')
  html.style.colorScheme = mode
}

// two frames: the library re-renders its styles after the attribute changes
function withoutTransitions(change: () => void) {
  if (typeof requestAnimationFrame !== 'function') {
    return change()
  }

  const style = document.createElement('style')
  // a strict Content-Security-Policy: the nonce ModeScript was given
  style.nonce = document.querySelector<HTMLScriptElement>('script[nonce]')?.nonce ?? ''
  style.textContent = NO_TRANSITIONS
  document.head.appendChild(style)
  change()
  getComputedStyle(document.documentElement)
  requestAnimationFrame(() => requestAnimationFrame(() => style.remove()))
}

function switchTo(next: ModeChoice) {
  choice = next
  withoutTransitions(() => apply(resolve(next)))
  for (const listener of listeners) {
    listener()
  }
}

function listen() {
  if (hasMatchMedia()) {
    matchMedia(DARK_QUERY).addEventListener('change', () => {
      if (choice === 'system') {
        apply(resolve('system'))
      }
    })
  }

  // another tab of the same site picked a mode
  if (typeof addEventListener === 'function') {
    addEventListener('storage', ({ key, newValue }: StorageEvent) => {
      if (key === MODE_STORAGE_KEY) {
        switchTo(isChoice(newValue) ? newValue : fallback)
      }
    })
  }
}

// runs at import in a browser; client-only apps have no ModeScript, so the mode is set before the
// first render
export function initMode(): void {
  choice = stored() ?? fallback
  if (!document.documentElement.dataset.mode) {
    apply(resolve(choice))
  }

  listen()
}

if (inBrowser()) {
  initMode()
}

/** The mode before the user picks one; the generated provider passes the config's defaultMode. */
export function setDefaultMode(mode: ModeChoice): void {
  fallback = mode
  if (inBrowser() && stored() === null && choice !== mode) {
    choice = mode
    apply(resolve(mode))
  }
}

export function setMode(mode: ModeChoice): void {
  try {
    localStorage.setItem(MODE_STORAGE_KEY, mode)
  } catch {
    /* not remembered */
  }

  switchTo(mode)
}

export const getChoice = () => choice
export const subscribeChoice = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

// one observer for every hook that reads the mode
const modeListeners = new Set<() => void>()
let observer: MutationObserver | null = null

export const subscribeMode = (listener: () => void) => {
  modeListeners.add(listener)
  if (!observer) {
    observer = new MutationObserver(() => {
      for (const modeListener of modeListeners) {
        modeListener()
      }
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] })
  }

  return () => {
    modeListeners.delete(listener)
    if (!modeListeners.size) {
      observer?.disconnect()
      observer = null
    }
  }
}

/** light on the server */
export const readMode = (): Mode =>
  inBrowser() && document.documentElement.dataset.mode === 'dark' ? 'dark' : 'light'
