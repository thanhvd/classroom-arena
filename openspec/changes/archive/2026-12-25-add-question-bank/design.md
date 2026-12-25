# Design

## Context

The state, the drawer with tabs, dialogs, messages, file reading and the rules for two windows exist. New are a kind of text that has to be formatted, and formulas. Everything runs offline under `default-src 'self'; connect-src 'none'`. See proposal.md for motivation and specs/ for behavior.

## Goals / Non-Goals

**Goals:**

- One component that shows a question or an answer, for the list now and for the result dialog in change 7, at any text size.
- Formatting that cannot create markup, by construction and not by filtering.

**Non-Goals:**

- A complete Markdown or LaTeX. No headings, lists, links, tables or images, no macros.
- Logic for drawing a question. It is in the scope of change 7 and has no user here.

## Decisions

### D1. Formulas become MathML, made by an own small parser

The evidence shows KaTeX syntax: `$...$`, `$$...$$`, `\frac`, `^`, `_`, `\Delta`, upright chemistry with `\to` and `\uparrow`, and an unknown command in red (EVID-010, EVID-011, EVID-021). REQ-039 gives the reason: maths, physics and chemistry in school. So the syntax is that of LaTeX, and the set is what these subjects use from class 6 to 12:

| Group | Commands |
|---|---|
| Structure | `^ _ '` `\frac \dfrac \tfrac \cfrac` `\sqrt[n]{}` `\left \middle \right` `\big` and its sizes |
| Rows | `cases`, `array`, `gathered`, `aligned`, `align`, `split`, `gather`, `equation`, `matrix`, `pmatrix`, `bmatrix`, `vmatrix`; `\\`, also with a length as in `\\[6pt]`, and `&`; `\heva \hoac` of a Vietnamese package |
| Text and letters | `\text \textrm \textbf \textit \mbox` `\mathrm \rm \operatorname \mathbf \boldsymbol \bm \mathbb \mathcal \mathscr`, `\R \N \Z \Q` |
| Above and below | `\vec \overrightarrow \overleftarrow \overparen \wideparen \overbrace \underbrace \overline \bar \hat \widehat \tilde \widetilde \dot \ddot \underline \overset \underset \stackrel \xrightarrow \xleftarrow \xrightleftharpoons` |
| Limits | `\sum \prod \bigcup \bigcap \int \oint \lim \max \min`, `\limits \nolimits \mathop` as MathType writes them |
| Functions | `\sin \cos \tan \cot` and `\tg \cotg` as used in Vietnam, `\log \ln \lg \exp \gcd` and arc functions |
| Numbers | `\binom \dbinom`, `\pmod \mod \bmod` |
| Signs | Greek letters; calculation, comparison, sets, logic, geometry, arrows, dots, spaces; `\not` |

The tables in `src/formula.tsx` are the exact list. Not supported, and therefore red: `\ce{...}`, which has a grammar of its own (the hint in the form shows `\mathrm` for chemistry), lines in tables (`\hline`), `\boxed`, `\cancel`, colors, `\choose`, `\substack` and further typefaces. A sign typed directly (`×`, `≤`, `→`, `°`) works too, and a comma between digits is a decimal comma.

The parser builds MathML elements, which current Chrome, Edge, Firefox and Safari lay out themselves. Text only ever becomes a text node.

The whole question bank, parser included, adds 20 KB to the script of 62 KB (7 KB compressed).

- *KaTeX:* roughly 270 KB of script, 20 KB of styles and a set of font files (sizes from memory, not measured here). It works offline, but builds its own layout beside the MathML it offers to screen readers, and that MathML is what this parser makes directly.
- *Temml:* TeX to MathML like this parser, but the whole language, and a multiple of its size.

Cost of the choice: Chrome and Edge before version 109 (January 2023) show the parts of a formula in one line. Formulas need a font with mathematical metrics for large braces and roots; Windows, macOS and iOS have one. Elsewhere braces stay small and the text is still correct.

Three details come from trying variants in Chromium and WebKit. Chromium paints a sign that has grown only where its small form would have been: at some places of the page the hat over `ABC` was cut off or missing. An invisible shadow around such signs widens the area it paints. A shadow and not an outline, because the high contrast mode of Windows gives outlines a color. The arrow over `AB` has a fixed length, because Chromium at some pixel positions leaves out the head of an arrow that grows, and then a vector reads as a segment. Primes stand beside the letter and not in an exponent, where they are raised twice.

### D2. What an error does

Unknown command: its name in red, parsing goes on. Broken structure (a brace, an `\end` or an argument is missing, two exponents): the whole source as typed, with its dollar signs, in red. `%` is a percent sign, not a comment, because a comment would make text vanish.

