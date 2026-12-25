# Design

## Context

A scene is a function of time that is prepared before the first picture (D1 of add-game-stage-and-wheel). See proposal.md for motivation and specs/ for behavior.

## Goals / Non-Goals

**Goals:**

- Nothing before the last departure of the ray is computed from the result. This follows from the plan, not from tuning.
- Each number that is shown can be checked in the picture.

**Non-Goals:**

- Real perspective. An ellipse, pillars of equal height and drawing from back to front are enough.

## Decisions

### D1. The plan does not know who is drawn

`planTurn` gets the number of students, the number of drawn ones and the seconds. It decides all times, how often a cloud comes, at how many percent, and to which of the four places the ray goes each time. Two things come from the result: who else than the drawn ones is left is taken from a shuffled list without them, and the ray goes to the drawn student when no cloud comes.

### D2. Each try goes to any of the four

The original blocks one student and calls another. Then the first one could never be called. Here each try goes to any of the four with equal chance, also to the one before. The last try does the same, because the draw is fair. So the tries are independent, and there is nothing to learn: not from who was hidden, how often, at how many percent, or who was never tried.

*Always another one, except at the end* (as the butterfly in the game of statues does): fair as well, but whoever is tried twice in a row would then be known at once. *A cloud also before the second and third drawn student:* there is no time for it at 8 seconds.

How often a cloud comes varies from turn to turn, where the time allows it: one or two at 8 seconds, one to three at 15, two to four at 20 (two or three with three drawn). Fewer would make one try last much longer than four seconds. Only at 8 seconds with two or three drawn it is always one cloud. The class then knows that the next try succeeds, but not with whom until the ray leaves.

### D3. Clear means clear

One value from 0 to 100 drives everything: the number at the student, the ring, the strength of the ray, the number in the panel and the wave, which is a mix of a calm wave and noise in this proportion. It reaches 100 only at the greeting. When the cloud has come, it falls.

### D4. Places

At the start the pillars stand in rows on the disc, each row as long as the disc is wide there. The largest size at which all fit is taken. All pillars are equally high and are drawn from the back to the front, so a pillar can cover the post of another one, but never a number.

The four then get cells beside or below each other, whichever gives larger names. The disc grows with them, so the picture seems to come closer. A name stands exactly where its sign will be.

Satellite, cloud, log and panel lie in a band above the disc, so they never cover a student. The ray lies below all pillars and names.

### D5. Time

The last greeting comes 1.4 seconds before the end, the others 0.7 to 1 second apart; the ray leaves for the next one 0.15 seconds after a greeting. Both rounds of the beam take 0.9 seconds plus 30% of the time until the first greeting, each ends with a quarter of a second of rest in which the last signals go out, so that the counts are true when they are said. The picture comes closer in half a second. The rest belongs to the tries.

At 8 seconds with one drawn student this gives a round of 1.2 seconds and one or two clouds, at 20 seconds rounds of 3 seconds and two to four clouds. The number rises for at most 3.8 seconds (15 seconds, one drawn student, one cloud). It never stands still for more than about half a second, and the wave always moves.

### D6. Flashing

The beam was expected to be the risk. It is not: it lies below the pillars, makes the dark disc only a little lighter, and passes each place twice in a turn. White numbers stand still, sink once, or move once.

### D7. Ten cards in the lobby

The lobby may be 100rem wide instead of 75rem, so that five cards fit beside each other at 1920 x 1080 and all ten are in view, with about 250 px to spare. The cards keep their smallest width of 18rem and their text size.

On smaller screens not all ten can be in view without texts that are too small. A row that is cut at the edge shows that there is more, but where the edge lies depends on the font. So a hint sticks to the lower edge of the screen. It belongs to the lobby and not to the list, so that it is there, too, when the list begins below the edge. Its own place is below the list, behind a cover in the color of the page. So it can be seen exactly as long as something of the list is below the edge, without any code.

*An observer in JavaScript:* more code for the same result. *A number in the heading:* does not say where the others are.

## Risks / Trade-offs

- [The log is too small for the back rows] → It only repeats what picture and story say.
- [At 8 seconds with three drawn a try rises to 80% in 0.6 seconds] → One can follow ring and ray; the number stands still when the cloud comes.
- [The hint covers a strip of the lowest cards] → It is narrow, clicks go through it, and it is hidden while a control has the keyboard focus. Room for it when scrolling to a card (`scroll-padding`) was tried first: on a low phone with 150% text a card is then higher than what is left.
