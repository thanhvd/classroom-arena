import { computed, effect, signal } from '@preact/signals'
import { drawerOpener } from './Drawer'
import type { Game, Player, Scene } from './games'
import { addMessage, clearMessage, showMessage } from './messages'
import { listNames } from './roster'
import type { Strength } from './paint'
import { dealPerks, type Perk } from './perks'
import { drawFrom } from './questions'
import { designatedIds, drawStudents, eligibleStudents, endDesignation } from './selection'
import {
  activeClass, appState, giveGrade, markCalled, newId, type AppState, type Question, type SchoolClass, type Settings,
  type Student,
} from './state'
import { followOthers, stored } from './storage'

/** Class and settings are those of the start; changes since then count from the next turn. */
export interface Turn {
  /** Under this id the points of the turn are stored. */
  id: string
  schoolClass: SchoolClass
  settings: Settings
  /** Ids of the designated students this turn uses up when it ends. */
  designated: string[]
  players: Player[]
  winners: Player[]
  scene: Scene
  /** Three face-down cards; none when they are turned off. */
  cards: Perk[]
  /** The chosen card. It is stored with points or when the turn is recorded. */
  perk: Perk | null
  /** The question on screen. Another window can delete it from the bank meanwhile. */
  question: Question | null
  /** The points chosen last. `gradeFate` tells what became of them. */
  grade: number | null
  /** False while the game runs, true while the result is open. */
  done: boolean
}

/** The game whose stage is open; null in the lobby. */
export const openGame = signal<Game | null>(null)
/** Null while nothing runs. */
export const turn = signal<Turn | null>(null)
/** Seconds since the start of the turn. */
export const turnTime = signal(0)
/** From 0 to 1; 0 while nothing runs. */
export const turnShare = computed(() => (turn.value ? turnTime.value / turn.value.scene.seconds : 0))

/** The students who can be picked, as games show them. The color follows the place in the list. */
export function playersOf(schoolClass: SchoolClass, settings: Settings): Player[] {
  const { students } = schoolClass
  const shortNames = listNames(students.map(({ name }) => name))
  const eligible = new Set(eligibleStudents(schoolClass, settings))
  return students.flatMap((student, i) =>
    eligible.has(student)
      ? {
          id: student.id,
          number: i + 1,
          name: student.name,
          shortName: shortNames[i]!,
          color: `student-${(i % 10) + 1}`,
        }
      : [],
  )
}

/** Returns false when nobody can be picked. Does nothing while a turn runs or a result is open. */
export function startTurn(swiped = false): boolean {
  const game = openGame.peek()
  if (!game || turn.peek() || drawerOpener.peek()) return true
  const { settings } = appState.peek()
  const schoolClass = activeClass(appState.peek())
  const designated = designatedIds.peek()
  const drawn = drawStudents(schoolClass, settings, designated)
  if (drawn.length === 0) return false

  const players = playersOf(schoolClass, settings)
  const winners = drawn.map(({ id }) => players.find((player) => player.id === id)!)
  const scene = game.prepare(players, winners, settings.turnSeconds)
  if (swiped && game.swipeText) {
    const [first, ...others] = scene.beats
    scene.beats = [{ ...first!, text: game.swipeText }, ...others]
  }
  turnTime.value = 0
  const cards = settings.perks ? dealPerks() : []
  turn.value = {
    id: newId(), schoolClass, settings, designated, players, winners, scene, cards,
    perk: null, question: null, grade: null, done: false,
  }
  return true
}

/** Turns the cards of the open result over. The first choice is final. */
export function choosePerk(perk: Perk) {
  const current = turn.peek()
  if (!current || current.perk) return
  const fate = gradeFate.peek()
  turn.value = { ...current, perk }
  // The card belongs to the points, which stay even if the turn is not recorded.
  if (fate && fate.saved.length + fate.unsaved.length > 0) gradeTurn(current.grade!)
}

/** Shows a question, or another one. Returns false when the bank has none to offer. */
export function drawQuestion(): boolean {
  const current = turn.peek()
  if (!current) return true
  const question = drawFrom(appState.peek().questions, current.question)
  if (question) turn.value = { ...current, question }
  return question !== null
}

