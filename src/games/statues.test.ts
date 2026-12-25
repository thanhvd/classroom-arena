import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import type { Player, Scene } from '../games'
import { recorder, seededRandom, somePlayers, type Drawn } from './recorder'
import { FLY, planTurn, statues } from './statues'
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
const CLASSES = [[1, 1], [2, 1], [2, 2], [3, 1], [3, 3], [4, 1], [4, 3], [5, 1], [6, 3], [12, 1], [12, 2], [13, 1], [35, 3], [60, 1], [60, 3]] as const
const SECONDS = [8, 15, 20] as const
const WORDS = ['SẴN SÀNG', 'ĐI NÀO', 'KHOAN…', 'ĐỨNG IM']

function played(count: number, picks: number, seconds = 8, seed = 1, players = named(count)) {
  startWith(seed + 1000)
  const winners = shuffled(players).slice(0, picks)
  startWith(seed)
  const scene = statues.prepare(players, winners, seconds)
  startWith(seed)
  return { players, winners, scene, ...planTurn(count, picks, seconds) }
}

type Box = Drawn['box']
const middleOf = ({ left, top, right, bottom }: Box) => ({ x: (left + right) / 2, y: (top + bottom) / 2 })
const overlap = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
const inside = (box: Box, [width, height]: Size) => box.left > 0 && box.top > 0 && box.right < width && box.bottom < height
const around = (list: { box: Box }[]): Box => ({
  left: Math.min(...list.map(({ box }) => box.left)), top: Math.min(...list.map(({ box }) => box.top)),
  right: Math.max(...list.map(({ box }) => box.right)), bottom: Math.max(...list.map(({ box }) => box.bottom)),
})

/** What a picture shows. */
function look(scene: Scene, time: number, [width, height]: Size = LARGE, textScale = 1) {
  const { view, drawn } = recorder(width, height, textScale)
  scene.draw(view, time)
  const students = drawn.flatMap((disc, i) => {
    if (disc.kind !== 'fill' || !String(disc.color).startsWith('student-')) return []
    const marked = drawn[i + 1]!.color === 'beak'
    const text = drawn[i + (marked ? 2 : 1)]!
    if (!/^\d+$/.test(text.text)) return [] // the shape on the sign
    const limbs = drawn[i - 1]!
    const plinth = drawn[i - 2]?.color === 'rock' && drawn[i - 2]!.points.length === 4 ? drawn[i - 2]! : null
    const { x, y } = middleOf(disc.box)
    return [{ number: Number(text.text), x, y, size: (disc.box.right - disc.box.left) / 2, box: disc.box, whole: around([disc, limbs]), color: disc.color, alpha: Number(disc.alpha), strength: Number(text.alpha), marked, text, limbs, plinth }]
  })
  const at = drawn.findIndex(({ text }) => WORDS.includes(text))
  const word = drawn[at]!
  const shape = drawn[at - 1]!.color === 'board-frame' ? null : drawn[at - 1]!
  const [board, frame] = drawn.slice(at - (shape ? 3 : 2)) as [Drawn, Drawn]
  const signs = drawn.flatMap((one, i) => one.color === 'board' && drawn[i + 1]?.color === 'board-frame'
    ? [{ box: drawn[i + 1]!.box, name: drawn[i + 2]!, rank: /^\d\.$/.test(drawn[i + 3]?.text ?? '') ? drawn[i + 3]!.text : '' }] : [])
  const wings = drawn.filter(({ color }) => color === 'boost')
  const pool = drawn.find(({ kind, color, points }) => kind === 'fill' && color === 'beak' && points.length === 4)
  const ray = drawn.find(({ kind, color, points }) => kind === 'fill' && color === 'beak' && points.length === 3)
  return {
    drawn, students, signs,
    signal: { word: word.text, shape: shape?.points.length, color: shape?.color, box: frame.box, board, parts: shape ? [shape, word] : [word] },
    /** All but the first dash of the line are at the same place. */
    line: around(drawn.slice(4, 16)),
    names: drawn.filter(({ text }) => /x$|Thọ/.test(text)),
    caption: drawn.filter(({ text }) => text.startsWith('Qua vạch')),
    laughs: drawn.filter(({ text }) => text === 'Hì hì!'),
    butterfly: wings.length ? { ...middleOf(around(wings)), box: around(wings), wide: wings[0]!.box.right - wings[0]!.box.left } : null,
    light: pool && Number(pool.alpha) > 0 ? { ...middleOf(pool.box), box: pool.box, ray: ray!, alpha: Number(pool.alpha) } : null,
  }
}
type Picture = ReturnType<typeof look>
const numbersOf = (list: { number: number }[]) => list.map(({ number }) => number)
const inOrder = (list: number[]) => [...list].sort((a, b) => a - b)
const studentOf = ({ students }: Picture, number: number) => students.find((one) => one.number === number)!
const before = ({ students, line }: Picture) => students.filter(({ x }) => x < line.left).sort((a, b) => a.y - b.y)
const beyond = ({ students, line }: Picture) => students.filter(({ x }) => x > line.right)
/** Who of the four is in the light. */
const lit = (picture: Picture) => before(picture).filter(({ y }) => Math.abs(y - picture.light!.y) < 1)
const touching = (list: Box[]) => list.flatMap((one, i) => list.slice(i + 1).filter((two) => overlap(one, two)))

