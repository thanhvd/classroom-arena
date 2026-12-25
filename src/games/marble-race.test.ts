import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { Player, Scene } from '../games'
import { courseFor, FRAME, LIMIT, marbleRace, OPENING, runRace, startPlace, WIDTH, type Course, type Race } from './marble-race'
import { recorder, seededRandom, somePlayers, type Drawn } from './recorder'

// The same races on every computer. Each test begins with its own seed.
const startWith = (seed: number) => vi.spyOn(Math, 'random').mockImplementation(seededRandom(seed))
beforeEach(() => void startWith(1))
afterEach(() => vi.restoreAllMocks())

const named = (count: number) => somePlayers(count, (i) => `Trần Em ${String.fromCharCode(65 + (i % 26))}${i}x`)
const LARGE = [1264, 566] as const // the picture at 1280 x 720 px

function look(scene: Scene, time: number, [width, height]: readonly [number, number] = LARGE, textScale = 1) {
  const { view, texts, log, drawn } = recorder(width, height, textScale)
  scene.draw(view, time)
  const written = texts.map(({ text, size, alpha, at, corners }) => ({ text, size, alpha, x: at(0, 0)[0], y: at(0, 0)[1], corners }))
  return { texts: written, log, drawn }
}

/** The numbers on the course and its board, without those of the list. */
const onCourse = (scene: Scene, time: number) =>
  look(scene, time).texts.filter(({ x, text }) => x < LARGE[0] * 0.8 && /^\d+$/.test(text))

const middle = ({ box }: Drawn) => [(box.left + box.right) / 2, (box.top + box.bottom) / 2] as const
const isDot = (one: Drawn) => one.kind === 'fill' && middle(one)[0] < LARGE[0] * 0.045 && /^student/.test(String(one.color))

/** Numbers of the students on the board below the finish, from its top, and the size of their names. */
function onBoard(scene: Scene, players: Player[], time: number, size: readonly [number, number] = LARGE, textScale = 1) {
  const { texts } = look(scene, time, size, textScale)
  // The board begins at 52% of the height; the list beside it is to the right of it.
  const names = texts.filter(({ x, y, text }) => y > size[1] * 0.54 && x < size[0] * 0.6 && players.some((one) => one.shortName === text))
  return names.sort((a, b) => a.y - b.y).map((name) => {
    // The number is in the marble to the left of the name.
    const number = texts.find((one) => /^\d+$/.test(one.text) && Math.abs(one.y - name.y) < one.size * 0.2 && one.x < name.x)
    expect(players[Number(number?.text) - 1]?.shortName).toBe(name.text)
    return { ...name, number: Number(number!.text) }
  })
}

/** The five names of the list on the right, from the top. */
const inList = (scene: Scene, time: number) =>
  look(scene, time).texts.filter(({ x, y, text }) => x > LARGE[0] * 0.8 && y > 60 && /^\d+$/.test(text)).map(({ text }) => Number(text))

const finishes = (scene: Scene, winners: Player[]) =>
  scene.beats.filter(({ text }) => winners.some(({ name }) => text.includes(name)))

