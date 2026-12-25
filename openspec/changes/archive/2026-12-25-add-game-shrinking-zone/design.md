# Design

## Context

A scene is a function of time that is prepared before the first picture (D1 of add-game-stage-and-wheel). See proposal.md for motivation and specs/ for behavior.

## Goals / Non-Goals

**Goals:**

- Until the parcel opens, nothing but the chances tells anything, and these tell no more than they say.
- The map can be read with 60 students, and the end from the back of the room.

**Non-Goals:**

- Physics, collisions or an engine.

## Decisions

### D1. The plan knows tokens, not students

`planTurn` throws the dice for tokens without names: which of them leave, in which order, and which of the last four are drawn. Then the drawn students get their tokens, all others the rest at random. All tokens run from one random place to the next by the same rule, so place, speed and distance from the middle carry no information. Only the last run of a token that leaves is different: it ends at a spot that the edge passes shortly after.

- *Tokens that stay where they are when the edge passes, as in nature:* then whoever is near the middle early would win.

### D2. Places as shares of the picture

A place on the map is a share of half the width and height. The zone is a circle there and an oval on the screen, as a circle on the ground looks from above. So a turn is the same on every screen, also after the window has changed its size. Only the rows before the start follow the shape of the screen.

The zones lie inside each other, and all tokens choose places inside the zone of the moment in which they will leave again. So nobody is outside by accident.

### D3. Chances that are true

Before the last seconds each of the four has the same chance. Then hints come, about two in a second. A hint is a random number for each of the four, with a very small bonus for the one who is drawn first. The percentages are what somebody who knows all hints so far would compute (Bayes). So they move up and down like news, add up to 100, and are calibrated by construction. The total weight of all hints is the same for each length of a turn: the highest number is 55% on average at the end with four students, 63% with three and 76% with two. What rounds to 0 is shown as 1, taken from the highest number, because 0 would say impossible and 100 certain.

- *Any numbers, as in the original:* the class would learn that they mean nothing, or that the highest always wins or always loses.
- *Chance to be among the drawn, with two or three drawn:* adds up to 200 or 300.

### D4. The last four

They stand around the place of the parcel, in the order in which their places already lie, so nobody has to cross. They sway a little, all in the same way. The picture is twice as close, and all others leave it. The zone then lies a little lower than the middle, so that the caption has room above the names. The caption is drawn last, so that the parcel passes behind it. When the parcel opens, those who are not drawn are blown to the corners and labeled, and signs appear for the others. Until that moment the code for the speed must not look ahead: a first version hopped differently 50 ms before. No run may begin before the start either: with 60 students the edge passes some corners so early that a first version did that in one of 500 turns, and the first picture was another one.

### D5. Several drawn students

All signs appear at once, with 1., 2., 3. in front. So a turn is not longer than the setting, also with 8 seconds and three students.

### D6. Flashing

Measured causes, each with what was done:

| Cause | Now |
|---|---|
| All texts grow and move while the picture moves closer | They fade out in the first half and in again in the second; students who are safe disappear in the first half |
| Names of twelve students who run through the middle at once | A name takes at most 16% of the longer side, and has a third of its strength on runners |
| Bright orange hats of many students who cross the middle at once | The hats are as dark as the students |
| White place names while the picture moves closer | The places disappear with the students who are safe |
| All 60 numbers start at the same time and cross the middle | The first runs begin within 0.8 seconds, and numbers are as faint as names on runners |
| White rings of the wind | As pale as the ground allows |

Signs have their full size at once, as in the duck race. At exactly the time of a story text all names are clear; only reduced motion asks for these times.

## Risks / Trade-offs

- [With 60 students, students cover each other at times] → They choose the freest of twelve places, and those who are safe stand still at places that were spread before.
- [With fewer than five students nobody leaves before the parcel opens] → They still have the red zone and the chances.
- [Everybody can see who runs to the edge and then stands there, and so who the last four will be, about two seconds early] → Among these four nothing but the chances tells more, so nobody is more than 25% sure.
- [The highest chance is 70% or more in 19% of the turns with four students, and in 65% with two] → It must be, if the numbers are true, and it still fails as often as it says.