describe('ends on the drawn students', () => {
  test.each([1, 2, 4, 5, 12])('each of %i students can be the one who giggles', (count) => {
    const players = named(count)
    for (const winner of players) {
      const scene = statues.prepare(players, [winner], 8)
      for (const time of [scene.beats.at(-1)!.at, scene.seconds]) {
        const picture = look(scene, time)
        expect(picture.signs.map(({ name }) => name.text)).toEqual([winner.shortName])
        expect(numbersOf(picture.students.filter(({ marked }) => marked))).toEqual([winner.number])
        expect(numbersOf(lit(picture))).toEqual([winner.number])
        expect(picture.students).toHaveLength(count)
      }
    }
  })

  test.each(CLASSES)('of %i students the butterfly sits down on each of %i drawn ones in their order', (count, picks) => {
    for (const seconds of SECONDS) for (const seed of [1, 2, 3]) {
      const { scene, winners, landings } = played(count, picks, seconds, seed)
      expect(scene.cues!.filter(({ sound }) => sound === 'giggle').map(({ at }) => at)).toEqual(landings)
      expect(landings).toHaveLength(picks)
      expect(look(scene, landings[0]! - 0.001).signs).toEqual([])
      landings.forEach((landing, i) => {
        const now = look(scene, landing)
        const called = numbersOf(winners.slice(0, i + 1))
        const { x, y, size, text } = studentOf(now, called[i]!)
        // On the shoulder on the side of the line. It touches the student and covers no number.
        expect(now.butterfly!.x - x).toBeCloseTo(size * 1.1, 5)
        expect(y - now.butterfly!.y).toBeGreaterThan(size)
        expect(Math.hypot(now.butterfly!.box.left - x, now.butterfly!.box.bottom - y)).toBeLessThan(size)
        expect(overlap(now.butterfly!.box, text.box)).toBe(false)
        expect(now.light!.y).toBeCloseTo(y, 5)
        // It stays until it has to fly on.
        const leaves = (landings[i + 1] ?? seconds + FLY) - FLY
        expect(look(scene, leaves - 0.01).butterfly!.y).toBeCloseTo(now.butterfly!.y, 5)
        // All who were called keep ring, sign and place in the order.
        expect(inOrder(numbersOf(now.students.filter(({ marked }) => marked)))).toEqual(inOrder(called))
        const wanted = winners.slice(0, i + 1).map(({ shortName, number }, j) => ({ name: shortName, rank: picks > 1 ? `${j + 1}.` : '', y: Math.round(studentOf(now, number).y) }))
        expect(now.signs.map(({ name, rank, box }) => ({ name: name.text, rank, y: Math.round(middleOf(box).y) })).sort((a, b) => a.y - b.y)).toEqual(wanted.sort((a, b) => a.y - b.y))
        // Only the one who is tickled giggles, and wobbles.
        expect(now.laughs).toHaveLength(1)
        expect(Math.abs(middleOf(now.laughs[0]!.box).y - y)).toBeLessThan(size)
        const limbs = [0.07, 0.21].map((later) => studentOf(look(scene, landing + later), called[i]!).limbs.points) as [Drawn['points'], Drawn['points']]
        expect(Math.max(...limbs[0].map(([x], j) => Math.abs(x - limbs[1][j]![0])))).toBeGreaterThan(size * 0.15)
        for (const other of now.students.filter(({ number }) => number !== called[i])) {
          expect(studentOf(look(scene, landing + 0.07), other.number).limbs.box).toEqual(other.limbs.box)
        }
      })
      const end = look(scene, seconds)
      expect(end.laughs).toHaveLength(1)
      expect(look(scene, landings.at(-1)! - 0.001).students.map(({ alpha }) => alpha)).toEqual(Array(count).fill(1))
      for (const { number, alpha } of end.students) expect(alpha).toBe(numbersOf(winners).includes(number) ? 1 : 0.35)
      for (const { text, alpha } of end.names.filter(({ size: _ = 0, ...one }: any) => one.box.right < end.line.left)) expect(alpha).toBe(winners.some(({ shortName }) => shortName === text) ? 1 : 0.35)
      const [one, two, three] = winners.map(({ shortName }) => shortName)
      expect(scene.beats.at(-1)!.text).toBe(`Hì hì! Bướm mời ${[winners[0]!.name, `${one} và ${two}`, `${one}, ${two} và ${three}`][picks - 1]}!`)
    }
  })

  test('the names of the four can be read from the back, in every size of the picture, and nothing covers them', () => {
    for (const name of [(i: number) => `Trần Em ${10 + i}x`, (i: number) => `${'W'.repeat(60)}${i}x`, (i: number) => `${LONG} ${i}x`, () => 'Lê Anx']) for (const count of [1, 3, 4, 12, 35, 60]) {
      const players = somePlayers(count, name)
      for (const picks of [1, 2, 3].filter((one) => one <= count)) {
        const { scene, times, landings, stops } = played(count, picks, 8, picks, players)
        for (const size of SIZES) for (const textScale of [1, 1.5]) {
          const where = `${count} at ${size} x${textScale}`
          const big = ({ names, line }: Picture) => names.filter(({ box }) => box.right < line.left).sort((a, b) => a.box.top - b.box.top)
          const first = look(scene, times.stop, size, textScale)
          const middle = (stops[0]!.at + stops[1 % stops.length]!.at) / 2
          for (const time of [times.stop, middle, landings[0]! - 0.1, landings[0]!, landings.at(-1)! - 0.2, landings.at(-1)!, scene.seconds]) {
            const picture = look(scene, time, size, textScale)
            const { signs, drawn, students } = picture
            const words = big(picture)
            expect(words, where).toHaveLength(Math.min(count, 4))
            // They stand still from the first moment on, also when the sign comes.
            expect(words.map(({ box }) => Object.values(box).map((one) => one.toFixed(3)))).toEqual(big(first).map(({ box }) => Object.values(box).map((one) => one.toFixed(3))))
            before(picture).forEach((one, i) => {
              expect(Math.abs(middleOf(words[i]!.box).y - one.y), where).toBeLessThan(1)
              expect(words[i]!.text).toBe(players[one.number - 1]!.shortName)
              expect(words[i]!.box.right).toBeLessThan(one.whole.left)
            })
            for (const one of words) {
              expect(inside(one.box, size), where).toBe(true)
              for (const other of drawn.slice(drawn.indexOf(one) + 1)) expect(overlap(other.box, one.box), `${other.kind} ${other.text} over ${one.text}, ${where}`).toBe(false)
              if (picture.light) expect(overlap(picture.light.box, one.box), `light over ${one.text}, ${where}`).toBe(false)
              if (size === LARGE && name(1).length < 20) expect(one.box.bottom - one.box.top).toBeGreaterThan(48)
            }
            for (const { box, name: words } of signs) {
              expect(inside(box, size), where).toBe(true)
              expect(words.box.right).toBeLessThan(box.right)
              expect(words.box.left).toBeGreaterThan(box.left)
              for (const one of students) expect(overlap(one.box, box), where).toBe(false)
            }
            expect(touching(signs.map(({ box }) => box))).toEqual([])
            if (picture.butterfly && time >= times.stop) {
              expect(inside(picture.butterfly.box, size), where).toBe(true)
              expect(overlap(picture.butterfly.box, picture.signal.box), where).toBe(false)
            }
            for (const { box } of picture.laughs) expect(inside(box, size) && !overlap(box, picture.signal.box) && students.every((one) => !overlap(one.text.box, box)), where).toBe(true)
          }
        }
      }
    }
  })
})

