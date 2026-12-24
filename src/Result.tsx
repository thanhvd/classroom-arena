import { useLayoutEffect, useRef } from 'preact/hooks'
import { dropTurn, recordTurn, type Turn } from './turn'

const HEADINGS = ['Mời em lên bảng', 'Mời hai em lên bảng', 'Mời ba em lên bảng']

interface Props {
  turn: Turn
  /** Records the turn and starts the next one. */
  onNext: () => void
}

/** Who was picked. Esc closes it like its last button, without recording. */
export function Result({ turn: { winners }, onNext }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const names = useRef<HTMLHeadingElement>(null)

  useLayoutEffect(() => {
    dialog.current!.showModal()
    // Not on a button: a key pressed for the game must not record or close the result.
    names.current!.focus()
    dialog.current!.scrollTop = 0 // on a low screen the focus has scrolled past the heading
  }, [])

  return (
    <dialog class="dialog result" aria-labelledby="result-title" ref={dialog} onClose={dropTurn}>
      <p class="kicker" id="result-title">
        {HEADINGS[winners.length - 1]}
      </p>
      <h2 class="winners" data-count={winners.length} tabIndex={-1} ref={names}>
        {winners.map(({ id, number, name, color }) => (
          <span class="winner" key={id}>
            <span class="number" style={`background: var(--${color}); color: var(--on-student)`}>
              Số {number}
            </span>{' '}
            <span>{name}</span>
          </span>
        ))}
      </h2>
      <div class="buttons">
        <button type="button" class="button primary" onClick={() => recordTurn()}>
          Ghi nhận
        </button>
        <button type="button" class="button" onClick={onNext}>
          Ghi nhận và chơi tiếp
        </button>
        <button type="button" class="button" onClick={dropTurn}>
          Đóng, không ghi nhận
        </button>
      </div>
    </dialog>
  )
}
