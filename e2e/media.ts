import type { Page } from '@playwright/test'

// Stand-ins for the sound and the voice of the browser. They remember what they were given, follow
// the stopped time of the tests, and tell what would be heard at this moment.

interface Tone {
  pitch: number
  /** Milliseconds, as `performance.now()` counts them. */
  from: number
  to: number
}

export interface Voice {
  name: string
  lang: string
  localService: boolean
}
export const LINH: Voice = { name: 'Linh', lang: 'vi-VN', localService: true }
export const ONLINE: Voice = { name: 'Trực tuyến', lang: 'vi-VN', localService: false }
export const ENGLISH: Voice = { name: 'English', lang: 'en-US', localService: true }

/** `works`: it starts when asked. `missing`: the browser has none. `throws`: it fails when asked. `refuses`: it never starts. */
export type Sound = 'works' | 'missing' | 'throws' | 'refuses'

/** Call this before the page is opened. Without voices the browser has no speech at all. */
export async function listen(page: Page, { sound = 'works' as Sound, voices = [] as Voice[] | null } = {}) {
  await page.addInitScript(
    ([sound, voices]) => {
      const media = { contexts: 0, tones: [] as (Tone & { node: object })[], spoken: [] as object[], now: null as string | null, stops: 0 }
      const cutOff = new Set<object>()
      const now = () => performance.now()
      class Node {
        to: Node | undefined
        connect(to: Node) {
          this.to = to
          return to
        }
        disconnect() {
          cutOff.add(this)
        }
      }
      class Volume extends Node {
        gain = { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }
      }
      class Oscillator extends Node {
        type = 'sine'
        frequency = { value: 0 }
        tone!: Tone
        start(from: number) {
          this.tone = { pitch: this.frequency.value, from: from * 1000, to: Infinity }
          media.tones.push(Object.assign(this.tone, { node: this }))
        }
        stop(to: number) {
          this.tone.to = to * 1000
        }
      }
      let audio: FakeAudio | undefined
      class FakeAudio {
        destination = new Node()
        state = 'suspended'
        constructor() {
          audio = this
          media.contexts++
          if (sound === 'throws') throw new DOMException('no device', 'NotSupportedError')
        }
        get currentTime() {
          return now() / 1000
        }
        resume() {
          if (sound === 'works') {
            this.state = 'running'
            return Promise.resolve()
          }
          return Promise.reject(new DOMException('refused', 'NotAllowedError'))
        }
        createGain() {
          return new Volume()
        }
        createOscillator() {
          return new Oscillator()
        }
      }
      const speech = {
        voices,
        onvoiceschanged: null as (() => void) | null,
        getVoices: () => speech.voices,
        current: null as Sentence | null,
        speak(sentence: Sentence) {
          speech.current = sentence
          media.spoken.push({ text: sentence.text, voice: sentence.voice?.name ?? 'left to the browser', at: now() })
          media.now = sentence.text
        },
        cancel() {
          media.now = null
          media.stops++
        },
      }
      class Sentence {
        voice = null as Voice | null
        onend: (() => void) | null = null
        onerror: (() => void) | null = null
        constructor(public text: string) {}
      }
      const replace = (name: string, value: unknown) => Object.defineProperty(window, name, { value, configurable: true })
      replace('AudioContext', sound === 'missing' ? undefined : FakeAudio)
      replace('speechSynthesis', voices ? speech : undefined)
      replace('SpeechSynthesisUtterance', voices ? Sentence : undefined)
      Object.assign(window, {
        media,
        /** Tones that are heard now or later, unless somebody ends them. For a browser that refuses: that wait. */
        sounding: () => {
          if (sound === 'works' && audio?.state !== 'running') return []
          const isCut = (node: Node | undefined): boolean => node !== undefined && (cutOff.has(node) || isCut(node.to))
          return media.tones.filter(({ node, to }) => to > now() && !isCut(node as Node)).map(({ pitch }) => pitch)
        },
        reportVoices: (list: Voice[], tell: boolean) => {
          speech.voices = list
          if (tell) speech.onvoiceschanged?.()
        },
        endSentence: (how: 'onend' | 'onerror') => {
          media.now = null
          speech.current![how]?.()
        },
      })
    },
    [sound, voices] as const,
  )
}

/** What is to be heard at this moment. */
export const heardNow = (page: Page) =>
  page.evaluate(() => ({ tones: (window as any).sounding() as number[], voice: (window as any).media.now as string | null }))

export const SILENT = { tones: [], voice: null }

/** All tones so far, with the time they begin. */
export const tones = (page: Page) =>
  page.evaluate(() => (window as any).media.tones.map(({ pitch, from }: Tone) => ({ pitch, from })) as Omit<Tone, 'to'>[])

/** All sentences so far. */
export const spoken = (page: Page) =>
  page.evaluate(() => (window as any).media.spoken as { text: string; voice: string; at: number }[])

export const contexts = (page: Page) => page.evaluate(() => (window as any).media.contexts as number)

/** Some browsers do not tell the page that there are new voices. */
export const reportVoices = (page: Page, voices: Voice[], { tell = true } = {}) =>
  page.evaluate(([list, tell]) => (window as any).reportVoices(list, tell), [voices, tell] as const)

/** The present sentence has been spoken, or has failed. */
export const endSentence = (page: Page, how: 'onend' | 'onerror') => page.evaluate((how) => (window as any).endSentence(how), how)

/** How often the browser was asked to stop speaking. */
export const stops = (page: Page) => page.evaluate(() => (window as any).media.stops as number)