/** Gives the picked students these points for the open result, in place of an earlier grade. */
export function gradeTurn(points: number) {
  const current = turn.peek()
  if (!current) return
  const { id, schoolClass, winners, perk } = current
  turn.value = { ...current, grade: points }
  followOthers() // points must not be refused because of a change they have nothing to do with
  giveGrade(schoolClass.id, winners.map((one) => one.id), id, points, perk?.title)
}

/**
 * What became of the points, by picked student; null before the first grade. Read from the data and
 * not from the click, because saving can fail and another window can change everything later.
 */
export const gradeFate = computed(() => {
  const current = turn.value
  if (!current || current.grade === null) return null
  const { id, schoolClass, winners, grade, perk } = current
  const studentsIn = (state: AppState) => state.classes.find((one) => one.id === schoolClass.id)?.students
  const students = studentsIn(appState.value)
  const inStorage = studentsIn(stored.value)
  const find = (list: Student[] | undefined, winner: Player) => list?.find((one) => one.id === winner.id)
  const has = (list: Student[] | undefined, winner: Player) => find(list, winner)?.grades[id] === grade
  const graded = winners.map((one) => find(inStorage, one)).filter((one) => one?.grades[id] !== undefined)
  const fate = {
    classGone: !students,
    /** The card can be refused after the points were saved, and the other way round. */
    cardSaved: graded.some((one) => one!.lastPerk === perk?.title),
    /** An earlier grade of this turn that is still in the storage. */
    older: graded.map((one) => one!.grades[id]!).find((points) => points !== grade),
    /** In the storage. */
    saved: [] as Player[],
    /** In effect until the page is closed. */
    unsaved: [] as Player[],
    /** Replaced by data of another window before they could be saved. */
    lost: [] as Player[],
    /** No longer in the class. */
    gone: [] as Player[],
  }
  for (const winner of winners) {
    if (!students?.some((one) => one.id === winner.id)) fate.gone.push(winner)
    else if (!has(students, winner)) fate.lost.push(winner)
    else (has(inStorage, winner) ? fate.saved : fate.unsaved).push(winner)
  }
  return fate
})

/** Says it for the open result and after closing it. Empty before the first grade. */
export function gradeText() {
  const fate = gradeFate.value
  if (!fate) return ''
  const { grade, schoolClass } = turn.value!
  if (fate.classGone) return `Không có điểm nào được giữ, vì lớp “${schoolClass.name}” đã bị xóa.`
  const { winners } = turn.value!
  const { saved, unsaved, lost, gone, older } = fate
  const listedShort = (players: Player[]) => listed(players, winners, 'shortName')
  const texts = [
    saved.length > 0 &&
      (grade! > 0
        ? `Đã lưu ${grade} điểm cho ${listedShort(saved)}.`
        : `Đã lưu mức “Cần cố gắng” cho ${listedShort(saved)}, không cộng điểm.`),
    unsaved.length > 0 &&
      `Không lưu được điểm vừa cho ${listedShort(unsaved)}. Điểm này chỉ có hiệu lực đến khi đóng hoặc tải lại trang.`,
    lost.length > 0 && `Điểm vừa cho ${listedShort(lost)} đã mất, vì một cửa sổ khác vừa lưu dữ liệu mới.`,
    older !== undefined &&
      `Trên máy vẫn còn mức ${older > 0 ? `${older} điểm` : '“Cần cố gắng”'} đã lưu trước đó.`,
    gone.length > 0 && `Không có điểm cho ${listedShort(gone)}, vì không còn trong danh sách lớp.`,
  ]
  return texts.filter(Boolean).join(' ')
}

/** Ends a turn, or its result, without recording it. */
export function dropTurn() {
  turn.value = null
}

/** For the teacher who closes the result. Points stay (DEC-004), which has to be said. */
export function closeResult() {
  const text = gradeText()
  dropTurn()
  if (text) showMessage(`Lượt không được ghi nhận. ${text}`)
}

export function leaveStage() {
  dropTurn()
  openGame.value = null
}

/**
 * Records the turn whose result is open and closes it. Returns false when its class is gone. The
 * message on screen then tells all that happened, so whoever has more to say must add to it.
 */
