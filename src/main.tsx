import { effect } from '@preact/signals'
import { render } from 'preact'
import { App } from './App'
import { toggleFullscreen } from './fullscreen'
import { showMessage } from './messages'
import { PRODUCT_NAME } from './product'
import { addShortcut } from './shortcuts'
import { appState } from './state'
import { loadState, startSaving, type LoadProblem } from './storage'

const LOAD_MESSAGES: Record<LoadProblem, string> = {
  copied:
    'Không đọc được dữ liệu đã lưu. Ứng dụng dùng cài đặt mặc định và giữ một bản sao dữ liệu cũ trên máy này.',
  'not-copied':
    'Không đọc được dữ liệu đã lưu và không tạo được bản sao. Dữ liệu cũ được giữ nguyên, nên thay đổi trong lần mở này sẽ không được lưu.',
  denied: 'Trình duyệt không cho lưu dữ liệu. Thay đổi sẽ mất khi đóng hoặc tải lại trang.',
}

const loaded = loadState()
appState.value = loaded.state
startSaving(loaded.canSave, () =>
  showMessage('Không lưu được thay đổi. Thay đổi chỉ có hiệu lực đến khi đóng hoặc tải lại trang.'),
)

effect(() => {
  document.documentElement.dataset.theme = appState.value.settings.theme
})
document.title = PRODUCT_NAME
addShortcut('f', toggleFullscreen)

render(<App />, document.getElementById('app')!)

// Screen readers announce changes to a status area they already know, so the page is painted first.
const { problem } = loaded
if (problem) requestAnimationFrame(() => setTimeout(() => showMessage(LOAD_MESSAGES[problem]), 200))
