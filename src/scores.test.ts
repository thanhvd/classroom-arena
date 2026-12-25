import { expect, test } from 'vitest'
import { parseFile, splitQuoted } from './roster'
import { scoreFile } from './scores'
import type { Student } from './state'

const student = (name: string, more: Partial<Student> = {}): Student => ({
  id: name, name, absent: false, calledCount: 0, lastPerk: '', grades: {}, ...more,
})
const file = (students: Student[], name = 'Lớp 6A', calledIds: string[] = []) =>
  scoreFile({ id: 'A', name, students, calledIds })
/** All cells below the header, read with the reader of name files. */
const read = (text: string) => splitQuoted(text.slice(1).replaceAll('\r\n', '\n'), ';').slice(1, -1)

test('header, one row for each student in roster order, byte-order mark and CRLF', () => {
  const an = student('Lê An', { calledCount: 3, lastPerk: 'Tự lực', grades: { t1: 10, t2: 8, t3: 0 } })
  const { name, text } = file([an, student('Vũ Chi', { absent: true })], 'Lớp 6A', ['Lê An'])
  expect(name).toBe('SoDiem_Lớp_6A.csv')
  expect(text).toBe(
    '\uFEFFSTT;Họ và tên;Trạng thái;Số lần lên bảng;Tổng điểm;Thẻ may mắn gần nhất\r\n' +
      '1;Lê An;Đã gọi;3;18;Tự lực\r\n2;Vũ Chi;Chưa gọi;0;0;\r\n',
  )
})

test('separators, quotes and line breaks stay in their cell', () => {
  const names = ['Lê "Tí" An; lớp phó', '"An"', 'An, Bình', 'An\nBình', "D'An"]
  const { text } = file(names.map((name) => student(name)))
  expect(read(text).map((row) => row[1])).toEqual(names)
  for (const row of read(text)) expect(row).toHaveLength(6)
})

test('the app reads the names of its own file', () => {
  expect(parseFile(file([student('Lê An'), student('Vũ Chi')]).text.slice(1)).names).toEqual(['Lê An', 'Vũ Chi'])
})

test.each([
  ['=1+1', "'=1+1"],
  ['+84 An', "'+84 An"],
  ['-An', "'-An"],
  ['@An', "'@An"],
  [' =1+1', " '=1+1"],
  ['＝1', "'＝1"],
  ['An,=1+1', "An,'=1+1"],
  ['An; @x', "An; '@x"],
  ['\t=1', "\t'=1"],
  ['An,"=1+5"', `An,"'=1+5"`],
  ['An; " @x"', `An; " '@x"`],
  ['""-An', `""'-An`],
  ['Lê "Tí" An, "Bo"', 'Lê "Tí" An, "Bo"'],
  ['Lê An - 6A (a+b)', 'Lê An - 6A (a+b)'],
  ["Y-Lan N'Diaye", "Y-Lan N'Diaye"],
])('no cell starts a formula: %j', (text, expected) => {
  const [row] = read(file([student(text, { lastPerk: text })]).text)
  expect(row![1]).toBe(expected)
  expect(row![5]).toBe(expected)
})

test.each([
  ['=6A/2: Toán?', 'SoDiem_=6A_2_Toán_.csv'],
  ['..\\a|b<c>"d"*', 'SoDiem_.._a_b_c_d_.csv'],
  ['a\u0000\u202Eb', 'SoDiem_a_b.csv'],
  ['CON', 'SoDiem_CON.csv'],
])('the file name is allowed everywhere: %j', (name, expected) => expect(file([], name).name).toBe(expected))

test.each(['ế', '😀'])('a long class name (%s) stays below 255 bytes', (letter) => {
  const { name } = file([], letter.repeat(300))
  expect(name).toMatch(/\.csv$/)
  expect([...name].length).toBeLessThanOrEqual(100)
  expect(new TextEncoder().encode(name).length).toBeLessThanOrEqual(255)
})
