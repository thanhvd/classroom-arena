import { signal } from '@preact/signals'
import type { ComponentChildren } from 'preact'
import { useId, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { ClassTab } from './ClassTab'
import { Dialog, dialogOpen } from './Dialog'
import { useDropRestOfDoubleClick } from './doubleClick'
import { download } from './download'
import { fullscreenSupported, isFullscreen, toggleFullscreen } from './fullscreen'
import { CloseIcon } from './icons'
import { showMessage } from './messages'
import { QuestionTab } from './QuestionTab'
import {
  ANSWER_SECONDS, appState, changeSettings, SHAKE_STEP, TEXT_SIZES, TURN_SECONDS, TURN_SIZES, type Theme,
} from './state'
import { unreadableCopies } from './storage'
import { systemMotion } from './turn'
import { hasVoice, lookForVoice } from './voice'

/** Index in TABS; remembered until the page is closed. */
const openTab = signal(0)

/** The control that opened the drawer and gets the focus back; null while the drawer is closed. */
export const drawerOpener = signal<HTMLElement | null>(null)

/** The id of the title at which the open drawer has started, if not at its top. */
let startTitle: string | undefined

/** Opens on the last used tab. */
export function openDrawer(opener: HTMLElement) {
  startTitle = undefined
  drawerOpener.value = opener
}

/** Opens on the class tab, at the part with this title. */
export function openClassSettings(opener: HTMLElement, titleId: string) {
  openTab.value = 0
  startTitle = titleId
  drawerOpener.value = opener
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

/** Down to the millisecond, which no two copies share. */
const EXACT = {
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3,
} as const
const COPY_TIME = new Intl.DateTimeFormat('vi', EXACT)
/** Swedish writes 2026-12-25 14:30:05,000, which sorts well in a folder. */
const FILE_TIME = new Intl.DateTimeFormat('sv', EXACT)

export function Drawer() {
  const closeButton = useRef<HTMLButtonElement>(null)
  const guard = useDropRestOfDoubleClick()
  const Content = TABS[openTab.value]![1]

  useLayoutEffect(() => {
    const title = startTitle && document.getElementById(startTitle)
    if (title) {
      // Not on a control: the key that asked for a turn is easily pressed twice.
      title.focus({ preventScroll: true })
      title.closest('section')!.scrollIntoView()
    } else closeButton.current!.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      // Space would scroll away the part whose title has just got the focus.
      if (event.key === ' ' && event.target instanceof HTMLHeadingElement) event.preventDefault()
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
        {/* The key makes a new element, which starts at its top. */}
        <div key={openTab.value} class="drawer-body" role="tabpanel" id="tab-panel" aria-labelledby={`tab-${openTab}`}>
          <Copies onLastGone={() => closeButton.current!.focus()} />
          <Content />
        </div>
      </div>
    </div>
  )
}

/** Copies of unreadable data. They can hold names of students, so the teacher can remove them. */
function Copies({ onLastGone }: { onLastGone: () => void }) {
  const [copies, setCopies] = useState(unreadableCopies)
  const [deleting, setDeleting] = useState<(typeof copies)[number] | null>(null)
  const title = useRef<HTMLParagraphElement>(null)
  if (copies.length === 0) return null

  const save = ({ key, time }: (typeof copies)[number]) => {
    const text = localStorage.getItem(key)
    if (text === null) {
      showMessage('Bản sao này đã bị xóa ở một cửa sổ khác.')
      return setCopies(unreadableCopies())
    }
    const name = `DuLieuCu_${FILE_TIME.format(time).replace(' ', '_').replace(/[:,]/g, '-')}.txt`
    download(name, text)
    showMessage(`Đã tải bản sao xuống thành tệp “${name}”.`)
  }

  return (
    <div class="note stack">
      <p tabIndex={-1} ref={title}>
        Trên máy này có bản sao của dữ liệu cũ mà ứng dụng không đọc được. Bản sao có thể chứa họ tên
        học sinh, và sẽ mất nếu xóa dữ liệu của trình duyệt.
      </p>
      <ul class="copies">
        {copies.map((copy) => {
          const time = COPY_TIME.format(copy.time)
          return (
            <li key={copy.key}>
              <span>Tạo lúc {time}</span>
              <div class="buttons">
                <button
                  type="button"
                  class="button"
                  aria-label={`Tải xuống bản sao tạo lúc ${time}`}
                  onClick={() => save(copy)}
                >
                  Tải xuống
                </button>
                <button
                  type="button"
                  class="button"
                  aria-label={`Xóa bản sao tạo lúc ${time}`}
                  onClick={() => setDeleting(copy)}
                >
                  Xóa
                </button>
              </div>
            </li>
          )
        })}
      </ul>
      {deleting && (
        <Dialog
          title={`Xóa bản sao tạo lúc ${COPY_TIME.format(deleting.time)}?`}
          action="Xóa bản sao"
          onAction={() => {
            localStorage.removeItem(deleting.key)
            showMessage('Đã xóa bản sao.')
          }}
          onClose={() => {
            setDeleting(null)
            const left = unreadableCopies()
            if (left.length === copies.length) return
            setCopies(left)
            // The button that had the focus is gone.
            if (left.length > 0) title.current!.focus()
            else onLastGone()
          }}
        >
          <p>
            Tên lớp, họ tên, điểm và câu hỏi trong bản sao này sẽ mất, không lấy lại được. Nếu còn cần,
            hãy tải xuống trước.
          </p>
        </Dialog>
      )}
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
const TEXT_SIZE_OPTIONS = TEXT_SIZES.map((size) => [size, `${size}%`] as const)
const ANSWER_TIME_OPTIONS = ANSWER_SECONDS.map((seconds) => [seconds, `${seconds} giây`] as const)

interface SwitchProps {
  on: boolean
  onToggle: () => void
  /** Read out with the switch. */
  note?: string | false
  children: ComponentChildren
}

function Switch({ on, onToggle, note, children }: SwitchProps) {
  const noteId = useId()
  return (
    <div class="stack">
      <button
        type="button"
        class="group switch"
        role="switch"
        aria-checked={on}
        aria-describedby={note ? noteId : undefined}
        onClick={onToggle}
      >
        <span class="switch-label">{children}</span>
        <span class="switch-track" />
      </button>
      {note && (
        <p class="note" id={noteId}>
          {note}
        </p>
      )}
    </div>
  )
}

function ShakeSlider() {
  const { shake } = appState.value.settings
  const id = useId()
  return (
    <div class="group slider">
      <label for={id}>Độ rung của hình</label>
      <span aria-hidden="true">{shake}%</span>
      <input
        type="range"
        id={id}
        min={0}
        max={100}
        step={SHAKE_STEP}
        value={shake}
        aria-valuetext={`${shake}%`}
        onInput={(event) => changeSettings({ shake: Number(event.currentTarget.value) })}
      />
    </div>
  )
}

function DisplayTab() {
  const {
    theme, turnSeconds, noRepeat, perks, answerSeconds, sound, voice, textSize, overscan, reduceFlash, reduceMotion,
  } = appState.value.settings
  useLayoutEffect(lookForVoice, [])
  return (
    <>
      <h3>Màn hình</h3>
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
        <legend>Cỡ chữ</legend>
        <Options
          options={TEXT_SIZE_OPTIONS}
          value={textSize}
          onSelect={(chosen) => changeSettings({ textSize: chosen })}
        />
        {/* The style sheet decides whether it applies. */}
        <p class="note size-limit">Màn hình này nhỏ, nên chữ chỉ lớn đến 125%.</p>
      </fieldset>
      <Switch on={overscan} onToggle={() => changeSettings({ overscan: !overscan })}>
        Chừa lề cho TV cắt mất mép hình
      </Switch>
      <h3>Âm thanh và hiệu ứng</h3>
      <Switch on={sound} onToggle={() => changeSettings({ sound: !sound })}>
        Âm thanh
      </Switch>
      <Switch
        on={voice}
        onToggle={() => changeSettings({ voice: !voice })}
        note={
          !hasVoice.value &&
          'Máy này chưa có giọng đọc tiếng Việt cài sẵn, nên lượt chơi vẫn chạy nhưng không có giọng đọc. Giọng đọc qua mạng không được dùng, vì họ tên học sinh sẽ bị gửi ra ngoài.'
        }
      >
        Giọng đọc tên học sinh
      </Switch>
      <ShakeSlider />
      <Switch on={reduceFlash} onToggle={() => changeSettings({ reduceFlash: !reduceFlash })}>
        Giảm chớp sáng
      </Switch>
      <Switch
        on={reduceMotion}
        onToggle={() => changeSettings({ reduceMotion: !reduceMotion })}
        note={
          systemMotion.matches
            ? 'Hệ điều hành của máy này đang yêu cầu giảm chuyển động, nên ứng dụng đã giảm, dù mục này tắt hay bật.'
            : reduceMotion && 'Trò chơi chỉ hiện vài hình đứng yên, không rung và không chớp sáng.'
        }
      >
        Giảm chuyển động
      </Switch>
      <h3>Luật chơi</h3>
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
      <fieldset class="group">
        <legend>Thời gian trả lời câu hỏi</legend>
        <Options
          options={ANSWER_TIME_OPTIONS}
          value={answerSeconds}
          onSelect={(chosen) => changeSettings({ answerSeconds: chosen })}
        />
      </fieldset>
      <p class="soft">
        Số học sinh, độ dài lượt, cách gọi, thẻ may mắn và thời gian trả lời áp dụng cho mọi lớp.
      </p>
    </>
  )
}
