import { describe, expect, test } from 'vitest'
import type { Player, Scene } from '../games'
import { recorder, seededRandom, somePlayers } from './recorder'
import { FAINT, wheel } from './wheel'

/** The names on the wheel: angles are found from the picture, not from the code of the wheel. */
function look(scene: Scene, time: number, width = 800, height = 500) {
  const { view, texts } = recorder(width, height)
  scene.draw(view, time)
  const onWheel = texts.filter(({ from }) => from(0, 0)[0] !== 0) // others are written straight on the canvas
  const names = onWheel.map(({ text, at, size, alpha }) => {
    const [x, y] = at(0, 0)
    const [toX, toY] = at(1, 0)
    // Names run from the center to the rim, so their direction is that of their sector.
    return { text, size, at, x, y, alpha, angle: Math.atan2(toY - y, toX - x) }
  })
  return names
}

/** The sector at the pointer, which is at angle 0, and how far it is from there in sectors. */
function atPointer(scene: Scene, time: number, count: number) {
  const nearest = look(scene, time).sort((a, b) => Math.abs(a.angle) - Math.abs(b.angle))[0]!
  return { number: parseInt(nearest.text), off: (Math.abs(nearest.angle) / (2 * Math.PI)) * count }
}

const stopsOf = (scene: Scene, winners: Player[]) =>
  scene.beats.filter(({ text }) => winners.some(({ name }) => text.includes(name)))

