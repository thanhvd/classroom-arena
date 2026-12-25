import type { Beat, Cue, Game, Player, View } from '../games'
import { AlarmIcon } from '../icons'
import { drawSign, fitText, font, shuffled, smooth } from './tools'

// Times are in seconds of the turn.

/** Seconds from the signs to the end of the turn. */
const REST = 1.2
/** Seconds of a jump of the clock. */
export const JUMP = 0.4
/** Seconds in which those who stay in play move to the middle, and the clock with them. */
const GATHER = 0.6
/** Seconds in which the last ring can be seen before the picture changes to the signs. */
const HOLD = 0.3
/** Seconds in which the clock shakes when it rings. */
const RINGING = 0.6
/** So many stay in play. */
const IN_PLAY = 5
/** Up to this many students there is room for names at the edge. */
const MAX_NAMES = 12

export const passTheClock: Game = {
  id: 'pass-the-clock',
  title: 'Đồng hồ chuyền tay',
  tag: 'Reo là tới lượt',
  description:
    'Cả lớp chuyền nhau một chiếc đồng hồ báo thức. Vòng màu quanh đồng hồ cạn dần, hết vòng thì chuông reo. Đồng hồ reo ở chỗ ai thì mời em đó.',
  Icon: AlarmIcon,

  prepare(players, winners, seconds) {
    if (winners.length === 0) {
      return {
        seconds,
        beats: [{ at: 0, text: 'Cả lớp đã ngồi quanh bàn.' }],
        draw: (view) => drawTable(view, players, null, 0),
      }
    }
    const count = players.length
    const plan = planPasses(count, winners.length, seconds)
    const { times, rings } = plan
    // Chance decides who else stays in play. They sit in the order of the list, not of the result.
    const others = shuffled(players).filter((one) => !winners.includes(one)).slice(0, Math.max(IN_PLAY - winners.length, 0))
    const five = players.filter((one) => winners.includes(one) || others.includes(one))
    const seatOf = (player: Player) => count + five.indexOf(player)
    // Only here the result comes in: where the last jump ends, and those after the first ring.
    const jumps: Jump[] = [
      ...plan.jumps,
      { at: times.last, to: seatOf(winners[0]!), takes: JUMP },
      ...winners.slice(1).map((one, i) => ({ at: rings[i + 1]! - JUMP, to: seatOf(one), takes: JUMP })),
    ]

    const names = winners.map(({ name, shortName }) => (winners.length === 1 ? name : shortName))
    const beats: Beat[] = [
      { at: 0, text: 'Đồng hồ đã lên dây! Chuyền đi nào!' },
      {
        at: times.gathered,
        text: count > IN_PLAY ? `Còn ${IN_PLAY} em chuyền tiếp, các em khác đã an toàn!` : 'Vào giữa bàn nào! Đồng hồ vẫn đang chạy…',
      },
      { at: times.final, text: 'Sắp reo rồi! Nhảy một lần nữa là reo!', urgent: true },
    ]
    if (winners.length > 1) beats.push({ at: rings[0]!, text: 'Reng reng! Đồng hồ còn nhảy tiếp!' })
    beats.push({ at: times.signs, text: `Reng reng! Mời ${new Intl.ListFormat('vi').format(names)}!` })

    const cues: Cue[] = [
      // The jumps after the first ring end with a ring.
      ...jumps.slice(0, plan.jumps.length + 1).map(({ at, takes }): Cue => ({ at: at + takes, sound: 'tick' })),
      ...rings.map((at, i): Cue => ({ at, sound: 'ring', ...(i === rings.length - 1 && { shake: 0.6, flash: 0.4 }) })),
    ]
    return { seconds, beats, cues, draw: (view, time) => drawTable(view, players, { plan, jumps, five, winners }, time) }
  },
}

/** From `at` on the clock jumps to a place: that of a student at the edge, or, counted on from these, a seat in the middle. */
interface Jump {
  at: number
  to: number
  takes: number
}

interface Plan {
  /** At `gather` those in play leave the edge, at `gathered` they are in the middle; at `final` the clock lands where the jump at `last` begins. */
  times: { gather: number; gathered: number; final: number; last: number; signs: number }
  /** When the clock rings for each drawn student. */
  rings: number[]
  /** All before the last one. */
  jumps: Jump[]
}

