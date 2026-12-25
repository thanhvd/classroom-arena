import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { Player, Scene } from '../games'
import { duckRace, flowAt, placeAt, planRace } from './duck-race'
import { recorder, seededRandom, somePlayers, type Drawn } from './recorder'
import { shuffled } from './tools'

// The same races on every computer. Each test begins with its own seed.
const startWith = (seed: number) => vi.spyOn(Math, 'random').mockImplementation(seededRandom(seed))
beforeEach(() => void startWith(1))
afterEach(() => vi.restoreAllMocks())

const named = (count: number) => somePlayers(count, (i) => `Trần Em ${String.fromCharCode(65 + (i % 26))}${i}x`)
const LARGE = [1264, 566] as const // the picture at 1280 x 720 px
const GAP = 1.05
const ARRIVAL = 0.5
const HELD = 1

/** A race with its plan. `order` has the student of each swimmer, because `prepare` throws the same dice. */
function planned(count: number, winners: Player[], seconds: number, seed: number) {
  const players = named(count)
  startWith(seed)
  const race = planRace(count, winners.length, seconds)
  const order = [...winners, ...shuffled(players.filter(({ number }) => winners.every((one) => one.number !== number)))]
  startWith(seed)
  return { race, order, scene: duckRace.prepare(players, order.slice(0, winners.length).map(({ number }) => players[number - 1]!), seconds) }
}

const middle = ({ box }: Drawn) => [(box.left + box.right) / 2, (box.top + box.bottom) / 2] as const
const apart = (a: readonly [number, number], b: readonly [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1])
const isNumber = ({ kind, text }: Drawn) => kind === 'text' && /^\d+$/.test(text)
const overlap = (a: Drawn['box'], b: Drawn['box']) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

/** The picture in its parts: what lies on the river, each duck, and what is drawn after the ducks. */
function look(scene: Scene, time: number, [width, height]: readonly [number, number] = LARGE, textScale = 1) {
  const { view, drawn, log } = recorder(width, height, textScale)
  scene.draw(view, time)
  // The two banks are drawn after the river and all ducks, and before the list and the winners.
  const bank = drawn.findIndex(({ kind, color }, i) => kind === 'fill' && color === 'board' && drawn[i + 1]?.color === 'board' && drawn[i + 2]?.color === 'board-frame')
  const [river, after] = [drawn.slice(0, bank), drawn.slice(bank + 4)]
  // A duck ends with its number. Before that come six parts: two of the beak, two of the body and two of the eye.
  const ducks = river.flatMap((one, i) => (isNumber(one) ? [{ number: Number(one.text), at: middle(one), text: one, parts: river.slice(i - 6, i), from: i - 6 }] : []))
  const top = drawn[bank]!.box.bottom
  return {
    drawn, log, river, ducks,
    before: river.slice(0, ducks[0]?.from ?? bank),
    behind: ducks.length > 0 ? river.slice(ducks.at(-1)!.from + 7) : [],
    list: after.filter(({ kind, box }) => kind === 'text' && box.bottom < top),
    home: after.filter(({ box }) => box.top > top),
  }
}

type Duck = ReturnType<typeof look>['ducks'][number]
/** From the tail to the beak. The number is as high as 0.36 of that. */
const lengthOf = ({ text }: Duck) => apart(text.points[0]!, text.points[3]!) / 0.36
const beakOf = (duck: Duck) => duck.at[0] + lengthOf(duck) * 0.54

/** The students of the list of the first three. */
const inList = (scene: Scene, time: number) => look(scene, time).list.filter(isNumber).map(({ text }) => Number(text))

/** The students that are shown as finished, from the top, with the box of the name. */
function atHome(scene: Scene, players: Player[], time: number, size: readonly [number, number] = LARGE, textScale = 1) {
  const { home } = look(scene, time, size, textScale)
  const numbers = home.filter(isNumber)
  return home.filter((one) => one.kind === 'text' && !isNumber(one)).map((name) => {
    const [, y] = middle(name)
    const own = numbers.sort((a, b) => Math.abs(middle(a)[1] - y) - Math.abs(middle(b)[1] - y))[0]!
    const player = players[Number(own.text) - 1]!
    expect(name.text).toBe(player.shortName)
    return { number: player.number, box: name.box }
  }).sort((a, b) => a.box.top - b.box.top)
}
const numbersOf = (list: { number: number }[]) => list.map(({ number }) => number)