describe('the class on its way', () => {
  test('before the start everybody stands before the line, in the order of the list, and the sign gives no signal', () => {
    for (const size of SIZES) for (const textScale of [1, 1.5]) for (const count of [1, 2, 3, 4, 5, 11, 12, 13, 35, 59, 60]) {
      const players = named(count)
      const { students, names, signs, signal, line, caption, butterfly, light } = look(statues.prepare(players, [], 8), 0, size, textScale)
      const where = `${count} at ${size} x${textScale}`
      expect(numbersOf(students)).toEqual(players.map(({ number }) => number))
      expect([signs, caption, butterfly, light]).toEqual([[], [], null, null])
      expect(signal.word).toBe('SẴN SÀNG')
      expect(inside(signal.box, size)).toBe(true)
      expect(signal.box.left).toBeGreaterThan(line.right)
      expect(names.map(({ text }) => text)).toEqual(count > 12 ? [] : players.map(({ shortName }) => shortName))
      expect(touching(students.map(({ whole }) => whole)), where).toEqual([])
      expect(touching([...students.map(({ box }) => box), ...names.map(({ box }) => box)]), where).toEqual([])
      students.forEach((one, i) => {
        expect(one.color).toBe(players[i]!.color)
        expect([one.marked, one.plinth, one.alpha, one.strength]).toEqual([false, null, 1, 1])
        for (const box of [one.whole, ...(names[i] ? [names[i]!.box] : [])]) {
          expect(inside(box, size), where).toBe(true)
          expect(box.right).toBeLessThan(line.left)
        }
        expect(one.text.box.right - one.text.box.left).toBeLessThan(one.size * 2)
        if (names[i]) expect(Math.abs(middleOf(names[i]!.box).x - one.x)).toBeLessThan(1)
        const next = students[i + 1]
        if (next) expect(next.y > one.y + 1 || (Math.abs(next.y - one.y) < 1 && next.x > one.x), where).toBe(true)
        if (size === LARGE) expect(one.text.box.bottom - one.text.box.top).toBeGreaterThan(count > 35 ? 22 : 24)
      })
    }
  })

  test.each(CLASSES)('with %i students (%i drawn) the sign says go, wait, stop, go, stop, each with its own word and shape', (count, picks) => {
    for (const seconds of SECONDS) {
      const { scene, times } = played(count, picks, seconds)
      const seen: Picture['signal'][] = []
      for (let i = 0; i <= 400; i++) {
        const { signal, students } = look(scene, (seconds * i) / 400)
        if (seen.at(-1)?.word !== signal.word) seen.push(signal)
        // Nobody passes under it.
        for (const { whole } of students) expect(overlap(whole, signal.box), `at ${(seconds * i) / 400}`).toBe(false)
      }
      expect(seen.map(({ word }) => word)).toEqual(['SẴN SÀNG', 'ĐI NÀO', 'KHOAN…', 'ĐỨNG IM', 'ĐI NÀO', 'ĐỨNG IM'])
      // Nothing, an arrow, a triangle and an octagon.
      expect(seen.map(({ shape }) => shape)).toEqual([undefined, 7, 3, 8, 7, 8])
      expect(seen.map(({ color }) => color)).toEqual([undefined, 'student-4', 'student-2', 'bumper', 'student-4', 'bumper'])
      const changes = [times.go, times.wait, times.red, times.again, times.stop]
      changes.forEach((at, i) => {
        expect(look(scene, at).signal.word).toBe(seen[i + 1]!.word)
        expect(look(scene, at - 0.001).signal.word).toBe(seen[i]!.word)
        if (i > 0) expect(at - changes[i - 1]!).toBeGreaterThan(0.6)
      })
    }
  })

  test('the sign lies beside everybody and holds shape and word, in every size of the picture', () => {
    for (const size of SIZES) for (const count of [5, 12, 35, 60]) {
      const { scene, times } = played(count, 1, 8, 2)
      for (let time = 0; time <= 8; time += 0.1) {
        const { signal: { box, parts, word }, students, caption } = look(scene, time, size, 1.5)
        for (const { box: one } of students) expect(overlap(one, box), `${count} at ${size}, ${time}`).toBe(false)
        for (const one of parts) expect(one.box.left > box.left && one.box.right < box.right && one.box.top > box.top && one.box.bottom < box.bottom, `${word} at ${size}`).toBe(true)
        expect(touching(parts.map((one) => one.box)), `${word} at ${size}`).toEqual([])
        if (parts.length === 1) expect(middleOf(parts[0]!.box).x).toBeCloseTo(middleOf(box).x, 5)
        for (const one of caption) expect(inside(one.box, size) && !overlap(one.box, box)).toBe(true)
        if (time >= times.stop) expect(caption).toHaveLength(1)
      }
      const text = look(scene, times.stop, LARGE).signal.parts[1]!.box
      expect(text.bottom - text.top).toBeGreaterThan(45)
    }
  })

  test.each(CLASSES)('all %i walk at go (%i drawn), slower at wait, stand as statues at stop, and nobody goes back', (count, picks) => {
    for (const seconds of SECONDS) for (const size of [LARGE, [374, 640]] as const) {
      const { scene, times: { go, wait, red, again, stop } } = played(count, picks, seconds, 3)
      const at = (time: number) => look(scene, time, size)
      const [start, slow, still] = [0, wait, red].map(at) as [Picture, Picture, Picture]
      for (const { number, x, y } of start.students) {
        const [one, two, three] = [at(go), slow, still].map((picture) => studentOf(picture, number)) as [Picture['students'][0], Picture['students'][0], Picture['students'][0]]
        expect(one.x).toBeCloseTo(x, 6)
        const [fast, slowly] = [(two.x - x) / (wait - go), (three.x - two.x) / (red - wait)]
        expect(slowly).toBeGreaterThan(0)
        expect(fast).toBeGreaterThan(slowly * 1.3)
        expect(three.y).toBeCloseTo(y, 6)
        expect(three.whole.right).toBeLessThan(still.line.left)
      }
      let last = start
      for (let time = 0; time <= seconds; time += seconds / 80) {
        const now = at(time)
        for (const { number, x, plinth, limbs } of now.students) {
          expect(x).toBeGreaterThan(studentOf(last, number).x - 1e-6)
          const statue = (time >= red && time < again) || (time >= stop && x < now.line.left)
          expect(plinth !== null, `${number} at ${time}`).toBe(statue)
          if (plinth) expect(Math.abs(middleOf(plinth.box).x - x) < 1 && plinth.box.top < limbs.box.bottom + 2).toBe(true)
        }
        last = now
      }
      // Still means still.
      const places = ({ students }: Picture) => students.map(({ x, y, limbs }) => [x, y, limbs.box])
      expect(places(at(again - 0.001))).toEqual(places(still))
      expect(places(at((red + again) / 2))).toEqual(places(still))
      expect(touching(still.students.map(({ box }) => box))).toEqual([])
      expect(touching([...still.students.map(({ box }) => box), ...still.names.map(({ box }) => box)])).toEqual([])
      expect(still.names.every(({ alpha }) => alpha === 1)).toBe(true)
      // They walk with their feet, and the statues have arms in different poses.
      const limbs = (picture: Picture) => picture.students.map((one) => one.limbs.points.map(([x, y]) => [(x - one.x) / one.size, (y - one.y) / one.size].map((n) => n.toFixed(2)).join()).join())
      const heights = (picture: Picture) => picture.students.flatMap((one) => one.limbs.points.map(([, y]) => (y - one.y) / one.size))
      const [feet, before] = [heights(at((go + wait) / 2)), heights(start)]
      expect(Math.max(...feet.map((height, i) => Math.abs(height - before[i]!)))).toBeGreaterThan(0.03)
      // Not all equally far, or it would look like one block.
      if (count > 4) expect(new Set(still.students.map(({ x }, i) => (x - start.students[i]!.x).toFixed(1))).size).toBeGreaterThan(count / 3)
      expect(limbs(still)).not.toEqual(limbs(start))
      if (count > 4) expect(new Set(limbs(still)).size).toBeGreaterThan(count / 2)
    }
  })

  test('names and numbers are faint only on the way', () => {
    for (const count of [12, 13, 60]) {
      const { scene, times: { go, wait, red, again, stop } } = played(count, 1, 8)
      const strength = (time: number) => {
        const { students, names } = look(scene, time)
        return [students[0]!.strength, names.length > 4 ? Number(names[0]!.alpha) : -1]
      }
      for (const time of [0, go, red, again, stop]) expect(strength(time)[0]).toBe(1)
      expect(strength((go + wait) / 2)).toEqual([1, count > 12 ? -1 : 0.7])
      expect(strength((again + stop) / 2)[0]).toBeCloseTo(count > 12 ? 0.15 : 1, 9)
    }
  })
})