/**
 * How the clock is passed on, without looking at who is drawn or who stays in play. The caller adds where the last
 * jump ends. That may be the place where it begins, so that whoever has the clock before it has the same chance.
 */
export function planPasses(count: number, picks: number, seconds: number): Plan {
  const signs = seconds - REST
  const gap = 0.35 + 0.05 * seconds
  const rings = Array.from({ length: picks }, (_, i) => signs - 0.5 - 0.0125 * seconds - gap * (picks - 1 - i))
  const last = rings[0]! - JUMP - 0.1 - 0.015 * seconds
  const gather = rings[0]! * 0.3
  const gathered = gather + GATHER

  // Around the table one way, a few places at a time.
  const jumps: Jump[] = []
  const way = Math.random() < 0.5 ? 1 : count - 1
  const around = Math.round(gather / (0.48 + 0.012 * seconds))
  let place = Math.floor(Math.random() * count)
  for (let i = 0; i < around; i++) {
    jumps.push({ at: (gather / around) * i, to: place, takes: JUMP })
    place = (place + way * (1 + Math.floor(Math.random() * Math.round(count / 6)))) % count
  }
  // In the middle to any of the others.
  const seats = Math.min(count, IN_PLAY)
  // Before the last jump the clock rests longer: a text announces this jump, and it must be read first.
  const final = last - 0.64 - 0.02 * seconds
  const passes = Math.round((final - gathered) / (0.6 + 0.02 * seconds))
  let seat = Math.floor(Math.random() * seats)
  jumps.push({ at: gather, to: count + seat, takes: GATHER })
  for (let i = 1; i <= passes; i++) {
    seat = (seat + 1 + Math.floor(Math.random() * (seats - 1))) % seats
    jumps.push({ at: gathered + ((final - gathered) / passes) * i - JUMP, to: count + seat, takes: JUMP })
  }
  return { times: { gather, gathered, final, last, signs }, rings, jumps }
}

interface Turn {
  plan: Plan
  jumps: Jump[]
  /** Those who stay in play, in the order of the list. */
  five: Player[]
  winners: Player[]
}

const mix = (a: number, b: number, share: number) => a + (b - a) * share