const finishes = (scene: Scene, winners: Player[]) =>
  scene.beats.filter(({ text }) => winners.some(({ name }) => text.includes(name))).map(({ at }) => at - ARRIVAL)

describe('ends on the drawn students', () => {
  test.each([1, 2, 3, 12])('each of %i students can win', (count) => {
    const players = named(count)
    for (const winner of players) {
      const scene = duckRace.prepare(players, [winner], 8)
      for (const time of [scene.beats.at(-1)!.at, scene.seconds]) {
        expect(numbersOf(atHome(scene, players, time))).toEqual([winner.number])
      }
    }
  })

  test.each([[1, 35], [1, 60], [2, 2], [3, 3], [2, 12], [2, 35], [3, 35], [3, 60]])('%i of %i, in the order in which they were drawn', (size, count) => {
    const players = named(count)
    for (const seconds of [8, 15, 20]) {
      const winners = [...players].sort(() => Math.random() - 0.5).slice(0, size)
      const scene = duckRace.prepare(players, winners, seconds)
      const numbers = numbersOf(winners)
      const times = finishes(scene, winners)
      expect(times).toHaveLength(size)
      times.forEach((at, i) => {
        expect(scene.beats.find((beat) => beat.at === at + ARRIVAL)!.text).toContain(winners[i]!.name)
        expect(numbersOf(atHome(scene, players, at + ARRIVAL))).toEqual(numbers.slice(0, i + 1))
        // The list agrees at once.
        expect(inList(scene, at + 0.01).slice(0, i + 1)).toEqual(numbers.slice(0, i + 1))
      })
      const last = look(scene, scene.beats.at(-1)!.at)
      expect(numbersOf(atHome(scene, players, scene.seconds))).toEqual(numbers)
      // All others have left the picture.
      for (const { at, text } of last.ducks) expect(at[0] + text.box.right - text.box.left).toBeLessThan(0)
    }
  })

  test('the drawn ducks cross the line one after the other, and nobody else reaches it', () => {
    for (let round = 0; round < 60; round++) {
      const [count, picks] = ([[3, 3], [4, 1], [12, 2], [60, 3]] as const)[round % 4]!
      const race = planRace(count, picks, [8, 15, 20][round % 3]!)
      const line = placeAt(race.ways[0]!, 0, race.first)
      race.ways.forEach((way, i) => {
        const crossed = race.first + i * GAP
        for (let time = 0; time < race.last + 2; time += 0.05) {
          const place = placeAt(way, 0.2, time)
          if (i >= picks) expect(place).toBeLessThan(line - 0.02)
          else if (time >= crossed) expect(place).toBeCloseTo(line, 9)
          else if (time < crossed - 0.05) expect(place).toBeLessThan(line)
        }
      })
    }
  })

  test('nothing is drawn over a name while the next ducks arrive', () => {
    const players = named(35)
    for (const size of [LARGE, [320, 430], [310, 180]] as const) {
      for (let round = 0; round < 3; round++) {
        const winners = players.slice(round * 3, round * 3 + 3)
        const scene = duckRace.prepare(players, winners, 8)
        let names = 0
        for (let time = finishes(scene, winners)[0]! + ARRIVAL; time < scene.seconds; time += 0.05) {
          const { home } = look(scene, time, size)
          home.forEach((name, i) => {
            if (name.kind !== 'text' || isNumber(name)) return
            names++
            for (const { box, kind, text } of home.slice(i + 1)) {
              expect(overlap(box, name.box), `${kind} ${text} over ${name.text} at ${time}, ${size}`).toBe(false)
            }
          })
        }
        expect(names).toBeGreaterThan(50)
      }
    }
  })

  test('the names can be read from the back, in every size of the picture', () => {
    for (const name of [(i: number) => `Trần Em ${i}x`, (i: number) => `${'W'.repeat(60)}${i}`, () => 'Lê An']) {
      const players = somePlayers(35, name)
      for (const picks of [1, 3]) {
        const winners = players.slice(4, 4 + picks)
        const scene = duckRace.prepare(players, winners, 8)
        for (const [width, height, textScale] of [
          [1264, 566, 1], [1264, 540, 1.5], [1904, 910, 1], [320, 430, 1.25], [310, 180, 1.25], [310, 180, 1], [750, 850, 1], [400, 400, 1],
        ] as const) {
          const home = atHome(scene, players, scene.seconds, [width, height], textScale)
          expect(numbersOf(home)).toEqual(numbersOf(winners))
          for (const { box } of home) {
            expect(box.left).toBeGreaterThan(0)
            expect(box.right).toBeLessThan(width)
            expect(box.bottom).toBeLessThan(height)
            if (width > 1200 && name(1).length < 20) expect(box.bottom - box.top).toBeGreaterThan(48)
          }
        }
      }
    }
  })
})

