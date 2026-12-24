import { ClassSelect } from './ClassTab'
import { openDrawer } from './Drawer'
import { fullscreenSupported, isFullscreen, toggleFullscreen } from './fullscreen'
import { FullscreenIcon, MoonIcon, SettingsIcon } from './icons'
import { PRODUCT_NAME } from './product'
import { appState, setTheme } from './state'

export function Lobby() {
  const dark = appState.value.settings.theme === 'dark'
  return (
    <div class="lobby">
      <header class="lobby-header">
        <div>
          <h1>{PRODUCT_NAME}</h1>
          <p class="soft">Chọn học sinh lên bảng bằng một trò chơi ngắn</p>
        </div>
        <div class="toolbar" role="group" aria-label="Công cụ">
          <ClassSelect />
          <button
            type="button"
            class="button icon-button"
            aria-label="Dùng giao diện tối"
            title="Dùng giao diện tối"
            aria-pressed={dark}
            onClick={() => setTheme(dark ? 'light' : 'dark')}
          >
            <MoonIcon />
          </button>
          {fullscreenSupported && (
            <button
              type="button"
              class="button icon-button"
              aria-label="Mở toàn màn hình"
              title="Mở toàn màn hình (phím F)"
              aria-pressed={isFullscreen.value}
              onClick={toggleFullscreen}
            >
              <FullscreenIcon />
            </button>
          )}
          <button
            type="button"
            class="button primary"
            aria-haspopup="dialog"
            onClick={(event) => openDrawer(event.currentTarget)}
          >
            <SettingsIcon />
            Cài đặt
          </button>
        </div>
      </header>

      <p class="privacy">
        <strong>Dữ liệu ở lại máy này.</strong> Mọi thứ chỉ được lưu trong trình duyệt này, trên
        thiết bị này, và không được gửi đi đâu.
      </p>

      <section class="board" aria-labelledby="games-title">
        <h2 id="games-title">Trò chơi</h2>
        <p>Chưa có trò chơi nào. Khi có, mỗi trò chơi sẽ là một thẻ ở đây.</p>
      </section>
    </div>
  )
}
