import { computed, effect } from '@preact/signals'
import { drawerOpener } from './Drawer'
import type { Scene } from './games'
import { HEADINGS } from './Result'
import { play, prepareSound, silence, type SoundName } from './sound'
import { listed, openGame, turn, turnTime } from './turn'
import { hush, say } from './voice'

// Sound and voice of a turn. This is the only place that joins them; games and controls know nothing
// of it.

function quiet() {
  silence()
  hush()
}

// Opening a game is an action of the teacher, which browsers want before they allow sound.
effect(() => {
  if (openGame.value) prepareSound()
})

/** Differs when a turn starts, when its result opens and when that closes, but not in between. */
const part = computed(() => (turn.value ? `${turn.value.id} ${turn.value.done}` : ''))

// Whatever ends a part, the cleanup ends its sound and voice in the same moment.
effect(() => {
  if (!part.value) return
  const { scene, winners, done } = turn.peek()!
  if (done) {
    play('result')
    // Not earlier, and not from the story texts, which can name the picked students before this.
    say(`${HEADINGS[winners.length - 1]}: ${listed(winners, winners)}.`)
    return quiet
  }
  say(`Cả lớp chú ý! ${openGame.peek()!.title} bắt đầu.`)
  const stop = playAlong(scene)
  return () => {
    stop()
    quiet()
  }
})

/** Plays what lies between the last picture and the present one, each sound once. */
function playAlong({ beats, cues = [] }: Scene) {
  let last = -1
  return effect(() => {
    const now = turnTime.value
    const isDue = ({ at }: { at: number }) => at > last && at <= now
    const due = new Set<SoundName>()
    for (const { urgent } of beats.filter(isDue)) due.add(urgent ? 'urgent' : 'story')
    for (const { sound } of cues.filter(isDue)) if (sound) due.add(sound)
    last = now
    due.forEach(play)
  })
}

// The turn stands still while the settings are open or the page is hidden.
effect(() => {
  if (drawerOpener.value) quiet()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) quiet()
})
