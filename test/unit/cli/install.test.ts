import { test } from 'node:test'
import assert from 'node:assert/strict'
import { detectPackageManager, installCommands } from '../../../src/cli/install.ts'
import { inRange } from '../../../src/cli/project.ts'

test('the lockfile decides the package manager; npm when there is none', () => {
  assert.equal(detectPackageManager(['package.json', 'pnpm-lock.yaml']), 'pnpm')
  assert.equal(detectPackageManager(['yarn.lock']), 'yarn')
  assert.equal(detectPackageManager(['bun.lock']), 'bun')
  assert.equal(detectPackageManager(['bun.lockb']), 'bun')
  assert.equal(detectPackageManager(['package-lock.json']), 'npm')
  assert.equal(detectPackageManager([]), 'npm')
})

test('npm: removals first, ranges kept exactly, no extra flags', () => {
  assert.deepEqual(
    installCommands('npm', { '@mui/material': '^9', '@emotion/react': '^11' }, [
      'antd',
      '@ant-design/cssinjs',
    ]),
    ['npm uninstall antd @ant-design/cssinjs', 'npm install @mui/material@^9 @emotion/react@^11'],
  )
})

test('pnpm, yarn and bun use their own verbs', () => {
  assert.deepEqual(installCommands('pnpm', { antd: '^6' }, ['@mui/material']), [
    'pnpm remove @mui/material',
    'pnpm add antd@^6',
  ])
  assert.deepEqual(installCommands('yarn', { antd: '^6' }, ['@mui/material']), [
    'yarn remove @mui/material',
    'yarn add antd@^6',
  ])
  assert.deepEqual(installCommands('bun', { antd: '^6' }, ['@mui/material']), [
    'bun remove @mui/material',
    'bun add antd@^6',
  ])
})

test('nothing to remove gives one line; nothing at all gives none', () => {
  assert.deepEqual(installCommands('npm', { antd: '^6' }, []), ['npm install antd@^6'])
  assert.deepEqual(installCommands('npm', {}, []), [])
})

test('a range with a minor needs that minor or later, in the same major', () => {
  assert.equal(inRange('9.6.0', '^9.1'), true)
  assert.equal(inRange('9.1.0', '^9.1'), true)
  assert.equal(inRange('9.0.3', '^9.1'), false)
  assert.equal(inRange('10.0.0', '^9.1'), false)
  assert.equal(inRange('9.0.0', '^9'), true)
})
