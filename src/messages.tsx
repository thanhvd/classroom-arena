import { signal } from '@preact/signals'

const DISPLAY_MS = 8000
/** For long texts: slow enough to read them while the class talks. */
const MS_PER_LETTER = 60

const message = signal<{ id: number; text: string } | null>(null)
let timer: number | undefined

/** Shows one short message; it replaces the message on screen and disappears by itself. */
export function showMessage(text: string) {
  clearTimeout(timer)
  message.value = { id: (message.peek()?.id ?? 0) + 1, text }
  timer = window.setTimeout(() => (message.value = null), Math.max(DISPLAY_MS, text.length * MS_PER_LETTER))
}

/** For a second fact from the same action: it is shown together with the message on screen. */
export function addMessage(text: string) {
  showMessage([message.peek()?.text, text].filter(Boolean).join(' '))
}

export function clearMessage() {
  clearTimeout(timer)
  message.value = null
}

/** Must stay outside inert content, otherwise screen readers do not announce messages. */
export function MessageArea() {
  const current = message.value
  return (
    <div class="messages" role="status">
      {/* The key makes a new element, so that the same text twice is announced twice. */}
      {current && <p key={current.id}>{current.text}</p>}
    </div>
  )
}
