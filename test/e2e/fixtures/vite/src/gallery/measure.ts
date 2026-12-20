// What the gallery spec asks of every component: axe's contrast rule, plus what axe leaves out (a control's outline, a
// checkbox drawn as a circle, text on a gradient). One line per problem, led by the component it sits in.
import axe, { type NodeResult } from 'axe-core'

type Rgba = number[]
const MIN_OUTLINE = 3 // WCAG 2.2 SC 1.4.11
const MIN_DISABLED = 3 // tw-fuse's disabledForeground, on muted and on the page
// WCAG exempts a disabled control; a loading one is dimmed the same way
const OFF = '[disabled], [aria-disabled=true], [data-disabled], [data-loading], .Mui-disabled, [class*=disabled], [class*=loading]'
const LOADING = '[data-loading], [class*=loading]'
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

async function textProblems(only: string, minimum: number): Promise<string[]> {
  const { violations, incomplete } = await axe.run(document, { runOnly: ['color-contrast'] })
  const onGradient = (node: NodeResult) => node.any[0]?.data?.messageKey === 'bgGradient'
  const nodes = [...violations.flatMap(rule => rule.nodes), ...incomplete.flatMap(rule => rule.nodes).filter(onGradient)]
  return nodes.flatMap(node => {
    const element = document.querySelector(String(node.target[0]))
    if (element?.closest(OFF)) return []
    const { contrastRatio, fgColor, bgColor } = node.any[0].data
    if (!onGradient(node) && contrastRatio >= minimum) return []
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

// text and its ground as painted: an opacity on the way up fades both into what lies behind
function painted(node: Element): Rgba[] {
  let back = ground(node)
  let text = over(parse(getComputedStyle(node).color), back)
  for (let box: Element | null = node; box; box = box.parentElement) {
    const alpha = parseFloat(getComputedStyle(box).opacity)
    if (alpha >= 1) continue
    const behind = ground(box.parentElement)
    const fade = (color: Rgba) => over([color[0], color[1], color[2], alpha * 255], behind)
    ;[text, back] = [fade(text), fade(back)]
  }
  return [text, back]
}

// WCAG exempts disabled text; tw-fuse keeps it at 3:1, so a disabled button still tells what it would do
function disabledProblems(only: string): string[] {
  const boxes = [...document.querySelectorAll(OFF)].filter(box => !box.closest(LOADING)).flatMap(box => [box, ...box.querySelectorAll('*')])
  const value = (node: Element) => (node.matches('input:not([type=checkbox], [type=radio]), textarea') ? (node as HTMLInputElement).value : '')
  const visible = (node: Element) => shown(node) && node.checkVisibility({ visibilityProperty: true }) && !node.closest('[aria-hidden=true]')
  const texts = [...new Set(boxes)].filter(node => (ownText(node) || value(node)) && visible(node))
  return texts.flatMap(node => {
    const [text, back] = painted(node)
    const told = ratio(text, back)
    const label = (node.textContent?.trim() || value(node)).slice(0, 24)
    return told < MIN_DISABLED ? [`${partOf(node, only)}: disabled "${label}" is ${told.toFixed(2)}`] : []
  })
}

/** minimum: text contrast; 4.5 at rest, less under a pointer, where libraries lay a translucent tint over */
export async function measure(minimum = 4.5): Promise<string[]> {
  const only = new URLSearchParams(location.search).get('only') ?? 'page'
  // an overlay that never opened would pass every rule
  const pictures = [...document.querySelectorAll('input, img, svg, [class*=oader]')]
  if (!document.body.innerText.trim() && !pictures.some(picture => size(picture).width > 8)) return [`${only}: shows nothing`]
  const controls = [...document.querySelectorAll(CONTROLS)].flatMap(control => controlProblem(control, only))
  return [...new Set([...(await textProblems(only, minimum)), ...controls, ...stateProblems(only), ...disabledProblems(only)])].sort()
}

// Keyboard focus shows as a change in what an element, or a box around it, draws besides its text
function drawn(box: Element): string[] {
  const colors: string[] = []
  for (const pseudo of [null, '::before', '::after']) {
    const style = getComputedStyle(box, pseudo)
    if (pseudo && style.content === 'none') continue
    if (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0) colors.push(`outline ${style.outlineColor}`)
    for (const [, color, size] of style.boxShadow.matchAll(/(\w+\([^)]+\)) 0px 0px 0px (\d+)/g)) if (Number(size) > 0) colors.push(`ring ${color}`)
    for (const side of ['Top', 'Bottom'] as const) if (style[`border${side}Width`] !== '0px') colors.push(`border ${style[`border${side}Width`]} ${style.transform} ${style[`border${side}Color`]}`)
    if (parse(style.backgroundColor)[3] > 0) colors.push(`fill ${style.backgroundColor}`)
  }
  return colors
}
const colorOf = (line: string) => line.slice(line.search(/(\w+\([^()]*\)|#\w+)$/))
const around = (control: Element): Element[] => {
  const label = control.closest('label')
  const parents = [control.parentElement, control.parentElement?.parentElement, control.parentElement?.parentElement?.parentElement]
  return [...new Set([control, ...control.querySelectorAll('*'), ...(label?.querySelectorAll('*') ?? []), ...parents.filter(parent => parent && !parent.matches('[data-gallery], main')), ...(control.parentElement?.children ?? [])])].filter(box => box !== null && box !== undefined) as Element[]
}
const atRest = new Map<Element, string[]>()
// an overlay page: its popup sits in a portal, outside the gallery
const overlay = () => new URLSearchParams(location.search).get('only')
const scope = () => (overlay() ? 'body' : '[data-gallery]')
export function rememberRest() {
  // an overlay can open with focus inside: start from no focus
  ;(document.activeElement as HTMLElement | null)?.blur()
  for (const box of document.querySelectorAll(`${scope()} *`)) atRest.set(box, drawn(box))
}
export function focusProblem(): string | null {
  const control = document.activeElement
  if (!control || control === document.body || !control.closest(scope())) return null
  // a focus trap with nothing to focus takes its own box: not a control
  if (control.matches('[role=dialog], [role=alertdialog], [tabindex="-1"]:not([role])')) return null
  const told = around(control).flatMap(box => {
    const rest = atRest.get(box) ?? []
    const under = ground(box.parentElement)
    return drawn(box).filter(line => !rest.includes(line)).map(line => ratio(over(parse(colorOf(line)), under), under))
  })
  const best = Math.max(1, ...told)
  const text = control.getAttribute('aria-label') ?? control.getAttribute('placeholder') ?? control.textContent ?? ''
  const name = `${partOf(control, overlay() ?? '')}: ${control.getAttribute('role') ?? control.tagName.toLowerCase()} "${text.trim().slice(0, 20)}" ${String(control.className).split(' ').filter(part => /[A-Za-z]{4}/.test(part)).slice(-2).join('.')}`
  return best < MIN_OUTLINE ? `${name} shows focus at ${best.toFixed(2)}` : null
}

// On an overlay page, every frame of an animation from the first one: its text reads no worse than at rest (the fade
// aside), so a popup that zooms or slides in shows no other colours on its way
const worst = new Map<Element, number>()
let frames = 0
let recording = Boolean(overlay())
const ownText = (node: Element) => [...node.childNodes].some(child => child.nodeType === Node.TEXT_NODE && child.textContent?.trim())
const readability = (node: Element) => ratio(over(parse(getComputedStyle(node).color), ground(node)), ground(node))
function record() {
  if (!recording) return
  for (const animation of document.getAnimations()) {
    const target = (animation.effect as KeyframeEffect | null)?.target
    const texts = target ? [target, ...target.querySelectorAll('*')].filter(ownText) : []
    if (animation.playState !== 'running' || !texts.length) continue
    frames++
    for (const node of texts) worst.set(node, Math.min(worst.get(node) ?? Infinity, readability(node)))
  }
  requestAnimationFrame(record)
}
requestAnimationFrame(record)
export function openingProblems(): { frames: number; problems: string[] } {
  recording = false
  const problems = [...worst].flatMap(([node, told]) => {
    const worse = node.isConnected && !node.closest(OFF) && told < 4.5 && told < readability(node) - 0.01
    return worse ? [`${partOf(node, overlay() ?? '')}: "${node.textContent?.trim().slice(0, 24)}" is ${told.toFixed(2)} while opening`] : []
  })
  return { frames, problems: [...new Set(problems)] }
}
