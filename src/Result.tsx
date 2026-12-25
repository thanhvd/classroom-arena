import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { QuestionPanel } from './QuestionPanel'
import {
  choosePerk, closeResult, drawQuestion, gradeFate, gradeText, gradeTurn, recordTurn, type Turn,
} from './turn'

export const HEADINGS = ['Mời em lên bảng', 'Mời hai em lên bảng', 'Mời ba em lên bảng']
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

/** What closing means after points were given (DEC-004). */
const AFTER_CLOSING = [
  'Nếu đóng mà không ghi nhận, điểm vẫn được giữ và em vẫn có thể được gọi lại.',
  'Nếu đóng mà không ghi nhận, điểm vẫn được giữ và các em vẫn có thể được gọi lại.',
]

/** Who was picked, and the oral test. Esc closes it like its last button, without recording. */
export function Result({ turn, onNext }: Props) {
  const { winners, question } = turn
  const fate = gradeFate.value
  const kept = fate !== null && fate.saved.length > 0
  /** Why no question came. */
  const [notice, setNotice] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const names = useRef<HTMLHeadingElement>(null)

  useLayoutEffect(() => {
    dialog.current!.showModal()
    // Not on a button: a key pressed for the game must not record or close the result.
    names.current!.focus()
    dialog.current!.scrollTop = 0 // on a low screen the focus has scrolled past the heading
  }, [])

  const draw = () => {
    const drawn = drawQuestion()
    if (drawn) setNotice('')
    else if (question) setNotice('Kho không có câu hỏi nào khác.')
    else setNotice('Kho câu hỏi đang trống. Hãy thêm câu hỏi trong phần cài đặt, mục “Câu hỏi”.')
    return drawn
  }

  return (
    <dialog
      class={question ? 'dialog result asking' : 'dialog result'}
      aria-labelledby="result-title"
      ref={dialog}
      onCancel={closeResult} // Esc: the event below comes a little later, and until then there would be sound
      onClose={closeResult}
    >
      <p class="kicker" id="result-title">
        {HEADINGS[winners.length - 1]}
      </p>
      <h2
        class="winners"
        data-count={winners.length}
        style={`--length: ${Math.max(...winners.map(({ name }) => name.length)) + 5}`} // with its number
        tabIndex={-1}
        ref={names}
      >
        {winners.map(({ id, number, name, color }) => (
          <span class="winner" key={id}>
            <span class="number" style={`background: var(--${color}); color: var(--on-student)`}>
              Số {number}
            </span>{' '}
            <span>{name}</span>
          </span>
        ))}
      </h2>
      {turn.cards.length > 0 && <Cards turn={turn} saved={fate !== null && fate.cardSaved} />}
      {question && (
        <QuestionPanel
          turn={turn}
          question={question}
          onOther={draw}
          onGrade={(points) => {
            setNotice('')
            gradeTurn(points)
          }}
        />
      )}
      {/* Always there, because screen readers announce changes only in an area they already know. */}
      <p class="result-status" role="status">
        {[
          notice,
          gradeText(),
          kept && AFTER_CLOSING[Math.min(winners.length, 2) - 1],
          fate && fate.unsaved.length > 0 && 'Bấm lại mức điểm để thử lưu lần nữa.',
          fate && fate.lost.length > 0 && 'Hãy cho điểm lại.',
        ]
          .filter(Boolean)
          .join(' ')}
      </p>
      <div class="buttons">
        <button type="button" class="button primary" onClick={() => recordTurn()}>
          Ghi nhận
        </button>
        <button type="button" class="button" onClick={onNext}>
          Ghi nhận và chơi tiếp
        </button>
        {!question && (
          <button type="button" class="button" onClick={draw}>
            Bốc câu hỏi
          </button>
        )}
        <button type="button" class="button" onClick={closeResult}>
          {kept ? 'Đóng, giữ điểm, không ghi nhận' : 'Đóng, không ghi nhận'}
        </button>
      </div>
    </dialog>
  )
}

function Cards({ turn: { winners, cards, perk, question }, saved }: { turn: Turn; saved: boolean }) {
  return (
    <>
      {/* Messages lie behind the dialog, so the choice is announced here. */}
      <p class="perk-status" role="status">
        {perk ? (
          <>
            {OWNERS[winners.length - 1]}: <strong>{perk.title}</strong>.{' '}
            {/* With a question below, the cards have room for their titles only. */}
            <span class={question ? undefined : 'unseen'}>{perk.text} </span>
            {saved
              ? 'Thẻ đã được lưu.'
              : question
                ? 'Thẻ được lưu khi cho điểm hoặc ghi nhận lượt.'
                : 'Thẻ được lưu khi ghi nhận lượt.'}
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
                <strong>{card.title}</strong> <span class={question ? 'unseen' : undefined}>{card.text}</span>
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
