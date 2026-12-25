import { isValidElement, type ComponentChildren } from 'preact'
import { describe, expect, test } from 'vitest'
import { format } from './QuestionText'

/** Bold as <b>, italic as <i>, code as [..], formulas as {..}, those on their own line as {{..}}. */
function shown(content: ComponentChildren): string {
  if (Array.isArray(content)) return content.map(shown).join('')
  if (!isValidElement(content)) return String(content ?? '')
  const { type, props } = content as { type: unknown; props: any }
  if (type === 'strong') return `<b>${shown(props.children)}</b>`
  if (type === 'em') return `<i>${shown(props.children)}</i>`
  if (type === 'code') return `[${props.children}]`
  return props.display ? `{{${props.source}}}` : `{${props.source}}`
}
const show = (text: string) => shown(format(text)).replaceAll('\u2060', '')

test.each([
  ['bold, italic and code', '**đậm** và *nghiêng* và `a*b$c$`', '<b>đậm</b> và <i>nghiêng</i> và [a*b$c$]'],
  ['bold and italic', '***cả hai***', '<b><i>cả hai</i></b>'],
  ['italic inside bold', '**Cho *x***', '<b>Cho <i>x</i></b>'],
  ['bold inside italic', '*a **b***', '<i>a <b>b</b></i>'],
  ['bold with punctuation', '**Câu 1:** Nêu (**hai**) ý, **"ba"**.', '<b>Câu 1:</b> Nêu (<b>hai</b>) ý, <b>"ba"</b>.'],
  ['bold directly before a bracket', '**Câu 1**(2 điểm)', '<b>Câu 1</b>(2 điểm)'],
  ['italic over two lines', '*Trăng ơi\ntừ đâu đến*', '<i>Trăng ơi\ntừ đâu đến</i>'],
  ['formula inside bold', '**Tính $a*b$ và *giải thích***', '<b>Tính {a*b} và <i>giải thích</i></b>'],
  ['line breaks', 'a\nb\n\nc', 'a\nb\n\nc'],
])('%s', (_, text, expected) => {
  expect(show(text)).toBe(expected)
})

test.each([
  '2*3*4', '2**3**2', 'a*b*c', '* một\n* hai', 'phương trình (*), từ (*) suy ra', 'từ (**) và (**)', '5 * 3 * 2',
  '*một phía', 'một phía*', '**một phía', 'chỗ trống ****', '********', '`mở', 'từ*: nghĩa của từ*',
  '*không qua\n\ndòng trống*', '**a *b', '_a_ __b__ # c > d [e](f) ![g](h)',
])('stays as typed: %j', (text) => {
  expect(show(text)).toBe(text)
})

describe('formulas', () => {
  test.each([
    ['in the line', 'Giải $x^2$.', 'Giải {x^2}.'],
    ['with spaces on both sides', 'Giải $ x^2 $.', 'Giải { x^2 }.'],
    ['directly after a number', '2$\\pi$ và 30$^o$ và 2$(x+1)$', '2{\\pi} và 30{^o} và 2{(x+1)}'],
    ['after a number and a space', 'Bài 2 $x^2$, bài 3 $-x$', 'Bài 2 {x^2}, bài 3 {-x}'],
    ['next to Vietnamese words', 'số$x$là ẩn, giá 5$ khi $x$ là 2', 'số{x}là ẩn, giá 5$ khi {x} là 2'],
    ['with an escaped dollar inside', '$5\\$ + x$', '{5\\$ + x}'],
    ['on its own line', 'a:\n$$x$$\nb', 'a:{{x}}b'],
    ['on its own line, over several lines', '$$\nx \\\\\ny\n$$', '{{\nx \\\\\ny\n}}'],
    ['on its own line within text', 'a $$x$$ b', 'a {{x}}b'],
    ['after a price', 'từ $5 đến $x$', 'từ $5 đến {x}'],
    ['two in one line', '$a$ và $b$', '{a} và {b}'],
  ])('%s', (_, text, expected) => {
    expect(show(text)).toBe(expected)
  })

  test.each([
    'Bút giá 5$ và vở giá 10$', 'from $5 to $10', '$5, $10', '$5-$10', '5$ hay $5', 'giá 5$', '$', '$$', '$$$', '$$$$', '$ $',
    '$$ $$', '$a\nb$',
    'Giá 5$, 10$ và 15$', 'giá 5$; 7$', 'từ 5$-10$', 'từ 5$–10$', 'từ 5$/kg đến 7$/kg', '(5$) và (10$)', '5 $ và 10 $', 'Mua 5$. Bán 7$.',
    '5$ + 10$ = 15$',
  ])('are not seen in %j', (text) => {
    expect(show(text)).toBe(text)
  })

  test('a backslash keeps a sign', () => {
    expect(show('\\$5 và \\$6, \\*a\\*, \\`b\\`')).toBe('$5 và $6, *a*, `b`')
  })
})

test('a comma or bracket stays on the line of its formula', () => {
  expect(shown(format('($x$), $y$ là'))).toBe('(\u2060{x}\u2060), {y} là')
})

test('prices in bold keep their signs', () => {
  expect(show('giá **5$** và **7$**')).toBe('giá <b>5$</b> và <b>7$</b>')
})

test('markup is text', () => {
  const text = '<i onclick="alert(1)">x</i> <img src=x onerror=alert(1)> &lt;b&gt; <script>'
  expect(format(text).every((part) => typeof part === 'string')).toBe(true)
  expect(show(text)).toBe(text)
})

test('long texts full of signs take no noticeable time', () => {
  const start = performance.now()
  for (const sign of ['$', '$$', '$a', '$$a', '*', '*a ', '**a ', ' *a* ', '`', '`a', '\\', '\n', '\n ', ' ', '$a$', '$a\\']) {
    format(sign.repeat(100_000 / sign.length))
    format('$$' + sign.repeat(100_000 / sign.length))
  }
  expect(performance.now() - start).toBeLessThan(10_000) // usual are 0.2 s; a busy computer needs more
})