describe('ends on the drawn students', () => {
  test.each([1, 2, 3, 12])('each of %i students can win', (count) => {
    const players = named(count)
    for (const winner of players) {
      const scene = marbleRace.prepare(players, [winner], 8)
      for (const time of [scene.beats.at(-1)!.at, scene.seconds]) {
        expect(onBoard(scene, players, time).map(({ number }) => number)).toEqual([winner.number])
      }
    }
  })

  test.each([[1, 35], [1, 60], [2, 2], [3, 3], [2, 12], [2, 35], [3, 35], [3, 60]])('%i of %i, in the order in which they were drawn', (size, count) => {
    const players = named(count)
    for (const seconds of [8, 15, 20]) {
      const winners = [...players].sort(() => Math.random() - 0.5).slice(0, size)
      const scene = marbleRace.prepare(players, winners, seconds)
      const numbers = winners.map(({ number }) => number)
      const beats = finishes(scene, winners)
      expect(beats).toHaveLength(size)
      beats.forEach(({ at, text }, i) => {
        expect(text).toContain(winners[i]!.name)
        expect(onBoard(scene, players, at).map(({ number }) => number)).toEqual(numbers.slice(0, i + 1))
      })
      expect(onBoard(scene, players, scene.seconds).map(({ number }) => number)).toEqual(numbers)
      // The list agrees with the board.
      expect(inList(scene, scene.seconds).slice(0, size)).toEqual(numbers)
    }
  })

  test('nothing is drawn over a name on the board while the next marbles arrive', () => {
    const players = named(35)
    for (const size of [LARGE, [320, 430], [310, 180]] as const) {
      for (let round = 0; round < 4; round++) {
        const winners = players.slice(round * 3, round * 3 + 3)
        const scene = marbleRace.prepare(players, winners, 8)
        let names = 0
        for (let time = finishes(scene, winners)[0]!.at; time < scene.seconds; time += 0.05) {
          const { drawn } = look(scene, time, size)
          drawn.forEach((name, i) => {
            if (name.kind !== 'text' || name.box.top < size[1] * 0.52 || !winners.some(({ shortName }) => shortName === name.text)) return
            names++
            for (const { box, kind, text } of drawn.slice(i + 1)) {
              const apart = box.left > name.box.right || box.right < name.box.left || box.top > name.box.bottom || box.bottom < name.box.top
              expect(apart, `${kind} ${text} over ${name.text} at ${time}`).toBe(true)
            }
          })
        }
        expect(names).toBeGreaterThan(50)
      }
    }
  })

  test('the names can be read from the back, and nothing covers them, in every size of the picture', () => {
    for (const name of [(i: number) => `Trần Em ${i}x`, (i: number) => `${'W'.repeat(60)}${i}`]) {
      const players = somePlayers(35, name)
      for (const picks of [1, 3]) {
        const winners = players.slice(4, 4 + picks)
        const scene = marbleRace.prepare(players, winners, 8)
        for (const [width, height, textScale] of [
          [1264, 566, 1], [1264, 566, 1.5], [1904, 910, 1], [320, 430, 1.25], [310, 180, 1.25], [310, 180, 1], [750, 850, 1], [400, 400, 1],
        ] as const) {
          const board = onBoard(scene, players, scene.seconds, [width, height], textScale)
          expect(board.map(({ number }) => number)).toEqual(winners.map(({ number }) => number))
          const { texts } = look(scene, scene.seconds, [width, height], textScale)
          for (const { corners: [from, , to], text } of board) {
            expect(from![0]).toBeGreaterThan(0)
            expect(to![1]).toBeLessThan(height)
            for (const other of texts) {
              if (/^\d+$/.test(other.text) || (other.text === text && other.y > height * 0.54)) continue
              const [start, , end] = other.corners
              const apart = start![0] > to![0] || end![0] < from![0] || start![1] > to![1] || end![1] < from![1]
              expect(apart, `${text} and ${other.text} at ${width} x ${height}`).toBe(true)
            }
          }
          if (width > 1200 && name(1).length < 20) for (const { size } of board) expect(size).toBeGreaterThan(48)
        }
      }
    }
  })
})

