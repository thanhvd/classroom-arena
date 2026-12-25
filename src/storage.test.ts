import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { addClass, appState, changeSettings, defaultState, parseState } from './state'
import { COPY_PREFIX, followOthers, loadState, startSaving, STORAGE_KEY, stored as savedState, unreadableCopies } from './storage'

const NOW = 1_766_620_800_000
const DAMAGED = '{"version":1,'

let stored: Map<string, string>
let storageEvent: () => void
const setItem = vi.fn((key: string, value: string) => void stored.set(key, value))
const throwFull = () => {
  throw new DOMException('full', 'QuotaExceededError')
}

beforeEach(() => {
  stored = new Map()
  setItem.mockClear()
  appState.value = defaultState
  vi.useFakeTimers({ now: NOW })
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem,
    removeItem: (key: string) => stored.delete(key),
  })
  vi.stubGlobal('addEventListener', (_: string, listener: () => void) => (storageEvent = listener))
  vi.stubGlobal('removeEventListener', vi.fn())
})

afterEach(() => {
  setItem.mockReset()
  setItem.mockImplementation((key, value) => void stored.set(key, value))
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

test('empty storage gives the defaults and writes nothing', () => {
  expect(loadState()).toEqual({ state: defaultState, canSave: true })
  expect(setItem).not.toHaveBeenCalled()
})

test('readable data is loaded', () => {
  stored.set(STORAGE_KEY, '{"version":1,"settings":{"theme":"dark"}}')
  expect(loadState()).toEqual({
    state: { ...defaultState, settings: { ...defaultState.settings, theme: 'dark' } },
    canSave: true,
  })
})

test('unreadable data is moved to an unchanged copy', () => {
  stored.set(STORAGE_KEY, DAMAGED)
  expect(loadState()).toEqual({ state: defaultState, canSave: true, problem: 'copied' })
  expect([...stored]).toEqual([[COPY_PREFIX + NOW, DAMAGED]])
})

test('an earlier copy stays unchanged, even one made at the same moment', () => {
  stored.set(COPY_PREFIX + NOW, 'earlier')
  stored.set(STORAGE_KEY, DAMAGED)
  loadState()
  expect(stored.get(COPY_PREFIX + NOW)).toBe('earlier')
  expect(stored.get(COPY_PREFIX + (NOW + 1))).toBe(DAMAGED)
})

test('when the copy cannot be stored, the original stays and is not overwritten later', () => {
  stored.set(COPY_PREFIX + 1, 'earlier')
  stored.set(STORAGE_KEY, DAMAGED)
  setItem.mockImplementation(throwFull)
  const loaded = loadState()
  expect(loaded).toEqual({ state: defaultState, canSave: false, problem: 'not-copied' })

  setItem.mockImplementation((key, value) => void stored.set(key, value))
  const onFail = vi.fn()
  const stop = startSaving(loaded.canSave, onFail)
  changeSettings({ theme: 'dark' })
  stop()
  expect(onFail.mock.calls).toEqual([['failed']])
  expect([...stored]).toEqual([
    [COPY_PREFIX + 1, 'earlier'],
    [STORAGE_KEY, DAMAGED],
  ])
})

test('denied storage gives the defaults', () => {
  vi.stubGlobal('localStorage', undefined)
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new DOMException('denied', 'SecurityError')
    },
  })
  expect(loadState()).toEqual({ state: defaultState, canSave: false, problem: 'denied' })
})

test('nothing is written before the first change, and a change is written once', () => {
  const stop = startSaving(true, vi.fn())
  expect(setItem).not.toHaveBeenCalled()
  changeSettings({ theme: 'dark' })
  stop()
  expect(setItem).toHaveBeenCalledOnce()
  expect(loadState().state.settings.theme).toBe('dark')
})

test('a full storage calls the callback and keeps the new state', () => {
  setItem.mockImplementation(throwFull)
  const onFail = vi.fn()
  const stop = startSaving(true, onFail)
  changeSettings({ theme: 'dark' })
  stop()
  expect(onFail.mock.calls).toEqual([['failed']])
  expect(appState.value.settings.theme).toBe('dark')
})