describe('nothing tells the result early', () => {
  test('before the first finish all ducks look alike, and only fast ones have a flame', () => {
    for (const count of [3, 12, 35, 60]) {
      const players = named(count)
      const winners = players.slice(-3)
      const scene = duckRace.prepare(players, winners, 8)
      const first = finishes(scene, winners)[0]!
      for (const { text, at } of scene.beats) {
        if (at < first) expect(winners.some(({ name, shortName }) => text.includes(name) || text.includes(shortName))).toBe(false)
      }
      let flames = 0
      for (let time = 0; time < first; time += 0.23) {
        const { ducks, before, behind, home, river } = look(scene, time)
        expect(home).toEqual([])
        expect(numbersOf(ducks)).toEqual(numbersOf(players))
        // Nothing lies between two ducks, such as a ring.
        ducks.forEach(({ from }, i) => i > 0 && expect(from).toBe(ducks[i - 1]!.from + 7))
        const looks = ducks.map(({ parts, text, number }) => {
          // The eye is a circle, so its height is the size of the duck, however it is turned.
          const eye = parts[4]!.points
          const [high, wide] = [apart(eye[0]!, eye[3]!), apart(eye[0]!, eye[1]!)]
          return [
            high.toFixed(4), apart(text.points[0]!, text.points[3]!).toFixed(3), text.alpha,
            ...parts.map(({ kind, color, alpha, width }) =>
              `${kind} ${color === players[number - 1]!.color ? 'own color' : color} ${alpha} ${kind === 'stroke' ? (width / wide).toFixed(3) : ''}`),
          ].join()
        })
        expect(new Set(looks).size).toBe(1)
        expect(looks[0]).toContain('own color')

        // Behind each duck is the same wake.
        const wakes = before.filter(({ kind, alpha }) => kind === 'stroke' && alpha === 0.3)
        expect(wakes).toHaveLength(time > 0 ? count : 0)
        expect(new Set(wakes.map(({ width, box }) => `${width} ${(box.right - box.left).toFixed(3)}`)).size).toBeLessThan(2)

        // The faster a duck gets ahead, the longer its flame.
        const [earlier, later] = [time - 0.05, time + 0.05].map((at) => look(scene, at).ducks)
        const burning = before.flatMap(({ color, box }, i) => {
          if (color !== 'boost') return []
          // It is drawn after the wake of its duck.
          const number = before.slice(0, i).filter((one) => wakes.includes(one)).length
          return [{ number, long: box.right - box.left, pace: later![number - 1]!.at[0] - earlier![number - 1]!.at[0] }]
        })
        flames += burning.length
        burning.sort((a, b) => a.pace - b.pace)
        for (let i = 1; i < burning.length; i++) expect(burning[i]!.long).toBeGreaterThan(burning[i - 1]!.long - 2)

        // After the ducks come their names, for a small class, and at most one speech bubble.
        const names = behind.filter(({ kind, text }) => kind === 'text' && /x$/.test(text))
        expect(names.map(({ text }) => text)).toEqual(count > 12 ? [] : players.map(({ name }) => name.split(' ').at(-1)))
        expect(new Set(names.map(({ box }) => (box.bottom - box.top).toFixed(3))).size).toBeLessThan(2)
        expect(behind.length - names.length).toBeLessThanOrEqual(2)
        expect(river.filter(({ color }) => color === 'message').length).toBeLessThanOrEqual(1)
      }
      expect(flames).toBeGreaterThan(0)
    }
  })

  test('the picture is the same for other winners, apart from who swims where', () => {
    const players = named(35)
    const races = [0, 20].map((first) => {
      startWith(5)
      const winners = players.slice(first, first + 2)
      const scene = duckRace.prepare(players, winners, 8)
      return { scene, winners, end: finishes(scene, winners)[0]! }
    })
    const [one, other] = races as [(typeof races)[0], (typeof races)[0]]
    expect(one.end).toBe(other.end)
    for (const time of [2, 3, 4, 5, one.end - 0.1]) {
      // From left to right, because the students have other lanes.
      const places = [one, other].map(({ scene }) => look(scene, time).ducks.map(({ at }) => at[0]).sort((a, b) => a - b))
      // A duck rolls a little, each in its own way.
      places[0]!.forEach((x, i) => expect(Math.abs(x - places[1]![i]!)).toBeLessThan(1.5))
    }
    // The same moments, sounds and texts.
    const heard = ({ scene }: typeof one) => scene.cues
    expect(heard(one)).toEqual(heard(other))
    const told = ({ scene, end }: typeof one) => scene.beats.filter(({ at }) => at < end)
    expect(told(one)).toEqual(told(other))
  })

  test('until the last sprint those who will win are in no way special', () => {
    const rounds = 1500
    let [ahead, held, all] = [0, 0, 0]
    for (let round = 0; round < rounds; round++) {
      const race = planRace(12, 1, 8)
      const time = 2 + (round % 20) * 0.1
      const places = race.ways.map((way) => placeAt(way, 0.2, time))
      ahead += places[0]! - places.reduce((a, b) => a + b) / 12
      for (const { swimmer } of race.hurdles) [held, all] = [held + (swimmer === 0 ? 1 : 0), all + 1]
    }
    expect(Math.abs(ahead / rounds)).toBeLessThan(0.02)
    expect(held / all).toBeGreaterThan(0.05)
    expect(held / all).toBeLessThan(0.12) // 1 of 12 is 0.083
  })

  test.each([[2, 1], [3, 1], [3, 3], [12, 1], [35, 1], [60, 3]])('with %i students and %i picked the order stays open until a second before the finish', (count, picks) => {
    const rounds = 400
    const leads = [3, 2, 1].map((before) => {
      let wins = 0
      for (let round = 0; round < rounds; round++) {
        const race = planRace(count, picks, [8, 15, 20][round % 3]!)
        const places = race.ways.map((way) => placeAt(way, 0.2, race.first - before))
        if (places[0] === Math.max(...places)) wins++
      }
      return wins / rounds
    })
    // Whoever is in front wins no more often than chance among those who can still reach the finish.
    for (const share of leads) expect(share).toBeLessThan(1 / Math.min(count, picks + 3) + 0.1)
  })

  test('the duck with the speech bubble of the flame wins at times, and mostly does not', () => {
    let wins = 0
    for (let round = 0; round < 400; round++) if (planRace(35, 1, 8).back === 0) wins++
    expect(wins / 400).toBeGreaterThan(0.1)
    expect(wins / 400).toBeLessThan(0.45)
  })

  test('a speech bubble is at the duck that is held or comes from furthest behind, whoever it is', () => {
    const texts = new Set<string>()
    for (const [count, picks] of [[2, 1], [3, 3], [12, 2], [35, 1]] as const) {
      for (let seed = 1; seed <= 6; seed++) {
        const { race, order, scene } = planned(count, named(count).slice(-picks), 8, seed)
        const cries = [
          ...race.hurdles.filter(({ swimmer }) => swimmer >= 0).map(({ at, swimmer, rock }) => ({ at, swimmer, text: rock ? 'Cốp! Ui da!' : 'Chóng mặt quá!' })),
          { at: race.boost, swimmer: race.back, text: 'Vọt lên nào!' },
        ]
        for (let time = 0.01; time < race.first; time += 0.13) {
          const wanted = cries.filter(({ at }) => at <= time && time < at + 0.8).at(-1)
          const { behind } = look(scene, time)
          const box = behind.find(({ color }) => color === 'message')
          const text = behind.find(({ color }) => color === 'on-message')
          expect(text?.text).toBe(wanted?.text)
          if (!wanted) continue
          texts.add(wanted.text)
          const duck = look(scene, wanted.at + 0.4).ducks[order[wanted.swimmer]!.number - 1]!
          expect(box!.box.left, `${wanted.text} of ${count}`).toBeLessThan(duck.at[0])
          expect(box!.box.right).toBeGreaterThan(duck.at[0])
          // In the middle above its duck, unless the edge of the picture is there.
          if (box!.box.left > 5) expect(Math.abs(middle(box!)[0] - duck.at[0])).toBeLessThan(8)
          expect(Math.abs(box!.box.bottom - duck.at[1])).toBeLessThan(lengthOf(duck) * 1.2 + 10)
        }
      }
    }
    expect(texts.size).toBe(3)
  })

  test('sounds belong to the start, each held duck and the flames, and there are no others', () => {
    for (const [count, seconds] of [[3, 8], [35, 8], [35, 20]] as const) {
      const { race, scene } = planned(count, named(count).slice(1, 2), seconds, 3)
      const held = race.hurdles.filter(({ swimmer }) => swimmer >= 0)
      const byTime = (a: { at: number }, b: { at: number }) => a.at - b.at
      expect(scene.cues!.filter(({ sound }) => sound).sort(byTime)).toEqual([
        { at: 0.1, sound: 'quack' },
        ...held.map(({ at, rock }) => ({ at, sound: rock ? 'bump' : 'quack' })),
        { at: race.boost, sound: 'quack' },
      ].sort(byTime))
      expect(held.length).toBeGreaterThan(0)
    }
  })
})

