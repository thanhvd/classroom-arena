import { describe, expect, test } from 'vitest'
import { cleanName, listNames, lostLetters, matchRoster, parseFile, parsePasted, readTextFile } from './roster'

const pasted = (text: string) => parsePasted(text).names
const fromFile = (text: string) => parseFile(text).names

describe('names', () => {
  test('decomposed letters, invisible characters and spaces do not make another name', () => {
    const name = 'Nguyễn Thị Hồng Ngọc'
    expect(cleanName(name.normalize('NFD'))).toBe(name)
    expect(cleanName('\uFEFF Nguyễn\u00A0Thị  Hồng\u200B Ngọc\u00AD ')).toBe(name)
    expect(cleanName(' \u200B\u00A0')).toBe('')
  })

  test('short names are two words, and full when they are not unique', () => {
    expect(listNames(['Nguyễn Hoàng Bảo Long', 'Lê An', 'Cường'])).toEqual(['Bảo Long', 'Lê An', 'Cường'])
    expect(listNames(['Nguyễn Bảo Long', 'Lê Thu An', 'Trần Bảo Long'])).toEqual([
      'Nguyễn Bảo Long',
      'Thu An',
      'Trần Bảo Long',
    ])
  })
})

describe('matching', () => {
  const student = (id: string, name: string) => ({ id, name, absent: false, calledCount: 0, lastPerk: '', grades: {} })
  const old = [student('1', 'Lê An'), student('2', 'Vũ Chi'), student('3', 'Lê An')]
  const ids = (names: string[]) => {
    const { matched, removed } = matchRoster(old, names)
    return [matched.map((one) => one?.id), removed.map(({ number, student: { id } }) => [number, id])]
  }

  test('students with the same name are matched in order', () => {
    expect(ids(['Lê An', 'Lê An', 'Vũ Chi'])).toEqual([['1', '3', '2'], []])
  })
  test('the surplus one is removed from the end', () => {
    expect(ids(['Vũ Chi', 'Lê An'])).toEqual([['2', '1'], [[3, '3']]])
  })
  test('one more of the same name is a new student', () => {
    expect(ids(['Lê An', 'Lê An', 'Lê An'])).toEqual([['1', '3', undefined], [[2, '2']]])
  })
})

describe('pasted text', () => {
  test('is cleaned', () => {
    const text = '\n  Lê An  \r\n3. Trần  Bình\n4\tCường\n5) Đỗ Dung\n6 Vũ Em\n   \n\t\n7.\t\nHà, 8.5; nữ\n"Tí" Gấm\n'
    expect(pasted(text)).toEqual([
      'Lê An', 'Trần Bình', 'Cường', 'Đỗ Dung', 'Vũ Em', 'Hà, 8.5; nữ', '"Tí" Gấm',
    ])
  })
  test('gives the same names when the saved list is saved again', () => {
    const names = ['Học sinh 1', '12', 'An 2', '<b>Lê An</b>', "O'Neil-Trần", 'Tên Rất Dài '.repeat(9).trim()]
    expect(pasted(names.join('\n'))).toEqual(names)
  })
  test('columns: number, name, mark', () => {
    expect(pasted('1\tLê An\t8,5\n2\tTrần Bình\t9')).toEqual(['Lê An', 'Trần Bình'])
  })
  test('columns with headers', () => {
    expect(pasted('STT\tHọ và tên\tĐiểm\n1\tLê An\t8')).toEqual(['Lê An'])
  })
  test('columns: family name and given name', () => {
    expect(pasted('Lê Văn\tAn\nTrần Thị\tBình\nVũ\tAn')).toEqual(['Lê Văn An', 'Trần Thị Bình', 'Vũ An'])
    expect(pasted('1\tHS1\tLê Văn\tAn\n2\tHS2\tTrần Thị\t\n3\tHS3\tVũ\tChi')).toEqual([
      'Lê Văn An', 'Trần Thị', 'Vũ Chi',
    ])
  })
  test('a repeating column such as gender is not a given name', () => {
    const rows = ['Lê An\tNam', 'Vũ Chi\tNữ', 'Đỗ Dung\tNữ', 'Hồ Em\tNam', 'Lý Gấm\tNữ']
    expect(pasted(rows.join('\n'))).toEqual(['Lê An', 'Vũ Chi', 'Đỗ Dung', 'Hồ Em', 'Lý Gấm'])
  })
  test('a few rows with gender or ethnicity below saved names', () => {
    const names = Array.from({ length: 30 }, (_, i) => `Học sinh ${i + 1}`)
    for (const rows of ['31\tLê Thị Hoa\tNữ', '31\tLê Thị Hoa\tNữ\n32\tTrần Bê\tNam', 'Lê Thị Hoa\tKinh']) {
      const added = rows.includes('Bê') ? ['Lê Thị Hoa', 'Trần Bê'] : ['Lê Thị Hoa']
      expect(pasted([...names, rows].join('\n'))).toEqual([...names, ...added])
    }
  })
  test('a line that looks like a header keeps the names above it', () => {
    expect(pasted('Lê An\nVũ Chi\nHọc sinh\nĐỗ Dung')).toEqual(['Lê An', 'Vũ Chi', 'Học sinh', 'Đỗ Dung'])
    expect(pasted('Lê An\nHồ Tên\nĐỗ Dung')).toEqual(['Lê An', 'Hồ Tên', 'Đỗ Dung'])
  })
  test('a table pasted between typed names loses none of them', () => {
    expect(parsePasted('Lê An\nSTT\tHọ và tên\tLớp\n1\tVũ Chi\t8A\nĐỗ Dung')).toEqual({
      names: ['Lê An', 'Vũ Chi', 'Đỗ Dung'],
      skipped: [],
    })
  })
  test.each(['', ' \n\t\n\u00A0', '1.\n2.\t'])('%j has no names', (text) => {
    expect(pasted(text)).toEqual([])
  })
})

