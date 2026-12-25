import type { VNode } from 'preact'

// Reads the part of LaTeX that school subjects use and builds MathML, which the browser lays out.
// Only elements named here are created; everything from the source becomes text inside them.

const MAX_LENGTH = 5000
const MAX_DEPTH = 40

/** A list of pairs "name sign name sign ..." */
const table = (pairs: string) => {
  const words = pairs.trim().split(/\s+/)
  return new Map<string, string>(words.flatMap((word, i) => (i % 2 ? [] : [[`\\${word}`, words[i + 1]!] as const])))
}

const LETTERS = table(`
  alpha α beta β gamma γ delta δ epsilon ϵ varepsilon ε zeta ζ eta η theta θ vartheta ϑ iota ι kappa κ
  lambda λ mu μ nu ν xi ξ pi π rho ρ sigma σ varsigma ς tau τ upsilon υ phi ϕ varphi φ chi χ psi ψ omega ω
  Gamma Γ Delta Δ Theta Θ Lambda Λ Xi Ξ Pi Π Sigma Σ Upsilon Υ Phi Φ Psi Ψ Omega Ω
  infty ∞ ell ℓ hbar ℏ emptyset ∅ varnothing ∅ partial ∂ nabla ∇ Re ℜ Im ℑ varpi ϖ N ℕ Z ℤ Q ℚ R ℝ`)

const SIGNS = table(`
  times × cdot ⋅ div ÷ pm ± mp ∓ ast ∗ star ⋆ bullet ∙ oplus ⊕ otimes ⊗ odot ⊙ ominus ⊖ centerdot ⋅
  le ≤ leq ≤ leqslant ⩽ ge ≥ geq ≥ geqslant ⩾ ne ≠ neq ≠ approx ≈ equiv ≡ sim ∼ backsim ∽ simeq ≃ cong ≅ propto ∝
  ll ≪ gg ≫ lt < gt > in ∈ notin ∉ ni ∋ subset ⊂ subseteq ⊆ supset ⊃ supseteq ⊇ cup ∪ cap ∩ setminus ∖
  forall ∀ exists ∃ nexists ∄ neg ¬ land ∧ wedge ∧ lor ∨ vee ∨ therefore ∴ because ∵ mid ∣ nmid ∤
  parallel ∥ nparallel ∦ perp ⊥ bot ⊥ frown ⌢ colon : vdots ⋮ bmod mod mod mod
  to → rightarrow → longrightarrow ⟶ leftarrow ← gets ← longleftarrow ⟵ leftrightarrow ↔ longleftrightarrow ⟷
  Rightarrow ⇒ implies ⟹ Longrightarrow ⟹ Leftarrow ⇐ Leftrightarrow ⇔ iff ⟺ Longleftrightarrow ⟺
  mapsto ↦ rightleftharpoons ⇌ leftrightharpoons ⇋ rightleftarrows ⇄ nearrow ↗ searrow ↘`)

/** Signs without room on their sides. */
const TIGHT = table(`
  uparrow ↑ downarrow ↓ angle ∠ measuredangle ∡ sphericalangle ∢ complement ∁ triangle △ square □ blacksquare ■ circ ∘ degree ° prime ′
  ldots … dots … cdots ⋯ dotsc … dotsb ⋯ ddots ⋱ % % $ $ # # & & _ _ backslash \\`)

const BRACKETS = table(`
  { { } } | ‖ lbrace { rbrace } langle ⟨ rangle ⟩ lfloor ⌊ rfloor ⌋ lceil ⌈ rceil ⌉ vert | lvert | rvert |
  Vert ‖ lVert ‖ rVert ‖`)

const SPACES = table(`, 0.17em : 0.22em > 0.22em ; 0.28em ! -0.17em enspace 0.5em quad 1em qquad 2em hfill 0em`).set('\\ ', '0.25em')

const FUNCTIONS = new Set(
  `sin cos tan cot sec csc tg cotg ctg arcsin arccos arctan arccot arctg sinh cosh tanh log ln lg exp det dim deg
   gcd arg ker`.split(/\s+/).map((name) => `\\${name}`),
)
/** Limits of these stand above and below in a formula on its own line. */
const WITH_LIMITS = new Map<string, string>([...table('sum ∑ prod ∏ bigcup ⋃ bigcap ⋂'), ...['lim', 'max', 'min', 'sup', 'inf'].map((name) => [`\\${name}`, name] as const)])
const INTEGRALS = table('int ∫ iint ∬ iiint ∭ oint ∮')

