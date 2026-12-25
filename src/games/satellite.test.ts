import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import type { Player, Scene } from '../games'
import { recorder, seededRandom, somePlayers, type Drawn } from './recorder'
import { HOP, planTurn, satellite } from './satellite'
import { shuffled } from './tools'

// The same turns on every computer. Not with a spy: it would remember millions of calls until the memory is full.
const { random } = Math
const startWith = (seed: number) => void (Math.random = seededRandom(seed))
beforeEach(() => startWith(1))
afterEach(() => void (Math.random = random))

/** Names of the same length, so that nothing in the picture depends on them. */
const named = (count: number) => somePlayers(count, (i) => `Trần Em ${String.fromCharCode(65 + (i % 26))}${10 + i}x`)
const LARGE = [1264, 566] as const // the picture at 1280 x 720 px
const SIZES = [LARGE, [1904, 910], [1384, 890], [320, 430], [310, 180], [568, 180], [374, 640], [900, 1500]] as const
type Size = readonly [number, number]
const CLASSES = [[1, 1], [2, 1], [2, 2], [3, 1], [3, 3], [4, 1], [4, 3], [5, 1], [6, 3], [12, 1], [12, 2], [13, 1], [35, 3], [60, 1], [60, 3]] as const
const SECONDS = [8, 15, 20] as const

function played(count: number, picks: number, seconds = 8, seed = 1, players = named(count)) {
  startWith(seed + 1000)
  const winners = shuffled(players).slice(0, picks)
  startWith(seed)
  const scene = satellite.prepare(players, winners, seconds)
  startWith(seed)
  return { players, winners, scene, ...planTurn(count, picks, seconds) }
}

type Box = Drawn['box']
const overlap = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
const inside = (box: Box, [width, height]: Size) => box.left > 0 && box.top > 0 && box.right < width && box.bottom < height
const within = (a: Box, b: Box) => a.left >= b.left && a.right <= b.right && a.top >= b.top && a.bottom <= b.bottom
const middleOf = ({ left, top, right, bottom }: Box) => ({ x: (left + right) / 2, y: (top + bottom) / 2 })
const touching = (list: Box[]) => list.flatMap((one, i) => list.slice(i + 1).filter((two) => overlap(one, two)))

/** What a picture shows. */
function look(scene: Scene, time: number, [width, height]: Size = LARGE, textScale = 1) {
  const { view, drawn, log } = recorder(width, height, textScale)
  scene.draw(view, time)
  // How far each ring goes, from 0 to 100.
  const rings = log.filter((line) => /^arc 0,-?[\d.]+,23,/.test(line)).map((line) => (Number(line.split(',').at(-1)) / Math.PI + 0.5) * 50)
  const pillars = drawn.flatMap((head, i) => {
    if (head.kind !== 'fill' || !String(head.color).startsWith('student-')) return []
    const ring = drawn[i + 1]!.color === 'beak' ? drawn[i + 1]! : null
    const text = drawn[i + (ring ? 2 : 1)]!
    if (!/^\d+$/.test(text.text)) return [] // a wing of the satellite
    const [foot, post] = [drawn[i - 2]!, drawn[i - 1]!]
    return [{
      number: Number(text.text), text, head, foot, post, color: head.color, alpha: Number(head.alpha), ring, clear: ring ? rings.shift()! : 0,
      size: (head.box.right - head.box.left) / 2, ...middleOf(head.box), base: middleOf(foot.box),
    }]
  })
  const boxes = drawn.filter((one, i) => one.kind === 'fill' && one.color === 'board' && drawn[i + 1]?.color !== 'board-frame')
  const signs = drawn.flatMap((one, i) => one.color === 'board' && drawn[i + 1]?.color === 'board-frame'
    ? [{ box: drawn[i + 1]!.box, name: drawn[i + 2]!, rank: /^\d\.$/.test(drawn[i + 3]?.text ?? '') ? drawn[i + 3]!.text : '' }] : [])
  const texts = drawn.filter(({ kind }) => kind === 'text')
  const [logBox, panelBox] = boxes.map(({ box }) => box) as [Box, Box]
  const beam = drawn.filter(({ kind, color, points }) => kind === 'fill' && color === 'boost' && points.length === 14)
  const [left, top] = [drawn.find(({ color }) => color === 'water')!.box, drawn.find(({ color, points }) => color === 'on-board' && points.length === 4)!]
  return {
    drawn, pillars, signs, logBox, panelBox,
    disc: left, body: top,
    beam: beam.length && Number(beam[0]!.alpha) > 0 ? beam : null,
    ray: drawn.find(({ kind, color, points }) => kind === 'fill' && color === 'beak' && points.length === 3),
    cloud: drawn.find(({ color, points }) => color === 'on-board' && points.length === 24)!,
    wave: drawn.find(({ kind, color, points }) => kind === 'stroke' && color === 'boost' && points.length === 81)!,
    log: texts.filter(({ box }) => overlap(box, logBox) && box.left < logBox.right),
    panel: texts.filter(({ text }) => /sóng$|^Sóng|quét$/.test(text)),
    percents: texts.filter(({ text }) => /^Rõ \d+%$/.test(text)),
    names: texts.filter(({ text }) => /x$/.test(text)),
  }
}
type Picture = ReturnType<typeof look>
const numbersOf = (list: { number: number }[]) => list.map(({ number }) => number)
const inOrder = (list: number[]) => [...list].sort((a, b) => a - b)
/** At whom the ray points: its far edge lies across the head. */
const pointedAt = ({ ray, pillars }: Picture) => {
  const [, a, b] = ray!.points
  return pillars.find(({ x, y, size }) => Math.hypot((a![0] + b![0]) / 2 - x, (a![1] + b![1]) / 2 - y) < size * 0.01)?.number
}
const wordsOf = (list: Drawn[]) => list.map(({ text }) => text)

