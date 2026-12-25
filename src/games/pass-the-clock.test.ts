import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import type { Player, Scene } from '../games'
import { JUMP, passTheClock, planPasses } from './pass-the-clock'
import { recorder, seededRandom, somePlayers, type Drawn } from './recorder'
import { shuffled } from './tools'

// The same turns on every computer. Not with a spy: it would remember millions of calls until the memory is full.
const { random } = Math
const startWith = (seed: number) => void (Math.random = seededRandom(seed))
beforeEach(() => startWith(1))
afterEach(() => void (Math.random = random))

/** Names of the same length, so that nothing in the picture depends on them. */
const named = (count: number) => somePlayers(count, (i) => `Trần Em ${String.fromCharCode(65 + (i % 26))}${10 + i}x`)
const LONG = 'Hoàng BảoLongThànhĐạtPhúcLộcThọ'
const LARGE = [1264, 566] as const // the picture at 1280 x 720 px
const SIZES = [LARGE, [1904, 910], [1384, 890], [320, 430], [310, 180], [568, 180], [374, 640], [900, 1500]] as const
type Size = readonly [number, number]
const CLASSES = [[1, 1], [2, 1], [2, 2], [3, 1], [3, 3], [5, 1], [5, 3], [6, 1], [12, 1], [12, 2], [13, 1], [35, 3], [60, 1], [60, 3]] as const
const SECONDS = [8, 15, 20] as const

function played(count: number, picks: number, seconds = 8, seed = 1, players = named(count)) {
  startWith(seed + 1000)
  const winners = shuffled(players).slice(0, picks)
  startWith(seed)
  const scene = passTheClock.prepare(players, winners, seconds)
  startWith(seed)
  const plan = planPasses(count, picks, seconds)
  const { times, rings } = plan
  /** When the clock comes down before the first ring, on the edge and in the middle. */
  const landings = scene.cues!.filter(({ sound }) => sound === 'tick').map(({ at }) => at)
  return {
    players, winners, scene, times, rings, landings, plan,
    around: landings.filter((at) => at <= times.gather), middle: landings.filter((at) => at > times.gather),
  }
}

const middleOf = ({ box }: Pick<Drawn, 'box'>) => ({ x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 })
const wideOf = ({ box }: Pick<Drawn, 'box'>) => box.right - box.left
const highOf = ({ box }: Pick<Drawn, 'box'>) => box.bottom - box.top
const overlap = (a: Drawn['box'], b: Drawn['box']) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

/** What a picture shows. */
function look(scene: Scene, time: number, [width, height]: Size = LARGE, textScale = 1) {
  const { view, drawn, log } = recorder(width, height, textScale)
  scene.draw(view, time)
  const students = drawn.flatMap((disc, i) => {
    if (disc.kind !== 'fill' || !String(disc.color).startsWith('student-')) return []
    const marked = drawn[i + 1]!.kind === 'stroke' && drawn[i + 1]!.color === 'beak'
    const text = drawn[i + (marked ? 2 : 1)]!
    return [{ number: Number(text.text), ...middleOf(disc), size: wideOf(disc) / 2, box: disc.box, color: disc.color, alpha: Number(disc.alpha), marked, text }]
  })
  const texts = drawn.filter(({ kind, color }) => kind === 'text' && color === 'on-board')
  const signs = drawn.flatMap((one, i) => one.color === 'board' && drawn[i + 1]?.color === 'board-frame' && drawn[i + 2]?.kind === 'text'
    ? [{ box: drawn[i + 1]!.box, name: drawn[i + 2]!, rank: /^\d\.$/.test(drawn[i + 3]!.text) ? drawn[i + 3]!.text : '' }] : [])
  // The clock comes last: two bells with a foot each, the disc, the arc if there is one, the face, the hand and the waves.
  const from = drawn.findIndex(({ color }) => color === 'bumper')
  const parts = drawn.slice(from)
  const disc = parts.find(({ kind, color }) => kind === 'fill' && color === 'ink')!
  const hand = parts.find(({ kind, color }) => kind === 'stroke' && color === 'ink')!
  /** The line from the one who has the clock at the edge. */
  const pointer = drawn.slice(0, from).find(({ kind, color, points }) => kind === 'stroke' && color === 'beak' && points.length === 2)
  const waves = parts.filter((one, i) => one.kind === 'stroke' && one.color === 'beak' && i > parts.indexOf(hand))
  const arc = log.filter((step) => step.startsWith('arc 0,0,16.5,')).map((step) => step.slice(4).split(',').map(Number))[0]
  const [a, b] = hand.points as [[number, number], [number, number]]
  // The recorder takes a wave for a full circle, so the box is without them.
  const solid = parts.filter((one) => !waves.includes(one))
  const box = { left: Math.min(...solid.map((one) => one.box.left)), top: Math.min(...solid.map((one) => one.box.top)), right: Math.max(...solid.map((one) => one.box.right)), bottom: Math.max(...solid.map((one) => one.box.bottom)) }
  return {
    drawn, students, signs, texts,
    table: signs.length === 0 ? drawn.find(({ color }) => color === 'board')! : null,
    pointer: pointer?.points.map(([x, y]) => ({ x, y })) as [{ x: number; y: number }, { x: number; y: number }] | undefined,
    empty: drawn.filter(({ kind, color }) => kind === 'stroke' && color === 'rock'),
    safe: texts.filter(({ text }) => text.startsWith('An toàn')),
    ranks: signs.length ? [] : texts.filter(({ text }) => /^\d\.$/.test(text)),
    names: texts.filter(({ text }) => /x$|Thọ/.test(text)),
    clock: { ...middleOf(disc), size: wideOf(disc) / 2, box, parts, index: from, waves, left: arc ? (arc[4]! - arc[3]!) / (2 * Math.PI) : 0, arc, angle: Math.atan2(b[1] - a[1], b[0] - a[0]) },
  }
}
type Picture = ReturnType<typeof look>
const numbersOf = (list: { number: number }[]) => list.map(({ number }) => number)
const inOrder = (list: number[]) => [...list].sort((a, b) => a - b)
const studentOf = ({ students }: Picture, number: number) => students.find((one) => one.number === number)!
/** Those on the table, from the first row to the last and from left to right. */
const onTable = ({ students, table }: Picture) => students.filter(({ x, y }) => x > table!.box.left && x < table!.box.right && y > table!.box.top && y < table!.box.bottom)
const holder = ({ students }: Picture) => students.filter(({ marked }) => marked)

