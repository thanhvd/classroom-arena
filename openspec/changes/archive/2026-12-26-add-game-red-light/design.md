# Design

## Context

A scene is a function of time that is prepared before the first picture (D1 of add-game-stage-and-wheel). See proposal.md for motivation and specs/ for behavior.

## Goals / Non-Goals

**Goals:**

- Nothing before the last flight of the butterfly is computed from the result. This follows from the plan, not from tuning.
- One can see at a glance which signal is on, also without colors, and that all of a class of 60 take part.

**Non-Goals:**

- Perspective or figures that look like people. A disc with a number, two arms and two feet is enough to see walking and standing.

## Decisions

### D1. The plan does not know who is drawn

`planTurn` gets the number of students, the number of drawn ones and the seconds. It decides all times, how far each student walks until the first stop, the poses, and where the light stops and for how long. Only two things come from the result: who else than the drawn ones is among the four is taken from a shuffled list without them, and where the butterfly sits down.

Until the second go all pictures come from the plan alone, so they cannot show who the four will be. After it one sees who falls behind. That cannot be hidden, and it says nothing about who of them is drawn.

*Four who are slower from the start:* like in the original, but then a class would know them, and with them a chance of 1/4, from the first second on.

### D2. All walk forward

At the first stop everybody is behind the place where the four will stand. So the four also walk forward with the second go, only not so far, and nobody has to go back.

In each row the ways until the first stop are sorted, longest in front. So nobody walks into somebody else.

### D3. Light and butterfly are one thing

In the original the laser sweeps for less than two seconds, and then somebody is caught. Here the butterfly flies in the light of the lamp, so there is one thing to follow with the eye. The first pass goes from one end to the other, because at 8 seconds with three drawn there are 0.4 seconds for each statue, and a jump to any place could not be followed. If there is more time, more stops follow at any of the others. The lengths of the stops vary a little.

The last flight begins wherever the butterfly is. This place does not depend on the result, so in one of four turns it sits down on the statue where it already is.

*A light first, a butterfly later:* two short scenes, of which neither can be followed at 8 seconds.

### D4. Places

The class walks from left to right on every screen. The part before the line is empty when the others have crossed it, and there the four have the width for large names. The names stand exactly where their signs will be, so nothing moves or grows when a sign appears. The small names of the four fade out during the first half of the second go: gone at once would look like a mistake, and later the larger figures cover them.

Those who are done stand in a grid beyond the line. Who was in front goes to the back of this grid, so that ways cross as little as possible.

### D5. The sign

One light road sign, top right, with shape and word. Before the first signal it has only a word: a circle, a triangle and an octagon one after the other could recall the emblem of the TV series. It does not blink, and its colors change four times in a turn, at least 0.6 seconds apart, so also the stricter limit for saturated red (more than three changes in a second) can never be reached.

### D6. Time

The butterfly sits down for the last time 1.4 seconds before the end. The others are 0.7 to 1 second apart. The signals follow as shares of the time until it first sits down: wait at 20%, stop at 32%, go at 44%, stop at 62%, close to the original (24, 34, 45 and 62%). At 8 seconds with three drawn this gives 0.6 seconds for wait and for the first stop, and 2 seconds for the light.

### D7. Flashing

Sixty white numbers that walk in rows are the worst case of all games so far: the first drawing reached 0.411 (limit 0.25). Each of these was needed:

- **Ground nearly as bright as the students.** A veil of 10% white before the line and 15% beyond it. Then a disc that passes changes the brightness by less than 0.1 and does not count as a flash, only its number does.
- **Faint numbers while a large class runs across the line** (15%). Up to seven students pass the same spot within a second, too fast to read a number anyway.
- **A short way until the first stop.** In a class of more than 12 at most 1.6 places a second, so the numbers can stay strong. At 8 seconds with 60 students this is about two places.

The worst case is a class of 60 with one drawn student, 8 seconds, dark theme, 1920 x 1080 and 150% text. There the highest share is 0.173 in 200 turns on the Mac, and 0.135 in 144 turns with other settings. With 20% instead of 15% the worst case reached 0.214, and with a wide font 0.244. Without any one of the three the tests fail.

*Slower crossing:* it would need two to three seconds, which an 8 second turn does not have. *Fainter discs:* then a class could not see any more that everybody takes part.

Runners first go to the height of their place and then on, so that nobody passes under the sign.

## Risks / Trade-offs

- [At 8 seconds with three drawn the light rests only 0.1 to 0.2 seconds at each statue] → It passes them in a row, from one end to the other.
- [In a class of 60 the numbers cannot be read while the class crosses the line] → They are strong at both stops, and the crossing takes a second at 8 seconds and about three at 20.
- [With reduced motion the first go has no picture of its own] → The text before it says what green means, and the second go has one.
