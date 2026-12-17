import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createSystem, defaultConfig } from '@chakra-ui/react'
import { RECIPE_FIXES } from '../../../../src/adapters/chakra/recipes.ts'

test("the recipe fixes keep the user's own recipe changes and Chakra's defaults", () => {
  const user = {
    theme: {
      recipes: {
        button: { defaultVariants: { variant: 'outline' as const }, base: { fontWeight: 'bold' } },
      },
    },
  }
  const { recipes, slotRecipes } = createSystem(defaultConfig, user, { theme: RECIPE_FIXES })
    ._config.theme!
  const button = recipes!.button as {
    defaultVariants: { variant: string }
    base: { fontWeight: string }
    variants: { variant: Record<string, Record<string, unknown>> }
  }
  assert.equal(button.defaultVariants.variant, 'outline')
  assert.equal(button.base.fontWeight, 'bold')
  assert.deepEqual(button.variants.variant.solid._hover, { bg: 'colorPalette.hover' })
  assert.equal(button.variants.variant.solid.bg, 'colorPalette.solid')
  assert.equal(
    slotRecipes!.dialog.slots.length,
    defaultConfig.theme!.slotRecipes!.dialog.slots.length,
  )
})

test('every outlined field reads the control border', () => {
  const { recipes, slotRecipes } = createSystem(defaultConfig, { theme: RECIPE_FIXES })._config
    .theme!
  type Outline = { variants: { variant: { outline: Record<string, unknown> } } }
  const outline = (recipe: unknown) => (recipe as Outline).variants.variant.outline
  for (const name of ['input', 'textarea']) {
    assert.equal(outline(recipes![name]).borderColor, 'border.control', name)
  }

  const slots = {
    select: 'trigger',
    numberInput: 'input',
    nativeSelect: 'field',
    pinInput: 'input',
    combobox: 'input',
    datePicker: 'input',
    dateInput: 'segmentGroup',
    tagsInput: 'control',
    checkbox: 'control',
    radioGroup: 'itemControl',
  }
  for (const [name, slot] of Object.entries(slots)) {
    const recipe = slotRecipes![name]
    const styles = outline(recipe)[slot] as { borderColor: string }
    assert.equal(styles.borderColor, 'border.control', name)
    assert.equal(recipe.slots.length, defaultConfig.theme!.slotRecipes![name].slots.length, name)
  }
})