describe('ends on the drawn students', () => {
  test.each([1, 2, 4, 5, 12])('each of %i students can be greeted', (count) => {
    const players = named(count)
    for (const winner of players) {
      const scene = satellite.prepare(players, [winner], 8)
      for (const time of [scene.beats.at(-1)!.at, scene.seconds]) {
        const picture = look(scene, time)
        expect(picture.signs.map(({ name }) => name.text)).toEqual([winner.shortName])
        expect(pointedAt(picture)).toBe(winner.number)
        expect(picture.pillars.filter(({ clear }) => clear > 0).map(({ number, clear }) => [number, clear])).toEqual([[winner.number, 100]])
        expect(wordsOf(picture.percents)).toEqual(['Rõ 100%'])
      }
    }
  })

  test.each(CLASSES)('of %i students the %i drawn ones are greeted in their order, and nobody else', (count, picks) => {
    for (const seconds of SECONDS) for (const seed of [1, 2, 3]) {
      const { scene, players, winners, hellos, leaves } = played(count, picks, seconds, seed)
      expect(hellos).toHaveLength(picks)
      hellos.forEach((hello, i) => {
        const [before, now] = [look(scene, hello - 0.001), look(scene, hello)]
        const called = winners.slice(0, i + 1)
        expect(before.signs).toHaveLength(i)
        expect(wordsOf(before.percents).filter((text) => text === 'Rõ 100%')).toHaveLength(i)
        expect(pointedAt(before)).toBe(winners[i]!.number)
        expect(pointedAt(look(scene, leaves[i]! + HOP + 1e-6))).toBe(winners[i]!.number)
        // All who were greeted keep sign, place in the order, ring and percentage, beside their pillar.
        const wanted = called.map(({ shortName, number }, j) => ({ name: shortName, rank: picks > 1 ? `${j + 1}.` : '', number }))
        const found = now.signs.map(({ name, rank, box }) => {
          const beside = now.pillars.filter(({ y, size, x }) => Math.abs(y - middleOf(box).y) < size && x < box.left).sort((a, b) => b.x - a.x)[0]!
          expect(box.left - beside.x).toBeLessThan(beside.size * 2)
          return { name: name.text, rank, number: beside.number }
        })
        expect(found.sort((a, b) => a.rank.localeCompare(b.rank))).toEqual(wanted)
        expect(inOrder(numbersOf(now.pillars.filter(({ clear }) => clear === 100)))).toEqual(inOrder(numbersOf(called)))
      })
      expect(look(scene, hellos.at(-1)! - 0.001).pillars.every(({ alpha }) => alpha === 1)).toBe(true)
      const end = look(scene, seconds)
      expect(end.pillars).toHaveLength(Math.min(count, 4))
      for (const { number, alpha } of end.pillars) expect(alpha).toBe(numbersOf(winners).includes(number) ? 1 : 0.35)
      for (const { text, alpha } of end.names) expect(alpha).toBe(winners.some(({ shortName }) => shortName === text) ? 1 : 0.35)
      const [one, two, three] = winners.map(({ shortName }) => shortName)
      expect(scene.beats.at(-1)!.text).toBe(`Vệ tinh chào ${[winners[0]!.name, `${one} và ${two}`, `${one}, ${two} và ${three}`][picks - 1]}!`)
      expect(players).toHaveLength(count)
    }
  })

  test('names, numbers and percentages can be read, in every size of the picture, and nothing covers them', () => {
    for (const name of [(i: number) => `Trần Em ${10 + i}x`, (i: number) => `${'W'.repeat(60)}${i}x`, () => 'Lê Anx']) for (const count of [1, 2, 3, 4, 12, 60]) {
      const players = somePlayers(count, name)
      for (const picks of [1, 2, 3].filter((one) => one <= count)) {
        const { scene, times, tries, hellos } = played(count, picks, 8, picks, players)
        for (const size of SIZES) for (const textScale of [1, 1.5]) {
          const first = look(scene, times.near, size, textScale)
          const { at, cut } = tries[0]!
          for (const time of [times.near, at + HOP + 0.01, cut - 0.1, cut, cut + 0.15, hellos[0]! - 0.1, hellos[0]!, scene.seconds]) {
            const where = `${count} at ${size} x${textScale}, ${time}`
            const { names, percents, pillars, signs, drawn } = look(scene, time, size, textScale)
            expect(names, where).toHaveLength(Math.min(count, 4))
            // They stand still from the first moment on, also when the sign comes.
            expect(names.map(({ box }) => Object.values(box).map((one) => one.toFixed(3)))).toEqual(first.names.map(({ box }) => Object.values(box).map((one) => one.toFixed(3))))
            const important = [...names, ...percents, ...pillars.map(({ text }) => text)]
            expect(touching([...names, ...percents, ...pillars.map(({ head }) => head)].map(({ box }) => box)), where).toEqual([])
            for (const one of important) {
              expect(inside(one.box, size), `${one.text}, ${where}`).toBe(true)
              for (const other of drawn.slice(drawn.indexOf(one) + 1)) expect(overlap(other.box, one.box), `${other.kind} ${other.text} over ${one.text}, ${where}`).toBe(false)
            }
            for (const { foot, ring, head } of pillars) for (const { box } of [foot, ring ?? head]) expect(inside(box, size), where).toBe(true)
            for (const { box, name: words } of signs) {
              expect(inside(box, size) && within(words.box, box), where).toBe(true)
              for (const { head, ring } of pillars) expect(overlap((ring ?? head).box, box), where).toBe(false)
            }
            expect(touching(signs.map(({ box }) => box))).toEqual([])
            if (size === LARGE && name(1).length < 12) for (const { box } of names) expect(box.bottom - box.top).toBeGreaterThan(48)
            if (size === LARGE) for (const { box } of percents) expect(box.bottom - box.top).toBeGreaterThan(40)
          }
        }
      }
    }
  })
})

