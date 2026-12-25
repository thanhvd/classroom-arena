import { effect } from '@preact/signals'
import { render } from 'preact'
import { App } from './App'
import './effects'
import { toggleFullscreen } from './fullscreen'
import { showMessage } from './messages'
import { PRODUCT_NAME } from './product'
import { addShortcut } from './shortcuts'
import { appState } from './state'
import { loadState, startSaving, type LoadProblem, type SaveProblem } from './storage'

const LOAD_MESSAGES: Record<LoadProblem, string> = {
  copied:
    'Không đọc được dữ liệu đã lưu. Ứng dụng dùng cài đặt mặc định và giữ một bản sao dữ liệu cũ trên máy này.',
  'not-copied':
    'Không đọc được dữ liệu đã lưu và không tạo được bản sao. Dữ liệu cũ được giữ nguyên, nên thay đổi trong lần mở này sẽ không được lưu.',
  denied: 'Trình duyệt không cho lưu dữ liệu. Thay đổi sẽ mất khi đóng hoặc tải lại trang.',
}

const SAVE_MESSAGES: Record<SaveProblem, string> = {
  failed:
    'Không lưu được thay đổi. Thay đổi chỉ có hiệu lực đến khi đóng hoặc tải lại trang.',
  outdated:
    'Dữ liệu vừa được thay đổi ở một cửa sổ khác. Trang này đã cập nhật theo; hãy làm lại thay đổi vừa rồi.',
  foreign:
    'Một cửa sổ khác đã lưu dữ liệu mà trang này không đọc được. Trang này không lưu nữa; hãy tải lại trang.',
  lost:
    'Một cửa sổ khác vừa lưu dữ liệu mới. Những thay đổi chưa lưu được ở trang này đã mất; danh sách tên hoặc câu hỏi vừa nhập, nếu có, vẫn còn trong khung nhập.',
  deleted: 'Lớp đang mở đã bị xóa ở một cửa sổ khác. Trang này chuyển sang một lớp còn lại.',
}

const loaded = loadState()
appState.value = loaded.state
startSaving(loaded.canSave, (problem) => showMessage(SAVE_MESSAGES[problem]))

effect(() => {
  const { theme, textSize, overscan, reduceMotion } = appState.value.settings
  Object.assign(document.documentElement.dataset, { theme, textSize, overscan, reduceMotion })
})
document.title = PRODUCT_NAME
addShortcut('f', () => void toggleFullscreen())

render(<App />, document.getElementById('app')!)

// Screen readers announce changes to a status area they already know, so the page is painted first.
const { problem } = loaded
if (problem) requestAnimationFrame(() => setTimeout(() => showMessage(LOAD_MESSAGES[problem]), 200))
