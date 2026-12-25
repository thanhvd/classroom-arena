import { computed, effect, signal } from '@preact/signals'
import { drawerOpener } from './Drawer'
import type { Game, Player, Scene } from './games'
import { addMessage, clearMessage, showMessage } from './messages'
import { listNames } from './roster'
import { dealPerks, type Perk } from './perks'
import { designatedIds, drawStudents, eligibleStudents, endDesignation } from './selection'
import { activeClass, appState, markCalled, type SchoolClass, type Settings } from './state'
import { followOthers } from './storage'

/** Class and settings are those of the start; changes since then count from the next turn. */
export interface Turn {
  schoolClass: SchoolClass
  settings: Settings
  /** Ids of the designated students this turn uses up when it ends. */
  designated: string[]
  players: Player[]
  winners: Player[]
  scene: Scene
  /** Three face-down cards; none when they are turned off. */
  cards: Perk[]
  /** The chosen card. It is stored only when the turn is recorded. */
  perk: Perk | null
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
    schoolClass, settings, designated, players, winners, scene, cards, perk: null, done: false,
  }
  return true
}

/** Turns the cards of the open result over. The first choice is final. */
export function choosePerk(perk: Perk) {
  const current = turn.peek()
  if (current && !current.perk) turn.value = { ...current, perk }
}

/** Ends a turn, or its result, without recording anything. */
export function dropTurn() {
  turn.value = null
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
  dropTurn()
  clearMessage()
  followOthers() // may show that data was lost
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
    addMessage(`Đã ghi nhận lượt của ${listed(recorded)}${card}.`)
    // When this cannot be saved, a message about that replaces the one above.
    markCalled(
      schoolClass.id,
      recorded.map(({ id }) => id),
      settings.noRepeat,
      perk?.title,
    )
  }
  if (gone.length > 0) {
    addMessage(`Không ghi nhận cho ${listed(gone)}, vì không còn trong danh sách lớp.`)
  }
  return true
}

const LIST = new Intl.ListFormat('vi')
const listed = (players: Player[]) => LIST.format(players.map(({ name }) => name))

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

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

/** The moment the stage shows. With reduced motion the picture changes only with the story text. */
export const shownTime = computed(() => {
  const time = turnTime.value
  const running = turn.value
  if (!running) return 0
  return reducedMotion.matches ? beatAt(running.scene, time).at : time
})

/**
 * Whether the live text may be shown. With reduced motion a still picture stays for seconds, so
 * before the last story point a name beside it would look like the result.
 */
export const showsLabel = computed(
  () => !reducedMotion.matches || shownTime.value === turn.value?.scene.beats.at(-1)!.at,
)

export function beatAt({ beats }: Scene, time: number) {
  return beats.filter(({ at }) => at <= time).at(-1)!
}
