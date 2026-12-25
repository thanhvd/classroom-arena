import { cleanName, plain, splitQuoted, unixLines } from './roster'
import { shuffle } from './selection'
import { defaultState, newId, type Question } from './state'

export const DEFAULT_SUBJECT = 'Câu hỏi chung'

type Entry = Omit<Question, 'id'>

/** Keeps line breaks and spaces inside; invisible characters go, except those that join emoji. */
function cleanText(text: string) {
  return unixLines(text)
    .normalize('NFC')
    .replace(/(?!\u200D)\p{Cf}|(?![\n\t])\p{Cc}/gu, '')
    .trim()
}

/** Returns null when the text has nothing to read. */
export function newQuestion({ subject, text, answer }: Entry): Question | null {
  if (!cleanName(text)) return null
  return {
    id: newId(),
    subject: cleanName(subject) || DEFAULT_SUBJECT,
    text: cleanText(text),
    answer: cleanName(answer) && cleanText(answer),
  }
}

/** The questions that are none of the samples; loading the samples would remove them. */
export function ownQuestions(questions: Question[]) {
  const content = ({ subject, text, answer }: Entry) => JSON.stringify([subject, text, answer])
  const samples = new Set(defaultState.questions.map(content))
  return questions.filter((question) => !samples.has(content(question)))
}

/**
 * Draws a question, each with the same chance, but not the text on screen. Null when there is none.
 * Compares texts, because an import can bring the same question in twice.
 */
export function drawFrom(questions: Question[], shown: Question | null) {
  return shuffle(questions.filter(({ text }) => text !== shown?.text))[0] ?? null
}

// Compared without accents, case, spaces and signs, like the headers of a name list.
const TEXT = /^(noidung|cauhoi|noidungcauhoi|debai|questions?|questiontext)$/
const SUBJECT = /^(mon|monhoc|chude|monchude|subjects?|topics?)$/
const ANSWER = /^(dapan|dapandung|dapso|ketqua|traloi|cautraloi|answers?|correctanswers?)$/
/** Taken as the answer when no column has one of the names above. */
const HELP = /^(loigiai|huongdan|huongdangiai|goiy|goiydapan|dapangoiy|goiytraloi|solutions?|hints?)$/
const NUMBER = /^(stt|tt|so|sott|sothutu|no|id)$/

/**
 * Reads a table whose first row names its columns. Returns null when no column is named as the one
 * with the questions. `skipped` counts rows that hold something else but no question; `unused` names
 * the columns whose content is left out.
 */
export function parseQuestions(text: string) {
  const content = unixLines(text).replace(/^\s*\n/, '') // a tab before the first header is a blank cell
  for (const separator of ['\t', ';', ',']) {
    const [header, ...rows] = splitQuoted(content, separator)
    const columns = header!.map(plain)
    const find = (name: RegExp) => columns.findIndex((column) => name.test(column))
    const [subject, question] = [find(SUBJECT), find(TEXT)]
    if (question < 0) continue
    const answer = find(ANSWER) >= 0 ? find(ANSWER) : find(HELP)
    const filled = rows.filter((row) => row.some(cleanName))
    const questions = filled.flatMap(
      (row) =>
        newQuestion({
          subject: row[subject] ?? '',
          text: row[question] ?? '',
          answer: row[answer] ?? '',
        }) ?? [],
    )
    const unused = header!.filter(
      (name, i) =>
        cleanName(name) &&
        ![subject, question, answer].includes(i) &&
        !NUMBER.test(columns[i]!) &&
        filled.some((row) => cleanName(row[i] ?? '')),
    )
    return { questions, skipped: filled.length - questions.length, unused: unused.map(cleanName) }
  }
  return null
}

const LOST = /\p{L}\?+\p{Ll}/gu

/**
 * Excel's plain CSV format writes "?" for letters it cannot store. Unlike in names, a "?" at the end
 * of a word is normal here, and a missing space after it happens. But lost letters are everywhere:
 * in the header, or in more than one place for every four letters that still have accents.
 */
export function lostLettersInText(text: string) {
  if (text.includes('\uFFFD')) return true
  const words = text.normalize('NFC').replace(/https?:\S+/g, '').trimStart()
  const count = (part: string, sign: RegExp) => part.match(sign)?.length ?? 0
  const places = count(words, LOST)
  return count(words.split('\n', 1)[0]!, LOST) > 0 || (places > 1 && places * 4 > count(words, /[À-ỹ]/g))
}
