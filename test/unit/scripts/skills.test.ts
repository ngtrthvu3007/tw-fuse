import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { OPTIONS } from '../../../src/cli/main.ts'

// The skills hold steps and rules; what they name must still exist, so a release cannot leave them stale
const root = new URL('../../../', import.meta.url)
const skills = readdirSync(new URL('skills/', root), { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .map(({ name }) => ({
    name,
    text: readFileSync(new URL(`skills/${name}/SKILL.md`, root), 'utf8'),
  }))
const MAX_LINES = 200

test('front matter: name is the folder, description is set', () => {
  for (const { name, text } of skills) {
    assert.match(text, new RegExp(`^---\\nname: ${name}\\n`), name)
    assert.match(text, /\ndescription: \S/, name)
  }
})

test('each skill stays under 200 lines', () => {
  for (const { name, text } of skills) {
    assert.ok(text.split('\n').length < MAX_LINES, name)
  }
})

test('every docs/ file a skill names exists', () => {
  for (const { name, text } of skills) {
    for (const [, file] of text.matchAll(/docs\/([\w-]+\.md)/g)) {
      assert.ok(existsSync(new URL(`docs/${file}`, root)), `${name}: docs/${file}`)
    }
  }
})

test('every tw-fuse option a skill names exists', () => {
  const known = Object.keys(OPTIONS)
  for (const { name, text } of skills) {
    for (const [span] of text.matchAll(/`[^`\n]*tw-fuse[^`\n]*`/g)) {
      for (const [, option] of span.matchAll(/--([a-z-]+)/g)) {
        assert.ok(known.includes(option), `${name}: --${option} in ${span}`)
      }
    }
  }
})

test('no skill tells the agent to edit a generated file', () => {
  for (const { name, text } of skills) {
    assert.doesNotMatch(text, /\bedit\b[^.\n]*(theme\.ts|provider\.tsx|tw-fuse\.css)/i, name)
  }
})
