import { fileURLToPath } from 'node:url'

// The fixture builds the package from source (tsconfig paths into src/), outside this folder
const repo = fileURLToPath(new URL('../../../../', import.meta.url))

export default {
  turbopack: { root: repo },
  experimental: { externalDir: true },
  // as Next recommends for new apps: every page prerenders, or renders at request time on purpose
  cacheComponents: true,
  partialPrefetching: true,
  // Next's own type check does not support TypeScript 7; the e2e run type-checks with tsc instead
  typescript: { ignoreBuildErrors: true },
  env: { NEXT_PUBLIC_LIB: process.env.LIB ?? 'antd' },
}
