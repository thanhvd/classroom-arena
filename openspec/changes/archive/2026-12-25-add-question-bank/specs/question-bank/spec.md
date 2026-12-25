# question-bank Specification

## Purpose

Keeps the questions a teacher asks at the board, and shows them with formulas and simple formatting, safely and readable from the back of a classroom.

## ADDED Requirements

### Requirement: Sample questions on first run
The app SHALL start with five own sample questions when no question data has been saved. A bank that the teacher has emptied SHALL stay empty.

Source: REQ-102, REQ-037, DEC-002

#### Scenario: First run
- **GIVEN** no saved data exists
- **WHEN** the teacher opens the question settings
- **THEN** the bank holds five questions, at least one with a formula

#### Scenario: Data from before questions existed
- **GIVEN** saved data holds classes and settings but no questions
- **WHEN** the app opens
- **THEN** the bank holds the five samples, and classes and settings are kept

#### Scenario: Emptied bank
- **GIVEN** the teacher has deleted every question
- **WHEN** the page is reloaded
- **THEN** the bank is empty and a text says how to add questions

### Requirement: Add a question
The teacher SHALL be able to add a question with a subject, a text and an answer; the answer is optional. The question SHALL be saved at once and shown first in the list, and the number of questions SHALL go up by one.

Source: REQ-033

#### Scenario: New question
- **GIVEN** a bank with five questions
- **WHEN** the teacher adds a question with subject, text and answer
- **THEN** it is the first of six, a message confirms it, and it is still there after a reload

#### Scenario: Several questions in a row
- **WHEN** the teacher has added a question
- **THEN** the fields for text and answer are empty and the subject is still filled in

### Requirement: Question text is required
The app MUST NOT save a question whose text has no visible characters. It SHALL say that the text is missing.

Source: REQ-034

#### Scenario: Only spaces and blank lines
- **WHEN** the teacher adds a question whose text holds only spaces and line breaks
- **THEN** nothing is saved, a message asks for the text, and the text field has the focus

### Requirement: Default subject
A question without a subject SHALL get the subject "Câu hỏi chung".

Source: REQ-035

#### Scenario: No subject
- **WHEN** the teacher adds a question and leaves the subject blank
- **THEN** it is saved with the subject "Câu hỏi chung"

### Requirement: Delete a question after confirmation
The app SHALL delete a question only after the teacher has confirmed it. The confirmation SHALL show which question it is.

Source: REQ-036, DEF-005, DEC-010

#### Scenario: Confirm
- **GIVEN** a bank with several questions
- **WHEN** the teacher deletes one and confirms
- **THEN** exactly this question is gone, also after a reload

#### Scenario: Decline
- **WHEN** the teacher asks to delete a question and cancels
- **THEN** the bank is unchanged

#### Scenario: Deleted in another window meanwhile
- **GIVEN** the confirmation for a question is open
- **WHEN** another window deletes this question, and the teacher confirms
- **THEN** no other question is deleted and a message says that it was already gone

### Requirement: Load the sample questions
The teacher SHALL be able to replace the bank by the five samples. When this would remove other questions, the app SHALL first ask and state their number, and change nothing unless the teacher confirms.

Source: REQ-037, DEF-005, DEC-010

#### Scenario: Empty bank
- **GIVEN** an empty bank
- **WHEN** the teacher loads the samples
- **THEN** the bank holds the five samples, without a confirmation

#### Scenario: Own questions exist
- **GIVEN** a bank with two own questions
- **WHEN** the teacher loads the samples
- **THEN** the confirmation says that two questions are lost; canceling keeps them, and confirming leaves only the five samples

### Requirement: One bank for all classes
All classes SHALL share the same questions.

Source: REQ-038

#### Scenario: Switch the class
- **GIVEN** two classes
- **WHEN** the teacher adds a question and switches to the other class
- **THEN** the question is still in the bank

### Requirement: Typed text is not lost
During a visit, a question that has been typed but not added SHALL survive closing the drawer and changing the tab, and the app SHALL show that it is not added yet. When adding fails because another window has saved first, or an unsaved question is replaced by data of another window, its text SHALL be in the fields again.

Source: DEF-005, UNK-08

