import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import type { Player, Scene } from '../games'
import { clawMachine, gripAt, LINES, planGrip } from './claw-machine'
import { recorder, seededRandom, somePlayers, type Drawn } from './recorder'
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
const CLASSES = [[1, 1], [2, 1], [2, 2], [3, 1], [3, 3], [4, 1], [4, 3], [5, 3], [12, 1], [12, 2], [35, 3], [60, 1], [60, 3]] as const
const FALL = 0.45

/** A turn, and when its balls fall. */
function played(count: number, picks: number, seconds = 8, seed = 1) {
  const players = named(count)
  startWith(seed + 1000)
  const winners = shuffled(players).slice(0, picks)
  startWith(seed)
  const scene = clawMachine.prepare(players, winners, seconds)
  const { times } = planGrip(1, 0, seconds)
  const falls = scene.cues!.filter(({ sound, at }) => sound === 'tick' && at !== times.grab && at !== times.release).map(({ at }) => at)
  return { players, winners, scene, times, falls }
}

const middle = ({ box }: Pick<Drawn, 'box'>) => ({ x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 })
const wideOf = ({ box }: Drawn) => box.right - box.left
const highOf = ({ box }: Pick<Drawn, 'box'>) => box.bottom - box.top
const overlap = (a: Drawn['box'], b: Drawn['box']) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

/** The picture in its parts. */
function look(scene: Scene, time: number, [width, height]: Size = LARGE, textScale = 1) {
  const { view, drawn } = recorder(width, height, textScale)
  scene.draw(view, time)
  const balls = drawn.flatMap((one, i) => {
    const disc = drawn[i - 1]
    if (one.kind !== 'text' || !/^\d+$/.test(one.text) || !String(disc?.color).startsWith('student-')) return []
    const name = drawn[i + 1]?.kind === 'text' ? drawn[i + 1]! : null
    const cap = drawn[i + (name ? 2 : 1)]!
    return [{ number: Number(one.text), ...middle(disc!), size: wideOf(disc!) / 2, box: disc!.box, color: disc!.color, alpha: disc!.alpha, text: one, name, cap, index: i }]
  })
  const strokes = (color: string) => drawn.filter((one) => one.kind === 'stroke' && one.color === color)
  // Two fingers make a hand. They begin above the ball.
  const fingers = strokes('student-2')
  const hands = fingers.flatMap((one, i) => i % 2 ? [] : [{ top: { x: one.points[0]![0], y: one.points[0]![1] }, wide: fingers[i + 1]!.box.right - one.box.left, box: { ...one.box, right: fingers[i + 1]!.box.right }, open: Math.abs(one.points[2]![0] - one.points[0]![0]) }])
  const grip = drawn.findIndex(({ text }) => /^Lực kẹp \d+%$/.test(text))
  const marks: Drawn[] = []
  for (let i = grip + 3; grip >= 0 && ['beak', 'rock'].includes(String(drawn[i]?.color)) && drawn[i]!.kind === 'fill'; i++) marks.push(drawn[i]!)
  const boxes = drawn.flatMap((one, i) => one.color === 'board' && drawn[i + 1]?.color === 'board-frame' ? [{ box: drawn[i + 1]!.box, text: drawn[i + 2]!, index: i }] : [])
  const signs = boxes.filter(({ text }) => !LINES.includes(text.text)).map((sign) => ({
    ...sign, number: balls.find(({ index }) => index > sign.index)!.number,
    rank: /^\d\.$/.test(drawn[sign.index + 3]!.text) ? drawn[sign.index + 3]!.text : '', after: drawn.slice(sign.index + 3),
  }))
  return {
    drawn, balls, hands, marks, signs,
    crab: drawn.find(({ color }) => color === 'bumper'),
    grip: grip < 0 ? null : { value: parseInt(drawn[grip]!.text.slice(8)), text: drawn[grip]!, track: drawn[grip + 1]!, bar: drawn[grip + 2]! },
    lines: boxes.filter(({ text }) => LINES.includes(text.text)),
    names: drawn.flatMap((one, index) => one.kind === 'text' && one.color === 'on-board' && /x$/.test(one.text) && !signs.some(({ text }) => text === one) ? [{ ...one, index }] : []),
    door: drawn.find(({ text }) => text === 'CỬA RA'),
  }
}
type Picture = ReturnType<typeof look>
const numbersOf = (list: { number: number }[]) => list.map(({ number }) => number)
const ballOf = ({ balls }: Picture, number: number) => balls.find((one) => one.number === number)!
/** The front of the chute, which hides what falls into it. Its two edges and its label are drawn after it. */
const front = ({ drawn, door }: Picture) => drawn[drawn.indexOf(door!) - 3]!
/** The balls that a name hangs under, from left to right as they are drawn. */
const hanging = (picture: Picture, players: Player[]) =>
  picture.names.map(({ text }) => players.find(({ shortName }) => shortName === text)!.number)

