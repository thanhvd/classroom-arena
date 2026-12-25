import type { Beat, Cue, Game, Player, View } from '../games'
import { MarblesIcon } from '../icons'
import { fitText, font, PLACES, shuffled, smooth } from './tools'

/** Seconds in which the marbles change places above the gate. */
const MIXING = 1.1
/** Seconds a marble takes from the finish to its place on the board. */
const ARRIVAL = 0.45
/** Seconds from the last arrival to the end of the turn. */
const REST = 1.2
/** How much faster than the simulation a race is shown at most, if it does not take too long then. */
const FASTEST = 1.35
/** Seconds by which a turn may be longer than the setting. */
const LONGER = 3
/** The last seconds before the first finish are shown at half the speed. */
const SLOW = 0.6
/** How far down the leader is in the picture, and at the end the finish line, as a share of the height. */
const FINISH_AT = 0.52
/** Up to this many students there is room for names beside the marbles. */
const MAX_NAMES = 12
/**
 * White numbers and rings that cross a place many times a second would flash (WCAG 2.3.1). So they are only
 * this strong on marbles that move over the screen by more than FAST diameters a second, and clear on those
 * that are slower than CALM. The camera follows the leaders, so their numbers are clear more often than others.
 */
const FAINT = 0.12
const [CALM, FAST] = [1, 4.5]
/** Strength of the ring around a marble that is slow. */
const RING = 0.5
/** Strength of the wood behind the first rows. */
const TRAY = 0.6
/** Half the time in seconds over which that speed is measured, so that it does not jump at every hit. */
const AROUND = 0.15
/** Seconds between two orders in the list of the first five. Faster ones cannot be read. */
const ORDER_PAUSE = 0.4
/** Seconds between two sounds at least. */
const SOUND_PAUSE = 0.1
const CRIES = ['Ối!', 'Bay nào!', 'Á!', 'Né ra!', 'Úi chà!']

export const marbleRace: Game = {
  id: 'marble-race',
  title: 'Đường bi xuống dốc',
  tag: 'Đua tới đích',
  description:
    'Mỗi em là một viên bi lăn qua chốt gỗ, cối xay gió và nút nảy đỏ. Bi nào chạm đích trước thì mời em đó.',
  Icon: MarblesIcon,

  prepare(players, winners, seconds) {
    const top = topFor(players.length)
    if (winners.length === 0) {
      const course = courseFor(seconds)
      return {
        seconds,
        beats: [{ at: 0, text: 'Các viên bi đã sẵn sàng.' }],
        draw: (view) => drawRace(view, players, course, top, null),
      }
    }

    const { course, race, clock } = timedRace(players.length, winners.length, seconds)
    const { order, finished, hits } = race
    const count = players.length

    // The drawn students get the marbles that finish first, all others get any of the rest.
    const playerOf: Player[] = []
    winners.forEach((winner, i) => (playerOf[order[i]!] = winner))
    const others = shuffled(players.filter((one) => !winners.includes(one)))
    for (let i = 0; i < count; i++) playerOf[i] ??= others.pop()!

    const focus = focusOf(race, count, course)
    const timeOf = (frame: number) => clock[Math.min(Math.round(frame), race.frames - 1)]!
    const crossed = finished.map(timeOf)
    /** When the leader reaches this height. */
    const reaches = (y: number) => timeOf(focus.leader.findIndex((i, frame) => race.places[(frame * count + i) * 2 + 1]! >= y))
    const length = crossed.at(-1)! + ARRIVAL + REST

    const beats: Beat[] = [
      { at: 0, text: 'Các viên bi đang đổi chỗ…' },
      { at: MIXING, text: 'Cổng mở! Bi ơi, lăn thôi!' },
      { at: reaches(course.mill), text: 'Cối xay gió chắn đường, bi nào lọt qua trước?' },
      ...(seconds > 8 ? [{ at: reaches(course.finish * 0.6), text: 'Hơn nửa đường rồi, bi nào sẽ bứt lên?' }] : []),
      { at: reaches(course.bumpers), text: 'Toàn nút nảy đỏ! Coi chừng bật ngược lên!', urgent: true },
      ...winners.map(({ name }, i) => ({
        at: crossed[i]! + ARRIVAL,
        text: winners.length === 1 ? `${name} về đích đầu tiên!` : `${PLACES[i]}: ${name}!`,
      })),
    ]

    const cues: Cue[] = []
    let [heard, shaken] = [0, 0]
    for (const { frame, marble, piece, speed } of hits) {
      const at = timeOf(frame)
      const bumper = piece.kind === 'bumper'
      if (at < heard + SOUND_PAUSE || at >= length || at <= MIXING) continue
      if (!bumper && (marble !== focus.leader[frame] || speed < 3)) continue
      const shakes = bumper && at >= shaken + 1.5 && crossed.every((one) => Math.abs(one - at) > 1.1)
      cues.push({ at, sound: bumper ? 'bump' : 'tick', ...(shakes && { shake: 0.3 }) })
      heard = at
      if (shakes) shaken = at
    }
    let lit = -Infinity
    for (const at of crossed) {
      if (at < lit + 1) continue
      cues.push({ at, shake: 0.7, flash: 0.5 })
      lit = at
    }
    cues.sort((a, b) => a.at - b.at)

    const cries: Cry[] = []
    for (const { frame, marble, piece, speed } of hits) {
      const at = timeOf(frame)
      if (speed < 6 || (piece.kind !== 'bumper' && piece.kind !== 'mill') || at < (cries.at(-1)?.at ?? 0) + 0.8) continue
      cries.push({ at, marble, text: CRIES[cries.length % CRIES.length]! })
    }
    const bumps = hits.filter(({ piece }) => piece.kind === 'bumper')

    const frameAt = (time: number) => {
      let [low, high] = [0, race.frames - 1]
      while (high - low > 1) {
        const middle = (low + high) >> 1
        if (clock[middle]! <= time) low = middle
        else high = middle
      }
      return low + Math.min(Math.max((time - clock[low]!) / (clock[high]! - clock[low]!), 0), 1)
    }

    return {
      seconds: length,
      beats,
      cues,
      draw(view, time) {
        const frame = frameAt(time)
        const place = placeAt(race, count, frame)
        const home = finished.filter((one) => one <= frame).length
        // Between two orders the list stands still, but whoever has finished is there at once.
        const seen = placeAt(race, count, frameAt(Math.floor(time / ORDER_PAUSE) * ORDER_PAUSE))
        const depth = playerOf.map((_, i) => seen(i)[1])
        const rest = playerOf.map((_, i) => i).filter((i) => !order.slice(0, home).includes(i))
        rest.sort((a, b) => depth[b]! - depth[a]!)
        drawRace(view, players, course, top, {
          playerOf,
          frame,
          mixed: smooth(time / MIXING),
          place,
          trail: [4, 8].map((ago) => placeAt(race, count, Math.max(frame - ago, 0))),
          focus: focus.at(frame),
          // Only with reduced motion a picture is wanted for exactly this time, and stands still then.
          still: beats.some(({ at }) => at === time),
          around: [time - AROUND, time + AROUND].map((at) => {
            const near = frameAt(at)
            return { frame: near, place: placeAt(race, count, near), focus: focus.at(near) }
          }),
          first: time > MIXING ? [...order.slice(0, home), ...rest].slice(0, 5) : [],
          home: order.slice(0, home).map((marble, i) => ({ marble, share: smooth((time - crossed[i]!) / ARRIVAL) })),
          picks: winners.length,
          closed: home === winners.length || (home > 0 && (frame - finished[home - 1]!) * FRAME < CLOSED),
          cry: cries.find(({ at }) => at <= time && time < at + 0.8),
          bumps: bumps.filter((hit) => hit.frame <= frame && hit.frame > frame - 12),
        })
      },
    }
  },
}

