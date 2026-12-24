/**
 * Runs the action on a single key, but never while the teacher types or uses a browser shortcut.
 * Space belongs to any control that has the focus. Returns a function that ends it.
 */
export function addShortcut(key: string, action: (event: KeyboardEvent) => void) {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key.toLowerCase() !== key || event.repeat) return
    if (event.ctrlKey || event.altKey || event.metaKey || isTextField(event.target)) return
    if (key === ' ' && isControl(event.target)) return
    action(event)
  }
  window.addEventListener('keydown', onKeyDown)
  return () => window.removeEventListener('keydown', onKeyDown)
}

function isControl(target: EventTarget | null) {
  return target instanceof Element && target.matches('button, input, select, textarea, summary, a')
}

function isTextField(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.matches(
        'textarea, select, input:not([type=radio], [type=checkbox], [type=range], [type=button])',
      ))
  )
}
