import { effect, signal } from '@preact/signals'
import { activeClass, appState, type SchoolClass, type Settings, type Student } from './state'

/** Students who can be picked, in roster order. */
export function eligibleStudents({ students, calledIds }: SchoolClass, { noRepeat }: Settings) {
  return students.filter(({ id, absent }) => !absent && !(noRepeat && calledIds.includes(id)))
}

/** The called list with roll numbers, in calling order. */
export function calledStudents({ students, calledIds }: SchoolClass) {
  return calledIds.flatMap((calledId) => {
    const index = students.findIndex(({ id }) => id === calledId)
    return index < 0 ? [] : { number: index + 1, student: students[index]! }
  })
}

/** By the part of the class settings that solves it, whose title has the id `<part>-title`. */
const NOBODY_LEFT = {
  roster: 'Lớp này chưa có học sinh. Hãy nhập danh sách trong phần cài đặt.',
  attendance: 'Cả lớp đang vắng. Hãy sửa điểm danh trong phần cài đặt.',
  called:
    'Các em có mặt đều đã lên bảng. Hãy đặt lại danh sách đã gọi trong phần cài đặt để bắt đầu vòng mới.',
}

/** Which part of the class settings solves that nobody can be picked. For a class without eligible students. */
export function nobodyLeftPart({ students }: SchoolClass): keyof typeof NOBODY_LEFT {
  if (students.length === 0) return 'roster'
  return students.every(({ absent }) => absent) ? 'attendance' : 'called'
}

/** Why nobody can be picked, and what to do. */
export const nobodyLeftText = (schoolClass: SchoolClass) => NOBODY_LEFT[nobodyLeftPart(schoolClass)]

/**
 * Picks the students of a turn, in random order: the designated ones first of all, then others by
 * chance. Fewer than the turn size when fewer are eligible. Changes nothing, so a canceled turn has
 * no effect.
 */
export function drawStudents(
  schoolClass: SchoolClass,
  settings: Settings,
  designatedIds: string[],
): Student[] {
  const pool = shuffle(eligibleStudents(schoolClass, settings))
  const isDesignated = ({ id }: Student) => designatedIds.includes(id)
  const inOrder = [...pool.filter(isDesignated), ...pool.filter((one) => !isDesignated(one))]
  // Shuffled again, because the order would give the designated ones away.
  return shuffle(inOrder.slice(0, settings.turnSize))
}

/** Fisher-Yates: every order has the same chance. */
export function shuffle<T>(items: T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomBelow(i + 1)
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}

/** A whole number from 0 to n - 1. */
function randomBelow(n: number) {
  // The values above the last multiple of n would make small results more likely.
  const limit = 2 ** 32 - (2 ** 32 % n)
  let value: number
  do value = crypto.getRandomValues(new Uint32Array(1))[0]!
  while (value >= limit)
  return value % n
}

/**
 * Students the teacher has chosen for the next turn, the earliest choice first. Never stored, and
 * shown only in the class settings: no message, and nothing in the lobby or a game.
 */
export const designatedIds = signal<string[]>([])

/** Chooses a student of the active class or takes the choice back. */
export function toggleDesignated(studentId: string) {
  const old = designatedIds.peek()
  designatedIds.value = old.includes(studentId)
    ? old.filter((id) => id !== studentId)
    : [...old, studentId].slice(-appState.peek().settings.turnSize)
}

export function clearDesignation() {
  designatedIds.value = []
}

/** Uses up the choices a turn started with. Those made since then are for the next turn. */
export function endDesignation(usedIds: string[]) {
  designatedIds.value = designatedIds.peek().filter((id) => !usedIds.includes(id))
}

// Ends a designation that no longer fits, whichever control or window is the cause. Ids are unique
// across classes, so after a change of the active class none of them is eligible.
effect(() => {
  const { settings } = appState.value
  const old = designatedIds.peek()
  const eligible = new Set(eligibleStudents(activeClass(), settings).map(({ id }) => id))
  const kept = old.filter((id) => eligible.has(id))
  if (kept.length > settings.turnSize) clearDesignation()
  else if (kept.length < old.length) designatedIds.value = kept
})