describe('ends on the drawn students', () => {
  test.each([1, 2, 3, 5, 12])('each of %i students can have the clock at the end', (count) => {
    const players = named(count)
    for (const winner of players) {
      const scene = passTheClock.prepare(players, [winner], 8)
      for (const time of [scene.beats.at(-1)!.at, scene.seconds]) {
        const { signs, students, table, clock, drawn } = look(scene, time)
        expect(signs.map(({ name }) => name.text)).toEqual([winner.shortName])
        expect(numbersOf(students)).toEqual([winner.number])
        expect(table).toBeNull()
        // Nothing is left of the table.
        expect(drawn.filter(({ color, alpha }) => color === 'board' && Number(alpha) > 0)).toHaveLength(1)
        expect(clock.left).toBe(0)
      }
    }
  })

  test.each(CLASSES)('of %i students the clock rings for each of %i drawn ones in their order', (count, picks) => {
    for (const seconds of SECONDS) for (const seed of [1, 2, 3]) {
      const { scene, winners, rings, times } = played(count, picks, seconds, seed)
      expect(scene.cues!.filter(({ sound }) => sound === 'ring').map(({ at }) => at)).toEqual(rings)
      expect(rings).toHaveLength(picks)
      rings.forEach((ring, i) => {
        const now = look(scene, ring)
        const called = numbersOf(winners.slice(0, i + 1))
        // The clock is above the head of the one it rings for, and makes waves. All who were called keep their mark.
        const { x, y, size } = studentOf(now, called[i]!)
        expect(now.clock.x).toBeCloseTo(x, 5)
        expect(now.clock.box.bottom).toBeLessThan(y - size * 0.9)
        expect(now.clock.box.bottom).toBeGreaterThan(y - size * 1.7)
        expect(now.clock.waves).toHaveLength(2)
        expect(look(scene, ring - 0.001).clock.waves).toHaveLength(0)
        expect(inOrder(numbersOf(holder(now)))).toEqual(inOrder(called))
        expect(now.ranks.map(({ text, box }) => [text, now.students.filter((one) => Math.abs(one.y - middleOf({ box }).y) < 1 && one.box.left > box.right).sort((a, b) => a.x - b.x)[0]!.number]).sort())
          .toEqual(picks > 1 ? called.map((number, j) => [`${j + 1}.`, number]) : [])
        // It shakes while it rings.
        expect(look(scene, ring + 0.04).clock.angle).not.toBeCloseTo(look(scene, ring + 0.12).clock.angle, 2)
      })
      // The waves stop when it leaves, or it would ring above others, too.
      rings.forEach((ring, i) => {
        expect(look(scene, ring + 0.25).clock.waves).toHaveLength(2)
        const [leaves, lands] = i + 1 < picks ? [rings[i + 1]! - JUMP, rings[i + 1]!] : [ring + 0.31, times.signs]
        for (let time = leaves + 0.01; time < lands - 0.001; time += 0.03) expect(look(scene, time).clock.waves, `${time}`).toHaveLength(0)
      })
      const { signs, students, clock } = look(scene, scene.seconds)
      expect(look(scene, times.signs - 0.001).signs).toEqual([])
      expect(look(scene, times.signs).signs).toHaveLength(picks)
      expect(signs.map(({ name }) => name.text)).toEqual(winners.map(({ shortName }) => shortName))
      expect(signs.map(({ rank }) => rank)).toEqual(picks === 1 ? [''] : ['1.', '2.', '3.'].slice(0, picks))
      expect(numbersOf(students)).toEqual(numbersOf(winners))
      signs.forEach(({ box }, i) => {
        if (i > 0) expect(box.top).toBeGreaterThan(signs[i - 1]!.box.bottom)
        expect(overlap(students[i]!.box, box)).toBe(true)
      })
      expect(clock.waves).toHaveLength(0)
      for (const { name, shortName } of winners) expect(scene.beats.at(-1)!.text).toContain(picks === 1 ? name : shortName)
    }
  })

  test('the names can be read from the back, in every size of the picture, and nothing covers them', () => {
    for (const name of [(i: number) => `Trần Em ${10 + i}x`, (i: number) => `${'W'.repeat(60)}${i}x`, () => 'Lê Anx']) {
      const players = somePlayers(35, name)
      for (const picks of [1, 2, 3]) {
        const winners = players.slice(4, 4 + picks)
        const scene = passTheClock.prepare(players, winners, 8)
        for (const size of SIZES) for (const textScale of [1, 1.5]) {
          const { signs, drawn, clock } = look(scene, scene.seconds, size, textScale)
          expect(signs).toHaveLength(picks)
          for (const { box, name: words } of signs) {
            for (const one of [box, clock.box]) {
              expect(one.left).toBeGreaterThan(0)
              expect(one.right).toBeLessThan(size[0])
              expect(one.top).toBeGreaterThan(0)
              expect(one.bottom).toBeLessThan(size[1])
            }
            expect(overlap(box, clock.box), `clock over a sign at ${size}`).toBe(false)
            expect(words.box.right).toBeLessThan(box.right)
            for (const other of drawn.slice(drawn.indexOf(words) + 1)) expect(overlap(other.box, words.box), `${other.kind} ${other.text} over ${words.text} at ${size}`).toBe(false)
            if (size[0] > 1200 && name(1).length < 20) expect(highOf(words)).toBeGreaterThan(48)
          }
        }
      }
    }
  })
})

