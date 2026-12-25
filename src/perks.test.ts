import { afterEach, expect, test, vi } from 'vitest'
import { dealPerks, PERKS } from './perks'

afterEach(() => vi.restoreAllMocks())

test('in all possible deals each card lies equally often at each place, and never twice in a set', () => {
  // The shuffle of seven asks for a number below 7, then below 6, and so on.
  let rest = 0
  let below = 0
  vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
    ;(array as Uint32Array)[0] = rest % below
    rest = Math.floor(rest / below--)
    return array
  })
  const all = 7 * 6 * 5 * 4 * 3 * 2
  const counts: Record<string, number> = {}
  for (let i = 0; i < all; i++) {
    rest = i
    below = 7
    const set = dealPerks()
    expect(new Set(set).size).toBe(3)
    set.forEach(({ title }, place) => (counts[`${title} ${place}`] = (counts[`${title} ${place}`] ?? 0) + 1))
  }
  expect(Object.keys(counts)).toHaveLength(7 * 3)
  expect(new Set(Object.values(counts))).toEqual(new Set([all / 7]))
})

test('seven cards with their own title and text, none with a number of points or an effect in the app', () => {
  expect(PERKS).toHaveLength(7)
  expect(new Set(PERKS.map(({ title }) => title)).size).toBe(7)
  expect(new Set(PERKS.map(({ text }) => text)).size).toBe(7)
  for (const { title, text } of PERKS) expect(title + text).not.toMatch(/\d|nhân đôi|gấp đôi|tự động|miễn/i)
  expect(PERKS.find(({ title }) => title.includes('điểm'))!.text).toContain('Thầy cô quyết định')
  expect(PERKS.find(({ title }) => title.includes('thay'))!.text).toContain('vẫn tính cho người được gọi')
})