describe('those who stay before the line', () => {
  test.each([[1, 1], [3, 1], [4, 2], [5, 1], [12, 1], [12, 3]])('of %i students (%i drawn) their names are all there when the second go begins, and fade out until its middle', (count, picks) => {
    for (const seconds of SECONDS) {
      const { scene, players, times: { again, stop } } = played(count, picks, seconds)
      const four = before(look(scene, stop)).map(({ number }) => players[number - 1]!.shortName)
      const strengths = (share: number) => new Map(look(scene, again + share * (stop - again)).names.map(({ text, alpha }) => [text, Number(alpha)]))
      const all = strengths(0)
      expect([...all.keys()].sort()).toEqual(players.map(({ shortName }) => shortName).sort())
      expect([...all.values()]).toEqual(Array(count).fill(1))
      const [quarter, half] = [strengths(0.25), strengths(0.5)]
      for (const name of four) {
        expect(quarter.get(name)).toBeCloseTo(0.35, 9)
        expect(half.has(name)).toBe(false)
      }
      expect(half.size).toBe(count - four.length)
    }
  })

  test.each(CLASSES)('of %i students with %i drawn they are four at most, side by side, and all others are beyond it', (count, picks) => {
    for (const seconds of SECONDS) for (const seed of [1, 2]) for (const size of SIZES) {
      const { scene, players, winners, times } = played(count, picks, seconds, seed)
      const now = look(scene, times.stop, size, 1.5)
      const [four, done] = [before(now), beyond(now)]
      // On the way they pass in front of the others.
      expect(inOrder(numbersOf(look(scene, (times.again + times.stop) / 2, size).students.slice(-four.length)))).toEqual(numbersOf(four))
      const where = `${count} at ${size}`
      expect(four).toHaveLength(Math.min(count, 4))
      expect(done).toHaveLength(count - four.length)
      expect(numbersOf(four)).toEqual(inOrder(numbersOf(four)))
      for (const { number } of winners) expect(numbersOf(four)).toContain(number)
      for (const one of four) {
        expect(one.x).toBeCloseTo(four[0]!.x, 6)
        expect(one.size).toBeCloseTo(four[0]!.size, 6)
        expect(one.whole.right, where).toBeLessThan(now.line.left + 1)
        expect(inside(around([{ box: one.whole }, one.plinth!]), size), where).toBe(true)
      }
      if (done.length) expect(four[0]!.size).toBeGreaterThanOrEqual(done[0]!.size)
      expect(touching([...now.students.map(({ whole }) => whole), now.signal.box, ...now.caption.map(({ box }) => box)]), where).toEqual([])
      const small = now.names.filter(({ box }) => box.left > now.line.right)
      expect(small.map(({ text }) => text).sort()).toEqual(count > 12 ? [] : done.map(({ number }) => players[number - 1]!.shortName).sort())
      expect(touching([...done.map(({ box }) => box), ...small.map(({ box }) => box), ...now.caption.map(({ box }) => box)]), where).toEqual([])
      for (const box of [...done.map(({ whole }) => whole), ...small.map(({ box }) => box)]) expect(inside(box, size), where).toBe(true)
      for (const one of small) expect(one.alpha).toBe(1)
      expect(now.caption.map(({ text }) => text)).toEqual(count > 4 ? [`Qua vạch rồi: ${count - 4} em`] : [])
      expect(look(scene, times.stop - 0.01, size).caption).toEqual([])
      if (count <= 4) for (const { text } of scene.beats) expect(text).not.toMatch(/Qua vạch|Còn/)
    }
  })

  test.each([[5, 1], [12, 3], [35, 1]])('each of %i students is there equally often, with %i drawn', (count, picks) => {
    const [rounds, players] = [5000, named(count)]
    const often = Array<number>(count).fill(0)
    const { stop } = planTurn(count, picks, 8).times
    for (let round = 0; round < rounds; round++) {
      const scene = statues.prepare(players, shuffled(players).slice(0, picks), 8)
      for (const { number } of before(look(scene, stop))) often[number - 1]!++
    }
    const chance = 4 / count
    // Five standard deviations.
    for (const one of often) expect(Math.abs(one / rounds - chance)).toBeLessThan(5 * Math.sqrt((chance * (1 - chance)) / rounds))
  })
})

