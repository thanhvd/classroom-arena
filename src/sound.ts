import { effect } from '@preact/signals'
import { appState } from './state'

/** Pitch in hertz; start, and length in seconds; loudness from 0 to 1; shape of the wave. */
type Tone = [pitch: number, start: number, length: number, loudness: number, shape?: OscillatorType]

const SOUNDS = {
  /** A new story text. */
  story: [[523, 0, 0.14, 0.2], [784, 0.09, 0.2, 0.2]],
  /** An urgent one. */
  urgent: [[233, 0, 0.18, 0.3, 'triangle'], [233, 0.22, 0.18, 0.3, 'triangle'], [196, 0.44, 0.35, 0.3, 'triangle']],
  /** The result opens. */
  result: [[523, 0, 0.18, 0.2], [659, 0.12, 0.18, 0.2], [784, 0.24, 0.18, 0.2], [1047, 0.36, 0.5, 0.25]],
  /** Something small passes. */
  tick: [[1500, 0, 0.03, 0.12, 'triangle']],
  /** Something heavier bounces off. */
  bump: [[160, 0, 0.12, 0.3, 'triangle']],
  /** A duck. */
  quack: [[610, 0, 0.09, 0.07, 'sawtooth'], [470, 0.07, 0.14, 0.09, 'sawtooth']],
  /** An alarm clock. */
  ring: [
    [1319, 0, 0.09, 0.2, 'triangle'], [1661, 0.07, 0.09, 0.2, 'triangle'], [1319, 0.14, 0.09, 0.2, 'triangle'],
    [1661, 0.21, 0.09, 0.2, 'triangle'], [1319, 0.28, 0.09, 0.2, 'triangle'], [1661, 0.35, 0.2, 0.2, 'triangle'],
  ],
  /** Somebody giggles. */
  giggle: [[880, 0, 0.08, 0.15], [1109, 0.1, 0.08, 0.15], [988, 0.2, 0.08, 0.15], [1319, 0.3, 0.14, 0.15]],
  /** The last seconds of the answer clock. */
  beep: [[880, 0, 0.12, 0.3]],
  /** The end of the answer clock. */
  over: [[440, 0, 1, 0.3, 'triangle'], [330, 0, 1, 0.3, 'triangle']],
} satisfies Record<string, Tone[]>

export type SoundName = keyof typeof SOUNDS

let context: AudioContext | undefined
/** Everything that is playing or scheduled goes through this node. */
let output: GainNode | undefined

/**
 * Makes the browser ready for sound. Browsers want an action of the teacher before that. May throw
 * when the browser has no sound.
 */
function wake() {
  context ??= new AudioContext()
  if (context.state !== 'running') void context.resume().catch(() => {})
  return context
}

/** So that the first sound of a turn does not have to wait. */
export function prepareSound() {
  if (!appState.peek().settings.sound) return
  try {
    wake()
  } catch {
    // A turn goes on without sound.
  }
}

/** Plays at once, if sound is on and the browser allows it. */
export function play(name: SoundName) {
  if (!appState.peek().settings.sound) return
  try {
    const audio = wake()
    // Sounds that still wait for the browser would all be heard at once later.
    if (audio.state !== 'running') silence()
    if (!output) {
      output = audio.createGain()
      output.connect(audio.destination)
    }
    const tones: Tone[] = SOUNDS[name]
    for (const [pitch, start, length, loudness, shape = 'sine'] of tones) {
      const from = audio.currentTime + start
      const tone = audio.createOscillator()
      const volume = audio.createGain()
      tone.type = shape
      tone.frequency.value = pitch
      // A soft start and end, without a crack.
      volume.gain.setValueAtTime(0, from)
      volume.gain.linearRampToValueAtTime(loudness, from + 0.005)
      volume.gain.exponentialRampToValueAtTime(0.001, from + length)
      tone.connect(volume).connect(output)
      tone.start(from)
      tone.stop(from + length)
    }
  } catch {
    // A turn goes on without sound.
  }
}

/** Ends all sounds in the same moment, also those that have not begun yet. */
export function silence() {
  output?.disconnect()
  output = undefined
}

effect(() => {
  if (!appState.value.settings.sound) silence()
})
