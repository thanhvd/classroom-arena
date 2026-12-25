import { signal } from '@preact/signals'
import { matchRoster } from './roster'
import { SAMPLE_NAMES, SAMPLE_QUESTIONS } from './sample'

const THEMES = ['light', 'dark'] as const
export type Theme = (typeof THEMES)[number]
export const TURN_SIZES = [1, 2, 3] as const
export const TURN_SECONDS = [8, 15, 20] as const
export const ANSWER_SECONDS = [30, 60, 90] as const
/** In percent. */
export const TEXT_SIZES = [100, 125, 150] as const
export const SHAKE_STEP = 5

/** These apply to all classes. */
export interface Settings {
  theme: Theme
  /** How many students a turn picks. */
  turnSize: (typeof TURN_SIZES)[number]
  turnSeconds: (typeof TURN_SECONDS)[number]
  /** Whether called students wait until the called list is reset. */
  noRepeat: boolean
  /** Whether the result offers cards. */
  perks: boolean
  /** Length of the clock for an answer. */
  answerSeconds: (typeof ANSWER_SECONDS)[number]
  sound: boolean
  /** Whether a voice opens a turn and reads out the names. */
  voice: boolean
  textSize: (typeof TEXT_SIZES)[number]
  /** A margin for screens that crop the edges. */
  overscan: boolean
  /** How strongly the picture may shake, from 0 to 100 in steps of `SHAKE_STEP`. */
  shake: number
  reduceFlash: boolean
  /** The system can ask for this too; see `lessMotion`. */
  reduceMotion: boolean
}

/**
 * A change that adds a field must keep the record whole: a student's history
 * survives roster and attendance changes because the record is copied, not rebuilt.
 */
export interface Student {
  id: string
  name: string
  absent: boolean
  /** How often in all; resetting the called list does not change it. */
  calledCount: number
  /** Title of the last card that was recorded. Empty when there is none. */
  lastPerk: string
  /**
   * Points by turn. Their sum is the total, so a second grade in a turn replaces the first one, and
   * nothing can be added twice, whatever happens to unsaved data.
   */
  grades: Record<string, number>
}

export interface SchoolClass {
  id: string
  name: string
  students: Student[]
  /**
   * Students called in this round, in calling order. Can hold ids of students who have been removed
   * since; `calledStudents` leaves them out.
   */
  calledIds: string[]
}

/** Text and answer are the source as typed; `QuestionText` shows them with formulas. */
export interface Question {
  id: string
  /** Never blank. */
  subject: string
  /** Never blank. */
  text: string
  /** Empty when there is none. */
  answer: string
}

/** Everything that is kept on the device. */
export interface AppState {
  version: 1
  settings: Settings
  /** Never empty. */
  classes: SchoolClass[]
  activeClassId: string
  /** For all classes, newest first. Can be empty. */
  questions: Question[]
}

export const defaultState: AppState = {
  version: 1,
  settings: {
    theme: 'light', turnSize: 1, turnSeconds: 15, noRepeat: true, perks: true, answerSeconds: 60,
    sound: true, voice: false, textSize: 100, overscan: false, shake: 70, reduceFlash: false, reduceMotion: false,
  },
  classes: [
    {
      id: 'sample',
      name: 'Lớp mẫu',
      students: SAMPLE_NAMES.map((name, i) => newStudent(`sample-${i + 1}`, name)),
      calledIds: [],
    },
  ],
  activeClassId: 'sample',
  questions: SAMPLE_QUESTIONS.map((question, i) => ({ id: `sample-${i + 1}`, ...question })),
}

export const appState = signal(defaultState)

function newStudent(id: string, name: string): Student {
  return { id, name, absent: false, calledCount: 0, lastPerk: '', grades: {} }
}

export function changeSettings(changes: Partial<Settings>) {
  const state = appState.peek()
  appState.value = { ...state, settings: { ...state.settings, ...changes } }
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
  const added = { id: newId(), name, students: [], calledIds: [] }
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
    const students = names.map((name, i) => matched[i] ?? newStudent(newId(), name))
    return { ...old, students }
  })
}

export function setAbsent(classId: string, studentId: string, absent: boolean) {
  changeStudents(classId, (old) => (old.id === studentId ? { ...old, absent } : old))
}

export function clearAbsences(classId: string) {
  changeStudents(classId, (old) => ({ ...old, absent: false }))
}

/**
 * Counts a finished turn for its students. `noRepeat` is the setting the turn started with, `perk`
 * the title of the chosen card. Without one the students keep their last card.
 */
export function markCalled(classId: string, studentIds: string[], noRepeat: boolean, perk = '') {
  // One change, so that another window's data can replace it only as a whole.
  changeClass(classId, (old) => ({
    ...old,
    calledIds: noRepeat ? [...new Set([...old.calledIds, ...studentIds])] : old.calledIds,
    students: old.students.map((student) =>
      studentIds.includes(student.id)
        ? { ...student, calledCount: student.calledCount + 1, lastPerk: perk || student.lastPerk }
        : student,
    ),
  }))
}

