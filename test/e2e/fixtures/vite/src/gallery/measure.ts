// What the gallery spec asks of every component: axe's contrast rule, plus what axe leaves out (a control's outline, a
// checkbox drawn as a circle, text on a gradient). One line per problem, led by the component it sits in.
import axe, { type NodeResult } from 'axe-core'

type Rgba = number[]
const MIN_OUTLINE = 3 // WCAG 2.2 SC 1.4.11
// WCAG exempts a disabled control; a loading one is dimmed the same way
const OFF = '[disabled], [aria-disabled=true], [data-disabled], [data-loading], .Mui-disabled, [class*=disabled], [class*=loading]'
const CONTROLS = 'input:not([type=hidden], [type=file], [type=range]), textarea, select, [role=combobox], [role=checkbox], [role=radio], [role=switch]'

const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
function parse(color: string): Rgba {
  canvas.clearRect(0, 0, 1, 1)
  canvas.fillStyle = color
  canvas.fillRect(0, 0, 1, 1)
  return [...canvas.getImageData(0, 0, 1, 1).data]
}
const over = (top: Rgba, under: Rgba): Rgba => [...[0, 1, 2].map(i => top[i] * (top[3] / 255) + under[i] * (1 - top[3] / 255)), 255]
function ground(element: Element | null): Rgba {
  const layers: Rgba[] = []
  for (let node = element; node; node = node.parentElement) layers.unshift(parse(getComputedStyle(node).backgroundColor))
  return layers.reduce((under, top) => over(top, under), [255, 255, 255, 255])
}
const channel = (value: number) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4)
const luminance = ([red, green, blue]: Rgba) => 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue)
function ratio(first: Rgba, second: Rgba) {
  const [dark, light] = [luminance(first), luminance(second)].sort((a, b) => a - b)
  return (light + 0.05) / (dark + 0.05)
}

// how well a box stands out from what is around it, by its fill or by any line it draws
function standsOut(box: Element): number {
  const around = ground(box.parentElement)
  const style = getComputedStyle(box)
  const lines = [style.borderTopWidth !== '0px' && style.borderTopColor, style.borderBottomWidth !== '0px' && style.borderBottomColor]
  for (const pseudo of ['::before', '::after']) {
    const line = getComputedStyle(box, pseudo) // MUI's underline
    if (line.content !== 'none' && line.borderBottomWidth !== '0px') lines.push(line.borderBottomColor)
  }
  lines.push(/^(\w+\([^)]+\)) 0px 0px 0px [1-9]/.exec(style.boxShadow)?.[1] ?? false)
  const colors = lines.filter(line => typeof line === 'string')
  return Math.max(ratio(ground(box), around), ...colors.map(color => ratio(over(parse(color), around), around)))
}

const partOf = (element: Element | null | undefined, only: string) => element?.closest('[data-gallery]')?.getAttribute('data-gallery') ?? only
const size = (element: Element) => element.getBoundingClientRect()
const shown = (element: Element) => size(element).width > 8 && size(element).height > 8 && !(element instanceof SVGElement) && getComputedStyle(element).opacity !== '0'

async function textProblems(only: string): Promise<string[]> {
  const { violations, incomplete } = await axe.run(document, { runOnly: ['color-contrast'] })
  const onGradient = (node: NodeResult) => node.any[0]?.data?.messageKey === 'bgGradient'
  const nodes = [...violations.flatMap(rule => rule.nodes), ...incomplete.flatMap(rule => rule.nodes).filter(onGradient)]
  return nodes.flatMap(node => {
    const element = document.querySelector(String(node.target[0]))
    if (element?.closest(OFF)) return []
    const { contrastRatio, fgColor, bgColor } = node.any[0].data
    const told = onGradient(node) ? 'is on a gradient' : `${fgColor} on ${bgColor} is ${contrastRatio}`
    return [`${partOf(element, only)}: "${element?.textContent?.trim().slice(0, 24)}" ${told}`]
  })
}