describe('the class around the table', () => {
  test('before the start everybody has a place, in the order of the list, and the clock with its full arc is in the middle', () => {
    for (const size of SIZES) for (const textScale of [1, 1.5]) for (const count of [1, 2, 3, 4, 5, 6, 7, 11, 12, 13, 35, 59, 60]) {
      const players = named(count)
      const { students, names, safe, empty, ranks, signs, clock, table, texts } = look(passTheClock.prepare(players, [], 8), 0, size, textScale)
      expect(numbersOf(students)).toEqual(Array.from({ length: count }, (_, i) => i + 1))
      expect([safe, empty, ranks, signs]).toEqual([[], [], [], []])
      expect(clock.left).toBeCloseTo(1, 9)
      expect(clock.waves).toHaveLength(0)
      expect(clock.x).toBeCloseTo(size[0] / 2, 5)
      expect(clock.box.top).toBeGreaterThan(table!.box.top)
      expect(clock.box.bottom).toBeLessThan(table!.box.bottom)
      expect(names.map(({ text }) => text)).toEqual(count > 12 ? [] : players.map(({ shortName }) => shortName))
      const where = `${count} at ${size} x${textScale}`
      students.forEach((one, i) => {
        expect(one.color).toBe(players[i]!.color)
        expect(one.marked).toBe(false)
        const cell = [one.box, ...(names[i] ? [names[i]!.box] : [])]
        for (const box of cell) {
          expect(box.left, where).toBeGreaterThan(0)
          expect(box.right, where).toBeLessThan(size[0])
          expect(box.top, where).toBeGreaterThan(0)
          expect(box.bottom, where).toBeLessThan(size[1])
          expect(overlap(box, table!.box), `on the table, ${where}`).toBe(false)
          for (const other of [...students.filter((two) => two !== one), ...names.filter((two) => two !== names[i])]) expect(overlap(other.box, box), `${i} touched, ${where}`).toBe(false)
        }
        expect(wideOf(one.text)).toBeLessThan(wideOf(one) * 1.01)
        if (names[i]) expect(Math.abs(middleOf(names[i]!).x - one.x)).toBeLessThan(1)
      })
      // Around the table in one direction, clockwise.
      if (count >= 5) {
        const turns = students.map((one, i) => {
          const next = students[(i + 1) % count]!
          const [midX, midY] = [size[0] / 2, size[1] / 2]
          return Math.sign((one.x - midX) * (next.y - midY) - (one.y - midY) * (next.x - midX))
        })
        expect(turns.filter((one) => one < 0), where).toEqual([])
      }
      if (size === LARGE) expect(highOf(students[0]!.text)).toBeGreaterThan(count > 35 ? 23 : 29)
      expect(texts).toHaveLength(names.length)
    }
  })

  test.each(CLASSES)('with %i students (%i drawn) the clock goes around one way and rests beside one after the other', (count, picks) => {
    const ways = new Set<number>()
    for (const seconds of SECONDS) for (const seed of [1, 2, 3, 8, 9]) {
      const { scene, around } = played(count, picks, seconds, seed)
      expect(around.length).toBeGreaterThanOrEqual(2)
      const steps: number[] = []
      let last = 0
      around.forEach((at, i) => {
        for (const size of [LARGE, [374, 640]] as const) {
          const picture = look(scene, at, size)
          const [one, ...more] = holder(picture)
          expect(more).toEqual([])
          const { clock, table, students, names } = picture
          for (const other of [...students, ...names]) expect(overlap(other.box, clock.box), `clock over ${other.text}`).toBe(false)
          expect(clock.box.left).toBeGreaterThan(table!.box.left)
          expect(clock.box.bottom).toBeLessThan(table!.box.bottom)
          if (size === LARGE) {
            if (i > 0) steps.push((one!.number - last + count) % count)
            last = one!.number
          }
        }
        // On the way nobody has it, and it is between the two places.
        expect(holder(look(scene, at - JUMP / 2))).toEqual([])
        const [before, half, after] = [at - JUMP, at - JUMP / 2, at].map((time) => look(scene, time).clock) as [Picture['clock'], Picture['clock'], Picture['clock']]
        expect(half.x).toBeCloseTo((before.x + after.x) / 2, 5)
        expect(half.y).toBeLessThan((before.y + after.y) / 2 - half.size * 0.2)
      })
      if (count > 2) {
        const most = Math.max(Math.round(count / 6), 1)
        const forward = steps.every((step) => step >= 1 && step <= most)
        expect(forward || steps.every((step) => count - step >= 1 && count - step <= most), `${steps}`).toBe(true)
        ways.add(forward ? 1 : -1)
      }
    }
    if (count > 2) expect(ways.size).toBe(2)
  })
})

