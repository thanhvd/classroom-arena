import { effect } from '@preact/signals'
import { appState, defaultState, parseState, type AppState } from './state'

export const STORAGE_KEY = 'classroom-picker:v1'
export const COPY_PREFIX = 'classroom-picker:unreadable:'

/**
 * - `copied`: saved data was unreadable and has been moved to a copy.
 * - `not-copied`: saved data was unreadable and could not be copied, so it stays where it is.
 * - `denied`: the browser gives no access to its storage.
 */
export type LoadProblem = 'copied' | 'not-copied' | 'denied'

export interface LoadResult {
  state: AppState
  /** False when saving would fail or would destroy data that has no copy. */
  canSave: boolean
  problem?: LoadProblem
}

export function loadState(): LoadResult {
  let text: string | null
  try {
    text = localStorage.getItem(STORAGE_KEY)
  } catch {
    return { state: defaultState, canSave: false, problem: 'denied' }
  }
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

/** Saves every later change of the state. The current state is not written. */
export function startSaving(canSave: boolean, onFail: () => void) {
  let saved = appState.peek()
  return effect(() => {
    const state = appState.value
    if (state === saved) return
    saved = state
    if (!canSave) return onFail()
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      onFail()
    }
  })
}