describe('signals and beam', () => {
  test('before the start everybody has a pillar on the disc, in the order of the list, and nothing covers a number', () => {
    for (const size of SIZES) for (const textScale of [1, 1.5]) for (const count of [1, 2, 3, 4, 5, 11, 12, 13, 35, 59, 60]) {
      const players = named(count)
      const { pillars, drawn, log, panel, logBox, panelBox, cloud, body, ray, beam, percents, names, signs, disc } = look(satellite.prepare(players, [], 8), 0, size, textScale)
      const where = `${count} at ${size} x${textScale}`
      expect(numbersOf(pillars)).toEqual(players.map(({ number }) => number))
      expect(pillars.map(({ color }) => color)).toEqual(players.map(({ color }) => color))
      expect([ray, percents, names, signs]).toEqual([undefined, [], [], []])
      expect(beam).toHaveLength(3)
      expect(touching([...pillars.map(({ head }) => head.box), logBox, panelBox, body.box]), where).toEqual([])
      pillars.forEach(({ text, head, foot, post, base, x, y, size: radius, alpha }, i) => {
        for (const { box } of [head, foot, post]) expect(inside(box, size), where).toBe(true)
        expect(alpha).toBe(1)
        expect(within(text.box, head.box)).toBe(true)
        for (const other of drawn.slice(drawn.indexOf(text) + 1)) expect(overlap(other.box, text.box), `${other.kind} ${other.text} over ${text.text}, ${where}`).toBe(false)
        // Its foot stands on the disc.
        const { x: midX, y: midY } = middleOf(disc)
        expect(Math.hypot((base.x - midX) / (disc.right - midX), (base.y - midY) / (disc.bottom - midY)), where).toBeLessThan(1)
        const next = pillars[i + 1]
        if (next) expect(next.y > y + 1 || (Math.abs(next.y - y) < 1 && next.x > x), where).toBe(true)
        if (size === LARGE) expect(radius).toBeGreaterThan(24)
      })
      // Above the disc: log, satellite, cloud and panel, which do not touch.
      expect(wordsOf(log)).toEqual([`Thấy ${count} tín hiệu`])
      expect(wordsOf(panel)).toEqual(['Chờ quét'])
      expect(touching([logBox, panelBox, cloud.box, body.box]), where).toEqual([])
      for (const box of [logBox, panelBox, cloud.box, body.box]) expect(inside(box, size), where).toBe(true)
    }
  })

  test.each(CLASSES)('of %i students (%i drawn) at most ten are left after the first round and four after the second, as the texts say', (count, picks) => {
    for (const seconds of SECONDS) for (const seed of [1, 2]) {
      const { scene, times, winners } = played(count, picks, seconds, seed)
      const [first, second] = [look(scene, times.again), look(scene, times.few)]
      const [some, few] = [numbersOf(first.pillars), numbersOf(second.pillars)]
      expect(some).toHaveLength(count > 15 ? 10 : count > 4 ? Math.ceil((count + 4) / 2) : count)
      expect(few).toHaveLength(Math.min(count, 4))
      for (const { number } of winners) expect(few).toContain(number)
      for (const number of few) expect(some).toContain(number)
      expect(first.pillars.every(({ alpha }) => alpha === 1)).toBe(true)
      const said = (text: string) => (count === 1 ? /một tín hiệu/i.test(text) : Number(text.match(/\d+/)![0]))
      expect(said(scene.beats[1]!.text)).toBe(count === 1 || some.length)
      expect(said(scene.beats[2]!.text)).toBe(count === 1 || few.length)
      expect(wordsOf(first.log)).toEqual([`Thấy ${count} tín hiệu`, `Vòng 1: còn ${some.length}`])
      expect(wordsOf(second.log)).toEqual([`Thấy ${count} tín hiệu`, `Vòng 1: còn ${some.length}`, `Vòng 2: còn ${few.length}`])
      expect(look(scene, times.again - 0.01).log).toHaveLength(1)
      // Nobody is said to be gone when nobody is.
      if (some.length === count) expect(scene.beats[1]!.text).not.toContain('Còn')
      if (few.length === count) expect(scene.beats[2]!.text).not.toContain('Còn')
    }
  })

  test('the beam goes round twice, and a signal goes out when its front has passed', () => {
    for (const size of [LARGE, [374, 640]] as const) for (const seconds of SECONDS) {
      const { scene, times } = played(35, 1, seconds, 4)
      const start = look(scene, 0, size)
      const { x: midX, y: midY } = middleOf(start.disc)
      const angle = (x: number, y: number) => (Math.atan2((y - midY) / (start.disc.bottom - midY), (x - midX) / (start.disc.right - midX)) / (2 * Math.PI) + 1) % 1
      const front = (time: number) => {
        const [x, y] = look(scene, time, size).beam![0]!.points[1]!
        return angle(x, y)
      }
      let [turned, last] = [0, 0]
      for (let time = 0.01; time < times.twice; time += 0.01) {
        const now = front(time)
        turned += (now - last + 1) % 1
        last = now
      }
      expect(turned).toBeGreaterThan(1.97)
      expect(turned).toBeLessThan(2.001)
      expect(look(scene, times.few, size).beam).toBeNull()
      expect(front(times.once + 0.05)).toBeCloseTo(front(times.again), 9)
      for (const [from, to, still] of [[0, times.once, times.again], [times.again, times.twice, times.few]] as const) {
        const left = numbersOf(look(scene, still, size).pillars)
        const goes = look(scene, from, size).pillars.filter(({ number }) => !left.includes(number))
        expect(goes.length).toBeGreaterThan(3)
        for (const { number, base } of goes) {
          const passes = from + angle(base.x, base.y) * (to - from)
          const alpha = (time: number) => look(scene, time, size).pillars.find((one) => one.number === number)?.alpha ?? 0
          expect(alpha(passes - 0.001)).toBe(1)
          expect(alpha(passes + 0.125)).toBeCloseTo(0.5, 1)
          expect(alpha(passes + 0.251)).toBe(0)
        }
      }
    }
  })

  test.each([[5, 1], [12, 3], [35, 1]])('each of %i students is left equally often after both rounds, with %i drawn', (count, picks) => {
    const [rounds, players] = [4000, named(count)]
    const often = [Array<number>(count).fill(0), Array<number>(count).fill(0)]
    const { again, few } = planTurn(count, picks, 8).times
    for (let round = 0; round < rounds; round++) {
      const scene = satellite.prepare(players, shuffled(players).slice(0, picks), 8)
      ;[again, few].forEach((time, i) => look(scene, time).pillars.forEach(({ number }) => often[i]![number - 1]!++))
    }
    for (const list of often) {
      const chance = list.reduce((a, b) => a + b) / rounds / count
      // Five standard deviations.
      for (const one of list) expect(Math.abs(one / rounds - chance)).toBeLessThanOrEqual(5 * Math.sqrt((chance * (1 - chance)) / rounds))
    }
  })
})