describe('another window', () => {
  const NEWER = '{"version":2,"classes":["precious"]}'
  const theirs = JSON.stringify({ ...defaultState, settings: { ...defaultState.settings, theme: 'dark' }, other: 1 })
  const report = vi.fn()
  let stop: () => void

  beforeEach(() => {
    report.mockClear()
    stored.set(STORAGE_KEY, JSON.stringify(defaultState))
    const loaded = loadState()
    appState.value = loaded.state
    stop = startSaving(loaded.canSave, report)
  })
  afterEach(() => stop())

  test('its changes are taken over without saving again, and later changes keep them', () => {
    stored.set(STORAGE_KEY, theirs)
    storageEvent()
    expect(appState.value).toEqual(JSON.parse(theirs))
    expect(setItem).not.toHaveBeenCalled()
    addClass('Lớp 7B')
    expect(JSON.parse(stored.get(STORAGE_KEY)!)).toMatchObject({ settings: { theme: 'dark' }, other: 1 })
    expect(report).not.toHaveBeenCalled()
  })

  test('its changes win when this window has not noticed them yet', () => {
    stored.set(STORAGE_KEY, theirs)
    addClass('Lớp 7B')
    expect(stored.get(STORAGE_KEY)).toBe(theirs)
    expect(appState.value).toEqual(JSON.parse(theirs))
    expect(report.mock.calls).toEqual([['outdated']])
    addClass('Lớp 7B')
    expect(JSON.parse(stored.get(STORAGE_KEY)!).classes).toHaveLength(2)
    expect(report).toHaveBeenCalledOnce()
  })

  test('after taking over its changes on demand, a change here is not refused', () => {
    stored.set(STORAGE_KEY, theirs)
    followOthers()
    addClass('Lớp 7B')
    expect(JSON.parse(stored.get(STORAGE_KEY)!)).toMatchObject({ settings: { theme: 'dark' }, classes: [{}, { name: 'Lớp 7B' }] })
    expect(report).not.toHaveBeenCalled()
  })

  test.each([
    ['noticed', true],
    ['not noticed yet', false],
  ])('data in an unknown format is never overwritten (%s)', (_, noticed) => {
    stored.set(STORAGE_KEY, NEWER)
    if (noticed) storageEvent()
    addClass('Lớp 7B')
    addClass('Lớp 8C')
    expect(stored.get(STORAGE_KEY)).toBe(NEWER)
    expect(new Set(report.mock.calls.flat())).toEqual(new Set(['foreign']))
    expect(report).toHaveBeenCalledTimes(noticed ? 3 : 2)
  })

  test('the active class stays, unless it was deleted', () => {
    const two = parseState(theirs)!
    two.classes = [...two.classes, { id: 'B', name: 'Lớp 7B', students: [], calledIds: [] }]
    stored.set(STORAGE_KEY, JSON.stringify({ ...two, activeClassId: 'B' }))
    storageEvent()
    expect(appState.value).toEqual({ ...two, activeClassId: 'sample' })
    expect(report).not.toHaveBeenCalled()
    stored.set(STORAGE_KEY, JSON.stringify({ ...two, classes: two.classes.slice(1), activeClassId: 'B' }))
    storageEvent()
    expect(appState.value.activeClassId).toBe('B')
    expect(report.mock.calls).toEqual([['deleted']])
  })

  test.each([
    ['noticed', true],
    ['not noticed yet', false],
  ])('its data replaces a change that could not be saved, and that is reported (%s)', (_, noticed) => {
    setItem.mockImplementation(throwFull)
    addClass('Lớp 7B')
    expect(savedState.value).toEqual(defaultState)
    setItem.mockImplementation((key, value) => void stored.set(key, value))
    stored.set(STORAGE_KEY, theirs)
    if (noticed) storageEvent()
    else addClass('Lớp 8C')
    expect(appState.value).toEqual(JSON.parse(theirs))
    expect(report.mock.calls).toEqual([['failed'], ['lost']])
    // Once. After a change that is saved, following is silent again.
    addClass('Lớp 9D')
    stored.set(STORAGE_KEY, theirs)
    storageEvent()
    expect(report.mock.calls.slice(2)).toEqual([['deleted']])
  })

  test('a change saved after a failure is not lost', () => {
    setItem.mockImplementationOnce(throwFull)
    changeSettings({ theme: 'dark' })
    changeSettings({ theme: 'light' })
    stored.set(STORAGE_KEY, theirs)
    storageEvent()
    expect(report.mock.calls).toEqual([['failed']])
  })

  test('cleared storage is no conflict', () => {
    stored.clear()
    storageEvent()
    addClass('Lớp 7B')
    expect(JSON.parse(stored.get(STORAGE_KEY)!).classes).toHaveLength(2)
    expect(report).not.toHaveBeenCalled()
  })

  test.each([
    ['noticed', true],
    ['not noticed yet', false],
  ])('after emptied storage nothing counts as saved, and the next change saves all that is open (%s)', (_, noticed) => {
    addClass('Lớp 7B')
    const open = appState.value
    stored.clear()
    if (noticed) {
      storageEvent()
      expect(savedState.value).toMatchObject({ classes: [], questions: [] })
      expect(appState.value).toBe(open)
    }
    setItem.mockImplementationOnce(throwFull)
    changeSettings({ theme: 'dark' })
    expect(savedState.value).toMatchObject({ classes: [], questions: [] })
    changeSettings({ theme: 'light' })
    expect(JSON.parse(stored.get(STORAGE_KEY)!)).toEqual(open)
    expect(savedState.value).toEqual(open)
    expect(report.mock.calls).toEqual([['failed']])
  })

  test('data another window saves after emptied storage replace what is open, which is reported', () => {
    addClass('Lớp 7B')
    stored.clear()
    storageEvent()
    stored.set(STORAGE_KEY, theirs)
    storageEvent()
    expect(appState.value.classes).toHaveLength(1)
    expect(report.mock.calls).toEqual([['lost']])
  })
})

test('copies are found among other keys, the newest first', () => {
  vi.stubGlobal('localStorage', { [STORAGE_KEY]: '', other: '' })
  expect(unreadableCopies()).toEqual([])
  const malformed = ['abc', '1e99'].map((time) => [COPY_PREFIX + time, ''])
  vi.stubGlobal('localStorage', {
    [COPY_PREFIX + 5]: '', [COPY_PREFIX + NOW]: '', other: '', ...Object.fromEntries(malformed),
  })
  expect(unreadableCopies()).toEqual([
    { key: COPY_PREFIX + NOW, time: new Date(NOW) },
    { key: COPY_PREFIX + 5, time: new Date(5) },
  ])
  vi.stubGlobal('localStorage', undefined)
  expect(unreadableCopies()).toEqual([])
})