describe('files', () => {
  test.each([
    ['comma, Vietnamese headers, quotes', 'STT,Họ và tên,Ngày sinh,Điểm\r\n1,"Lê An",01/02/2013,8\r\n2,Trần Bình,,\r\n'],
    ['semicolon, code, split names', 'STT;Mã HS;Họ đệm;Tên;Lớp\n1;HS001;Lê;An;8A1\n2;HS002;Trần;Bình;8A1'],
    ['English headers', 'Student Name,Email\nLê An,an@example.com\nTrần Bình,binh@example.com'],
    ['English split names, given name first', 'First Name,Last Name,Email\nAn,Lê,a@example.com\nBình,Trần,b@example.com'],
    ['name and surname', 'Name;Surname\nAn;Lê\nBình;Trần'],
    ['title rows, header over two columns', 'TRƯỜNG THCS A;;;\nDANH SÁCH LỚP 8A1;;;\nSTT;Họ và tên;;Lớp\n1;Lê;An;8A1\n2;Trần;Bình;8A1'],
    ['blank column after the name', 'Họ và tên,,Điểm\nLê An,,8\nTrần Bình,,9'],
    ['decomposed capital headers', 'STT;HỌ VÀ TÊN HỌC SINH\n1;Lê An\n2;Trần Bình'.normalize('NFD')],
    ['tab, name and mark', 'Lê An\t8\nTrần Bình\t9,5'],
    ['semicolon with decimal commas', 'Lê An;8,5\nTrần Bình;9,5'],
    ['no headers, number and code', '1;HS001;Lê An;8A1\n2;HS002;Trần Bình;8A1'],
    ['plain text with numbers', '1. Lê An\r2. Trần Bình\r'],
    ['Excel separator line', 'sep=;\r\nSTT;Họ và tên\r\n1;Lê An\r\n2;Trần Bình'],
    ['closing lines without a name', 'STT;Họ tên\n1;Lê An\n2;Trần Bình\n;\nTổng số: 2;\n'],
  ])('%s', (_, text) => {
    expect(fromFile(text)).toEqual(['Lê An', 'Trần Bình'])
  })

  test('three name columns are joined in the Vietnamese order', () => {
    expect(fromFile('Tên;Họ;Tên đệm\nAn;Lê;Văn')).toEqual(['Lê Văn An'])
  })
  test('quotes hold separators, line ends and quotes', () => {
    expect(fromFile('Họ và tên,Điểm\n"Lê\nAn, ""Tí""",8')).toEqual(['Lê An, "Tí"'])
  })
  test('a quote that is never closed does not swallow the list', () => {
    expect(fromFile('Họ và tên,Điểm\n"Lê An,8\nTrần Bình,9')).toEqual(['"Lê An', 'Trần Bình'])
    // Reading these once took minutes.
    expect(fromFile('Họ tên,Lớp\n"Lê An,6A\nVũ Chi,6A\nNguyễn Thị Minh Anh,6A')).toEqual(['"Lê An', 'Vũ Chi', 'Nguyễn Thị Minh Anh'])
    expect(fromFile('STT,"Họ và tên\n",Lớp\n1,Lê An,6A\n2,Vũ Chi,6A\n3,Nguyễn Thị Minh Anh,6A')).toEqual(['Lê An', 'Vũ Chi', 'Nguyễn Thị Minh Anh'])
  })
  test.each([
    ['two words', 'Bảo Chi'],
    ['a sign', 'Chi (B)'],
    ['the same word as another', 'An'],
  ])('a merged header never loses given names: %s', (_, given) => {
    const text = `STT;Họ và tên;;Lớp\n1;Lê;An;8A\n2;Vũ;${given};8A\n3;;;\n4;;;\n5;;;\n;;Hiệu trưởng;`
    expect(parseFile(text)).toEqual({ names: ['Lê An', `Vũ ${given}`], skipped: ['Hiệu trưởng'] })
  })
  test('a merged header at the end of the row, and marks without a header', () => {
    expect(fromFile('STT;Họ và tên\n1;Lê;An\n2;Vũ;Chi')).toEqual(['Lê An', 'Vũ Chi'])
    expect(fromFile('Họ và tên;;\nLê An;8;\nVũ Chi;9;')).toEqual(['Lê An', 'Vũ Chi'])
  })
  test.each([
    'Tên đầy đủ', 'Tên học viên', 'Họ tên khai sinh', 'Họ và tên học sinh (viết hoa)', 'Student Full Name',
    'Pupil name', 'Name of student', 'Forename',
  ])('the header %s is known', (header) => {
    expect(parseFile(`Lớp;${header}\nBa;Lê An\nBa;Vũ Chi`)).toEqual({ names: ['Lê An', 'Vũ Chi'], skipped: [] })
  })
  test('an unknown header is no student when the row starts with STT', () => {
    expect(parseFile('STT;Tên bé;Lớp\n1;Lê An;8A1\n2;Vũ Chi;8A1')).toEqual({ names: ['Lê An', 'Vũ Chi'], skipped: [] })
  })
  test('names of parents are not the names of students', () => {
    expect(fromFile('STT;Họ tên cha;Họ tên mẹ;Họ và tên\n1;Lê Ba;Vũ Tư;Lê An')).toEqual(['Lê An'])
  })
  test('below a numbered list, rows without a number are skipped and reported', () => {
    const text = 'STT;Họ và tên;;Lớp\n;Họ đệm;Tên;\n1;Lê;An;8A1\n;Vũ;Chi;8A1\n;Tổng số: 2 học sinh;;\n;;;\n36;;;'
    expect(parseFile(text)).toEqual({
      names: ['Lê An'],
      skipped: ['Họ đệm Tên', 'Vũ Chi 8A1', 'Tổng số: 2 học sinh'],
    })
  })
  test('when no row has a number, all rows count', () => {
    expect(fromFile('STT;Họ và tên\n;Lê An\n;Vũ Chi')).toEqual(['Lê An', 'Vũ Chi'])
  })
  test('lines above a header without a table are reported', () => {
    expect(parseFile('Lê An\nHọc sinh\nVũ Chi')).toEqual({ names: ['Vũ Chi'], skipped: ['Lê An'] })
  })
  test('addresses are not names', () => {
    expect(fromFile('an@example.com;Lê An\nchi@example.com;Vũ Chi')).toEqual(['Lê An', 'Vũ Chi'])
  })
  test.each(['', '\n\n', 'STT,Họ và tên,Điểm\n', '1;2;3\n4;5;6'])('%j has no names', (text) => {
    expect(fromFile(text)).toEqual([])
  })
})

