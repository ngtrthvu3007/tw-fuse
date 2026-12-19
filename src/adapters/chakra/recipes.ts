const MODAL_Z = { '--dialog-z-index': 'zIndex.modal' }

// control outlines read the control border (WCAG 1.4.11), not the decorative one
const CONTROL = { borderColor: 'border.control' }
const outlined = <Styles>(outline: Styles) => ({ variants: { variant: { outline } } })
const outlinedSlot = (slot: string) => ({ slots: [], ...outlined({ [slot]: CONTROL }) })
// a checkbox or a radio has its outline in the subtle variant too
const outlinedMark = (slot: string) => {
  const styles = { [slot]: CONTROL }
  return { slots: [], variants: { variant: { outline: styles, subtle: styles } } }
}
const CARD_MARK = { itemIndicator: CONTROL }
const SWITCH_OFF = { control: { bg: 'border.control' } }
// an item reached with the arrow keys is a tint at 60% (1.15:1): a line, as Chakra's listbox draws
const HIGHLIGHT = {
  _highlighted: { outline: '2px solid', outlineOffset: '-2px', outlineColor: 'border.emphasized' },
}
// Chakra draws no focus on a toast or its buttons: the browser's own ring is lost on a coloured toast
const TOAST_FOCUS = { focusVisibleRing: 'outside', focusRingColor: 'currentcolor' }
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
    // Chakra stacks the dialog at popover level, above other libraries' popups: back to modal
    dialog: { slots: [], base: { backdrop: MODAL_Z, positioner: MODAL_Z, content: MODAL_Z } },
    // Chakra's placeholder is this colour at 80%
    select: {
      ...outlinedSlot('trigger'),
      base: { trigger: { _placeholderShown: { color: 'fg.muted' } }, item: HIGHLIGHT },
    },
    menu: { slots: [], variants: { variant: { subtle: { item: HIGHLIGHT } } } },
    toast: {
      slots: [],
      base: {
        root: { focusVisibleRing: 'outside' },
        actionTrigger: TOAST_FOCUS,
        // its icon at 60%, not its colour: the ring takes the toast's text
        closeTrigger: { ...TOAST_FOCUS, color: 'inherit', _icon: { opacity: '0.6' } },
      },
    },
    numberInput: outlinedSlot('input'),
    nativeSelect: outlinedSlot('field'),
    pinInput: outlinedSlot('input'),
    combobox: outlinedSlot('input'),
    datePicker: outlinedSlot('input'),
    dateInput: outlinedSlot('segmentGroup'),
    tagsInput: outlinedSlot('control'),
    colorPicker: outlinedSlot('channelInput'),
    radioGroup: outlinedMark('itemControl'),
    radioCard: {
      slots: [],
      // the description is dimmed on a fill with no room for it; focus is a 20% tint: a ring instead
      base: { itemDescription: { opacity: '1' }, item: { focusVisibleRing: 'outside' } },
      variants: { variant: { subtle: CARD_MARK, solid: CARD_MARK } },
    },
    // half transparent by default
    slider: {
      slots: [],
      base: { thumb: { _focusVisible: { ringColor: 'colorPalette.focusRing' } } },
    },
    // on a solid tag the ring colour is the ground itself
    tag: { slots: [], base: { closeTrigger: { focusRingColor: 'currentcolor' } } },
    checkbox: { ...outlinedMark('control'), base: { control: CHECKBOX_SHAPE } },
    switch: { slots: [], variants: { variant: { solid: SWITCH_OFF, raised: SWITCH_OFF } } },
  },
}