#### Scenario: Close the drawer
- **GIVEN** the teacher has typed a question without adding it
- **WHEN** the drawer is closed and opened again, or another tab is shown in between
- **THEN** subject, text and answer are still in the fields, marked as not added

#### Scenario: Another window has saved first
- **GIVEN** another window has saved a change that this one has not noticed yet
- **WHEN** the teacher adds a question
- **THEN** the change of the other window is kept, a message asks to repeat, the typed text is still in the fields, and adding it again succeeds

#### Scenario: Added and then removed
- **WHEN** the teacher adds a question and then deletes it, whether or not it could be saved
- **THEN** the fields for text and answer stay empty

#### Scenario: After a failed save
- **GIVEN** a question was added but could not be saved
- **WHEN** another window saves newer data
- **THEN** the text of the question is in the fields again, marked as not added

### Requirement: Add questions from a file
The teacher SHALL be able to add questions from a text file or CSV file whose first row names a column for the question, in Vietnamese or English, and optionally columns for subject and answer. They SHALL be placed before the existing ones in the order of the file. Rows without a question SHALL be left out and their number reported.

Source: OPT-005, UNK-09

#### Scenario: Table with three columns
- **WHEN** the teacher chooses a CSV file with the headers "Môn", "Câu hỏi" and "Đáp án", separated by commas, semicolons or tabs, and with line breaks inside a quoted question
- **THEN** each row is one question with its subject and answer, line breaks and formulas are kept, and the existing questions are still there

#### Scenario: One question per line
- **WHEN** the file has the single header "Câu hỏi", and questions with commas and quotation marks below it
- **THEN** each line is one question, unchanged, with the subject "Câu hỏi chung"

#### Scenario: Rows without a question
- **WHEN** the file has rows that hold a subject but no question
- **THEN** they are left out and the message states how many

#### Scenario: Blank first header
- **WHEN** a file separated by tabs has the headers "", "Môn", "Câu hỏi", "Đáp án" and the row "1", "Toán", "Tính 1+1", "2"
- **THEN** the question is "Tính 1+1" with the subject "Toán" and the answer "2"

#### Scenario: Quotation mark without its partner
- **WHEN** a cell of the file starts with a quotation mark that is never closed
- **THEN** the page keeps responding, and the question is added with its quotation mark

### Requirement: Answer columns under their usual names
The app SHALL take the answers from a column with one of the usual Vietnamese or English names, such as "Đáp án", "Đáp án đúng", "Đáp số", "Kết quả", "Lời giải", "Hướng dẫn giải" or "Gợi ý". When a file has both an answer and a solution or hint, the answer SHALL be taken.

Source: OPT-005, UNK-09

#### Scenario: Another name for the answer
- **WHEN** the file has the headers "Câu hỏi" and "Đáp số"
- **THEN** the second column becomes the answer

#### Scenario: Hint and answer
- **WHEN** the file has the headers "Câu hỏi", "Gợi ý" and "Đáp án"
- **THEN** the third column becomes the answer, and the message names "Gợi ý" as not added

### Requirement: Columns that are left out are named
When a file has columns with content that the app does not use, the message SHALL name them. Columns with row numbers and columns without a header need not be named.

Source: OPT-005, UNK-09

#### Scenario: Further columns
- **WHEN** the file has the headers "STT", "Câu hỏi", "Đáp số", "Mức độ" and "Ghi chú", all with content
- **THEN** the questions are added with their answers, and the message names "Mức độ" and "Ghi chú"

### Requirement: Unusable question file is refused
The app MUST NOT change the bank when a file has no column for the question, holds no question, is larger than 1 MB, cannot be read as text, or has lost its Vietnamese letters. A message SHALL say what is wrong and how to correct it.

Source: OPT-005, REQ-020, UNK-09

#### Scenario: No known header
- **WHEN** the teacher chooses a file without a header for the question
- **THEN** the bank is unchanged and a message names the headers that are needed

#### Scenario: Letters lost in an old format
- **WHEN** the teacher chooses a file in which Vietnamese letters were replaced by question marks, or that is not text
- **THEN** the bank is unchanged and a message advises the format "CSV UTF-8"