describe('stops on the winners', () => {
  test.each([1, 2, 3, 12, 35, 60])('each of %i students can win', (count) => {
    const players = somePlayers(count, (i) => `Trần Em ${String.fromCharCode(65 + (i % 26))}${i}x`)
    for (const winner of players) {
      const scene = wheel.prepare(players, [winner], 8)
      const [stop] = stopsOf(scene, [winner])
      for (const time of [stop!.at, scene.seconds]) {
        const { number, off } = atPointer(scene, time, count)
        expect(number).toBe(winner.number)
        expect(off).toBeLessThan(0.31) // well inside: the edge is at 0.5
        expect(scene.label!(time)).toBe(`${winner.number}. ${winner.name}`)
      }
      expect(atPointer(scene, stop!.at, count)).toEqual(atPointer(scene, scene.seconds, count))
      expect(scene.seconds - stop!.at).toBeGreaterThan(0.99)
    }
  })

  test.each([[2, 3], [3, 3], [2, 60], [3, 60]])('%i winners of %i, in their order', (size, count) => {
    for (let round = 0; round < 20; round++) {
      const players = somePlayers(count, (i) => `Trần Em ${i}x`)
      const winners = [...players].sort(() => Math.random() - 0.5).slice(0, size)
      for (const seconds of [8, 15, 20]) {
        const scene = wheel.prepare(players, winners, seconds)
        const stops = stopsOf(scene, winners)
        expect(stops).toHaveLength(size)
        stops.forEach(({ at }, i) => {
          expect(atPointer(scene, at, count).number).toBe(winners[i]!.number)
          expect(atPointer(scene, at + 0.95, count).number).toBe(winners[i]!.number)
        })
      }
    }
  })

  test('each stop marks its student, and earlier marks stay', () => {
    const players = somePlayers(35, (i) => `Trần Em ${i}x`)
    const winners = [players[30]!, players[4]!, players[17]!]
    const scene = wheel.prepare(players, winners, 15)
    stopsOf(scene, winners).forEach(({ at }, i) => {
      const { view, outlines, boxes, texts } = recorder(800, 500)
      scene.draw(view, at)
      const widest = Math.max(...outlines.map(({ width }) => width))
      const marked = outlines.filter(({ width }) => width === widest).map(({ angle }) => angle.toFixed(6))
      const sectors = look(scene, at).filter(({ text }) => winners.slice(0, i + 1).some(({ number }) => parseInt(text) === number))
      expect(marked.sort()).toEqual(sectors.map(({ angle }) => angle.toFixed(6)).sort())
      // The earlier ones are also listed, in their order.
      expect(boxes).toHaveLength(i)
      expect(texts.slice(35).map(({ text }) => parseInt(text))).toEqual(winners.slice(0, i).map(({ number }) => number))
    })
  })

  test('at the end each picked name is in the picture, beside pointer, picked sector and neighbors', () => {
    const inside = ([x, y]: [number, number], width: number, height: number) =>
      x >= 0 && y >= 0 && x <= width && y <= height
    // Pictures at 320 x 640, 568 x 320, 1280 x 720 and 1920 x 1080, and a square one.
    for (const [width, height] of [[304, 380], [304, 200], [330, 210], [1264, 480], [1900, 840], [400, 400]] as const) {
      for (const count of [3, 12, 20, 21, 25, 35, 50, 60]) {
        for (const name of [(i: number) => `Trần Em ${i}x`, () => 'W'.repeat(70)]) {
          const players = somePlayers(count, name)
          for (const size of [2, 3]) {
            const winners = [...players].sort(() => Math.random() - 0.5).slice(0, size)
            const scene = wheel.prepare(players, winners, 8)
            const { view, texts, boxes } = recorder(width, height, size === 3 ? 1.5 : 1)
            scene.draw(view, 8)
            for (const { number } of winners) {
              const seen = texts.filter(({ text, corners }) => parseInt(text) === number && corners.every((corner) => inside(corner, width, height)))
              expect(seen.length, `${number} of ${count} at ${width} x ${height}`).toBeGreaterThan(0)
              for (const { text } of seen) expect(text).toMatch(/^\d+\. \S/)
            }
            // Each earlier one has its box in a large class, where the picture is closer.
            expect(boxes).toHaveLength(count > 20 ? size - 1 : 0)
            const { from } = texts.find(({ from }) => from(0, 0)[0] !== 0)!
            const [centerX, centerY] = from(0, 0)
            const radius = Math.min(height / 2, width / 2.15) - 4
            const tip = Math.min(width / 2, width - 4 - radius * 1.15) + radius * 0.88
            for (const { corners } of boxes) {
              const [[left, top], , [right, bottom]] = corners as [[number, number], unknown, [number, number]]
              expect(inside([left, top], width, height) && inside([right, bottom], width, height)).toBe(true)
              let nearest = Infinity // in sectors from the pointer
              let onPointer = false
              for (let x = left; x <= right; x += 2) {
                for (let y = top; y <= bottom; y += 2) {
                  nearest = Math.min(nearest, Math.abs(Math.atan2(y - centerY, x - centerX)) / ((2 * Math.PI) / count))
                  onPointer ||= x >= tip && Math.abs(y - height / 2) <= radius * 0.1
                }
              }
              expect(nearest).toBeGreaterThan(1.8) // the neighbor ends at 1.5, and the wheel may stop 0.3 off
              expect(onPointer).toBe(false)
            }
          }
        }
      }
    }
  })

  test('the winner is the same in every size of the picture', () => {
    const players = somePlayers(60)
    const scene = wheel.prepare(players, [players[41]!], 8)
    for (const [width, height] of [[304, 200], [1900, 800], [500, 900]] as const) {
      const { text } = look(scene, 8, width, height).sort((a, b) => Math.abs(a.angle) - Math.abs(b.angle))[0]!
      expect(text).toMatch(/^42\./)
    }
  })
})

test('the live name is that of the sector at the pointer at any time', () => {
  const players = somePlayers(35)
  const scene = wheel.prepare(players, [players[3]!, players[30]!], 15)
  for (let time = 0; time <= 15; time += 0.0173) {
    const { number, off } = atPointer(scene, time, 35)
    if (off < 0.499) expect(parseInt(scene.label!(time))).toBe(number)
  }
})

