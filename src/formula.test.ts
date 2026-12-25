import type { ComponentChildren, VNode } from 'preact'
import { describe, expect, test } from 'vitest'
import { readFormula } from './formula'

/** The elements as short markup: tag(content), with rows without a tag and ∅ for nothing. */
function shown(content: ComponentChildren): string {
  if (Array.isArray(content)) return content.map(shown).filter(Boolean).join(' ')
  if (typeof content !== 'object' || content === null) return String(content ?? '')
  const { type, props } = content as VNode<any>
  if (type === 'mspace' || props.children === '\u2061') return ''
  const inner = shown(props.children) || '∅'
  if (props.class === 'invalid') return `?${inner}`
  if (type === 'math' || (type === 'mrow' && !props.class)) return inner
  if (type === 'mi' && props.mathvariant) return `'${inner}'`
  if (/^(mi|mn|mo|mtext)$/.test(type as string)) return inner.replaceAll('\u00A0', '_')
  return `${(type as string).slice(1)}(${inner})`
}
const show = (source: string) => {
  const formula = readFormula(source, false)
  return formula && shown(formula)
}

test.each([
  // What the original was seen to show (EVID-010, EVID-011, EVID-021).
  ['x^2 - 5x + 6 = 0', 'sup(x 2) − 5 x + 6 = 0'],
  ['\\Delta = b^2 - 4ac', "'Δ' = sup(b 2) − 4 a c"],
  ['\\frac{1}{2} + \\frac{1}{3}', 'frac(1 2) + frac(1 3)'],
  ['\\mathrm{Fe + HCl \\to FeCl_2 + H_2 \\uparrow}', "'Fe' + 'HCl' → sub('FeCl' 2) + sub('H' 2) ↑"],
  ['\\badcmd{x} + \\frac12', '?\\badcmd x + frac(1 2)'],
  // Structure
  ['x_{1,2} = \\frac{-b \\pm \\sqrt{\\Delta}}{2a}', 'sub(x 1,2) = frac(− b ± sqrt(\'Δ\') 2 a)'],
  ['x_1^2 + x^2_1', 'subsup(x 1 2) + subsup(x 1 2)'],
  ['\\sqrt[3]{x+1} \\sqrt2', 'root(x + 1 3) sqrt(2)'],
  ['x^23', 'sup(x 2) 3'],
  ["f'(x) + f''^2", 'f ′ ( x ) + sup(f ′′ 2)'],
  ['{}_{6}^{12}C', 'subsup(∅ 6 12) C'],
  ['^2', 'sup(∅ 2)'],
  ['\\left( \\frac{a}{b} \\right)^2', 'sup(( frac(a b) ) 2)'],
  ['\\left. x \\right|_0^1', 'subsup(∅ x | 0 1)'],
  ['\\left\\{ x \\middle| x > 0 \\right\\}', '{ x | x > 0 }'],
  ['\\big( x \\Big)', '( x )'],
  // Rows
  ['\\begin{cases} x + y = 1 \\\\ x - y = 3 \\end{cases}', '{ table(tr(td(x + y = 1)) tr(td(x − y = 3)))'],
  ['\\left\\{ \\begin{array}{l} x = 1 \\\\ y = 2 \\\\ \\end{array} \\right.', '{ table(tr(td(x = 1)) tr(td(y = 2))) ∅'],
  ['\\begin{aligned} a &= b \\\\ &= c \\end{aligned}', 'table(tr(td(a) td(= b)) tr(td(∅) td(= c)))'],
  ['a = b \\\\ c = d', 'table(tr(td(a = b)) tr(td(c = d)))'],
  // Text and letters
  ['V = S_{đáy} \\cdot h \\text{ với } h > 0', 'V = sub(S đáy) ⋅ h _với_ h > 0'],
  ['x với mọi y', 'x _với_ mọi_ y'],
  ['\\text{50\\% của {A}}', '50%_của_{A}'],
  ['A \\in \\mathbb{R}, \\mathbb{X}', 'A ∈ ℝ , ?\\mathbb{X}'],
  ['\\mathbf{ab} \\mathrm{cm^2}', "row('ab') sup('cm' 2)"],
  // Above and below
  ['\\overrightarrow{AB} + \\vec{AB} + \\vec a', 'over(A B ⟶) + over(A B ⟶) + over(a →)'],
  ['\\widehat{ABC} = 90^\\circ', 'over(A B C ̂) = sup(90 ∘)'],
  ['\\overline{abc} \\bar x \\underline{x}', 'over(a b c ‾) over(x ¯) under(x ‾)'],
  ['\\overset{\\frown}{AB} \\underset{x}{y}', 'over(A B ⌢) under(y x)'],
  ['\\mathrm{2H_2 + O_2 \\xrightarrow{t^o} 2H_2O}', "2 sub('H' 2) + sub('O' 2) over(⟶ sup('t' 'o')) 2 sub('H' 2) 'O'"],
  ['A \\xrightarrow[p]{t} B', 'A underover(⟶ p t) B'],
  // Limits, functions
  ['\\sum_{i=1}^n i', 'underover(∑ i = 1 n) i'],
  ['\\int_0^1 x^2 dx', 'subsup(∫ 0 1) sup(x 2) d x'],
  ['\\lim_{x \\to 0} \\frac{\\sin x}{x}', 'under(lim x → 0) frac(sin x x)'],
  ['\\mathop {\\lim }\\limits_{x \\to 0} x', 'under(lim x → 0) x'],
  ['\\sum\\nolimits_i i', 'sub(∑ i) i'],
  ['\\sin^2 x + \\tg(x)', 'sup(sin 2) x + tg ( x )'],
  // Signs
  ['3,14 + 5{,}4 + 1, 2 + 1.000,5', '3,14 + 5 , 4 + 1 , 2 + 1.000,5'],
  ['20% - 5\\%', '20 % − 5 %'],
  ['a \\not= b \\not\\in C', 'a ≠ b ∉ C'],
  ['x ≤ 2 × 3 → °C', 'x ≤ 2 × 3 → ° C'],
  ['a \\vdots b, a<b', 'a ⋮ b , a < b'],
  ['\\displaystyle \\frac{1}{2}', 'style(frac(1 2))'],
  // As MathType and Vietnamese packages write it
  ['\\begin{cases} x = 1 \\\\[6pt] y = 2 \\\\ [0,2cm] z = [6;7] \\end{cases}', '{ table(tr(td(x = 1)) tr(td(y = 2)) tr(td(z = [ 6 ; 7 ])))'],
  ['a \\\\ [1;2]', 'table(tr(td(a)) tr(td([ 1 ; 2 ])))'],
  ['{\\rm{d}}x + {\\rm H_2O} + x_\\rm{ab}', "'d' x + sub('H' 2) 'O' + sub(x 'ab')"],
  ['\\left\\{ \\begin{gathered} x = 1 \\hfill \\\\ y = 2 \\hfill \\\\ \\end{gathered} \\right.', '{ table(tr(td(x = 1)) tr(td(y = 2))) ∅'],
  ['\\heva{&x = 1\\\\&y = 2} \\hoac{x\\\\y}', '{ table(tr(td(∅) td(x = 1)) tr(td(∅) td(y = 2))) [ table(tr(td(x)) tr(td(y)))'],
  ['\\begin{pmatrix} 1 & 2 \\end{pmatrix} \\begin{vmatrix} 3 \\end{vmatrix}', '( table(tr(td(1) td(2))) ) | table(tr(td(3))) |'],
  ['\\begin{align*} a &= b \\end{align*}', 'table(tr(td(a) td(= b)))'],
  ['x \\in \\mathbb R, \\R, \\mathscr{D}', 'x ∈ ℝ , ℝ , 𝓓'],
  ['\\mathbb{constructor} \\mathbb{toString} \\mathbb{__proto__}', '?\\mathbb{constructor} ?\\mathbb{toString} ?\\mathbb{__proto__}'],
  ['\\underbrace{a \\cdot a}_{n} \\overbrace{b}^{2}', 'under(under(a ⋅ a ⏟) n) over(over(b ⏞) 2)'],
  ['\\binom{n}{k} + \\binom nk', '( frac(n k) ) + ( frac(n k) )'],
  ['a \\equiv b \\pmod{5}', 'a ≡ b ( mod 5 )'],
  ['\\overleftarrow{AB} \\overparen{AB} AB \\bot CD \\backsim E', 'over(A B ⟵) over(A B ⏜) A B ⊥ C D ∽ E'],
  ['\\boldsymbol{x} \\bm{F}', 'row(x) row(F)'],
])('%s', (source, expected) => {
  expect(show(source)).toBe(expected)
})

