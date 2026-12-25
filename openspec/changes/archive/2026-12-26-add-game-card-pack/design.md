# Design

## Context

A scene is a function of time that is prepared before the first picture (D1 of add-game-stage-and-wheel). See proposal.md for motivation and specs/ for behavior.

## Goals / Non-Goals

**Goals:**

- The class can think along: every number in the picture is true and can be checked by eye.
- What the picture gives away is exactly what the open clues say.

**Non-Goals:**

- Chance inside the game. Pack, times and effects are the same in every turn; only the draw is random.
- Finding out whether the first word of a name is really a family name.

## Decisions

### D1. The clues are the reveal

In the other games nothing before the reveal may depend on the result. Here the reveal has steps, so the rule is: until a clue is visible, nothing depends on the result; from then on everything depends only on what the open clues say.

This follows from how the picture is drawn. A card holds the words of its clues and the students who fit after each one, and both are read only once the clue has turned over. Two students with equal words have equal lists. So the test can compare whole pictures: results that agree in the first clues are equal until the first clue in which they differ. A clue is visible from the middle of its turn on.

The words must therefore not show how a name was typed. Family names are in capital letters, letters without tones.

*Dice for the pack, for example another color in each turn:* nothing would be gained, and a class would look for a meaning.

### D2. What a clue says

- **Number.** The numbers of those who can be called are sorted and cut in the middle; the range goes from the first to the last number of the half. So it is true with gaps, and absent students are not counted. From 9 students on, because with 8 the half of the odd numbers would be two students.
- **Family name.** First word. If nobody has one, the number of letters takes its place, because a clue that says the same of everybody would be lost.
- **Letter.** Last word, without tones, with the marks that make another letter. "2" or "B" after a name are left out: teachers write them to tell equal names apart. After "Văn" or "Thị" a single letter is the name: "Nguyễn Văn A" is the usual made-up name.

The scene contract stays as it is: `name` and `number` are enough.

### D3. Counts belong to a card

With several cards each one counts the students who fit its own clues, also those who fit another card, too. "Fits" is then true whatever lies on the other cards, and equal clues have equal counts. The class shows who fits at least one card, and a line says so.

*Leaving out who is already certain on another card:* more exact, but nobody could check it by eye.

### D4. Only one is left

This is no exception: with a rare family name it happens after the second clue, in a class of two after the first. The time stays the same. The texts say that one student fits, and turn the rest into checking and calling the name together. With several cards they do so once every card is clear, which is the usual case after the third clue.

### D5. Cards one below the other

Recommended were cards side by side. Rows are better to read: the clues of the same kind stand below each other and can be compared, and a name has the whole width. The same drawing then serves one, two and three cards, on wide and tall screens. The class stands on the left, on tall screens below.

After the third clue the clues move to the lower edge and "???" takes their place, so the name can be compared with them.

### D6. Time

Shares of the time until the first name: two stars at 6.5%, three at 13%, open at 19.5%, counts at 34.5, 57.5 and 80.5%, "???" at 90%. At 8 seconds this gives 1.3 seconds from one round of clues to the next with three cards, and 1.5 with one. A clue turns over 10% before its count, and in between the numbers that do not fit become paler one after the other. At 8 seconds this takes a moment, at 20 almost two seconds, so nothing waits for more than 3 seconds. The story text comes with the count and says what comes next. So the still pictures with reduced motion are complete.

The last name comes 1.4 seconds before the end, others 0.5 to 0.75 seconds apart.

### D7. Flashing

Nothing moves but the pack, small stars and turning fields. The highest share in 96 turns on the Mac was 0.047 (limit 0.25), at the moment when the pack opens.

## Risks / Trade-offs

- [A list with middle and given name only, such as "Văn An", gets "VĂN" as family name] → The app cannot know it. The count is still true for the first word.
- [A given name that is really a single letter from A to H is lost, unless it stands after "Văn" or "Thị"] → Very rare in Vietnamese; Ý and Y are kept.
- [On phones the clues of three cards are small] → The class sees the projector; the result names everybody.
- [At 8 seconds with three cards there are 1.3 seconds for three clues] → They stay open until the end.
