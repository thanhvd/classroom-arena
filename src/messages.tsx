import { signal } from '@preact/signals'

const DISPLAY_MS = 8000

const message = signal<{ id: number; text: string } | null>(null)
let timer: number | undefined

/** Shows one short message; it replaces the message on screen and disappears by itself. */
export function showMessage(text: string) {
  clearTimeout(timer)
  message.value = { id: (message.peek()?.id ?? 0) + 1, text }
  timer = window.setTimeout(() => (message.value = null), DISPLAY_MS)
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
