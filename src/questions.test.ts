import { beforeEach, describe, expect, test, vi } from 'vitest'
import { drawFrom, lostLettersInText, newQuestion, ownQuestions, parseQuestions } from './questions'
import { parseFile } from './roster'
import { addQuestions, appState, defaultState, deleteQuestion, loadSampleQuestions, parseState } from './state'

const mine = { id: 'q1', subject: 'Toán', text: 'Tính $1+1$.', answer: '' }
const other = { id: 'q2', subject: 'Sử', text: 'Nêu ý nghĩa.', answer: 'Ý' }
const data = (questions: unknown) => JSON.stringify({ ...defaultState, questions })

describe('the draw', () => {
  const four = ['a', 'b', 'c', 'd'].map((text) => ({ id: text, subject: 'Toán', text, answer: '' }))

  test.each([
    ['a first question', null, ['a', 'b', 'c', 'd']],
    ['another question', four[1]!, ['a', 'c', 'd']],
  ])('%s: with every possible random number each comes equally often', (_, shown, expected) => {
    // The shuffle of n asks for a number below n, then below n - 1, and so on.
    let rest = 0
    let below = 0
    const random = vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
      ;(array as Uint32Array)[0] = rest % below
      rest = Math.floor(rest / below--)
      return array
    })
    const counts: Record<string, number> = {}
    for (let i = 0; i < 24; i++) {
      rest = i
      below = expected.length
      const { text } = drawFrom(four, shown)!
      counts[text] = (counts[text] ?? 0) + 1
    }
    random.mockRestore()
    expect(counts).toEqual(Object.fromEntries(expected.map((text) => [text, 24 / expected.length])))
  })

  test('a question that is in the bank twice is not another question', () => {
    const twice = [four[0]!, { ...four[0]!, id: 'copy' }, four[1]!]
    for (let i = 0; i < 20; i++) expect(drawFrom(twice, four[0]!)).toBe(four[1])
    expect(drawFrom(twice.slice(0, 2), four[0]!)).toBeNull()
  })

  test('an empty bank has none', () => expect(drawFrom([], null)).toBeNull())
})

describe('stored questions', () => {
  test('are read with fields that are not known', () => {
    expect(parseState(data([{ ...mine, level: 2 }, other]))?.questions).toEqual([{ ...mine, level: 2 }, other])
  })
  test('an empty bank stays empty, missing questions give the samples', () => {
    expect(parseState(data([]))?.questions).toEqual([])
    expect(parseState(data(undefined))?.questions).toEqual(defaultState.questions)
    expect(defaultState.questions).toHaveLength(5)
  })
  test.each<[string, unknown]>([
    ['null', null],
    ['text', 'Tính'],
    ['an object', { a: mine }],
    ['a question that is text', [mine, 'Tính']],
    ['a question that is null', [null]],
    ...(['id', 'subject', 'text', 'answer'] as const).flatMap((field) => [
      [`no ${field}`, [{ ...mine, [field]: undefined }]] as [string, unknown],
      [`a number as ${field}`, [{ ...mine, [field]: 5 }]] as [string, unknown],
    ]),
  ])('cannot be read: %s', (_, questions) => {
    expect(parseState(data(questions))).toBeNull()
  })
})

describe('a new question', () => {
  test('is cleaned, keeps its line breaks and spaces, and gets the default subject', () => {
    const entry = { subject: ' \u200B ', text: '\uFEFF\r\n  Tính\u00AD:\r\n    x\u0000 👩\u200D🏫\n', answer: ' \n ' }
    expect(newQuestion(entry)).toEqual({
      id: expect.any(String), subject: 'Câu hỏi chung', text: 'Tính:\n    x 👩\u200D🏫', answer: '',
    })
    expect(newQuestion({ subject: ' Toán \n 9 ', text: 'x', answer: 'a\r\nb ' })).toMatchObject({ subject: 'Toán 9', answer: 'a\nb' })
    expect(newQuestion({ subject: '', text: 'Tie\u0302\u0301ng', answer: '' })?.text).toBe('Tiếng')
  })
  test.each(['', '  \n\t ', '\u200B\u00A0', '\u200D'])('%j is no question', (text) => {
    expect(newQuestion({ subject: 'Toán', text, answer: '2' })).toBeNull()
  })
})