/**
 * Marks above a letter, and wide ones that grow with what is below them. The wide arrows keep their
 * size: browsers build a growing one from pieces and sometimes leave out its head.
 */
const MARKS = table('vec → bar ¯ hat ^ tilde ~ dot ˙ ddot ¨')
const WIDE_MARKS = table('overrightarrow ⟶ overleftarrow ⟵ overline ‾ overbrace ⏞ overparen ⏜ wideparen ⏜ widehat ̂ widetilde ̃')
const WIDE_VERSION: Record<string, string> = { '→': '⟶', '¯': '‾', '^': '̂', '~': '̃' }

const LONG_ARROWS = table('xrightarrow ⟶ xleftarrow ⟵ xrightleftharpoons ⇌')
const FIXED = /[⟶⟵]/
const FRACTIONS = new Set(['\\frac', '\\dfrac', '\\tfrac', '\\cfrac'])
const TEXTS = new Set(['\\text', '\\textrm', '\\textnormal', '\\textbf', '\\textit', '\\mbox'])
const SIZES = /^\\[bB]igg?[lrm]?$/
const DOUBLE_STRUCK: Record<string, string> = { C: 'ℂ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' }
/** Brackets around each kind of table. */
const TABLES: Record<string, string> = {
  cases: '{', array: '', aligned: '', align: '', 'align*': '', split: '', gathered: '', gather: '', 'gather*': '', equation: '',
  matrix: '', pmatrix: '()', bmatrix: '[]', vmatrix: '||',
}

/** Preact leaves out an attribute whose value is false, but here the browser's default is true. */
const FALSE = 'false' as unknown as boolean
const NBSP = '\u00A0'
/** The space between lines, as in "\\\\[6pt]". */
const LINE_GAP = /(\\\\) ?\[ ?-?[\d.,]+ ?(?:pt|em|ex|cm|mm) ?\]/g
/** Tokens that end a part of a formula; elsewhere they are errors. */
const ENDS = new Set<string | undefined>([undefined, '}', '&', '\\\\', '\\right', '\\middle', '\\end'])

// Command, number with a decimal comma or point, Vietnamese word with the spaces around it, letter
// with its accents, space, any other sign.
const TOKEN =
  /\\(?:[a-zA-Z]+|[^])|\d+(?:[.,]\d+)*| ?[a-zA-Z]{0,8}[À-ÖØ-öø-ɏḀ-ỿ][\p{L}\p{M}]* ?|\p{L}\p{M}*| |[^]/gu

class Invalid extends Error {}

/** Returns null when the structure cannot be read. An unknown command is shown and marked. */
export function readFormula(source: string, display: boolean): VNode | null {
  if (source.length > MAX_LENGTH) return null
  try {
    return <math display={display ? 'block' : 'inline'}>{parse(source)}</math>
  } catch (error) {
    if (error instanceof Invalid) return null
    throw error
  }
}

