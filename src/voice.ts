import { effect, signal } from '@preact/signals'
import { appState } from './state'

const speech = window.speechSynthesis as SpeechSynthesis | undefined

/**
 * A Vietnamese voice that works on this device. Other voices send the text to a server, and the text
 * holds names of students.
 */
function localVoice() {
  try {
    return speech?.getVoices().find(({ localService, lang }) => localService === true && /^vi\b/i.test(lang.replace('_', '-')))
  } catch {
    return undefined
  }
}

/** Whether there is such a voice, as far as the browser has told. */
export const hasVoice = signal(false)

/** Browsers can report their voices late, and some do so without the event below. */
export function lookForVoice() {
  hasVoice.value = localVoice() !== undefined
}
lookForVoice()
if (speech) speech.onvoiceschanged = lookForVoice

/** What is being spoken. */
let current: SpeechSynthesisUtterance | null = null

/** Speaks if the voice is on. Without a voice on the device it does nothing. */
export function say(text: string) {
  if (!appState.peek().settings.voice) return
  // Looked for anew: a voice that is gone would be replaced by any other one, also an online one.
  const voice = localVoice()
  if (!voice) return
  try {
    const sentence = new SpeechSynthesisUtterance(text)
    sentence.voice = voice
    sentence.lang = voice.lang
    sentence.onend = sentence.onerror = () => {
      if (current === sentence) current = null
    }
    speech!.speak(sentence)
    current = sentence
  } catch {
    // A turn goes on without a voice.
  }
}

/** Stops in the same moment; the rest is not spoken later. */
export function hush() {
  if (!current) return // some browsers drop a sentence that follows a needless stop
  current = null
  speech!.cancel()
}

effect(() => {
  if (!appState.value.settings.voice) hush()
})
