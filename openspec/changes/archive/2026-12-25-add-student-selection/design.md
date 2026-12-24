# Design

## Context

Change 2 left one stored state, a student record that is always carried over whole, windows that replace each other's data only as a whole, and an active class per window. This change adds who has been called and who can be picked. No game exists, so the draw has no screen yet. The first caller is `add-game-stage-and-wheel`.

## Goals / Non-Goals

**Goals:**

- One place that answers "who can be picked" and one that answers "who is picked".
- A designation that cannot outlive its reason, whatever window or control is the cause.
- Fairness that is proven, not sampled.

**Non-Goals:**

- A turn object, a stage or a stand-in game.
- An undo for a restored student or a reset list.
- Showing the number of calls. It belongs to the score file (REQ-021).

## Decisions

### D1. Called list as ids on the class

```ts
interface Student { …; calledCount: number }               // history
interface SchoolClass { …; calledIds: string[] }           // this round, in calling order
```

Reset and restore change `calledIds` only, so they cannot touch a student's history, now or later. The order is that of the original (DATA-002) and puts a wrong mark, usually the latest one, at the end.

Ids whose student has been removed are ignored when reading. They can also come from an older app version or a second window, so the reader must cope anyway, and nothing else needs to clean up.

- *A mark on each student:* also survives everything, but loses the order.

A missing list is an empty one. A list of the wrong type makes the data unreadable, as for other class data (D3 of change 1, spec `local-persistence`), because a default would erase it. A wrong `calledCount` becomes 0, like a wrong `absent`.

### D2. Settings belong to the app

`turnSize` and `noRepeat` are stored in `settings`, not per class. In the original they apply to all classes (DATA-005), and a teacher who switches classes expects the same routine. The called list, in contrast, is about people and belongs to the class.

All settings now change through one function, `changeSettings`, instead of one function per field. Change 8 adds about nine more.

### D3. Where the controls are

| Control | Place | Reason |
|---|---|---|
| Turn size | Lobby and drawer | REQ-043 |
| No-repeat | Drawer, tab `Hiển thị & luật` | Applies to all classes, so not in the class tab |
| Designation, called list | Drawer, class tab | They change with the class |

The tab was called `Hiển thị`. A tab of its own for two controls would be a fourth one after the question bank arrives.

The lobby text is `Có thể gọi 9/12 em (vắng 2)`. DEF-011 came from two numbers in the same form side by side. Here only one is shown, with words. When it is 0, a sentence says why.

### D4. The draw

`drawStudents(class, settings, designated)` returns the picked students and changes nothing:

1. Shuffle the eligible students (Fisher-Yates).
2. Put the designated ones first and cut to the turn size.
3. Shuffle the result, so that the order does not give away a designation.

Nobody can appear twice, because a shuffle only moves entries. Random numbers come from `crypto.getRandomValues`; a value above the largest multiple of `n` is drawn again, so the remainder has no bias.

The caller draws before the scene starts (MAP-01) and gives the scene the winners.

- *Sorting by random numbers, or `Math.random() * n`:* shorter, but not exactly even.

### D5. Proof of fairness

A test runs the draw with every sequence of random values from 0 to 11 and compares the counts. For four students each bound (4, 3, 2) divides 12, so equal chances give exactly equal counts, and no tolerance is needed. A second test uses 35 students and a fixed sequence of numbers. A third one checks that a biased value is drawn again. None can fail by chance.

### D6. Designation in memory, checked by one effect

The designation is a signal outside the stored state, so it cannot reach the storage or another window. One effect watches the state and drops what no longer fits: students who are not eligible in the active class, and more students than the turn size. Ids are unique across classes, so switching the class ends it too. Everything that can invalidate a designation goes through the state (attendance, name list, called list, both settings, another window, a deleted class), so no action has to remember it.

- *A check in each action:* seven places now, more later, and none for other windows.

Choosing one student too many replaces the earliest choice. This is what the original does at a turn size of 1; for 3 it was not observed.

### D7. Keeping the secret

The drawer is often opened on the projector. The designation is therefore a native `<details>`, closed whenever the drawer opens or the class changes; its line shows only `Ngẫu nhiên` or `Đã chọn 1/2`. Designating shows no message: a message stays for eight seconds and would still be there in the lobby.

### D8. What the next change connects

Finished here as logic, but not reachable for a teacher until a turn exists:

| Function | To be called |
|---|---|
| `eligibleStudents` | For the students shown in a scene |
| `drawStudents` | When a turn starts, before the scene |
| `nobodyLeftText` | When a turn is requested and the draw is empty: show it, start no game, open the drawer on the class tab (REQ-046, DEF-006) |
| `endDesignation` | When the result appears, with the designation the turn started with; not when a turn is canceled (REQ-028, Q-01). A choice made during the turn stays for the next one (Q-06) |
| `markCalled` | When the result is confirmed, and by "spin again", with the no-repeat setting the turn started with (REQ-071, REQ-072, GAP-13, Q-06) |

## Risks / Trade-offs

- [Two windows count turns at the same time] → The later one is refused with the existing message, and its mark is not made. The next change must keep the result open until the mark is stored.
- [Lowering the turn size ends a designation without notice] → A notice in the lobby would reveal it. The status in the drawer shows it.
- [A restored student cannot be marked again by hand] → One click, as in the original. The second click of a double click is ignored, because the next student moves under the pointer.
- [The drawer on a projector shows that somebody is chosen] → Accepted in DEC-001. The name stays hidden.

## Migration Plan

Older data gets a turn size of 1, no-repeat on, empty called lists and 0 calls. Going back to change 2 keeps the new fields, because it does not touch what it does not know.