function parse(source: string): VNode {
  const tokens: string[] = source.replace(/\s+/g, ' ').replace(LINE_GAP, '$1').match(TOKEN) ?? []
  let at = 0
  let depth = 0

  const peek = () => {
    while (tokens[at] === ' ') at++
    return tokens[at]
  }
  const next = () => {
    const token = peek()
    if (token === undefined) throw new Invalid()
    at++
    return token
  }
  const expect = (token: string) => {
    if (next() !== token) throw new Invalid()
  }

  /** The source between braces, with its spaces. */
  function rawGroup() {
    expect('{')
    let raw = ''
    for (let open = 1; ; ) {
      const token = tokens[at++]
      if (token === undefined) throw new Invalid()
      if (token === '{') open++
      if (token === '}' && --open === 0) return raw
      raw += token.replace(/^\\([%$#&_{} ])$/, '$1')
    }
  }

  /** The name of a letter, which can stand without braces. */
  const letterName = () => (peek() === '{' ? rawGroup() : next())

  /** Everything up to one of these tokens, which is left for the caller. */
  function row(ends: (string | undefined)[], upright = false): VNode {
    if (++depth > MAX_DEPTH) throw new Invalid()
    const items: VNode[] = []
    for (let token = peek(); !ends.includes(token); token = peek()) {
      if (ENDS.has(token)) throw new Invalid()
      if (token === '\\displaystyle') {
        at++
        items.push(<mstyle displaystyle>{row(ends, upright)}</mstyle>)
        break
      }
      if (token === '\\rm') {
        at++
        items.push(row(ends, true)) // up to the end of the group: "{\rm d}x"
        break
      }
      const last = items.at(-1)
      const isFunction = FUNCTIONS.has(token!)
      if (isFunction && last && last.type !== 'mo') items.push(space('0.17em'))
      const item = withScripts(upright)
      // A sign after another one belongs to the number behind it, as in "x = -5".
      if (item.type === 'mo' && /^[−+±∓]$/.test(textOf(item)) && isBeforeNumber(items)) {
        Object.assign(item.props, { form: 'prefix' })
      }
      items.push(item)
      if (isFunction) {
        const room = peek() === '(' || ENDS.has(peek()) ? '0' : '0.17em'
        items.push(<mo lspace="0" rspace={room}>{'\u2061'}</mo>) // "function applied to"
      }
    }
    depth--
    return items.length === 1 ? items[0]! : <mrow>{items}</mrow>
  }

  function group(upright: boolean): VNode {
    expect('{')
    const content = row(['}'], upright)
    at++
    // "5{,}4" is the LaTeX way to write a decimal comma.
    if (content.type === 'mo' && /^[.,;]$/.test(textOf(content))) return sign(textOf(content), true)
    return content
  }

  /** A group, or a single sign: "\frac12" is one half. */
  function argument(upright = false): VNode {
    const token = peek()
    if (ENDS.has(token)) throw new Invalid()
    if (/^\d./.test(token!)) tokens.splice(at, 1, token![0]!, ...token!.slice(1).match(TOKEN)!)
    return atom(upright)
  }

  function withScripts(upright: boolean): VNode {
    const first = peek()!
    let base = /^[_^']$/.test(first) ? <mrow /> : atom(upright)
    let limits = WITH_LIMITS.has(first) || /^\\(under|over)brace$/.test(first)
    let low: VNode | undefined
    let high: VNode | undefined
    let primes = ''
    for (let token = peek(); ; token = peek()) {
      if (token === '\\limits' || token === '\\nolimits') {
        limits = token === '\\limits'
        // Otherwise the browser puts them beside the sign in a line of text.
        if (limits && base.type === 'mo') Object.assign(base.props, { movablelimits: FALSE })
      }
      else if (token === "'") primes += '′'
      else if (token !== '_' && token !== '^') break
      at++
      if (token === '_') {
        if (low) throw new Invalid()
        low = argument(upright)
      } else if (token === '^') {
        if (high) throw new Invalid()
        high = argument(upright)
      }
    }
    // Not raised as an exponent: the sign stands high enough already.
    if (primes) base = <mrow>{base}{sign(primes, true)}</mrow>
    if (limits) {
      if (low && high) return <munderover>{base}{low}{high}</munderover>
      if (low) return <munder>{base}{low}</munder>
      return high ? <mover>{base}{high}</mover> : base
    }
    if (low && high) return <msubsup>{base}{low}{high}</msubsup>
    if (low) return <msub>{base}{low}</msub>
    return high ? <msup>{base}{high}</msup> : base
  }

  function atom(upright: boolean): VNode {
    // Each level of nesting comes through here, so this also counts "\sqrt\sqrt\sqrt...".
    if (++depth > MAX_DEPTH) throw new Invalid()
    const node = readAtom(upright)
    depth--
    return node
  }

  function readAtom(upright: boolean): VNode {
    if (peek() === '{') return group(upright)
    const token = next()
    if (token.startsWith('\\')) return command(token, upright)
    if (/^\d/.test(token)) return <mn>{token}</mn>
    if (/^ ?\p{L}{2}|^ |^[À-ÖØ-öø-ɏḀ-ỿ]/u.test(token)) return plainText(token)
    if (/^\p{L}/u.test(token)) {
      let letters = token
      while (upright && /^[a-zA-Z]$/.test(tokens[at] ?? '')) letters += tokens[at++]
      return identifier(letters, upright)
    }
    if (token === '~') return space('0.25em')
    if (token === '-') return sign('−')
    if (token === '*') return sign('∗')
    if (token === '⋮') return command('\\vdots', upright)
    return sign(token, /^[()[\]|/!%°′"?]$/.test(token))
  }

  function command(token: string, upright: boolean): VNode {
    const letter = LETTERS.get(token)
    if (letter) return identifier(letter, upright || /[Α-Ω∇∂]/.test(letter))
    if (SIGNS.has(token)) return sign(SIGNS.get(token)!)
    if (TIGHT.has(token)) return sign(TIGHT.get(token)!, true)
    if (BRACKETS.has(token)) return sign(BRACKETS.get(token)!, true)
    if (SPACES.has(token)) return space(SPACES.get(token)!)
    if (FUNCTIONS.has(token)) return <mi>{token.slice(1)}</mi>
    if (INTEGRALS.has(token)) return <mo>{INTEGRALS.get(token)}</mo>
    if (WITH_LIMITS.has(token)) return <mo movablelimits>{WITH_LIMITS.get(token)}</mo>
    if (FRACTIONS.has(token)) {
      const fraction = <mfrac>{argument(upright)}{argument(upright)}</mfrac>
      return token === '\\dfrac' ? <mstyle displaystyle>{fraction}</mstyle> : fraction
    }
    if (TEXTS.has(token)) return plainText(rawGroup(), token === '\\textbf')
    if (LONG_ARROWS.has(token)) {
      const below = option()
      const arrow = sign(LONG_ARROWS.get(token)!)
      const above = argument(upright)
      return below ? <munderover>{arrow}{below}{above}</munderover> : <mover>{arrow}{above}</mover>
    }
    const mark = MARKS.get(token)
    if (mark || WIDE_MARKS.has(token)) {
      const base = argument(upright)
      const shown = (mark ? base.type === 'mrow' && WIDE_VERSION[mark] : WIDE_MARKS.get(token)) || mark!
      const isFixed = FIXED.test(shown)
      return (
        <mover accent={!isFixed}>
          {base}
          <mo stretchy={shown === mark || isFixed ? FALSE : true}>{shown}</mo>
        </mover>
      )
    }
    if (SIZES.test(token)) return bracket()
    switch (token) {
      case '\\sqrt': {
        const degree = option()
        const base = argument(upright)
        return degree ? <mroot>{base}{degree}</mroot> : <msqrt>{base}</msqrt>
      }
      case '\\left':
        return growing(upright)
      case '\\begin':
        return environment(upright)
      case '\\rm': // as an argument
      case '\\mathrm':
      case '\\operatorname':
        return argument(true)
      case '\\mathbf':
        return <mrow class="bold">{argument(true)}</mrow>
      case '\\boldsymbol':
      case '\\bm':
        return <mrow class="bold">{argument(upright)}</mrow>
      case '\\mathop':
        return argument(upright)
      case '\\mathbb': {
        const name = letterName()
        return Object.hasOwn(DOUBLE_STRUCK, name) ? <mi>{DOUBLE_STRUCK[name]}</mi> : unknown(`${token}{${name}}`)
      }
      case '\\mathcal':
      case '\\mathscr': {
        const name = letterName()
        // The bold script letters: Unicode has all of them in one row.
        return /^[A-Z]$/.test(name) ? <mi>{String.fromCodePoint(0x1d4d0 + name.charCodeAt(0) - 65)}</mi> : unknown(`${token}{${name}}`)
      }
      case '\\underline':
      case '\\underbrace':
        return <munder accentunder>{argument(upright)}<mo stretchy>{token === '\\underline' ? '‾' : '⏟'}</mo></munder>
      case '\\binom':
      case '\\dbinom': {
        const pair = <mfrac linethickness="0">{argument(upright)}{argument(upright)}</mfrac>
        return <mrow>{growingBracket('(', 'prefix')}{pair}{growingBracket(')', 'postfix')}</mrow>
      }
      case '\\pmod':
        return <mrow>{space('1em')}{sign('(', true)}<mi>mod</mi>{space('0.3em')}{argument(upright)}{sign(')', true)}</mrow>
      case '\\heva': // "and" and "or" of equations, from a package common in Vietnam
      case '\\hoac': {
        expect('{')
        const lines = lined(rows('}', upright), 'aligned')
        return <mrow>{growingBracket(token === '\\heva' ? '{' : '[', 'prefix')}{lines}</mrow>
      }
      case '\\overset':
      case '\\stackrel': {
        const above = argument(upright)
        return <mover>{argument(upright)}{above}</mover>
      }
      case '\\underset': {
        const below = argument(upright)
        return <munder>{argument(upright)}{below}</munder>
      }
      case '\\not': {
        const negated = argument(upright)
        return negated.type === 'mo' ? sign(`${textOf(negated)}\u0338`.normalize('NFC')) : <mrow>{unknown(token)}{negated}</mrow>
      }
    }
    return unknown(token)
  }

  /** The part in square brackets after a command, if there is one. */
  function option(): VNode | undefined {
    if (peek() !== '[') return
    at++
    const content = row([']'])
    at++
    return content
  }

  function bracket(form?: string): VNode {
    const token = next()
    if (token === '.') return <mrow /> // no bracket on this side
    const text = BRACKETS.get(token) ?? (/^[()[\]|/<>]$/.test(token) ? token : undefined)
    if (!text) throw new Invalid()
    return form ? growingBracket(text, form) : sign(text, true)
  }

  function growing(upright: boolean): VNode {
    const parts = [bracket('prefix')]
    for (;;) {
      parts.push(row(['\\right', '\\middle'], upright))
      const isLast = next() === '\\right'
      parts.push(bracket(isLast ? 'postfix' : 'infix'))
      if (isLast) return <mrow>{parts}</mrow>
    }
  }

  function environment(upright: boolean): VNode {
    const name = rawGroup()
    if (!Object.hasOwn(TABLES, name)) throw new Invalid()
    if (name === 'array') rawGroup() // the alignment of its columns
    const content = rows('\\end', upright)
    if (rawGroup() !== name) throw new Invalid()
    const [opening, closing] = TABLES[name]!
    const lines = lined(content, /^(align|split)/.test(name) ? 'aligned' : name)
    if (!opening) return lines
    return <mrow>{growingBracket(opening, 'prefix')}{lines}{closing && growingBracket(closing, 'postfix')}</mrow>
  }

  function rows(end: string | undefined, upright = false): VNode[][] {
    const content: VNode[][] = [[]]
    for (;;) {
      content.at(-1)!.push(row(['&', '\\\\', end], upright))
      const token = peek()
      at++
      if (token === '\\\\') content.push([])
      if (token === end) break
    }
    // A line break after the last line is common.
    const last = content.at(-1)!
    if (content.length > 1 && last.length === 1 && isEmpty(last[0]!)) content.pop()
    return content
  }

  const content = rows(undefined)
  if (content.length === 1 && content[0]!.length === 1) return content[0]![0]!
  return lined(content, 'aligned')
}

const lined = (rows: VNode[][], alignment: string) => (
  <mtable class={alignment}>
    {rows.map((cells) => (
      <mtr>
        {cells.map((cell) => (
          <mtd>{cell}</mtd>
        ))}
      </mtr>
    ))}
  </mtable>
)

const textOf = (node: VNode) => String((node.props as { children?: unknown }).children)
const isEmpty = (node: VNode) => node.type === 'mrow' && [(node.props as any).children].flat().length === 0

/** Whether a plus or minus after these belongs to the number behind it. */
function isBeforeNumber(items: VNode[]) {
  const last = items.at(-1)
  if (last?.type !== 'mo') return false
  // A bar opens at the beginning, elsewhere most likely it closes.
  return !/^[)\]}!%°′‖⟩⌋⌉]/.test(textOf(last)) && (textOf(last) !== '|' || items.length === 1)
}

/** Never grows with its neighbors, unlike what browsers do with brackets and arrows by default. */
function sign(text: string, tight = false) {
  const room = tight ? { lspace: '0', rspace: '0' } : {}
  return <mo stretchy={FALSE} {...room}>{text}</mo>
}

function growingBracket(text: string, form: string) {
  const attributes = { form, stretchy: true, fence: true }
  return <mo {...attributes}>{text}</mo>
}

/** A single letter is slanted by the browser unless it is told not to. */
function identifier(text: string, upright: boolean) {
  return upright ? <mi mathvariant="normal">{text}</mi> : <mi>{text}</mi>
}

function plainText(text: string, bold = false) {
  return <mtext class={bold ? 'bold' : undefined}>{text.replace(/ /g, NBSP)}</mtext>
}

const space = (width: string) => <mspace width={width} />
const unknown = (text: string) => <mtext class="invalid">{text}</mtext>
