# Design

## Context

A scene is a function of time that is prepared before the first picture (D1 of add-game-stage-and-wheel). See proposal.md for motivation and specs/ for behavior.

## Goals / Non-Goals

**Goals:**

- The grip percentage is true at every moment, and nothing says who falls next. Both follow from the plan, not from tuning.
- Numbers and names in the claw can be read on a phone and from the back of the room.

**Non-Goals:**

- Physics. A heap that moves would cost much and show nothing that the class needs.

## Decisions

### D1. One grab with several balls

All balls that take part hang in the claw at the same time. The drawn students are among them, chance fills the other places. The others fall in random order. So whoever hangs in the claw has the same chance at any moment, and the class can know this.

- *One ball after the other:* the turn has a fixed length and must end with the right ball. So an early ball could never win, and near the end the class would know that this one must. No rule for the grip can hide it.

### D2. The grip has marks

`planGrip` knows only how many balls hang and how many fall, not whose. It chooses a whole percentage for each mark and the moment when the grip gets there. A ball falls exactly then. The number is rounded up, so it shows a mark only when the mark is reached. The last value is 0, and the claw reaches it above the chute, where it opens on purpose. The rule is the same everywhere: at a mark one falls, at 0 all.

The marks are shown as soon as the balls hang. They tell how many will fall, which the class may know. The grip falls in jerks: it slips, almost waits, and then drops faster to the mark. This is the same for all balls: they sink a little and the fingers open a little, all alike.

- *The percentage as the chance of one ball to stay:* true only over many turns, and different for each ball. Nobody could check it.
- *A limit such as "below 30% it slips":* the winner would have to break it.

### D3. How many balls

At 8 seconds two fall, at 15 and 20 seconds three to five, by chance. With three falls in 8 seconds the text of the last mark would stand for only 0.6 seconds; with two it stands for at least 0.9. The fixed number tells nothing that the marks do not show. More than seven in the claw would be too small. With too few students all are lifted, and as many fall as were not drawn, perhaps none. Then there is no mark, and the texts do not speak of falling.

### D4. The heap

Rows, each ball in the hollow of two below, so it looks like a heap and no ball covers another. The number of balls in the lowest row is the one that gives the largest balls. The students lie in the order of the list from top left, so that everybody can find their own ball. A lifted ball leaves a gap and falls back into it.

### D5. The balls in the claw

Their order from left to right follows the heap, so that arms do not cross much. They hang at one, two or three heights, whichever gives the largest names. On a phone three heights give each name three times the width. A falling ball may pass in front of another ball for a moment, but names are drawn in front of it.

The students are held in the order of the list and drawn from left to right, never in the order of the result. The drawn order shows first when the balls come out of the chute.

### D6. Time

The signs are complete 1.2 seconds before the end. Before this come opening, way to the chute and last fall, which get a little longer in longer turns. The first ball comes out of the chute while the machine fades, so the picture is never empty and the balls have more time to open. The rest is for the falling grip.

### D7. Flashing

Lifted balls first gave a share of up to 0.6 at 8 seconds: hand, cap, number and name passed the same place within a second. Four things bring it down to at most 0.222 in 316 turns on the Mac and 0.212 in 48 on Linux (goal 0.2, limit 0.25). The hardest moment is when three large balls gather above the chute: 4 students, 3 drawn, 20 seconds, 4:3. Of 96 such turns 13 were above the goal, none above the limit. At 8 seconds the highest value is 0.131.

- The hands are as bright as the balls, so hand and ball count as one shape.
- The hands reach the balls early and wait there, so that way down and way up are a second apart.
- The number on a ball is faint in the middle of its way up and of its way to the chute.
- The names appear when the balls hang. They do not move with them from the heap.

Signs appear at their full size and do not grow.

## Risks / Trade-offs

- [With 8 seconds and three drawn the balls open 0.36 seconds after each other] → All signs stay for 1.2 seconds, and the result repeats them.
- [The class knows who is called before the balls open] → As in the original. The opening shows the order and the large names.
- [A line of a ball can cover other balls in the heap] → For at most 1.3 seconds, and never a name in the claw.
- [Very long names are small on a phone] → The number is on the ball, and the result shows them in full.
