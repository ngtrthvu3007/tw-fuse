// Shared by the specs: expected values (written by run.ts), selectors, style reads, regenerate
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Page } from '@playwright/test'

type Set = { DEFAULT: string; foreground: string; hover: string; active: string; subtle: string }
type Colors = Record<string, string> & { primary: Set; danger: Set; success: Set }
type Mode = { color: Colors; radius: { md: number } }
type Expected = {
  lib: string
  light: Mode
  dark: Mode
  motion: { duration: number; easing: string }
  breakpoints: Record<string, number>
}

export const expected: Expected = JSON.parse(
  readFileSync(new URL('./.expected.json', import.meta.url), 'utf8'),
)
export const LIB = expected.lib

/** Where each library draws what the specs measure. */
const SELECTORS: Record<
  string,
  {
    option: string
    modalSurface: string
    tableCell: string
    inputBorder: string
    invalidBorder: string
    /** null: drawn as an icon, not as a box */
    checkbox: string | null
  }
> = {
  antd: {
    option: '.ant-select-item-option',
    modalSurface: '.modal .ant-modal-container', // antd 6; antd 5 painted .ant-modal-content
    tableCell: '#table tbody td',
    inputBorder: '#input',
    invalidBorder: '#input-invalid',
    checkbox: '.ant-checkbox',
  },
  mui: {
    option: '.MuiMenuItem-root',
    modalSurface: '.modal .MuiDialog-paper',
    tableCell: '#table tbody td',
    inputBorder: '#input ~ fieldset', // MUI draws the outline with a sibling <fieldset>
    invalidBorder: '#input-invalid ~ fieldset',
    checkbox: null,
  },
  mantine: {
    option: '.mantine-Select-option',
    modalSurface: '.modal .mantine-Modal-content',
    tableCell: '#table tbody td',
    inputBorder: '#input',
    invalidBorder: '#input-invalid',
    checkbox: '#checkbox',
  },
  chakra: {
    option: '[role=option]',
    modalSurface: '.modal', // the dialog content carries the class itself
    tableCell: '#table tbody td',
    inputBorder: '#input',
    invalidBorder: '#input-invalid',
    checkbox: '#checkbox',
  },
}
export const SEL = SELECTORS[LIB]

export const rgb = (hex: string) =>
  `rgb(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`

export const style = (page: Page, selector: string, property: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), property)

/** Re-runs generate on the fixture with extra environment (e.g. LAYERS); returns the exit code. */
export function regenerate(env: Record<string, string> = {}): number {
  const fixture = fileURLToPath(new URL('./fixtures/vite/', import.meta.url))
  const main = fileURLToPath(new URL('../../src/cli/main.ts', import.meta.url))
  return (
    spawnSync(process.execPath, [main, 'generate', '--no-install'], {
      cwd: fixture,
      env: { ...process.env, LIB, ...env },
      stdio: 'ignore',
    }).status ?? 1
  )
}

export const STORAGE_KEY = 'tw-fuse-mode'

/** Safari's Tab skips buttons unless Option is held (its default setting). */
export const TAB_BACK = process.env.BROWSER === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab'
