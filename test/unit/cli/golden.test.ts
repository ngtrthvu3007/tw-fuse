// Pins the generated files byte for byte, so a refactor that renames a key or reorders output fails here.
// UPDATE_GOLDEN=1 rewrites the fixtures from the current code.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { generate } from '../../../src/cli/index.ts'
import { adapters } from '../../../src/adapters/index.ts'
import { ALL_LIBRARIES, fakeContext } from '../../helpers/fake-context.ts'

const dtcg = readFileSync(new URL('../../fixtures/design.dtcg.json', import.meta.url), 'utf8')
const goldenDir = new URL('../../fixtures/golden/', import.meta.url)
const OUTPUTS = ['tw-fuse.css', 'theme.ts', 'provider.tsx']
const CASES = {
  default: {},
  dtcg: { theme: 'design.dtcg.json' },
}

for (const library of Object.keys(adapters)) {
  for (const [name, extra] of Object.entries(CASES)) {
    test(`generate output for ${library} (${name}) matches the golden files`, async () => {
      const project = fakeContext({
        config: { library, ...extra },
        files: { '/app/design.dtcg.json': dtcg },
        packages: ALL_LIBRARIES,
      })
      assert.equal(await generate(project.dir, project.ctx), 0, project.text())
      const folder = new URL(`${library}-${name}/`, goldenDir)
      for (const file of OUTPUTS) {
        const actual = project.files.get(join(project.dir, 'tw-fuse', file))
        if (process.env.UPDATE_GOLDEN) {
          mkdirSync(folder, { recursive: true })
          writeFileSync(new URL(file, folder), actual ?? '')
        }
        assert.equal(
          actual,
          readFileSync(new URL(file, folder), 'utf8'),
          `${library}-${name}/${file}`,
        )
      }
    })
  }
}