/** A race of about the wanted length, and when each of its frames is shown. */
function timedRace(count: number, needed: number, seconds: number) {
  const room = seconds - MIXING - ARRIVAL - REST
  let best: { course: Course; race: Race; needs: number } | undefined
  // A race can be much longer by bad luck. Then there is one more; further ones gain little.
  for (let attempt = 0; attempt < 2 && !(best && best.needs / FASTEST <= room + LONGER); attempt++) {
    const course = courseFor(seconds)
    const race = runRace(course, count, needed, 2 * (ARRIVAL + REST))
    const needs = race.finished.at(-1)! * FRAME + SLOW
    if (!best || needs < best.needs) best = { course, race, needs }
  }
  const { course, race, needs } = best!
  const speed = Math.max(Math.min(needs / room, FASTEST), needs / (room + LONGER), 0.8)
  const first = race.finished[0]!
  const clock = new Float32Array(race.frames)
  clock[0] = MIXING
  for (let frame = 1; frame < race.frames; frame++) {
    const slow = frame <= first && frame > first - SLOW / FRAME
    const after = frame > race.finished.at(-1)!
    clock[frame] = clock[frame - 1]! + (FRAME / (after ? 1 : speed)) * (slow ? 2 : 1)
  }
  return { course, race, clock }
}

/** Where a marble is at a frame, also between two. */
function placeAt({ places, frames }: Race, count: number, frame: number) {
  const low = Math.floor(frame)
  const high = Math.min(low + 1, frames - 1)
  const share = frame - low
  return (i: number): [number, number] => {
    const [a, b] = [(low * count + i) * 2, (high * count + i) * 2]
    return [places[a]! + (places[b]! - places[a]!) * share, places[a + 1]! + (places[b + 1]! - places[a + 1]!) * share]
  }
}

/** The marble in front, and a calm way for the camera that follows it. */
function focusOf({ places, frames, finished }: Race, count: number, { finish }: Course) {
  const leader: number[] = []
  const [xs, ys] = [new Float32Array(frames), new Float32Array(frames)]
  for (let frame = 0; frame < frames; frame++) {
    let first = 0
    for (let i = 1; i < count; i++) {
      if (places[(frame * count + i) * 2 + 1]! > places[(frame * count + first) * 2 + 1]!) first = i
    }
    leader.push(first)
    const home = frame >= finished[0]!
    xs[frame] = home ? MIDDLE : places[(frame * count + first) * 2]!
    ys[frame] = home ? finish : places[(frame * count + first) * 2 + 1]!
  }
  const [smoothX, smoothY] = [evened(evened(xs, 45), 45), evened(evened(ys, 25), 25)]
  const at = (frame: number): [number, number] => {
    const low = Math.floor(frame)
    const between = (list: Float32Array) => list[low]! + (list[Math.min(low + 1, frames - 1)]! - list[low]!) * (frame - low)
    return [between(smoothX), between(smoothY)]
  }
  return { leader, at }
}

