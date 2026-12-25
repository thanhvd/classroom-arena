import { beforeEach, describe, expect, test } from 'vitest'
import {
  activeClass,
  addClass,
  appState,
  changeSettings,
  clearAbsences,
  defaultState,
  deleteClass,
  giveGrade,
  markCalled,
  parseState,
  renameClass,
  replaceRoster,
  resetCalled,
  restoreCalled,
  selectClass,
  setAbsent,
} from './state'
import { pointsOf } from './scores'

const PRESENTATION = {
  sound: true, voice: false, textSize: 100, overscan: false, shake: 70, reduceFlash: false, reduceMotion: false,
}
const SETTINGS = {
  theme: 'light', turnSize: 1, turnSeconds: 15, noRepeat: true, perks: true, answerSeconds: 60, ...PRESENTATION,
}
const HISTORY = { calledCount: 2, score: 18, lastPerk: 'Gợi ý', grades: { t1: 10, t2: 8 } }
const an = { id: 'a', name: 'Lê An', absent: false, ...HISTORY }
const binh = { id: 'b', name: 'Trần Bình', absent: true, calledCount: 0, lastPerk: '', grades: {} }
const classA = { id: 'A', name: 'Lớp 6A', students: [an, binh], calledIds: ['b', 'a'] }
const chi = { id: 'c', name: 'Vũ Chi', absent: true, calledCount: 1, lastPerk: '', grades: {} }
const classB = { id: 'B', name: 'Lớp 7B', students: [chi], calledIds: ['c'] }
const twoClasses = { ...defaultState, classes: [classA, classB], activeClassId: 'A' }
const data = (changes: object) => JSON.stringify({ ...twoClasses, ...changes })

test('reads valid data', () => {
  expect(parseState(JSON.stringify(twoClasses))).toEqual(twoClasses)
})

