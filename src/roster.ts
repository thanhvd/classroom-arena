import type { Student } from './state'

/** Equal names are equal text after this, however they were typed, pasted or encoded. */
export function cleanName(text: string) {
  return text
    .normalize('NFC')
    .replace(/\p{Cf}/gu, '') // invisible: zero-width characters, byte-order mark, soft hyphen
    .replace(/[\s\p{Cc}]+/gu, ' ')
    .trim()
}

/** The last two words, which hold the given name in Vietnamese; shorter names are kept whole. */
export function shortName(name: string) {
  return name.split(' ').slice(-2).join(' ')
}

/** Short names for a list; students who would look the same get their full names. */
export function listNames(names: string[]) {
  const short = names.map(shortName)
  return names.map((name, i) => {
    const same = short.filter((other) => other === short[i])
    return same.length > 1 ? name : short[i]!
  })
}

/**
 * Finds the students of the old list in the new one. Of several students with the same name the
 * first in the old list goes with the first in the new list, so surplus ones are removed from the
 * end. `matched` has one place per new name, empty for a new student.
 */
export function matchRoster(old: Student[], names: string[]) {
  const removed = old.map((student, i) => ({ number: i + 1, student }))
  const matched = names.map((name) => {
    const index = removed.findIndex(({ student }) => student.name === name)
    return index < 0 ? undefined : removed.splice(index, 1)[0]!.student
  })
  return { matched, removed }
}

type Row = string[]

export interface Reading {
  names: string[]
  /** Lines with text that gave no name. The teacher sees them before they are left out. */
  skipped: string[]
}

/**
 * A line without a tab is one name, with its commas, semicolons and quotes. Lines with tabs are
 * rows of a table.
 */
export function parsePasted(text: string): Reading {
  return read(splitPlain(unixLines(text), '\t'), true)
}

export function parseFile(text: string): Reading {
  const lines = unixLines(text)
  const tables = ['\t', ';', ','].map((separator) => splitQuoted(lines, separator))
  // The separator that gives a name header the most cells, otherwise the one that splits the most
  // rows; the first one when several do.
  const headerCount = (rows: Row[]) => rows.find((row) => nameColumns(row).length > 0)?.length ?? 0
  const splitRows = (rows: Row[]) => rows.filter((row) => row.length > 1).length
  const better = (a: Row[], b: Row[]) =>
    headerCount(a) - headerCount(b) || splitRows(a) - splitRows(b)
  return read(tables.reduce((best, rows) => (better(rows, best) > 0 ? rows : best)), false)
}

export function unixLines(text: string) {
  return text.replace(/\r\n?/g, '\n')
}

function splitPlain(text: string, separator: string): Row[] {
  return text.split('\n').map((line) => line.split(separator))
}

const SPACES = /[^\S\t\n]*/y
function afterSpaces(text: string, at: number) {
  SPACES.lastIndex = at
  SPACES.test(text)
  return SPACES.lastIndex
}

/** The sign that closes a quoted cell; doubled ones are part of its text. -1 when there is none. */
function closingQuote(text: string, open: number) {
  let at = text.indexOf('"', open + 1)
  while (at >= 0 && text[at + 1] === '"') at = text.indexOf('"', at + 2)
  return at
}

/**
 * A cell in quotes may hold separators, line ends and doubled quotes (RFC 4180). Quotes that do not
 * enclose the whole cell belong to the text. Searches for signs instead of one pattern for a whole
 * cell, which took exponential time when the closing quote was missing.
 */
export function splitQuoted(text: string, separator: string): Row[] {
  const rows: Row[] = [[]]
  for (let start = 0; ; ) {
    const open = afterSpaces(text, start)
    const close = text[open] === '"' ? closingQuote(text, open) : -1
    let end = close < 0 ? start : afterSpaces(text, close + 1)
    const isEnd = (at: number) => at >= text.length || text[at] === separator || text[at] === '\n'
    const whole = close >= 0 && isEnd(end)
    if (!whole) for (end = start; !isEnd(end); ) end++
    rows.at(-1)!.push(whole ? text.slice(open + 1, close).replaceAll('""', '"') : text.slice(start, end))
    if (end >= text.length) return rows
    if (text[end] === '\n') rows.push([])
    start = end + 1
  }
}

// Headers are compared without accents, case, spaces and signs. A full name may be followed by more
// words, but not by those for a part of the name or another person.
const FULL =
  /^ho(va)?ten(?!dem|lot|cha|me|bo|ba|phuhuynh|giaovien|gv|nguoi)|^tendaydu$|^(hocsinh|hocvien|students?|pupils?)$|^(students?|pupils?|full|display)+names?$|^names?of(the)?(student|pupil)s?$/
const FAMILY = /^ho(va)?(ten|chu)?(dem|lot)?$|^(last|sur|family)names?$/
const MIDDLE = /^(ten|chu)?(dem|lot)$|^middlenames?$/
const GIVEN = /^ten(goi|hocsinh|hs|hocvien)?$|^(first|given|fore)?names?$/

const hasLetter = (text: string) => /\p{L}/u.test(text)

