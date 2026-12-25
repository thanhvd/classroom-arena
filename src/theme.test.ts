import { describe, expect, test } from 'vitest'
import css from './styles.css?raw'
import { FAINT } from './games/wheel'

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
  ['on-selected', 'page'],
  ['on-selected', 'surface'],
  ['on-note', 'note'],
  ['on-board', 'board'],
  ['on-board', 'water'],
  ['on-message', 'message'],
  ['on-danger', 'danger'],
]

// Outlines of controls and the focus ring (WCAG 1.4.11).
const SHAPE_PAIRS = [
  ['line-strong', 'page'],
  ['line-strong', 'surface'],
  ['focus', 'page'],
  ['focus', 'surface'],
  ['accent', 'surface'],
  ['pointer', 'page'],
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
  '.progress',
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

describe('student colors, which both themes share', () => {
  const colors = [...lightBlock.matchAll(/--student-\d+: (#[0-9a-f]{6});/g)].map((m) => m[1]!)
  const [white] = lightBlock.match(/(?<=--on-student: )#\w+/)!

  test('there are ten, and none is changed in the dark theme', () => {
    expect(new Set(colors).size).toBe(10)
    expect(darkBlock).not.toContain('student')
  })

  test('text on them reaches 4.5:1', () => {
    for (const color of colors) {
      expect((luminance(white) + 0.05) / (luminance(color) + 0.05)).toBeGreaterThanOrEqual(4.5)
    }
  })

  // WCAG 2.3.1: a flash is a change of relative luminance by 0.1 or more, or of a saturated red.
  test('they do not flash when they pass quickly', () => {
    // With the white of names and lines at the strength they have while they pass quickly.
    const faint = (color: string) =>
      '#' + [1, 3, 5].map((i) => {
        const channel = parseInt(color.slice(i, i + 2), 16)
        return Math.round(channel + (255 - channel) * FAINT).toString(16).padStart(2, '0')
      }).join('')
    const all = [...colors, ...colors.map(faint)].map(luminance)
    expect(white).toBe('#ffffff')
    expect(Math.max(...all) - Math.min(...all)).toBeLessThan(0.1)
    for (const color of colors) {
      const [r, g, b] = channels(color) as [number, number, number]
      expect(r / (r + g + b)).toBeLessThan(0.8)
    }
  })
})

test('colors are written only in the two theme blocks', () => {
  expect(rules).not.toMatch(/#[0-9a-f]{3,8}\b|rgb|hsl/i)
})

function channels(hex: string) {
  return [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
}

function luminance(hex: string) {
  const [r = 0, g = 0, b = 0] = channels(hex)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
