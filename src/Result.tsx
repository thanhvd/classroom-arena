import { useLayoutEffect, useRef } from 'preact/hooks'
import { choosePerk, dropTurn, recordTurn, type Turn } from './turn'

const HEADINGS = ['Mời em lên bảng', 'Mời hai em lên bảng', 'Mời ba em lên bảng']
/** One card for all picked students: the invitation, and whose card it is. */
const INVITATIONS = [
  'Mời em chọn một thẻ may mắn.',
  'Mời hai em chọn chung một thẻ may mắn.',
  'Mời ba em chọn chung một thẻ may mắn.',
]
const OWNERS = ['Thẻ của em', 'Thẻ chung của cả hai em', 'Thẻ chung của cả ba em']

interface Props {
  turn: Turn
  /** Records the turn and starts the next one. */
  onNext: () => void
}

/** Who was picked. Esc closes it like its last button, without recording. */
export function Result({ turn, onNext }: Props) {
  const { winners } = turn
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
      {turn.cards.length > 0 && <Cards turn={turn} />}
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

function Cards({ turn: { winners, cards, perk } }: { turn: Turn }) {
  return (
    <>
      {/* Messages lie behind the dialog, so the choice is announced here. */}
      <p class="perk-status" role="status">
        {perk ? (
          <>
            {OWNERS[winners.length - 1]}: <strong>{perk.title}</strong>.{' '}
            <span class="unseen">{perk.text} </span>
            Thẻ được lưu khi ghi nhận lượt.
          </>
        ) : (
          INVITATIONS[winners.length - 1]
        )}
      </p>
      <div class="perks" role="group" aria-label="Thẻ may mắn">
        {cards.map((card, i) => (
          // Still a button after the choice, because removing it would lose the focus.
          <button
            type="button"
            class={!perk ? 'perk' : card === perk ? 'perk open chosen' : 'perk open'}
            key={i}
            aria-disabled={perk !== null}
            tabIndex={perk ? -1 : 0}
            onClick={() => choosePerk(card)}
          >
            {perk ? (
              <>
                <span class="perk-state">{card === perk ? 'Đã chọn' : 'Bỏ lỡ'}</span>{' '}
                <strong>{card.title}</strong> <span>{card.text}</span>
              </>
            ) : (
              <strong>Thẻ {i + 1}</strong>
            )}
          </button>
        ))}
      </div>
    </>
  )
}
