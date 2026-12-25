import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { QuestionText } from './QuestionText'
import { play, silence } from './sound'
import type { Question } from './state'
import { gradeFate, type Turn } from './turn'

const GRADES = [
  [10, 'Tốt: +10 điểm'],
  [8, 'Đạt: +8 điểm'],
  [0, 'Cần cố gắng'],
] as const

const GRADED = ['Điểm cho em', 'Điểm cho cả hai em', 'Điểm cho cả ba em']

interface Props {
  turn: Turn
  question: Question
  /** Returns false when there is no other question. */
  onOther: () => boolean
  onGrade: (points: number) => void
}

/** Question, clock and grades. Its parts are children of the result, so that only the question shrinks. */
export function QuestionPanel({ turn, question, onOther, onGrade }: Props) {
  const area = useRef<HTMLDivElement>(null)
  const [answerOpen, setAnswerOpen] = useState(false)
  const fate = gradeFate.value
  const inForce = fate && fate.saved.length + fate.unsaved.length > 0 ? turn.grade : null

  // The button that opened this is gone.
  useLayoutEffect(() => area.current!.focus(), [])
  useLayoutEffect(() => {
    area.current!.scrollTop = 0
  }, [question])

  return (
    <>
      <div class="question-bar">
        <h3>{question.subject}</h3>
        <Clock key={question.id} seconds={turn.settings.answerSeconds} />
        <button
          type="button"
          class="button"
          onClick={() => {
            if (onOther()) setAnswerOpen(false)
          }}
        >
          Đổi câu
        </button>
      </div>
      {/* Takes the focus, so that the arrow keys scroll a long question. A live area announces only
          changes; the first question is read as its description when the focus arrives. */}
      <div
        class="question-area"
        role="group"
        aria-label="Câu hỏi"
        aria-describedby="question-text"
        aria-live="polite"
        tabIndex={0}
        ref={area}
      >
        <div id="question-text">
          <QuestionText text={question.text} />
        </div>
        {answerOpen && <Answer text={question.answer} />}
      </div>
      <div class="question-bar">
        {question.answer && (
          <button
            type="button"
            class="button"
            onClick={(event) => {
              if (event.detail < 2) setAnswerOpen(!answerOpen) // a double click must not hide it again
            }}
          >
            {answerOpen ? 'Ẩn đáp án' : 'Hiện đáp án'}
          </button>
        )}
        <div class="grades" role="group" aria-labelledby="grades-title">
          <span id="grades-title">{GRADED[turn.winners.length - 1]}</span>
          {GRADES.map(([points, label]) => (
            <button
              type="button"
              class="button"
              key={points}
              aria-pressed={inForce === points}
              onClick={() => onGrade(points)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}

function Answer({ text }: { text: string }) {
  const answer = useRef<HTMLDivElement>(null)
  // Below a long question it would open out of sight.
  useLayoutEffect(() => answer.current!.scrollIntoView({ block: 'nearest' }), [])
  return (
    <div class="answer" ref={answer}>
      <strong>Đáp án gợi ý</strong>
      <QuestionText text={text} />
    </div>
  )
}

/** From here on the clock stands out. */
const LAST_SECONDS = 5

/** Its timer ends with it: when the result closes, and when another question gets a new clock. */
function Clock({ seconds }: { seconds: number }) {
  const full = seconds * 1000
  const [left, setLeft] = useState(full)
  /** The moment the time is over; null while the clock stands still. */
  const [end, setEnd] = useState<number | null>(null)
  /** The second that was heard last: a pause must not repeat it. */
  const heard = useRef<number | null>(null)
  useLayoutEffect(() => silence, []) // another question ends the final tone

  // Measures instead of counting, so a late step in a hidden tab or on a busy computer does no harm.
  useLayoutEffect(() => {
    if (end === null) return
    let timer: number | undefined
    const step = () => {
      const rest = Math.max(0, end - performance.now())
      setLeft(rest)
      const second = Math.ceil(rest / 1000)
      if (second <= LAST_SECONDS && second !== heard.current) play(second > 0 ? 'beep' : 'over')
      heard.current = second
      if (rest > 0) timer = window.setTimeout(step, rest % 1000 || 1000)
      else setEnd(null)
    }
    step()
    return () => clearTimeout(timer)
  }, [end])

  const toggle = (event: MouseEvent) => {
    if (event.detail > 1) return // a double click must not stop it again
    const now = performance.now()
    if (end !== null && end <= now) return // over already: the timer is late, and plays the final tone
    silence()
    const from = end === null ? left || full : end - now
    setLeft(from)
    setEnd(end === null ? now + from : null)
  }

  const shown = Math.ceil(left / 1000)
  const over = shown === 0
  const last = shown <= LAST_SECONDS
  return (
    <>
      <span class={`clock${last ? ' urgent' : ''}${over ? ' over' : ''}`} role="timer" aria-label="Thời gian còn lại">
        {over ? 'Hết giờ!' : `${Math.floor(shown / 60)}:${String(shown % 60).padStart(2, '0')}`}
      </span>
      <span class="unseen" role="status">
        {over ? 'Hết giờ!' : last && `Còn ${LAST_SECONDS} giây.`}
      </span>
      <button type="button" class="button clock-button" onClick={toggle}>
        {over ? 'Đếm lại' : end !== null ? 'Tạm dừng' : left === full ? 'Bắt đầu đếm' : 'Tiếp tục'}
      </button>
    </>
  )
}