// what a checkbox, radio or switch draws: small, and filled or outlined. None for a chip or a segment, which its text
// tells apart, and for an icon (MUI)
function marks(control: Element, isSwitch: boolean): Element[] {
  const label = control.closest('label') ?? control
  return [control, ...label.querySelectorAll('*')].filter(box => {
    const { borderTopWidth, backgroundColor } = getComputedStyle(box)
    const painted = borderTopWidth !== '0px' || parse(backgroundColor)[3] > 0
    return shown(box) && painted && size(box).height < 36 && size(box).width < 64 && (isSwitch || !box.textContent?.trim())
  })
}

function fieldBoxes(control: Element): Element[] {
  if (size(control).width <= 8) return [] // a form value the library hides
  const parent = control.parentElement!
  return [control, ...parent.children, parent, parent.parentElement!, parent.parentElement!.parentElement!].filter(shown)
}

// how well the tick of a checked box shows, or null when it has none
function tickOf(control: Element): number | null {
  const icon = (control.closest('label') ?? control.parentElement!).querySelector('svg')
  if (!icon || size(icon).width < 6 || !shown(icon.parentElement!)) return null
  // Mantine draws the tick over the input, next to it; Chakra's svg carries the fill itself
  const under = parse(getComputedStyle(control).backgroundColor)[3] > 0 ? ground(control) : ground(icon)
  return ratio(over(parse(getComputedStyle(icon).color), under), under)
}

// the tick of a checked box and the chosen segment: both are lost when they take the colour they are drawn on
function stateProblems(only: string): string[] {
  const ticks = [...document.querySelectorAll('input:checked, [data-state=checked], [data-complete]')].flatMap(control => {
    const told = tickOf(control)
    if (told === null || control.closest(OFF)) return []
    return told < MIN_OUTLINE ? [`${partOf(control, only)}: tick "${control.closest('label')?.textContent?.trim().slice(0, 20) ?? ''}" stands out ${told.toFixed(2)}`] : []
  })
  const segments = [...document.querySelectorAll('[class*=segment-group__indicator], [class*=SegmentedControl-indicator], .ant-segmented-item-selected')].flatMap(chosen => {
    const told = ratio(ground(chosen), ground(chosen.parentElement))
    const lined = /\d/.test(getComputedStyle(chosen).boxShadow) && told > 1
    return told < 1.1 && !lined ? [`${partOf(chosen, only)}: the chosen segment stands out ${told.toFixed(2)}`] : []
  })
  return [...ticks, ...segments]
}

function controlProblem(control: Element, only: string): string[] {
  if (control.closest(`${OFF}, [aria-hidden=true]`)) return []
  const type = control.getAttribute('role') ?? control.getAttribute('type') ?? control.tagName.toLowerCase()
  const isMark = /checkbox|radio|switch/.test(type)
  const isSwitch = isMark && /switch/i.test(type + (control.closest('label') ?? control).outerHTML)
  const boxes = isMark ? marks(control, isSwitch) : fieldBoxes(control)
  if (!boxes.length) return []
  const name = `${partOf(control, only)}: ${isSwitch ? 'switch' : type} "${control.getAttribute('placeholder') ?? control.closest('label')?.textContent?.trim().slice(0, 20) ?? ''}"`
  // a checked box on a pale tint is told by its tick
  const tick = control.matches('input:checked') ? (tickOf(control) ?? 0) : 0
  const best = Math.max(tick, ...boxes.map(standsOut))
  const square = boxes[0]
  const isCircle = type === 'checkbox' && !isSwitch && parseFloat(getComputedStyle(square).borderTopLeftRadius) >= size(square).width * 0.4
  return [...(best < MIN_OUTLINE ? [`${name} stands out ${best.toFixed(2)}`] : []), ...(isCircle ? [`${name} is a circle`] : [])]
}

export async function measure(): Promise<string[]> {
  const only = new URLSearchParams(location.search).get('only') ?? 'page'
  // an overlay that never opened would pass every rule
  const pictures = [...document.querySelectorAll('input, img, svg, [class*=oader]')]
  if (!document.body.innerText.trim() && !pictures.some(picture => size(picture).width > 8)) return [`${only}: shows nothing`]
  const controls = [...document.querySelectorAll(CONTROLS)].flatMap(control => controlProblem(control, only))
  return [...new Set([...(await textProblems(only)), ...controls, ...stateProblems(only)])].sort()
}
