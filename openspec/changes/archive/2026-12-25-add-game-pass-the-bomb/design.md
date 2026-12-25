# Design

## Context

A scene is a function of time that is prepared before the first picture (D1 of add-game-stage-and-wheel). See proposal.md for motivation and specs/ for behavior.

## Goals / Non-Goals

**Goals:**

- The arc is true at every moment, and nothing tells who will be drawn before the last jump. Both follow from the plan, not from tuning.
- One can follow the clock with the eye in a class of 60.

**Non-Goals:**

- Movement that looks like physics. The clock flies in a low curve in a fixed time.

## Decisions

### D1. The plan of the jumps does not know who is drawn

`planPasses` gets the number of students, the number of drawn ones and the seconds. It decides all times and all places except where the last jump comes down. It never sees who is drawn, so nothing in it can tell.

- On the edge the clock goes around in one direction, one or a few places at a time. Who stays in play is decided by other dice, so these jumps say nothing.
- In the middle each jump goes to any of the others with the same chance.
- The last jump goes to the first drawn student. Its starting point is independent of the result, so in one of five turns it is the drawn student who already has the clock. Then the clock jumps up and comes down in the same place. Seen before the last jump each of the five has a chance of 1/5, also the one with the clock.

*Only to the neighbor:* a class can count the jumps and would know early where it ends. *A last jump that always goes to another student:* then the one who has the clock before it would be safe, and the class would learn this in a few turns.

### D2. One arc

The arc is the time until the first ring, as a share of the whole time until then, and nothing else. The hand of the clock points at its end. It shrinks evenly, so it needs no explanation.

With several drawn students the first ring is the climax, and the others follow in one jump each: ring, jump, ring, jump, ring, 0.75 to 1.35 seconds apart.

*A mark on the arc for each ring:* true as well, but the turn falls into three small games, and at 8 seconds each would have one jump.

### D3. Who stays in play

The drawn students, and others from the start of a shuffled list. The five are shown in the order of the list, not in that of the result. Chance decides who else is there, so every student is among the five equally often.

### D4. Places

At the edge the students sit in a frame: a row above, a row below, and columns at both sides. The number in the columns is the one that gives the largest places. So the ring fits any picture, and no two places touch. *An ellipse:* at 1280 x 720 px it leaves the corners empty and makes 60 students a third smaller.

In the middle the five sit in one, two or three rows, whichever makes them largest. The clock is always above the head of the student who has it, so it covers no number and no name while it rests. At the edge it is on the inner side of the place, on the table. There it is smaller, up to 1.35 times the radius of a student, because a smaller clock gets nearer to those beside a corner: with 60 students at 1280 x 720 px somebody else is nearer at 8 places instead of 16. At these eight, the corners and one neighbor of each, no place on the table would be right. So a line leads from the one who has the clock to the clock. If the name is in the way, the line begins behind it.

### D5. Time

The signs are complete 1.2 seconds before the end. The last ring comes 0.6 to 0.75 seconds earlier: it can be seen for 0.3 seconds, then the drawn students move to their signs. The five move to the middle at 30% of the time until the first ring. The last jump begins with 4 to 13% of the arc left; most is left at 8 seconds with three drawn. The clock rests longer in the middle than at the edge, because the ways are longer. At the edge it rests for 0.14 to 0.32 seconds; at 8 seconds with three drawn there are two places for that, not three. Before the last jump it rests for 0.8 seconds at 8 seconds, and for 1.04 at 20, so that the text about this jump can be read.

### D6. Flashing

The clock is the only thing that moves often. The first version reached 0.194, because hand and waves crossed the bright face and the dark table again and again. With a thin hand and one wave on each side the highest share was 0.133 in 240 turns on the Mac (goal 0.2, limit 0.25). With the smaller clock and the line at the edge it is 0.107 in 108 turns. Signs appear at their full size and do not grow.

## Risks / Trade-offs

- [In a corner of the table the clock is nearer to a neighbor than to the one who has it] → Ring and line show who has it.
- [The one who has the clock before the last jump may feel certain] → The text says that one more jump comes, and it does in every turn.
- [Five in the middle of a phone have small names] → The number is on the disc, and sign and result show the name.
- [On a tall screen the five sit in several rows, and the clock flies in front of a name] → For less than 0.2 seconds (measured: 0.17). On wide screens it never does.
- [The seventh card starts a third row, so the lobby is higher than a screen of 1920 x 1080 px with the margin for TVs] → The page scrolls, as it did on 1280 x 720 px. The test for the margin now looks at the top of the page and, after scrolling, at its end.
