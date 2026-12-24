import { useRef } from 'preact/hooks'

/**
 * For whatever opens on a click. The second half of a double click lands on what has just opened
 * under the pointer. Such a click is dropped; the first new press is the teacher's own.
 */
export function useDropRestOfDoubleClick() {
  const pressed = useRef(false)
  const drop = (event: MouseEvent) => {
    if (event.detail > 1 && !pressed.current) {
      event.preventDefault()
      event.stopPropagation()
    } else {
      pressed.current = true
    }
  }
  return { onMouseDownCapture: drop, onClickCapture: drop }
}