/** Each value becomes the mean of those up to `reach` before and after it. */
function evened(values: Float32Array, reach: number) {
  const sums = new Float64Array(values.length + 1)
  values.forEach((value, i) => (sums[i + 1] = sums[i]! + value))
  return values.map((_, i) => {
    const [from, to] = [Math.max(i - reach, 0), Math.min(i + reach + 1, values.length)]
    return (sums[to]! - sums[from]!) / (to - from)
  })
}

interface Cry {
  at: number
  marble: number
  text: string
}

/** What a picture shows after the start. Marbles are numbered as in the simulation. */
interface Moment {
  playerOf: Player[]
  frame: number
  /** From 0, each marble in the place of its student in the list, to 1, in that of the race. */
  mixed: number
  place: (marble: number) => [number, number]
  /** The same a little earlier, and earlier still. */
  trail: ((marble: number) => [number, number])[]
  focus: [number, number]
  still: boolean
  /** A little earlier and later, for the speed of the marbles. */
  around: { frame: number; place: (marble: number) => [number, number]; focus: [number, number] }[]
  /** The first five. */
  first: number[]
  /** Those over the line, and how far each is on its way to the board. */
  home: { marble: number; share: number }[]
  picks: number
  closed: boolean
  cry: Cry | undefined
  bumps: Hit[]
}

interface Spot {
  player: Player
  x: number
  y: number
  /** Of number, name and ring, from 0 to 1. */
  strength: number
}

