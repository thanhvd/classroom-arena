import { beforeEach, expect, test, vi } from 'vitest'
import type { Game } from './games'

// Browser parts that the turn needs. Frames are sent by the test.
const { frames } = vi.hoisted(() => {
  const frames: ((now: number) => void)[] = []
  Object.assign(globalThis, {
    window: { setTimeout: () => 0 },
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: (callback: (now: number) => void) => frames.push(callback),
    cancelAnimationFrame: () => {},
  })
  return { frames }
})
vi.mock('./Drawer', async () => ({ drawerOpener: (await import('@preact/signals')).signal(null) }))

const { activeClass, appState, changeSettings, defaultState } = await import('./state')
const { choosePerk, dropTurn, openGame, recordTurn, startTurn, turn, turnShare, turnTime } = await import('./turn')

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
  const students = [{ id: 'a', name: 'Lê An', absent: false, calledCount: 0, lastPerk: '' }]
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

test('the first choice of a card is final, is stored with the turn, and the next turn starts without one', () => {
  openGame.value = { prepare: () => ({ seconds: 1, beats: [{ at: 0, text: 'x' }], draw: () => {} }) } as unknown as Game
  startTurn()
  const [first, second] = turn.value!.cards
  expect(turn.value!.cards).toHaveLength(3)
  choosePerk(second!)
  choosePerk(first!)
  expect(turn.value!.perk).toBe(second)
  expect(activeClass().students[0]!.lastPerk).toBe('')
  recordTurn()
  expect(activeClass().students[0]).toMatchObject({ calledCount: 1, lastPerk: second!.title })
  changeSettings({ noRepeat: false })
  startTurn()
  expect(turn.value!.perk).toBeNull()
})

test('every turn deals its own cards', () => {
  const sets = Array.from({ length: 20 }, () => {
    dropTurn()
    startTurn()
    return turn.value!.cards.map(({ title }) => title).join()
  })
  expect(new Set(sets).size).toBeGreaterThan(1)
})

test('the setting for cards counts from the start of a turn', () => {
  startTurn()
  changeSettings({ perks: false })
  expect(turn.value!.cards).toHaveLength(3)
  dropTurn()
  startTurn()
  expect(turn.value!.cards).toEqual([])
})
