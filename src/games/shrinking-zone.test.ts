import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import type { Scene } from '../games'
import { recorder, seededRandom, somePlayers, type Drawn } from './recorder'
import { chancesOf, percents, placeAt, planTurn, shrinkingZone, zoneAt } from './shrinking-zone'
import { shuffled } from './tools'

// The same turns on every computer. Not with a spy: it would remember millions of calls until the memory is full.
const { random } = Math
const startWith = (seed: number) => void (Math.random = seededRandom(seed))
beforeEach(() => startWith(1))
afterEach(() => void (Math.random = random))

/** Names of the same length, so that nothing in the picture depends on them. */
const named = (count: number) => somePlayers(count, (i) => `Trần Em ${String.fromCharCode(65 + (i % 26))}${10 + i}x`)
const LARGE = [1264, 566] as const // the picture at 1280 x 720 px
const SIZES = [LARGE, [1904, 910], [1384, 890], [320, 430], [310, 180], [374, 640]] as const
type Size = readonly [number, number]
const PLACE_NAMES = ['Rừng tre', 'Bến thuyền', 'Chợ quê', 'Đồi chè']

/** A turn with its plan, because `prepare` throws the same dice. `tokenOf` has the token of each student. */
function planned(count: number, picks: number, seconds = 8, seed = 1) {
  const players = named(count)
  startWith(seed + 1000)
  const winners = shuffled(players).slice(0, picks)
  startWith(seed)
  const plan = planTurn(count, picks, seconds)
  const others = shuffled(players.filter((one) => !winners.includes(one)))
  const tokenOf = players.map((one) => plan.order[[...winners, ...others].indexOf(one)]!)
  startWith(seed)
  return { players, winners, plan, tokenOf, scene: shrinkingZone.prepare(players, winners, seconds) }
}

const middle = ({ box }: Pick<Drawn, 'box'>) => ({ x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 })
const apart = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y)
const overlap = (a: Drawn['box'], b: Drawn['box']) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
const isNumber = ({ kind, text }: Drawn) => kind === 'text' && /^\d+$/.test(text)
const isPercent = ({ text }: Drawn) => /^\d+%$/.test(text)
const isName = ({ text }: Drawn) => /x$/.test(text)
const highOf = ({ box }: Drawn) => box.bottom - box.top

/** The picture in its parts. */
function look(scene: Scene, time: number, [width, height]: Size = LARGE, textScale = 1) {
  const { view, drawn, log } = recorder(width, height, textScale)
  scene.draw(view, time)
  // A student ends with the number. Before that come the round body and the hat, each with an outline.
  const tokens = drawn.flatMap((one, i) => {
    if (!isNumber(one)) return []
    const parts = drawn.slice(i - 4, i)
    const { box } = parts[0]!
    return [{ number: Number(one.text), ...middle(parts[0]!), size: (box.right - box.left) / 2, text: one, parts, index: i }]
  })
  const edge = drawn.filter(({ kind, color }) => kind === 'stroke' && color === 'boost').at(-1)
  const signs = drawn.flatMap((one, i) => {
    const frame = drawn[i + 1]
    if (one.color !== 'board' || one.alpha !== 1 || frame?.color !== 'board-frame' || frame.alpha !== 1 || frame.kind !== 'stroke') return []
    const next = drawn.findIndex((other, j) => j > i && isNumber(other))
    const words = drawn.slice(i + 2, next - 4)
    return [{ box: frame.box, number: Number(drawn[next]!.text), name: words[0]!, rank: words[1]?.text ?? '', after: drawn.slice(i + 3) }]
  })
  return {
    drawn, log, tokens, signs,
    /** The zone without the width of its line. */
    zone: edge && { ...middle(edge), wide: (edge.box.right - edge.box.left - edge.width) / 2, high: (edge.box.bottom - edge.box.top - edge.width) / 2 },
    names: drawn.filter(isName), percents: drawn.filter(isPercent),
    safe: drawn.filter(({ text }) => text === 'An toàn'),
    red: drawn.filter(({ kind, color }) => kind === 'stroke' && color === 'bumper'),
    /** The box of the parcel, without its lid. */
    parcel: drawn.filter(({ kind, color, points }, i) => kind === 'fill' && color === 'board-frame' && points.length === 4 && drawn[i + 1]?.color === 'bumper' && drawn[i + 2]?.color === 'beak')[0],
  }
}
type Picture = ReturnType<typeof look>
/** How far something is from the middle of the zone: 1 is on the edge. */
const inZone = ({ zone }: Picture, { x, y }: { x: number; y: number }) => Math.hypot((x - zone!.x) / zone!.wide, (y - zone!.y) / zone!.high)
/** What is written nearest below or above a student. */
const labelOf = (list: Drawn[], { x, y }: { x: number; y: number }, side: 1 | -1) =>
  list.filter((one) => (middle(one).y - y) * side > 0).sort((a, b) => apart(middle(a), { x, y }) - apart(middle(b), { x, y }))[0]
const numbersOf = (list: { number: number }[]) => list.map(({ number }) => number)