describe('the race', () => {
  test('a turn takes as long as the setting, and with 8 seconds one more for each further student', () => {
    const players = named(12)
    for (const [picks, seconds, length] of [[1, 8, 8], [2, 8, 9], [3, 8, 10], [1, 15, 15], [3, 15, 15], [1, 20, 20], [3, 20, 20]] as const) {
      const scene = duckRace.prepare(players, players.slice(0, picks), seconds)
      expect(scene.seconds).toBeCloseTo(length, 9)
      expect(scene.seconds - scene.beats.at(-1)!.at).toBeCloseTo(1.2, 9)
    }
  })

  test('no duck swims backwards or leaves the river', () => {
    for (const count of [1, 3, 12, 35, 60]) {
      const players = named(count)
      for (let round = 0; round < 3; round++) {
        const scene = duckRace.prepare(players, players.slice(0, 1), [8, 15, 20][round]!)
        const end = finishes(scene, players.slice(0, 1))[0]!
        for (let time = 0; time < end; time += 0.17) {
          for (const { at, text } of look(scene, time).ducks) {
            const half = (text.box.bottom - text.box.top) * 1.4 // of the length of a duck
            expect(at[0] - half).toBeGreaterThan(-2)
            expect(at[0] + half).toBeLessThan(LARGE[0])
            expect(at[1]).toBeGreaterThan(LARGE[1] * 0.13)
            expect(at[1]).toBeLessThan(LARGE[1])
          }
        }
      }
      for (let round = 0; round < 15; round++) {
        const race = planRace(count, 1, [8, 15, 20][round % 3]!)
        for (const [i, way] of race.ways.entries()) {
          const along = (time: number) => placeAt(way, 0.44 * ((i % 5) / 4), time) + flowAt(race, time)
          for (let time = 0.1; time <= race.last; time += 0.1) expect(along(time) - along(time - 0.1)).toBeGreaterThan(-0.003)
        }
      }
    }
  })

  test('there are rocks and whirlpools, a rock stops a duck, and the others swim around it', () => {
    /** 1 for each duck on a rock, in small classes and in a large one. */
    const passing: number[][] = [[], []]
    for (const count of [1, 3, 12, 35]) {
      const players = named(count)
      for (const seconds of [8, 15, 20]) {
        startWith(count + seconds)
        const race = planRace(count, 1, seconds)
        startWith(count + seconds)
        const scene = duckRace.prepare(players, players.slice(0, 1), seconds)
        expect(new Set(race.hurdles.map(({ rock }) => rock)).size).toBe(2)
        const stops = race.hurdles.filter(({ swimmer }) => swimmer >= 0)
        expect(stops.length).toBeGreaterThan(0)
        for (const { at, swimmer } of stops) {
          const way = (time: number) => placeAt(race.ways[swimmer]!, 0.2, time) + flowAt(race, time)
          // In the middle of the hold it hardly moves on the water.
          expect((way(at + 0.55) - way(at + 0.45)) / 0.1).toBeLessThan(0.05)
        }
        for (let time = 0.5; time < race.first; time += 0.1) {
          const { ducks, before } = look(scene, time)
          for (const rock of before.filter(({ color }) => color === 'rock')) {
            const [x, y] = middle(rock)
            const radius = (rock.box.right - rock.box.left) / 2
            for (const { at } of ducks) {
              if (Math.abs(at[0] - x) > radius) continue
              passing[count > 12 ? 1 : 0]!.push(apart(at, [x, y]) > radius * 0.7 ? 0 : 1)
            }
          }
        }
      }
    }
    const share = passing.map((list) => list.reduce((a, b) => a + b, 0) / list.length)
    // A whirlpool beside the rock can leave too little room, mostly in a crowd.
    expect(share[0]).toBeLessThan(0.02)
    expect(share[1]).toBeLessThan(0.1)
  })

  test('a rock is at the beak of the duck it stops, and a whirlpool under the duck it turns around', () => {
    const seen = { rock: 0, whirlpool: 0 }
    for (const count of [1, 3, 12, 35]) {
      for (let seed = 1; seed <= 4; seed++) {
        const { race, order, scene } = planned(count, named(count).slice(0, 1), 15, seed)
        for (const { at, rock, swimmer } of race.hurdles) {
          if (swimmer < 0) continue
          const { ducks, before } = look(scene, at)
          const duck = ducks[order[swimmer]!.number - 1]!
          const long = lengthOf(duck)
          const arms = before.filter(({ kind, alpha }) => kind === 'stroke' && alpha === 0.27)
          const places = rock
            ? before.filter(({ color }) => color === 'rock').map((one) => [one.box.left - beakOf(duck), middle(one)[1] - duck.at[1]])
            // Three arms around one middle.
            : arms.flatMap((_, i) => (i % 3 ? [] : [[0, 1].map((axis) => arms.slice(i, i + 3).reduce((sum, arm) => sum + arm.points[0]![axis]!, 0) / 3 - duck.at[axis]!)]))
          // Up or down there is more room, because the duck can be on its way around another one.
          const met = places.some(([x, y]) => Math.abs(x!) < long * 0.4 && Math.abs(y!) < long * 1.3)
          expect(met, `${rock ? 'rock' : 'whirlpool'} of ${count} at ${places.map(([x, y]) => [x! / long, y! / long])}`).toBe(true)
          seen[rock ? 'rock' : 'whirlpool']++

          // How far the eye is before the middle, while the duck is held.
          const eyes = Array.from({ length: 21 }, (_, i) => {
            const now = look(scene, at + (i / 20) * HELD).ducks[duck.number - 1]!
            return (middle(now.parts[4]!)[0] - now.at[0]) / long
          })
          if (rock) expect(Math.min(...eyes)).toBeGreaterThan(0.1)
          else expect(Math.min(...eyes)).toBeLessThan(-0.15)
        }
      }
    }
    expect(Math.min(seen.rock, seen.whirlpool)).toBeGreaterThan(20)
  })

  test('the finish line is where the drawn ducks are when they finish', () => {
    for (const size of [LARGE, [320, 430], [1384, 890]] as const) {
      const winners = named(12).slice(4, 7)
      const { race, scene } = planned(12, winners, 8, 2)
      winners.forEach(({ number }, i) => {
        // Just before it, because then the duck is still one of those on the river.
        const { before, ducks } = look(scene, race.first + i * GAP - 0.001, size)
        const lines = before.filter(({ color, box }) => color === 'on-board' && box.right - box.left < 3 && box.bottom - box.top > size[1] / 2)
        expect(lines).toHaveLength(1)
        const duck = ducks.find((one) => one.number === number)!
        expect(Math.abs(middle(lines[0]!)[0] - beakOf(duck))).toBeLessThan(lengthOf(duck) * 0.1)
      })
    }
  })

  test('at the moment of the flames at least one duck has one, in every class', () => {
    for (let round = 0; round < 60; round++) {
      const players = named([1, 2, 3, 12, 35, 60][round % 6]!)
      const scene = duckRace.prepare(players, players.slice(0, 1), [8, 15, 20][round % 3]!)
      const at = scene.beats.find(({ text }) => text.includes('Lửa xanh'))!.at
      const flames = look(scene, at).before.filter(({ color }) => color === 'boost')
      expect(Math.max(...flames.map(({ box }) => box.right - box.left))).toBeGreaterThan(20)
    }
  })

  test('without winners there is no race', () => {
    const scene = duckRace.prepare(named(60), [], 20)
    expect(scene.beats).toHaveLength(1)
    expect(Math.random).not.toHaveBeenCalled()
  })
})

