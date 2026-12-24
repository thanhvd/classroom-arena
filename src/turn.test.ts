import { beforeEach, expect, test, vi } from 'vitest'
import type { Game } from './games'

// Browser parts that the turn needs. Frames are sent by the test.
const { frames } = vi.hoisted(() => {
  const frames: ((now: number) => void)[] = []
  Object.assign(globalThis, {
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: (callback: (now: number) => void) => frames.push(callback),
    cancelAnimationFrame: () => {},
  })
  return { frames }
})
vi.mock('./Drawer', async () => ({ drawerOpener: (await import('@preact/signals')).signal(null) }))

const { appState, defaultState } = await import('./state')
const { dropTurn, openGame, startTurn, turn, turnShare, turnTime } = await import('./turn')

let now = 0
const pass = (seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 10); i++) {
    now += 100
    for (const callback of frames.splice(0)) callback(now)
  }
}

beforeEach(() => {
  dropTurn()
  frames.length = 0
  const [first] = defaultState.classes
  const students = [{ id: 'a', name: 'Lê An', absent: false, calledCount: 0 }]
  appState.value = {
    ...defaultState,
    settings: { ...defaultState.settings, turnSeconds: 15 },
    classes: [{ ...first!, students }],
  }
})

test.each([12, 20])('a game of %i seconds ends and fills the line after its own length, not the setting', (seconds) => {
  const beats = [{ at: 0, text: 'x' }]
  openGame.value = { prepare: () => ({ seconds, beats, draw: () => {} }) } as unknown as Game
  expect(startTurn()).toBe(true)
  pass(0.1) // the first frame only sets the clock
  pass(seconds / 2)
  expect(turnShare.value).toBeCloseTo(0.5, 5)
  pass(seconds / 2 - 0.2)
  expect(turn.value!.done).toBe(false)
  pass(0.3)
  expect(turn.value!.done).toBe(true)
  expect(turnTime.value).toBe(seconds)
  expect(turnShare.value).toBe(1)
})
