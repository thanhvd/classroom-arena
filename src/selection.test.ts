import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  calledStudents,
  clearDesignation,
  designatedIds,
  drawStudents,
  eligibleStudents,
  endDesignation,
  nobodyLeftPart,
  nobodyLeftText,
  toggleDesignated,
} from './selection'
import {
  appState,
  changeSettings,
  defaultState,
  deleteClass,
  markCalled,
  replaceRoster,
  resetCalled,
  selectClass,
  setAbsent,
  type SchoolClass,
  type Settings,
} from './state'

const student = (id: string, absent = false) => ({ id, name: `Em ${id}`, absent, calledCount: 0, lastPerk: '', grades: {} })
const classOf = (ids: string, changes: Partial<SchoolClass> = {}): SchoolClass => ({
  id: 'A',
  name: 'Lớp 6A',
  students: [...ids].map((id) => student(id)),
  calledIds: [],
  ...changes,
})
const settings = (changes: Partial<Settings> = {}) => ({ ...defaultState.settings, ...changes })
const idsOf = (students: { id: string }[]) => students.map(({ id }) => id).join('')
const draw = (schoolClass: SchoolClass, changes: Partial<Settings> = {}, designated = '') =>
  idsOf(drawStudents(schoolClass, settings(changes), [...designated]))

/** Replaces the random numbers of the browser. */
const useNumbers = (next: () => number) =>
  vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
    ;(array as Uint32Array)[0] = next()
    return array
  })

afterEach(() => vi.restoreAllMocks())

// b is absent, c has been called.
const mixed = classOf('abcd', {
  students: [student('a'), student('b', true), student('c'), student('d')],
  calledIds: ['c'],
})

describe('who can be picked', () => {
  test('present students who are not in the called list', () => {
    expect(idsOf(eligibleStudents(mixed, settings()))).toBe('ad')
  })

  test('called students too when no-repeat is off', () => {
    expect(idsOf(eligibleStudents(mixed, settings({ noRepeat: false })))).toBe('acd')
  })

  test('the called list is in calling order and leaves out students who are gone', () => {
    const called = calledStudents(classOf('abcd', { calledIds: ['d', 'gone', 'a'] }))
    expect(called.map(({ number, student: { id } }) => [number, id])).toEqual([[4, 'd'], [1, 'a']])
  })

  test('the reason why nobody can be picked, and the part of the settings that solves it', () => {
    const allAbsent = { students: [student('a', true)], calledIds: ['a'] }
    expect(nobodyLeftText(classOf(''))).toContain('chưa có học sinh')
    expect(nobodyLeftPart(classOf(''))).toBe('roster')
    expect(nobodyLeftText(classOf('a', allAbsent))).toContain('đang vắng')
    expect(nobodyLeftPart(classOf('a', allAbsent))).toBe('attendance')
    expect(nobodyLeftText({ ...mixed, calledIds: ['a', 'c', 'd'] })).toContain('đều đã lên bảng')
    expect(nobodyLeftPart({ ...mixed, calledIds: ['a', 'c', 'd'] })).toBe('called')
  })
})