describe('light and butterfly', () => {
  test.each(CLASSES)('of %i students (%i drawn) both have been at each of the four before it sits down, and it touches nobody', (count, picks) => {
    const ways = new Set<boolean>()
    for (const seconds of SECONDS) for (let seed = 5; seed <= 10; seed++) {
      const { scene, stops, times, landings } = played(count, picks, seconds, seed)
      const first = look(scene, times.stop)
      const four = before(first)
      const visited = stops.map(({ at }) => {
        const picture = look(scene, at + 1e-6)
        const row = four.findIndex(({ y }) => Math.abs(y - (picture.light ?? { y: picture.butterfly!.y + picture.students[0]!.size * 0.3 }).y) < four[0]!.size * 0.7)
        // The butterfly is beside the one in the light, at a distance.
        const { x, y, size, whole } = four[row]!
        expect(Math.abs(picture.butterfly!.y - y)).toBeLessThan(size)
        expect(picture.butterfly!.x - x).toBeGreaterThan(size * 1.5)
        expect(picture.butterfly!.box.left).toBeGreaterThan(whole.right)
        return row
      })
      expect(visited).toEqual(stops.map(({ row }) => row))
      const pass = visited.slice(0, four.length)
      const down = pass[0] === 0
      ways.add(down)
      expect(pass).toEqual(four.map((_, i) => (down ? i : four.length - 1 - i)))
      if (four.length > 1) visited.slice(1).forEach((row, i) => expect(row).not.toBe(visited[i]))
      const moves = [...stops.map(({ at }) => at), landings[0]! - FLY]
      moves.slice(1).forEach((at, i) => {
        expect(at - moves[i]!).toBeGreaterThan(0.25)
        expect(at - moves[i]!).toBeLessThan(1.2)
      })
      // Until it sits down, it keeps its distance.
      for (let time = times.stop - 0.5; time < landings[0]! - FLY; time += 0.03) {
        const { butterfly, students, light, signal } = look(scene, time)
        if (butterfly) for (const { whole } of students.filter(({ x }) => x < first.line.left)) expect(overlap(whole, butterfly.box), `at ${time}`).toBe(false)
        if (time < times.stop) expect(light).toBeNull()
        else if (time > times.stop + 0.2) {
          // It comes from the sign.
          const [from] = light!.ray.points
          expect(from![0]).toBeCloseTo(signal.board.box.left, 0)
          expect(light!.alpha).toBeCloseTo(0.35, 9)
          expect(Math.max(...light!.ray.points.map(([, y]) => y))).toBeGreaterThan(light!.y)
        }
      }
      expect(look(scene, times.stop - 0.45).butterfly).toBeNull()
    }
    if (count > 1) expect(ways.size).toBe(2)
  })

  test('after the first pass it goes on to each of the others equally often', () => {
    const steps = [0, 0, 0, 0]
    for (let round = 0; round < 2000; round++) {
      const { stops } = planTurn(12, 1, 20)
      stops.slice(4).forEach(({ row }, i) => steps[(row - stops[i + 3]!.row + 4) % 4]!++)
    }
    const all = steps.reduce((a, b) => a + b)
    expect(steps[0]).toBe(0)
    for (const one of steps.slice(1)) expect(Math.abs(one / all - 1 / 3)).toBeLessThan(5 * Math.sqrt(2 / 9 / all))
  })
})