describe('ends on the drawn students', () => {
  test.each([1, 2, 3, 4, 5, 12])('each of %i students can stay in the claw', (count) => {
    const players = named(count)
    for (const winner of players) {
      const scene = clawMachine.prepare(players, [winner], 8)
      for (const time of [scene.beats.at(-1)!.at, scene.seconds]) {
        const { signs, balls, grip } = look(scene, time)
        expect(signs.map(({ number, text }) => [number, text.text])).toEqual([[winner.number, winner.shortName]])
        expect(numbersOf(balls)).toEqual([winner.number])
        expect(grip).toBeNull()
      }
    }
  })

  test.each(CLASSES)('of %i students %i open one after the other in the drawn order, and all stand there at the end', (count, picks) => {
    for (const seconds of [8, 15, 20]) {
      for (const seed of [1, 2, 3]) {
        const { scene, winners, times } = played(count, picks, seconds, seed)
        const opened = scene.cues!.filter(({ sound, at }) => sound === 'bump' && at > times.clear).map(({ at }) => at)
        expect(opened).toHaveLength(picks)
        expect(look(scene, opened[0]! - 0.001).signs).toEqual([])
        // The first ball comes out of the chute while the machine is still there.
        const first = look(scene, times.clear + 0.02)
        expect(first.grip).not.toBeNull()
        expect(numbersOf(first.balls).filter((number) => numbersOf(winners).includes(number))).toEqual([winners[0]!.number])
        expect(ballOf(first, winners[0]!.number).x).toBeLessThan(front(first).box.right)
        opened.forEach((at, i) => {
          const now = look(scene, at)
          expect(numbersOf(now.signs)).toEqual(numbersOf(winners.slice(0, i + 1)))
          // Each comes out of the chute as a closed ball before it opens, and the next one is not seen yet.
          const before = look(scene, at - 0.0001)
          expect(numbersOf(before.balls)).toEqual(numbersOf(winners.slice(0, i + 1)))
          const [closed, open] = [ballOf(before, winners[i]!.number), ballOf(now, winners[i]!.number)]
          expect(middle(open.cap).y - open.y).toBeLessThan(-open.size * 0.3)
          expect(Math.abs(middle(closed.cap).y - closed.y)).toBeLessThan(closed.size * 0.1)
          expect(closed.x).toBeCloseTo(open.x, -1)
        })
        const { signs, balls, drawn } = look(scene, scene.seconds)
        expect(numbersOf(signs)).toEqual(numbersOf(winners))
        expect(numbersOf(balls)).toEqual(numbersOf(winners))
        expect(signs.map(({ text }) => text.text)).toEqual(winners.map(({ shortName }) => shortName))
        expect(signs.map(({ rank }) => rank)).toEqual(picks === 1 ? [''] : ['1.', '2.', '3.'].slice(0, picks))
        signs.forEach(({ box }, i) => i > 0 && expect(box.top).toBeGreaterThan(signs[i - 1]!.box.bottom))
        for (const { name, shortName } of winners) expect(scene.beats.at(-1)!.text).toContain(picks === 1 ? name : shortName)
        // Paper falls behind the signs.
        const paper = drawn.slice(0, signs[0]!.index).filter(({ kind, color }) => kind === 'fill' && String(color).startsWith('student-'))
        expect(paper.length).toBeGreaterThan(30)
      }
    }
  })

  test('the names can be read from the back, in every size of the picture, and nothing covers them', () => {
    for (const name of [(i: number) => `Trần Em ${10 + i}x`, (i: number) => `${'W'.repeat(60)}${i}`, () => 'Lê An']) {
      const players = somePlayers(35, name)
      for (const picks of [1, 2, 3]) {
        const winners = players.slice(4, 4 + picks)
        const scene = clawMachine.prepare(players, winners, 8)
        for (const size of SIZES) {
          for (const textScale of [1, 1.5]) {
            const { signs } = look(scene, scene.seconds, size, textScale)
            expect(numbersOf(signs)).toEqual(numbersOf(winners))
            for (const { text: words, box, after } of signs) {
              expect(box.left).toBeGreaterThan(0)
              expect(box.right).toBeLessThan(size[0])
              expect(box.top).toBeGreaterThan(0)
              expect(box.bottom).toBeLessThan(size[1])
              expect(words.box.right).toBeLessThan(box.right)
              for (const other of after) expect(overlap(other.box, words.box), `${other.kind} ${other.text} over ${words.text} at ${size}`).toBe(false)
              if (size[0] > 1200 && name(1).length < 20) expect(highOf(words)).toBeGreaterThan(48)
            }
          }
        }
      }
    }
  })
})