function drawTable(view: View, players: Player[], turn: Turn | null, time: number) {
  const { ctx, width, height, color, textScale } = view
  const label = Math.min(textScale, 1.25)
  const count = players.length
  const named = count <= MAX_NAMES
  const { places, size, wide, table, seats, seat, line } = placesFor(count, width, height, label)
  const times = turn?.plan.times
  const first = turn?.plan.rings[0] ?? 1
  /** From 0 to 1 those in play move to the middle, and at the end all others leave. */
  const inside = times ? smooth((time - times.gather) / GATHER) : 0
  const leave = turn ? turn.plan.rings.at(-1)! + HOLD : Infinity
  const gone = times ? smooth((time - leave) / (times.signs - leave)) : 0

  ctx.save()
  ctx.lineCap = 'round'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  // Beyond the edges, because the picture can shake.
  ctx.fillStyle = color('water')
  ctx.fillRect(-30, -30, width + 60, height + 60)
  ctx.globalAlpha = 1 - gone
  ctx.fillStyle = color('board')
  ctx.strokeStyle = color('board-frame')
  ctx.lineWidth = Math.max(size * 0.15, 2)
  ctx.beginPath()
  ctx.roundRect(table.left, table.top, table.right - table.left, table.bottom - table.top, size)
  ctx.fill()
  ctx.stroke()

  const clock = clockAt()
  if (gone < 1) drawEdge()
  if (turn && inside > 0 && gone < 1) drawSeats(turn)
  ctx.globalAlpha = 1
  if (turn && gone === 1) drawSigns(turn)
  drawClock(view, clock.x, clock.y, clock.size, Math.max(1 - time / first, 0), clock.ringing)
  ctx.restore()

  function spot(place: number) {
    const { x, y } = place < count ? places[place]! : seats[place - count]!
    if (place >= count) return { x, y: y - seat * 2.55, size: seat * 1.3 }
    // On the inner side of a place at the edge, always on the table. Smaller there, to get nearer to those in a corner.
    const clock = Math.min(seat * 1.3, size * 1.35)
    const [beside, above] = [clock * 1.08, clock * 1.31]
    return { size: clock, x: Math.min(Math.max(x, table.left + beside), table.right - beside), y: Math.min(Math.max(y, table.top + above), table.bottom - above) }
  }

  /** Where the clock is, who has it, and for how many seconds it has been ringing. */
  function clockAt() {
    const middle = { x: (table.left + table.right) / 2, y: (table.top + table.bottom - line) / 2, size: seat * 1.3 }
    if (!turn) return { ...middle, place: -1, ringing: -1 }
    const now = turn.jumps.filter(({ at }) => at <= time).length - 1
    const { at, to, takes } = turn.jumps[now]!
    const [from, end] = [now > 0 ? spot(turn.jumps[now - 1]!.to) : middle, spot(to)]
    // Landed is landed, also when the sum of two times is not exact. Story texts come at this moment.
    const share = time > at + takes - 1e-9 ? 1 : (time - at) / takes
    const signs = signsFor(turn.winners.length)
    const hop = Math.sin(Math.PI * share) * seat * 0.4
    return {
      x: mix(mix(from.x, end.x, smooth(share)), signs.clock.x, gone),
      y: mix(mix(from.y, end.y, smooth(share)) - hop, signs.clock.y, gone),
      size: mix(mix(from.size, end.size, smooth(share)), signs.clock.size, gone),
      place: share < 1 ? -1 : to,
      // Only at rest: on its way it would ring above others, too.
      ringing: share < 1 || gone > 0 ? -1 : time - (turn.plan.rings.filter((ring) => ring <= time).at(-1) ?? Infinity),
    }
  }

  /** The students at the edge. The places of those in play stay empty. */
  function drawEdge() {
    const safe = turn !== null && time >= times!.gathered
    const strength = ctx.globalAlpha
    if (clock.place >= 0 && clock.place < count) {
      // In a corner others can be as near to the clock, so a line leads from the one who has it to the clock.
      const { x, y } = places[clock.place]!
      const [dx, dy] = [clock.x - x, clock.y - y]
      // If the name is in the way, the line begins behind it.
      const behind = Math.min((size * 2.2) / dy, wide / 2 / Math.abs(dx))
      const from = named && dy > 0 && (size * Math.abs(dx)) / dy < wide / 2 ? behind : 0
      ctx.strokeStyle = color('beak')
      ctx.lineWidth = size * 0.25
      ctx.beginPath()
      ctx.moveTo(x + dx * from, y + dy * from)
      ctx.lineTo(clock.x, clock.y)
      ctx.stroke()
    }
    players.forEach((player, i) => {
      const { x, y } = places[i]!
      if (turn && inside > 0 && turn.five.includes(player)) {
        ctx.strokeStyle = color('rock')
        ctx.lineWidth = Math.max(size * 0.08, 1)
        ctx.beginPath()
        ctx.arc(x, y, size * 0.8, 0, 2 * Math.PI)
        ctx.stroke()
        return
      }
      if (safe) ctx.globalAlpha = strength * 0.55
      drawStudent(view, player, x, y, size, clock.place === i)
      ctx.globalAlpha = strength
      ctx.fillStyle = color('on-board')
      if (named) fitText(ctx, player.shortName, x, y + size * 1.6, size * 0.8 * label, wide)
      if (named && safe) fitText(ctx, 'An toàn', x, y + size * 2.65, size * 0.8 * label, wide)
    })
    ctx.fillStyle = color('on-board')
    if (!named && safe) {
      fitText(ctx, `An toàn: ${count - IN_PLAY} em quanh bàn`, width / 2, table.bottom - line * 0.5, line * 0.66, (table.right - table.left) * 0.9)
    }
  }

  function drawSeats({ plan, five, winners }: Turn) {
    const signs = signsFor(winners.length)
    five.forEach((player, i) => {
      const [from, to] = [places[players.indexOf(player)]!, seats[i]!]
      const rank = winners.indexOf(player)
      const called = rank >= 0 && time >= plan.rings[rank]!
      const [x, y, radius] = [mix(from.x, to.x, inside), mix(from.y, to.y, inside), mix(size, seat, inside)]
      if (rank >= 0 && gone > 0) {
        // On the way to the sign.
        const strength = ctx.globalAlpha
        ctx.globalAlpha = 1
        drawStudent(view, player, mix(x, signs.discX, gone), mix(y, signs.y(rank), gone), mix(radius, signs.disc, gone), false)
        ctx.globalAlpha = strength
        return
      }
      drawStudent(view, player, x, y, radius, called || clock.place === count + i)
      if (inside < 1) return
      ctx.fillStyle = color('on-board')
      fitText(ctx, player.shortName, x, y + seat * 1.75, seat * 0.95, seats[i]!.wide)
      if (called && winners.length > 1) {
        ctx.font = font(seat)
        ctx.fillText(`${rank + 1}.`, x - seat * 1.7, y)
      }
    })
  }

  /** Rows for the signs. The clock is on their right, or above them on a tall screen, where the names need the width. */
  function signsFor(picks: number) {
    const tall = height > width
    const clock = tall ? Math.min(width * 0.13, height * 0.08) : Math.min(width * 0.09, height * 0.2)
    const top = tall ? clock * 3 : 0
    const row = Math.min(((height - top) * 0.94) / picks, height * 0.4)
    const [left, wide, high] = [width * 0.03, width * 0.94 - (tall ? 0 : clock * 2.6), row * 0.84]
    const disc = Math.min(high * 0.34, wide * 0.09)
    const rank = picks > 1 ? Math.min(high * 0.45, wide * 0.09) : 0
    const y = (i: number) => (height + top) / 2 + row * (i - (picks - 1) / 2)
    const beside = { x: width * 0.97 - clock * 1.15, y: height / 2, size: clock }
    return { left, wide, high, disc, rank, y, discX: left + disc * 1.4 + rank, clock: tall ? { ...beside, x: width / 2, y: clock * 1.7 } : beside }
  }

  /** The names large, in the order in which the students were drawn. At their full size at once, because names that grow would flash. */
  function drawSigns({ winners }: Turn) {
    const { left, wide, high, disc, discX, rank, y } = signsFor(winners.length)
    winners.forEach((player, i) => {
      drawSign(view, player.shortName, left, y(i), wide, high, disc * 2.7 + rank)
      if (rank > 0) {
        ctx.font = font(rank)
        ctx.fillText(`${i + 1}.`, left + rank * 0.75, y(i))
      }
      drawStudent(view, player, discX, y(i), disc, false)
    })
  }
}

