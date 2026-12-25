import { effect, signal } from '@preact/signals'
import { useRef, useState } from 'preact/hooks'
import { Dialog } from './Dialog'
import { download } from './download'
import { RestoreIcon } from './icons'
import { showMessage } from './messages'
import {
  cleanName,
  listNames,
  lostLetters,
  matchRoster,
  MAX_FILE_BYTES,
  parseFile,
  parsePasted,
  readTextFile,
  type Reading,
} from './roster'
import { SAMPLE_NAMES } from './sample'
import { scoreFile } from './scores'
import {
  calledStudents,
  clearDesignation,
  designatedIds,
  eligibleStudents,
  nobodyLeftText,
  toggleDesignated,
} from './selection'
import {
  activeClass,
  addClass,
  appState,
  clearAbsences,
  deleteClass,
  renameClass,
  replaceRoster,
  resetCalled,
  restoreCalled,
  selectClass,
  setAbsent,
  type SchoolClass,
} from './state'
import { followOthers, stored } from './storage'

export function ClassTab() {
  const current = activeClass()
  return (
    <>
      <ClassGroup current={current} />
      <RosterGroup key={current.id} current={current} />
      <AttendanceGroup current={current} />
      {/* The keys close an open designation and an open question when the class changes. */}
      <DesignationGroup key={`designation-${current.id}`} current={current} />
      <CalledGroup key={`called-${current.id}`} current={current} />
      <ScoreGroup current={current} />
    </>
  )
}