describe('nothing tells the result early', () => {
  const plain = (scene: Scene, time: number) =>
    look(scene, time).drawn.map(({ kind, text, box, color, alpha, width }) => [kind, text, ...Object.values(box).map((at) => at.toFixed(3)), color, alpha, width].join(' '))
  const turn = (players: Player[], winners: Player[], seed: number, seconds: number) => {
    startWith(seed)
    return statues.prepare(players, winners, seconds)
  }
  const until = ({ cues, beats }: Scene, time: number) => [cues!, beats].map((list) => (list as { at: number }[]).filter(({ at }) => at < time))

  test.each([[2, 1], [3, 1], [3, 2], [4, 1], [4, 3], [12, 1], [12, 2], [35, 1], [35, 3]])('the same dice with another result give the same turn until the butterfly leaves, of %i students with %i drawn', (count, picks) => {
    const players = named(count)
    for (const seconds of [8, 20]) for (const seed of [1, 2, 3]) {
      startWith(seed)
      const { times, landings } = planTurn(count, picks, seconds)
      // The first ones of the shuffled list. If all drawn ones are among them, the same four stay.
      const pool = shuffled(players).slice(0, 4)
      const scenes = pool.map((_, i) => turn(players, Array.from({ length: picks }, (_, j) => pool[(i + j) % pool.length]!), seed, seconds))
      const leaves = landings[0]! - FLY
      for (const scene of scenes) {
        expect(numbersOf(before(look(scene, times.stop)))).toEqual(inOrder(numbersOf(pool)))
        for (let time = 0; time < leaves; time += seconds / 90) expect(plain(scene, time), `at ${time}`).toEqual(plain(scenes[0]!, time))
        expect(plain(scene, leaves)).toEqual(plain(scenes[0]!, leaves))
        expect(until(scene, landings[0]!)).toEqual(until(scenes[0]!, landings[0]!))
        expect(scene.cues).toEqual(scenes[0]!.cues)
      }
      // Whoever is drawn, nothing differs before the second go.
      const other = turn(players, players.slice(-picks), seed, seconds)
      for (let time = 0; time <= times.again; time += seconds / 90) expect(plain(other, time), `at ${time}`).toEqual(plain(scenes[0]!, time))
      expect(new Set(scenes.map((scene) => look(scene, landings[0]!).butterfly!.y.toFixed(1))).size).toBeGreaterThan(1)
    }
  })

  test('the order of the drawn students does not show before the butterfly leaves', () => {
    for (const count of [3, 12, 35]) {
      const players = named(count)
      const [a, b, c] = [players[2]!, players[0]!, players[count === 3 ? 1 : 7]!]
      const leaves = planTurn(count, 3, 8).landings[0]! - FLY
      const scenes = [[a, b, c], [c, b, a], [b, c, a]].map((winners) => turn(players, winners, 3, 8))
      for (let time = 0; time <= leaves; time += 0.07) for (const other of scenes) expect(plain(other, time), `at ${time}`).toEqual(plain(scenes[0]!, time))
    }
  })

  test.each([[2, 1, 8], [4, 1, 15], [12, 1, 8], [12, 3, 20], [13, 2, 8]])('no pattern helps to guess who is called first, with %i students, %i drawn and %i seconds', (count, picks, seconds) => {
    const [rounds, players] = [1500, named(count)]
    const seats = Math.min(count, 4)
    const found: Record<string, [right: number, chance: number, tries: number]> = {}
    /** A guess at some of the four, one of which is taken by chance. */
    const guess = (kind: string, among: number[], winner: number) => {
      if (among.length === 0) return
      const entry = (found[kind] ??= [0, 0, 0])
      entry[0] += among.includes(winner) ? 1 / among.length : 0
      entry[1] += 1 / seats
      entry[2]++
    }
    const { red, stop } = planTurn(count, picks, seconds).times
    for (let round = 0; round < rounds; round++) {
      const winners = shuffled(players).slice(0, picks)
      const scene = statues.prepare(players, winners, seconds)
      const leaves = scene.cues!.find(({ sound }) => sound === 'giggle')!.at - FLY
      const end = look(scene, leaves)
      const four = numbersOf(before(end))
      const winner = four.indexOf(winners[0]!.number)
      const all = four.map((_, i) => i)
      /** Those with the highest value. */
      const most = (value: (i: number) => number) => all.filter((i) => value(i) > Math.max(...all.map(value)) - 1e-6)
      const ticks = scene.cues!.filter(({ at, sound }) => sound === 'tick' && at > stop).map(({ at }) => at)
      const visits = [stop + 0.03, ...ticks.map((at) => at + 1e-6)].map((at) => four.indexOf(lit(look(scene, at))[0]!.number))
      const lengths = [stop, ...ticks, leaves]
      const often = (i: number) => visits.filter((one) => one === i).length
      const long = (i: number) => visits.reduce((sum, one, j) => sum + (one === i ? lengths[j + 1]! - lengths[j]! : 0), 0)
      const [start, still] = [look(scene, 0), look(scene, red)]
      const at = (picture: Picture, i: number) => studentOf(picture, four[i]!).x
      guess('in the light', [visits.at(-1)!], winner)
      guess('in the light before', visits.slice(-2, -1), winner)
      guess('first in the light', [visits[0]!], winner)
      guess('longest in the light', most(long), winner)
      guess('shortest in the light', most((i) => -long(i)), winner)
      guess('most often in the light', most(often), winner)
      guess('nearest to the line', most((i) => at(still, i)), winner)
      guess('farthest from the line', most((i) => -at(still, i)), winner)
      guess('walked farthest', most((i) => at(still, i) - at(start, i)), winner)
      guess('walked least', most((i) => at(start, i) - at(still, i)), winner)
      for (const i of all) guess(`place ${i + 1}`, [i], winner)
    }
    expect(Object.keys(found)).toHaveLength(10 + seats)
    for (const [kind, [right, chance, tries]] of Object.entries(found)) {
      expect(Math.abs(right - chance) / tries, kind).toBeLessThan(4.5 * Math.sqrt((1 / seats) * (1 - 1 / seats) / tries))
    }
  })
})

