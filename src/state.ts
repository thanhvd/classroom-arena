import { signal } from '@preact/signals'

const THEMES = ['light', 'dark'] as const
export type Theme = (typeof THEMES)[number]

/** Everything that is kept on the device. */
export interface AppState {
  version: 1
  settings: { theme: Theme }
}

export const defaultState: AppState = { version: 1, settings: { theme: 'light' } }

export const appState = signal(defaultState)

export function setTheme(theme: Theme) {
  const state = appState.peek()
  appState.value = { ...state, settings: { ...state.settings, theme } }
}

/**
 * Checks stored text. Returns null when it cannot be read as a whole; a single missing or
 * disallowed value gets its default. Fields this version does not know are kept, so an older
 * copy of the app does not delete what a newer one saved.
 */
export function parseState(text: string): AppState | null {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return null
  }
  if (!isRecord(data) || data.version !== 1) return null
  const settings = isRecord(data.settings) ? data.settings : {}
  return {
    ...data,
    version: 1,
    settings: {
      ...settings,
      theme: THEMES.find((theme) => theme === settings.theme) ?? defaultState.settings.theme,
    },
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