function drawRace(view: View, players: Player[], course: Course, top: number, now: Moment | null) {
  const { ctx, width, height, color, textScale } = view
  const time = (now?.frame ?? 0) * FRAME // of the simulation

  // Map on the left, list on the right, the course between them; on narrow screens it has all the width.
  const beside = width > 640 && width > height * 1.3
  const mapWidth = beside ? width * 0.05 : 0
  const listWidth = beside ? width * 0.13 * (0.6 + textScale) : 0
  const room = width - mapWidth - listWidth
  const whole = Math.max(Math.min(room / (WIDTH + 0.8), height / 8.6), height / 32)
  // On tall screens the picture begins higher, so that it ends where the courses begin to differ. Otherwise
  // the first picture would not be the one that the class has seen before the start.
  const start = Math.min(top, ALIKE - height / whole)
  /** The upper left corner of the picture, and the size of a marble in it. */
  const camera = (frame: number, [focusX, focusY]: [number, number]) => {
    const started = smooth((frame * FRAME) / 1.5)
    // On small screens the picture moves closer, so that numbers can be read.
    const unit = whole + (Math.max(whole, 25 * textScale) - whole) * started
    const seenWide = room / unit
    const sideways = Math.max((WIDTH + 0.8 - seenWide) / 2, 0)
    const left = MIDDLE - seenWide / 2 + Math.min(Math.max(focusX - MIDDLE, -sideways), sideways) * started
    const high = start + (Math.max(focusY - (height / unit) * FINISH_AT, start) - start) * started
    return { left, high, unit }
  }
  const { left, high, unit } = camera(now?.frame ?? 0, now?.focus ?? [MIDDLE, 0])
  const [seenWide, seenHigh] = [room / unit, height / unit]
  const toX = (x: number) => mapWidth + (x - left) * unit
  const toY = (y: number) => (y - high) * unit

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  // The board, higher than the picture because that can shake.
  const line = toY(course.finish)
  ctx.fillStyle = color('board')
  ctx.fillRect(toX(0), -30, WIDTH * unit, height + 60)
  ctx.fillStyle = color('board-frame')
  for (const x of [-0.4, WIDTH]) ctx.fillRect(toX(x), -30, 0.4 * unit, height + 60)

  // The tray above the gate. It is about as bright as the marbles, which rush past each other in it.
  ctx.globalAlpha = TRAY
  ctx.fillRect(toX(0), -30, WIDTH * unit, toY(0) + 30)
  ctx.globalAlpha = 1

  // Faint chalk lines, so that the way downhill can be felt between the pieces.
  ctx.globalAlpha = 0.1
  ctx.fillStyle = color('on-board')
  for (let y = Math.ceil(high / 3) * 3; y < high + seenHigh; y += 3) {
    if (y > 0) ctx.fillRect(toX(0.6), toY(y), (WIDTH - 1.2) * unit, Math.max(unit * 0.05, 1))
  }
  ctx.globalAlpha = 1

  // A windmill in chalk behind each cross of two bars, only for the eye.
  ctx.strokeStyle = color('on-board')
  ctx.lineWidth = Math.max(unit * 0.07, 1.5)
  ctx.globalAlpha = 0.3
  for (const { x, y } of course.pieces.filter((one) => one.half > 3 && one.spin && one.angle)) {
    if (y < high - 5 || y > high + seenHigh + 5) continue
    const points = [[-1.7, 4.4], [-0.9, -0.5], [0, -1.6], [0.9, -0.5], [1.7, 4.4]] as const
    ctx.beginPath()
    points.forEach(([dx, dy], i) => ctx[i ? 'lineTo' : 'moveTo'](toX(x + dx), toY(y + dy)))
    ctx.stroke()
  }
  ctx.globalAlpha = 1

  for (const piece of course.pieces) {
    const reach = piece.half + piece.radius + 0.5
    if (piece.y + reach < high || piece.y - reach > high + seenHigh) continue
    const hit = now?.bumps.filter((one) => one.piece === piece).at(-1)
    drawPiece(view, piece, toX(piece.x), toY(piece.y), unit, time, hit ? 1 - (now!.frame - hit.frame) / 12 : 0)
  }

  // The gate opens to both sides.
  const shut = Math.max(1 - time / 0.25, 0)
  if (shut > 0) {
    beam(view, toX(0), toY(0), toX((WIDTH / 2) * shut), toY(0), 0.3 * unit)
    beam(view, toX(WIDTH), toY(0), toX(WIDTH - (WIDTH / 2) * shut), toY(0), 0.3 * unit)
  }

  // In the order of the list, because the first picture must not depend on the marble of a student.
  const spots = players.map((player, i): Spot => {
    const [fromX, fromY] = startPlace(i, players.length)
    if (!now) return { player, x: fromX, y: fromY, strength: 1 }
    const own = now.playerOf.indexOf(player)
    const [x, y] = now.place(own)
    const hop = Math.sin(Math.PI * now.mixed) * (0.5 + (i % 3) * 0.3)
    const [earlier, later] = now.around.map(({ frame, place, focus }) => {
      const [[placeX, placeY], corner] = [place(own), camera(frame, focus)]
      return [placeX - corner.left, placeY - corner.high] as const
    })
    const speed = Math.hypot(later![0] - earlier![0], later![1] - earlier![1]) / (2 * AROUND)
    // They cross each other while they change places.
    const mixing = smooth(Math.min(now.mixed, 1 - now.mixed) * 6)
    const share = Math.max(mixing, Math.min(Math.max((speed - CALM) / (FAST - CALM), 0), 1))
    return {
      player, x: fromX + (x - fromX) * now.mixed, y: fromY + (y - fromY) * now.mixed - hop,
      strength: now.still ? 1 : 1 - (1 - FAINT) * share,
    }
  })
  const home = now?.home.map((one) => now.playerOf[one.marble]) ?? []
  // Where a marble has just been.
  ctx.globalAlpha = 0.35
  ctx.lineWidth = unit * 0.6
  for (const { player, x, y } of time > 0 ? spots : []) {
    if (home.includes(player) || y < high - 2 || y > high + seenHigh + 2) continue
    ctx.beginPath()
    ctx.moveTo(toX(x), toY(y))
    for (const past of now!.trail) {
      const [pastX, pastY] = past(now!.playerOf.indexOf(player))
      ctx.lineTo(toX(pastX), toY(pastY))
    }
    ctx.strokeStyle = color(player.color)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  // Those over the line are drawn on the board.
  const onCourse = spots.filter(({ player, x, y }) =>
    !home.includes(player) && y > high - 1 && y < high + seenHigh + 1 && x > left - 1 && x < left + seenWide + 1,
  )
  if (players.length <= MAX_NAMES) {
    ctx.font = font(unit * 0.42 * Math.min(textScale, 1.25))
    ctx.fillStyle = color('on-board')
    for (const { player, x, y, strength } of onCourse) {
      ctx.globalAlpha = strength
      view.fillText(player.name.split(' ').at(-1)!, toX(x), toY(y) - unit * 0.8, unit * 2)
    }
    ctx.globalAlpha = 1
  }
  for (const { player, x, y, strength } of onCourse) marble(view, player, toX(x), toY(y), unit / 2, strength)

  if (now?.cry && !home.includes(now.playerOf[now.cry.marble])) {
    const [x, y] = now.place(now.cry.marble)
    const text = Math.max(unit * 0.5, 14) * Math.min(textScale, 1.25)
    ctx.font = font(text)
    const long = ctx.measureText(now.cry.text).width + text
    const [boxX, boxY] = [Math.min(Math.max(toX(x) + unit * 0.7, 4), mapWidth + room - long - 4), toY(y) - unit * 0.7 - text * 1.6]
    ctx.fillStyle = color('message')
    ctx.beginPath()
    ctx.roundRect(boxX, boxY, long, text * 1.6, text * 0.5)
    ctx.fill()
    ctx.fillStyle = color('on-message')
    ctx.fillText(now.cry.text, boxX + long / 2, boxY + text * 0.85)
  }

  if (line < height + unit) drawFinish(view, course, now, { toX, toY, unit, mapWidth, room })
  if (beside) {
    // Whatever is wider than the course lies behind them.
    drawMap(view, spots, course, mapWidth * 0.2, height * 0.05, mapWidth * 0.6, height * 0.9)
    drawFirst(view, now, width - listWidth + 12, height * 0.05, listWidth - 24, height * 0.9, players.length, true)
  } else if (now && now.first.length > 0) {
    drawMap(view, spots, course, 6, 8, 16, height * 0.4)
    // Above the finish line in the last picture, and without a title, because there is little room.
    const listWide = Math.min(width * 0.44, 220)
    drawFirst(view, now, width - 6 - listWide, 6, listWide, height * FINISH_AT - unit * 0.3 - 12, players.length, false)
  }
  ctx.restore()
}

function marble({ ctx, color, fillText, textScale }: View, player: Player, x: number, y: number, radius: number, strength = 1) {
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, 2 * Math.PI)
  ctx.fillStyle = color(player.color)
  ctx.fill()
  ctx.strokeStyle = color('on-student')
  ctx.lineWidth = radius * 0.1
  ctx.beginPath()
  ctx.arc(x, y, radius * 0.94, 0, 2 * Math.PI)
  ctx.globalAlpha = strength * RING
  ctx.stroke()
  ctx.globalAlpha = strength
  ctx.font = font(radius * 1.1 * Math.min(textScale, 1.15), 800)
  ctx.fillStyle = color('on-student')
  fillText(String(player.number), x, y + radius * 0.05)
  ctx.globalAlpha = 1
}

