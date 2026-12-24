import { signal } from '@preact/signals'
import { showMessage } from './messages'

export const fullscreenSupported = Boolean(document.fullscreenEnabled)
export const isFullscreen = signal(false)

// The browser can leave fullscreen without us (Esc, its own menu), so its event is the only source.
document.addEventListener('fullscreenchange', () => {
  isFullscreen.value = document.fullscreenElement !== null
})

export async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    showMessage('Trình duyệt này không cho mở toàn màn hình.')
  }
}
