# Design

## Context

A scene is a function of time that is prepared before the first picture (D1 of add-game-stage-and-wheel). See proposal.md for motivation and specs/ for behavior.

## Goals / Non-Goals

**Goals:**

- Until the last double votes fly, nothing in the picture has anything to do with the result, and this follows from the plan, not from tuning.
- Names, lines and votes can be read on a phone and from the back of the room.

**Non-Goals:**

- Votes that would "explain" the result. The end is a draw, and it looks like one.

## Decisions

### D1. Two independent dice

`planVote` works with cards, not with students. One shuffle decides how the cards end. Another one decides who leads after the usual votes, and who takes the lead with the first double vote. Then the drawn students get the cards that end first, and others at random get the rest.

After the usual votes one card has one vote more than all others. The first double vote gives another card the lead. The others then get one vote each, so that the new leader has one vote more than everybody else. From this state a double vote brings any card to the top, also the leader. So whoever leads at any moment before is drawn exactly as often as each of the others.

- *One double vote, as in the original:* it has to change the lead, so the leader before it would never win.
- *A small advantage for the leader:* possible, but the class would have to be told how much, and nothing gets better.

### D2. An order for two or three

The last double votes come in rounds: one for each who is drawn, then one more for all but the last of them, and so on. All were within one vote before, and each round adds two, so there is at least one vote between any two places and also between the last place and those who are not drawn. Between two rounds two cards can have the same number for 0.3 to 0.9 seconds; at the end none of the first ones have.

### D3. The card is the bar

A card fills from the left, double votes in another color. They begin with a thin dark line, because both colors are equally bright. Bar and number change at the same moment, when the star arrives.

The full width stands for the votes that the leader before the last double votes would have after getting one in each round. It must not stand for the real highest number at the end: that is one higher when the leader wins, so all bars would be a little shorter from the first vote on, and the class could learn to see it. For the same reason nothing else in the picture may be computed from the end before the last double votes fly. A test compares whole turns that differ only in the dice for the result.

The number of votes is large at the right. On narrow cards it has a line of its own, and on low ones the word "phiếu" is left out and the line goes below name and number; on very flat ones name and line stand side by side. The cards always lie one above the other, so that they can be compared.

- *Two columns on low screens:* larger cards, but the lead is hard to see.

### D4. Stars never cover a text

The robots stand in a strip at the right edge. Stars fly only in this strip and end at the edge of their card. What double votes have brought stays there as a star with "+2". The last double votes wait in the strip and move up and down past all cards, all at the same place, so nothing can be seen before they fly.

### D5. The candidates

A light goes from student to student at random, and stays on a candidate. Whoever has been found stays lit. It makes at least two stops for each candidate, also in the shortest turn, so that it always passes others. The cards are in the order in which they were found, which is random, too. Then the others disappear and the candidates fly to their cards, all in the same way, one in front of the other in the order of the cards, not of the result.

### D6. Flashing

Measured with 3 to 35 students, 1 to 3 drawn, and 8, 15 and 20 seconds. The highest share is 0.18 (goal 0.2, limit 0.25). It comes at two moments: when the light jumps to and fro between three students on a 4:3 screen, and in a turn of 8 seconds with three drawn, when several bright stars cross the strip of the robots within a second. A star as large as 26% of the strip gave more, so it has 21%. Cards change only from dark to a little less dark, and texts on them stand still.

### D7. Time to see the end

The last star arrives at 89% of the time before the signs. So the final numbers stand still for 0.4 seconds in the shortest turn before the cards fade. Later would be too short to read, earlier would push the last stars of three drawn students into the text before them.

## Risks / Trade-offs

- [The class may notice that only the last vote decides] → That is so, and it is fair. The text before it says "Sát nút!", which is true: all are within one vote.
- [Lines beside a real name could be taken as words of this student] → Each fits everybody, says nothing about a person, and comes by chance.
- [Very long names are small on a phone] → The number is beside them, and the result shows them in full.