describe('the heap', () => {
  test('before the start everybody has a ball that lies on the ground or on two others, and the claw is empty', () => {
    for (const size of SIZES) {
      for (const textScale of [1, 1.5]) {
        for (const count of [1, 2, 3, 4, 7, 12, 13, 35, 59, 60]) {
          const players = named(count)
          const { balls, names, marks, lines, signs, grip, hands, crab, door } = look(clawMachine.prepare(players, [], 8), 0, size, textScale)
          expect(numbersOf(balls)).toEqual(Array.from({ length: count }, (_, i) => i + 1))
          expect([names, marks, lines, signs]).toEqual([[], [], [], []])
          expect(grip!.value).toBe(100)
          expect(wideOf(grip!.bar)).toBeCloseTo(wideOf(grip!.track), 5)
          expect(grip!.text.box.right).toBeLessThan(grip!.track.box.left)
          expect(hands).toHaveLength(1)
          expect(crab).toBeDefined()
          const ground = Math.max(...balls.map(({ y }) => y))
          for (const ball of balls) {
            const { box, x, y, size: radius } = ball
            expect(box.left).toBeGreaterThan(0)
            expect(box.right).toBeLessThan(size[0])
            expect(box.bottom).toBeLessThan(size[1])
            expect(box.top).toBeGreaterThan(size[1] * 0.5)
            expect(overlap(box, door!.box)).toBe(false)
            expect(ball.color).toBe(players[ball.number - 1]!.color)
            expect(ball.name?.text).toBe(count > 12 ? undefined : players[ball.number - 1]!.name.split(' ').at(-1))
            const near = balls.filter((other) => other !== ball && Math.hypot(other.x - x, other.y - y) < radius * 2.2)
            for (const other of near) expect(Math.hypot(other.x - x, other.y - y)).toBeGreaterThan(radius * 2)
            if (ground - y > 1) expect(near.filter((other) => other.y > y + 1), `ball ${ball.number} of ${count} at ${size}`).toHaveLength(2)
            // Text stays inside the ball.
            for (const text of [ball.text, ...(ball.name ? [ball.name] : [])]) {
              expect(text.box.left).toBeGreaterThanOrEqual(box.left)
              expect(text.box.right).toBeLessThanOrEqual(box.right)
            }
          }
          if (size === LARGE) expect(highOf(balls[0]!.text)).toBeGreaterThan(26)
        }
      }
    }
  })

  test('the balls stay in the heap until the hands have reached them, then all leave it together', () => {
    for (const [count, picks] of CLASSES) {
      const { scene, players, times } = played(count, picks, 15, 3)
      const start = look(scene, 0)
      for (let time = 0; time < times.grab; time += 0.09) expect(look(scene, time).balls.map(({ x, y }) => [x, y])).toEqual(start.balls.map(({ x, y }) => [x, y]))
      const lifted = hanging(look(scene, times.lifted), players)
      // At the grab there is a hand around each of them.
      const { hands } = look(scene, times.grab)
      expect(hands).toHaveLength(lifted.length)
      lifted.forEach((number, i) => {
        const ball = ballOf(start, number)
        expect(hands[i]!.top.x).toBeCloseTo(ball.x, 5)
        expect(hands[i]!.top.y).toBeLessThan(ball.y - ball.size)
        expect(hands[i]!.wide).toBeGreaterThan(ball.size * 2)
        expect(hands[i]!.wide).toBeLessThan(ball.size * 3)
      })
      // Halfway all have done half of their way.
      const [half, end] = [(times.grab + times.lifted) / 2, times.lifted].map((time) => look(scene, time)) as [Picture, Picture]
      for (const { number, x, y } of start.balls) {
        if (!lifted.includes(number)) expect([ballOf(end, number).x, ballOf(end, number).y]).toEqual([x, y])
        else expect((ballOf(half, number).y - y) / (ballOf(end, number).y - y)).toBeCloseTo(0.5, 5)
      }
      expect(end.balls).toHaveLength(count)
    }
  })
})

