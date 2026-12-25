import type { Ref } from 'preact'
import { useLayoutEffect } from 'preact/hooks'
import { ClassSelect } from './ClassTab'
import { useDropRestOfDoubleClick } from './doubleClick'
import { openDrawer, TurnSizeOptions } from './Drawer'
import { fullscreenSupported, isFullscreen, toggleFullscreen } from './fullscreen'
import { GAMES, type Game } from './games'
import { FullscreenIcon, MoonIcon, SettingsIcon, SoundIcon } from './icons'
import { PRODUCT_NAME } from './product'
import { eligibleStudents, nobodyLeftText } from './selection'
import { activeClass, appState, changeSettings } from './state'
import { openGame } from './turn'

export function Lobby() {
  const current = activeClass()
  const guard = useDropRestOfDoubleClick()

  // Back from a stage: the focus was in it.
  useLayoutEffect(() => {
    if (lastGame) document.getElementById(`game-${lastGame.id}`)!.focus()
  }, [])

  return (
    <div class="lobby" {...guard}>
      <header class="lobby-header">
        <div>
          <h1>{PRODUCT_NAME}</h1>
          <p class="soft">Chọn học sinh lên bảng bằng một trò chơi ngắn</p>
        </div>
        <div class="toolbar" role="group" aria-label="Công cụ">
          <ClassSelect />
          <div
            class="turn-size"
            role="radiogroup"
            aria-label="Số học sinh mỗi lượt"
            title="Số học sinh mỗi lượt"
          >
            <span aria-hidden="true">HS/lượt</span>
            <TurnSizeOptions />
          </div>
          <p class="count">
            <CallableCount />
          </p>
          <AppControls />
        </div>
      </header>

      {eligibleStudents(current, appState.value.settings).length === 0 && (
        <p class="error">{nobodyLeftText(current)}</p>
      )}
      <p class="privacy">
        <strong>Dữ liệu ở lại máy này.</strong> Mọi thứ chỉ được lưu trong trình duyệt này, trên
        thiết bị này, và không được gửi đi đâu.
      </p>

      <section class="games" aria-labelledby="games-title">
        <h2 id="games-title">Trò chơi</h2>
        <ul>
          {GAMES.map((game, i) => (
            <li key={game.id}>
              <button
                type="button"
                class="card"
                id={`game-${game.id}`}
                onClick={() => {
                  lastGame = game
                  openGame.value = game
                }}
              >
                <game.Icon />
                <span class="card-tag">
                  {String(i + 1).padStart(2, '0')} · {game.tag}
                </span>
                <strong>{game.title}</strong>
                <span>{game.description}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      {/* Seen only while there are cards below the edge of the screen; screen readers have the list. */}
      <p class="more-games" aria-hidden="true">
        ↓ Còn trò chơi ở dưới
      </p>
    </div>
  )
}

/** The game opened last; its card gets the focus back. */
let lastGame: Game | null = null

export function CallableCount() {
  const current = activeClass()
  const eligible = eligibleStudents(current, appState.value.settings).length
  const absent = current.students.filter((student) => student.absent).length
  return (
    <>
      Có thể gọi {eligible}/{current.students.length} em{absent > 0 && ` (vắng ${absent})`}
    </>
  )
}

/** Theme, sound, fullscreen and settings, for lobby and stage. */
export function AppControls({ settingsButton }: { settingsButton?: Ref<HTMLButtonElement> }) {
  const { theme, sound } = appState.value.settings
  const dark = theme === 'dark'
  return (
    <>
      <button
        type="button"
        class="button icon-button"
        aria-label="Dùng giao diện tối"
        title="Dùng giao diện tối"
        aria-pressed={dark}
        onClick={() => changeSettings({ theme: dark ? 'light' : 'dark' })}
      >
        <MoonIcon />
      </button>
      <button
        type="button"
        class="button icon-button"
        aria-label="Bật âm thanh"
        title={sound ? 'Tắt âm thanh' : 'Bật âm thanh'}
        aria-pressed={sound}
        onClick={() => changeSettings({ sound: !sound })}
      >
        <SoundIcon on={sound} />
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
        aria-label="Cài đặt"
        ref={settingsButton}
        onClick={(event) => openDrawer(event.currentTarget)}
      >
        <SettingsIcon />
        <span class="wide">Cài đặt</span>
      </button>
    </>
  )
}