describe('what the class can follow', () => {
  test('before the start every student is a duck with a number, and no duck covers the number of another', () => {
    for (const [width, height] of [LARGE, [1904, 910], [320, 430], [310, 180], [390, 640]] as const) {
      for (const count of [1, 2, 3, 12, 35, 60]) {
        const players = named(count)
        const { ducks, river } = look(duckRace.prepare(players, [], 8), 0, [width, height])
        expect(numbersOf(ducks)).toEqual(numbersOf(players))
        for (const { text, from } of ducks) {
          for (const other of river.slice(from + 7)) {
            if (other.color === 'on-board') continue // a name
            // The box of a body is larger than the body, so the middle of the number is what counts.
            const [x, y] = middle(text)
            expect(overlap(other.box, { left: x - 1, right: x + 1, top: y - 1, bottom: y + 1 }), `${text.text} of ${count} at ${width}`).toBe(false)
          }
        }
      }
    }
  })

  test('the list has the three ducks that are in front, with their names, and stands still for 0.4 seconds', () => {
    const players = named(35)
    const scene = duckRace.prepare(players, players.slice(0, 1), 15)
    expect(inList(scene, 0)).toEqual([])
    const end = finishes(scene, players.slice(0, 1))[0]!
    for (let i = 1; i * 0.4 < end - 0.4; i++) {
      const time = i * 0.4 + 1e-6
      const { ducks, list, drawn } = look(scene, time)
      const front = inList(scene, time)
      const places = ducks.map(({ at }) => at[0]).sort((a, b) => b - a)
      expect(new Set(front).size).toBe(3)
      // A duck rolls a little, so two that are side by side can change places here.
      front.forEach((number, rank) => expect(Math.abs(ducks[number - 1]!.at[0] - places[rank]!)).toBeLessThan(3))
      expect(list.filter(({ text }) => /x$/.test(text)).map(({ text }) => text)).toEqual(front.map((number) => players[number - 1]!.shortName))
      // Behind each number is the color of the student.
      expect(list.filter(isNumber).map((one) => drawn[drawn.indexOf(one) - 1]!.color)).toEqual(front.map((number) => players[number - 1]!.color))
      expect(inList(scene, time + 0.38)).toEqual(front)
    }
  })

  test('names are fainter on ducks that move fast, clear on slow ones, and always clear in still pictures', () => {
    const players = named(4)
    const scene = duckRace.prepare(players, players.slice(0, 1), 15)
    const names = (time: number) => look(scene, time).behind.filter(({ text }) => /x$/.test(text))
    for (const { at } of scene.beats) for (const { alpha } of names(at)) expect(alpha).toBe(1)
    let [clear, faint] = [0, 0]
    for (let time = 0.503; time < 12; time += 0.05) {
      const [earlier, now, later] = [time - 0.05, time, time + 0.05].map((at) => look(scene, at))
      names(time).forEach(({ alpha, text }, i) => {
        const letters = Math.abs(later!.ducks[i]!.at[0] - earlier!.ducks[i]!.at[0]) / 0.1 / ((now!.behind[i]!.box.bottom - now!.behind[i]!.box.top) * 0.6)
        if (letters > 5) expect(alpha, text).toBeLessThan(0.4)
        if (letters < 1.4) expect(alpha, text).toBeGreaterThan(0.9)
        if (Number(alpha) < 0.4) faint++
        if (alpha === 1) clear++
      })
    }
    expect(faint).toBeGreaterThan(20)
    expect(clear).toBeGreaterThan(100)
  })

  test('a name is never much wider than its duck, however large or wide the letters are', () => {
    const players = somePlayers(4, (i) => ['Trần An', 'Trần Phương', 'Trần Nghiêng', `Trần ${'W'.repeat(40)}`][i]!)
    const scene = duckRace.prepare(players, players.slice(0, 1), 8)
    for (const textScale of [1, 1.25, 1.5]) {
      for (let time = 0; time < 6; time += 0.5) {
        const { behind, ducks } = look(scene, time, LARGE, textScale)
        const names = behind.slice(0, 4).map(({ box }) => box)
        expect(behind.slice(0, 4).map(({ text }) => text)).toEqual(players.map(({ name }) => name.split(' ')[1]))
        for (const { left, right } of names) expect(right - left).toBeLessThan(lengthOf(ducks[0]!) * 0.801)
        // Usual names have their full height at 100%.
        if (textScale === 1) expect(names[1]!.bottom - names[1]!.top).toBeCloseTo(lengthOf(ducks[0]!) * 0.2, 5)
      }
    }
  })

  test('the story passes start, hurdles, sprint, flames and finish, and each still picture is another one', () => {
    const players = named(35)
    for (const seconds of [8, 15, 20]) {
      const scene = duckRace.prepare(players, players.slice(0, 3), seconds)
      expect(scene.beats.map(({ text }) => text).join(' ')).toMatch(/xuất phát.*Đá ngầm và xoáy nước.*Khúc sông cuối.*Lửa xanh.*Về nhất.*Về nhì.*Về ba/)
      const times = scene.beats.map(({ at }) => at)
      for (let i = 1; i < times.length; i++) expect(times[i]! - times[i - 1]!).toBeGreaterThan(1)
      expect(new Set(times.map((at) => look(scene, at).log.join())).size).toBe(times.length)
    }
  })

  test('each finish lights up and shakes at the moment a duck crosses the line', () => {
    const players = named(35)
    for (const picks of [1, 2, 3]) {
      const winners = players.slice(4, 4 + picks)
      const scene = duckRace.prepare(players, winners, 8)
      const strong = scene.cues!.filter(({ flash }) => flash)
      expect(strong).toHaveLength(picks)
      finishes(scene, winners).forEach((at, i) => {
        expect(strong[i]!.at).toBeCloseTo(at, 9)
        expect(strong[i]!.shake).toBeGreaterThan(0.5)
      })
      const heard = scene.cues!.filter(({ sound }) => sound).map(({ at }) => at)
      for (let i = 1; i < heard.length; i++) expect(heard[i]! - heard[i - 1]!).toBeGreaterThan(0.39)
    }
  })
})
