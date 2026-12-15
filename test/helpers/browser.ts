// Hand-made browser globals for the run-time code (no jsdom): only what mode-store touches
export function installBrowser(
  opts: {
    stored?: string | null
    dark?: boolean
    mode?: string
    storageThrows?: boolean
    nonce?: string
  } = {},
) {
  const attrs: Record<string, string> = {}
  const classes = new Set<string>()
  const html = {
    dataset: (opts.mode ? { mode: opts.mode } : {}) as Record<string, string>,
    style: {} as Record<string, string>,
    setAttribute: (name: string, value: string) => {
      attrs[name] = value
    },
    classList: {
      toggle: (name: string, on: boolean) => {
        if (on) {
          classes.add(name)
        } else {
          classes.delete(name)
        }
      },
    },
  }
  const store = new Map<string, string>(opts.stored ? [['tw-fuse-mode', opts.stored]] : [])
  const mediaListeners: (() => void)[] = []
  const observers: { callback: () => void; disconnected: boolean }[] = []
  const media = { matches: opts.dark ?? false }
  const styles: { textContent: string; removed: boolean; nonce?: string }[] = []
  const frames: (() => void)[] = []
  const storageListeners: ((event: { key: string | null; newValue: string | null }) => void)[] = []
  const globals = {
    document: {
      documentElement: html,
      querySelector: () => (opts.nonce ? { nonce: opts.nonce } : null),
      head: {
        appendChild: (style: { textContent: string; removed: boolean }) => styles.push(style),
      },
      createElement: () => {
        const style = { textContent: '', removed: false, remove: () => (style.removed = true) }
        return style
      },
    },
    getComputedStyle: () => ({}),
    requestAnimationFrame: (callback: () => void) => frames.push(callback),
    addEventListener: (type: string, callback: (typeof storageListeners)[number]) => {
      if (type === 'storage') {
        storageListeners.push(callback)
      }
    },
    localStorage: {
      getItem: (k: string) => {
        if (opts.storageThrows) {
          throw new Error('blocked')
        }
        return store.get(k) ?? null
      },
      setItem: (k: string, v: string) => {
        if (opts.storageThrows) {
          throw new Error('blocked')
        }
        store.set(k, v)
      },
    },
    matchMedia: () => ({
      get matches() {
        return media.matches
      },
      addEventListener: (_: string, cb: () => void) => {
        mediaListeners.push(cb)
      },
    }),
    MutationObserver: class {
      record: { callback: () => void; disconnected: boolean }
      constructor(callback: () => void) {
        this.record = { callback, disconnected: false }
        observers.push(this.record)
      }
      observe() {}
      disconnect() {
        this.record.disconnected = true
      }
    },
  }
  const saved = Object.fromEntries(
    Object.keys(globals).map(k => [k, (globalThis as Record<string, unknown>)[k]]),
  )
  Object.assign(globalThis, globals)
  return {
    html,
    attrs,
    classes,
    store,
    observers,
    styles,
    /** runs the animation frames queued so far, and the ones they queue */
    flushFrames: () => {
      while (frames.length) {
        frames.shift()!()
      }
    },
    /** another tab wrote the mode */
    otherTab: (value: string | null) => {
      for (const listener of storageListeners) {
        listener({ key: 'tw-fuse-mode', newValue: value })
      }
    },
    /** the OS switches dark mode */
    osDark: (dark: boolean) => {
      media.matches = dark
      for (const cb of mediaListeners) {
        cb()
      }
    },
    restore: () => {
      for (const [k, v] of Object.entries(saved)) {
        if (v === undefined) {
          delete (globalThis as Record<string, unknown>)[k]
        } else {
          ;(globalThis as Record<string, unknown>)[k] = v
        }
      }
    },
  }
}