function beam({ ctx, color }: View, x1: number, y1: number, x2: number, y2: number, thick: number) {
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.strokeStyle = color('board-frame')
  ctx.lineWidth = thick
  ctx.stroke()
}

function drawPiece(view: View, piece: Piece, x: number, y: number, unit: number, time: number, hit: number) {
  const { ctx, color } = view
  const radius = piece.radius * unit
  if (piece.half > 0) {
    const angle = piece.angle + piece.spin * time
    const [dx, dy] = [Math.cos(angle) * piece.half * unit, Math.sin(angle) * piece.half * unit]
    beam(view, x - dx, y - dy, x + dx, y + dy, 2 * radius)
    if (piece.kind !== 'mill') return
    ctx.beginPath()
    ctx.arc(x, y, radius * 1.8, 0, 2 * Math.PI)
    ctx.fillStyle = color('board-frame')
    ctx.fill()
    ctx.beginPath()
    ctx.arc(x, y, radius * 0.8, 0, 2 * Math.PI)
    ctx.fillStyle = color('board')
    ctx.fill()
    return
  }
  ctx.beginPath()
  ctx.arc(x, y, radius * (1 + hit * 0.15), 0, 2 * Math.PI)
  ctx.fillStyle = color(piece.kind === 'bumper' ? 'bumper' : 'board-frame')
  ctx.fill()
  if (piece.kind !== 'bumper') return
  ctx.beginPath()
  ctx.arc(x, y, radius * (0.62 + hit * 0.15), 0, 2 * Math.PI)
  ctx.strokeStyle = color('on-student')
  ctx.lineWidth = radius * 0.12
  ctx.globalAlpha = 0.4
  ctx.stroke()
  ctx.globalAlpha = 1
}

interface Frame {
  toX: (x: number) => number
  toY: (y: number) => number
  unit: number
  mapWidth: number
  room: number
}

/** The finish line, and below it the board on which the first marbles get their places. */
function drawFinish(view: View, course: Course, now: Moment | null, { toX, toY, unit, mapWidth, room }: Frame) {
  const { ctx, height, color } = view
  const line = toY(course.finish)
  ctx.fillStyle = color('board-frame')
  ctx.fillRect(toX(0), line, WIDTH * unit, height + 60)
  // Its height is that in the last picture, so that it does not grow while it comes into view.
  const [boxHigh, wide] = [height * (1 - FINISH_AT) - unit * 0.45, Math.min(WIDTH * unit, room)]
  const boxX = Math.max(toX(0), mapWidth)
  ctx.fillStyle = color('board')
  ctx.fillRect(boxX + unit * 0.3, line + unit * 0.25, wide - unit * 0.6, boxHigh)
  // Open: a gap in the wood, with a chalk line.
  if (!now?.closed) {
    ctx.fillRect(toX(MIDDLE - OPENING + 0.22), line - 1, (2 * OPENING - 0.44) * unit, unit * 0.25 + 2)
  }
  if (!now) return
  const row = boxHigh / now.picks
  const radius = Math.min(row * 0.42, wide * 0.12)
  // From the last place to the first, so that a marble on its way passes behind the names that are there.
  for (let i = now.picks - 1; i >= 0; i--) {
    const [x, y] = [boxX + unit * 0.3 + radius * 1.5, line + unit * 0.25 + row * (i + 0.5)]
    const home = now.home[i]
    if (!home || home.share < 1) {
      ctx.beginPath()
      ctx.arc(x, y, radius, 0, 2 * Math.PI)
      ctx.strokeStyle = color('board-frame')
      ctx.lineWidth = 3
      ctx.stroke()
    }
    if (!home) continue
    const player = now.playerOf[home.marble]!
    const [fromX, fromY] = now.place(home.marble)
    const between = (from: number, to: number) => from + (to - from) * home.share
    const size = between(unit / 2, radius)
    marble(still(view), player, between(toX(fromX), x), between(toY(fromY), y), size)
    if (home.share < 1) continue
    ctx.textAlign = 'left'
    ctx.fillStyle = color('on-board')
    fitText(ctx, player.shortName, x + radius * 1.5, y, radius * 1.6, wide - unit * 0.6 - radius * 3.5)
    ctx.textAlign = 'center'
  }
}

