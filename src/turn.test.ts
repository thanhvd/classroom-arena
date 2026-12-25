import { beforeEach, describe, expect, test, vi } from 'vitest'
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
const {
  choosePerk, closeResult, drawQuestion, dropTurn, gradeFate, gradeText, gradeTurn, openGame, recordTurn, startTurn, turn,
  turnShare, turnTime,
} = await import('./turn')
const { pointsOf } = await import('./scores')
const { stored } = await import('./storage')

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
  const students = [{ id: 'a', name: 'Lê An', absent: false, calledCount: 0, lastPerk: '', grades: {} }]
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

describe('points', () => {
  const points = () => pointsOf(activeClass().students[0]!)
  /** As if the storage had taken the state. */
  const save = () => void (stored.value = appState.value)
  const names = () => {
    const { saved, unsaved, lost, gone } = gradeFate.value!
    return [saved, unsaved, lost, gone].map((group) => group.length).join()
  }
  beforeEach(() => {
    save()
    openGame.value = { prepare: () => ({ seconds: 1, beats: [{ at: 0, text: 'x' }], draw: () => {} }) } as unknown as Game
    startTurn()
    pass(1.2)
    expect(turn.value!.done).toBe(true)
  })

  test('only the last grade of a turn counts, and the next turn adds', () => {
    for (const grade of [10, 10, 8]) gradeTurn(grade)
    expect(points()).toBe(8)
    gradeTurn(0)
    expect(points()).toBe(0)
    gradeTurn(10)
    recordTurn()
    expect(activeClass().students[0]).toMatchObject({ calledCount: 1 })
    changeSettings({ noRepeat: false })
    startTurn()
    expect(turn.value).toMatchObject({ grade: null, question: null })
    gradeTurn(8)
    expect(points()).toBe(18)
  })

  test('points are called saved only when they are in the storage', () => {
    expect(gradeFate.value).toBeNull()
    expect(gradeText()).toBe('')
    gradeTurn(10)
    expect(names()).toBe('0,1,0,0')
    expect(gradeText()).toContain('Không lưu được')
    expect(gradeText()).not.toContain('Đã lưu')
    save()
    expect(names()).toBe('1,0,0,0')
    expect(gradeText()).toBe('Đã lưu 10 điểm cho Lê An.')
    gradeTurn(8) // not saved: the storage still has 10
    expect(names()).toBe('0,1,0,0')
  })

  test('an unsaved grade that other data replaces is lost, and a new one adds in full', () => {
    const before = appState.value
    gradeTurn(10)
    appState.value = structuredClone(before)
    save()
    expect(names()).toBe('0,0,1,0')
    // Not "chưa lưu": other data can also drop points that had been saved.
    expect(gradeText()).toBe('Điểm vừa cho Lê An đã mất, vì một cửa sổ khác vừa lưu dữ liệu mới.')
    gradeTurn(8)
    expect(points()).toBe(8)
  })

  test('an earlier grade that is still in the storage is told, whether the new one is unsaved or lost', () => {
    const older = (text: string) => `Trên máy vẫn còn mức ${text} đã lưu trước đó.`
    gradeTurn(10)
    expect(gradeText()).not.toContain('Trên máy vẫn còn')
    save()
    gradeTurn(0)
    expect(gradeText()).toMatch(new RegExp(`^Không lưu được .*${older('10 điểm')}$`))
    save()
    expect(gradeText()).not.toContain('Trên máy vẫn còn')
    gradeTurn(8)
    expect(gradeText()).toContain(older('“Cần cố gắng”'))
    appState.value = structuredClone(stored.value) // another window saves what was in the storage
    save()
    expect(names()).toBe('0,0,1,0')
    expect(gradeText()).toContain(older('“Cần cố gắng”'))
  })

  test('the card is called saved only when the storage has it, whatever happened to the points', () => {
    const [card] = turn.value!.cards
    gradeTurn(10)
    save()
    choosePerk(card!)
    expect(names()).toBe('1,0,0,0')
    expect(gradeFate.value!.cardSaved).toBe(false)
    save()
    expect(gradeFate.value!.cardSaved).toBe(true)
    gradeTurn(8) // not saved, but the card still is
    expect(names()).toBe('0,1,0,0')
    expect(gradeFate.value!.cardSaved).toBe(true)
  })

  test('a student who has left gets nothing, a class that is gone neither', () => {
    const [first] = appState.value.classes
    appState.value = { ...appState.value, classes: [{ ...first!, students: [] }] }
    gradeTurn(10)
    save()
    expect(names()).toBe('0,0,0,1')
    expect(gradeText()).toBe('Không có điểm cho Lê An, vì không còn trong danh sách lớp.')
    appState.value = { ...appState.value, classes: [{ ...first!, id: 'other' }] }
    expect(gradeFate.value!.classGone).toBe(true)
    expect(gradeText()).toContain('đã bị xóa')
  })

  test('a card is stored with points, also when it is chosen after them, and stays after closing', () => {
    const [card] = turn.value!.cards
    gradeTurn(8)
    expect(activeClass().students[0]!.lastPerk).toBe('')
    choosePerk(card!)
    closeResult()
    expect(turn.value).toBeNull()
    expect(activeClass().students[0]).toMatchObject({ lastPerk: card!.title, calledCount: 0 })
    expect(points()).toBe(8)
  })

  test('a card does not bring a lost grade back', () => {
    const before = appState.value
    gradeTurn(10)
    appState.value = structuredClone(before)
    choosePerk(turn.value!.cards[0]!)
    expect(points()).toBe(0)
    expect(activeClass().students[0]!.lastPerk).toBe('')
  })
})

test('the question on screen stays when the bank changes, and an empty bank gives none', () => {
  startTurn()
  expect(drawQuestion()).toBe(true)
  const { question } = turn.value!
  expect(defaultState.questions).toContain(question)
  appState.value = { ...appState.value, questions: [question!] }
  expect(drawQuestion()).toBe(false)
  appState.value = { ...appState.value, questions: [] }
  expect(drawQuestion()).toBe(false)
  expect(turn.value!.question).toBe(question)
})