describe('the turn', () => {
  test('takes as long as the setting', () => {
    for (const seconds of SECONDS) for (const [count, picks] of CLASSES) expect(played(count, picks, seconds).scene.seconds).toBe(seconds)
  })

  test('has a sound for the first go, each further stop of the light and each giggle, and no other one', () => {
    for (const [count, picks] of CLASSES) for (const seconds of SECONDS) {
      const { scene, times, stops, landings } = played(count, picks, seconds, 8)
      expect(scene.cues).toEqual([
        { at: times.go, sound: 'tick' },
        ...stops.slice(1).map(({ at }) => ({ at, sound: 'tick' })),
        ...landings.map((at, i) => ({ at, sound: 'giggle', ...(i === picks - 1 && { flash: 0.4 }) })),
      ])
      landings.slice(1).forEach((at, i) => expect(at - landings[i]!).toBeGreaterThan(0.69))
    }
  })

  test('the story passes the start, the signals, the first giggle of several and the signs, each with a picture that shows it', () => {
    for (const [count, picks] of CLASSES) for (const seconds of SECONDS) {
      const { scene, players, winners, times, landings } = played(count, picks, seconds, 9)
      const { beats } = scene
      expect(beats.map(({ at }) => at)).toEqual([0, times.wait, times.red, times.again, times.stop, ...(picks > 1 ? [landings[0]] : []), landings.at(-1)])
      const pictures = beats.map(({ at }) => look(scene, at))
      expect(pictures.map(({ signal }) => signal.word)).toEqual(['SẴN SÀNG', 'KHOAN…', 'ĐỨNG IM', 'ĐI NÀO', ...Array(picks > 1 ? 3 : 2).fill('ĐỨNG IM')])
      ;[/Sẵn sàng/, /Khoan…/, /Đèn đỏ.*hóa tượng/, /Đèn xanh/, count > 4 ? /Còn 4 bức tượng/ : /Đèn đỏ/].forEach((words, i) => expect(beats[i]!.text).toMatch(words))
      expect(beats.map(({ urgent }) => urgent === true)).toEqual(beats.map((_, i) => i === 2 || i === 4))
      expect(pictures[2]!.students.every(({ plinth }) => plinth)).toBe(true)
      expect(pictures[4]!.names.filter(({ box }) => box.right < pictures[4]!.line.left)).toHaveLength(Math.min(count, 4))
      expect(pictures[4]!.butterfly).not.toBeNull()
      if (picks > 1) expect(pictures[5]!.signs.map(({ name }) => name.text)).toEqual([winners[0]!.shortName])
      expect(pictures.at(-1)!.signs).toHaveLength(picks)
      // Nobody is named before, and nobody is blamed.
      for (const { text } of beats.slice(0, -1)) for (const { name, shortName } of players) expect(text.includes(name) || text.includes(shortName)).toBe(false)
      for (const { text } of beats) expect(text).not.toMatch(/thua|lỗi|bị|bắt|loại|phạt|nhúc nhích|cử động|chậm chân/i)
      beats.slice(1).forEach(({ at }, i) => expect(at - beats[i]!.at).toBeGreaterThan(0.6))
      expect(landings[0]! - times.stop).toBeGreaterThan(1.9)
    }
  })
})