describe('who has the clock at the edge', () => {
  test('is the one that it stands at, as near as the table allows, with a line to it that crosses nobody else', () => {
    for (const size of SIZES) for (const textScale of [1, 1.5]) for (const count of [1, 2, 3, 5, 6, 8, 12, 13, 35, 60]) for (const seed of [1, 2, 3, 4]) {
      const { scene, around } = played(count, 1, 20, seed)
      for (const at of around) {
        const { clock, table, students, names, pointer } = look(scene, at, size, textScale)
        const one = students.find(({ marked }) => marked)!
        const where = `${one.number} of ${count} at ${size} x${textScale}`
        // Straight below, above or beside, or at the side of the table that is in the way.
        const near = clock.size * 0.25
        const reaches = (side: 'left' | 'top' | 'right' | 'bottom') => Math.abs(clock.box[side] - table!.box[side]) < near
        expect(Math.abs(clock.x - one.x) < 1 || reaches(one.x < clock.x ? 'left' : 'right'), where).toBe(true)
        expect(Math.abs(clock.y - one.y) < 1 || reaches(one.y < clock.y ? 'top' : 'bottom'), where).toBe(true)
        // The line begins at the disc or behind the name, and ends at the clock.
        expect(pointer, where).toBeDefined()
        const [from, to] = pointer!
        const length = Math.hypot(to.x - from.x, to.y - from.y)
        expect(Math.hypot(to.x - clock.x, to.y - clock.y)).toBeLessThan(1)
        const begins = Math.hypot(from.x - one.x, from.y - one.y)
        expect(begins, where).toBeLessThan(one.size * 3.2)
        expect(Math.abs((from.x - one.x) * (to.y - one.y) - (from.y - one.y) * (to.x - one.x)) / Math.hypot(to.x - one.x, to.y - one.y)).toBeLessThan(1)
        // Enough of it can be seen between the two.
        expect(length - clock.size - Math.max(one.size * 1.1 - begins, 0), `length, ${where}`).toBeGreaterThan(one.size * 0.35)
        for (let share = 0; share <= 1; share += 0.05) {
          const [x, y] = [from.x + (to.x - from.x) * share, from.y + (to.y - from.y) * share]
          for (const { box, text } of [...students.filter((two) => two !== one).map(({ box, number }) => ({ box, text: `${number}` })), ...names]) {
            expect(x > box.left && x < box.right && y > box.top && y < box.bottom, `line over ${text}, ${where}`).toBe(false)
          }
        }
      }
    }
  })

  test('nobody else is nearer to the clock, except near a corner of the table', () => {
    for (const [count, most] of [[8, 0.05], [12, 0.25], [13, 0.05], [35, 0.2], [60, 0.2]] as const) {
      let [wrong, all] = [0, 0]
      for (let seed = 1; seed <= 60; seed++) {
        const { scene, around } = played(count, 1, 20, seed)
        for (const at of around) {
          const { clock, students } = look(scene, at)
          const far = ({ x, y }: { x: number; y: number }) => Math.hypot(x - clock.x, y - clock.y)
          const one = students.find(({ marked }) => marked)!
          all++
          if (students.some((two) => far(two) < far(one) - 1)) wrong++
        }
      }
      expect(wrong / all, `${count}`).toBeLessThan(most)
    }
  })

  test('has ring and line from the landing until the next jump begins, long enough to be seen', () => {
    for (const [count, picks] of CLASSES) for (const seconds of SECONDS) {
      const { scene, around, times } = played(count, picks, seconds)
      around.forEach((at, i) => {
        const next = i + 1 < around.length ? around[i + 1]! - JUMP : times.gather
        expect(next - at).toBeGreaterThan(seconds === 8 ? 0.14 : 0.25)
        const [first, last] = [at, next - 0.001].map((time) => look(scene, time)) as [Picture, Picture]
        expect(numbersOf(holder(last))).toEqual(numbersOf(holder(first)))
        expect(last.pointer).toEqual(first.pointer)
        expect(last.pointer).toBeDefined()
        for (const time of [at - 0.01, next + 0.01]) expect(look(scene, time).pointer).toBeUndefined()
      })
    }
  })
})

