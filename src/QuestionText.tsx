import type { ComponentChildren, VNode } from 'preact'
import { useMemo } from 'preact/hooks'
import { readFormula } from './formula'

/** Shows a question or an answer with formulas and simple formatting, in the text size around it. */
export function QuestionText({ text }: { text: string }) {
  const content = useMemo(() => format(text), [text])
  return <div class="question-text">{content}</div>
}

/** Asterisks that may start or end bold or italic text. */
interface Stars {
  count: number
  opens: boolean
  closes: boolean
}
type Item = string | VNode | Stars | typeof PARAGRAPH
const PARAGRAPH = Symbol('blank line')
/** Word joiner: keeps a comma or bracket on the line of the formula beside it. */
const NO_BREAK = '\u2060'

// Escaped sign, code, formula on its own line (with the line breaks and spaces around it), formula in a line,
// asterisks, blank line. A sign that starts nothing stays text.
const SPECIAL =
  /\\([$*`])|`([^`\n]+)`|(?:\n[^\S\n]*)?\$\$((?:\\[^]|[^$\\])+)\$\$[^\S\n]*\n?|\$((?:\\.|[^$\\\n])+)\$|(\*+)|\n[^\S\n]*(?=\n)/g

/** Exported for its tests. */
export function format(text: string): ComponentChildren[] {
  const items: Item[] = []
  let plainFrom = 0
  SPECIAL.lastIndex = 0
  for (let found = SPECIAL.exec(text); found; found = SPECIAL.exec(text)) {
    const [whole, escaped, code, block, inline, stars] = found
    const from = found.index
    const to = from + whole.length
    const formula = block ?? inline
    if (formula !== undefined && !isFormula(formula, block !== undefined, text.slice(Math.max(0, from - 2), from), text[to])) {
      SPECIAL.lastIndex = from + 1 // the second sign can be the start of a real one
      continue
    }
    items.push(text.slice(plainFrom, from))
    plainFrom = to
    if (escaped) items.push(escaped)
    else if (code) items.push(<code>{code}</code>)
    else if (formula) {
      if (/[(\[{“"]/.test(text[from - 1] ?? '')) items.push(NO_BREAK)
      items.push(<Formula source={formula} display={block !== undefined} />)
      if (/[)\]}”",.;:!?…%]/.test(text[to] ?? '')) items.push(NO_BREAK)
    }
    else if (stars) items.push(readStars(stars.length, text[from - 1], text[to]))
    else items.push(PARAGRAPH, whole)
  }
  items.push(text.slice(plainFrom))
  return emphasize(items)
}

/** Dollar signs can also be money: "giá 5$, 10$ và 15 $". `before` has two characters. */
function isFormula(source: string, block: boolean, before = '', after = '') {
  if (!source.trim()) return false
  if (block) return true
  const [spaceFirst, spaceLast] = [/^\s/.test(source), /\s$/.test(source)]
  if (spaceFirst !== spaceLast || /\d/.test(after)) return false
  // Behind a number the sign is money, unless what follows can only be a formula: "2$\pi$".
  if (/\d$/.test(before)) return /^[\p{L}\d\\([{|^_]/u.test(source)
  return !(spaceFirst && /[\p{L}\p{N}]$|\d\s$/u.test(before))
}

function readStars(count: number, before = ' ', after = ' '): Item {
  if (count > 3) return '*'.repeat(count)
  return {
    count,
    opens: !/[\p{L}\p{N}\p{M})\]}]/u.test(before) && !/[\s)\]},;:!?]/.test(after),
    closes: !/[\s([{]/.test(before) && !/[\p{L}\p{N}]/u.test(after),
  }
}

/** Pairs the asterisks; those without a partner are shown. */
function emphasize(items: Item[]): ComponentChildren[] {
  // The outermost level, and at most one bold and one italic inside it.
  const levels: { count: number; content: ComponentChildren[] }[] = [{ count: 0, content: [] }]
  const add = (...content: ComponentChildren[]) => levels.at(-1)!.content.push(...content)
  /** Gives up open levels, so that this many are left. */
  const flatten = (left: number) => {
    while (levels.length > left) {
      const { count, content } = levels.pop()!
      add('*'.repeat(count))
      for (const part of content) add(part)
    }
  }

  for (const item of items) {
    if (item === PARAGRAPH) flatten(1)
    else if (typeof item !== 'object' || !('count' in item)) add(item as ComponentChildren)
    else {
      let { count } = item
      while (item.closes && count > 0) {
        const opener = levels.map((level) => level.count > 0 && level.count <= count).lastIndexOf(true)
        if (opener < 0) break
        flatten(opener + 1)
        const { count: size, content } = levels.pop()!
        add(size === 2 ? <strong>{content}</strong> : <em>{content}</em>)
        count -= size
      }
      for (const size of count === 3 ? [2, 1] : count > 0 ? [count] : []) {
        const isOpen = levels.some((level) => level.count === size)
        if (item.opens && !isOpen) levels.push({ count: size, content: [] })
        else add('*'.repeat(size))
      }
    }
  }
  flatten(1)
  return levels[0]!.content
}

function Formula({ source, display }: { source: string; display: boolean }) {
  const formula = readFormula(source, display)
  const signs = display ? '$$' : '$'
  if (!formula) return <span class="invalid">{signs + source + signs}</span>
  return <span class={display ? 'formula block' : 'formula'}>{formula}</span>
}