describe('the balls in the claw', () => {
  test('are the drawn ones and some others, as many as the length of the turn allows', () => {
    for (const [count, picks] of [...CLASSES, [35, 1], [35, 2], [5, 1], [8, 2]] as const) {
      for (const [seconds, wanted] of [[8, [2]], [15, [3, 4, 5]], [20, [3, 4, 5]]] as const) {
        const allowed = [...new Set(wanted.map((one) => Math.min(one, count - picks, 7 - picks)))]
        const seen = new Set<number>()
        for (let seed = 1; seed <= 40; seed++) {
          const { scene, players, winners, falls, times } = played(count, picks, seconds, seed)
          const lifted = hanging(look(scene, times.lifted), players)
          expect(new Set(lifted).size).toBe(lifted.length)
          for (const { number } of winners) expect(lifted).toContain(number)
          expect(lifted).toHaveLength(picks + falls.length)
          seen.add(falls.length)
        }
        expect([...seen].sort()).toEqual(allowed)
      }
    }
  })

  test.each([[6, 1, 8], [12, 3, 15], [35, 1, 20]])('of %i students with %i drawn each is lifted equally often (%i seconds)', (count, picks, seconds) => {
    const [rounds, players] = [6000, named(count)]
    const often = Array<number>(count).fill(0)
    let all = 0
    for (let round = 0; round < rounds; round++) {
      const scene = clawMachine.prepare(players, shuffled(players).slice(0, picks), seconds)
      const { view, drawn } = recorder(900, 400)
      scene.draw(view, scene.beats[1]!.at)
      for (const { text, color } of drawn) if (color === 'on-board' && /x$/.test(text)) {
        often[players.findIndex(({ shortName }) => shortName === text)]!++
        all++
      }
    }
    const share = all / rounds / count
    // Five standard deviations.
    for (const one of often) expect(Math.abs(one / rounds - share)).toBeLessThan(5 * Math.sqrt((share * (1 - share)) / rounds))
  })

  test('have their names below them, which nothing covers, in every size of the picture', () => {
    for (const size of SIZES) {
      for (const textScale of [1, 1.5]) {
        for (const [count, picks, seconds, name] of [[1, 1, 8, ''], [3, 1, 8, ''], [12, 1, 20, ''], [35, 3, 20, ''], [35, 3, 15, 'Hoàng BảoLongThànhĐạtPhúcLộcThọ']] as const) {
          const players = name ? somePlayers(count, (i) => `${name}${10 + i}x`) : named(count)
          startWith(4)
          const scene = clawMachine.prepare(players, players.slice(0, picks), seconds)
          const { lifted, go } = planGrip(1, 0, seconds).times
          for (let time = lifted; time <= go; time += (go - lifted) / 30) {
            const picture = look(scene, time, size, textScale)
            const { names, drawn, balls, grip } = picture
            const lifted = hanging(picture, players)
            expect(lifted.length).toBeGreaterThanOrEqual(picks)
            names.forEach((one, i) => {
              const ball = ballOf(picture, lifted[i]!)
              const where = `${one.text} at ${size} x${textScale}, ${time}`
              expect(one.box.left, where).toBeGreaterThan(0)
              expect(one.box.right, where).toBeLessThan(size[0])
              expect(one.box.top, where).toBeGreaterThan(ball.box.bottom - 1)
              if (!name) expect(one.box.top - ball.box.bottom, where).toBeLessThan(highOf(one))
              expect(one.box.left < ball.x && ball.x < one.box.right, where).toBe(true)
              expect(ball.box.top, where).toBeGreaterThan(grip!.track.box.bottom)
              for (const later of drawn.slice(one.index + 1)) expect(overlap(later.box, one.box), `${later.kind} ${later.color} ${later.text} over ${where}`).toBe(false)
              for (const other of balls.filter(({ number }) => lifted.includes(number))) if (other !== ball) expect(overlap(other.box, one.box), `ball over ${where}`).toBe(false)
              expect(one.alpha).toBe(1)
              // Large enough on a phone, and larger on a projector.
              if (!name) expect(highOf(one), where).toBeGreaterThan(size[1] < 200 ? 5 : size[0] > 1200 ? 23 : 9)
              if (size[0] > 1200) expect(highOf(ball.text)).toBeGreaterThan(count > 12 ? 36 : 26)
            })
          }
        }
      }
    }
  })
})