describe('ends on the drawn students', () => {
  test.each([1, 2, 3, 4, 5, 12])('each of %i students can be picked', (count) => {
    const players = named(count)
    for (const winner of players) {
      const scene = shrinkingZone.prepare(players, [winner], 8)
      for (const time of [scene.beats.at(-1)!.at, scene.seconds]) {
        const { signs } = look(scene, time)
        expect(signs.map(({ number, name }) => [number, name.text])).toEqual([[winner.number, winner.shortName]])
      }
    }
  })

  test.each([[1, 35], [1, 60], [2, 2], [3, 3], [2, 3], [3, 4], [2, 12], [2, 35], [3, 35], [3, 60]])('%i of %i, in the order in which they were drawn', (picks, count) => {
    for (const seconds of [8, 15, 20]) {
      const { scene, winners, players } = planned(count, picks, seconds, seconds)
      const end = look(scene, scene.beats.at(-1)!.at)
      expect(numbersOf(end.signs)).toEqual(numbersOf(winners))
      expect(end.signs.map(({ name }) => name.text)).toEqual(winners.map(({ shortName }) => shortName))
      expect(end.signs.map(({ rank }) => rank)).toEqual(picks === 1 ? [''] : ['1.', '2.', '3.'].slice(0, picks))
      const tops = end.signs.map(({ box }) => box.top)
      expect(tops).toEqual([...tops].sort((a, b) => a - b))
      for (const { name, shortName } of winners) expect(scene.beats.at(-1)!.text).toContain(picks === 1 ? name : shortName)

      // The only others are the last ones that have left. They are outside of the zone, and labeled.
      const others = end.tokens.filter(({ number }) => !numbersOf(winners).includes(number))
      expect(others).toHaveLength(Math.min(players.length, 4) - picks)
      expect(end.safe).toHaveLength(others.length)
      for (const one of others) {
        expect(inZone(end, one)).toBeGreaterThan(1.05)
        expect(one.size).toBeLessThan(end.tokens.find(({ number }) => number === winners[0]!.number)!.size * 1.7)
      }
    }
  })

  test('the names can be read from the back, in every size of the picture, and nothing covers them', () => {
    for (const name of [(i: number) => `Trần Em ${10 + i}x`, (i: number) => `${'W'.repeat(60)}${i}`, () => 'Lê An']) {
      const players = somePlayers(35, name)
      for (const picks of [1, 3]) {
        const winners = players.slice(4, 4 + picks)
        const scene = shrinkingZone.prepare(players, winners, 8)
        for (const [width, height, textScale] of [...SIZES.map((size) => [...size, 1] as const), [1264, 540, 1.5], [320, 430, 1.25], [310, 180, 1.25]] as const) {
          const { signs, drawn } = look(scene, scene.seconds, [width, height], textScale)
          expect(numbersOf(signs)).toEqual(numbersOf(winners))
          // The names of those who left are beside the signs.
          const beside = drawn.slice(0, drawn.findIndex(({ box }) => box === signs[0]!.box)).filter(({ text }) => players.some(({ shortName }) => shortName === text))
          expect(beside).toHaveLength(4 - picks)
          const safe = drawn.filter(({ text }) => text === 'An toàn')
          expect(safe).toHaveLength(4 - picks)
          for (const { box } of [...beside, ...safe]) for (const sign of signs) expect(overlap(box, sign.box), `beside a sign at ${width}`).toBe(false)
          for (const { name: words, box, after } of signs) {
            expect(box.left).toBeGreaterThan(0)
            expect(box.right).toBeLessThan(width)
            expect(box.top).toBeGreaterThan(0)
            expect(box.bottom).toBeLessThan(height)
            expect(words.box.right).toBeLessThan(box.right)
            for (const other of after) expect(overlap(other.box, words.box), `${other.kind} over ${words.text} at ${width}`).toBe(false)
            if (width > 1200 && name(1).length < 20) expect(highOf(words)).toBeGreaterThan(48)
          }
        }
      }
    }
  })
})

