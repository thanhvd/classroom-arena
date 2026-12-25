import { computed, effect, signal } from '@preact/signals'
import { useRef, useState } from 'preact/hooks'
import { Dialog } from './Dialog'
import { addMessage, showMessage } from './messages'
import { lostLettersInText, newQuestion, ownQuestions, parseQuestions } from './questions'
import { QuestionText } from './QuestionText'
import { MAX_FILE_BYTES, readTextFile } from './roster'
import { addQuestions, appState, deleteQuestion, loadSampleQuestions, type Question } from './state'
import { stored } from './storage'

export function QuestionTab() {
  return (
    <>
      <NewQuestion />
      <Bank />
    </>
  )
}

/**
 * The question in the fields. It outlives the drawer, not the page. After adding it has the id of
 * the added question.
 */
// ponytail: after a failed save only the last added question can come back; keep a list if that matters.
const draft = signal<Question>({ id: '', subject: '', text: '', answer: '' })

const isIn = (questions: Question[]) =>
  draft.value.id !== '' && questions.some(({ id }) => id === draft.value.id)
/** The next question has the same subject more often than not. */
const emptied = () => ({ id: '', subject: draft.value.subject, text: '', answer: '' })

/**
 * What the fields show: nothing while the added question is in the bank. If data of another window
 * replaces a question that is not saved, its text is back.
 */
const entry = computed(() => (isIn(appState.value.questions) ? emptied() : draft.value))

effect(() => {
  if (isIn(stored.value.questions)) draft.value = emptied()
})

// As in the class tab, a message comes before the change, so that one about a failed save wins.

function NewQuestion() {
  const textField = useRef<HTMLTextAreaElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const { subject, text, answer } = entry.value

  const field = (name: 'subject' | 'text' | 'answer') => ({
    class: 'field',
    value: entry.value[name],
    autocomplete: 'off',
    spellcheck: false,
    onInput: (event: { currentTarget: { value: string } }) => {
      draft.value = { ...entry.peek(), [name]: event.currentTarget.value }
    },
  })

  const add = () => {
    const question = newQuestion({ subject, text, answer })
    if (!question) {
      showMessage('Hãy nhập nội dung câu hỏi.')
      textField.current!.focus()
      return
    }
    draft.value = { ...draft.peek(), id: question.id }
    showMessage('Đã thêm câu hỏi.')
    addQuestions([question])
  }

  const importFile = async (file: File) => {
    if (file.size > MAX_FILE_BYTES) {
      return showMessage('Tệp này lớn hơn 1 MB. Hãy chia thành các tệp nhỏ hơn rồi thêm từng tệp.')
    }
    const content = await readTextFile(file)
    if (content === null || lostLettersInText(content)) {
      return showMessage(
        'Không đọc được chữ trong tệp này. Trong Excel, hãy lưu tệp dưới dạng “CSV UTF-8” rồi thêm lại.',
      )
    }
    const reading = parseQuestions(content)
    if (!reading) {
      return showMessage(
        'Không tìm thấy cột câu hỏi. Hàng đầu tiên của tệp cần có tên cột “Câu hỏi”, và có thể có thêm “Môn”, “Đáp án”.',
      )
    }
    const { questions, skipped, unused } = reading
    if (questions.length === 0) return showMessage('Tệp này không có câu hỏi nào.')
    showMessage(`Đã thêm ${questions.length} câu hỏi từ tệp.`)
    if (skipped > 0) addMessage(`${skipped} hàng bị bỏ qua vì không có nội dung câu hỏi.`)
    if (unused.length > 0) {
      const names = unused.map((name) => `“${name}”`).join(', ')
      // A message has to stay readable, also when a file has a hundred columns.
      addMessage(`Các cột không được thêm: ${names.length > 200 ? `${names.slice(0, 200)}…` : names}.`)
    }
    addQuestions(questions)
  }

  return (
    <section class="group stack" aria-labelledby="new-question-title">
      <h3 id="new-question-title">Thêm câu hỏi</h3>
      <label class="stack">
        Môn hoặc chủ đề (không bắt buộc)
        <input {...field('subject')} />
      </label>
      <label class="stack">
        Nội dung câu hỏi
        <textarea {...field('text')} rows={4} ref={textField} aria-describedby="format-hint" />
      </label>
      <label class="stack">
        Đáp án (không bắt buộc)
        <textarea {...field('answer')} rows={2} aria-describedby="format-hint" />
      </label>
      <p class="soft" id="format-hint">
        Viết công thức LaTeX giữa hai dấu $, ví dụ <code>{'$\\frac{1}{2}$'}</code>, công thức hóa học{' '}
        <code>{'$\\mathrm{H_2O}$'}</code>; dùng{' '}
        <code>$$…$$</code> để đặt công thức ở dòng riêng. Chữ <code>**đậm**</code>,{' '}
        <code>*nghiêng*</code>.
      </p>
      {(text || answer) && <p class="soft">Câu hỏi đang soạn chưa được thêm vào kho.</p>}
      <div class="buttons">
        <button
          type="button"
          class="button primary"
          onClick={(event) => {
            if (event.detail < 2) add() // the second half of a double click finds empty fields
          }}
        >
          Thêm vào kho
        </button>
        <button type="button" class="button" onClick={() => fileInput.current!.click()}>
          Thêm từ tệp
        </button>
        <input
          type="file"
          hidden
          accept=".csv,.txt,.tsv"
          ref={fileInput}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            if (file) void importFile(file)
            event.currentTarget.value = '' // so that the same file can be chosen again
          }}
        />
      </div>
      <p class="soft">
        Tệp là bảng CSV hoặc văn bản, hàng đầu ghi tên cột: “Câu hỏi”, và nếu có thì “Môn”, “Đáp án”.
      </p>
    </section>
  )
}