/** Where everything is. `size` and `seat` are the radius of a student at the edge and in the middle. */
function placesFor(count: number, width: number, height: number, label: number) {
  const side = Math.min(width, height)
  const pad = side * 0.012
  const [free, high] = [width - 2 * pad, height - 2 * pad]
  const named = count <= MAX_NAMES
  /** The room of one student in units of the radius. Below the disc there are name and label. */
  const [cellWide, cellHigh] = named ? [5, 4.2] : [2.2, 2.2]

  // A row above, a row below and a column on each side, with as many in the columns as makes everybody largest.
  let best = { column: 0, size: 0 }
  for (let column = 0; 2 * column < count; column++) {
    const row = Math.ceil(count / 2 - column)
    const size = Math.min(free / row / cellWide, high / (column + 2) / cellHigh)
    if (size > best.size) best = { column, size }
  }
  const { column } = best
  const [above, below] = [Math.ceil(count / 2 - column), Math.floor(count / 2 - column)]
  const size = Math.min(best.size, side * 0.055)
  const wide = Math.min(free / above, size * 7) * 0.94
  const [top, bottom] = [pad + size * 1.05, height - pad - size * (cellHigh - 1.05)]
  const beside = named ? size * 2.5 : size * 1.1
  const places = [
    ...Array.from({ length: above }, (_, i) => ({ x: pad + (free * (i + 0.5)) / above, y: top })),
    ...Array.from({ length: column }, (_, i) => ({ x: width - pad - beside, y: mix(top, bottom, (i + 1) / (column + 1)) })),
    ...Array.from({ length: below }, (_, i) => ({ x: width - pad - (free * (i + 0.5)) / below, y: bottom })),
    ...Array.from({ length: column }, (_, i) => ({ x: pad + beside, y: mix(bottom, top, (i + 1) / (column + 1)) })),
  ]

  const edge = size * 0.35
  const table = {
    left: pad + (column ? beside * 2 : 0) + edge,
    right: width - pad - (column ? beside * 2 : 0) - edge,
    top: pad + size * cellHigh + edge,
    bottom: height - pad - size * cellHigh - edge,
  }
  /** The line on the table that says who is safe. */
  const line = named ? 0 : Math.max(side * 0.075, 14) * label
  const [inWide, inHigh] = [table.right - table.left - size * 0.4, table.bottom - table.top - line]
  const inPlay = Math.min(count, IN_PLAY)
  // One, two or three rows, whichever makes them largest. Each has the clock above and the name below.
  const { rows, seat } = [1, 2, 3].map((rows) => ({ rows, seat: Math.min(inWide / Math.ceil(inPlay / rows) / 4.4, inHigh / rows / 7, side * 0.09) }))
    .reduce((a, b) => (b.seat > a.seat ? b : a))
  const inRow = Math.ceil(inPlay / rows)
  const seats = Array.from({ length: inPlay }, (_, i) => {
    const row = Math.floor(i / inRow)
    const mates = Math.min(inRow, inPlay - row * inRow)
    return {
      x: (table.left + table.right) / 2 + ((i % inRow) - (mates - 1) / 2) * (inWide / inRow),
      y: table.top + (inHigh / rows) * (row + 0.5) + seat * 0.9,
      wide: Math.min(inWide / inRow, seat * 9) * 0.9,
    }
  })
  return { places, size, wide: named ? Math.min(wide, column ? beside * 2 : wide) : wide, table, seats, seat, line }
}