export function ClassSelect() {
  return (
    <select
      class="field class-select"
      aria-label="Lớp đang chọn"
      value={activeClass().id}
      onChange={(event) => selectClass(event.currentTarget.value)}
    >
      {appState.value.classes.map(({ id, name }) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </select>
  )
}

// Every action shows its message first and changes the state after it, so that a message about a
// failed save, which comes at once, replaces it.

function ClassGroup({ current }: { current: SchoolClass }) {
  const [open, setOpen] = useState<'add' | 'rename' | 'delete' | null>(null)
  const onClose = () => setOpen(null)
  // A dialog stays with the class it was opened for, even if another window deletes that class.
  const target = useRef(current)
  if (!open) target.current = current
  const { id } = target.current
  const asked = appState.value.classes.find((one) => one.id === id)
  const { name: askedName, students } = asked ?? target.current
  const isGone = () => {
    if (asked) return false
    showMessage(`Lớp “${askedName}” đã bị xóa ở một cửa sổ khác. Không có gì thay đổi.`)
    return true
  }
  return (
    <section class="group stack" aria-labelledby="class-title">
      <h3 id="class-title">Lớp</h3>
      <ClassSelect />
      <div class="buttons">
        <button type="button" class="button" onClick={() => setOpen('add')}>
          Thêm lớp
        </button>
        <button type="button" class="button" onClick={() => setOpen('rename')}>
          Đổi tên lớp
        </button>
        <button
          type="button"
          class="button"
          onClick={() => {
            if (appState.value.classes.length > 1) setOpen('delete')
            else showMessage('Đây là lớp duy nhất. Cần giữ lại ít nhất một lớp.')
          }}
        >
          Xóa lớp
        </button>
      </div>
      {open === 'add' && (
        <NameDialog
          title="Thêm lớp"
          action="Tạo lớp"
          onName={(name) => {
            showMessage(`Đã tạo lớp “${name}”.`)
            addClass(name)
          }}
          onClose={onClose}
        />
      )}
      {open === 'rename' && (
        <NameDialog
          title="Đổi tên lớp"
          action="Đổi tên"
          name={askedName}
          onName={(name) => {
            if (isGone()) return
            showMessage(`Đã đổi tên lớp thành “${name}”.`)
            renameClass(id, name)
          }}
          onClose={onClose}
        />
      )}
      {open === 'delete' && (
        <Dialog
          title={`Xóa lớp “${askedName}”?`}
          action="Xóa lớp"
          onAction={() => {
            if (isGone()) return
            showMessage(`Đã xóa lớp “${askedName}”.`)
            deleteClass(id)
          }}
          onClose={onClose}
        >
          <p>
            Lớp có {students.length} học sinh. Tên, điểm, điểm danh và lịch sử của các em sẽ mất và
            không lấy lại được.
          </p>
        </Dialog>
      )}
    </section>
  )
}

interface NameDialogProps {
  title: string
  action: string
  name?: string
  onName: (name: string) => void
  onClose: () => void
}

function NameDialog({ title, action, name = '', onName, onClose }: NameDialogProps) {
  const input = useRef<HTMLInputElement>(null)
  const [missing, setMissing] = useState(false)
  return (
    <Dialog
      title={title}
      action={action}
      onClose={onClose}
      onAction={() => {
        const entered = cleanName(input.current!.value)
        if (entered) return onName(entered)
        setMissing(true)
        input.current!.focus()
        return false
      }}
    >
      <label class="stack">
        Tên lớp
        <input
          class="field"
          ref={input}
          defaultValue={name}
          autocomplete="off"
          spellcheck={false}
          aria-invalid={missing}
          aria-describedby="name-error"
          onFocus={(event) => event.currentTarget.select()}
        />
      </label>
      <p class="error" id="name-error" role="alert">
        {missing && 'Hãy nhập tên lớp.'}
      </p>
    </Dialog>
  )
}

/** Edited but not saved name lists by class. They outlive the drawer, not the page. */
const drafts = signal<Record<string, string | undefined>>({})

function setDraft(classId: string, text?: string) {
  drafts.value = { ...drafts.peek(), [classId]: text }
}

/** A new roster that waits for an answer, because applying it would lose something. */
interface Pending extends Reading {
  message: string
  /** Whether it also replaces edits that are not saved. */
  losesEdits: boolean
}

const rosterText = ({ students }: SchoolClass) => students.map(({ name }) => name).join('\n')

// A new roster stays a draft until it is in the storage. If saving fails and another window's data
// then replaces it, the names are still in the text field.
effect(() => {
  const saved = new Map(stored.value.classes.map((one) => [one.id, rosterText(one)]))
  const open = Object.entries(drafts.peek()).filter(([id, text]) => text !== saved.get(id))
  drafts.value = Object.fromEntries(open)
})

const MAX_LISTED = 5

function ShortList({ items, unit }: { items: string[]; unit: string }) {
  return (
    <>
      <ul class="removed">
        {items.slice(0, MAX_LISTED).map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
      {items.length > MAX_LISTED && (
        <p>
          và {items.length - MAX_LISTED} {unit} khác.
        </p>
      )}
    </>
  )
}

function RosterGroup({ current }: { current: SchoolClass }) {
  const { id, students } = current
  const fileInput = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Pending | null>(null)
  const savedText = rosterText(current)
  const text = drafts.value[id] ?? savedText
  const edited = text !== savedText

  const apply = ({ names, message }: Pending) => {
    showMessage(message)
    setDraft(id, names.join('\n'))
    replaceRoster(id, names)
  }
  const applyOrAsk = (next: Pending) => {
    const { removed } = matchRoster(students, next.names)
    if (next.losesEdits || next.skipped.length > 0 || removed.length > 0) setPending(next)
    else apply(next)
  }

  const save = () => {
    const reading = parsePasted(text)
    const { length } = reading.names
    if (length === 0) return showMessage('Danh sách trống. Hãy nhập ít nhất một tên.')
    applyOrAsk({ ...reading, message: `Đã lưu ${length} học sinh.`, losesEdits: false })
  }

  const importFile = async (file: File) => {
    if (file.size > MAX_FILE_BYTES) {
      return showMessage('Tệp này lớn hơn 1 MB, quá lớn cho một danh sách lớp. Hãy chọn tệp khác.')
    }
    const content = await readTextFile(file)
    if (activeClass(appState.peek()).id !== id) {
      return showMessage(`Lớp “${current.name}” không còn được mở, nên tệp chưa được nhập.`)
    }
    const reading = content === null ? null : parseFile(content)
    if (!reading || lostLetters(reading.names)) {
      return showMessage(
        'Không đọc được chữ trong tệp này. Trong Excel, hãy lưu tệp dưới dạng “CSV UTF-8” rồi nhập lại.',
      )
    }
    const { length } = reading.names
    if (length === 0) return showMessage('Không tìm thấy tên học sinh nào trong tệp này.')
    applyOrAsk({ ...reading, message: `Đã nhập ${length} học sinh từ tệp.`, losesEdits: edited })
  }

  const removed = pending ? matchRoster(students, pending.names).removed : []
  return (
    <section class="group stack" aria-labelledby="roster-title">
      <h3 id="roster-title" tabIndex={-1}>Học sinh ({students.length})</h3>
      <p class="soft" id="roster-hint">
        Mỗi dòng một tên; có thể dán từ Excel hoặc Word. Em nào còn tên trong danh sách thì giữ
        nguyên lịch sử.
      </p>
      <textarea
        class="field"
        rows={8}
        aria-labelledby="roster-title"
        aria-describedby="roster-hint"
        autocomplete="off"
        spellcheck={false}
        value={text}
        onInput={({ currentTarget: { value } }) =>
          setDraft(id, value === savedText ? undefined : value)
        }
      />
      {edited && <p class="soft">Danh sách có thay đổi chưa lưu.</p>}
      <div class="buttons">
        <button type="button" class="button primary" onClick={save}>
          Lưu danh sách
        </button>
        <button type="button" class="button" onClick={() => fileInput.current!.click()}>
          Nhập từ tệp
        </button>
        <button
          type="button"
          class="button"
          onClick={() => {
            const message = `Đã nạp ${SAMPLE_NAMES.length} tên mẫu.`
            applyOrAsk({ names: SAMPLE_NAMES, skipped: [], message, losesEdits: edited })
          }}
        >
          Dùng {SAMPLE_NAMES.length} tên mẫu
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
      {pending && (
        <Dialog
          title={`Thay danh sách của lớp “${current.name}”?`}
          action="Thay danh sách"
          onAction={() => apply(pending)}
          onClose={() => setPending(null)}
        >
          {removed.length > 0 && (
            <>
              <p>
                {removed.length} học sinh không có trong danh sách mới. Các em sẽ bị xóa khỏi lớp cùng
                với điểm và lịch sử, và không lấy lại được:
              </p>
              <ShortList
                items={removed.map(({ number, student }) => `${number}. ${student.name}`)}
                unit="em"
              />
            </>
          )}
          {pending.skipped.length > 0 && (
            <>
              <p>
                {pending.skipped.length} dòng sẽ bị bỏ qua, vì không có tên hoặc không có số thứ tự.
                Nếu trong đó có học sinh, hãy hủy và bổ sung:
              </p>
              <ShortList items={pending.skipped} unit="dòng" />
            </>
          )}
          {pending.losesEdits && (
            <p>Phần đang sửa trong khung danh sách chưa được lưu và sẽ mất.</p>
          )}
        </Dialog>
      )}
    </section>
  )
}

function AttendanceGroup({ current }: { current: SchoolClass }) {
  const { id, students } = current
  const shown = listNames(students.map(({ name }) => name))
  const absent = students.filter((student) => student.absent).length
  return (
    <section class="group stack" aria-labelledby="attendance-title">
      <h3 id="attendance-title" tabIndex={-1}>
        Điểm danh (vắng {absent}/{students.length})
      </h3>
      {students.length === 0 ? (
        <p class="soft">Lớp chưa có học sinh. Hãy nhập danh sách ở trên.</p>
      ) : (
        <>
          <p class="soft">
            Bấm vào tên em vắng mặt. Dấu vắng được giữ cho đến khi thầy cô bỏ, và không ảnh hưởng đến
            lịch sử của em.
          </p>
          <div class="chips absences" role="group" aria-label="Học sinh vắng">
            {students.map((student, i) => (
              <button
                type="button"
                class="button chip"
                key={student.id}
                title={student.name}
                aria-pressed={student.absent}
                onClick={() => setAbsent(id, student.id, !student.absent)}
              >
                {i + 1}. {shown[i]}
              </button>
            ))}
          </div>
          <div class="buttons">
            <button type="button" class="button" onClick={() => clearAbsences(id)}>
              Tất cả có mặt
            </button>
          </div>
        </>
      )}
    </section>
  )
}

/** Closed at first, because the settings are often opened on the projector. */
function DesignationGroup({ current }: { current: SchoolClass }) {
  const { settings } = appState.value
  const shown = listNames(current.students.map(({ name }) => name))
  const eligible = new Set(eligibleStudents(current, settings))
  const chosen = designatedIds.value
  return (
    <section class="group" aria-labelledby="designation-title">
      <details>
        <summary>
          <h3 id="designation-title">Chỉ định cho lượt tới</h3>
          <span class="status">
            {chosen.length > 0 ? `Đã chọn ${chosen.length}/${settings.turnSize}` : 'Ngẫu nhiên'}
          </span>
        </summary>
        <div class="stack">
          {eligible.size === 0 ? (
            <p class="soft">{nobodyLeftText(current)}</p>
          ) : (
            <>
              <p class="soft">
                Các em được chọn ở đây chắc chắn có trong lượt tới; chỗ còn lại là ngẫu nhiên. Chọn
                được tối đa {settings.turnSize} em; khi đã đủ, em mới thay em được chọn trước nhất. Chỉ
                định tự hết sau một lượt hoặc khi đổi lớp, và chỉ hiện ở đây.
              </p>
              <div class="chips" role="group" aria-label="Học sinh được chỉ định">
                {current.students.map(
                  (student, i) =>
                    eligible.has(student) && (
                      <button
                        type="button"
                        class="button chip"
                        key={student.id}
                        title={student.name}
                        aria-pressed={chosen.includes(student.id)}
                        onClick={() => toggleDesignated(student.id)}
                      >
                        {i + 1}. {shown[i]}
                      </button>
                    ),
                )}
              </div>
              <div class="buttons">
                <button type="button" class="button" onClick={clearDesignation}>
                  Hủy chỉ định
                </button>
              </div>
            </>
          )}
        </div>
      </details>
    </section>
  )
}

function CalledGroup({ current }: { current: SchoolClass }) {
  const { id, name } = current
  const [asking, setAsking] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const called = calledStudents(current)
  return (
    <section class="group stack" aria-labelledby="called-title">
      <h3 id="called-title" tabIndex={-1} ref={title}>
        Đã lên bảng ({called.length})
      </h3>
      {/* Above the names, because it is needed when all of them are here. */}
      <div class="buttons">
        <button
          type="button"
          class="button"
          onClick={() => {
            if (called.length > 0) setAsking(true)
            else showMessage('Chưa có em nào được gọi, nên không cần đặt lại.')
          }}
        >
          Đặt lại danh sách đã gọi
        </button>
      </div>
      {called.length === 0 ? (
        <p class="soft">Chưa có em nào được gọi.</p>
      ) : (
        <>
          <p class="soft">
            {appState.value.settings.noRepeat
              ? 'Các em này không được chọn nữa cho đến khi thầy cô đặt lại danh sách. Bấm vào tên để đưa một em trở lại.'
              : 'Đang cho phép gọi lại, nên các em này vẫn có thể được chọn. Bấm vào tên để bỏ một em khỏi danh sách.'}
          </p>
          <div class="chips" role="group" aria-label="Học sinh đã lên bảng">
            {called.map(({ number, student }) => (
              <button
                type="button"
                class="button chip"
                key={student.id}
                title="Bỏ khỏi danh sách đã gọi"
                onClick={(event) => {
                  // The next student moves under the pointer and must not take a double click.
                  if (event.detail > 1) return
                  title.current!.focus({ preventScroll: true }) // this button is about to go
                  showMessage(`Đã bỏ ${student.name} khỏi danh sách đã gọi.`)
                  restoreCalled(id, student.id)
                }}
              >
                <span>
                  {number}. {student.name}
                </span>
                <RestoreIcon />
              </button>
            ))}
          </div>
        </>
      )}
      {asking && (
        <Dialog
          title={`Đặt lại danh sách đã gọi của lớp “${name}”?`}
          action="Đặt lại"
          onAction={() => {
            showMessage(`Đã đặt lại danh sách đã gọi của lớp “${name}”.`)
            resetCalled(id)
          }}
          onClose={() => setAsking(false)}
        >
          <p>
            {called.length} em sẽ được bỏ khỏi danh sách, và danh sách này không lấy lại được. Số lần
            lên bảng và phần lịch sử còn lại của các em được giữ nguyên.
          </p>
        </Dialog>
      )}
    </section>
  )
}

function ScoreGroup({ current }: { current: SchoolClass }) {
  const write = () => {
    followOthers() // points another window has just given belong in the file
    const now = appState.peek().classes.find(({ id }) => id === current.id)
    if (!now) return // the message about the deleted class is on screen
    if (now.students.length === 0) {
      return showMessage('Lớp này chưa có học sinh, nên chưa có bảng điểm.')
    }
    const { name, text } = scoreFile(now)
    download(name, text)
    showMessage(`Đã xuất bảng điểm của ${now.students.length} học sinh ra tệp “${name}”.`)
  }
  return (
    <section class="group stack" aria-labelledby="scores-title">
      <h3 id="scores-title">Bảng điểm</h3>
      <p class="soft">
        Tệp CSV cho Excel, gồm số lần lên bảng, tổng điểm và thẻ gần nhất của từng em. Nếu Excel dồn
        mọi thứ vào một cột, hãy tách cột theo dấu chấm phẩy (Data, Text to Columns).
      </p>
      <p class="soft">
        Tệp có họ tên học sinh và chỉ được lưu trên máy này. Hãy xóa tệp nếu nhiều người dùng chung máy.
      </p>
      <div class="buttons">
        <button
          type="button"
          class="button"
          onClick={(event) => {
            if (event.detail < 2) write() // a double click must not give two files
          }}
        >
          Xuất bảng điểm
        </button>
      </div>
    </section>
  )
}