describe('nothing tells the result early', () => {
  test('until the parcel opens all in the zone look alike, and there is nothing in the picture that has no known part', () => {
    for (const count of [1, 3, 4, 12, 35, 60]) {
      for (const seed of [1, 2]) {
        const { scene, plan, players, tokenOf } = planned(count, Math.min(count, seed), 8, seed)
        const ground = look(scene, 0).drawn.length - 5 * count - (count > 12 ? 0 : count)
        for (let time = 0.01; time < plan.open; time += 0.117) {
          const picture = look(scene, time)
          const { drawn, tokens, names, percents: shown, safe, parcel } = picture
          const moved = time > plan.four && time < plan.four + 0.7
          const isSafe = ({ number }: { number: number }) => plan.safeAt[tokenOf[number - 1]!]! <= time
          // The strength of the numbers is in the next test.
          for (const group of [tokens.filter(isSafe), tokens.filter((one) => !isSafe(one))]) {
            const looks = group.map(({ parts, text, size, number }) => [
              size.toFixed(3), (highOf(text) / size).toFixed(3), text.color,
              ...parts.map(({ kind, color, alpha, width, box }, part) =>
                `${kind} ${part === 0 && color === players[number - 1]!.color ? 'own color' : color} ${alpha} ${(width / size).toFixed(3)} ${((box.right - box.left) / size).toFixed(2)} ${((box.bottom - box.top) / size).toFixed(2)}`),
            ].join())
            expect([...new Set(looks)].slice(1), `at ${time} of ${count}`).toEqual([])
          }
          // Who is further down is in front, whoever it is. Those who run hop a little.
          tokens.forEach((one, i) => i > 0 && expect(one.y).toBeGreaterThan(tokens[i - 1]!.y - one.size * 0.36))
          // No name, number or chance is larger than another.
          for (const list of [names, shown]) for (const one of list) expect(highOf(one), `at ${time} of ${count}`).toBeCloseTo(highOf(list[0]!), 5)

          const isRed = time > plan.red.at && time < plan.red.until + 0.3
          const falling = time > plan.parcel.at && time < plan.parcel.lands + 0.3
          const caption = drawn.filter(({ text }) => text.startsWith('Cơ hội')).length
          const known = ground + 3 + 5 * tokens.length + names.length + shown.length + safe.length + 2 * caption +
            (isRed ? 2 + 2 * 16 : 0) + (parcel ? 3 : 0) + (falling ? 4 : 0)
          if (!moved) expect(drawn, `at ${time} of ${count}`).toHaveLength(known)
        }
      }
    }
  })

  test('names, numbers and chances are fainter only on those who move fast', () => {
    for (const count of [4, 12, 35]) {
      const { scene, plan } = planned(count, 1, 15, 3)
      let faint = 0
      for (let time = 1; time < plan.open - 0.06; time += 0.09) {
        if (Math.abs(time - plan.four - 0.35) < 0.45) continue
        const [before, now, after] = [time - 0.05, time, time + 0.05].map((at) => look(scene, at)) as [Picture, Picture, Picture]
        // The names do not hop with their students.
        const seen = now.names.map((name) => {
          const [from, to] = [before, after].map(({ names }) => middle(names.find(({ text }) => text === name.text)!))
          return { alpha: Number(name.alpha), letters: apart(from!, to!) / 0.1 / (highOf(name) * 0.6) }
        })
        // The numbers hop, but only up and down.
        for (const { number, size, text, parts } of now.tokens) {
          const [from, to] = [before, after].map(({ tokens }) => tokens.find((one) => one.number === number)!)
          const [across, all] = [Math.abs(from!.x - to!.x), apart(from!, to!)].map((way) => way / 0.1 / (size * 0.45))
          const strength = Number(text.alpha) / Number(parts[0]!.alpha)
          if (across! > 4.5) expect(strength, `number ${number} at ${time}`).toBeLessThan(0.6)
          if (all! < 1) expect(strength, `number ${number} at ${time}`).toBeGreaterThan(0.95)
        }
        for (const { alpha, letters } of seen) {
          if (letters > 4.5) expect(alpha, `${letters} at ${time}`).toBeLessThan(0.6)
          if (letters < 1.5) expect(alpha, `${letters} at ${time}`).toBeGreaterThan(0.95)
          if (alpha < 0.6) faint++
        }
      }
      expect(faint).toBeGreaterThan(count === 35 ? -1 : 5)
    }
  })

  test('with the same dice the picture does not depend on who or how many are drawn', () => {
    for (const count of [4, 12, 35]) {
      const turns = [1, 2, 3].map((picks) => {
        startWith(5)
        const players = named(count)
        return shrinkingZone.prepare(players, players.slice(count - picks * 1, count), 8)
      })
      const parcel = turns[0]!.cues!.at(-1)!.at
      // Each student comes from another place, so only after the first runs.
      for (let time = 1.8; time < parcel; time += 0.13) {
        const pictures = turns.map((scene) => look(scene, time).drawn.map(({ kind, text, box, color, alpha }) => [
          kind,
          text.replace(/^\d+$/, 'number').replace(/^.*x$/, 'name').replace(/^Cơ hội.*/, 'caption'),
          text.startsWith('Cơ hội') || color === 'message' ? '' : text === '' || isPercent({ text } as Drawn) || text === 'An toàn' ? [box.left, box.top, box.right, box.bottom].map((at) => at.toFixed(1)).join() : box.top.toFixed(1),
          String(color).replace(/^student-\d+$/, 'own'), Number(alpha).toFixed(3),
        ].join(' ')))
        // Those who hop do it each in their own way.
        const calm = (list: string[]) => list.filter((one) => !/own|number|ink|beak/.test(one)).sort()
        expect(calm(pictures[1]!)).toEqual(calm(pictures[0]!))
        expect(calm(pictures[2]!)).toEqual(calm(pictures[0]!))
      }
      const heard = turns.map(({ cues, beats }) => [cues, beats.slice(0, -1)])
      expect(heard[1]).toEqual(heard[0])
      expect(heard[2]).toEqual(heard[0])
    }
  })

  test('no story text before the last names anybody, and sounds belong only to those who leave and to the parcel', () => {
    for (const [count, picks, seconds] of [[3, 1, 8], [12, 2, 8], [35, 1, 15], [60, 3, 20]] as const) {
      const { scene, players, plan } = planned(count, picks, seconds, 4)
      for (const { text } of scene.beats.slice(0, -1)) for (const { name, shortName } of players) {
        expect(text.includes(name) || text.includes(shortName)).toBe(false)
      }
      const leaving = plan.safeAt.filter((at) => at < plan.open)
      const ticks = scene.cues!.filter(({ sound }) => sound === 'tick').map(({ at }) => at)
      expect(leaving).toHaveLength(Math.max(count - 4, 0))
      for (const at of ticks) expect(leaving).toContain(at)
      // Each of them is heard, unless one has been heard shortly before.
      for (const at of leaving) expect(ticks.some((tick) => tick <= at && at < tick + 0.25)).toBe(true)
      expect(scene.cues!.slice(ticks.length)).toEqual([{ at: plan.parcel.lands, sound: 'bump' }, { at: plan.open, shake: 0.7, flash: 0.5 }])
    }
  })

  test.each([12, 35])('among the last four of %i the drawn one is nearest to the middle, furthest from it, fastest or running no more often than the others', (count) => {
    const [rounds, moments] = [600, 10]
    const found = { near: 0, far: 0, fast: 0, runs: 0, seat: 0 }
    for (let round = 0; round < rounds; round++) {
      const plan = planTurn(count, 1, [8, 15, 20][round % 3]!)
      const drawn = plan.order[0]!
      // Not in the order of the plan: when nobody moves the first one counts.
      const four = plan.order.slice(0, 4).sort((a, b) => a - b)
      const placeOf = (i: number, time: number) => placeAt(plan.runs[i]!, { x: 0, y: 0 }, time)
      const isBest = (value: (i: number) => number) => (four.reduce((a, b) => (value(b) > value(a) ? b : a)) === drawn ? 1 : 0)
      for (let k = 0; k < moments; k++) {
        const time = plan.four * Math.random()
        const zone = zoneAt(plan.zones, time)
        const isRunning = (i: number) => (plan.runs[i]!.some(({ from, at }) => from < time && time < at) ? 1 : 0)
        found.near += isBest((i) => -apart(placeOf(i, time), zone)) / moments
        found.far += isBest((i) => apart(placeOf(i, time), zone)) / moments
        found.fast += isBest((i) => apart(placeOf(i, time + 0.05), placeOf(i, time))) / moments
        // As a share of all who run: a quarter of the four.
        found.runs += (isRunning(drawn) - four.reduce((sum, i) => sum + isRunning(i), 0) / 4 + 0.25) / moments
      }
      // Where the last ones stand depends only on this.
      found.seat += isBest((i) => placeOf(i, plan.four).x)
    }
    const { seat, ...others } = found
    expect(Math.abs(seat / rounds - 0.25), 'seat').toBeLessThan(0.07)
    // Running is the finest measure: runs that are a quarter longer give 0.03 to 0.05, chance at most 0.011.
    for (const [kind, sum] of Object.entries(others)) expect(Math.abs(sum / rounds - 0.25), kind).toBeLessThan(kind === 'runs' ? 0.02 : 0.03)
  })

  test('whom the red zone meets is left to chance', () => {
    const rounds = 1200
    let [found, chance] = [0, 0]
    for (let round = 0; round < rounds; round++) {
      const { order, red, runs, safeAt } = planTurn(12, 1, [8, 15, 20][round % 3]!)
      const inside = order.filter((i) => safeAt[i]! > red.at + 1.4)
      const far = (i: number) => apart(placeAt(runs[i]!, { x: 0, y: 0 }, red.at), red)
      if (inside.reduce((a, b) => (far(b) < far(a) ? b : a)) === order[0]) found++
      chance += 1 / inside.length
    }
    expect(chance / rounds).toBeGreaterThan(0.08)
    expect(Math.abs(found - chance) / rounds).toBeLessThan(0.045)
  })

  test.each([[4, 1], [12, 1], [12, 3], [3, 1], [2, 1]])('with %i students and %i picked, places around the parcel tell nothing', (count, picks) => {
    const rounds = 240
    const wins = { right: 0, low: 0, near: 0, fast: 0 }
    for (let seed = 0; seed < rounds; seed++) {
      const { scene, winners, plan } = planned(count, picks, 8, seed)
      const [before, picture] = [look(scene, plan.open - 0.11), look(scene, plan.open - 0.01)]
      // All others have left the picture.
      expect(picture.tokens).toHaveLength(Math.min(count, 4))
      const isFirst = (value: (one: Picture['tokens'][number]) => number) =>
        picture.tokens.reduce((a, b) => (value(b) > value(a) ? b : a)).number === winners[0]!.number
      if (isFirst(({ x }) => x)) wins.right++
      if (isFirst(({ y }) => y)) wins.low++
      if (isFirst((one) => -inZone(picture, one))) wins.near++
      if (isFirst((one) => apart(one, before.tokens.find(({ number }) => number === one.number)!))) wins.fast++
    }
    for (const [kind, share] of Object.entries(wins)) expect(Math.abs(share / rounds - 1 / Math.min(count, 4)), kind).toBeLessThan(0.11)
  })
})

