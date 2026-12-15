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