/** The whole course in small: how far each marble has come. */
function drawMap(view: View, spots: Spot[], course: Course, x: number, y: number, wide: number, high: number) {
  const { ctx, color } = view
  ctx.fillStyle = color('board')
  ctx.strokeStyle = color('board-frame')
  ctx.lineWidth = Math.max(wide * 0.08, 2)
  ctx.beginPath()
  ctx.roundRect(x, y, wide, high, wide * 0.2)
  ctx.fill()
  ctx.stroke()
  const dot = Math.max(wide * 0.11, 3)
  const [from, way] = [y + 2 * dot, high - 5 * dot]
  ctx.fillStyle = color('on-board')
  ctx.fillRect(x + wide * 0.1, from + way + dot, wide * 0.8, 2)
  for (const spot of spots) {
    ctx.beginPath()
    ctx.arc(
      x + 1.5 * dot + (wide - 3 * dot) * (spot.x / WIDTH),
      from + way * Math.min(Math.max(spot.y / course.finish, 0), 1), dot, 0, 2 * Math.PI,
    )
    ctx.fillStyle = color(spot.player.color)
    ctx.fill()
  }
}

/** The names of the first five. */
function drawFirst(view: View, now: Moment | null, x: number, y: number, wide: number, high: number, count: number, titled: boolean) {
  const { ctx, color, textScale } = view
  const lines = titled ? 6.6 : 5.4
  const line = Math.max(Math.min(wide / 5.6, high / lines, 60 * textScale), 1)
  ctx.fillStyle = color('board')
  ctx.strokeStyle = color('board-frame')
  ctx.lineWidth = Math.max(line * 0.1, 2)
  ctx.beginPath()
  ctx.roundRect(x, y, wide, line * (lines - 5 + Math.min(count, 5)), line * 0.3)
  ctx.fill()
  ctx.stroke()
  ctx.textAlign = 'left'
  ctx.fillStyle = color('on-board')
  ctx.font = font(line * 0.5)
  if (titled) ctx.fillText('Đang dẫn đầu', x + line * 0.4, y + line * 0.7, wide - line * 0.8)
  now?.first.forEach((one, i) => {
    const player = now.playerOf[one]!
    const middle = y + line * (lines - 4.8 + i)
    ctx.textAlign = 'center'
    marble(still(view), player, x + line * 0.75, middle, line * 0.43)
    ctx.textAlign = 'left'
    ctx.fillStyle = color('on-board')
    fitText(ctx, player.shortName, x + line * 1.4, middle, line * 0.6, wide - line * 1.6)
  })
  ctx.textAlign = 'center'
}

/** For text that stands still. */
const still = (view: View): View => ({ ...view, fillText: (...text) => view.ctx.fillText(...text) })

// The simulation. Lengths are in diameters of a marble, times in seconds of the simulation; y grows downhill.
// The gate is at y = 0.

export const WIDTH = 18
const RADIUS = 0.5
const STEP = 1 / 120
/** Every second step is kept. */
export const FRAME = 2 * STEP
const GRAVITY = 15
const DRAG = 0.9
/** At this speed a marble moves 0.11 in a step, far less than the radius, so it cannot pass through a wall. */
const TOP_SPEED = 13
/**
 * A marble that is further than this ahead of the fifth rolls more slowly, whoever it is. Otherwise one that
 * gets away is alone in the picture, and the class knows the end long before the finish.
 */
const LEAD = 2
/**
 * When the gate opens the marbles jump out of the tray in all directions, and this long over each other. Otherwise the
 * class could tell from the place of a marble above the gate how good its chance is, because the first row and the
 * outer places won far more often than others.
 */
const TUMBLE = 0.7
/** Highest speed at the start, to the side and up or down. TOP_SPEED cuts it. */
const [JUMP_X, JUMP_Y] = [24, 14]
/** Half the width of the opening at the finish. */
export const OPENING = 1.7
/** After a marble has crossed the line, the finish stays closed this long, so that the class can tell places apart. */
const CLOSED = 0.9
/** From here on nothing is solid but the outer walls, so that a race always ends. */
export const LIMIT = 45
/** No marble needs longer than this for the rest of the way in free fall. */
const FALL = 25

export interface Piece {
  kind: 'peg' | 'bar' | 'mill' | 'bumper'
  /** Its middle. */
  x: number
  y: number
  /** Half the length of a bar; 0 for a disc. */
  half: number
  angle: number
  /** Turns by this angle in a second. */
  spin: number
  radius: number
}

export interface Course {
  pieces: Piece[]
  /** Where the leader enters the windmill and the bumpers, and the finish line. */
  mill: number
  bumpers: number
  finish: number
}

const disc = (kind: Piece['kind'], x: number, y: number, radius: number): Piece => ({
  kind, x, y, radius, half: 0, angle: 0, spin: 0,
})
const bar = (x1: number, y1: number, x2: number, y2: number): Piece => ({
  kind: 'bar', x: (x1 + x2) / 2, y: (y1 + y2) / 2, half: Math.hypot(x2 - x1, y2 - y1) / 2,
  angle: Math.atan2(y2 - y1, x2 - x1), spin: 0, radius: 0.22,
})
const turning = (x: number, y: number, half: number, spin: number, angle = 0): Piece => ({
  kind: 'mill', x, y, half, angle, spin, radius: 0.22,
})

// Parts of the course, each with its height. Gaps are wider than a marble, and no two pieces form a
// pocket that is open at the top. That is what keeps marbles from getting stuck.
type Part = (y: number) => Piece[]
const pegs: [number, Part] = [8, (y) =>
  [0, 1, 2, 3].flatMap((row) =>
    Array.from({ length: row % 2 ? 6 : 7 }, (_, i) => disc('peg', 2.25 * (i + 1) + (row % 2) * 1.125, y + 1.2 + row * 1.9, 0.25)),
  )]
