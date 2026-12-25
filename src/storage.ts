import { effect, signal } from '@preact/signals'
import { appState, defaultState, parseState, type AppState } from './state'

export const STORAGE_KEY = 'classroom-picker:v1'
export const COPY_PREFIX = 'classroom-picker:unreadable:'

/**
 * - `copied`: saved data was unreadable and has been moved to a copy.
 * - `not-copied`: saved data was unreadable and could not be copied, so it stays where it is.
 * - `denied`: the browser gives no access to its storage.
 */
export type LoadProblem = 'copied' | 'not-copied' | 'denied'

/**
 * - `failed`: the change is not saved, but in effect until the page is closed.
 * - `outdated`: another window had saved first; its data replaced the change.
 * - `foreign`: another window saved data that this one cannot read, so this one saves no more.
 * - `lost`: another window has saved while this one had changes that could not be saved.
 * - `deleted`: another window has deleted the class that is active here.
 */
export type SaveProblem = 'failed' | 'outdated' | 'foreign' | 'lost' | 'deleted'

export interface LoadResult {
  state: AppState
  /** False when saving would fail or would destroy data that has no copy. */
  canSave: boolean
  problem?: LoadProblem
}

/** The stored text as this window last read or wrote it. */
let known: string | null = null

/** The state that is in the storage, as far as this window knows. */
export const stored = signal(defaultState)

export function loadState(): LoadResult {
  let text: string | null
  try {
    text = localStorage.getItem(STORAGE_KEY)
  } catch {
    return { state: defaultState, canSave: false, problem: 'denied' }
  }
  known = text
  if (text === null) return { state: defaultState, canSave: true }

  const state = parseState(text)
  if (state) return { state, canSave: true }

  try {
    moveToCopy(text)
  } catch {
    return { state: defaultState, canSave: false, problem: 'not-copied' }
  }
  return { state: defaultState, canSave: true, problem: 'copied' }
}

function moveToCopy(text: string) {
  let time = Date.now()
  while (localStorage.getItem(COPY_PREFIX + time) !== null) time++
  localStorage.setItem(COPY_PREFIX + time, text)
  localStorage.removeItem(STORAGE_KEY)
}

/** The copies of unreadable data on this device, the newest first. They can hold names of students. */
export function unreadableCopies() {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(COPY_PREFIX))
      .map((key) => ({ key, time: new Date(Number(key.slice(COPY_PREFIX.length))) }))
      .filter(({ time }) => !Number.isNaN(time.getTime())) // not a key of this app
      .sort((a, b) => b.time.getTime() - a.time.getTime())
  } catch {
    return []
  }
}

/**
 * Takes over what another window has saved but this one has not noticed yet. A change made right
 * after it cannot be refused.
 */
export let followOthers = () => {}

/**
 * Saves every later change of the state and follows what other windows save. The current state is
 * not written.
 */
export function startSaving(canSave: boolean, report: (problem: SaveProblem) => void) {
  /** The state after the last change that was handled, saved or not. */
  let handled = (stored.value = appState.peek())
  let stopped: SaveProblem | undefined = canSave ? undefined : 'failed'

  /** Takes over data that another window has saved, but not its choice of the active class. */
  function follow(): SaveProblem | 'followed' | undefined {
    const text = localStorage.getItem(STORAGE_KEY)
    if (text === known) return
    known = text
    if (text === null) {
      // Browser data was deleted. What is open here stays, and the next change saves all of it.
      stored.value = { ...defaultState, classes: [], questions: [] }
      return
    }
    const state = parseState(text)
    if (!state) return (stopped = 'foreign')

    const { activeClassId } = handled
    const lost = handled !== stored.peek()
    const kept = state.classes.some(({ id }) => id === activeClassId)
    handled = kept ? { ...state, activeClassId } : state
    stored.value = handled
    appState.value = handled
    return lost ? 'lost' : kept ? 'followed' : 'deleted'
  }

  followOthers = () => {
    const result = stopped ? undefined : follow()
    if (result && result !== 'followed') report(result)
  }
  const onStorage = followOthers
  addEventListener('storage', onStorage)

  const stopEffect = effect(() => {
    const state = appState.value
    if (state === handled) return
    try {
      // The event above can come late, for example in a background tab.
      const result = stopped ? undefined : follow()
      if (result === 'followed' || result === 'deleted') return report('outdated')
      if (result === 'lost') return report(result)
      handled = state
      if (stopped) return report(stopped)
      const text = JSON.stringify(state)
      localStorage.setItem(STORAGE_KEY, text)
      known = text
      stored.value = state
    } catch {
      handled = state
      report('failed')
    }
  })

  return () => {
    stopEffect()
    removeEventListener('storage', onStorage)
  }
}