describe('the arc', () => {
  test('is the time until the first ring: even, never longer, and empty exactly then', () => {
    for (const [count, picks] of CLASSES) for (const seconds of SECONDS) {
      const { scene, rings: [first], times } = played(count, picks, seconds)
      let before = 1
      for (let i = 0; i <= 60; i++) {
        const time = (seconds * i) / 60
        const { clock } = look(scene, time)
        expect(clock.left).toBeLessThanOrEqual(before + 1e-9)
        expect(clock.left).toBeCloseTo(Math.max(1 - time / first!, 0), 9)
        // It ends at the top, and begins where the hand points.
        if (clock.arc && clock.waves.length === 0) {
          expect(clock.arc[4]).toBeCloseTo(1.5 * Math.PI, 9)
          expect(Math.cos(clock.arc[3]! - clock.angle)).toBeCloseTo(1, 9)
        }
        before = clock.left
      }
      expect(look(scene, first! / 2).clock.left).toBeCloseTo(0.5, 9)
      expect(look(scene, first! - 0.001).clock.left).toBeGreaterThan(0)
      expect(look(scene, first!).clock.left).toBe(0)
      // The last jump begins and ends within the last piece.
      const piece = look(scene, times.last).clock.left
      expect(piece).toBeLessThan(0.14)
      expect(times.last + JUMP).toBeLessThan(first!)
    }
  })
})