describe('changes', () => {
  beforeEach(() => void (appState.value = { ...defaultState, questions: [mine] }))

  test('new ones come first, in their order, and nothing else changes', () => {
    addQuestions([other, { ...other, id: 'q3' }])
    expect(appState.value.questions.map(({ id }) => id)).toEqual(['q2', 'q3', 'q1'])
    deleteQuestion('q3')
    deleteQuestion('unknown')
    expect(appState.value).toEqual({ ...defaultState, questions: [other, mine] })
  })
  test('the samples replace all; own questions are those that differ from them', () => {
    expect(ownQuestions(appState.value.questions)).toEqual([mine])
    loadSampleQuestions()
    expect(appState.value).toEqual(defaultState)
    expect(ownQuestions(defaultState.questions)).toEqual([])
    const changed = { ...defaultState.questions[0]!, answer: '' }
    expect(ownQuestions([changed])).toEqual([changed])
  })
})

describe('files', () => {
  const read = (text: string) => {
    const reading = parseQuestions(text)
    return reading && { ...reading, questions: reading.questions.map(({ subject, text, answer }) => [subject, text, answer]) }
  }
  test.each([',', ';', '\t'])('a table separated by %j', (separator) => {
    const rows = [
      ['STT', 'Môn', 'Câu hỏi', 'Đáp án'],
      ['1', 'Toán', '"Giải, rồi thử lại; nhé:\n$$x^2 = ""4""$$"', '$x = 2$'],
      ['2', '', 'Nêu ý nghĩa?', ''],
    ]
    expect(read('\uFEFF' + rows.map((row) => row.join(separator)).join('\r\n') + '\r\n')).toEqual({
      questions: [['Toán', 'Giải, rồi thử lại; nhé:\n$$x^2 = "4"$$', '$x = 2$'], ['Câu hỏi chung', 'Nêu ý nghĩa?', '']],
      skipped: 0,
      unused: [],
    })
  })
  test('a blank first header keeps the columns in place', () => {
    for (const separator of ['\t', ';', ',']) {
      const rows = [['', 'Môn', 'Câu hỏi', 'Đáp án'], ['1', 'Toán', 'Tính 1+1', '2']]
      expect(read(rows.map((row) => row.join(separator)).join('\n'))?.questions).toEqual([['Toán', 'Tính 1+1', '2']])
    }
  })
  test('a line break before the closing quote of a cell', () => {
    const text = 'Môn,Câu hỏi,Đáp án\nSử,"Nêu ý nghĩa của sự kiện.\n",\nĐịa,Vì sao có gió mùa?,Do chênh lệch khí áp\nVăn,Ai viết Truyện Kiều?,Nguyễn Du'
    expect(read(text)?.questions).toEqual([
      ['Sử', 'Nêu ý nghĩa của sự kiện.', ''],
      ['Địa', 'Vì sao có gió mùa?', 'Do chênh lệch khí áp'],
      ['Văn', 'Ai viết Truyện Kiều?', 'Nguyễn Du'],
    ])
  })
  test.each(['Đáp án', 'Đáp án đúng', 'Đáp số', 'Kết quả', 'Lời giải', 'Hướng dẫn giải', 'Gợi ý', 'Gợi ý đáp án', 'Trả lời'])(
    'answers under the header "%s"', (header) => {
      expect(read(`Câu hỏi;${header}\nTính 1+1;2`)).toEqual({ questions: [['Câu hỏi chung', 'Tính 1+1', '2']], skipped: 0, unused: [] })
    },
  )
  test('columns that are left out are named, except numbers and blank ones', () => {
    expect(read('STT;Câu hỏi;Gợi ý;Mức độ;Đáp án;Ghi chú;\n1;Tính 1+1;Dễ mà;Dễ;2;;x')).toEqual({
      questions: [['Câu hỏi chung', 'Tính 1+1', '2']], skipped: 0, unused: ['Gợi ý', 'Mức độ'],
    })
  })
  test('a single header gives one question for each line, with commas and quotation marks', () => {
    const lines = ['"Truyện Kiều" là của ai, viết khi nào?', 'Chép câu "Trăng ơi"; nêu ý.', 'Tính 1,5 + 2.', '"mở']
    expect(read('\n\nCâu hỏi\n' + lines.join('\n\n'))?.questions.map(([, text]) => text)).toEqual(lines)
  })
  test.each([
    'Question,Answer,Subject', 'đáp án;NỘI DUNG CÂU HỎI;chủ đề', 'Môn / Chủ đề;Đề bài;Lời giải', 'Topic\tQuestions\tSolution',
  ])('the headers %s are known, in any order', (header) => {
    const cells = header.split(/[,;\t]/).map((name) => (/subject|topic|chủ/i.test(name) ? 'S' : /ans|sol|đáp|giải/i.test(name) ? 'A' : 'T'))
    expect(read(`${header}\n${cells.join(header.match(/[,;\t]/)![0])}`)?.questions).toEqual([['S', 'T', 'A']])
  })
  test('rows without a question are counted, blank ones are not', () => {
    expect(read('Môn;Câu hỏi\nToán;\n;\n\nSử;Nêu.\n;  ')).toEqual({ questions: [['Sử', 'Nêu.', '']], skipped: 1, unused: [] })
  })
  test.each(['', 'Tính 1+1.\nTính 2+2.', 'Môn;Đáp án\nToán;2', 'Toán;Câu này;2'])('%j has no column for questions', (text) => {
    expect(parseQuestions(text)).toBeNull()
  })
  test('the samples are refused after Excel has replaced the letters that its old format does not have', () => {
    const rows = defaultState.questions.map(({ text }) => `"${text}"`)
    const excel = (text: string) => text.replace(/[^\x00-\xFF]/g, '?')
    for (const header of ['Câu hỏi', 'Question']) {
      expect(lostLettersInText([header, ...rows].join('\n'))).toBe(false)
      expect(lostLettersInText(excel([header, ...rows].join('\n')))).toBe(true)
    }
    for (const row of rows) expect(lostLettersInText(excel(`Môn,Câu hỏi\n,${row}`)), row).toBe(true)
  })
  test('lost letters are seen, question marks at the end of words are not', () => {
    for (const text of ['Gi?i ph??ng trình', 'Nêu \uFFFD nghĩa', 'Câu hỏi\nGi?i ph??ng trình', 'Môn;Câu h?i\nToán;Tính 1+1']) expect(lostLettersInText(text)).toBe(true)
    for (const text of ['Vì sao?', 'Vì sao?Hãy nêu.', 'Sao??? 5?', 'https://a.vn/x?id=5&y=2', 'a ? b', 'Câu hỏi\nVì sao?em hãy nêu', 'Câu hỏi\nĐúng?sai',
      'Question\nIs a?b:c valid', 'Câu hỏi\nXem https://a.vn/x?utm\nXem https://a.vn/y?utm', 'Câu hỏi\n' + 'Vì sao có gió mùa?em hãy giải thích ngắn gọn.\n'.repeat(3)]) {
      expect(lostLettersInText(text), text).toBe(false)
    }
  })
})

test('large files with any signs are read in one go', () => {
  // A quotation mark without its partner once took time that doubled with every letter behind it.
  const quotes = ['"', '"a', '"a,', '"a\n', '"""a,', '""a,', '",\n', '"a,b"x\n', ' ', '" ', 'a?', 'student']
  for (const start of ['Môn,Câu hỏi,Họ tên\n', '"']) {
    for (const part of quotes) {
      const text = start + part.repeat(300_000 / part.length)
      const from = performance.now()
      parseQuestions(text)
      parseFile(text)
      lostLettersInText(text)
      expect(performance.now() - from, JSON.stringify([start, part])).toBeLessThan(10_000)
    }
  }
}, 60_000)
