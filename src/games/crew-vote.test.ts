import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import type { Beat, Scene } from '../games'
import { countVotes, crewVote, planVote, QUOTES } from './crew-vote'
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
const CLASSES = [[1, 1], [2, 1], [2, 2], [3, 1], [3, 3], [4, 1], [4, 3], [5, 3], [12, 1], [12, 2], [35, 3], [60, 1]] as const
const cardsOf = (count: number, picks: number) => Math.min(count, picks === 3 ? 5 : 4)

/** A turn with its plan, because `prepare` throws the same dice. */
function planned(count: number, picks: number, seconds = 8, seed = 1) {
  const players = named(count)
  startWith(seed + 1000)
  const winners = shuffled(players).slice(0, picks)
  startWith(seed)
  const plan = planVote(cardsOf(count, picks), picks, seconds)
  startWith(seed)
  const scene = crewVote.prepare(players, winners, seconds)
  const { votes, times } = plan
  const doubles = votes.filter(({ weight }) => weight === 2)
  /** From here on the last double votes are on their way. */
  const cast = doubles[1]!.from
  return { players, winners, plan, scene, votes, times, doubles, cast, cards: cardsOf(count, picks) }
}

const middle = ({ box }: Pick<Drawn, 'box'>) => ({ x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 })
const wideOf = ({ box }: Drawn) => box.right - box.left
const highOf = ({ box }: Drawn) => box.bottom - box.top
const overlap = (a: Drawn['box'], b: Drawn['box']) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
const isText = (one: Drawn | undefined, what: RegExp) => one?.kind === 'text' && what.test(one.text)

/** The picture in its parts. */
function look(scene: Scene, time: number, [width, height]: Size = LARGE, textScale = 1) {
  const { view, drawn } = recorder(width, height, textScale)
  scene.draw(view, time)
  // An astronaut ends with the number, on a disc in the color of the student.
  const astronauts = drawn.flatMap((one, i) => {
    const disc = drawn[i - 1]
    if (!isText(one, /^\d+$/) || disc?.points.length !== 4 || !String(disc.color).startsWith('student-') || drawn[i - 2]?.color !== 'rock') return []
    return [{ number: Number(one.text), ...middle(disc), size: wideOf(drawn[i - 2]!) / 2, color: disc.color, text: one, parts: drawn.slice(i - 3, i + 1), index: i }]
  })
  const cards = drawn.flatMap((one, i) => {
    if (one.color !== 'board' || one.kind !== 'fill' || drawn[i + 1]?.color !== 'student-4') return []
    const [plain, double, line, frame, name, quote, votes, unit] = drawn.slice(i + 1, i + 9) as [Drawn, Drawn, Drawn, Drawn, Drawn, Drawn, Drawn, Drawn]
    const hasUnit = isText(unit, /^phiếu$/)
    return [{ box: one.box, plain, double, line, frame, name, quote, votes, texts: [name, quote, votes, ...(hasUnit ? [unit] : [])], leads: frame.color === 'beak', count: parseInt(votes.text), alpha: one.alpha }]
  })
  const stars = drawn.flatMap((one, i) => {
    if (one.color !== 'beak' || one.points.length !== 10) return []
    const next = drawn[i + 1]
    // One point is on top, two are at the bottom, so its middle is not that of the box.
    const size = highOf(one) / (1 + Math.cos(Math.PI / 5))
    return [{ x: middle(one).x, y: one.box.top + size, box: one.box, size, text: next?.kind === 'text' && next.color === 'ink' ? next.text : '', index: i }]
  })
  const signs = drawn.flatMap((one, i) => {
    const frame = drawn[i + 1]
    if (one.color !== 'board' || frame?.color !== 'board-frame' || frame.kind !== 'stroke') return []
    const name = drawn[i + 2]!
    const number = astronauts.find(({ index }) => index > i)!.number
    return [{ box: frame.box, name, number, rank: isText(drawn[i + 3], /^\d\.$/) ? drawn[i + 3]!.text : '', after: drawn.slice(i + 3) }]
  })
  return {
    drawn, astronauts, cards, stars, signs,
    lights: drawn.filter(({ kind, color, points }) => kind === 'fill' && color === 'beak' && points.length === 4),
    robots: drawn.filter(({ kind, color }) => kind === 'stroke' && color === 'rock'),
    names: drawn.filter(({ text }) => /x$/.test(text)),
  }
}
type Picture = ReturnType<typeof look>
const numbersOf = (list: { number: number }[]) => list.map(({ number }) => number)
/** The astronaut that lies on a card. */
const faceOn = ({ astronauts }: Picture, { box }: { box: Drawn['box'] }) => astronauts.find(({ x, y }) => overlap(box, { left: x, right: x, top: y, bottom: y }))!
/** The numbers of the candidates, from the upper card to the lower one. */
const candidatesOf = (scene: Scene) => {
  const picture = look(scene, scene.beats[1]!.at)
  return picture.cards.map((card) => faceOn(picture, card).number)
}
/** The card with the most votes, or -1 when two have as many. */
const leaderOf = (sums: number[]) => {
  const most = Math.max(...sums)
  return sums.indexOf(most) === sums.lastIndexOf(most) ? sums.indexOf(most) : -1
}