function read(rows: Row[], pasted: boolean): Reading {
  const names: string[] = []
  const skipped: string[] = []
  const collect = (part: Row[], cells: (row: Row) => Row) => {
    for (const row of part) {
      const name = cleanName(withoutNumber(cells(row).join(' ')))
      const text = cleanName(row.join(' '))
      if (name) names.push(name)
      else if (hasLetter(text)) skipped.push(text)
    }
  }

  // In pasted text, a single word such as "Học sinh" is a header only at the top.
  const top = rows.findIndex((row) => row.some(cleanName))
  const start = rows.findIndex(
    (row, i) =>
      (nameColumns(row).length > 0 || numberColumn(row) >= 0) &&
      (!pasted || i === top || row.filter(cleanName).length > 1),
  )
  if (start < 0) {
    collect(rows, guessCells(rows))
    return { names, skipped }
  }

  const header = rows[start]!
  const above = rows.slice(0, start)
  const below = rows.slice(start + 1)
  // Above the header of a table file are titles. Above any other header can be students.
  if (pasted) collect(above, guessCells(above))
  else if (header.length === 1) collect(above, () => [])

  // Below a numbered list are totals and signatures, which have no roll number.
  const hasNumber = (row: Row) => /\d/.test(row[numberColumn(header)] ?? '')
  const numbered = below.some(hasNumber)
  const nameCells = nameColumns(header).length > 0 ? headerCells(header) : guessCells(below)
  collect(below, (row) => {
    if (pasted && row.length === 1) return row
    return numbered && !hasNumber(row) ? [] : nameCells(row)
  })
  return { names, skipped }
}

/** Picks the cells of the name by the header of the table. */
function headerCells(header: Row) {
  const columns = nameColumns(header)
  // School forms merge the header of the full name over two columns, so the second one is blank.
  const second = columns[0]! + 1
  const merged = columns.length === 1 && !cleanName(header[second] ?? '')
  return (row: Row) => {
    const cells = columns.map((column) => row[column] ?? '')
    if (merged && hasLetter(row[second] ?? '')) cells.push(row[second]!)
    return cells
  }
}

/** Picks the cells of the name in rows without a known header: the first one that can be a name. */
function guessCells(rows: Row[]) {
  const column = (row: Row) => (row.length > 1 ? row.findIndex(isNameCell) : 0)
  const inTable = rows.filter((row) => row.length > 1 && column(row) >= 0)
  const width = areGivenNames(inTable.map((row) => row[column(row) + 1])) ? 2 : 1
  return (row: Row) => (column(row) < 0 ? [] : row.slice(column(row), column(row) + width))
}

/**
 * Whether a column without a header holds the given names for the column before it: single words
 * that mostly differ. Gender or ethnicity repeat, which shows only in a list of some length, so
 * their usual words are never taken alone.
 */
// ponytail: a guess; offer column mapping (OPT-007) if it fails.
function areGivenNames(column: (string | undefined)[]) {
  const filled = column.map((cell) => cleanName(cell ?? '')).filter(Boolean)
  if (filled.every((cell) => /^(nam|nữ|male|female|kinh)$/i.test(cell))) return false
  return filled.every((cell) => /^\p{L}+$/u.test(cell)) && new Set(filled).size > column.length / 2
}

/** Removes a roll number such as "3. ", "3)" or "3 "; a line that is only a number stays. */
function withoutNumber(text: string) {
  return text.replace(/^\s*\d+(\s*[.)\-:]\s*|\s+)/, '')
}

function isNameCell(cell: string) {
  const text = cleanName(cell)
  const isCode = /^\S*\d\S*$/.test(text)
  return hasLetter(text) && !isCode && !text.includes('@')
}

/** The column of roll numbers when the row starts with its header, otherwise -1. */
function numberColumn(row: Row) {
  const first = row.findIndex(cleanName)
  // Accents count here: "Nô" is a name.
  return /^(stt|tt|no\.?|số tt|số thứ tự)$/i.test(cleanName(row[first] ?? '')) ? first : -1
}

/** The columns that make up the name, in order; empty when the row is not a header. */
function nameColumns(row: Row) {
  const headers = row.map(plain)
  const find = (pattern: RegExp) => headers.findIndex((header) => pattern.test(header))
  const full = find(FULL)
  if (full >= 0) return [full]
  const given = find(GIVEN)
  return given < 0 ? [] : [find(FAMILY), find(MIDDLE), given].filter((column) => column >= 0)
}

export function plain(header: string) {
  return header
    .normalize('NFD')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/[^\p{L}\p{N}]/gu, '')
}

export const MAX_FILE_BYTES = 1_000_000

/** The text of a file, or null when it is not text in UTF-8 or UTF-16. */
export async function readTextFile(file: Blob): Promise<string | null> {
  try {
    const bytes = new Uint8Array(await file.arrayBuffer())
    const encoding =
      bytes[0] === 0xff && bytes[1] === 0xfe
        ? 'utf-16le'
        : bytes[0] === 0xfe && bytes[1] === 0xff
          ? 'utf-16be'
          : 'utf-8'
    const text = new TextDecoder(encoding, { fatal: true }).decode(bytes)
    return text.includes('\0') ? null : text
  } catch {
    return null
  }
}

/** Excel's plain CSV format writes "?" for letters it cannot store. */
export function lostLetters(names: string[]) {
  return names.some((name) => /[?\uFFFD]/.test(name))
}