describe('the chances', () => {
  test.each([[2, 2.4], [3, 5], [4, 2.4], [4, 7.8]])('of %i students in %f seconds say no more than is true, until the parcel opens', (count, seconds) => {
    const rounds = 4000
    const steps = chancesOf(count, seconds).length
    expect(steps).toBeGreaterThan(3)
    const wanted = [0, Math.floor(steps / 2), steps - 1]
    /** For each of these steps: how often the highest number is right, and how often it says so. */
    const highest = wanted.map(() => [0, 0] as [number, number])
    /** For each tenth: how often it was shown, how often it came true, and the sum of the numbers. */
    const tenths = Array.from({ length: 11 }, () => [0, 0, 0] as [number, number, number])
    for (let round = 0; round < rounds; round++) {
      const turn = chancesOf(count, seconds)
      wanted.forEach((step, row) => {
        const shown = percents(turn[step]!)
        expect(shown.reduce((a, b) => a + b)).toBe(100)
        expect(Math.min(...shown)).toBeGreaterThan(0)
        const most = Math.max(...shown)
        // Equal numbers share the lead. The first one is drawn.
        if (shown[0] === most) highest[row]![0] += 1 / shown.filter((one) => one === most).length
        highest[row]![1] += most / 100
        shown.forEach((one, i) => {
          const tenth = tenths[Math.floor(one / 10)]!
          tenth[0]++
          tenth[1] += i === 0 ? 1 : 0
          tenth[2] += one / 100
        })
      })
    }
    for (const [right, says] of highest) expect(Math.abs(right - says) / rounds).toBeLessThan(0.035)
    for (const [shown, came, sum] of tenths) if (shown > 400) expect(Math.abs(came - sum) / shown).toBeLessThan(0.07)
    // Even at the end the one with the highest number often is not drawn.
    if (count === 4) expect(highest[2]![0] / rounds).toBeLessThan(0.62)
  })

  test('add up to 100 also after rounding, and one student has 100', () => {
    expect(percents([1])).toEqual([100])
    expect(percents([1 / 3, 1 / 3, 1 / 3]).reduce((a, b) => a + b)).toBe(100)
    expect(percents([0.255, 0.255, 0.245, 0.245]).reduce((a, b) => a + b)).toBe(100)
    // Nothing is impossible or certain before the parcel opens.
    expect(percents([0.996, 0.004])).toEqual([99, 1])
    expect(percents([0.001, 0.997, 0.001, 0.001])).toEqual([1, 97, 1, 1])
  })

  test('stand below the last ones, each at the right one, and change about twice a second', () => {
    for (const [count, picks] of [[1, 1], [2, 1], [3, 2], [4, 1], [12, 3], [60, 1]] as const) {
      for (const seconds of [8, 20]) {
        const { scene, plan, players, tokenOf } = planned(count, picks, seconds, count)
        const seen = new Set<string>()
        for (let time = plan.four + 0.71; time < plan.open; time += 0.05) {
          const picture = look(scene, time)
          const step = Math.min(Math.floor((time - plan.four - 0.35) / 0.45), plan.chances.length - 1)
          const wanted = percents(plan.chances[step]!)
          expect(picture.percents).toHaveLength(Math.min(count, 4))
          for (const one of picture.tokens.slice(-wanted.length)) {
            const place = plan.order.indexOf(tokenOf[one.number - 1]!)
            expect(labelOf(picture.percents, one, 1)!.text).toBe(`${wanted[place]}%`)
            expect(labelOf(picture.names, one, -1)!.text).toBe(players[one.number - 1]!.shortName)
          }
          expect(picture.drawn.filter(({ text }) => text.startsWith('Cơ hội')).map(({ text }) => text)).toEqual([picks > 1 ? 'Cơ hội được gọi số 1' : 'Cơ hội được mời'])
          seen.add(wanted.join())
        }
        expect(seen.size).toBeGreaterThan(count === 1 ? 0 : seconds === 20 ? 12 : 3)
        for (const time of [0, 1, plan.four, plan.open, scene.seconds]) expect(look(scene, time).percents).toEqual([])
      }
    }
  })

  test('nothing covers a name, a number or the caption around the parcel, and all are clear, in every size of the picture', () => {
    for (const size of [...SIZES, [552, 230], [900, 1500]] as const) {
      for (const textScale of [1, 1.5]) {
        for (const count of [2, 3, 4]) {
          const players = somePlayers(count, () => 'Nguyễn Bảo Khánh Phươngx')
          const scene = shrinkingZone.prepare(players, players.slice(0, count - 1), 15)
          const [from, open] = [scene.beats[3]!.at, scene.cues!.at(-1)!.at]
          for (let time = from; time < open; time += (open - 0.01 - from) / 20) {
            const { names, percents: shown, tokens, parcel, drawn } = look(scene, time, size, textScale)
            const caption = drawn.find(({ text }) => text.startsWith('Cơ hội'))!
            // As large as the names, and the last thing that is drawn.
            expect(highOf(caption)).toBeGreaterThan(highOf(names[0]!) * 0.95)
            expect(drawn.at(-1)).toBe(caption)
            const boxes = [drawn.at(-2)!, ...names, ...shown].map(({ box }) => box)
            expect(boxes).toHaveLength(2 * count + 1)
            for (const { alpha } of [...names, ...shown, ...tokens.map(({ text }) => text)]) expect(alpha).toBe(1)
            boxes.forEach((box, i) => {
              expect(box.left).toBeGreaterThanOrEqual(0)
              expect(box.right).toBeLessThanOrEqual(size[0])
              expect(box.top).toBeGreaterThanOrEqual(0)
              expect(box.bottom, `${size} ${count} at ${time}`).toBeLessThanOrEqual(size[1])
              for (const other of boxes.slice(i + 1)) expect(overlap(box, other), `${size} x${textScale} ${count} at ${time}`).toBe(false)
              for (const { x, y } of tokens) expect(overlap(box, { left: x - 2, right: x + 2, top: y - 2, bottom: y + 2 })).toBe(false)
              // On its way down the parcel may pass over a name.
              if (parcel && time > open - 0.5) expect(overlap(box, parcel.box), `${size} ${count} parcel`).toBe(false)
            })
          }
        }
      }
    }
  })
})

