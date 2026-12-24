import { useRef } from 'preact/hooks'

/**
 * For whatever opens or changes on a click. The second half of a double click lands on what is new
 * under the pointer. Such a click is dropped; the first new press is the teacher's own. `shown` is
 * a value that differs whenever something else is shown.
 *
 * In the same way a held Enter key presses only once. Its repeats would press whatever has the focus
 * by then.
 */
export function useDropRestOfDoubleClick(shown: unknown = true) {
  const pressedOn = useRef<unknown>(undefined)
  const drop = (event: MouseEvent) => {
    if (event.detail > 1 && pressedOn.current !== shown) {
      event.preventDefault()
      event.stopPropagation()
    } else {
      pressedOn.current = shown
    }
  }
  const dropRepeat = (event: KeyboardEvent) => {
    if (!event.repeat || event.key !== 'Enter' || event.target instanceof HTMLTextAreaElement) return
    event.preventDefault()
    event.stopPropagation()
  }
  return { onMouseDownCapture: drop, onClickCapture: drop, onKeyDownCapture: dropRepeat }
}
