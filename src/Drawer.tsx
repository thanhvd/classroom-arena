import { signal } from '@preact/signals'
import type { ComponentChildren } from 'preact'
import { useId, useLayoutEffect, useRef } from 'preact/hooks'
import { ClassTab } from './ClassTab'
import { dialogOpen } from './Dialog'
import { useDropRestOfDoubleClick } from './doubleClick'
import { fullscreenSupported, isFullscreen, toggleFullscreen } from './fullscreen'
import { CloseIcon } from './icons'
import { QuestionTab } from './QuestionTab'
import { appState, changeSettings, TURN_SECONDS, TURN_SIZES, type Theme } from './state'
import { latestCopy } from './storage'

/** Index in TABS; remembered until the page is closed. */
const openTab = signal(0)

/** The control that opened the drawer and gets the focus back; null while the drawer is closed. */
export const drawerOpener = signal<HTMLElement | null>(null)

/** Opens on the last used tab. */
export function openDrawer(opener: HTMLElement) {
  drawerOpener.value = opener
}

export function openClassSettings(opener: HTMLElement) {
  openTab.value = 0
  openDrawer(opener)
}

function closeDrawer() {
  drawerOpener.value = null
}

const THEME_OPTIONS: [Theme, string][] = [
  ['light', 'Sáng'],
  ['dark', 'Tối'],
]

const TABS = [
  ['Lớp học', ClassTab],
  ['Câu hỏi', QuestionTab],
  ['Hiển thị & luật', DisplayTab],
] as const

const COPY_TIME = new Intl.DateTimeFormat('vi', { dateStyle: 'short', timeStyle: 'short' })

export function Drawer() {
  const closeButton = useRef<HTMLButtonElement>(null)
  const guard = useDropRestOfDoubleClick()
  const copy = latestCopy()
  const Content = TABS[openTab.value]![1]

  useLayoutEffect(() => {
    closeButton.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      // While composing Vietnamese letters, Esc belongs to the input method.
      if (event.key === 'Escape' && !event.isComposing && !dialogOpen()) closeDrawer()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div {...guard}>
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
        <Tabs />
        <div class="drawer-body" role="tabpanel" id="tab-panel" aria-labelledby={`tab-${openTab}`}>
          {copy && (
            <p class="note">
              Trên máy này có bản sao của dữ liệu cũ mà ứng dụng không đọc được, tạo lúc{' '}
              {COPY_TIME.format(copy)}. Bản sao sẽ mất nếu xóa dữ liệu của trình duyệt.
            </p>
          )}
          <Content />
        </div>
      </div>
    </div>
  )
}

function Tabs() {
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return
    openTab.value = (openTab.value + step + TABS.length) % TABS.length
    document.getElementById(`tab-${openTab}`)!.focus()
  }
  return (
    <div class="tabs" role="tablist" aria-label="Nhóm cài đặt" onKeyDown={onKeyDown}>
      {TABS.map(([label], i) => (
        <button
          type="button"
          class="tab"
          role="tab"
          key={label}
          id={`tab-${i}`}
          aria-controls="tab-panel"
          aria-selected={openTab.value === i}
          tabIndex={openTab.value === i ? 0 : -1}
          onClick={() => (openTab.value = i)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

interface OptionsProps<T> {
  options: readonly (readonly [T, string])[]
  value: T
  onSelect: (value: T) => void
}

/** One choice out of a few. The element around it gives the group its name. */
function Options<T extends string | number>({ options, value, onSelect }: OptionsProps<T>) {
  const name = useId() // the same choice can be in the lobby and in the drawer
  return (
    <div class="options">
      {options.map(([option, label]) => (
        <label class="option" key={option}>
          <input
            type="radio"
            name={name}
            checked={option === value}
            onChange={() => onSelect(option)}
          />
          {label}
        </label>
      ))}
    </div>
  )
}

const TURN_SIZE_OPTIONS = TURN_SIZES.map((size) => [size, String(size)] as const)

export function TurnSizeOptions() {
  return (
    <Options
      options={TURN_SIZE_OPTIONS}
      value={appState.value.settings.turnSize}
      onSelect={(turnSize) => changeSettings({ turnSize })}
    />
  )
}

const TURN_LENGTH_OPTIONS = TURN_SECONDS.map((seconds) => [seconds, `${seconds} giây`] as const)

interface SwitchProps {
  on: boolean
  onToggle: () => void
  children: ComponentChildren
}

function Switch({ on, onToggle, children }: SwitchProps) {
  return (
    <button type="button" class="group switch" role="switch" aria-checked={on} onClick={onToggle}>
      <span class="switch-label">{children}</span>
      <span class="switch-track" />
    </button>
  )
}

function DisplayTab() {
  const { theme, turnSeconds, noRepeat, perks } = appState.value.settings
  return (
    <>
      <fieldset class="group">
        <legend>Giao diện</legend>
        <Options
          options={THEME_OPTIONS}
          value={theme}
          onSelect={(chosen) => changeSettings({ theme: chosen })}
        />
      </fieldset>
      {fullscreenSupported && (
        <Switch on={isFullscreen.value} onToggle={toggleFullscreen}>
          Mở toàn màn hình (phím&nbsp;F)
        </Switch>
      )}
      <fieldset class="group">
        <legend>Số học sinh mỗi lượt</legend>
        <TurnSizeOptions />
      </fieldset>
      <fieldset class="group">
        <legend>Độ dài một lượt</legend>
        <Options
          options={TURN_LENGTH_OPTIONS}
          value={turnSeconds}
          onSelect={(chosen) => changeSettings({ turnSeconds: chosen })}
        />
      </fieldset>
      <Switch on={noRepeat} onToggle={() => changeSettings({ noRepeat: !noRepeat })}>
        Không gọi lại em đã lên bảng
      </Switch>
      <Switch on={perks} onToggle={() => changeSettings({ perks: !perks })}>
        Chọn thẻ may mắn sau mỗi lượt
      </Switch>
      <p class="soft">Số học sinh, độ dài lượt, cách gọi và thẻ may mắn áp dụng cho mọi lớp.</p>
    </>
  )
}