/**
 * Gives each of these students points for a turn, in place of those the turn has given before.
 * `perk` as for `markCalled`.
 */
export function giveGrade(classId: string, studentIds: string[], turnId: string, points: number, perk = '') {
  changeStudents(classId, (old) =>
    studentIds.includes(old.id)
      ? { ...old, grades: { ...old.grades, [turnId]: points }, lastPerk: perk || old.lastPerk }
      : old,
  )
}

export function restoreCalled(classId: string, studentId: string) {
  changeClass(classId, (old) => ({
    ...old,
    calledIds: old.calledIds.filter((id) => id !== studentId),
  }))
}

export function resetCalled(classId: string) {
  changeClass(classId, (old) => ({ ...old, calledIds: [] }))
}

/** Puts them before the others, in the given order. */
export function addQuestions(added: Question[]) {
  const state = appState.peek()
  appState.value = { ...state, questions: [...added, ...state.questions] }
}

export function deleteQuestion(id: string) {
  const state = appState.peek()
  appState.value = { ...state, questions: state.questions.filter((one) => one.id !== id) }
}

/** Replaces the whole bank. */
export function loadSampleQuestions() {
  appState.value = { ...appState.peek(), questions: defaultState.questions }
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
export function newId() {
  return crypto.getRandomValues(new Uint32Array(2)).join('-')
}

/**
 * Checks stored text. Returns null when it cannot be read as a whole; a single missing or
 * disallowed value gets its default. Classes or questions with a wrong structure cannot be read,
 * because a default in their place would erase them. Fields this version does not know are kept, so an older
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
  const defaults = defaultState.settings
  const { shake } = settings
  const onOff = (key: 'noRepeat' | 'perks' | 'sound' | 'voice' | 'overscan' | 'reduceFlash' | 'reduceMotion') =>
    typeof settings[key] === 'boolean' ? settings[key] : defaults[key]
  const classes = parseClasses(data.classes)
  const { questions = defaultState.questions } = data // older data has none
  if (!classes || !Array.isArray(questions) || !questions.every(isQuestion)) return null
  return {
    ...data,
    version: 1,
    settings: {
      ...settings,
      theme: THEMES.find((theme) => theme === settings.theme) ?? defaults.theme,
      turnSize: TURN_SIZES.find((size) => size === settings.turnSize) ?? defaults.turnSize,
      turnSeconds:
        TURN_SECONDS.find((seconds) => seconds === settings.turnSeconds) ?? defaults.turnSeconds,
      noRepeat: onOff('noRepeat'),
      perks: onOff('perks'),
      answerSeconds:
        ANSWER_SECONDS.find((seconds) => seconds === settings.answerSeconds) ?? defaults.answerSeconds,
      sound: onOff('sound'),
      voice: onOff('voice'),
      textSize: TEXT_SIZES.find((size) => size === settings.textSize) ?? defaults.textSize,
      overscan: onOff('overscan'),
      shake: isCount(shake) && Number(shake) <= 100 && Number(shake) % SHAKE_STEP === 0 ? Number(shake) : defaults.shake,
      reduceFlash: onOff('reduceFlash'),
      reduceMotion: onOff('reduceMotion'),
    },
    classes,
    activeClassId: (classes.find(({ id }) => id === data.activeClassId) ?? classes[0]!).id,
    questions,
  }
}

function parseClasses(data: unknown): SchoolClass[] | null {
  if (data === undefined) return defaultState.classes
  if (!Array.isArray(data) || !data.every(isClass)) return null
  if (data.length === 0) return defaultState.classes
  return data.map((one) => ({
    ...one,
    calledIds: one.calledIds ?? [],
    students: one.students.map((student) => ({
      ...student,
      absent: student.absent === true,
      calledCount: isCount(student.calledCount) ? student.calledCount : 0,
      lastPerk: typeof student.lastPerk === 'string' ? student.lastPerk : '',
      grades: student.grades ?? {},
    })),
  }))
}

/** Apart from `calledIds` and `grades`, which older data does not have. */
function isClass(value: unknown): value is SchoolClass {
  if (!hasIdAndName(value)) return false
  const { students, calledIds = [] } = value
  return (
    Array.isArray(students) &&
    students.every(isStudent) &&
    Array.isArray(calledIds) &&
    calledIds.every((id) => typeof id === 'string')
  )
}

/** A default in place of damaged points would erase them. */
function isStudent(value: unknown) {
  if (!hasIdAndName(value)) return false
  const { grades = {} } = value
  return isRecord(grades) && Object.values(grades).every(isCount)
}

function isQuestion(value: unknown): value is Question {
  return (
    isRecord(value) &&
    [value.id, value.subject, value.text, value.answer].every((field) => typeof field === 'string')
  )
}

function isCount(value: unknown) {
  return Number.isInteger(value) && Number(value) >= 0
}

function hasIdAndName(value: unknown): value is Record<string, unknown> {
  return isRecord(value) && typeof value.id === 'string' && typeof value.name === 'string'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