describe('nothing tells the result early', () => {
  test('before the first finish all marbles look alike and nobody is on the board', () => {
    for (const count of [3, 12, 35, 60]) {
      const players = named(count)
      const winners = players.slice(-3)
      const scene = marbleRace.prepare(players, winners, 8)
      const first = finishes(scene, winners)[0]!.at - 0.5 // a marble takes 0.45 s to the board
      for (const beat of scene.beats.filter(({ at }) => at < first)) {
        expect(winners.some(({ name, shortName }) => beat.text.includes(name) || beat.text.includes(shortName))).toBe(false)
      }
      for (let time = 0; time < first; time += 0.23) {
        const { drawn } = look(scene, time)
        expect(onBoard(scene, players, time)).toEqual([])
        // All that is drawn around the number of a marble or begins there: ball, ring and trail.
        // In the crowd the corner of the box around a circle, or the middle of a trail, can be at another marble by chance.
        const anchors = (one: Drawn) => (one.points.length === 4 ? [middle(one)] : one.points.length === 3 ? [one.points[0]!] : [middle(one), one.points[0]!])
        const looks = onCourse(scene, time).map(({ x, y, size, text }) => {
          const own = players[Number(text) - 1]!.color
          return `${size} ` + drawn
            .filter((one) => one.kind !== 'text' && anchors(one).some(([ax, ay]) => Math.hypot(ax - x, ay - y) < size * 0.1))
            .map((one) => {
              // A trail is as long as the marble is fast, so only its width counts.
              const wide = one.points.length === 4 ? (one.box.right - one.box.left).toFixed(3) : 'trail'
              return `${one.kind} ${wide} ${one.width.toFixed(3)} ${one.color === own ? 'own color' : one.color}`
            })
        })
        expect(looks.length).toBeGreaterThan(0)
        if (time === 0) expect(looks[0]).toMatch(/fill .* own color,stroke .* on-student$/)
        if (time > 1.7) expect(looks[0]).toMatch(/stroke trail .* own color/)
        const dots = drawn.filter(isDot)
        expect(dots.map(({ color }) => color)).toEqual(players.map(({ color }) => color))
        expect(new Set(dots.map(({ box }) => (box.right - box.left).toFixed(3))).size).toBe(1)
        // Two marbles can be in one place while they change places, and while they jump out of the tray.
        const places = onCourse(scene, time)
        const alone = looks.filter((_, i) => places.every(({ x, y, size }, j) => i === j || Math.hypot(x - places[i]!.x, y - places[i]!.y) > size * 0.2))
        if (time > 1.1 || time === 0) expect(new Set(time < 2.1 ? alone : looks).size).toBe(1)
      }
    }
  })

  test('the picture is the same for other winners, apart from who is which marble', () => {
    const players = named(35)
    const pictures = [0, 20].map((first) => {
      startWith(5)
      const scene = marbleRace.prepare(players, players.slice(first, first + 2), 8)
      const end = finishes(scene, players.slice(first, first + 2))[0]!.at - 0.5
      return [2, 4, end].map((time) =>
        look(scene, time).log.filter((line) => line.startsWith('arc')).map((line) => line.replace(/\d+\.\d+/g, (n) => Number(n).toFixed(2))).sort(),
      )
    })
    expect(pictures[0]).toEqual(pictures[1])
  })

  // Shares of the old races, in which the crowd rolled down as it stood, are in brackets.
  test('the place above the gate says little about who will be first, second or third', () => {
    vi.restoreAllMocks() // A spy would remember millions of calls.
    const { random } = Math
    Math.random = seededRandom(1)
    /** Where the first three of many races began: how often in one of these places, for each of the three. */
    const races = (count: number, rounds: number) => {
      const starts = Array.from({ length: count }, (_, i) => startPlace(i, count))
      const seen = Array.from({ length: rounds }, () => {
        const { order, places } = runRace(courseFor(8), count, 3, 0)
        return order.map((i) => starts.findIndex(([x, y]) => Math.hypot(x - places[i * 2]!, y - places[i * 2 + 1]!) < 0.01))
      })
      expect(seen.flat()).not.toContain(-1)
      return (isIn: (place: number) => boolean) => [0, 1, 2].map((rank) => seen.filter((places) => isIn(places[rank]!)).length / rounds)
    }
    const left = (count: number) => (place: number) => startPlace(place, count)[0] < WIDTH / 2 - 0.01
    const [twelve, many, most] = [races(12, 300), races(35, 240), races(60, 200)]

    expect(Math.min(...twelve(left(12)))).toBeGreaterThan(0.4) // [0.30]
    expect(Math.max(...twelve(left(12)))).toBeLessThan(0.6)
    for (let place = 0; place < 12; place++) expect(Math.max(...twelve((one) => one === place)), `${place}`).toBeLessThan(0.15) // [0.19]
    // The outer places of the first two rows. A fair share is 11% of 35, and 7% of 60.
    const outer = (place: number) => [0, 14, 15, 29].includes(place)
    expect(Math.max(...many(outer))).toBeLessThan(0.23) // [0.3]
    expect(Math.min(...many((place) => place >= 30))).toBeGreaterThan(0.06) // [0.01], fair 0.14
    expect(Math.max(...most(outer))).toBeLessThan(0.18) // [0.4]
    expect(Math.max(...most((place) => place < 30))).toBeLessThan(0.7) // [0.88]
    for (const share of [many, most]) {
      const count = share === many ? 35 : 60
      const middle = count === 35 ? share((place) => startPlace(place, 35)[0] === WIDTH / 2).map((one) => one / 2) : [0, 0, 0]
      share(left(count)).forEach((one, rank) => expect(Math.abs(one + middle[rank]! - 0.5)).toBeLessThan(0.12)) // [0.26]
    }
    Math.random = random
  })

  test('a marble that comes first in the simulation has no fixed place', () => {
    const first = Array.from({ length: 12 }, () => runRace(courseFor(8), 12, 1, 0).places[0])
    expect(new Set(first).size).toBeGreaterThan(4)
  })

  test('ticks are hits of whoever is in front', () => {
    const players = named(35)
    let [ticks, ofOthers] = [0, 0]
    for (let round = 0; round < 5; round++) {
      const winner = players[round]!
      const scene = marbleRace.prepare(players, [winner], 15)
      const finish = scene.beats.at(-1)!.at - 0.45
      const heard = scene.cues!.filter(({ sound, at }) => sound === 'tick' && at < finish)
      expect(heard.length).toBeGreaterThan(5)
      for (const { at } of heard) {
        const first = onCourse(scene, at).sort((a, b) => b.y - a.y)[0]!
        const radius = first.size / 1.1
        // The distance to the nearest piece, which is a disc or a bar.
        const near = look(scene, at).drawn.filter(({ color }) => color === 'board-frame').map((one) => {
          const [ends, thick] = one.points.length === 2 ? [one.points, one.width / 2] : [[middle(one), middle(one)], (one.box.right - one.box.left) / 2]
          const [[ax, ay], [bx, by]] = ends as [[number, number], [number, number]]
          const long = (bx - ax) ** 2 + (by - ay) ** 2
          const along = long ? Math.min(Math.max(((first.x - ax) * (bx - ax) + (first.y - ay) * (by - ay)) / long, 0), 1) : 0
          return Math.hypot(first.x - ax - along * (bx - ax), first.y - ay - along * (by - ay)) - thick
        })
        expect(Math.min(...near), `${first.text} at ${at}`).toBeLessThan(radius * 1.6)
        ticks++
        if (Number(first.text) !== winner.number) ofOthers++
      }
    }
    expect(ofOthers / ticks).toBeGreaterThan(0.4)
  })

  test('the order changes until shortly before the finish, and nobody runs far ahead', () => {
    const players = named(35)
    for (const seconds of [8, 15, 20]) {
      let early = 0
      let changes = 0
      const rounds = 10
      for (let round = 0; round < rounds; round++) {
        const winner = players[round]!
        const scene = marbleRace.prepare(players, [winner], seconds)
        const finish = scene.beats.at(-1)!.at - 0.45
        if (inList(scene, finish - 3)[0] === winner.number) early++
        const leaders = Array.from({ length: Math.floor((finish - 1.5) / 0.8) }, (_, i) => inList(scene, 1.5 + i * 0.8)[0])
        changes += leaders.filter((one, i) => i > 0 && one !== leaders[i - 1]).length
      }
      expect(early / rounds).toBeLessThan(0.7)
      expect(changes / rounds).toBeGreaterThan(1.5)
    }
    // How often the leader is more than 6 marbles ahead of the fifth: about 1%, and 34% without the rule for leaders.
    let [ahead, frames] = [0, 0]
    for (let round = 0; round < 6; round++) {
      const race = runRace(courseFor(20), 35, 1, 0)
      for (let frame = 60; frame < race.finished[0]!; frame += 3, frames++) {
        const depths = heights(race, 35, frame).sort((a, b) => b - a)
        if (depths[0]! - depths[4]! > 6) ahead++
      }
    }
    expect(ahead / frames).toBeLessThan(0.1)
  })
})