describe('draw', () => {
  /** Draws once with every sequence of `length` numbers from 0 to 11, and counts the results. */
  function drawAll(length: number, once: () => string) {
    const counts: Record<string, number> = {}
    let sequence = 0
    let used = 0
    useNumbers(() => Math.floor(sequence / 12 ** used++) % 12)
    for (; sequence < 12 ** length; sequence++) {
      used = 0
      const result = once()
      counts[result] = (counts[result] ?? 0) + 1
      if (used > length) throw new Error('needs longer sequences')
    }
    return counts
  }

  // Each bound for four students divides 12, so equal chances give exactly equal counts.
  test.each([
    [1, 4],
    [2, 12],
    [3, 24],
  ] as const)('turn size %i: every result in every order is equally likely', (turnSize, results) => {
    const counts = drawAll(turnSize + 2, () => draw(classOf('abcd'), { turnSize }))
    expect(Object.keys(counts)).toHaveLength(results)
    expect(new Set(Object.values(counts)).size).toBe(1)
    for (const result of Object.keys(counts)) expect(new Set(result).size).toBe(turnSize)
  })

  test('a designated student is always picked, at each place equally often, with a fair rest', () => {
    const counts = drawAll(4, () => draw(classOf('abcd'), { turnSize: 2 }, 'c'))
    expect(Object.keys(counts).sort()).toEqual(['ac', 'bc', 'ca', 'cb', 'cd', 'dc'])
    expect(new Set(Object.values(counts)).size).toBe(1)
  })

  test('two of three are designated', () => {
    const counts = drawAll(5, () => [...draw(classOf('abcd'), { turnSize: 3 }, 'bd')].sort().join(''))
    expect(Object.keys(counts).sort()).toEqual(['abd', 'bcd'])
    expect(counts.abd).toBe(counts.bcd)
  })

  test('35 students are picked evenly in 35,000 draws', () => {
    // Mulberry32 with a fixed seed, so the result is the same in every run.
    let seed = 1
    useNumbers(() => {
      seed = (seed + 0x6d2b79f5) | 0
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return (t ^ (t >>> 14)) >>> 0
    })
    const ids = Array.from({ length: 35 }, (_, i) => String.fromCharCode(97 + i)).join('')
    const counts = new Map([...ids].map((id) => [id, 0]))
    for (let i = 0; i < 35_000; i++) {
      const id = draw(classOf(ids))
      counts.set(id, counts.get(id)! + 1)
    }
    const chiSquare = [...counts.values()].reduce((sum, count) => sum + (count - 1000) ** 2 / 1000, 0)
    expect(chiSquare).toBeLessThan(65.2) // 34 degrees of freedom: chance exceeds this once in 1,000
  })

  test('random numbers that would favor some students are drawn again', () => {
    // 2 ** 32 is no multiple of 3, so the highest number must not count for three students.
    const numbers = [2 ** 32 - 1, 0, 0]
    const spy = useNumbers(() => numbers.shift()!)
    expect(draw(classOf('abc'))).toHaveLength(1)
    expect(spy).toHaveBeenCalledTimes(3) // two numbers for three students, and one again
  })

  test('small pools: exactly enough, fewer than the turn size, one, nobody', () => {
    for (let i = 0; i < 50; i++) {
      expect([...draw(classOf('abc'), { turnSize: 3 })].sort().join('')).toBe('abc')
      expect([...draw(classOf('ab'), { turnSize: 3 })].sort().join('')).toBe('ab')
      expect(draw(classOf('a'), { turnSize: 2 })).toBe('a')
    }
    expect(draw(classOf(''), { turnSize: 3 })).toBe('')
    expect(draw({ ...mixed, calledIds: ['a', 'c', 'd'] })).toBe('')
    expect(draw(classOf('a', { students: [student('a', true)] }))).toBe('')
  })

  test('absent and called students are never picked, not even when designated', () => {
    const picked = (noRepeat: boolean, designated = '') =>
      Object.keys(drawAll(3, () => draw(mixed, { noRepeat }, designated))).sort().join('')
    expect(picked(true)).toBe('ad')
    expect(picked(true, 'bc')).toBe('ad')
    expect(picked(false)).toBe('acd')
  })

  test('a draw changes neither the class nor the designation', () => {
    appState.value = { ...defaultState, classes: [classOf('abcd')], activeClassId: 'A' }
    const before = appState.value
    const copy = structuredClone(before)
    toggleDesignated('b')
    for (let i = 0; i < 20; i++) {
      const picked = drawStudents(before.classes[0]!, before.settings, designatedIds.value)
      expect(idsOf(picked)).toBe('b')
    }
    expect(appState.value).toBe(before)
    expect(before).toEqual(copy)
    expect(designatedIds.value).toEqual(['b'])
  })
})

describe('designation', () => {
  const start = (turnSize: Settings['turnSize'] = 3) => {
    const classes = [classOf('abcde'), { ...classOf('xy'), id: 'B' }]
    appState.value = { ...defaultState, settings: settings({ turnSize }), classes, activeClassId: 'A' }
  }
  const choose = (ids: string) => [...ids].forEach(toggleDesignated)
  const chosen = () => designatedIds.value.join('')

  beforeEach(() => {
    start()
    clearDesignation()
  })

  test('one too many replaces the earliest choice', () => {
    choose('abcd')
    expect(chosen()).toBe('bcd')
    start(1)
    choose('ab')
    expect(chosen()).toBe('b')
  })

  test('a second choice of the same student takes it back', () => {
    choose('abca')
    expect(chosen()).toBe('bc')
  })

  test('a finished turn ends what it started with, not a choice made since then', () => {
    choose('ab')
    const used = designatedIds.value
    choose('c')
    endDesignation(used)
    expect(chosen()).toBe('c')
  })

  test.each<[string, string, () => void]>([
    ['absent, also when present again', 'bc', () => (setAbsent('A', 'a', true), setAbsent('A', 'a', false))],
    ['called, also when the list is reset', 'bc', () => (markCalled('A', ['a'], true), resetCalled('A'))],
    ['removed from the class', 'bc', () => replaceRoster('A', ['Em b', 'Em c'])],
    ['moved in the list', 'abc', () => replaceRoster('A', ['Em c', 'Em b', 'Em a'])],
    ['class switched and back', '', () => (selectClass('B'), selectClass('A'))],
    ['class deleted', '', () => deleteClass('A')],
    ['turn size below the number', '', () => (changeSettings({ turnSize: 2 }), changeSettings({ turnSize: 3 }))],
    ['another setting', 'abc', () => changeSettings({ theme: 'dark' })],
    ['another student absent', 'abc', () => setAbsent('A', 'e', true)],
  ])('%s: leaves "%s"', (_, left, change) => {
    choose('abc')
    change()
    expect(chosen()).toBe(left)
  })

  test('a turn size that still fits keeps it', () => {
    choose('ab')
    changeSettings({ turnSize: 2 })
    expect(chosen()).toBe('ab')
  })

  test('with no-repeat off a called student stays, and leaves when it is turned on', () => {
    changeSettings({ noRepeat: false })
    markCalled('A', ['a'], true)
    appState.value = {
      ...appState.value,
      classes: [{ ...appState.value.classes[0]!, calledIds: ['a'] }],
    }
    choose('ab')
    expect(chosen()).toBe('ab')
    changeSettings({ noRepeat: true })
    expect(chosen()).toBe('b')
  })

  test('it is not part of the stored state', () => {
    const before = JSON.stringify(appState.value)
    choose('ab')
    expect(JSON.stringify(appState.value)).toBe(before)
  })
})