test('every name in the lists gives a sign or an element, never an unknown command', async () => {
  const { default: code } = await import('./formula.tsx?raw')
  const lists = [...code.matchAll(/table\((?:`([^`]+)`|'([^']+)')/g)].map((list) => (list[1] ?? list[2])!.trim().split(/\s+/))
  const names = lists.flatMap((words) => words.filter((_, i) => i % 2 === 0))
  expect(names.length).toBeGreaterThan(150)
  for (const words of lists) expect(words.length % 2).toBe(0)
  for (const name of names) {
    const formula = show(`\\${name}{x}`)
    expect(formula, name).toBeTruthy()
    expect(formula, name).not.toMatch(/\?|undefined|\\[a-z]/)
  }
  expect(new Set(names).size).toBe(names.length)
})

test('\\limits puts the condition below also in a line of text', () => {
  const beside = (source: string) => JSON.stringify(readFormula(source, false)).match(/"movablelimits":("?\w+"?)/)?.[1]
  expect(['\\lim_x', '\\lim\\limits_x', '\\sum\\limits_x', '\\mathop{\\lim}\\limits_x'].map(beside)).toEqual(['true', '"false"', '"false"', '"false"'])
})

test('a sign in front of a number is no calculation', () => {
  const forms = (source: string) =>
    JSON.stringify(readFormula(source, false)).match(/"form":"prefix"/g)?.length ?? 0
  expect(['x = -5', '(-5)', '2 \\cdot -3', '|-5|'].map(forms)).toEqual([1, 1, 1, 1])
  expect(['a - b', '(a) - b', 'x^2 - 1', '5! - 1', '|x| - 5'].map(forms)).toEqual([0, 0, 0, 0, 0])
})

describe('a structure that cannot be read', () => {
  test.each([
    '\\frac{1}{2', '\\frac{1}', '\\frac', 'x^', 'x_', 'x^2^3', 'x_1_2', '}', '{', 'a}b', '\\sqrt[3{x}', '\\left( x', '\\left(', '\\left x \\right)',
    '\\right)', '\\begin{cases} x', '\\begin{cases} x \\end{array}', '\\begin{table} x \\end{table}', '\\begin', '\\end{cases}',
    '\\begin{constructor}x\\end{constructor}', '\\text{a', '\\text a', '\\frac{a & b}{c}', '\\big', '\\heva{x', '\\binom{n}', '\\begin{pmatrix} x', '{\\mathbb}',
  ])('%s', (source) => {
    expect(show(source)).toBeNull()
  })

  test.each([
    ['braces', '{'.repeat(2000) + '}'.repeat(2000)],
    ['roots', '\\sqrt'.repeat(900) + 'x'],
    ['exponents', 'x' + '^{x'.repeat(1000) + '}'.repeat(1000)],
    ['styles', '\\displaystyle'.repeat(300)],
    ['negations', '\\not'.repeat(1000) + 'x'],
    ['length', 'x'.repeat(5001)],
  ])('beyond the limits: %s', (_, source) => {
    expect(show(source)).toBeNull()
  })

  test('up to the limits everything is shown', () => {
    expect(show('x'.repeat(5000))).toHaveLength(9999)
    expect(show('\\frac{1}{'.repeat(10) + 'x' + '}'.repeat(10))).toContain('frac(1 x)')
  })
})

test('markup becomes text, and no attribute comes from the source', () => {
  const source = '<img src=x onerror=alert(1)> \\text{<b onclick="x">} \\begin{array}{"onclick=x} a \\end{array}'
  const values = (node: any): unknown[] => [node].flat(9).flatMap((one) =>
    typeof one === 'object' && one
      ? [one.type, ...Object.entries(one.props).flatMap(([name, value]) => (name === 'children' ? values(value) : [name, value]))]
      : [],
  )
  const formula = readFormula(source, false)
  expect(shown(formula)).toContain('<b_onclick="x">')
  expect(new Set(values(formula))).toEqual(
    new Set(['math', 'mrow', 'mo', 'mi', 'mn', 'mtext', 'mtable', 'mtr', 'mtd', 'display', 'inline', 'class', undefined, 'array',
      'stretchy', 'false', 'lspace', 'rspace', '0']),
  )
})