const heights = ({ places }: Race, count: number, frame: number) =>
  Array.from({ length: count }, (_, i) => places[(frame * count + i) * 2 + 1]!)

/** How far the place is from the middle line of the piece, and on which side of it, at this moment. */
function distance(piece: Course['pieces'][number], x: number, y: number, time: number) {
  const angle = piece.angle + piece.spin * time
  const [ax, ay] = [Math.cos(angle), Math.sin(angle)]
  const [dx, dy] = [x - piece.x, y - piece.y]
  const along = dx * ax + dy * ay
  const nearest = Math.min(Math.max(along, -piece.half), piece.half)
  return { apart: Math.hypot(dx - nearest * ax, dy - nearest * ay), side: Math.sign(dy * ax - dx * ay), beside: Math.abs(along) < piece.half }
}

describe('the race', () => {
  test.each([[1, 30], [2, 30], [3, 30], [35, 6], [60, 3]])('with %i marbles none gets stuck, leaves the course or passes a wall (%i races)', (count, races) => {
    for (let round = 0; round < races; round++) {
      const course = courseFor([8, 15, 20][round % 3]!)
      // After the first one the finish stays closed, so all others come to rest above it.
      const race = runRace(course, count, 1, 20)
      expect(race.finished).toHaveLength(1)
      const at = (frame: number, i: number) => [race.places[(frame * count + i) * 2]!, race.places[(frame * count + i) * 2 + 1]!] as const
      const last = Math.min(race.frames, Math.floor(LIMIT / FRAME)) - 1 // later nothing is solid
      let [closest, longest, crossings] = [Infinity, 0, 0]
      for (let i = 0; i < count; i++) {
        let [stayX, stayY, since] = [...at(0, i), 0]
        for (let frame = 0; frame <= last; frame++) {
          const time = frame * FRAME
          const [x, y] = at(frame, i)
          if (!(x >= 0.499 && x <= WIDTH - 0.499 && y >= startPlace(count - 1, count)[1] - 1.08 && y <= course.finish + 0.2)) throw new Error(`left the course at ${x}, ${y}`)
          if (y > course.finish - 0.4 && Math.abs(x - WIDTH / 2) > OPENING - 0.6) throw new Error(`beside the opening at ${x}, ${y}`)
          if (Math.hypot(x - stayX, y - stayY) > 1.5) [stayX, stayY, since] = [x, y, time]
          else if (y < course.bumpers - 3) longest = Math.max(longest, time - since)
          const [lastX, lastY] = at(Math.max(frame - 1, 0), i)
          for (const piece of course.pieces) {
            if (Math.abs(piece.y - y) > piece.half + 1) continue
            const now = distance(piece, x, y, time)
            closest = Math.min(closest, now.apart - piece.radius)
            const before = distance(piece, lastX, lastY, Math.max(time - FRAME, 0))
            if (now.beside && before.beside && now.side !== before.side) crossings++
          }
        }
        expect(at(last, i)[1]).toBeGreaterThan(course.bumpers - 3) // 59 fill it to the top
      }
      expect(crossings).toBe(0)
      expect(closest).toBeGreaterThan(0.4) // the radius is 0.5; a crowd can press a little
      expect(longest).toBeLessThan(count > 12 ? 9 : 5) // in a crowd some wait in a queue
    }
  })

  test('it ends even on a course that is blocked', () => {
    const course = courseFor(8)
    course.pieces.push({ kind: 'bar', x: WIDTH / 2, y: 5, half: WIDTH / 2, angle: 0, spin: 0, radius: 0.4 })
    const { finished, order, frames } = runRace(course, 5, 3, 1)
    expect(new Set(order).size).toBe(3)
    expect(finished[0]! * FRAME).toBeGreaterThan(45)
    expect(frames * FRAME).toBeLessThan(65)
  })

  test('a turn takes about as long as the setting, and at most 3 seconds longer', () => {
    for (const count of [1, 2, 3, 12, 35]) {
      const players = named(count)
      for (const seconds of [8, 15, 20]) {
        for (let round = 0; round < 6; round++) {
          const size = Math.min((round % 3) + 1, count)
          const scene = marbleRace.prepare(players, players.slice(0, size), seconds)
          expect(scene.seconds).toBeGreaterThan(seconds - 1)
          expect(scene.seconds).toBeLessThan(seconds + 3.01)
          // It ends soon after the last of them has finished.
          expect(scene.seconds - scene.beats.at(-1)!.at).toBeCloseTo(1.2, 1)
        }
      }
    }
  })

  test('without winners there is no race', () => {
    const scene = marbleRace.prepare(named(60), [], 20)
    expect(scene.beats).toHaveLength(1)
    expect(Math.random).toHaveBeenCalledTimes(courseShuffles)
  })
})
/** Random numbers that a course takes: four for the order of its parts, one for the way its windmills turn. */
const courseShuffles = 5