describe('encodings', () => {
  const text = 'Họ và tên\nNguyễn Thị Hồng Ngọc'
  const utf16 = (bigEndian: boolean) => {
    const view = new DataView(new ArrayBuffer(2 * text.length + 2))
    ;[...('\uFEFF' + text)].forEach((char, i) => view.setUint16(2 * i, char.charCodeAt(0), !bigEndian))
    return view
  }
  test.each([
    ['UTF-8', text],
    ['UTF-8 with a mark', '\uFEFF' + text],
    ['UTF-16, little end first', utf16(false)],
    ['UTF-16, big end first', utf16(true)],
  ])('reads %s', async (_, content) => {
    expect(fromFile((await readTextFile(new Blob([content])))!)).toEqual(['Nguyễn Thị Hồng Ngọc'])
  })
  test.each([
    ['an old code page', new Uint8Array([0x4c, 0xea, 0x20, 0x41, 0x6e])],
    ['zero bytes', new Uint8Array([0x4c, 0, 0x41, 0])],
  ])('refuses %s', async (_, content) => {
    expect(await readTextFile(new Blob([content]))).toBeNull()
  })
  test('notices lost letters', () => {
    expect(lostLetters(['Lê An', 'Tr?n B?nh'])).toBe(true)
    expect(lostLetters(['Lê An'])).toBe(false)
  })
})