describe('the grip', () => {
  test('a ball falls exactly when the shown number reaches a mark, and at no other moment', () => {
    for (const [count, picks] of CLASSES) {
      for (const seconds of [8, 20]) {
        for (const seed of [1, 2]) {
          const { scene, players, times, falls } = played(count, picks, seconds, seed)
          const at = (time: number) => look(scene, time)
          expect(at(times.lifted - 0.01).marks).toEqual([])
          const { marks, grip } = at(times.lifted)
          expect(marks).toHaveLength(falls.length)
          const valueOf = (mark: Drawn) => ((middle(mark).x - grip!.track.box.left) / wideOf(grip!.track)) * 100
          const values = marks.map(valueOf)
          let [before, inClaw] = [100, hanging(at(times.lifted), players)]
          for (const time of [...Array.from({ length: 90 }, (_, i) => times.lifted + ((times.go - times.lifted) * i) / 90), ...falls.flatMap((fall) => [fall - 1e-6, fall])].sort((a, b) => a - b)) {
            const picture = at(time)
            const shown = picture.grip!.value
            expect(shown).toBeLessThanOrEqual(before)
            before = shown
            // The bar says the same as the number.
            expect(Math.ceil((wideOf(picture.grip!.bar) / wideOf(picture.grip!.track)) * 100 - 1e-6)).toBe(shown)
            const passed = values.filter((value) => shown <= value + 1e-6).length
            const now = hanging(picture, players)
            expect(inClaw.length - now.length, `at ${shown}% with marks at ${values}`).toBe(passed)
            expect(picture.marks.map(valueOf)).toEqual(values)
            expect(picture.marks.map(({ color }) => color)).toEqual(values.map((_, i) => (i < passed ? 'rock' : 'beak')))
          }
          // Fewer digits do not make the text larger, not even on a phone, where it fills its space.
          for (const size of [LARGE, [374, 640]] as const) {
            const heights = [0, times.lifted, times.go, times.release].map((time) => highOf(look(scene, time, size, 1.5).grip!.text))
            expect(new Set(heights).size).toBe(1)
          }
          falls.forEach((fall, i) => expect(at(fall).grip!.value).toBeCloseTo(values[i]!, 6))
          // Far enough apart to be seen as single marks.
          for (const [i, value] of [...values, 0].entries()) expect((values[i - 1] ?? 100) - value).toBeGreaterThan(7)
        }
      }
    }
  })

  test('it stays above 0 until the claw is over the chute, and opens there', () => {
    for (const [count, picks] of CLASSES) for (const seconds of [8, 15, 20]) {
      const { scene, winners, times } = played(count, picks, seconds, 5)
      // Halfway in time crab and drawn balls have done half of their way.
      const [leave, half, there] = [times.go, (times.go + times.release) / 2, times.release].map((time) => look(scene, time)) as [Picture, Picture, Picture]
      const crabs = [leave, half, there].map(({ crab }) => middle(crab!).x)
      expect(crabs[0]! - crabs[2]!).toBeGreaterThan(300)
      expect((crabs[0]! - crabs[1]!) / (crabs[0]! - crabs[2]!)).toBeCloseTo(0.5, 5)
      const before = look(scene, times.release - 0.001)
      expect(before.grip!.value).toBeGreaterThan(0)
      const open = look(scene, times.release)
      expect(open.grip!.value).toBe(0)
      expect(open.hands).toHaveLength(picks)
      for (const [i, hand] of open.hands.entries()) expect(hand.open).toBeGreaterThan(before.hands[i]!.open * 1.1)
      for (const { number } of winners) {
        const ball = ballOf(open, number)
        expect(ball.box.left).toBeGreaterThan(0)
        expect(ball.box.right).toBeLessThan(middle(open.door!).x * 2)
        expect(ball.y).toBeLessThan(open.door!.box.top)
        const [from, on] = [ballOf(leave, number), ballOf(half, number)]
        expect((on.x - from.x) / (ball.x - from.x), `way of ${number}`).toBeCloseTo(0.5, 1)
        // It falls behind the front of the chute, until nothing of it is seen.
        const falling = look(scene, times.release + 0.25)
        expect(ballOf(falling, number).y).toBeGreaterThan(ball.y + 50)
        expect(falling.drawn.indexOf(falling.door!)).toBeGreaterThan(ballOf(falling, number).index)
        const gone = look(scene, times.clear - 0.001)
        expect(ballOf(gone, number).box.top).toBeGreaterThan(front(gone).box.top)
      }
    }
  })

  test('it only goes down, whatever the dice say', () => {
    for (let round = 0; round < 600; round++) {
      const seconds = [8, 15, 20][round % 3]!
      const drops = round % 6
      const plan = planGrip(drops + 1, drops, seconds)
      const { lifted, release } = plan.times
      let last = 100
      for (let i = 0; i <= 200; i++) {
        const now = gripAt(plan, lifted + ((release - lifted) * i) / 200)
        expect(now).toBeLessThanOrEqual(last + 1e-9)
        last = now
      }
      expect(last).toBeCloseTo(0, 9)
      const moments = [lifted, ...plan.falls, release]
      // Each ball has landed, and said something, before the next one falls.
      moments.slice(1).forEach((at, i) => expect(at - moments[i]!).toBeGreaterThan(FALL))
    }
  })
})