describe('ray, percentage and cloud', () => {
  /** How often the wave turns up or down. */
  const turns = ({ wave }: Picture) => wave.points.filter(([, y], i, { [i - 1]: a, [i + 1]: b }) => a && b && (y - a[1]) * (b[1] - y) < 0).length

  test.each(CLASSES)('with %i students (%i drawn) number, ring and panel say the same, at one student only', (count, picks) => {
    for (const seconds of SECONDS) {
      const { scene, tries, leaves, hellos, times } = played(count, picks, seconds, 6)
      const few = numbersOf(look(scene, times.near).pillars)
      const parts = [...tries.map(({ at, cut, row }) => ({ at, cut, number: few[row]! })), ...leaves.map((at, i) => ({ at, cut: hellos[i]!, number: 0 }))]
      for (const { at, cut, number } of parts) {
        const values = Array.from({ length: 12 }, (_, i) => {
          const picture = look(scene, at + HOP + 1e-6 + ((cut - at - HOP) * i) / 12)
          const now = picture.pillars.filter(({ clear }) => clear < 100 && clear > 0)
          const to = pointedAt(picture)
          if (number) expect(to).toBe(number)
          const clear = Number(picture.panel[0]!.text.match(/^Sóng rõ (\d+)%$/)![1])
          expect(numbersOf(now)).toEqual(clear > 0 ? [to] : [])
          for (const one of now) {
            expect(one.clear).toBeCloseTo(clear, 6)
            expect(one.ring!.box.right - one.x).toBeLessThan(one.size * 1.3)
          }
          const own = picture.percents.filter(({ text }) => text !== 'Rõ 100%')
          expect(wordsOf(own)).toEqual([`Rõ ${clear}%`])
          const { x, y, size } = picture.pillars.find((one) => one.number === to)!
          expect(own[0]!.box.left - x).toBeLessThan(size * 3.1)
          expect(own[0]!.box.top > y && own[0]!.box.bottom < y + size * 3).toBe(true)
          return clear
        })
        expect(values).toEqual(inOrder(values))
        expect(values[0]).toBeLessThan(5)
        expect(values.at(-1)).toBeGreaterThan(70)
      }
      // On the way there is no number, except at those who were greeted.
      for (const { at } of parts) expect(look(scene, at + HOP / 2).percents.every(({ text }) => text === 'Rõ 100%')).toBe(true)
      for (const { at } of parts) expect(wordsOf(look(scene, at + HOP / 2).panel)).toEqual(['Đang tìm sóng'])
      expect(turns(look(scene, seconds))).toBeLessThan(8)
      expect(turns(look(scene, times.near))).toBeGreaterThan(20)
    }
  })

  test.each(CLASSES)('with %i students (%i drawn) a cloud comes in between at 80 to 98%, and the signal is lost before the ray leaves', (count, picks) => {
    for (const seconds of SECONDS) for (const seed of [1, 2, 3]) {
      const { scene, tries, leaves } = played(count, picks, seconds, seed)
      expect(tries.length).toBeGreaterThan(0)
      expect(tries.length).toBeLessThan(5)
      tries.forEach(({ at, cut, peak, row }, i) => {
        const next = tries[i + 1]?.at ?? leaves[0]!
        expect(peak >= 80 && peak <= 98).toBe(true)
        expect(row).toBeLessThan(Math.min(count, 4))
        for (const size of [LARGE, [320, 430], [374, 640]] as const) {
          const [before, now, late] = [look(scene, at + HOP, size), look(scene, cut, size), look(scene, next - 0.02, size)]
          const [x, y] = now.ray!.points[0]!
          // Just below the satellite, in the middle of the ray, above the disc. Before that beside it.
          expect(middleOf(now.cloud.box).x).toBeCloseTo(x, -1)
          expect(now.cloud.box.top - y).toBeLessThan(10)
          expect(now.cloud.box.bottom).toBeLessThan(now.disc.top + 2)
          if (tries[i - 1] === undefined || at + HOP < cut - 0.3) expect(before.cloud.box.left).toBeGreaterThan(x)
          expect(late.cloud.box).toEqual(now.cloud.box)
          expect(touching([now.logBox, now.panelBox, now.cloud.box])).toEqual([])
          expect(wordsOf(now.percents)).toEqual([`Rõ ${peak}%`])
          expect(Number(late.percents[0]!.text.match(/\d+/)![0])).toBeLessThan(5)
        }
        expect(cut - at - HOP).toBeGreaterThan(0.45)
        expect(cut - at - HOP).toBeLessThan(3.9)
        expect(next - at).toBeLessThan(4.6)
        const beat = scene.beats.find((one) => one.at === cut)!
        expect(beat.text).toBe(i > 0 ? `Lại có mây ở ${peak}%! Dò tiếp nào!` : `Rõ ${peak}% thì có mây! Dò lại nào!`)
        expect(beat.urgent).toBe(true)
      })
      // When the signal becomes clear, no cloud is near.
      const end = look(scene, seconds)
      expect(end.cloud.box.left).toBeGreaterThan(end.ray!.points[0]![0])
    }
  })

  test('how often a cloud comes is not the same in all turns', () => {
    for (const [picks, seconds, wanted] of [
      [1, 8, [1, 2]], [1, 15, [1, 2, 3]], [2, 15, [1, 2, 3]], [3, 15, [1, 2, 3]], [1, 20, [2, 3, 4]], [2, 20, [2, 3, 4]], [3, 20, [2, 3]],
    ] as const) {
      const seen = new Set(Array.from({ length: 90 }, () => planTurn(35, picks, seconds).tries.length))
      expect(inOrder([...seen])).toEqual(wanted)
    }
  })

  test('each try goes to any of the few equally often, also to the one before', () => {
    for (const count of [2, 3, 4, 35]) {
      const seats = Math.min(count, 4)
      const turns = Array.from({ length: 3000 }, () => planTurn(count, 1, 20).tries.map(({ row }) => row))
      const near = (often: number, of: number) => expect(Math.abs(often / of - 1 / seats)).toBeLessThan(5 * Math.sqrt((1 / seats) * (1 - 1 / seats) / of))
      for (const i of [0, 1, 2]) for (let seat = 0; seat < seats; seat++) near(turns.filter((rows) => rows[i] === seat).length, turns.filter((rows) => i < rows.length).length)
      const pairs = turns.flatMap((rows) => rows.slice(1).map((row, i) => row === rows[i]))
      near(pairs.filter(Boolean).length, pairs.length)
    }
  })

  test('while the satellite tunes in, the number never stands still for long, and the wave always moves', () => {
    for (const seconds of SECONDS) for (const picks of [1, 3]) for (const seed of [1, 2, 3, 4, 5]) {
      const { scene, tries, leaves, hellos } = played(12, picks, seconds, seed)
      for (const { at, cut } of [...tries, { at: leaves[0]!, cut: hellos[0]! }]) {
        let [same, last] = [0, look(scene, at + HOP + 0.01)]
        for (let time = at + HOP + 0.06; time < cut; time += 0.05) {
          const now = look(scene, time)
          same = now.panel[0]!.text === last.panel[0]!.text ? same + 0.05 : 0
          expect(same, `${seconds} s, ${picks}, ${seed} at ${time}`).toBeLessThan(0.65)
          expect(now.wave.points).not.toEqual(last.wave.points)
          last = now
        }
      }
    }
  })

  test('at 20 seconds the signals of the second and third drawn student rise for half a second or more, too', () => {
    const { scene, hellos } = played(35, 3, 20)
    for (const [i, hello] of hellos.entries()) if (i > 0) {
      const { panel } = look(scene, hello - 0.5)
      expect(Number(panel[0]!.text.match(/^Sóng rõ (\d+)%$/)?.[1])).toBeLessThan(30)
    }
  })

  test('each line of the log comes with what it speaks of, and lies inside its box', () => {
    for (const [count, picks] of CLASSES) for (const seconds of SECONDS) {
      const { scene, tries, leaves, hellos, times, winners } = played(count, picks, seconds, 7)
      const few = numbersOf(look(scene, times.near).pillars)
      const lines = [
        [0, `Thấy ${count} tín hiệu`], [times.again, null], [times.few, `Vòng 2: còn ${few.length}`],
        ...tries.flatMap(({ at, cut, row }) => [[at + HOP, `Dò sóng số ${few[row]}`], [cut, 'Mây bay ngang']]),
        ...winners.flatMap(({ number }, i) => [[leaves[i]! + HOP, `Dò sóng số ${number}`], [hellos[i]!, `Đã chào số ${number}`]]),
      ] as [number, string | null][]
      lines.forEach(([at, text], i) => {
        for (const size of SIZES) for (const textScale of [1, 1.5]) {
          const { log, logBox, panel, panelBox, wave } = look(scene, at, size, textScale)
          expect(log).toHaveLength(Math.min(i + 1, 4))
          if (text) expect(log.at(-1)!.text).toBe(text)
          expect(touching(log.map(({ box }) => box))).toEqual([])
          for (const { box } of log) expect(within(box, logBox), `${text} at ${size}`).toBe(true)
          for (const { box } of [...panel, wave]) expect(within(box, panelBox), `panel at ${size}`).toBe(true)
          expect(overlap(panel[0]!.box, wave.box)).toBe(false)
        }
        if (i > 0) expect(look(scene, at - 0.001).log.at(-1)!.text).not.toBe(look(scene, at).log.at(-1)!.text)
      })
    }
  })
})

