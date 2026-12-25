import { describe, expect, test, vi } from 'vitest'
import css from './styles.css?raw'
import { GAMES, type Scene } from './games'
import { recorder, somePlayers } from './games/recorder'
import { flashAt, scenePainter, shakeAt } from './paint'
import { TURN_SECONDS } from './state'

// The contract every game has to keep. A new game in the list is checked without further work.

test('the stage protects each picture from what the one before has left behind', () => {
  vi.stubGlobal('devicePixelRatio', 2)
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '' }))
  const { view, open } = recorder(300, 200)
  const canvas = { clientWidth: 300, clientHeight: 200, getContext: () => view.ctx }
  const found: unknown[] = []
  const careless: Scene = {
    seconds: 8,
    beats: [],
    cues: [{ at: 1, shake: 1, flash: 1 }],
    draw: ({ ctx }) => {
      const { globalAlpha, font, clipped } = ctx as typeof ctx & { clipped: boolean }
      found.push({ globalAlpha, font, clipped })
      Object.assign(ctx, { globalAlpha: 0.5, font: '99px x' })
      ctx.clip()
      ctx.translate(5, 5)
    },
  }
  const paint = scenePainter(canvas as unknown as HTMLCanvasElement, careless)
  for (let time = 0; time < 3; time++) paint(time, { shake: 1, flash: 1 })
  vi.unstubAllGlobals()
  expect(found).toEqual(Array(3).fill({ globalAlpha: 1, font: '10px x', clipped: false }))
  expect(open()).toBe(0)
})

test('each game has its own id and complete texts', () => {
  expect(new Set(GAMES.map(({ id }) => id)).size).toBe(GAMES.length)
  for (const { title, tag, description } of GAMES) {
    for (const text of [title, tag, description]) expect(text.trim()).not.toBe('')
  }
})

/** The same chance in every run and for every length. */
function withDice<T>(seed: number, action: () => T): T {
  const original = Math.random
  Math.random = () => {
    seed = (seed * 48271) % 2147483647
    return seed / 2147483647
  }
  try {
    return action()
  } finally {
    Math.random = original
  }
}

describe.each(GAMES.map((game) => [game.id, game] as const))('%s', (_, game) => {
  test.each([1, 2, 12, 35, 60])('follows the turn length and keeps the order of the story, with %i students', (count) => {
    const players = somePlayers(count)
    for (const size of [1, 2, 3].filter((one) => one <= count)) {
      for (const seed of [1, 2, 3]) {
        const scenes = TURN_SECONDS.map((seconds) =>
          withDice(seed, () => game.prepare(players, players.slice(-size), seconds)),
        )
        scenes.forEach((scene, i) => {
          // The marble race and the duck race may take somewhat longer; their own tests are stricter.
          expect(scene.seconds).toBeGreaterThanOrEqual(TURN_SECONDS[i]! - 1)
          expect(scene.seconds).toBeLessThan(TURN_SECONDS[i]! + 3.01)
          expect(scene.seconds - scene.beats.at(-1)!.at).toBeGreaterThan(0.99)
          if (i > 0) expect(scene.seconds).toBeGreaterThan(scenes[i - 1]!.seconds)
        })
        // Without numbers, which can differ. A longer turn can say more, and the same thing twice.
        const stories = scenes.map(({ beats }) => [...new Set(beats.map(({ text }) => text.replace(/\d+/g, '')))])
        for (const story of stories) {
          const [here, there] = [story, stories[0]!].map((one, i, both) => one.filter((text) => both[1 - i]!.includes(text)))
          expect(here!.length).toBeGreaterThanOrEqual(3)
          expect(here).toEqual(there)
        }
      }
    }
  })

  test.each([1, 2, 3, 4, 12, 35, 60])('keeps the contract with %i students', (count) => {
    const players = somePlayers(count)
    for (const size of [1, 2, 3].filter((one) => one <= count)) {
      for (const seconds of TURN_SECONDS) {
        const winners = players.slice(-size)
        const scene = game.prepare(players, winners, seconds)
        const times = scene.beats.map(({ at }) => at)
        expect(times[0]).toBe(0)
        expect(times).toEqual([...times].sort((a, b) => a - b))
        // After the last story point the class has time to look at the winners.
        expect(scene.seconds - times.at(-1)!).toBeGreaterThan(0.99)
        for (const { text } of scene.beats) expect(text.trim()).not.toBe('')
        const { cues = [] } = scene
        const cueTimes = cues.map(({ at }) => at)
        expect(cueTimes).toEqual([...cueTimes].sort((a, b) => a - b))
        for (const cue of cues) {
          const { at, shake = 0, flash = 0 } = cue
          // None is left out because another one came less than a second before.
          if (flash) expect(flashAt(cues, at)).toBe(flashAt([cue], at))
          if (shake) expect(shakeAt(cues, at + 0.05)).toBe(shakeAt([cue], at + 0.05))
          expect(at).toBeGreaterThan(0) // a turn starts with the picture before it
          expect(at).toBeLessThan(scene.seconds)
          for (const strength of [shake, flash]) expect(strength >= 0 && strength <= 1).toBe(true)
        }
        for (const [width, height, textScale] of [[304, 300, 1.5], [1920, 860, 1], [1, 1, 1.25]] as const) {
          for (const time of [...times, scene.seconds / 3, scene.seconds]) {
            const { view, colors, log, open } = recorder(width, height, textScale)
            scene.draw(view, time)
            expect(log.length).toBeGreaterThan(0)
            expect(open()).toBe(0) // every save has its restore
            for (const color of new Set(colors)) expect(css).toContain(`--${color}:`)
            scene.label?.(time)
          }
        }
      }
    }
  })

  test.each([1, 2, 12, 35, 60])('a turn starts with the picture before the start, with %i students', (count) => {
    const players = somePlayers(count)
    // On a tall phone more can be seen than on a wide screen. There only what is inside the picture has to be equal.
    const picture = (winners: typeof players, seconds: number) => {
      const scene = game.prepare(players, winners, seconds)
      const [wide, tall, taller] = [recorder(800, 500), recorder(390, 640), recorder(360, 675)]
      for (const { view } of [wide, tall, taller]) scene.draw(view, 0)
      return [wide.log, tall.seen(), taller.seen()]
    }
    const before = picture([], 15)
    for (const steps of before) expect(steps.length).toBeGreaterThan(0)
    for (const size of [1, 2, 3].filter((one) => one <= count)) {
      for (const seconds of TURN_SECONDS) {
        expect(picture(players.slice(-size), seconds)).toEqual(before)
        expect(picture(players.slice(0, size), seconds)).toEqual(before)
      }
    }
  })
})