#### Scenario: Question marks that belong there
- **WHEN** the questions of a file end with question marks, one of them lacks the space behind it as in "Vì sao?em hãy nêu", or web addresses hold question marks
- **THEN** they are added

### Requirement: Show formulas
Text between single dollar signs SHALL be shown as a formula within the line, and text between double dollar signs as a centered formula on its own line, in questions and answers.

Source: REQ-039

#### Scenario: Within the line and on its own line
- **WHEN** a question holds `$\frac{1}{2}$` and `$$x^2 - 5x + 6 = 0$$`
- **THEN** a fraction stands in the line, and the equation stands centered below it with a raised 2

#### Scenario: Answer
- **WHEN** an answer holds a formula and the teacher opens the answer
- **THEN** the formula is shown

### Requirement: Notation of school subjects
Formulas SHALL support fractions, roots, raised and lowered signs, Greek letters, signs for calculation, comparison, sets, geometry and arrows, functions, sums, integrals and limits, vectors and other marks above letters, upright and plain text, brackets that grow, and systems of equations, also as MathType writes them.

Source: REQ-039

#### Scenario: Mathematics
- **WHEN** a formula holds `x_{1,2} = \frac{-b \pm \sqrt{\Delta}}{2a}`, `\lim_{x \to 0} \frac{\sin x}{x}`, `\int_0^1 x^2 dx`, `\overrightarrow{AB}` or `\widehat{ABC} = 90^\circ`
- **THEN** each part has its usual form and no command is visible

#### Scenario: Systems of equations
- **WHEN** a formula holds equations in `\begin{cases} ... \end{cases}`, or in `\left\{ \begin{array}{l} ... \end{array} \right.`
- **THEN** the equations stand below each other after one large brace

#### Scenario: System as MathType writes it
- **WHEN** a formula holds `\left\{ \begin{gathered} x = 1 \hfill \\[6pt] y = 2 \hfill \end{gathered} \right.`
- **THEN** the two equations stand below each other after a large brace, and no "6pt" is visible

#### Scenario: Condition below a limit within the line
- **WHEN** a formula within the line holds `\lim\limits_{x \to 1} f(x)`
- **THEN** the condition stands below "lim"

#### Scenario: Marks over several letters
- **WHEN** `\widehat{ABC}` or `\overline{abc}` stands at any place of the page
- **THEN** the mark is visible over all the letters

#### Scenario: Chemistry
- **WHEN** a formula holds `\mathrm{2H_2 + O_2 \xrightarrow{t^o} 2H_2O}`
- **THEN** the symbols are upright, the numbers are lowered, and the condition stands above the arrow

#### Scenario: Vietnamese words in a formula
- **WHEN** a formula holds `V = S_{đáy} \cdot h \text{ với } h > 0`
- **THEN** the words are complete, with their accents and spaces

### Requirement: Invalid formulas stay readable
An unknown command SHALL be shown in the error color with its name, and the rest of the formula SHALL still be formatted. A formula whose structure cannot be read SHALL be shown as typed, in the error color. The rest of the question SHALL be shown normally in both cases.

Source: REQ-041

#### Scenario: Unknown command
- **WHEN** a question holds `$\badcmd{x} + \frac{1}{2}$`
- **THEN** `\badcmd` is visible in the error color, followed by x and the fraction

#### Scenario: Missing brace
- **WHEN** a question holds `Tính $\frac{1}{2$ nhé`
- **THEN** `$\frac{1}{2$` is visible as typed, between the other words

#### Scenario: Excessive nesting
- **WHEN** a formula nests thousands of braces
- **THEN** it is shown as typed, and the app keeps working

### Requirement: Dollar signs that are no formula stay
Dollar signs without a partner, in amounts of money, or after a backslash SHALL be shown as typed.

Source: REQ-041

#### Scenario: Prices
- **WHEN** a question holds "Bút giá 5$ và vở giá 10$" or "from $5 to $10"
- **THEN** the text is shown unchanged

#### Scenario: Escaped sign
- **WHEN** a question holds `\$5`
- **THEN** "$5" is shown