describe('ends on the drawn students', () => {
  test.each([1, 2, 3, 4, 5, 12])('each of %i students can be picked', (count) => {
    const players = named(count)
    for (const winner of players) {
      const scene = crewVote.prepare(players, [winner], 8)
      for (const time of [scene.beats.at(-1)!.at, scene.seconds]) {
        const { signs, astronauts } = look(scene, time)
        expect(signs.map(({ number, name }) => [number, name.text])).toEqual([[winner.number, winner.shortName]])
        expect(numbersOf(astronauts)).toEqual([winner.number])
      }
    }
  })

  test.each(CLASSES)('of %i students %i, in the order in which they were drawn, and the votes say the same', (count, picks) => {
    for (const seconds of [8, 15, 20]) {
      for (const seed of [1, 2, 3, 4]) {
        const { scene, winners, plan, votes, cards } = planned(count, picks, seconds, seed)
        const end = look(scene, scene.beats.at(-1)!.at)
        const signs = [...end.signs].sort((a, b) => a.box.top - b.box.top)
        expect(numbersOf(signs)).toEqual(numbersOf(winners))
        expect(signs.map(({ name }) => name.text)).toEqual(winners.map(({ shortName }) => shortName))
        expect(signs.map(({ rank }) => rank)).toEqual(picks === 1 ? [''] : ['1.', '2.', '3.'].slice(0, picks))
        for (const { name, shortName } of winners) expect(scene.beats.at(-1)!.text).toContain(picks === 1 ? name : shortName)

        // Just before, the cards had the same ranking, without equal numbers among the first ones.
        const before = look(scene, votes.at(-1)!.at)
        const ranking = before.cards.map((card) => ({ votes: card.count, number: faceOn(before, card).number })).sort((a, b) => b.votes - a.votes)
        expect(numbersOf(ranking.slice(0, picks))).toEqual(numbersOf(winners))
        for (let i = 0; i < Math.min(picks, cards - 1); i++) expect(ranking[i]!.votes).toBeGreaterThan(ranking[i + 1]!.votes)
        // The stars beside the signs repeat these numbers.
        for (const [i, sign] of signs.entries()) {
          const beside = end.stars.find(({ y }) => y > sign.box.top && y < sign.box.bottom)!
          expect(beside.text).toBe(String(ranking[i]!.votes))
          expect(beside.box.left).toBeGreaterThan(sign.box.right)
          expect(beside.box.right).toBeLessThan(LARGE[0])
        }
        expect(countVotes(votes, cards, Infinity)[plan.order[0]!]).toBe(ranking[0]!.votes)
      }
    }
  })

  test('the names can be read from the back, in every size of the picture, and nothing covers them', () => {
    for (const name of [(i: number) => `Trần Em ${10 + i}x`, (i: number) => `${'W'.repeat(60)}${i}`, () => 'Lê An']) {
      const players = somePlayers(35, name)
      for (const picks of [1, 2, 3]) {
        const winners = players.slice(4, 4 + picks)
        const scene = crewVote.prepare(players, winners, 8)
        for (const size of SIZES) {
          for (const textScale of [1, 1.5]) {
            const { signs } = look(scene, scene.seconds, size, textScale)
            expect(numbersOf(signs).sort()).toEqual(numbersOf(winners).sort())
            for (const { name: words, box, after } of signs) {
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

describe('the candidates', () => {
  test('before the start the whole class is there, and no candidate', () => {
    for (const size of SIZES) {
      for (const count of [1, 2, 3, 12, 35, 60]) {
        const { astronauts, names, cards, stars, lights, robots } = look(crewVote.prepare(named(count), [], 8), 0, size)
        expect(numbersOf(astronauts)).toEqual(Array.from({ length: count }, (_, i) => i + 1))
        expect([cards, stars, lights]).toEqual([[], [], []])
        expect(robots).toHaveLength(3)
        expect(names).toHaveLength(count > 12 ? 0 : count)
        for (const one of astronauts) {
          const own = { left: one.x - one.size * 1.2, right: one.x + one.size * 1.2, top: one.y - one.size, bottom: one.y + one.size }
          for (const edge of [own.left, own.top]) expect(edge).toBeGreaterThan(0)
          expect(own.bottom).toBeLessThan(size[1])
          for (const { box } of [...robots, ...names]) expect(overlap(own, box), `${one.number} of ${count} at ${size}`).toBe(false)
          for (const other of astronauts) if (other !== one) expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(one.size * 2)
        }
        for (const [i, { box }] of names.entries()) {
          expect(box.left).toBeGreaterThanOrEqual(0)
          expect(box.bottom).toBeLessThanOrEqual(size[1])
          for (const other of [...names.slice(i + 1), ...robots]) expect(overlap(box, other.box)).toBe(false)
        }
      }
    }
  })

  test('are four for one or two picks and five for three, or the whole class if it is smaller, all different', () => {
    for (const [count, picks] of [...CLASSES, [60, 2], [35, 2], [5, 1], [5, 2]] as const) {
      const numbers = candidatesOf(planned(count, picks).scene)
      expect(numbers).toHaveLength(Math.min(count, [4, 4, 5][picks - 1]!))
      expect(new Set(numbers).size).toBe(numbers.length)
    }
  })

  test('are found one after the other by a light that wanders through the class', () => {
    for (const [count, picks, seconds] of [...CLASSES.map((one) => [...one, 15] as const), [12, 3, 8], [35, 3, 8], [60, 3, 8], [35, 1, 8]] as const) {
      const { scene, times, cards } = planned(count, picks, seconds, 3)
      const wanted = candidatesOf(scene)
      const passed = new Set<number>()
      const litAt = (time: number) => {
        const { lights, astronauts } = look(scene, time)
        return lights.map((light) => astronauts.find((one) => Math.hypot(one.x - middle(light).x, one.y - middle(light).y) < 1)!.number)
      }
      expect(litAt(times.pick - 0.01)).toEqual([])
      for (let i = 0; i < cards; i++) {
        const [from, at] = [i, i + 1].map((part) => times.pick + ((times.picked - times.pick) * part) / cards)
        for (let time = from! + 0.005; time < at!; time += 0.03) {
          const lit = litAt(time)
          // Whoever has been found stays lit, and one more is lit for a moment.
          for (const number of wanted.slice(0, i)) expect(lit).toContain(number)
          expect(new Set(lit).size).toBeLessThanOrEqual(i + 1)
          for (const number of lit) passed.add(number)
        }
        expect(litAt(at! - 0.01)).toContain(wanted[i])
        expect(scene.cues![i]).toEqual({ at: expect.closeTo(at!, 5), sound: 'tick' })
      }
      expect([...new Set(litAt(times.picked + 0.001))].sort()).toEqual([...wanted].sort())
      // It also passes some who do not become candidates.
      if (count >= 12) expect(passed.size).toBeGreaterThan(cards)
      // The others leave, the candidates fly from their place to their card, all in the same way.
      const [start, half, end] = [0, (times.picked + times.cards) / 2, times.cards].map((time) => look(scene, time)) as [Picture, Picture, Picture]
      const shares = wanted.flatMap((number) => {
        const [a, b, c] = [start, half, end].map(({ astronauts }) => astronauts.find((one) => one.number === number)!)
        return [(b!.y - a!.y) / (c!.y - a!.y), (b!.x - a!.x) / (c!.x - a!.x)].filter(Number.isFinite)
      })
      for (const share of shares) expect(share).toBeCloseTo(0.5, 5)
      expect(numbersOf(end.astronauts)).toEqual(wanted)
    }
  })

  test.each([[6, 1], [12, 3], [35, 1]])('of %i students with %i picked are each student equally often, and the drawn one is found first or last as often as any other', (count, picks) => {
    const rounds = 6000
    const often = Array<number>(count).fill(0)
    const place = Array<number>(cardsOf(count, picks)).fill(0)
    const players = named(count)
    for (let round = 0; round < rounds; round++) {
      const winners = shuffled(players).slice(0, picks)
      const scene = crewVote.prepare(players, winners, 8)
      // At this size a picture takes the least time.
      const { view, drawn } = recorder(900, 400)
      scene.draw(view, scene.beats[1]!.at)
      const names = drawn.filter(({ text }) => /x$/.test(text)).map(({ text }) => players.findIndex(({ name }) => name === text))
      for (const i of names) often[i]!++
      place[names.indexOf(players.indexOf(winners[0]!))]!++
    }
    const share = place.length / count
    // Five standard deviations.
    for (const one of often) expect(Math.abs(one / rounds - share)).toBeLessThan(5 * Math.sqrt((share * (1 - share)) / rounds))
    for (const one of place) expect(Math.abs(one / rounds - 1 / place.length)).toBeLessThan(0.033)
  })

  test('each has a card with number, full name, votes and a line of their own, which nothing covers, in every size of the picture', () => {
    for (const size of SIZES) {
      for (const textScale of [1, 1.5]) {
        for (const [count, picks, name] of [[1, 1, ''], [3, 1, ''], [12, 1, ''], [35, 3, ''], [35, 3, 'Nguyễn Hoàng Bảo Khánh Phương Thùy Trang ']] as const) {
          const players = name ? somePlayers(count, (i) => `${name}${i}x`) : named(count)
          const scene = crewVote.prepare(players, players.slice(0, picks), 8)
          const [from, to] = [scene.beats[1]!.at, scene.beats.at(-1)!.at - 0.36]
          for (let time = from; time < to; time += (to - from - 0.001) / 25) {
            const picture = look(scene, time, size, textScale)
            const { cards, stars, robots, astronauts } = picture
            expect(cards).toHaveLength(cardsOf(count, picks))
            expect(robots).toHaveLength(3)
            expect(astronauts).toHaveLength(cards.length)
            for (const card of cards) {
              const face = faceOn(picture, card)
              const { name, color } = players[face.number - 1]!
              expect([card.name.text, face.color]).toEqual([name, color])
              expect(QUOTES.map((line) => `“${line}”`)).toContain(card.quote.text)
              expect(card.votes.text).toMatch(/^\d+( phiếu)?$/)
              const texts = card.texts.map(({ box }) => box)
              texts.forEach((box, i) => {
                expect(box.left).toBeGreaterThan(face.x + face.size)
                expect(box.right).toBeLessThan(card.box.right)
                expect(box.top, `${size} x${textScale} ${card.texts[i]!.text}`).toBeGreaterThan(card.box.top - 1)
                expect(box.bottom, `${size} x${textScale} ${card.texts[i]!.text}`).toBeLessThan(card.box.bottom + 1)
                for (const other of texts.slice(i + 1)) expect(overlap(box, other), `${size} x${textScale} ${card.texts[i]!.text}`).toBe(false)
                for (const star of stars) expect(overlap(box, star.box), `star at ${size} at ${time}`).toBe(false)
              })
              expect(card.alpha).toBe(1)
              expect(card.box.left).toBeGreaterThan(0)
              expect(card.box.top).toBeGreaterThan(0)
              expect(card.box.bottom).toBeLessThan(size[1])
              for (const { box } of robots) expect(overlap(card.box, box)).toBe(false)
              // Large enough on a phone, and larger on a projector.
              if (!name.startsWith('Ng')) expect(highOf(card.name)).toBeGreaterThan(size[1] < 200 ? 11 : size[0] > 1200 ? 34 : 13)
              expect(highOf(card.quote)).toBeGreaterThan(size[0] > 1200 ? 24 : 7.5)
              expect(highOf(card.votes)).toBeGreaterThan(size[0] > 1200 ? 48 : 14)
            }
            cards.forEach(({ box }, i) => i > 0 && expect(box.top).toBeGreaterThan(cards[i - 1]!.box.bottom))
            expect(new Set(cards.map(({ quote }) => quote.text)).size).toBe(cards.length)
          }
        }
      }
    }
  })

  test('there are enough lines, all different and short', () => {
    expect(new Set(QUOTES).size).toBe(QUOTES.length)
    expect(QUOTES.length).toBeGreaterThanOrEqual(5)
    for (const line of QUOTES) expect(line.length).toBeLessThanOrEqual(30)
  })
})

describe('the votes', () => {
  test('fly as stars from a robot to a card, count when they arrive, and only go up', () => {
    for (const [count, picks] of CLASSES) {
      const { scene, votes, cards, times } = planned(count, picks, 8, 2)
      const wanted = candidatesOf(scene)
      expect(look(scene, times.cards).cards.map(({ count }) => count)).toEqual(Array(cards).fill(0))
      let before = Array<number>(cards).fill(0)
      for (let time = times.cards; time < times.signs - 0.36; time += 0.037) {
        const picture = look(scene, time)
        const now = picture.cards.map(({ count }) => count)
        expect(now).toEqual(Array.from({ length: cards }, (_, card) => votes.filter((vote) => vote.card === card && vote.at <= time).reduce((sum, { weight }) => sum + weight, 0)))
        now.forEach((one, i) => expect(one).toBeGreaterThanOrEqual(before[i]!))
        before = now
        expect(numbersOf(picture.astronauts)).toEqual(wanted)
        // The card with the most votes, and only this one, has the bright frame.
        const first = leaderOf(now)
        expect(picture.cards.map(({ leads }) => leads)).toEqual(now.map((_, i) => i === first))
        expect(picture.stars.filter(({ text }) => text === '')).toHaveLength(votes.filter(({ weight, from, at }) => weight === 1 && from < time && time < at).length)
      }
      for (const { card, from, at, weight, robot } of votes) {
        expect(from).toBeGreaterThan(times.cards)
        const known = (time: number) => look(scene, time).stars.filter(({ text }) => text === (weight === 2 ? '×2' : ''))
        const target = look(scene, at).cards[card]!
        // It arrives at the edge of its card.
        expect(known(at - 0.001).some(({ x, y, size }) => Math.abs(y - middle(target).y) < 2 && x - target.box.right < size * 1.3)).toBe(true)
        if (weight === 2) continue
        const hand = middle(look(scene, from).robots[robot]!)
        expect(known(from + 0.001).some(({ x, y }) => Math.abs(x - hand.x) < 2 && Math.abs(y - hand.y) < highOf(look(scene, from).robots[robot]!))).toBe(true)
      }
    }
  })

  test('fill the card in proportion at the moment they count, double votes in a color of their own behind a dark line', () => {
    for (const [count, picks] of CLASSES) {
      for (const seed of [5, 6, 7]) {
        const { scene, votes, times, cards } = planned(count, picks, 15, seed)
        // Room for all the double votes that the leader could still get, whoever gets them.
        const full = Math.max(...countVotes(votes, cards, times.last)) + 2 * picks
        for (const time of votes.flatMap(({ at }) => [at - 0.001, at])) {
          for (const [card, { plain, double, line, box, count }] of look(scene, time).cards.entries()) {
            const twice = votes.filter((vote) => vote.card === card && vote.weight === 2 && vote.at <= time).length * 2
            expect(wideOf(double) / wideOf({ box } as Drawn)).toBeCloseTo(twice / full, 5)
            expect(wideOf(plain) / wideOf({ box } as Drawn)).toBeCloseTo((count - twice) / full, 5)
            expect(double.box.right).toBeLessThanOrEqual(box.right + 1e-6)
            expect(double.box.left).toBeCloseTo(plain.box.right, 5)
            expect(line.box.left).toBeCloseTo(plain.box.right, 5)
            expect(wideOf(line) > 0).toBe(twice > 0)
            expect([plain.color, double.color, line.color]).toEqual(['student-4', 'student-2', 'ink'])
          }
        }
      }
    }
  })

  test('the first double vote always changes the lead, and before the last ones all are within one vote', () => {
    for (let round = 0; round < 600; round++) {
      const picks = 1 + (round % 3)
      const count = Math.max(2 + (round % 4), picks)
      const { votes, times } = planVote(count, picks, [8, 15, 20][round % 3]!)
      const doubles = votes.filter(({ weight }) => weight === 2)
      expect(doubles[0]!.at).toBe(times.swing)
      expect(doubles).toHaveLength(1 + (picks * (picks + 1)) / 2)
      const [before, after] = [countVotes(votes, count, times.swing - 0.001), countVotes(votes, count, times.swing)]
      expect(leaderOf(before)).toBeGreaterThanOrEqual(0)
      expect(leaderOf(after)).toBe(doubles[0]!.card)
      expect(leaderOf(after)).not.toBe(leaderOf(before))
      const last = countVotes(votes, count, times.last)
      expect(last).toEqual(countVotes(votes, count, doubles[1]!.at - 0.001))
      expect(leaderOf(last)).toBe(doubles[0]!.card)
      expect(Math.max(...last) - Math.min(...last)).toBe(1)
      expect(doubles[1]!.from).toBeGreaterThan(times.last)
      expect(votes.map(({ at }) => at)).toEqual(votes.map(({ at }) => at).sort((a, b) => a - b))
    }
  })

  test('a double vote is marked while it flies, and what it has brought stays beside the card', () => {
    for (const [count, picks] of CLASSES) {
      const { scene, doubles, times, cast, cards } = planned(count, picks, 8, 4)
      const [swing] = doubles
      const twice = ({ stars }: Picture) => stars.filter(({ text }) => text === '×2')
      expect(twice(look(scene, swing!.shown - 0.01))).toHaveLength(0)
      expect(twice(look(scene, swing!.at - 0.01))).toHaveLength(1)
      expect(twice(look(scene, times.last + 0.01))).toHaveLength(doubles.length - 1)
      // They wait at one place, so that nobody can see where they will fly.
      for (let time = times.last + 0.01; time < cast; time += 0.05) {
        expect(new Set(twice(look(scene, time)).map(({ x, y }) => `${x} ${y}`)).size).toBe(1)
      }
      for (const time of [times.swing, times.last, times.signs - 0.36]) {
        const picture = look(scene, time)
        const brought = Array.from({ length: cards }, (_, card) => doubles.filter((vote) => vote.card === card && vote.at <= time).length * 2)
        const shown = picture.cards.map((card) => picture.stars.find(({ text, y }) => text.startsWith('+') && Math.abs(y - middle(card).y) < 2)?.text ?? '')
        expect(shown).toEqual(brought.map((sum) => (sum ? `+${sum}` : '')))
      }
    }
  })
})

describe('nothing tells the result early', () => {
  test('until the last double votes fly all cards look alike, and there is nothing in the picture that has no known part', () => {
    for (const [count, picks] of CLASSES) {
      for (const seed of [1, 2, 3]) {
        const { scene, times, cast } = planned(count, picks, 8, seed)
        // Sky with 40 stars and the earth, and the deck with three robots of 6 parts each.
        const ground = 1 + 1 + 40 + 1 + 3 * 6
        expect(look(scene, 0).drawn).toHaveLength(ground + 4 * count + (count > 12 ? 0 : count))
        for (let time = times.cards; time < cast; time += 0.071) {
          const picture = look(scene, time)
          const { cards, astronauts, stars, drawn, lights } = picture
          const looks = cards.map((card) => {
            const face = faceOn(picture, card)
            const inCard = (one: Drawn) => [one.box.left - card.box.left, one.box.top - card.box.top, highOf(one)].map((value) => value.toFixed(1)).join(' ')
            return [
              inCard(card.name), inCard(card.quote), ...card.texts.slice(2).map((one) => `${highOf(one).toFixed(1)} ${(one.box.top - card.box.top).toFixed(1)}`),
              ...[face.x - card.box.left, face.y - card.box.top, face.size, card.box.right - card.box.left, card.box.bottom - card.box.top].map((value) => value.toFixed(1)),
              ...face.parts.map(({ kind, color, alpha, width }, part) => `${kind} ${part === 2 ? 'own' : color} ${alpha} ${width}`),
              ...card.texts.map(({ color, alpha }) => `${color} ${alpha}`),
            ].join()
          })
          expect([...new Set(looks)].slice(1), `at ${time} of ${count}, beside ${looks[0]}`).toEqual([])
          // Only the votes make a difference: how far a card is filled, which has a test above, and the frame of the leader.
          expect(new Set(cards.filter(({ leads }) => !leads).map(({ frame }) => `${frame.color} ${frame.width}`)).size).toBeLessThanOrEqual(1)
          const steps = cards.slice(1).map(({ box }, i) => (box.top - cards[i]!.box.top).toFixed(1))
          expect(new Set(steps).size).toBeLessThanOrEqual(1)
          // Drawn one after the other as the cards stand.
          expect(numbersOf(astronauts)).toEqual(cards.map((card) => faceOn(picture, card).number))
          expect(lights).toHaveLength(0)
          const known = ground + cards.reduce((sum, { texts }) => sum + 5 + texts.length, 0) + 4 * astronauts.length + stars.reduce((sum, { text }) => sum + (text ? 2 : 1), 0)
          expect(drawn, `at ${time} of ${count}`).toHaveLength(known)
        }
        // On the way to the cards nobody is in front because of the result.
        const flying = look(scene, (times.picked + times.cards) / 2).astronauts
        expect(numbersOf(flying).slice(-candidatesOf(scene).length)).toEqual(candidatesOf(scene))
        expect(new Set(flying.slice(-candidatesOf(scene).length).map(({ size, text }) => `${size.toFixed(3)} ${text.alpha}`)).size).toBe(1)
      }
    }
  })

  test('with the same dice the picture does not depend on who is drawn, or on whether it is one or two', () => {
    for (const count of [4, 12, 35]) {
      const turns = [[0], [count - 1], [1, 2]].map((places) => {
        startWith(5)
        const players = named(count)
        return crewVote.prepare(players, places.map((i) => players[i]!), 8)
      })
      startWith(5)
      const plan = planVote(4, 2, 8)
      const cast = plan.votes.filter(({ weight }) => weight === 2)[1]!.from
      const plain = (scene: Scene, time: number) => {
        const { drawn, astronauts } = look(scene, time)
        const own = new Set(astronauts.flatMap(({ index }) => [index - 1, index]))
        return drawn.map(({ kind, text, box, color, alpha }, i) => own.has(i) ? 'own' : [
          kind, text.replace(/^.*x$/, 'name').replace(/^“.*”$/, 'line'), ...[box.top, box.bottom].map((at) => at.toFixed(1)), color, alpha,
        ].join(' '))
      }
      for (let time = plan.times.cards; time < plan.times.last; time += 0.13) {
        const pictures = turns.map((scene) => plain(scene, time))
        expect(pictures[1]).toEqual(pictures[0])
        expect(pictures[2]).toEqual(pictures[0])
      }
      const heard = turns.map(({ cues, beats }) => [cues!.filter(({ at }) => at < cast), beats.slice(0, 4)])
      expect(heard[1]).toEqual(heard[0])
      expect(JSON.stringify(heard[2]![1])).toBe(JSON.stringify(heard[0]![1]))
    }
  })

  // The strongest test of all: only the dice for the result differ, which are the first ones of the plan.
  test.each([[2, 1], [2, 2], [4, 1], [4, 2], [5, 3]])('up to the last double votes the same turn with another result gives the same pictures, of %i candidates with %i picked', (count, picks) => {
    const players = named(count)
    const turn = (seed: number) => {
      const [result, rest] = [seededRandom(seed), seededRandom(7)]
      let calls = 0
      Math.random = () => (calls++ < count - 1 ? result() : rest())
      return crewVote.prepare(players, players.slice(0, picks), 8)
    }
    const plain = (scene: Scene, time: number) => {
      const { drawn, astronauts } = look(scene, time)
      const own = new Set(astronauts.flatMap(({ index }) => [index - 1, index]))
      return drawn.map(({ kind, text, box, color, alpha, width }, i) =>
        own.has(i) ? 'own' : [kind, text.replace(/^.*x$/, 'name'), ...Object.values(box).map((at) => at.toFixed(1)), color, alpha, width].join(' '))
    }
    const turns = Array.from({ length: 12 }, (_, seed) => turn(seed))
    const winners = turns.map((scene) => look(scene, scene.beats[1]!.at).cards.findIndex(({ name }) => name.text === players[0]!.name))
    expect(new Set(winners).size).toBeGreaterThan(1)
    startWith(1)
    const { cast } = planned(count, picks)
    for (let time = turns[0]!.beats[1]!.at; time <= cast; time += 0.05) {
      const wanted = plain(turns[0]!, time)
      for (const other of turns.slice(1)) expect(plain(other, time), `at ${time}`).toEqual(wanted)
    }
    for (const { cues, beats } of turns) expect([cues, beats]).toEqual([turns[0]!.cues, turns[0]!.beats])
  })

  // Who leads at any moment before the last double votes is drawn as often as each of the others: not more, and not less.
  test.each([[2, 1], [3, 1], [4, 1], [4, 2], [5, 3]])('of %i candidates with %i picked nobody has an advantage by votes, place or robot', (count, picks) => {
    const rounds = 12000
    const wins: Record<string, [found: number, tries: number]> = {}
    const note = (kind: string, card: number, order: number[]) => {
      if (card < 0) return
      for (const [name, drawn] of [['first', order[0] === card], ['any', order.indexOf(card) < picks]] as const) {
        const entry = (wins[`${kind} ${name}`] ??= [0, 0])
        entry[0] += drawn ? 1 : 0
        entry[1]++
      }
    }
    for (let round = 0; round < rounds; round++) {
      const { votes, times, order } = planVote(count, picks, [8, 15, 20][round % 3]!)
      const sums = (time: number) => countVotes(votes, count, time)
      const last = (list: number[]) => {
        const least = Math.min(...list)
        return list.indexOf(least) === list.lastIndexOf(least) ? list.indexOf(least) : -1
      }
      const early = times.live * (0.95 + Math.random() * 0.35)
      note('leader early', leaderOf(sums(early)), order)
      note('last early', last(sums(early)), order)
      note('leader before the first double vote', leaderOf(sums(times.swing - 0.001)), order)
      note('leader after it', leaderOf(sums(times.swing)), order)
      note('leader before the last ones', leaderOf(sums(times.last)), order)
      note('upper card', 0, order)
      note('lower card', count - 1, order)
      note('first vote', votes[0]!.card, order)
      note('first robot', votes.find(({ robot }) => robot === 0)?.card ?? -1, order)
    }
    expect(Object.keys(wins)).toHaveLength(18)
    for (const [kind, [found, tries]] of Object.entries(wins)) {
      const chance = (kind.endsWith('first') ? 1 : picks) / count
      expect(tries).toBeGreaterThan(1000)
      expect(Math.abs(found / tries - chance), kind).toBeLessThan(5 * Math.sqrt(0.25 / tries))
    }
  })

  test('the lines are given out by chance', () => {
    const players = named(12)
    const rounds = 6000
    const drawn = QUOTES.map(() => [0, 0] as [number, number])
    for (let round = 0; round < rounds; round++) {
      const scene = crewVote.prepare(players, [players[round % 12]!], 8)
      const { view, drawn: parts } = recorder(900, 400)
      scene.draw(view, scene.beats[1]!.at)
      parts.forEach(({ text }, i) => {
        const line = QUOTES.indexOf(text.slice(1, -1))
        if (line < 0) return
        drawn[line]![1]++
        if (parts[i - 1]!.text === players[round % 12]!.name) drawn[line]![0]++
      })
    }
    for (const [found, shown] of drawn) expect(Math.abs(found / shown - 0.25)).toBeLessThan(0.045)
  })

  test('no story text before the last names anybody, and each sound belongs to a candidate or a vote', () => {
    for (const [count, picks] of CLASSES) {
      for (const seconds of [8, 20]) {
        const { scene, players, votes, times, doubles, cards } = planned(count, picks, seconds, 4)
        for (const { text } of scene.beats.slice(0, -1)) for (const { name, shortName } of players) {
          expect(text.includes(name) || text.includes(shortName)).toBe(false)
        }
        const cues = scene.cues!.slice(cards)
        const ticks = cues.filter(({ sound }) => sound === 'tick').map(({ at }) => at)
        const usual = votes.filter(({ weight }) => weight === 1).map(({ at }) => at)
        for (const at of ticks) expect(usual).toContain(at)
        for (const at of usual) expect(cues.some((cue) => cue.at <= at && at < cue.at + 0.15)).toBe(true)
        const bumps = [...new Set(doubles.map(({ at }) => at))]
        expect(cues.filter(({ sound }) => sound !== 'tick')).toEqual(bumps.map((at) => ({
          at, sound: 'bump', ...((at === times.swing || at === bumps.at(-1)) && { shake: 0.6, flash: 0.4 }),
        })))
      }
    }
  })
})

describe('the turn', () => {
  test('takes as long as the setting', () => {
    for (const seconds of [8, 15, 20]) for (const [count, picks] of CLASSES) {
      expect(planned(count, picks, seconds).scene.seconds).toBeCloseTo(seconds, 9)
    }
  })

  test('the final standing can be seen for at least 0.35 seconds before the cards fade', () => {
    for (const seconds of [8, 15, 20]) for (const [count, picks] of CLASSES) {
      const { scene, votes } = planned(count, picks, seconds)
      const shown = [0.001, 0.35].map((since) => look(scene, votes.at(-1)!.at + since))
      for (const { cards } of shown) for (const { alpha } of cards) expect(alpha).toBe(1)
      expect(shown[1]!.cards.map(({ count }) => count)).toEqual(countVotes(votes, cardsOf(count, picks), Infinity))
    }
  })

  test('turns end with many different scores', () => {
    const scores = new Set<string>()
    for (let round = 0; round < 400; round++) scores.add(countVotes(planVote(4, 1, 8).votes, 4, Infinity).sort((a, b) => b - a).join())
    expect(scores.size).toBeGreaterThanOrEqual(8)
  })

  test('the story passes class, candidates, votes, double vote, last vote and end, each with a picture that shows it', () => {
    for (const [count, picks] of CLASSES) {
      const { scene, winners, cards } = planned(count, picks, 8, 6)
      const [start, chosen, live, swing, last, end] = scene.beats as [Beat, Beat, Beat, Beat, Beat, Beat]
      expect(scene.beats).toHaveLength(6)
      expect(chosen.text).toContain(`${cards} ứng viên`)
      const pictures = scene.beats.map(({ at }) => look(scene, at))
      expect(pictures[0]!.astronauts).toHaveLength(count)
      expect(start.text).toContain('tìm ứng viên')
      expect(pictures[1]!.cards.map(({ count }) => count)).toEqual(Array(cards).fill(0))
      expect(live.text).toContain('Phiếu đang bay')
      expect(live.at).toBeLessThanOrEqual(planned(count, picks, 8, 6).votes[0]!.at)
      expect(pictures[2]!.stars.length).toBeGreaterThan(0)
      expect(Math.max(...pictures[2]!.cards.map(({ count }) => count))).toBeGreaterThan(0)
      expect(swing.urgent).toBe(true)
      expect(swing.text).toBe(count > 1 ? 'Phiếu nhân đôi! Đổi người dẫn đầu!' : 'Phiếu nhân đôi!')
      expect(pictures[3]!.stars.filter(({ text }) => text === '+2')).toHaveLength(1)
      expect(last.text).toMatch(count > 1 ? /^Sát nút! / : /^Phiếu/)
      expect(last.text.includes('Những phiếu')).toBe(picks > 1)
      expect(look(scene, last.at + 0.001).stars.some(({ text }) => text === '×2')).toBe(true)
      expect(end.text).toContain('Robot đã chọn')
      expect(pictures[5]!.signs).toHaveLength(winners.length)
      expect([pictures[5]!.cards, pictures[5]!.robots]).toEqual([[], []])
    }
  })
})