describe('a ball that falls', () => {
  test('rolls back to its place, says a friendly line there, and the others go on hanging', () => {
    for (const [count, picks] of CLASSES) {
      for (const seconds of [8, 20]) {
        const { scene, players, falls, times } = played(count, picks, seconds, 6)
        const start = look(scene, 0)
        const said: string[] = []
        for (const fall of falls) {
          const before = hanging(look(scene, fall - 0.001), players)
          const now = look(scene, fall + 0.001)
          const after = hanging(now, players)
          const [gone] = before.filter((number) => !after.includes(number))
          expect(after).toEqual(before.filter((number) => number !== gone))
          // Its hand opens wide, the others do not.
          const opens = now.hands.map(({ open }) => open)
          expect(Math.max(...opens)).toBe(opens[before.indexOf(gone!)])
          const way = [0, 0.15, 0.3, FALL - 0.0001, FALL].map((since) => ballOf(look(scene, fall + since), gone!))
          // Down without a jump, faster and faster.
          const steps = way.slice(1, 4).map(({ y }, i) => y - way[i]!.y)
          expect(steps[0]).toBeGreaterThan(5)
          expect(steps).toEqual([...steps].sort((a, b) => a - b))
          expect(Math.hypot(way[4]!.x - way[3]!.x, way[4]!.y - way[3]!.y)).toBeLessThan(1)
          const landed = look(scene, fall + FALL)
          const [ball, place] = [ballOf(landed, gone!), ballOf(start, gone!)]
          expect([ball.x, ball.y, ball.size]).toEqual([place.x, place.y, place.size])
          expect(landed.lines).toHaveLength(1)
          const [line] = landed.lines
          said.push(line!.text.text)
          // Beside the ball, but not on its number.
          for (const one of [ball.text, ball.name]) expect(one && overlap(line!.box, one.box)).toBeFalsy()
          expect(Math.abs(middle(line!).y - ball.y) - highOf(line!) / 2).toBeLessThan(ball.size * 1.2)
          expect(line!.box.left - 1).toBeLessThan(ball.x)
          expect(line!.box.right + 1).toBeGreaterThan(ball.x)
          expect(look(scene, fall + FALL - 0.01).lines.map(({ text }) => text.text)).not.toContain(line!.text.text)
        }
        expect(new Set(said).size).toBe(falls.length)
        // At the end of the ride everybody else lies in the heap again.
        const back = look(scene, times.go + 0.01)
        expect(back.balls).toHaveLength(count)
        for (const number of numbersOf(back.balls)) if (!hanging(back, players).includes(number)) expect(ballOf(back, number).y).toBe(ballOf(start, number).y)
      }
    }
  })

  test('its line lies inside the picture and is short enough, in every size', () => {
    expect(new Set(LINES).size).toBe(LINES.length)
    expect(LINES.length).toBeGreaterThanOrEqual(5)
    for (const size of SIZES) for (const textScale of [1, 1.5]) for (const seed of [1, 2, 3]) {
      const { scene, falls } = played(35, 1, 20, seed)
      for (const fall of falls) {
        const { lines: [line], door } = look(scene, fall + FALL, size, textScale)
        expect(line!.box.left).toBeGreaterThan(door!.box.right)
        expect(line!.box.right).toBeLessThan(size[0])
        expect(line!.text.box.left).toBeGreaterThan(line!.box.left)
        expect(line!.text.box.right).toBeLessThan(line!.box.right)
        expect(highOf(line!.text)).toBeGreaterThan(size[1] < 200 ? 7 : 11)
      }
    }
  })
})