### Requirement: Prices written as "5$" stay text
A dollar sign written behind a number is money: the app SHALL show it as typed when a space, a comma, a dash, a slash, an asterisk, another punctuation mark or a closing bracket follows it. A formula SHALL still be possible behind a number, when its first letter, number, opening bracket or command follows the dollar sign directly, or when a space stands before the dollar sign and none behind it.

Source: REQ-041

#### Scenario: Several prices
- **WHEN** a question holds "Giá 5$, 10$ và 15$", "giá 5$; 7$", "từ 5$-10$", "từ 5$/kg đến 7$/kg", "(5$) và (10$)", "5 $ và 10 $" or "giá **5$** và **7$**"
- **THEN** every dollar sign is visible, no formula is made, and the last two prices are bold

#### Scenario: Formula behind a number
- **WHEN** a question holds `2$\pi$`, `Bài 2 $x^2$` or `Bài 2 $-x$`
- **THEN** the parts between the dollar signs are formulas

### Requirement: Basic formatting
`**text**` SHALL be shown bold, `*text*` italic, text between backticks as code, and line breaks as line breaks. Signs without a partner, or between numbers and letters, SHALL be shown as typed.

Source: REQ-040

#### Scenario: All four
- **WHEN** a question holds a bold word, an italic word, code and two lines
- **THEN** they appear as bold, italic, code and two lines, without the signs

#### Scenario: Formula in bold text
- **WHEN** a question holds `**Tính $a*b$ và *giải thích***`
- **THEN** all of it is bold, the formula keeps its sign, and the last words are also italic

#### Scenario: Signs that are no formatting
- **WHEN** a question holds `2*3*4`, a line that starts with `* `, and `(*)` as the mark of an equation twice
- **THEN** all asterisks are visible and nothing is italic

### Requirement: Markup in questions is text
The app SHALL show HTML in a subject, question, answer or formula as the characters that were typed. It MUST NOT create elements, attributes, links or requests from it.

Source: REQ-042, REQ-104, GAP-14

#### Scenario: Event handler
- **WHEN** a question holds `<i onclick="alert(1)">x</i>`
- **THEN** these characters are visible, and the page has no element with this attribute

#### Scenario: Image from outside
- **WHEN** subject, text, answer, a formula and code each hold an image tag with a foreign address
- **THEN** no image element exists, no request is made and no script runs

### Requirement: Answers are closed at first
The list SHALL show that a question has an answer, but show the answer only when the teacher opens it. A question without an answer SHALL have no such control.

Source: DATA-004, REQ-081, REQ-082

#### Scenario: Open an answer
- **GIVEN** a question with an answer and one without
- **WHEN** the question settings are shown, and the teacher then opens the answer
- **THEN** it was hidden before and is visible afterwards, and the other question offers none

### Requirement: Long questions and wide formulas fit
Questions of any length SHALL be fully readable at viewport widths from 320 px, and the page MUST NOT scroll sideways. A formula that is wider than its place SHALL scroll on its own, and MUST NOT cover or cut off other content.

Source: DEC-011, GAP-20, UNK-08

#### Scenario: Narrow and wide viewport
- **GIVEN** questions with 2,000 characters, one very long word, a wide formula within a line and one on its own line
- **WHEN** they are shown at 320 px, also with text of twice the size, and at 1280 px
- **THEN** only the wide formulas scroll sideways, and their ends can be reached

#### Scenario: Many questions
- **GIVEN** a bank with 500 questions with formulas
- **WHEN** the teacher opens the question settings and adds one more
- **THEN** all are listed, and typing stays without noticeable delay

### Requirement: Formulas have a structure for screen readers
Formulas SHALL reach assistive technology as mathematics with their structure, such as fraction, root and exponent, and not as pictures or as a row of letters.

Source: REQ-039, DEF-013

#### Scenario: Fraction and exponent
- **WHEN** a screen reader reaches `$\frac{1}{2} + x^2$`
- **THEN** the page offers a math element that holds a fraction of 1 and 2 and an exponent 2 on x

### Requirement: Questions are not given to spelling services
The fields for subject, question and answer SHALL turn off the browser's spell checking and automatic completion, because some browsers send such text to a service.

Source: REQ-104, GAP-14

#### Scenario: Fields
- **WHEN** the question settings are shown
- **THEN** spell checking and automatic completion are off in all three fields