test.each([8, 15, 20])('at the text before the stop nobody can say how far the wheel still turns (%i seconds)', (seconds) => {
  const { random } = Math
  Math.random = seededRandom(seconds)
  const players = somePlayers(12)
  const turns = 600
  /** How often the wheel stops this many sectors after the one that is at the pointer when the text comes. */
  const further = Array<number>(12).fill(0)
  for (let turn = 0; turn < turns; turn++) {
    const winner = players[Math.floor(Math.random() * 12)]!
    const scene = wheel.prepare(players, [winner], seconds)
    const [slow, stop] = scene.beats.slice(-2) as [Scene['beats'][number], Scene['beats'][number]]
    expect(slow.text).toContain('Chậm dần')
    further[(parseInt(scene.label!(slow.at)) - winner.number + 12) % 12]!++
    // Time for the first text, and time for suspense.
    expect(slow.at).toBeGreaterThan(seconds / 3)
    expect(slow.at).toBeLessThan((seconds * 2) / 3)
    expect(stop.at - slow.at).toBeGreaterThan(1.9)
  }
  Math.random = random
  // With a fixed moment 52 to 84%. At 8 seconds the best guess is right in 17%, otherwise in 8%, which is chance.
  expect(Math.max(...further) / turns).toBeLessThan(seconds === 8 ? 0.22 : 0.13)
})

test('it moves only forward and without jumps', () => {
  const players = somePlayers(12)
  for (const [seconds, size] of [[8, 1], [8, 3], [20, 1], [20, 3]] as const) {
    const scene = wheel.prepare(players, players.slice(0, size), seconds)
    let last = look(scene, 0)[0]!.angle
    for (let time = 0; time <= seconds; time += 0.01) {
      const { angle } = look(scene, time)[0]!
      const step = (angle - last + 4 * Math.PI) % (2 * Math.PI)
      last = angle
      if (step > 6.28) continue // rounding while it stands still
      expect(step / (2 * Math.PI) / 0.01).toBeLessThan(3) // turns per second
    }
  }
})

test('names are clear while they can be read, and too faint to flash while they pass quickly', () => {
  for (const [count, size] of [[1, 1], [3, 1], [12, 1], [12, 3], [60, 1], [60, 3]] as const) {
    const players = somePlayers(count)
    const scene = wheel.prepare(players, players.slice(0, size), 8)
    const alphaAt = (time: number) => new Set(look(scene, time).map(({ alpha }) => alpha))
    for (const { at } of stopsOf(scene, players.slice(0, size))) expect(alphaAt(at)).toEqual(new Set([1]))
    expect(alphaAt(0)).toEqual(new Set([1]))
    for (let time = 0; time < 7.9; time += 0.05) {
      const [before, after] = [look(scene, time)[0]!, look(scene, time + 0.05)[0]!]
      const turned = (after.angle - before.angle + 4 * Math.PI) % (2 * Math.PI)
      const passed = turned > 6.28 ? 0 : ((turned / (2 * Math.PI)) * count) / 0.05 // names per second
      if (passed > 2.5) expect(Math.min(before.alpha, after.alpha)).toBe(FAINT)
    }
  }
})

test('names: last two words up to 20 students, given name above', () => {
  const name = (i: number) => `Nguyễn Thị Khánh Vy${i}`
  const drawn = (count: number) => look(wheel.prepare(somePlayers(count, name), [], 15), 0).map(({ text }) => text)
  expect(drawn(12)[0]).toBe('1. Khánh Vy0')
  expect(drawn(20)).toHaveLength(20)
  expect(drawn(20)[19]).toBe('20. Khánh Vy19')
  expect(drawn(35)).toHaveLength(35)
  expect(drawn(35)[34]).toBe('35. Vy34')
})