describe('nothing tells the result early', () => {
  const plain = (scene: Scene, time: number) =>
    look(scene, time).drawn.map(({ kind, text, box, color, alpha, width, points }) => [kind, text, ...Object.values(box).map((at) => at.toFixed(3)), points.length, color, alpha, width].join(' '))
  const turn = (players: Player[], winners: Player[], seed: number, seconds: number) => {
    startWith(seed)
    return satellite.prepare(players, winners, seconds)
  }
  const until = ({ cues, beats }: Scene, time: number) => [cues!, beats].map((list) => (list as { at: number }[]).filter(({ at }) => at < time))

  test.each([[2, 1], [3, 1], [3, 2], [4, 1], [4, 3], [12, 1], [12, 2], [35, 1], [35, 3]])('the same dice with another result give the same turn until the ray leaves, of %i students with %i drawn', (count, picks) => {
    const players = named(count)
    for (const seconds of [8, 20]) for (const seed of [1, 2, 3]) {
      startWith(seed)
      const { hellos, leaves } = planTurn(count, picks, seconds)
      // The first ones of the shuffled list. If all drawn ones are among them, the same four are left.
      const pool = shuffled(players).slice(0, 4)
      const scenes = pool.map((_, i) => turn(players, Array.from({ length: picks }, (_, j) => pool[(i + j) % pool.length]!), seed, seconds))
      for (const scene of scenes) {
        for (let time = 0; time < leaves[0]!; time += seconds / 90) expect(plain(scene, time), `at ${time}`).toEqual(plain(scenes[0]!, time))
        expect(plain(scene, leaves[0]!)).toEqual(plain(scenes[0]!, leaves[0]!))
        expect(until(scene, hellos[0]!)).toEqual(until(scenes[0]!, hellos[0]!))
        expect(scene.cues).toEqual(scenes[0]!.cues)
      }
      expect(new Set(scenes.map((scene) => pointedAt(look(scene, hellos[0]!)))).size).toBe(pool.length)
    }
  })

  test('the order of the drawn students does not show before the ray leaves', () => {
    for (const count of [3, 12, 35]) {
      const players = named(count)
      const [a, b, c] = [players[2]!, players[0]!, players[count === 3 ? 1 : 7]!]
      startWith(3)
      const [leaves] = planTurn(count, 3, 8).leaves
      const scenes = [[a, b, c], [c, b, a], [b, c, a]].map((winners) => turn(players, winners, 3, 8))
      for (let time = 0; time <= leaves!; time += 0.07) for (const other of scenes) expect(plain(other, time), `at ${time}`).toEqual(plain(scenes[0]!, time))
    }
  })

  test.each([[2, 1, 8], [4, 1, 15], [12, 1, 8], [12, 2, 20], [12, 3, 20], [35, 1, 20]])('no pattern helps to guess who is greeted first, with %i students, %i drawn and %i seconds', (count, picks, seconds) => {
    const [rounds, players] = [2500, named(count)]
    const seats = Math.min(count, 4)
    const found: Record<string, [right: number, chance: number, tries: number]> = {}
    /** A guess at some of the few, one of which is taken by chance. */
    const guess = (kind: string, among: number[], winner: number) => {
      if (among.length === 0) return
      const entry = (found[kind] ??= [0, 0, 0])
      entry[0] += among.includes(winner) ? 1 / among.length : 0
      entry[1] += 1 / seats
      entry[2]++
    }
    for (let round = 0; round < rounds; round++) {
      const winners = shuffled(players).slice(0, picks)
      const scene = satellite.prepare(players, winners, seconds)
      // Only from what the class sees: the picture at each cloud.
      const seen = scene.beats.filter(({ urgent }) => urgent).map(({ at }) => look(scene, at))
      const few = numbersOf(seen[0]!.pillars)
      const winner = few.indexOf(winners[0]!.number)
      const all = few.map((_, i) => i)
      const tried = seen.map((picture) => few.indexOf(pointedAt(picture)!))
      const peaks = seen.map(({ pillars }) => Math.max(...pillars.map(({ clear }) => clear)))
      const often = (i: number) => tried.filter((one) => one === i).length
      const most = (value: (i: number) => number) => all.filter((i) => value(i) === Math.max(...all.map(value)))
      guess('hidden last', [tried.at(-1)!], winner)
      guess('hidden first', [tried[0]!], winner)
      guess('hidden most often', most(often), winner)
      guess('never hidden', all.filter((i) => often(i) === 0), winner)
      guess('hidden at the highest percentage', [tried[peaks.indexOf(Math.max(...peaks))]!], winner)
      guess('hidden at the lowest percentage', [tried[peaks.indexOf(Math.min(...peaks))]!], winner)
      guess(`hidden last of ${tried.length}`, [tried.at(-1)!], winner)
      guess('the next one after the last', [(tried.at(-1)! + 1) % seats], winner)
      for (const i of all) guess(`place ${i + 1}`, [i], winner)
    }
    expect(Object.keys(found).length).toBeGreaterThanOrEqual(8 + seats)
    for (const [kind, [right, chance, tries]] of Object.entries(found)) {
      expect(Math.abs(right - chance) / tries, kind).toBeLessThan(4.5 * Math.sqrt((1 / seats) * (1 - 1 / seats) / tries))
    }
  })
})