describe('the island', () => {
  test('before the start every student is on it with a number, and no student covers a number or the name of a place', () => {
    for (const size of SIZES) {
      for (const count of [1, 2, 3, 12, 35, 60]) {
        const { tokens, drawn, names, zone, red, parcel, safe } = look(shrinkingZone.prepare(named(count), [], 8), 0, size)
        expect(numbersOf(tokens).sort((a, b) => a - b)).toEqual(Array.from({ length: count }, (_, i) => i + 1))
        expect(names).toHaveLength(count > 12 ? 0 : count)
        expect([zone, red.length, parcel, safe.length]).toEqual([undefined, 0, undefined, 0])
        const places = drawn.filter(({ text }) => PLACE_NAMES.includes(text))
        for (const one of tokens) {
          expect(one.x - one.size).toBeGreaterThan(0)
          expect(one.x + one.size).toBeLessThan(size[0])
          expect(one.y - one.size).toBeGreaterThan(0)
          expect(one.y + one.size).toBeLessThan(size[1])
          for (const other of tokens) if (other !== one) expect(apart(one, other)).toBeGreaterThan(one.size * 1.4)
          // With the hat.
          for (const place of places) expect(overlap(place.box, { left: one.x - one.size, right: one.x + one.size, top: one.y - one.size * 1.65, bottom: one.y + one.size }), `${one.number} of ${count} at ${size}`).toBe(false)
        }
      }
    }
  })

  test('there are four places, each with its name and a drawing, one in each corner', () => {
    for (const size of SIZES) {
      const { drawn } = look(shrinkingZone.prepare(named(12), [], 8), 0, size)
      const corners = PLACE_NAMES.map((name) => {
        const words = drawn.filter(({ text }) => text === name)
        expect(words).toHaveLength(1)
        const { x, y } = middle(words[0]!)
        expect(Math.abs(x / size[0] - 0.5)).toBeGreaterThan(0.2)
        expect(Math.abs(y / size[1] - 0.5)).toBeGreaterThan(0.15)
        // The drawing comes directly before the name and stands above it.
        const parts = drawn.slice(drawn.indexOf(words[0]!) - 3, drawn.indexOf(words[0]!))
        for (const part of parts) {
          expect(part.kind).not.toBe('text')
          expect(Math.abs(middle(part).x - x)).toBeLessThan(size[0] * 0.08)
          expect(y - middle(part).y).toBeGreaterThan(0)
          expect(y - middle(part).y).toBeLessThan(size[1] * 0.2)
        }
        expect(words[0]!.box.left).toBeGreaterThan(0)
        expect(words[0]!.box.right).toBeLessThan(size[0])
        return `${x < size[0] / 2 ? 'left' : 'right'} ${y < size[1] / 2 ? 'top' : 'bottom'}`
      })
      expect(corners).toEqual(['left top', 'right top', 'left bottom', 'right bottom'])
    }
  })

  test('the zone is out of sight at first, only shrinks, and is always inside the one before', () => {
    for (let round = 0; round < 200; round++) {
      const plan = planTurn(5, 1, [8, 15, 20][round % 3]!)
      let before = zoneAt(plan.zones, 0)
      expect(Math.hypot(1, 1)).toBeLessThan(before.radius)
      for (let time = 0.1; time < plan.open; time += 0.1) {
        const zone = zoneAt(plan.zones, time)
        expect(apart(zone, before)).toBeLessThanOrEqual(before.radius - zone.radius + 1e-9)
        before = zone
      }
      // The last one is near the middle, whoever is drawn, and no place is in it.
      expect(before.radius).toBe(0.42)
      expect(Math.hypot(before.x, before.y)).toBeLessThan(0.181)
    }
  })

  test('whoever is outside of the zone is labeled as safe from the moment the edge passes, and nobody else', () => {
    for (const [count, seconds, size] of [[5, 8, LARGE], [12, 8, [374, 640]], [35, 15, LARGE], [60, 8, [1384, 890]]] as const) {
      const { scene, plan } = planned(count, 1, seconds, count)
      let labels = 0
      for (let time = 0.05; time <= plan.four; time += 0.05) {
        const picture = look(scene, time, size)
        for (const one of picture.tokens) {
          const isLabeled = picture.safe.some((label) => Math.abs(middle(label).y - one.y - one.size * 1.55) < one.size * 0.5 && Math.abs(middle(label).x - one.x) < one.size)
          const far = inZone(picture, one)
          // Runners hop, so the edge itself is left out.
          if (far > 1.06) expect(isLabeled, `${one.number} of ${count} at ${time}, ${far}`).toBe(true)
          if (far < 0.94) expect(isLabeled, `${one.number} of ${count} at ${time}, ${far}`).toBe(false)
          if (isLabeled) labels++
        }
        expect(picture.safe).toHaveLength(plan.safeAt.filter((at) => at <= time).length)
      }
      expect(labels).toBeGreaterThan(5)
      expect(look(scene, plan.four, size).safe).toHaveLength(count - 4)
    }
  })

  test('no label "An toàn" is cut off at an edge, on any screen and with large text', () => {
    for (const count of [5, 12, 35, 60]) {
      for (let seed = 0; seed < 12; seed++) {
        const { scene } = planned(count, 1 + (seed % 3), 8, seed)
        for (const [width, height, textScale] of [[1264, 566, 1], [1264, 540, 1.5], [1384, 890, 1], [1384, 890, 1.5], [900, 1500, 1.5], [374, 640, 1.25], [310, 180, 1.25]] as const) {
          let labels = 0
          for (let time = 0.4; time <= scene.seconds; time += 0.27) {
            for (const { box, alpha } of look(scene, time, [width, height], textScale).safe) {
              if (alpha === 0) continue
              labels++
              const cut = box.left < 0 || box.top < 0 || box.right > width || box.bottom > height
              expect(cut, `${count} students, turn ${seed}, ${width} x ${height} at ${time}: ${JSON.stringify(box)}`).toBe(false)
            }
          }
          expect(labels).toBeGreaterThan(0)
        }
      }
    }
  })

  test('the picture moves closer to the last zone, and the last ones stay in it until the parcel opens', () => {
    for (const count of [1, 2, 3, 4, 12, 60]) {
      const { scene, plan } = planned(count, 1, 8, count)
      for (let time = plan.four + 0.71; time < plan.open; time += 0.1) {
        const picture = look(scene, time)
        expect(picture.zone!.wide).toBeGreaterThan(LARGE[0] * 0.4)
        expect(apart(picture.zone!, { x: LARGE[0] / 2, y: LARGE[1] * 0.54 })).toBeLessThan(1)
        expect(picture.tokens).toHaveLength(Math.min(count, 4))
        for (const one of picture.tokens) expect(inZone(picture, one)).toBeLessThan(0.85)
      }
    }
  })

  test('strawberries fall into a red zone, somebody is in it when it appears, and all run out', () => {
    for (const count of [1, 3, 12, 35, 60]) {
      for (const seed of [1, 2, 3]) {
        const { scene, plan } = planned(count, 1, [8, 15, 20][seed - 1]!, seed)
        const { at, until } = plan.red
        for (const time of [at - 0.01, until + 0.31]) expect(look(scene, time).red).toEqual([])
        const [begins, falls] = [look(scene, at + 0.05), look(scene, (at + until) / 2)]
        const inRed = ({ red }: Picture, { x, y }: { x: number; y: number }) => {
          const { box } = red[0]!
          return Math.hypot((x - middle(red[0]!).x) / (box.right - box.left), (y - middle(red[0]!).y) / (box.bottom - box.top)) * 2
        }
        expect(begins.tokens.filter((one) => inRed(begins, one) < 1).length).toBeGreaterThan(0)
        // It lies in the zone, and nobody stands in it any more.
        const { box } = falls.red[0]!
        for (const x of [box.left, box.right]) expect(inZone(falls, { x, y: middle(falls.red[0]!).y })).toBeLessThan(1)
        for (const list of plan.runs) list.forEach((run, i) => {
          const leaves = list[i + 1]?.from ?? plan.four
          if (run.at > at && run.at < until && plan.order.length < 35) expect(apart(run, plan.red)).toBeGreaterThan(plan.red.radius)
          if (run.at < at && leaves > at && apart(run, plan.red) < plan.red.radius) expect(leaves).toBeLessThan(at + 0.41)
        })
        // The leaves of the berries, which nothing else in this size has.
        const berries = falls.drawn.slice(falls.drawn.indexOf(falls.red[0]!) + 1).slice(0, 32).filter(({ color }) => color === 'bumper')
        expect(berries).toHaveLength(16)
        for (const berry of berries) {
          expect(middle(berry).x).toBeGreaterThan(box.left)
          expect(middle(berry).x).toBeLessThan(box.right)
          expect(middle(berry).y).toBeLessThan(box.bottom)
          expect(middle(berry).y).toBeGreaterThan(box.top - (box.bottom - box.top))
        }
      }
    }
  })

  test('a parcel comes down on a parachute to the middle of the zone and opens at the end', () => {
    const { scene, plan } = planned(12, 1, 8, 2)
    const { at, lands } = plan.parcel
    expect(look(scene, at).parcel).toBeUndefined()
    let before = -Infinity
    for (let time = at + 0.05; time < lands; time += 0.05) {
      const { parcel, drawn } = look(scene, time)
      const { x, y } = middle(parcel!)
      expect(x).toBeCloseTo(LARGE[0] / 2, 5)
      expect(y).toBeGreaterThan(before)
      before = y
      // Three stripes of the parachute, directly before the parcel and above it.
      const parachute = drawn.slice(drawn.indexOf(parcel!) - 4, drawn.indexOf(parcel!))
      expect(parachute.map(({ color }) => color)).toEqual(['on-board', 'beak', 'bumper', 'beak'])
      for (const { box } of parachute.slice(1)) expect(box.top).toBeLessThan(parcel!.box.top)
    }
    const landed = look(scene, plan.open - 0.01)
    expect(apart(middle(landed.parcel!), landed.zone!)).toBeLessThan(10)
    const lidOf = ({ drawn, parcel }: Picture) => drawn[drawn.indexOf(parcel!) + 2]!.box.bottom - parcel!.box.top
    expect(lidOf(landed)).toBeGreaterThan(0)
    const opened = look(scene, plan.open + 0.2)
    expect(lidOf(opened)).toBeLessThan(-20)
    // Three rings of wind.
    expect(opened.drawn.slice(opened.drawn.indexOf(opened.parcel!) - 3).slice(0, 3).map(({ kind, color }) => `${kind} ${color}`)).toEqual(Array(3).fill('stroke on-board'))
    expect(look(scene, scene.seconds).parcel).toBeUndefined()
  })

  test('names stay up to 12 students, larger classes have numbers until the last ones are left', () => {
    for (const [count, names] of [[12, 12], [13, 0], [60, 0]] as const) {
      const { scene, plan } = planned(count, 1, 8, 1)
      expect(look(scene, plan.four - 0.1).names).toHaveLength(names)
      expect(look(scene, plan.four + 0.8).names).toHaveLength(4)
    }
  })
})