describe('nothing tells the result early', () => {
  const plain = (scene: Scene, time: number) =>
    look(scene, time).drawn.map(({ kind, text, box, color, alpha, width }) => [kind, text, ...Object.values(box).map((at) => at.toFixed(3)), color, alpha, width].join(' '))
  const turn = (players: Player[], winners: Player[], seed: number, seconds: number) => {
    startWith(seed)
    return clawMachine.prepare(players, winners, seconds)
  }
  const goneAt = (scene: Scene, players: Player[], seconds: number) => {
    const { lifted, go } = planGrip(1, 0, seconds).times
    const all = hanging(look(scene, lifted), players)
    const falls = scene.cues!.filter(({ sound, at }) => sound === 'tick' && at > lifted && at < go).map(({ at }) => at)
    let left = all
    return falls.map((at) => {
      const now = hanging(look(scene, at), players)
      const [number] = left.filter((one) => !now.includes(one))
      left = now
      return { at, number }
    })
  }

  // The whole class hangs in the claw, so another result is the only difference between the turns.
  test.each([[2, 1], [3, 1], [3, 2], [4, 1], [4, 2], [4, 3]])('the same dice with another result give the same pictures until another ball falls, of %i students with %i drawn', (count, picks) => {
    const players = named(count)
    let shared = 0
    for (const seconds of [8, 20]) for (const seed of [1, 2, 3, 4]) {
      const choices = players.map((_, i) => Array.from({ length: picks }, (_, j) => players[(i + j) % count]!))
      const scenes = choices.map((winners) => turn(players, winners, seed, seconds))
      const falls = scenes.map((scene) => goneAt(scene, players, seconds))
      // At 8 seconds only two others are lifted, so one of 4 stays in the heap.
      if (falls[0]!.length < count - picks) continue
      for (let a = 0; a < count; a++) for (let b = 0; b < a; b++) {
        const other = falls[a]!.findIndex(({ number }, i) => number !== falls[b]![i]!.number)
        const until = other < 0 ? planGrip(1, 0, seconds).times.clear : falls[a]![other]!.at
        if (other > 0) shared++
        for (let time = 0; time < until; time += seconds / 60) expect(plain(scenes[a]!, time), `at ${time}`).toEqual(plain(scenes[b]!, time))
        expect(plain(scenes[a]!, until - 0.0001)).toEqual(plain(scenes[b]!, until - 0.0001))
        const heard = ({ cues, beats }: Scene) => [cues!, beats].map((list) => (list as { at: number }[]).filter(({ at }) => at < until))
        expect(heard(scenes[a]!)).toEqual(heard(scenes[b]!))
      }
      expect(scenes.every(({ cues }) => JSON.stringify(cues) === JSON.stringify(scenes[0]!.cues))).toBe(true)
    }
    // Some of them also have the same first ball, and differ later.
    if (count - picks > 1) expect(shared).toBeGreaterThan(0)
  })

  test('the order of the drawn students does not show before the first ball comes out of the chute', () => {
    for (const count of [3, 12, 35]) {
      const players = named(count)
      const [a, b, c] = [players[2]!, players[0]!, players[count === 3 ? 1 : 7]!]
      const { clear } = planGrip(1, 0, 8).times
      const scenes = [[a, b, c], [c, b, a], [b, c, a]].map((winners) => turn(players, winners, 3, 8))
      for (let time = 0; time <= clear; time += 0.07) {
        const wanted = plain(scenes[0]!, time)
        for (const other of scenes.slice(1)) expect(plain(other, time), `at ${time}`).toEqual(wanted)
      }
      for (const { cues, beats } of scenes) expect([cues, beats.slice(0, -1)]).toEqual([scenes[0]!.cues, scenes[0]!.beats.slice(0, -1)])
    }
  })

  test('all balls in the claw look alike, are drawn from left to right, and nothing hangs at only one of them', () => {
    for (const [count, picks] of CLASSES) for (const size of [LARGE, [374, 640]] as const) {
      const { scene, players, times } = played(count, picks, 15, 7)
      for (let time = times.lifted; time < times.go; time += 0.31) {
        const picture = look(scene, time, size)
        const { hands, names, drawn, crab } = picture
        // An arm leads from the crab to each hand.
        for (const { top } of hands) {
          const arm = drawn.find(({ kind, color, points: [, end] }) => kind === 'stroke' && color === 'rock' && end && Math.hypot(end[0] - top.x, end[1] - top.y) < 1e-6)
          expect(Math.abs(arm!.points[0]![0] - middle(crab!).x)).toBeLessThan(1)
        }
        const lifted = hanging(picture, players).map((number) => ballOf(picture, number))
        const looks = lifted.map((ball) => {
          const hand = hands.find(({ top }) => Math.abs(top.x - ball.x) < 1e-6 && top.y < ball.y)!
          const [name] = names.filter(({ text }) => text === players[ball.number - 1]!.shortName)
          return [ball.size, ball.y - hand.top.y, hand.wide, name!.box.top - ball.y, highOf(name!), highOf(ball.text)].map((value) => value.toFixed(3)).join() + [ball.alpha, name!.alpha]
        })
        expect(new Set(looks).size).toBe(1)
        expect(lifted.map(({ index }) => index)).toEqual(lifted.map(({ index }) => index).sort((a, b) => a - b))
        expect(lifted.map(({ x }) => x)).toEqual(lifted.map(({ x }) => x).sort((a, b) => a - b))
        // Background and stripes, the panel with 24 lamps, number and bar with marks, the crab with 8 parts, the chute with 4.
        const parts = 1 + 7 + 1 + 24 + 3 + picture.marks.length + 7 + 4
          + picture.balls.length * (count > 12 ? 3 : 4) + hands.length * 3 + names.length + picture.lines.length * 3
        expect(drawn, `at ${time} of ${count}`).toHaveLength(parts)
      }
    }
  })

  test.each([[3, 1, 8], [12, 1, 8], [12, 2, 15], [35, 3, 20]])('no place in the claw is better, before the first fall and before the last one, with %i students, %i drawn and %i seconds', (count, picks, seconds) => {
    const [rounds, players] = [5000, named(count)]
    const found: Record<string, [stays: number, chance: number, tries: number]> = {}
    const note = (kind: string, stays: boolean, chance: number) => {
      const entry = (found[kind] ??= [0, 0, 0])
      entry[0] += stays ? 1 : 0
      entry[1] += chance
      entry[2]++
    }
    const { lifted } = planGrip(1, 0, seconds).times
    const claw = (scene: Scene, time: number) => {
      const { view, drawn } = recorder(900, 400)
      scene.draw(view, time)
      return drawn.filter(({ text, color }) => color === 'on-board' && /x$/.test(text)).map(({ text }) => players.findIndex(({ shortName }) => shortName === text))
    }
    for (let round = 0; round < rounds; round++) {
      const winners = shuffled(players).slice(0, picks)
      const drawn = winners.map(({ number }) => number - 1)
      const scene = clawMachine.prepare(players, winners, seconds)
      const last = scene.cues!.filter(({ sound }) => sound === 'tick').at(-2)!.at
      for (const [when, time] of [['first', lifted], ['last', last - 0.001]] as const) {
        const hang = claw(scene, time)
        const chance = picks / hang.length
        const middle = Math.floor(hang.length / 2)
        for (const [kind, i] of [['left', 0], ['middle', middle], ['right', hang.length - 1]] as const) note(`${when} ${kind}`, drawn.includes(hang[i]!), chance)
        note(`${when} upper in the list`, drawn.includes(Math.min(...hang)), chance)
        note(`${when} lower in the list`, drawn.includes(Math.max(...hang)), chance)
        note(`${when} number of balls`, hang.length % 2 === 0 && drawn.includes(hang[0]!), hang.length % 2 === 0 ? chance : 0)
      }
      note('first drawn left of all', claw(scene, last)[0] === drawn[0], 1 / picks)
    }
    expect(Object.keys(found)).toHaveLength(13)
    for (const [kind, [stays, chance, tries]] of Object.entries(found)) {
      expect(Math.abs(stays - chance) / tries, kind).toBeLessThan(5 * Math.sqrt(0.25 / tries))
    }
  })

  test('the lines are given out by chance', () => {
    const often = LINES.map(() => 0)
    const players = named(4)
    for (let round = 0; round < 3000; round++) {
      const scene = clawMachine.prepare(players, [players[0]!], 8)
      const first = scene.cues!.find(({ sound }) => sound === 'bump')!.at
      const { view, drawn } = recorder(900, 400)
      scene.draw(view, first)
      often[LINES.indexOf(drawn.find(({ text }) => LINES.includes(text))!.text)]!++
    }
    for (const one of often) expect(Math.abs(one / 3000 - 1 / LINES.length)).toBeLessThan(0.035)
  })
})