describe('what the class can follow', () => {
  test('every student is a marble with a number, before and after the marbles have changed places', () => {
    for (const count of [1, 3, 12, 35, 60]) {
      const players = named(count)
      const scene = marbleRace.prepare(players, players.slice(0, 1), 8)
      for (const time of [0, 1.1]) {
        const marbles = onCourse(scene, time)
        expect(marbles.map(({ text }) => Number(text)).sort((a, b) => a - b)).toEqual(players.map(({ number }) => number))
        if (count > 12) continue
        // The given name is above its marble.
        for (const { x, y, text } of marbles) {
          const given = players[Number(text) - 1]!.name.split(' ').at(-1)
          const label = look(scene, time).texts.find((one) => one.text === given)!
          expect(Math.hypot(label.x - x, (label.y - y) / 2)).toBeLessThan(label.size)
        }
      }
    }
  })

  test('the list has the five marbles that are lowest in the picture', () => {
    const players = named(35)
    const scene = marbleRace.prepare(players, players.slice(0, 1), 15)
    for (let i = 4; i * 0.4 < scene.beats.at(-1)!.at - 0.5; i++) {
      const time = i * 0.4 + 1e-6
      const lowest = onCourse(scene, time).sort((a, b) => b.y - a.y).slice(0, 5).map(({ text }) => Number(text))
      const listed = inList(scene, time)
      expect(listed.slice(0, lowest.length)).toEqual(lowest)
      const names = look(scene, time).texts.filter(({ x, y, text }) => x > LARGE[0] * 0.8 && y > 60 && /\D/.test(text))
      expect(names.map(({ text }) => text)).toEqual(listed.map((number) => players[number - 1]!.shortName))
    }
  })

  test('numbers are faint in the rushing crowd, mostly clear on the leader, and always clear in still pictures', () => {
    for (const count of [3, 35, 60]) {
      const players = named(count)
      const scene = marbleRace.prepare(players, players.slice(0, 1), 8)
      const numbers = (time: number) => onCourse(scene, time)
      for (const { at } of scene.beats) for (const { alpha } of numbers(at)) expect(alpha).toBe(1)
      let [leaders, moments] = [0, 0]
      for (let time = 1.503; time < scene.beats.at(-1)!.at - 0.5; time += 0.11) {
        moments++
        const first = numbers(time).sort((a, b) => b.y - a.y)[0]
        if (first && first.alpha > 0.4) leaders++
      }
      expect(leaders / moments, `${count}`).toBeGreaterThan(0.5)
    }
    // In the crowd at the start, where they would flash.
    const all = named(60)
    const crowd = marbleRace.prepare(all, all.slice(0, 1), 8)
    const alphas = onCourse(crowd, 0.55).map(({ alpha }) => alpha)
    expect(Math.max(...alphas)).toBeLessThan(0.2)
  })

  test('the map has a dot for each student and shows how far each has come', () => {
    const players = named(12)
    const scene = marbleRace.prepare(players, players.slice(0, 1), 8)
    const dots = (time: number) => look(scene, time).drawn.filter(isDot).map((one) => middle(one)[1])
    const [start, end] = [dots(0), dots(scene.seconds)]
    expect(start).toHaveLength(12)
    expect(new Set(start).size).toBe(1)
    expect(Math.min(...end)).toBeGreaterThan(start[0]!)
    expect(Math.max(...end)).toBeGreaterThan(LARGE[1] * 0.85)
  })

  test('the story passes windmill, bumpers and finish in this order, and each still picture is another one', () => {
    const players = named(35)
    for (const seconds of [8, 15, 20]) {
      const scene = marbleRace.prepare(players, players.slice(0, 3), seconds)
      const texts = scene.beats.map(({ text }) => text).join(' ')
      expect(texts).toMatch(/Cổng mở.*Cối xay gió.*nảy đỏ.*Về nhất.*Về nhì.*Về ba/)
      const pictures = scene.beats.map(({ at }) => look(scene, at).log.join())
      expect(new Set(pictures).size).toBe(scene.beats.length)
    }
  })

  test('bumpers can be heard, and each finish lights up at the moment a marble crosses the line', () => {
    const players = named(35)
    const scene = marbleRace.prepare(players, players.slice(0, 1), 15)
    const cues = scene.cues!
    const start = scene.beats.find(({ urgent }) => urgent)!.at
    const bumps = cues.filter(({ sound }) => sound === 'bump')
    expect(bumps.length).toBeGreaterThan(0)
    for (const { at } of bumps) expect(at).toBeGreaterThan(start)
    const heard = cues.filter(({ sound }) => sound).map(({ at }) => at)
    for (let i = 1; i < heard.length; i++) expect(heard[i]! - heard[i - 1]!).toBeGreaterThan(0.099)
    const [flash, ...others] = cues.filter((cue) => cue.flash)
    expect(others).toEqual([])
    expect(scene.beats.at(-1)!.at - flash!.at).toBeCloseTo(0.45, 2)
  })

  test('with three winners each finish lights up and shakes, unless one did less than a second before', () => {
    const players = named(35)
    const lights = [0, 0, 0]
    for (let round = 0; round < 12; round++) {
      const winners = players.slice(round, round + 3)
      const scene = marbleRace.prepare(players, winners, [8, 15, 20][round % 3]!)
      const strong = scene.cues!.filter(({ flash }) => flash)
      let last = -Infinity
      const wanted = finishes(scene, winners).map(({ at }) => at - 0.45).filter((at, i) => {
        if (at < last + 1) return false
        last = at
        lights[i]!++
        return true
      })
      expect(strong).toHaveLength(wanted.length)
      strong.forEach(({ at, shake }, i) => {
        expect(at).toBeCloseTo(wanted[i]!, 5)
        expect(shake).toBeGreaterThan(0.5)
      })
    }
    expect(lights[0]).toBe(12)
    // Both others were lit at times, so the test has seen them.
    expect(Math.min(...lights)).toBeGreaterThan(0)
  })
})