/** A disc with the number of a student. Whoever has the clock gets a bright ring. */
function drawStudent({ ctx, color, fillText }: View, player: Player, x: number, y: number, size: number, marked: boolean) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 20, size / 20)
  ctx.fillStyle = color(player.color)
  ctx.beginPath()
  ctx.arc(0, 0, 18, 0, 2 * Math.PI)
  ctx.fill()
  if (marked) {
    ctx.strokeStyle = color('beak')
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(0, 0, 19, 0, 2 * Math.PI)
    ctx.stroke()
  }
  ctx.fillStyle = color('on-student')
  ctx.font = font(20, 800)
  fillText(String(player.number), 0, 1)
  ctx.restore()
}

/** An alarm clock. `left` is the part of the arc that is left; `ringing` the seconds since it began to ring, or negative. */
function drawClock({ ctx, color }: View, x: number, y: number, size: number, left: number, ringing: number) {
  const rings = ringing >= 0 && ringing < RINGING
  ctx.save()
  ctx.translate(x, y)
  if (rings) ctx.rotate(Math.sin(ringing * 40) * 0.12 * (1 - ringing / RINGING))
  ctx.scale(size / 20, size / 20)
  ctx.fillStyle = color('bumper')
  ctx.strokeStyle = color('bumper')
  ctx.lineWidth = 3
  for (const way of [-1, 1]) {
    // Bell and foot.
    ctx.beginPath()
    ctx.ellipse(way * 11, -18.5, 7, 4.5, way * 0.6, 0, 2 * Math.PI)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(way * 11, 15)
    ctx.lineTo(way * 15, 21)
    ctx.stroke()
  }
  ctx.fillStyle = color('ink')
  ctx.beginPath()
  ctx.arc(0, 0, 20, 0, 2 * Math.PI)
  ctx.fill()
  // The hand goes around once and is at the top again when the clock rings. The arc is what lies before it.
  const [top, hand] = [-Math.PI / 2, 2 * Math.PI * (1 - left) - Math.PI / 2]
  if (left > 0) {
    ctx.strokeStyle = color('beak')
    ctx.lineCap = 'butt'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(0, 0, 16.5, hand, top + 2 * Math.PI)
    ctx.stroke()
    ctx.lineCap = 'round'
  }
  ctx.fillStyle = color('on-board')
  ctx.beginPath()
  ctx.arc(0, 0, 13, 0, 2 * Math.PI)
  ctx.fill()
  ctx.strokeStyle = color('ink')
  // Thin, and only one wave on each side below: more of it flashes when the clock flies.
  ctx.lineWidth = 1.7
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(Math.cos(hand) * 9.5, Math.sin(hand) * 9.5)
  ctx.stroke()
  if (rings) {
    ctx.strokeStyle = color('beak')
    ctx.lineWidth = 2.5
    for (const way of [0, Math.PI]) {
      ctx.beginPath()
      ctx.arc(0, 0, 26, way - 0.4, way + 0.4)
      ctx.stroke()
    }
  }
  ctx.restore()
}
