import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { appState, defaultState, setTheme } from './state'
import { COPY_PREFIX, loadState, startSaving, STORAGE_KEY } from './storage'

const NOW = 1_766_620_800_000
const DAMAGED = '{"version":1,'

let stored: Map<string, string>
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
    state: { version: 1, settings: { theme: 'dark' } },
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
  setTheme('dark')
  stop()
  expect(onFail).toHaveBeenCalledOnce()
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
  setTheme('dark')
  stop()
  expect(setItem).toHaveBeenCalledOnce()
  expect(loadState().state.settings.theme).toBe('dark')
})

test('a full storage calls the callback and keeps the new state', () => {
  setItem.mockImplementation(throwFull)
  const onFail = vi.fn()
  const stop = startSaving(true, onFail)
  setTheme('dark')
  stop()
  expect(onFail).toHaveBeenCalledOnce()
  expect(appState.value.settings.theme).toBe('dark')
})
