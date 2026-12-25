# Design

## Context

A scene is a function of time that is prepared before the first picture (D1 of add-game-stage-and-wheel). Ducks have lanes and never touch, so unlike the marbles they need no simulation. See proposal.md for motivation and specs/ for behavior.

## Goals / Non-Goals

**Goals:**

- Nobody can know the winner a second before the finish, also not among three students.
- Every student sees their own duck all the time.

**Non-Goals:**

- Parts for other games. Only helpers that two games already need are shared.

## Decisions

### D1. Ways through a few points instead of a simulation

`planRace` gives each swimmer a way: about every 1.4 seconds a random place in the picture, joined by smooth curves. The picture itself moves along the river at a steady speed, so a duck that falls back in the picture still swims forward. How far it may fall back is limited, so none swims backwards.

- *The simulation of the marble race:* the ducks have nothing to bump into, and the order at the end would again be left to luck.

### D2. The plan knows places, not students

Swimmers have numbers, and the first ones finish first. The drawn students get these, all others the rest at random. Up to the last sprint all ways come from the same dice. Then the ducks that will finish and three others come together side by side in random order, and the last 0.9 seconds decide.

Measured over 2,000 races for each class size: one second before the finish the leader wins in 35% of the races with 3 students, 26% with 35, 50% with 2. That is what chance gives among those side by side. Three seconds before, it is 2% with 35 students.

The race that the class sees is therefore made to be open, not found by trying. The draw itself was fair before it (`drawStudents`).

### D3. Rocks and whirlpools are placed where a duck is

First a duck is chosen at random to be held at a moment, then the rock is put in front of it. So each hit is a real one. The hurdles come up out of the water shortly before, because the picture before the start must not depend on chance. All other ducks swim around, in a curve that depends only on their distance.

### D4. Flames show speed

A flame is not given to anybody: from 0.7 seconds before the fourth story text on, every duck that gains quickly has one, and its length follows the speed. Of those who fight for the finish the one furthest back starts from far behind, so there is always at least one flame. With 35 students this duck wins in about a quarter of the races.

### D5. Picture

- Places along the river are shares of the width, so a race is the same on every screen. The ducks are as large as the class allows, and stand in columns before the start so that none covers another number.
- The upper bank carries the list of the first three and covers no lane. On narrow screens it has three lines.
- In the last seconds the river comes to rest at the finish. Whoever crosses it swims to the front, grows and gets a sign. As long as others fight for the next place, signs end at half the width. After the last finish the river moves on, and all others leave the picture.

### D6. Length

A turn takes exactly the time of the setting. With 8 seconds, two students get 9 and three get 10 seconds. Finishes are 1.05 seconds apart, so each may light up the picture.

### D7. Flashing

What flashed were white letters that move sideways: each letter is a change from dark to light and back. So names have 35% of their strength on ducks that move by more than four letters a second, and a name takes at most 0.8 of the length of its duck. With a wide system font and 150% text it was longer than the duck and flashed on the water behind it. Whirlpools have pale arms on a pale disc, because bright arms on dark water flash while they turn. Speech bubbles stand still. The water is about as bright as the ducks in both themes. The signs of the winners become wide at once: names that grew with them flashed on 4:3 screens.

- *Names with 40% or more:* with 8 students a few turns went above a fifth of the field of view. The limit is a quarter, and a fifth leaves a reserve for races that were not measured.
- *Fainter numbers on ducks with a flame:* measured with 35 to 60 students, it made no difference.

At exactly the time of a story text all names are clear. Only reduced motion asks for these times.

## Risks / Trade-offs

- [In a small class the names at the ducks are faint for much of the race] → They can still be read from near, the numbers stay clear, the list has the first three names, and all names are clear before the start.
- [With 35 students and more, ducks cover each other at times] → The lower lane is in front, as on real water, and 90% of the ducks are never hidden for longer than 0.8 seconds with 35 students and 1 second with 60. The longest time measured was 3 seconds.
- [Two hurdles can be so close that a duck passes over the edge of a rock] → Under 2% of the passages in small classes, under 10% in a crowd.
- [With a single student the duck has no rival] → It still meets hurdles and has its flame; the other games have the same limit.
