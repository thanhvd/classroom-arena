import { signal } from '@preact/signals'
import { matchRoster } from './roster'
import { SAMPLE_NAMES } from './sample'

const THEMES = ['light', 'dark'] as const
export type Theme = (typeof THEMES)[number]

/**
 * A change that adds a field, such as points, must keep the record whole: a student's history
 * survives roster and attendance changes because the record is copied, not rebuilt.
 */
export interface Student {
  id: string
  name: string
  absent: boolean
}

export interface SchoolClass {
  id: string
  name: string
  students: Student[]
}

/** Everything that is kept on the device. */
export interface AppState {
  version: 1
  settings: { theme: Theme }
  /** Never empty. */
  classes: SchoolClass[]
  activeClassId: string
}

export const defaultState: AppState = {
  version: 1,
  settings: { theme: 'light' },
  classes: [
    {
      id: 'sample',
      name: 'Lớp mẫu',
      students: SAMPLE_NAMES.map((name, i) => ({ id: `sample-${i + 1}`, name, absent: false })),
    },
  ],
  activeClassId: 'sample',
}

export const appState = signal(defaultState)

export function setTheme(theme: Theme) {
  const state = appState.peek()
  appState.value = { ...state, settings: { ...state.settings, theme } }
}

export function activeClass(state = appState.value): SchoolClass {
  return state.classes.find(({ id }) => id === state.activeClassId) ?? state.classes[0]!
}

export function selectClass(id: string) {
  appState.value = { ...appState.peek(), activeClassId: id }
}

/** The new class is empty and becomes the active one. */
export function addClass(name: string) {
  const state = appState.peek()
  const added = { id: newId(), name, students: [] }
  appState.value = { ...state, classes: [...state.classes, added], activeClassId: added.id }
}

export function renameClass(id: string, name: string) {
  changeClass(id, (old) => ({ ...old, name }))
}

/** Does nothing when it is the only class. */
export function deleteClass(id: string) {
  const state = appState.peek()
  const index = state.classes.findIndex((one) => one.id === id)
  const classes = state.classes.filter((one) => one.id !== id)
  const next = classes[Math.min(index, classes.length - 1)]
  if (next) appState.value = { ...state, classes, activeClassId: next.id }
}

export function replaceRoster(classId: string, names: string[]) {
  changeClass(classId, (old) => {
    const { matched } = matchRoster(old.students, names)
    const students = names.map((name, i) => matched[i] ?? { id: newId(), name, absent: false })
    return { ...old, students }
  })
}

export function setAbsent(classId: string, studentId: string, absent: boolean) {
  changeStudents(classId, (old) => (old.id === studentId ? { ...old, absent } : old))
}

export function clearAbsences(classId: string) {
  changeStudents(classId, (old) => ({ ...old, absent: false }))
}

function changeStudents(classId: string, change: (old: Student) => Student) {
  changeClass(classId, (old) => ({ ...old, students: old.students.map(change) }))
}

function changeClass(id: string, change: (old: SchoolClass) => SchoolClass) {
  const state = appState.peek()
  const classes = state.classes.map((one) => (one.id === id ? change(one) : one))
  appState.value = { ...state, classes }
}

/** Not crypto.randomUUID: browsers offer it only on HTTPS, and a school server may not have that. */
function newId() {
  return crypto.getRandomValues(new Uint32Array(2)).join('-')
}

/**
 * Checks stored text. Returns null when it cannot be read as a whole; a single missing or
 * disallowed value gets its default. Class data with a wrong structure cannot be read, because
 * a default in its place would erase it. Fields this version does not know are kept, so an older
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
  const classes = parseClasses(data.classes)
  if (!classes) return null
  return {
    ...data,
    version: 1,
    settings: {
      ...settings,
      theme: THEMES.find((theme) => theme === settings.theme) ?? defaultState.settings.theme,
    },
    classes,
    activeClassId: (classes.find(({ id }) => id === data.activeClassId) ?? classes[0]!).id,
  }
}

function parseClasses(data: unknown): SchoolClass[] | null {
  if (data === undefined) return defaultState.classes
  if (!Array.isArray(data) || !data.every(isClass)) return null
  if (data.length === 0) return defaultState.classes
  return data.map((one) => ({
    ...one,
    students: one.students.map((student) => ({ ...student, absent: student.absent === true })),
  }))
}

function isClass(value: unknown): value is SchoolClass {
  return hasIdAndName(value) && Array.isArray(value.students) && value.students.every(hasIdAndName)
}

function hasIdAndName(value: unknown): value is Record<string, unknown> {
  return isRecord(value) && typeof value.id === 'string' && typeof value.name === 'string'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