describe('those who stay in play', () => {
  test.each(CLASSES)('of %i students with %i drawn they are five at most, in the middle, and the clock is only at them', (count, picks) => {
    for (const seconds of SECONDS) for (const seed of [1, 2, 3]) {
      const { scene, players, winners, times, middle } = played(count, picks, seconds, seed)
      const start = look(scene, 0)
      expect(look(scene, times.gather).students.map(({ x, y }) => [x, y])).toEqual(start.students.map(({ x, y }) => [x, y]))
      const now = look(scene, times.gathered)
      const five = numbersOf(onTable(now))
      expect(five).toHaveLength(Math.min(count, 5))
      expect(five).toEqual(inOrder(five))
      for (const { number } of winners) expect(five).toContain(number)
      // Halfway in time they have done half of their way.
      const half = look(scene, (times.gather + times.gathered) / 2)
      for (const number of five) {
        const [from, on, to] = [start, half, now].map((picture) => studentOf(picture, number))
        expect(on!.x).toBeCloseTo((from!.x + to!.x) / 2, 5)
        expect(on!.y).toBeCloseTo((from!.y + to!.y) / 2, 5)
        expect(now.empty.some((ring) => Math.hypot(middleOf(ring).x - from!.x, middleOf(ring).y - from!.y) < 1)).toBe(true)
        expect(now.names.some(({ text, box }) => text === players[number - 1]!.shortName && Math.abs(middleOf({ box }).x - to!.x) < 1 && box.top > to!.y)).toBe(true)
      }
      expect(now.empty).toHaveLength(five.length)
      expect(now.students).toHaveLength(count)
      // To any of them, but not to the same one, before the last jump.
      const holders = middle.map((at) => holder(look(scene, at)))
      for (const one of holders) expect(one).toHaveLength(1)
      const numbers = holders.map(([one]) => one!.number)
      for (const number of numbers) expect(five).toContain(number)
      if (count > 1) numbers.slice(1, -1).forEach((number, i) => expect(number).not.toBe(numbers[i]))
      expect(numbers.at(-1)).toBe(winners[0]!.number)
      // Time to see where it is, and never long without a jump.
      middle.slice(1).forEach((at, i) => {
        expect(at - middle[i]! - JUMP).toBeGreaterThan(0.2)
        expect(at - middle[i]!).toBeLessThan(1.5)
      })
    }
  })

  test('the clock goes to each of the others equally often, not only to a neighbor', () => {
    const steps = [0, 0, 0, 0, 0]
    for (let round = 0; round < 3000; round++) {
      const seats = planPasses(12, 1, 8).jumps.map(({ to }) => to - 12).filter((seat) => seat >= 0)
      seats.slice(1).forEach((seat, i) => steps[(seat - seats[i]! + 5) % 5]!++)
    }
    const all = steps.reduce((a, b) => a + b)
    expect(steps[0]).toBe(0)
    for (const one of steps.slice(1)) expect(Math.abs(one / all - 0.25)).toBeLessThan(5 * Math.sqrt(0.1875 / all))
  })

  test.each([[6, 1], [12, 3], [35, 1]])('each of %i students is there equally often, with %i drawn', (count, picks) => {
    const [rounds, players] = [6000, named(count)]
    const often = Array<number>(count).fill(0)
    const { gathered } = planPasses(count, picks, 8).times
    for (let round = 0; round < rounds; round++) {
      const scene = passTheClock.prepare(players, shuffled(players).slice(0, picks), 8)
      for (const { number } of onTable(look(scene, gathered))) often[number - 1]!++
    }
    const share = 5 / count
    // Five standard deviations.
    for (const one of often) expect(Math.abs(one / rounds - share)).toBeLessThan(5 * Math.sqrt((share * (1 - share)) / rounds))
  })

  test('their names and the labels of the others lie inside the picture, and nothing covers them while the clock rests', () => {
    for (const size of SIZES) for (const textScale of [1, 1.5]) for (const [count, long] of [[1, 0], [5, 0], [6, 0], [12, 0], [12, 1], [13, 0], [35, 1], [60, 0]] as const) {
      const players = long ? somePlayers(count, (i) => `${LONG}${10 + i}x`) : named(count)
      const { scene, landings, middle } = played(count, 1, 20, 4, players)
      for (const at of middle) {
        const picture = look(scene, at, size, textScale)
        const { names, safe, students, clock, table, drawn } = picture
        const five = onTable(picture)
        const where = `${count} at ${size} x${textScale}, ${landings.indexOf(at)}`
        expect(names).toHaveLength(count > 12 ? 5 : count)
        const words = [...names, ...safe]
        for (const one of words) {
          expect(one.box.left, where).toBeGreaterThan(0)
          expect(one.box.right, where).toBeLessThan(size[0])
          expect(one.box.bottom, where).toBeLessThan(size[1])
          expect(Number(one.alpha)).toBe(1)
          for (const other of [...words, ...students].filter((two) => two !== one)) expect(overlap(other.box, one.box), `${other.text} over ${one.text}, ${where}`).toBe(false)
          expect(overlap(clock.box, one.box), `clock over ${one.text}, ${where}`).toBe(false)
          for (const later of drawn.slice(drawn.indexOf(one) + 1, clock.index)) expect(overlap(later.box, one.box), where).toBe(false)
        }
        for (const one of students) expect(overlap(clock.box, one.text.box), `clock over ${one.number}, ${where}`).toBe(false)
        for (const { box } of five) expect(box.top > table!.box.top && box.bottom < table!.box.bottom, where).toBe(true)
        // Who is safe: a label for each, or one line with the right number.
        if (count <= 5) expect(safe).toEqual([])
        else if (count > 12) {
          expect(safe.map(({ text }) => text)).toEqual([`An toàn: ${count - 5} em quanh bàn`])
          expect(overlap(safe[0]!.box, table!.box)).toBe(true)
          expect(highOf(safe[0]!)).toBeGreaterThan(size[1] < 200 ? 8 : size[0] > 1200 ? 24 : 10)
        } else {
          expect(safe).toHaveLength(count - 5)
          for (const one of students.filter((two) => !five.includes(two))) {
            const [label] = safe.filter(({ box }) => Math.abs(middleOf({ box }).x - one.x) < 1 && box.top > one.y && box.top - one.y < one.size * 3.5)
            expect(label?.text, where).toBe('An toàn')
          }
        }
        for (const one of students) expect(one.alpha).toBe(count <= 5 || five.includes(one) ? 1 : 0.55)
        if (!long) for (const one of five) {
          const [name] = names.filter(({ text }) => text === players[one.number - 1]!.shortName)
          expect(highOf(name!), where).toBeGreaterThan(size[1] < 200 ? 6 : size[0] > 1200 ? 26 : 9)
        }
        if (size === LARGE) expect(highOf(five[0]!.text)).toBeGreaterThan(30)
      }
      const { times } = played(count, 1, 20, 4, players)
      expect(look(scene, times.gathered - 0.01, size, textScale).safe).toEqual([])
    }
  })
})