const bars: [number, Part] = [10, (y) => [
  bar(0, y, 6.2, y + 2.4), bar(WIDTH, y, WIDTH - 6.2, y + 2.4),
  bar(9, y + 3.8, 4.4, y + 6), bar(9, y + 3.8, WIDTH - 4.4, y + 6),
  bar(0, y + 6.6, 3.2, y + 8.8), bar(WIDTH, y + 6.6, WIDTH - 3.2, y + 8.8),
]]
const mill: [number, Part] = [9, (y) => [
  turning(9, y + 4.4, 3.7, 1.7), turning(9, y + 4.4, 3.7, 1.7, Math.PI / 2),
  bar(0, y + 2.2, 3, y + 4.2), bar(WIDTH, y + 2.2, WIDTH - 3, y + 4.2),
]]
const turners: [number, Part] = [6.5, (y) => [
  turning(3.6, y + 2.6, 2, 2.2), turning(9, y + 2.6, 2, -2.2, 1), turning(14.4, y + 2.6, 2, 2.2, 2),
]]
const MIDDLE = 9
const bumperField: Part = (y) => [
  bar(0, y, MIDDLE - OPENING, y + 7.6), bar(WIDTH, y, MIDDLE + OPENING, y + 7.6),
  bar(MIDDLE - OPENING, y + 7.6, MIDDLE - OPENING, y + 8.2), bar(MIDDLE + OPENING, y + 7.6, MIDDLE + OPENING, y + 8.2),
  disc('bumper', 5.6, y + 1.2, 0.8), disc('bumper', 9, y + 2.2, 0.9), disc('bumper', 12.4, y + 1.2, 0.8),
  disc('bumper', 9, y + 5.6, 0.55),
]

/** All courses are alike down to here, because the picture before the start must not depend on chance. */
const ALIKE = pegs[0] + bars[0] + mill[0] - 0.3 // a bar of the next part is a little higher than its line
export function courseFor(seconds: number): Course {
  const parts = [pegs, bars, mill]
  // Two more for 15 seconds, four for 20.
  const more = [...shuffled([turners, pegs, bars]), shuffled([turners, pegs, mill])[0]!]
  if (seconds > 8) parts.push(...more.slice(0, seconds > 15 ? 4 : 2))
  const pieces: Piece[] = []
  // Windmills turn either way, because each way is better for one side. At rest they look the same.
  const way = Math.random() < 0.5 ? 1 : -1
  let y = 0
  let millAt = 0
  for (const [height, part] of parts) {
    if (part === mill[1]) millAt ||= y
    pieces.push(...part(y).map((piece) => ({ ...piece, spin: way * piece.spin })))
    y += height
  }
  pieces.push(...bumperField(y + 1))
  return { pieces, mill: millAt, bumpers: y + 1, finish: y + 9.2 }
}

/** Place `i` of `count` in the rows above the gate; the first row is the lowest. */
export function startPlace(i: number, count: number): [number, number] {
  const row = Math.floor(i / 15)
  const inRow = Math.min(count - row * 15, 15)
  const step = Math.min(Math.max(16.8 / inRow, 1.12), 2.4) // names need room between a few marbles
  return [MIDDLE + ((i % 15) - (inRow - 1) / 2) * step, -0.75 - row * 1.12]
}

/** The upper edge of the picture before the start, a little above the last row. */
const topFor = (count: number) => -Math.ceil(count / 15) * 1.12 - 1.2

export interface Hit {
  frame: number
  marble: number
  piece: Piece
  /** Speed at which they met. */
  speed: number
}

export interface Race {
  /** For each frame x and y of each marble. */
  places: Float32Array
  frames: number
  /** The first marbles over the line, in their order, and the frames in which that happened. */
  order: number[]
  finished: number[]
  hits: Hit[]
}