describe('the turn', () => {
  test('nobody runs before the start, and all who leave are at their place when the edge passes them', () => {
    // With seeds 511 and 557 the edge passes somebody very early.
    for (let seed = 400; seed < 600; seed++) {
      startWith(seed)
      const { runs, safeAt } = planTurn(60, 1, 8)
      runs.forEach((list, i) => {
        expect(list[0]!.from, `seed ${seed}`).toBeGreaterThanOrEqual(0.05)
        if (safeAt[i]! < Infinity) expect(list.at(-1)!.at, `seed ${seed}`).toBeLessThanOrEqual(safeAt[i]!)
      })
    }
  })

  test('takes as long as the setting, however many are picked', () => {
    for (const seconds of [8, 15, 20]) for (const picks of [1, 2, 3]) {
      const { scene } = planned(12, picks, seconds)
      expect(scene.seconds).toBeCloseTo(seconds, 9)
      expect(scene.seconds - scene.beats.at(-1)!.at).toBeCloseTo(1.2, 9)
    }
  })

  test('the story passes start, zone, red zone, last ones, parcel and end, and each still picture shows its part clearly', () => {
    for (const count of [3, 12, 35]) for (const seconds of [8, 15, 20]) {
      const { scene } = planned(count, 2, seconds, 7)
      expect(scene.beats.map(({ text }) => text).join(' ')).toMatch(/tỏa ra khắp đảo.*Vòng tròn khép lại.*Vùng đỏ.*trong vòng|Vòng nhỏ.*Thùng quà.*Ở lại trong vòng/)
      const times = scene.beats.map(({ at }) => at)
      for (let i = 1; i < times.length; i++) expect(times[i]! - times[i - 1]!).toBeGreaterThan(0.95)
      const stills = times.map((at) => look(scene, at))
      expect(new Set(stills.map(({ log }) => log.join())).size).toBe(6)
      expect(stills[1]!.zone!.wide).toBeLessThan(LARGE[0] * 0.74)
      expect(stills[2]!.red).toHaveLength(1)
      expect(stills[3]!.percents).toHaveLength(Math.min(count, 4))
      expect(stills[4]!.parcel!.box.bottom).toBeGreaterThan(20)
      expect(stills[5]!.signs).toHaveLength(2)
      for (const { names, percents: shown } of stills) for (const { alpha } of [...names, ...shown]) expect(alpha).toBe(1)
    }
  })

  test('without winners nothing is planned', () => {
    let thrown = 0
    Math.random = () => ++thrown / 100
    expect(shrinkingZone.prepare(named(60), [], 20).beats).toHaveLength(1)
    expect(thrown).toBe(0)
  })
})