test('with many students the picture is closer when the wheel stops, and whole before', () => {
  const players = somePlayers(60, (i) => `Trần Văn ${['Phương', 'An', 'Quỳnh'][i % 3]}`)
  const scene = wheel.prepare(players, [players[0]!], 8)
  // The picture of a stage at 1280 x 720. The size on the screen includes the zoom.
  const sizeAt = (time: number) => {
    const { at, size } = look(scene, time, 1280, 490).find(({ text }) => text.startsWith('1.'))!
    const [[x, y], [toX, toY]] = [at(0, 0), at(0, size)]
    return Math.hypot(toX - x, toY - y)
  }
  expect(sizeAt(2)).toBeCloseTo(sizeAt(0))
  expect(sizeAt(scene.beats.at(-1)!.at)).toBeGreaterThanOrEqual(24)
})

describe('ticks and stops', () => {
  const ticksOf = (scene: Scene) => scene.cues!.filter(({ sound }) => sound === 'tick').map(({ at }) => at)

  test.each([1, 12, 60])('with %i students each tick is a sector passing, and they get slower', (count) => {
    const players = somePlayers(count)
    const scene = wheel.prepare(players, [players[0]!], 8)
    const ticks = ticksOf(scene)
    expect(ticks.length).toBeGreaterThan(1)
    for (const at of ticks) {
      const [before, after] = [at - 0.006, at + 0.001].map((time) => {
        const edges = look(scene, time).map(({ angle }) => (angle / (2 * Math.PI)) * count - 0.5)
        return edges[0]! - Math.floor(edges[0]!)
      })
      expect(after!, `at ${at}`).toBeLessThan(before!) // the edge has just passed angle 0
    }
    const gaps = ticks.slice(1).map((at, i) => at - ticks[i]!)
    expect(Math.min(...gaps)).toBeGreaterThan(0.059)
    const slowing = gaps.slice(-5)
    expect(slowing).toEqual([...slowing].sort((a, b) => a - b))
  })

  test('it is still after each stop, which has one shake and one flash', () => {
    const players = somePlayers(35, (i) => `Trần Em ${i}x`)
    const winners = [players[30]!, players[4]!, players[17]!]
    const scene = wheel.prepare(players, winners, 8)
    const stops = stopsOf(scene, winners).map(({ at }) => at)
    expect(scene.cues!.filter(({ shake, flash }) => shake && flash).map(({ at }) => at)).toEqual(stops)
    for (const stop of stops) expect(ticksOf(scene).filter((at) => at > stop && at < stop + 0.99)).toEqual([])
  })
})

test('larger text makes the names of a small class larger, as far as they fit', () => {
  const sizes = [1, 1.25, 1.5].map((textScale) => {
    const { view, texts } = recorder(800, 500, textScale)
    wheel.prepare(somePlayers(3, () => 'An'), [], 15).draw(view, 0)
    return texts[0]!.size
  })
  expect(sizes[1]! / sizes[0]!).toBeCloseTo(1.25)
  expect(sizes[2]! / sizes[0]!).toBeCloseTo(1.5)
})

test.each([1, 2, 3, 5, 12, 20, 21, 35, 60])('no name crosses its sector or the wheel with %i', (count) => {
  const long = ['W'.repeat(70), 'Nguyễn Phan Hoàng Gia Bảo Long Thành Đạt', 'An']
  const players = somePlayers(count, (i) => long[i % 3]!).map((one) => ({ ...one, shortName: one.name }))
  const [width, height] = [600, 400]
  const radius = height / 2 - 4
  for (const { text, size, at } of look(wheel.prepare(players, [], 15), 0, width, height)) {
    const length = text.length * 0.65 * size
    const middle = ((parseInt(text) - 1) * 2 * Math.PI) / count
    for (const [dx, dy] of [[0, -0.55], [0, 0.55], [-length, -0.55], [-length, 0.55]] as const) {
      const [x, y] = at(dx, dy * size)
      const [fromX, fromY] = [x - width / 2, y - height / 2]
      expect(Math.hypot(fromX, fromY)).toBeLessThan(radius)
      const off = Math.atan2(fromY, fromX) - middle
      expect(Math.abs(Math.atan2(Math.sin(off), Math.cos(off)))).toBeLessThanOrEqual(Math.PI / count + 1e-6)
    }
  }
})
