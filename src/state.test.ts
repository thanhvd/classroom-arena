import { beforeEach, describe, expect, test } from 'vitest'
import {
  activeClass,
  addClass,
  appState,
  clearAbsences,
  defaultState,
  deleteClass,
  parseState,
  renameClass,
  replaceRoster,
  selectClass,
  setAbsent,
} from './state'

const HISTORY = { calledCount: 2, score: 18, lastPerk: 'Gợi ý' }
const an = { id: 'a', name: 'Lê An', absent: false, ...HISTORY }
const binh = { id: 'b', name: 'Trần Bình', absent: true }
const classA = { id: 'A', name: 'Lớp 6A', students: [an, binh] }
const classB = { id: 'B', name: 'Lớp 7B', students: [{ id: 'c', name: 'Vũ Chi', absent: true }] }
const twoClasses = { ...defaultState, classes: [classA, classB], activeClassId: 'A' }
const data = (changes: object) => JSON.stringify({ ...twoClasses, ...changes })

test('reads valid data', () => {
  expect(parseState(JSON.stringify(twoClasses))).toEqual(twoClasses)
})

test('data without classes gets the sample class and keeps its settings', () => {
  const state = parseState('{"version":1,"settings":{"theme":"dark"}}')
  expect(state).toEqual({ ...defaultState, settings: { theme: 'dark' } })
  expect(activeClass(state!).students).toHaveLength(35)
  expect(new Set(activeClass(state!).students.map(({ name }) => name)).size).toBe(35)
})

test('an empty list of classes gets the sample class', () => {
  expect(parseState(data({ classes: [] }))).toMatchObject({
    classes: defaultState.classes,
    activeClassId: 'sample',
  })
})

test.each([
  ['an object instead of the list', { A: classA }],
  ['null instead of the list', null],
  ['text instead of the list', 'Lớp 6A'],
  ['a class that is not an object', [classA, 'Lớp 7B']],
  ['a class without a name', [{ id: 'A', students: [] }]],
  ['a class without an id', [{ name: 'Lớp 6A', students: [] }]],
  ['a class without students', [{ id: 'A', name: 'Lớp 6A' }]],
  ['a student that is only a name', [{ ...classA, students: ['Lê An'] }]],
  ['a student whose name is not text', [{ ...classA, students: [{ id: 'a', name: 5 }] }]],
])('cannot read %s', (_, classes) => {
  expect(parseState(data({ classes }))).toBeNull()
})

test('an active class that does not exist becomes the first one', () => {
  expect(parseState(data({ activeClassId: 'gone' }))?.activeClassId).toBe('A')
})

test('an absent mark that is not allowed becomes present, unknown fields are kept', () => {
  const students = [{ ...an, absent: 'yes' }]
  const state = parseState(data({ classes: [{ ...classA, color: 3, students }] }))
  expect(state?.classes).toEqual([{ ...classA, color: 3, students: [an] }])
})

test('uses the default for one value that is not allowed and keeps the others', () => {
  expect(
    parseState('{"version":1,"settings":{"theme":"pink","other":5},"more":["a"]}'),
  ).toEqual({ ...defaultState, settings: { theme: 'light', other: 5 }, more: ['a'] })
})

test.each([
  ['field', '{"version":1,"settings":{}}'],
  ['group of fields', '{"version":1}'],
  ['group that is not an object', '{"version":1,"settings":[]}'],
])('uses the default for a missing %s', (_, text) => {
  expect(parseState(text)?.settings.theme).toBe(defaultState.settings.theme)
})

test.each([
  ['invalid JSON', '{"version":1,'],
  ['empty text', ''],
  ['null', 'null'],
  ['a list', '[1]'],
  ['a number', '1'],
  ['a newer version', '{"version":2,"settings":{"theme":"dark"}}'],
  ['no version', '{"settings":{"theme":"dark"}}'],
])('cannot read %s', (_, text) => {
  expect(parseState(text)).toBeNull()
})

describe('changes', () => {
  beforeEach(() => void (appState.value = twoClasses))
  const names = () => activeClass().students.map(({ name }) => name)

  test('a new class is empty and active', () => {
    addClass('Lớp 8C')
    expect(appState.value.classes.map(({ name }) => name)).toEqual(['Lớp 6A', 'Lớp 7B', 'Lớp 8C'])
    expect(activeClass()).toMatchObject({ name: 'Lớp 8C', students: [] })
  })

  test('selecting and renaming', () => {
    selectClass('B')
    renameClass('B', 'Lớp 9C')
    expect(activeClass()).toEqual({ ...classB, name: 'Lớp 9C' })
    expect(appState.value.classes[0]).toBe(classA)
  })

  test('deleting makes a remaining class active, and the last one stays', () => {
    selectClass('B')
    deleteClass('B')
    expect(appState.value).toMatchObject({ classes: [classA], activeClassId: 'A' })
    deleteClass('A')
    expect(appState.value.classes).toEqual([classA])
  })

  test('a new roster keeps the whole record of students who stay', () => {
    replaceRoster('A', ['Đỗ Dung', 'Lê An'])
    expect(names()).toEqual(['Đỗ Dung', 'Lê An'])
    expect(activeClass().students[1]).toEqual(an)
    expect(activeClass().students[0]).toEqual({ id: expect.any(String), name: 'Đỗ Dung', absent: false })
    expect(appState.value.classes[1]).toBe(classB)
  })

  test('the same name twice gives two students with different ids', () => {
    replaceRoster('A', ['Lê An', 'Lê An'])
    const [first, second] = activeClass().students
    expect(first).toEqual(an)
    expect(second!.id).not.toBe(first!.id)
  })

  test('attendance changes nothing else', () => {
    setAbsent('A', 'a', true)
    expect(activeClass().students).toEqual([{ ...an, absent: true }, binh])
    setAbsent('A', 'a', false)
    expect(activeClass().students).toEqual([an, binh])
  })

  test('clearing absences leaves other classes alone', () => {
    clearAbsences('A')
    expect(activeClass().students).toEqual([an, { ...binh, absent: false }])
    expect(appState.value.classes[1]).toBe(classB)
  })
})