describe('the turn', () => {
  test('takes as long as the setting', () => {
    for (const seconds of [8, 15, 20]) for (const [count, picks] of CLASSES) {
      expect(played(count, picks, seconds).scene.seconds).toBeCloseTo(seconds, 9)
    }
  })

  test('has a sound for the grab, each fall and landing, the release and each ball that opens, and no other one', () => {
    for (const [count, picks] of CLASSES) for (const seconds of [8, 20]) {
      const { scene, times, falls } = played(count, picks, seconds, 8)
      const opened = Array.from({ length: picks }, (_, i) => times.clear + ((times.signs - times.clear) * (i + 1)) / picks)
      const wanted = [
        ...[times.grab, ...falls, times.release].map((at) => ({ at, sound: 'tick' })),
        ...falls.map((at, i) => ({ at: at + FALL, sound: 'bump', ...(i === falls.length - 1 && { shake: 0.4 }) })),
        ...opened.map((at, i) => ({ at: expect.closeTo(at, 6), sound: 'bump', ...(i === picks - 1 && { shake: 0.6, flash: 0.4 }) })),
      ]
      expect(scene.cues).toHaveLength(wanted.length)
      expect(scene.cues).toEqual(expect.arrayContaining(wanted))
    }
  })

  test('the story passes heap, hanging balls, last mark, those who stay and the signs, each with a picture that shows it', () => {
    for (const [count, picks] of CLASSES) for (const seconds of [8, 20]) {
      const { scene, players, winners, falls } = played(count, picks, seconds, 9)
      const { beats } = scene
      const pictures = beats.map(({ at }) => look(scene, at))
      expect(beats).toHaveLength(falls.length > 1 ? 5 : 4)
      for (const { text } of beats.slice(0, -1)) for (const { name, shortName } of players) expect(text.includes(name) || text.includes(shortName)).toBe(false)
      expect(pictures[0]!.balls).toHaveLength(count)
      expect(beats[1]!.text).toContain(`${picks + falls.length} quả bóng đã lên`)
      expect(hanging(pictures[1]!, players)).toHaveLength(picks + falls.length)
      expect(pictures[1]!.marks).toHaveLength(falls.length)
      if (falls.length > 1) {
        expect(beats[2]!.text).toContain('Chỉ còn một vạch nữa')
        expect(beats[2]!.urgent).toBe(true)
        expect(pictures[2]!.marks.filter(({ color }) => color === 'beak')).toHaveLength(1)
        expect(hanging(pictures[2]!, players)).toHaveLength(picks + 1)
        expect(pictures[2]!.lines).toHaveLength(1)
      }
      expect(beats.at(-2)!.text).toContain(picks > 1 ? `giữ được ${picks} quả` : 'giữ được rồi')
      expect(hanging(pictures.at(-2)!, players).sort((a, b) => a - b)).toEqual(numbersOf(winners).sort((a, b) => a - b))
      expect(pictures.at(-1)!.signs).toHaveLength(picks)
      // Nobody falls when all are drawn, so nothing speaks of it.
      if (falls.length === 0) for (const { text } of beats) expect(text).not.toMatch(/rơi|vạch/)
      // Time to read each text. At 8 seconds the shortest that the dice can give is 0.897.
      beats.slice(1).forEach(({ at }, i) => expect(at - beats[i]!.at).toBeGreaterThan(0.89))
    }
  })
})
