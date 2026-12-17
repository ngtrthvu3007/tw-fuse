const MODAL_Z = { '--dialog-z-index': 'zIndex.modal' }

// control outlines read the control border (WCAG 1.4.11), not the decorative one
const CONTROL = { borderColor: 'border.control' }
const outlined = <Styles>(outline: Styles) => ({ variants: { variant: { outline } } })
const outlinedSlot = (slot: string) => ({ slots: [], ...outlined({ [slot]: CONTROL }) })
// core/tokens.ts checkboxRadius, as CSS: a larger radius turns a checkbox into a circle
const CHECKBOX_SHAPE = { borderRadius: 'min({radii.l1}, 4px)' }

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
    input: outlined(CONTROL),
    textarea: outlined(CONTROL),
    checkmark: { base: CHECKBOX_SHAPE },
  },
  slotRecipes: {
    // the dialog stacks on the popover level by default, above other libraries' popups: back to
    // modal
    dialog: { slots: [], base: { backdrop: MODAL_Z, positioner: MODAL_Z, content: MODAL_Z } },
    select: outlinedSlot('trigger'),
    numberInput: outlinedSlot('input'),
    nativeSelect: outlinedSlot('field'),
    pinInput: outlinedSlot('input'),
    combobox: outlinedSlot('input'),
    datePicker: outlinedSlot('input'),
    dateInput: outlinedSlot('segmentGroup'),
    tagsInput: outlinedSlot('control'),
    radioGroup: outlinedSlot('itemControl'),
    checkbox: { ...outlinedSlot('control'), base: { control: CHECKBOX_SHAPE } },
  },
}