Limits: 5,000 characters and 40 levels per formula. Beyond them the source is shown. This keeps a pasted accident from exhausting the stack of the browser.

### D3. Where a formula starts

`$` is also money. A pair counts as a formula when both signs touch its content, or when both have a space inside and none of them follows a letter or number (`$ x^2 $`). The second sign must not be followed by a digit.

Prices in Vietnamese have the sign behind the number, so the sign before the content decides as well. Right behind a digit it starts a formula only when a letter, digit, opening bracket, `\`, `^`, `_` or `|` follows, as in `2$\pi$`; `5$, 10$` and `5$/kg ... 7$/kg` stay text. After a digit and a space, a space inside makes it money: `5 $ và 10 $`. The price of this rule: `Bài 2 $ x $` with spaces inside is text, and `2$-x$` needs a space before the sign. `$5 và x$` cannot be told from a formula and becomes one.

The pair must be in one line; `$$` can span lines. Everything else is a dollar sign, and `\$` always is.

### D4. Formatting

A single pass splits the text into code, formulas, escaped signs, asterisks and plain text; a second one pairs the asterisks. Asterisks open only before a visible character and not after a letter, digit or closing bracket, and close the other way round, never across a blank line. That leaves `2*3*4`, lists with `* ` and the equation mark `(*)` alone. Bold and italic nest once.

Line breaks stay in the text and are shown by CSS (`white-space: pre-wrap`).

HTML is not interpreted at all. A sanitizer for simple tags would be a second, riskier way to get the same bold text.

### D5. Data

```ts
interface Question { id: string; subject: string; text: string; answer: string }
interface AppState { ...; questions: Question[] } // may be empty
```

The source text is stored, cleaned of invisible characters except the joiner inside emoji. Missing `questions` means data from before this change and gives the samples; an empty list stays empty; anything else that is not a list of records with four texts makes the data unreadable. Unknown fields are kept.

### D6. The typed question

It is held outside the tab, so it outlives the drawer. After adding, the fields show it as empty as long as the question is in the state, and it is really dropped when the question is known to be in the storage, or when the teacher deletes it. If another window's data wins, the question is not in the state and its text shows again without further code. This is the rule of the name list (D9 of add-class-roster) for one question; of several questions added after a failed save only the last one comes back.

### D7. Files

Reading, encodings and splitting into cells are those of the class roster. A first row with a known header is required: questions hold commas, semicolons and long text, so guessing columns would show answers as part of a question. A single header `Câu hỏi` makes one question per line.

The shared function for quoted cells took quotation marks at the start of a cell for CSV quotes even when text followed. For names this did not matter; a question such as `"Truyện Kiều" là của ai?` would lose them. Now a quoted cell has to end at a separator or a line end. The function searches for the next quotation mark instead of matching a cell with one pattern: the first pattern for this took time that doubled with every letter behind a mark without a partner. Every mark is now looked at a fixed number of times, and files of 1 MB made of any repeated signs take at most 1.7 s (a million blank lines; others under 0.8 s).

Only line breaks are dropped before the header, since a tab there is a blank first cell. The answer comes from a column named as an answer, otherwise from one named as a solution or hint. Other columns with content are named in the message, except row numbers.

For lost letters the check of the roster (any `?`) does not work, since questions have question marks. A `?` between a letter and a small letter can be a lost one, but also a missing space or part of a web address. Lost letters are never alone, so a file is refused when such a place is in the first row, or when there are at least two and more than one for every four letters that still have accents. Web addresses are left out of the count.

The file adds questions and never replaces any, so nothing is asked before.

### D8. Wide formulas

A formula cannot break into lines in Chromium. Each one sits in its own box that scrolls sideways when needed, and a word joiner keeps a following comma on its line. The box is `inline-flex` in a line, because this kind of box keeps the baseline of its content also when it scrolls (checked in Chromium and WebKit; `inline-block` does not).

## Risks / Trade-offs

- [A teacher uses a command outside the list] → It shows in red in the list right after adding; one line in a table adds it.
- [Screen readers differ in how well they read MathML, and in Vietnamese] → The structure is the standard one. Not checked with a real screen reader.
- [No math font on some Linux and Android devices] → Readable, but with small braces. A bundled font (about 400 KB or more) can be added if such devices matter.
- [Correcting a typo means deleting and adding again] → As in the original; editing is OPT-004.
- [A file added twice gives every question twice] → Visible at once in the number; accepted.

## Migration Plan

Data from change 4 has no `questions` and gets the samples. Going back to change 4 keeps the field, since older versions do not touch what they do not know.
