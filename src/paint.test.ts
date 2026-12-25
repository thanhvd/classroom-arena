import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import type { Cue, Scene } from './games'
import { recorder } from './games/recorder'
import { flashAt, scenePainter, shakeAt } from './paint'

const STEP = 1 / 240
const times = Array.from({ length: 240 * 4 }, (_, i) => i * STEP)
/** Runs of times in which the value is not zero. */
const starts = (values: number[]) => times.filter((_, i) => values[i] !== 0 && !values[i - 1])

describe('one shake', () => {
  const cues = [{ at: 1, shake: 1 }]
  const way = times.map((time) => shakeAt(cues, time))

  test('begins at its moment, moves by at most 2.5%, and is over within half a second', () => {
    expect(times.filter((_, i) => way[i] !== 0)[0]).toBeCloseTo(1, 1)
    expect(Math.max(...way.map(Math.abs))).toBeCloseTo(0.025, 3)
    for (const [i, time] of times.entries()) if (time < 1 || time >= 1.5) expect(way[i]).toBe(0)
  })

  test('passes a point beside it at most once in each direction', () => {
    for (let point = -0.025; point <= 0.025; point += 0.0011) {
      const crossings = way.filter((x, i) => i > 0 && x > point !== way[i - 1]! > point).length
      expect(crossings).toBeLessThanOrEqual(2)
    }
  })
})

test('a flash is brightest at its moment, fades, and is over within half a second', () => {
  const light = times.map((time) => flashAt([{ at: 1, flash: 1 }], time))
  expect(Math.max(...light)).toBeCloseTo(0.45, 1)
  const lit = light.filter((value) => value > 0)
  expect(lit).toEqual([...lit].sort((a, b) => b - a))
  expect(flashAt([{ at: 1, flash: 1 }], 0.99)).toBe(0)
  expect(flashAt([{ at: 1, flash: 1 }], 1.5)).toBe(0)
  expect(flashAt([{ at: 1, flash: 0.5 }], 1)).toBeCloseTo(0.225)
})

test('whatever a game asks for, there is one shake and one flash in a second', () => {
  const cues: Cue[] = Array.from({ length: 40 }, (_, i) => ({ at: i / 10, shake: 1, flash: 5 }))
  const light = times.map((time) => flashAt(cues, time))
  expect(starts(light)).toHaveLength(4)
  expect(Math.max(...light)).toBeLessThanOrEqual(0.45)
  const moved = times.map((time) => Math.abs(shakeAt(cues, time)) > 1e-9)
  for (let second = 0; second < 4; second++) {
    expect(moved.slice((second + 0.5) * 240, (second + 1) * 240)).not.toContain(true)
    expect(moved.slice(second * 240, (second + 0.5) * 240)).toContain(true)
  }
})

test('a cue without shake or flash, such as a tick, holds none of them up', () => {
  expect(flashAt([{ at: 1, sound: 'tick' }, { at: 1.1, flash: 1 }], 1.1)).toBeCloseTo(0.45)
})

describe('the painter', () => {
  beforeAll(() => {
    vi.stubGlobal('devicePixelRatio', 1)
    vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => 'x' }))
  })
  afterAll(() => void vi.unstubAllGlobals())

  /** Where a text at 100, 100 lands at a moment, and whether the picture is lit up. */
  function paintAt(time: number, shake: number, flash: number, [width, height] = [800, 500]) {
    const { view, texts, boxes } = recorder(width, height)
    const canvas = { clientWidth: width, clientHeight: height, getContext: () => view.ctx }
    const scene: Scene = {
      seconds: 8,
      beats: [],
      cues: [{ at: 1, shake: 1, flash: 1 }],
      draw: ({ ctx }) => ctx.fillText('x', 100, 100),
    }
    scenePainter(canvas as unknown as HTMLCanvasElement, scene)(time, { shake, flash })
    const [x, y] = texts[0]!.at(0, 0)
    return { moved: Math.hypot(x - 100, y - 100), lit: boxes.length > 0 }
  }

  test('moves the picture as far as the setting says, and not at all at 0', () => {
    const [full, half, none] = [1, 0.5, 0].map((shake) => paintAt(1.09, shake, 0).moved)
    expect(full).toBeGreaterThan(10)
    expect(half).toBeCloseTo(full! / 2)
    expect(none).toBe(0)
    expect(paintAt(0.9, 1, 1)).toEqual({ moved: 0, lit: false })
  })

  test('moves a very large picture no further than 20 px', () => {
    const ways = times.map((time) => paintAt(time, 1, 0, [3840, 2000]).moved)
    expect(Math.max(...ways)).toBeCloseTo(20, 0)
  })

  test('lights it up only when that is not turned off', () => {
    expect(paintAt(1.05, 0, 1).lit).toBe(true)
    expect(paintAt(1.05, 1, 0).lit).toBe(false)
  })
})