describe('the turn', () => {
  test('takes as long as the setting', () => {
    for (const seconds of SECONDS) for (const [count, picks] of CLASSES) expect(played(count, picks, seconds).scene.seconds).toBe(seconds)
  })

  test('has a sound when the ray reaches a signal, lights up at the last greeting, and nothing else', () => {
    for (const [count, picks] of CLASSES) for (const seconds of SECONDS) {
      const { scene, tries, leaves, hellos } = played(count, picks, seconds, 8)
      expect(scene.cues).toEqual([
        ...[...tries.map(({ at }) => at), leaves[0]!].map((at) => ({ at: at + HOP, sound: 'tick' })),
        { at: hellos.at(-1)!, flash: 0.4 },
      ])
    }
  })

  test('the story passes the rounds, the clouds, the first greeting of several and the signs, and hunts nobody', () => {
    for (const [count, picks] of CLASSES) for (const seconds of SECONDS) {
      const { scene, players, winners, times, tries, hellos } = played(count, picks, seconds, 9)
      const { beats } = scene
      expect(beats.map(({ at }) => at)).toEqual([0, times.again, times.near, ...tries.map(({ cut }) => cut), ...(picks > 1 ? [hellos[0]] : []), hellos.at(-1)])
      expect(beats[0]!.text).toMatch(count > 1 ? new RegExp(`quét ${count} tín hiệu`) : /quét tìm tín hiệu/)
      expect(look(scene, times.near).names).toHaveLength(Math.min(count, 4))
      if (picks > 1) {
        expect(look(scene, hellos[0]!).signs.map(({ name }) => name.text)).toEqual([winners[0]!.shortName])
        expect(beats.at(-2)!.text).toBe('Rõ 100%! Chào xong, vệ tinh dò tiếp!')
        expect(wordsOf(look(scene, hellos[0]!).panel)).toEqual(['Sóng rõ 100%'])
      }
      expect(beats.filter(({ urgent }) => urgent)).toHaveLength(tries.length)
      const log = [0, times.few, ...tries.flatMap(({ at, cut }) => [at + HOP, cut]), seconds].flatMap((time) => wordsOf(look(scene, time).log))
      for (const text of beats.slice(0, -1).map(({ text }) => text)) for (const { name, shortName } of players) expect(text.includes(name) || text.includes(shortName)).toBe(false)
      for (const text of [...beats.map(({ text }) => text), ...log, satellite.title, satellite.tag, satellite.description]) {
        expect(text).not.toMatch(/truy|săn|lùng|mục tiêu|khóa|khoá|nghi|tấn công|tường lửa|bắt|bị|thua|loại|lỗi|cơ hội|may mắn/i)
      }
      // Each text stands long enough, and nothing waits too long.
      beats.slice(1).forEach(({ at }, i) => expect(at - beats[i]!.at, `${count} ${picks} ${seconds} ${i}`).toBeGreaterThan(0.69))
      beats.slice(1).forEach(({ at }, i) => expect(at - beats[i]!.at).toBeLessThan(4.7))
    }
  })

  test('the satellite smiles only when a signal is clear', () => {
    const { scene, times, hellos } = played(12, 1)
    const mouth = (time: number) => {
      const { drawn } = look(scene, time)
      const { box } = drawn.filter(({ kind, color }) => kind === 'stroke' && color === 'ink').at(-1)!
      return box.bottom - box.top
    }
    expect(mouth(times.near)).toBe(mouth(hellos[0]! - 0.001))
    expect(mouth(hellos[0]!)).toBeGreaterThan(mouth(times.near) * 1.5)
  })
})
