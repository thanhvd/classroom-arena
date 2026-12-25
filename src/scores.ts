import type { SchoolClass, Student } from './state'

export const pointsOf = ({ grades }: Student) => Object.values(grades).reduce((sum, points) => sum + points, 0)

const HEADER = ['STT', 'Họ và tên', 'Trạng thái', 'Số lần lên bảng', 'Tổng điểm', 'Thẻ may mắn gần nhất']

/**
 * The scores of a class as a table for Excel with Vietnamese settings: semicolons, UTF-8 with a
 * byte-order mark, CRLF.
 */
export function scoreFile({ name, students, calledIds }: SchoolClass) {
  const rows = students.map((student, i) => [
    String(i + 1),
    student.name,
    calledIds.includes(student.id) ? 'Đã gọi' : 'Chưa gọi',
    String(student.calledCount),
    String(pointsOf(student)),
    student.lastPerk,
  ])
  const text = [HEADER, ...rows].map((row) => `${row.map(cell).join(';')}\r\n`).join('')
  // Signs that Windows refuses, spaces and invisible characters. Linux allows 255 bytes.
  const place = [...name].slice(0, 60).join('').replace(/[\s<>:"/\\|?*\p{C}]+/gu, '_')
  return { name: `SoDiem_${place}.csv`, text: `\uFEFF${text}` }
}

/**
 * Where a spreadsheet would start a formula. Also behind a comma, because Excel with other settings
 * splits there and drops quotes.
 */
const FORMULA = /(^|[,;\t\r\n])([\s"]*)(?=[=+\-@＝＋－＠])/g

function cell(text: string) {
  const safe = text.replace(FORMULA, "$1$2'")
  return /[;"\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}