function Bank() {
  const title = useRef<HTMLHeadingElement>(null)
  const [deleting, setDeleting] = useState<Question | null>(null)
  const [replacing, setReplacing] = useState(false)
  const { questions } = appState.value
  const own = ownQuestions(questions).length

  const loadSamples = () => {
    showMessage('Đã nạp 5 câu hỏi mẫu.')
    loadSampleQuestions()
  }

  return (
    <section class="group stack" aria-labelledby="bank-title">
      <h3 id="bank-title" tabIndex={-1} ref={title}>
        Kho câu hỏi ({questions.length})
      </h3>
      <p class="soft">Kho này dùng chung cho mọi lớp.</p>
      <div class="buttons">
        <button
          type="button"
          class="button"
          onClick={() => (own > 0 ? setReplacing(true) : loadSamples())}
        >
          Dùng 5 câu hỏi mẫu
        </button>
      </div>
      {questions.length === 0 ? (
        <p class="soft">Kho đang trống. Hãy thêm câu hỏi ở trên, hoặc dùng các câu hỏi mẫu.</p>
      ) : (
        <ul class="questions">
          {questions.map((question, i) => (
            <li key={question.id}>
              <div class="question-head">
                <strong>{question.subject}</strong>
                <button
                  type="button"
                  class="button"
                  aria-label={`Xóa câu hỏi thứ ${i + 1}: ${question.subject}`}
                  onClick={() => setDeleting(question)}
                >
                  Xóa
                </button>
              </div>
              <QuestionText text={question.text} />
              {question.answer && (
                <details>
                  <summary>
                    <span>Đáp án</span>
                  </summary>
                  <QuestionText text={question.answer} />
                </details>
              )}
            </li>
          ))}
        </ul>
      )}
      {deleting && (
        <Dialog
          title="Xóa câu hỏi này?"
          action="Xóa câu hỏi"
          onAction={() => {
            const isThere = questions.some(({ id }) => id === deleting.id)
            showMessage(
              isThere ? 'Đã xóa câu hỏi.' : 'Câu hỏi này đã bị xóa ở một cửa sổ khác. Không có gì thay đổi.',
            )
            // If it could not be saved, it must not come back into the fields.
            if (deleting.id === draft.peek().id) draft.value = emptied()
            if (isThere) deleteQuestion(deleting.id)
          }}
          onClose={() => {
            const isThere = appState.peek().questions.some(({ id }) => id === deleting.id)
            if (!isThere) title.current!.focus({ preventScroll: true }) // its button is gone
            setDeleting(null)
          }}
        >
          <div class="asked-question">
            <strong>{deleting.subject}</strong>
            <QuestionText text={deleting.text} />
          </div>
          <p>Câu hỏi và đáp án sẽ mất, không lấy lại được.</p>
        </Dialog>
      )}
      {replacing && (
        <Dialog
          title="Thay kho bằng 5 câu hỏi mẫu?"
          action="Thay kho câu hỏi"
          onAction={loadSamples}
          onClose={() => setReplacing(false)}
        >
          <p>{own} câu hỏi khác trong kho sẽ mất, không lấy lại được.</p>
        </Dialog>
      )}
    </section>
  )
}