/** Lets the marbles roll until `needed` of them have finished, and `after` seconds more. */
export function runRace(course: Course, count: number, needed: number, after: number): Race {
  const [x, y, vx, vy] = [0, 0, 0, 0].map(() => new Float64Array(count)) as [Float64Array, Float64Array, Float64Array, Float64Array]
  const done = new Uint8Array(count)
  // When two reach the finish at once, the one with the lower index is first. So it must not follow from the place.
  shuffled(Array.from({ length: count }, (_, i) => i)).forEach((place, i) => {
    ;[x[i], y[i]] = startPlace(place, count) as [number, number]
    vx[i] = (Math.random() - 0.5) * 2 * JUMP_X
    vy[i] = (Math.random() - 0.5) * 2 * JUMP_Y
  })
  // Which pieces a marble can touch, by its height.
  const near: Piece[][] = Array.from({ length: Math.ceil(course.finish) + 2 }, (_, row) =>
    course.pieces.filter((piece) => Math.abs(piece.y - row - 0.5) < piece.half + piece.radius + RADIUS + 0.6),
  )
  const top = topFor(count) + RADIUS
  const places = new Float32Array(Math.ceil((LIMIT + FALL + after) / FRAME) * count * 2)
  const [order, finished, hits]: [number[], number[], Hit[]] = [[], [], []]
  let frames = 0
  let open = 0 // the finish is closed until then
  let end = Infinity
  let pack = 0 // height of the fifth marble, or of the last of fewer

  for (let step = 0; step * STEP < end; step++) {
    const time = step * STEP
    if (step % 2 === 0) {
      for (let i = 0; i < count; i++) {
        places[(frames * count + i) * 2] = x[i]!
        places[(frames * count + i) * 2 + 1] = y[i]!
      }
      frames++
    }
    const solid = time < LIMIT
    const closed = order.length === needed || time < open

    if (step % 12 === 0) pack = [...y].sort((a, b) => b - a)[Math.min(4, count - 1)]!
    for (let i = 0; i < count; i++) {
      if (done[i]) continue
      const ahead = Math.min(Math.max((y[i]! - pack - LEAD) / LEAD, 0), 1)
      vy[i] = vy[i]! + GRAVITY * (1 - 0.6 * ahead) * STEP
      const slower = Math.min(1 - DRAG * (1 + 2 * ahead) * STEP, TOP_SPEED / Math.sqrt(vx[i]! ** 2 + vy[i]! ** 2)) // hypot takes much longer
      vx[i] = vx[i]! * slower
      vy[i] = vy[i]! * slower
      x[i] = x[i]! + vx[i]! * STEP
      y[i] = y[i]! + vy[i]! * STEP
    }

    if (solid && time >= TUMBLE) {
      for (let i = 1; i < count; i++) {
        if (done[i]) continue
        for (let j = 0; j < i; j++) {
          const dy = y[i]! - y[j]!
          if (dy >= 1 || dy <= -1 || done[j]) continue
          const dx = x[i]! - x[j]!
          const square = dx * dx + dy * dy
          if (square >= 1 || square === 0) continue
          const apart = Math.sqrt(square)
          const [nx, ny] = [dx / apart, dy / apart]
          const push = Math.min((1 - apart) / 2, 0.05)
          x[i] = x[i]! + nx * push
          y[i] = y[i]! + ny * push
          x[j] = x[j]! - nx * push
          y[j] = y[j]! - ny * push
          const speed = (vx[i]! - vx[j]!) * nx + (vy[i]! - vy[j]!) * ny
          if (speed >= 0) continue
          const change = -speed * 0.72
          vx[i] = vx[i]! + nx * change
          vy[i] = vy[i]! + ny * change
          vx[j] = vx[j]! - nx * change
          vy[j] = vy[j]! - ny * change
        }
      }
    }

    for (let i = 0; i < count; i++) {
      if (done[i]) continue
      const lowest = Math.max(course.finish - RADIUS, Math.min(y[i]!, course.finish) - 0.03)
      if (closed && y[i]! > lowest) [y[i], vy[i]] = [lowest, -Math.abs(vy[i]!) * 0.4]
      if (solid) {
        for (const piece of near[Math.max(Math.floor(y[i]!), 0)]!) {
          const speed = collide(i, piece, time)
          if (speed > 2) hits.push({ frame: frames - 1, marble: i, piece, speed })
        }
      }
      if (x[i]! < RADIUS) [x[i], vx[i]] = [RADIUS, Math.abs(vx[i]!) * 0.5]
      if (x[i]! > WIDTH - RADIUS) [x[i], vx[i]] = [WIDTH - RADIUS, -Math.abs(vx[i]!) * 0.5]
      if (y[i]! < top) [y[i], vy[i]] = [top, Math.abs(vy[i]!) * 0.5]
      if (!closed && y[i]! >= course.finish && time >= open) {
        done[i] = 1
        order.push(i)
        finished.push(frames - 1)
        open = time + CLOSED
        if (order.length === needed) end = time + after
      }
    }
  }
  return { places: places.slice(0, frames * count * 2), frames, order, finished, hits }

  /** Moves marble `i` out of the piece and lets it bounce. Returns the speed at which they met. */
  function collide(i: number, { kind, x: px, y: py, half, angle, spin, radius }: Piece, time: number) {
    let [dx, dy] = [x[i]! - px, y[i]! - py]
    const reach = radius + RADIUS
    if (dx * dx + dy * dy >= (half + reach) ** 2) return 0
    let [wallX, wallY] = [0, 0] // speed of the piece where they meet
    if (half > 0) {
      const turned = angle + spin * time
      const [ax, ay] = [Math.cos(turned), Math.sin(turned)]
      const along = Math.min(Math.max(dx * ax + dy * ay, -half), half)
      dx -= along * ax
      dy -= along * ay
      wallX = -spin * along * ay
      wallY = spin * along * ax
    }
    const apart = Math.sqrt(dx * dx + dy * dy)
    if (apart >= reach || apart === 0) return 0
    const [nx, ny] = [dx / apart, dy / apart]
    x[i] = x[i]! + nx * (reach - apart)
    y[i] = y[i]! + ny * (reach - apart)
    const speed = (vx[i]! - wallX) * nx + (vy[i]! - wallY) * ny
    if (speed >= 0) return 0
    const change = kind === 'bumper' ? Math.max(-speed * 1.6, 9 - speed) : -speed * (kind === 'peg' ? 1.55 : 1.35)
    vx[i] = vx[i]! + nx * change
    vy[i] = vy[i]! + ny * change
    return -speed
  }
}