test('data without classes gets the sample class and keeps its settings', () => {
  const state = parseState('{"version":1,"settings":{"theme":"dark"}}')
  expect(state).toEqual({ ...defaultState, settings: { ...SETTINGS, theme: 'dark' } })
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
  ['a called list that is not a list', [{ ...classA, calledIds: 'a' }]],
  ['a called list that is null', [{ ...classA, calledIds: null }]],
  ['a called list with something else than ids', [{ ...classA, calledIds: ['a', 5] }]],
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

test('classes from before the called list get an empty one, and nothing else changes', () => {
  const old = { id: 'A', name: 'Lớp 6A', students: [{ id: 'b', name: 'Trần Bình', absent: true }] }
  expect(parseState(data({ classes: [old] }))?.classes).toEqual([
    { ...old, calledIds: [], students: [binh] },
  ])
})

test.each([-1, 1.5, '2', null, {}])('a number of calls that is not allowed (%j) becomes 0', (calledCount) => {
  const classes = [{ ...classA, students: [{ ...an, calledCount }] }]
  expect(parseState(data({ classes }))?.classes[0]!.students).toEqual([{ ...an, calledCount: 0 }])
})

test.each([5, null, {}, undefined])('a last card that is not text (%j) becomes none', (lastPerk) => {
  const classes = [{ ...classA, students: [{ ...an, lastPerk }] }]
  expect(parseState(data({ classes }))?.classes[0]!.students).toEqual([{ ...an, lastPerk: '' }])
})

test('data from before points existed is read, and its students have none', () => {
  const { grades: _, ...old } = an
  expect(parseState(data({ classes: [{ ...classA, students: [old] }] }))?.classes[0]!.students).toEqual([
    { ...an, grades: {} },
  ])
})

test.each([[null], [18], [[10]], [{ t1: '10' }], [{ t1: 10, t2: null }], [{ t1: -5 }]])(
  'damaged points (%j) make the data unreadable, so that a copy keeps them',
  (grades) => {
    expect(parseState(data({ classes: [{ ...classA, students: [{ ...an, grades }] }] }))).toBeNull()
  },
)

test('turn size, turn length, no-repeat, cards and answer time are read, or get their defaults', () => {
  const read = (settings: object) => parseState(data({ settings }))?.settings
  const valid = { theme: 'dark', turnSize: 3, turnSeconds: 20, noRepeat: false, perks: false, answerSeconds: 90, ...PRESENTATION }
  expect(read(valid)).toEqual(valid)
  expect(read({ theme: 'dark' })).toEqual({ ...SETTINGS, theme: 'dark' })
  for (const [turnSize, turnSeconds, noRepeat] of [[0, 0, 0], [4, 10, 1], ['2', '8', 'false'], [null, null, null]]) {
    expect(read({ turnSize, turnSeconds, noRepeat, perks: noRepeat, answerSeconds: turnSeconds })).toEqual(SETTINGS)
  }
})

test('sound, voice and display settings are read, or get their defaults one by one', () => {
  const read = (settings: object) => parseState(data({ settings }))?.settings
  const valid = {
    ...SETTINGS, sound: false, voice: true, textSize: 150, overscan: true, shake: 0, reduceFlash: true, reduceMotion: true,
  }
  expect(read(valid)).toEqual(valid)
  for (const shake of [5, 35, 100]) expect(read({ ...valid, shake })).toEqual({ ...valid, shake })
  for (const shake of [73, -5, 105, 2.5, '70', null]) expect(read({ ...valid, shake })).toEqual({ ...valid, shake: 70 })
  for (const textSize of [120, 1.5, '150', null]) expect(read({ ...valid, textSize })).toEqual({ ...valid, textSize: 100 })
  for (const wrong of [1, 'true', null]) {
    const settings = { sound: wrong, voice: wrong, overscan: wrong, reduceFlash: wrong, reduceMotion: wrong }
    expect(read(settings)).toEqual(SETTINGS)
  }
})

test('uses the default for one value that is not allowed and keeps the others', () => {
  expect(
    parseState('{"version":1,"settings":{"theme":"pink","other":5},"more":["a"]}'),
  ).toEqual({ ...defaultState, settings: { ...SETTINGS, other: 5 }, more: ['a'] })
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
    expect(activeClass()).toMatchObject({ name: 'Lớp 8C', students: [], calledIds: [] })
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
    expect(activeClass().students[0]).toEqual({
      id: expect.any(String),
      name: 'Đỗ Dung',
      absent: false,
      calledCount: 0,
      lastPerk: '',
      grades: {},
    })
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

  test('changing one setting keeps the others', () => {
    changeSettings({ turnSize: 3 })
    changeSettings({ noRepeat: false })
    expect(appState.value).toEqual({ ...twoClasses, settings: { ...SETTINGS, turnSize: 3, noRepeat: false } })
  })

  test('a counted turn adds each student to the called list once and raises the number of calls', () => {
    appState.value = { ...twoClasses, classes: [{ ...classA, calledIds: ['b'] }, classB] }
    markCalled('A', ['a', 'b'], true)
    expect(activeClass()).toEqual({
      ...classA,
      calledIds: ['b', 'a'],
      students: [{ ...an, calledCount: 3 }, { ...binh, calledCount: 1 }],
    })
    markCalled('A', ['a'], true)
    expect(activeClass().calledIds).toEqual(['b', 'a'])
    expect(activeClass().students[0]).toEqual({ ...an, calledCount: 4 })
    expect(appState.value.classes[1]).toBe(classB)
  })

  test('a counted turn stores its card on its students; without a card they keep the last one', () => {
    markCalled('A', ['b'], true, 'Tự lực')
    expect(activeClass().students).toEqual([an, { ...binh, calledCount: 1, lastPerk: 'Tự lực' }])
    markCalled('A', ['a', 'b'], true)
    expect(activeClass().students.map(({ lastPerk }) => lastPerk)).toEqual(['Gợi ý', 'Tự lực'])
  })

  test('a grade is added once for each turn, and a second one replaces it', () => {
    giveGrade('A', ['a', 'b'], 't3', 10, 'Tự lực')
    giveGrade('A', ['a', 'b'], 't3', 10)
    giveGrade('A', ['a', 'b', 'gone'], 't3', 8)
    expect(activeClass()).toEqual({
      ...classA,
      students: [
        { ...an, grades: { t1: 10, t2: 8, t3: 8 }, lastPerk: 'Tự lực' },
        { ...binh, grades: { t3: 8 }, lastPerk: 'Tự lực' },
      ],
    })
    expect(activeClass().students.map(pointsOf)).toEqual([26, 8])
    expect(appState.value.classes[1]).toBe(classB)
  })

  test('a turn started with no-repeat off raises only the number of calls', () => {
    appState.value = { ...twoClasses, classes: [{ ...classA, calledIds: ['b'] }, classB] }
    markCalled('A', ['a', 'b'], false)
    expect(activeClass().calledIds).toEqual(['b'])
    expect(activeClass().students.map(({ calledCount }) => calledCount)).toEqual([3, 1])
  })

  test('putting back and resetting change the called list of one class and nothing else', () => {
    restoreCalled('A', 'b')
    expect(appState.value).toEqual({ ...twoClasses, classes: [{ ...classA, calledIds: ['a'] }, classB] })
    appState.value = twoClasses
    resetCalled('A')
    expect(appState.value).toEqual({ ...twoClasses, classes: [{ ...classA, calledIds: [] }, classB] })
  })
})
