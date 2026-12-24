import { signal } from '@preact/signals'
import { useLayoutEffect, useRef } from 'preact/hooks'
import { fullscreenSupported, isFullscreen, toggleFullscreen } from './fullscreen'
import { CloseIcon } from './icons'
import { appState, setTheme, type Theme } from './state'

/** The control that opened the drawer and gets the focus back; null while the drawer is closed. */
export const drawerOpener = signal<HTMLElement | null>(null)

export function openDrawer(opener: HTMLElement) {
  drawerOpener.value = opener
}

function closeDrawer() {
  drawerOpener.value = null
}

const THEME_OPTIONS: [Theme, string][] = [
  ['light', 'Sáng'],
  ['dark', 'Tối'],
]

export function Drawer() {
  const closeButton = useRef<HTMLButtonElement>(null)
  const pressed = useRef(false)

  // The second half of a double click on the settings control lands on whatever has just opened
  // under the pointer. Such a click is dropped; the first new press is the teacher's own.
  const dropRestOfDoubleClick = (event: MouseEvent) => {
    if (event.detail > 1 && !pressed.current) {
      event.preventDefault()
      event.stopPropagation()
    } else {
      pressed.current = true
    }
  }

  useLayoutEffect(() => {
    closeButton.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeDrawer()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div onMouseDownCapture={dropRestOfDoubleClick} onClickCapture={dropRestOfDoubleClick}>
      <div class="backdrop" onClick={closeDrawer} />
      {/* No aria-modal: the page behind is inert already, and aria-modal would also hide the
          message area from some screen readers. */}
      <div class="drawer" role="dialog" aria-labelledby="drawer-title">
        <header class="drawer-header">
          <h2 id="drawer-title">Cài đặt</h2>
          <button
            type="button"
            class="button icon-button"
            aria-label="Đóng cài đặt"
            title="Đóng cài đặt"
            ref={closeButton}
            onClick={closeDrawer}
          >
            <CloseIcon />
          </button>
        </header>
        <div class="drawer-body">
          <fieldset class="group">
            <legend>Giao diện</legend>
            <div class="options">
              {THEME_OPTIONS.map(([theme, label]) => (
                <label class="option" key={theme}>
                  <input
                    type="radio"
                    name="theme"
                    checked={appState.value.settings.theme === theme}
                    onChange={() => setTheme(theme)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          {fullscreenSupported && (
            <button
              type="button"
              class="group switch"
              role="switch"
              aria-checked={isFullscreen.value}
              onClick={toggleFullscreen}
            >
              <span class="switch-label">Mở toàn màn hình (phím&nbsp;F)</span>
              <span class="switch-track" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
