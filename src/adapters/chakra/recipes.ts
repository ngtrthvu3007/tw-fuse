const MODAL_Z = { '--dialog-z-index': 'zIndex.modal' }

// partial: createSystem merges them key by key; slots [] keeps Chakra's (arrays merge by index)
export const RECIPE_FIXES = {
  recipes: {
    // solid buttons hover to the same colour at 90% alpha (off the scale): use the token steps
    button: {
      variants: {
        variant: {
          solid: {
            _hover: { bg: 'colorPalette.hover' },
            _active: { bg: 'colorPalette.active' },
            _expanded: { bg: 'colorPalette.hover' },
          },
        },
      },
    },
    // control outlines read the control border (WCAG 1.4.11), not the decorative one
    input: { variants: { variant: { outline: { borderColor: 'border.control' } } } },
  },
  slotRecipes: {
    // the dialog stacks on the popover level by default, above other libraries' popups: back to
    // modal
    dialog: { slots: [], base: { backdrop: MODAL_Z, positioner: MODAL_Z, content: MODAL_Z } },
    select: {
      slots: [],
      variants: { variant: { outline: { trigger: { borderColor: 'border.control' } } } },
    },
  },
}
