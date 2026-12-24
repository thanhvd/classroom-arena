import { describe, expect, test } from 'vitest'
import css from './styles.css?raw'

const [lightBlock = '', darkBlock = ''] = css.match(/:root(\[data-theme='dark'\])? \{[^}]*--page[^}]*\}/g) ?? []
const rules = css.replace(lightBlock, '').replace(darkBlock, '')

const TEXT_PAIRS = [
  ['text', 'page'],
  ['text', 'surface'],
  ['text-soft', 'page'],
  ['text-soft', 'surface'],
  ['danger', 'page'],
  ['danger', 'surface'],
  ['on-accent', 'accent'],
  ['on-selected', 'selected'],
  ['on-note', 'note'],
  ['on-board', 'board'],
  ['on-message', 'message'],
]

// Outlines of controls and the focus ring (WCAG 1.4.11).
const SHAPE_PAIRS = [
  ['line-strong', 'page'],
  ['line-strong', 'surface'],
  ['focus', 'page'],
  ['focus', 'surface'],
  ['accent', 'surface'],
]

describe.each([
  ['light', lightBlock],
  ['dark', darkBlock],
])('%s theme', (_, block) => {
  const colors = new Map([...block.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]!]))
  const contrast = (a = '', b = '') => {
    const [low, high] = [luminance(colors.get(a)!), luminance(colors.get(b)!)].sort((x, y) => x - y)
    return (high! + 0.05) / (low! + 0.05)
  }

  test.each(TEXT_PAIRS)('%s on %s reaches 4.5:1', (text, background) => {
    expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5)
  })

  test.each(SHAPE_PAIRS)('%s on %s reaches 3:1', (shape, background) => {
    expect(contrast(shape, background)).toBeGreaterThanOrEqual(3)
  })
})

// Rules with a background that never holds text.
const WITHOUT_TEXT = [
  '.backdrop',
  '.dialog::backdrop',
  '.switch-track::before',
  "[aria-checked='true'] .switch-track",
  "[aria-checked='true'] .switch-track::before",
]

test('every pair the stylesheet uses is a checked pair', () => {
  const checked = TEXT_PAIRS.map((pair) => pair.join(' on '))
  const plain = rules.replace(/\/\*.*?\*\//gs, '')
  const used = [...plain.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, selector = '', body = '']) => {
    const text = body.match(/(?<![\w-])color: ([^;]+);/)?.[1]
    const background = body.match(/background(?:-color)?: ([^;]+);/)?.[1]
    if ((!text && !background) || WITHOUT_TEXT.includes(selector.trim())) return []
    // A rule that sets only one of the two is taken with the color of the body for the other.
    const pair = `${text ?? 'var(--text)'} on ${background ?? 'var(--page)'}`
    return pair.replace(/var\(--([\w-]+)\)/g, '$1')
  })
  expect(used).toContain('on-note on note')
  expect(checked).toEqual(expect.arrayContaining(used))
})

test('colors are written only in the two theme blocks', () => {
  expect(rules).not.toMatch(/#[0-9a-f]{3,8}\b|rgb|hsl/i)
})

function luminance(hex: string) {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