describe('nothing tells the result early', () => {
  const plain = (scene: Scene, time: number) =>
    look(scene, time).drawn.map(({ kind, text, box, color, alpha, width }) => [kind, text, ...Object.values(box).map((at) => at.toFixed(3)), color, alpha, width].join(' '))
  const turn = (players: Player[], winners: Player[], seed: number, seconds: number) => {
    startWith(seed)
    return passTheClock.prepare(players, winners, seconds)
  }
  const until = ({ cues, beats }: Scene, time: number) => [cues!, beats].map((list) => (list as { at: number }[]).filter(({ at }) => at <= time))

  test.each([[2, 1], [3, 1], [3, 2], [5, 1], [5, 3], [12, 1], [12, 2], [35, 1], [35, 3]])('the same dice with another result give the same turn until the last jump, of %i students with %i drawn', (count, picks) => {
    const players = named(count)
    for (const seconds of [8, 20]) for (const seed of [1, 2, 3]) {
      const { times, rings } = planPasses(count, picks, seconds)
      // The first ones of the shuffled list. If all drawn ones are among them, the same five are in play.
      startWith(seed)
      planPasses(count, picks, seconds)
      const pool = shuffled(players).slice(0, 5)
      const scenes = pool.map((_, i) => turn(players, Array.from({ length: picks }, (_, j) => pool[(i + j) % pool.length]!), seed, seconds))
      for (const scene of scenes) {
        expect(numbersOf(onTable(look(scene, times.gathered)))).toEqual(inOrder(numbersOf(pool)))
        for (let time = 0; time < times.last; time += seconds / 90) expect(plain(scene, time), `at ${time}`).toEqual(plain(scenes[0]!, time))
        expect(plain(scene, times.last)).toEqual(plain(scenes[0]!, times.last))
        expect(until(scene, rings[0]!)).toEqual(until(scenes[0]!, rings[0]!))
      }
      // Whoever is drawn, nothing differs before the five leave their places.
      const other = turn(players, players.slice(-picks), seed, seconds)
      for (let time = 0; time <= times.gather; time += seconds / 90) expect(plain(other, time), `at ${time}`).toEqual(plain(scenes[0]!, time))
      // The last landing is another one.
      const ends = scenes.map((scene) => look(scene, times.last + JUMP).clock).map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`)
      expect(new Set(ends).size).toBeGreaterThan(1)
      for (const { cues } of scenes) expect(cues).toEqual(scenes[0]!.cues)
    }
  })

  test('the order of the drawn students does not show before the last jump', () => {
    for (const count of [3, 12, 35]) {
      const players = named(count)
      const [a, b, c] = [players[2]!, players[0]!, players[count === 3 ? 1 : 7]!]
      const { times } = planPasses(count, 3, 8)
      const scenes = [[a, b, c], [c, b, a], [b, c, a]].map((winners) => turn(players, winners, 3, 8))
      for (let time = 0; time <= times.last; time += 0.07) for (const other of scenes) expect(plain(other, time), `at ${time}`).toEqual(plain(scenes[0]!, time))
      for (const scene of scenes) expect([scene.cues, scene.beats.slice(0, -1)]).toEqual([scenes[0]!.cues, scenes[0]!.beats.slice(0, -1)])
    }
  })

  test('the last jump on the spot looks like any other, and is heard', () => {
    const players = named(12)
    const { times } = planPasses(12, 1, 8)
    let [stayed, went] = [0, 0]
    for (let seed = 1; seed <= 60; seed++) {
      const scene = turn(players, [players[seed % 12]!], seed, 8)
      const [before, half, after] = [times.last - 1e-6, times.last + JUMP / 2, times.last + JUMP].map((time) => look(scene, time)) as [Picture, Picture, Picture]
      const same = holder(before)[0]!.number === holder(after)[0]!.number
      if (same) stayed++
      else went++
      expect(half.clock.y).toBeCloseTo((before.clock.y + after.clock.y) / 2 - studentOf(after, holder(after)[0]!.number).size / 0.9 * 0.4, 5)
      expect(holder(half)).toEqual([])
      expect(scene.cues!.filter(({ at, sound }) => sound === 'tick' && Math.abs(at - times.last - JUMP) < 1e-9)).toHaveLength(1)
    }
    expect(stayed).toBeGreaterThan(3)
    expect(went).toBeGreaterThan(stayed)
  })

  test.each([[2, 1, 8], [5, 1, 15], [12, 1, 8], [12, 3, 20], [35, 2, 8]])('no pattern helps to guess who is called first, with %i students, %i drawn and %i seconds', (count, picks, seconds) => {
    const [rounds, players] = [2500, named(count)]
    const seats = Math.min(count, 5)
    const found: Record<string, [right: number, chance: number, tries: number]> = {}
    /** A guess at some of the seats, one of which is taken by chance. */
    const guess = (kind: string, among: number[], winner: number) => {
      if (among.length === 0) return
      const entry = (found[kind] ??= [0, 0, 0])
      entry[0] += among.includes(winner) ? 1 / among.length : 0
      entry[1] += 1 / seats
      entry[2]++
    }
    for (let round = 0; round < rounds; round++) {
      const winners = shuffled(players).slice(0, picks)
      const scene = passTheClock.prepare(players, winners, seconds)
      const { gathered } = planPasses(1, picks, seconds).times
      const ticks = scene.cues!.filter(({ sound }) => sound === 'tick').map(({ at }) => at)
      const five = numbersOf(onTable(look(scene, gathered)))
      const winner = five.indexOf(winners[0]!.number)
      const middle = ticks.filter((at) => at >= gathered - 1e-9).slice(0, -1).map((at) => five.indexOf(holder(look(scene, at))[0]!.number))
      const edge = holder(look(scene, ticks[0]!))[0]!.number
      const often = five.map((_, i) => middle.filter((seat) => seat === i).length)
      const now = middle.at(-1)!
      const all = five.map((_, i) => i)
      const far = Math.max(...all.map((i) => Math.abs(i - now)))
      guess('has it', [now], winner)
      guess('had it before', middle.slice(-2, -1), winner)
      guess('had it first', [middle[0]!], winner)
      guess('most often', all.filter((i) => often[i] === Math.max(...often)), winner)
      guess('never', all.filter((i) => often[i] === 0), winner)
      guess('next to it', all.filter((i) => Math.abs(i - now) === 1), winner)
      guess('farthest', all.filter((i) => Math.abs(i - now) === far), winner)
      guess('first at the edge', five.includes(edge) ? [five.indexOf(edge)] : [], winner)
      for (const i of all) guess(`seat ${i + 1}`, [i], winner)
    }
    expect(Object.keys(found).length).toBeGreaterThanOrEqual(8 + seats - 1)
    for (const [kind, [right, chance, tries]] of Object.entries(found)) {
      expect(Math.abs(right - chance) / tries, kind).toBeLessThan(4.5 * Math.sqrt((1 / seats) * (1 - 1 / seats) / tries))
    }
  })
})

describe('the turn', () => {
  test('takes as long as the setting', () => {
    for (const seconds of SECONDS) for (const [count, picks] of CLASSES) expect(played(count, picks, seconds).scene.seconds).toBe(seconds)
  })

  test('has a sound for each landing and each ring, and no other one', () => {
    for (const [count, picks] of CLASSES) for (const seconds of SECONDS) {
      const { scene, plan: { jumps, times, rings } } = played(count, picks, seconds, 8)
      const wanted = [
        ...[...jumps.map(({ at, takes }) => at + takes), times.last + JUMP].map((at) => ({ at, sound: 'tick' })),
        ...rings.map((at, i) => ({ at, sound: 'ring', ...(i === picks - 1 && { shake: 0.6, flash: 0.4 }) })),
      ]
      expect(scene.cues).toEqual(wanted)
      // One after the other, with room to hear the first ring as the end of the arc.
      expect(rings[0]! - times.last - JUMP).toBeGreaterThan(0.2)
      rings.slice(1).forEach((at, i) => expect(at - rings[i]!).toBeGreaterThan(0.7))
    }
  })

  test('the story passes the class, the five, the last jump, the first ring of several and the signs, each with a picture that shows it', () => {
    for (const [count, picks] of CLASSES) for (const seconds of SECONDS) {
      const { scene, players, winners, times, rings } = played(count, picks, seconds, 9)
      const { beats, cues } = scene
      expect(beats).toHaveLength(picks > 1 ? 5 : 4)
      const [start, five, final, ...ends] = beats.map(({ at }) => look(scene, at)) as [Picture, Picture, Picture, ...Picture[]]
      for (const { text } of beats.slice(0, -1)) for (const { name, shortName } of players) expect(text.includes(name) || text.includes(shortName)).toBe(false)
      expect(start.students).toHaveLength(count)
      expect(onTable(start)).toEqual([])
      expect(onTable(five)).toHaveLength(Math.min(count, 5))
      if (count > 5) {
        expect(beats[1]!.text).toContain('Còn 5 em')
        expect(beats[1]!.text).toContain('các em khác đã an toàn')
        expect(five.safe.length).toBeGreaterThan(0)
      } else for (const { text } of beats) expect(text).not.toContain('an toàn')
      // One more jump, then it rings. There is time to read this while the clock rests.
      expect(beats[2]!.text).toContain('Nhảy một lần nữa là reo')
      expect(cues!.filter(({ at, sound }) => sound === 'tick' && at > beats[2]!.at + 1e-9 && at < rings[0]!)).toHaveLength(1)
      expect(times.last - beats[2]!.at).toBeGreaterThan(0.8 - 1e-9)
      const place = ({ clock: { x, y } }: Picture) => [x, y]
      for (let time = beats[2]!.at; time < times.last; time += 0.05) expect(place(look(scene, time))).toEqual(place(final))
      expect(beats.map(({ urgent }) => urgent === true)).toEqual(beats.map((_, i) => i === 2))
      // At rest in both, with a little of the arc left.
      for (const picture of [five, final]) expect(holder(picture)).toHaveLength(1)
      expect(final.clock.left).toBeGreaterThan(0)
      expect(final.clock.left).toBeLessThan(1 / 3)
      if (picks > 1) {
        expect(numbersOf(holder(ends[0]!))).toEqual([winners[0]!.number])
        expect(ends[0]!.clock.waves).toHaveLength(2)
      }
      expect(ends.at(-1)!.signs).toHaveLength(picks)
      // Time to read each text.
      beats.slice(1).forEach(({ at }, i) => expect(at - beats[i]!.at).toBeGreaterThan(0.89))
    }
  })
})