export function recordTurn(): boolean {
  const { schoolClass, settings, winners, perk } = turn.peek()!
  clearMessage()
  followOthers() // may show that data was lost
  const lost = gradeFate.peek()?.lost.length ? gradeText() : ''
  dropTurn()
  const current = appState.peek().classes.find(({ id }) => id === schoolClass.id)
  if (!current) {
    addMessage(`Lượt vừa rồi không được ghi nhận, vì lớp “${schoolClass.name}” đã bị xóa.`)
    return false
  }
  // A name that was corrected meanwhile belongs to a new student.
  const inClass = (one: Player) => current.students.some(({ id }) => id === one.id)
  const recorded = winners.filter(inClass)
  const gone = winners.filter((one) => !inClass(one))
  if (recorded.length > 0) {
    const card = perk ? `, với thẻ “${perk.title}”` : ''
    addMessage(`Đã ghi nhận lượt của ${listed(recorded, winners)}${card}.`)
    // When this cannot be saved, a message about that replaces the one above.
    markCalled(
      schoolClass.id,
      recorded.map(({ id }) => id),
      settings.noRepeat,
      perk?.title,
    )
  }
  if (gone.length > 0) {
    addMessage(`Không ghi nhận cho ${listed(gone, winners)}, vì không còn trong danh sách lớp.`)
  }
  if (lost) addMessage(lost)
  return true
}

const LIST = new Intl.ListFormat('vi')
/** Some of the picked students. Two with one name get their roll numbers, as in the result. */
export function listed(players: Player[], winners: Player[], field: 'name' | 'shortName' = 'name') {
  const isDouble = (one: Player) => winners.some((other) => other !== one && other.name === one.name)
  return LIST.format(players.map((one) => (isDouble(one) ? `${one[field]} (số ${one.number})` : one[field])))
}

/** The longest step between two pictures. Hidden pages get none, so the turn waits there. */
const MAX_STEP_MS = 250

// The only animation loop. Whatever ends the turn, the cleanup stops it in the same moment.
effect(() => {
  const running = turn.value
  if (!running || running.done) return
  const { seconds } = running.scene
  let last: number | undefined
  const step = (now: number) => {
    const passed = Math.min(now - (last ?? now), MAX_STEP_MS) / 1000
    last = now
    if (!drawerOpener.peek()) turnTime.value = Math.min(turnTime.peek() + passed, seconds)
    if (turnTime.peek() < seconds) {
      frame = requestAnimationFrame(step)
    } else {
      endDesignation(running.designated)
      turn.value = { ...running, done: true }
    }
  }
  let frame = requestAnimationFrame(step)
  return () => cancelAnimationFrame(frame)
})

effect(() => {
  const { id, name } = activeClass()
  const running = turn.peek()
  if (!running || running.done || running.schoolClass.id === id) return
  dropTurn()
  showMessage(`Lượt đang chạy đã bị hủy vì lớp đang mở là “${name}”.`)
})

/** The setting of the system. */
export const systemMotion = matchMedia('(prefers-reduced-motion: reduce)')

/** Whether still pictures take the place of motion. The app or the system can ask for it. */
const lessMotion = () => appState.value.settings.reduceMotion || systemMotion.matches

/** How strong shakes and flashes may be now. Beside still pictures there are none. */
export function effectStrength(): Strength {
  const { shake, reduceFlash } = appState.value.settings
  const still = lessMotion()
  return { shake: still ? 0 : shake / 100, flash: still || reduceFlash ? 0 : 1 }
}

/** The moment the stage shows. With reduced motion the picture changes only with the story text. */
export const shownTime = computed(() => {
  const time = turnTime.value
  const running = turn.value
  if (!running) return 0
  return lessMotion() ? beatAt(running.scene, time).at : time
})

/**
 * Whether the live text may be shown. With reduced motion a still picture stays for seconds, so
 * before the last story point a name beside it would look like the result.
 */
export const showsLabel = computed(
  () => !lessMotion() || shownTime.value === turn.value?.scene.beats.at(-1)!.at,
)

export function beatAt({ beats }: Scene, time: number) {
  return beats.filter(({ at }) => at <= time).at(-1)!
}
