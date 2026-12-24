/** Runs the action on a single key, but never while the teacher types or uses a browser shortcut. */
export function addShortcut(key: string, action: () => void) {
  window.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() !== key || event.repeat) return
    if (event.ctrlKey || event.altKey || event.metaKey || isTextField(event.target)) return
    action()
  })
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
