// Compiled by `tsc -p e2e/fixtures/vite` only: the generated theme.ts registers the project's colour names
import { useToken } from 'tw-fuse/react'

export function registered() {
  const t = useToken()
  const success: string = t.color.success.DEFAULT
  // @ts-expect-error: not a colour of this project
  t.color.nope
  return success
}
