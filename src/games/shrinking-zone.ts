import type { Beat, Cue, Game, Player, View } from '../games'
import { ZoneIcon } from '../icons'
import { drawSign, fitText, font, shuffled, smooth } from './tools'

// Times are in seconds of the turn. Places on the map are shares of half its width and height, from the middle:
// -1 is the left or upper edge, 1 the right or lower one. So a turn is the same on every screen, and the zone,
// a circle on the ground, is as wide as the picture.

/** Seconds from the opening of the parcel until the signs are there. */
const ARRIVAL = 0.6
/** Seconds from then to the end of the turn. */
const REST = 1.2
/** So many stay in the zone until the parcel opens. */
const LAST = 4
/** Seconds in which the picture moves closer when they are among themselves, and how much closer. */
const [CLOSER, ZOOM] = [0.7, 2]
/** Seconds between two values of the chances. Faster ones cannot be read. */
const CHANCE_PAUSE = 0.45
/** How much the chances tell in the whole turn. At 1 the highest of four is 55% at the end, on average. */
const TOLD = 1
/** Up to this many students there is room for all names on the map. */
const MAX_NAMES = 12
/** Seconds of a run from one place to the next, at least and at most. */
const RUN = [0.4, 0.6] as const
/** How far from the middle of the last zone the last ones stand, as a share of its size. */
const CIRCLE = 0.63
/** How much lower than the middle this zone is, as a share of half the height. Above it the caption needs room. */
const LOWER = 0.08
/**
 * White letters that pass a place many times a second would flash (WCAG 2.3.1). So names and numbers are faint on students that
 * move over the screen by more than FAST letters a second, and clear on those that are slower than CALM.
 */
const [CALM, FAST] = [2, 4]
const FAINT = 0.35

/** The four places, and the room each of them takes to both sides, which the students leave free where they can. */
const PLACES = [
  { name: 'Rừng tre', x: -0.62, y: -0.5, draw: drawBamboo },
  { name: 'Bến thuyền', x: 0.62, y: -0.5, draw: drawBoat },
  { name: 'Chợ quê', x: -0.62, y: 0.56, draw: drawMarket },
  { name: 'Đồi chè', x: 0.62, y: 0.56, draw: drawHills },
]
const [ROOM_X, ROOM_Y] = [0.17, 0.25]

export const shrinkingZone: Game = {
  id: 'shrinking-zone',
  title: 'Vòng tròn trên đảo',
  tag: 'Ở lại cuối cùng',
  description:
    'Cả lớp chạy chơi khắp đảo trong một vòng tròn cứ khép dần. Ai ra ngoài vòng là an toàn, ai còn ở lại sau cùng thì mời em đó.',
  Icon: ZoneIcon,

  prepare(players, winners, seconds) {
    if (winners.length === 0) {
      return {
        seconds,
        beats: [{ at: 0, text: 'Cả lớp đã có mặt trên đảo.' }],
        draw: (view) => drawIsland(view, players, null, 0),
      }
    }
    const plan = planTurn(players.length, winners.length, seconds)
    const { order, zones, red, four, parcel, open } = plan
    // The drawn students are the first of the order, all others get the rest at random.
    const others = shuffled(players.filter((one) => !winners.includes(one)))
    const tokenOf = players.map((one) => order[winners.includes(one) ? winners.indexOf(one) : winners.length + others.indexOf(one)]!)
    const names = winners.map(({ name, shortName }) => (winners.length === 1 ? name : shortName))

    const beats: Beat[] = [
      { at: 0, text: 'Cả lớp tỏa ra khắp đảo!' },
      { at: zones[0]!.at + 0.7, text: 'Vòng tròn khép lại! Ai ra ngoài là an toàn.' },
      { at: red.at + 0.3, text: 'Vùng đỏ! Mưa dâu tây, chạy mau!', urgent: true },
      { at: four + CLOSER, text: players.length > LAST ? `Chỉ còn ${LAST} em trong vòng! Ai sẽ ở lại?` : 'Vòng nhỏ lắm rồi! Ai sẽ ở lại?' },
      { at: (parcel.at + parcel.lands) / 2, text: 'Thùng quà thả dù! Mở ra là gió thổi tung!' },
      { at: open + ARRIVAL, text: `Ở lại trong vòng: ${new Intl.ListFormat('vi').format(names)}!` },
    ]

    const cues: Cue[] = []
    for (const at of plan.safeAt.filter((at) => at < open).sort((a, b) => a - b)) {
      if (at >= (cues.at(-1)?.at ?? 0) + 0.25) cues.push({ at, sound: 'tick' })
    }
    cues.push({ at: parcel.lands, sound: 'bump' }, { at: open, shake: 0.7, flash: 0.5 })

    return {
      seconds: open + ARRIVAL + REST,
      beats,
      cues,
      draw(view, time) {
        // Only with reduced motion a picture is wanted for exactly the time of a text, and stands still then.
        drawIsland(view, players, { plan, tokenOf, still: beats.some(({ at }) => at === time) }, time)
      },
    }
  },
}

interface Point {
  x: number
  y: number
}

/** The zone at a moment. It shrinks smoothly from one to the next. */
export interface Zone extends Point {
  at: number
  radius: number
}

/** A run that begins at `from` and ends at `at` in a place where the student then stays. */
interface Run extends Point {
  from: number
  at: number
}

export interface Plan {
  picks: number
  /** The tokens from the one that is drawn first to the one that leaves the zone first. */
  order: number[]
  zones: Zone[]
  red: Zone & { until: number }
  /** When only the last ones are in the zone. */
  four: number
  /** When it can be seen first, and when it reaches the ground. */
  parcel: { at: number; lands: number }
  /** When the parcel opens and the wind blows all others out of the zone. */
  open: number
  runs: Run[][]
  /** When the edge of the zone passes each token. */
  safeAt: number[]
  /** For each of the last ones, in the order of `order`, the chance to be drawn first, one value after the other. */
  chances: number[][]
}

const between = (low: number, high: number) => low + Math.random() * (high - low)
const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
/** Whether somebody covers one of the four places. Below them the hat needs room, and in a small class the name above it. */
const isAtPlace = ({ x, y }: Point, count: number) =>
  PLACES.some((place) => Math.abs(x - place.x) < ROOM_X + 0.06 && y > place.y - ROOM_Y && y < place.y + ROOM_Y + (count > MAX_NAMES ? 0.1 : 0.2))

const mixed = (a: Point, b: Point, share: number): Point => ({ x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share })

/** Any point at most this far from another one. */
function near({ x, y }: Point, reach: number): Point {
  const [angle, far] = [between(0, 2 * Math.PI), reach * Math.sqrt(Math.random())]
  return { x: x + far * Math.cos(angle), y: y + far * Math.sin(angle) }
}

/** Of many random points of a box that are allowed the one that is furthest from the others. */
function freePoint(others: Point[], { x, y, radius }: Omit<Zone, 'at'>, tries: number, allowed: (point: Point) => boolean) {
  let [best, room] = [{ x, y }, -1]
  for (let i = 0; i < tries; i++) {
    const point = {
      x: between(Math.max(x - radius, -0.93), Math.min(x + radius, 0.93)),
      y: between(Math.max(y - radius, -0.74), Math.min(y + radius, 0.86)),
    }
    if (!allowed(point)) continue
    const own = Math.min(9, ...others.map((other) => apart(point, other)))
    if (own > room) [best, room] = [point, own]
  }
  return best
}

export function zoneAt(zones: Zone[], time: number): Zone {
  const next = zones.findIndex(({ at }) => at > time)
  if (next < 0) return zones.at(-1)!
  if (next === 0) return zones[0]!
  const [a, b] = [zones[next - 1]!, zones[next]!]
  const share = smooth((time - a.at) / (b.at - a.at))
  return { at: time, ...mixed(a, b, share), radius: a.radius + (b.radius - a.radius) * share }
}

/**
 * A turn of tokens without names. All of them run around in the zone by the same dice, whatever will become of
 * them; only the last run of one that is to leave ends where the edge of the zone will pass shortly after.
 */
export function planTurn(count: number, picks: number, seconds: number): Plan {
  const open = seconds - REST - ARRIVAL
  const last = Math.min(count, LAST)
  const order = shuffled(Array.from({ length: count }, (_, i) => i))

  // Each zone lies in the one before. The last one is never far from the middle, so that no place is in it.
  const third = near({ x: 0, y: 0 }, 0.18)
  const second = near(third, 0.17)
  const zones: Zone[] = [
    { at: open * 0.05, x: 0, y: 0, radius: 1.5 },
    { at: open * 0.32, ...near(second, 0.15), radius: 0.82 },
    { at: open * 0.47, ...second, radius: 0.6 },
    { at: open * 0.55, ...third, radius: 0.42 },
  ]
  const four = zones[3]!.at
  const red = { at: open * 0.29, until: open * 0.47, radius: 0.24, ...near(second, 0.3) }
  const isRed = (point: Point) => apart(point, red) < red.radius + 0.04

  // Where those who leave will stand, and when the edge gets there.
  const spots: Point[] = []
  while (spots.length < count - last) {
    spots.push(freePoint(spots, { x: 0, y: 0, radius: 1 }, 60, (point) => apart(point, third) > 0.53 && !isAtPlace(point, count) && !isRed(point)))
  }
  const safeAt = Array<number>(count).fill(Infinity)
  const leaving = spots.map((spot) => {
    let [low, high] = [zones[0]!.at, four]
    while (high - low > 0.001) {
      const middle = (low + high) / 2
      const zone = zoneAt(zones, middle)
      if (apart(spot, zone) > zone.radius) high = middle
      else low = middle
    }
    return { spot, at: high }
  }).sort((a, b) => b.at - a.at)
  leaving.forEach(({ at }, i) => (safeAt[order[last + i]!] = at))

  // Somebody has to be where the strawberries fall: any of those who are still in the zone then.
  const inside = order.filter((i) => safeAt[i]! > red.at + 1.4)
  const wet = inside[Math.floor(Math.random() * inside.length)]!

  /** The runs that lead out of the zone. */
  const out = safeAt.map((at, i) => {
    const long = between(...RUN)
    const { spot } = leaving[order.indexOf(i) - last] ?? {}
    // Not before the start: the first picture is the one from before it.
    return spot && { from: Math.max(at - between(0.1, 0.3) - long, 0.05), long, spot }
  })
  const runs: Run[][] = Array.from({ length: count }, () => [])
  /** When each of them begins the next run. */
  const next = out.map((way) => Math.min(between(0.05, 0.8), way?.from ?? Infinity))
  for (;;) {
    let i = 0
    for (let j = 1; j < count; j++) if (next[j]! < next[i]!) i = j
    const from = next[i]!
    if (from >= four) break
    const way = out[i]
    // No time for one more place in between.
    if (way && from + 2 * RUN[1] > way.from) {
      runs[i]!.push({ from, at: from + way.long, ...way.spot })
      next[i] = Infinity
      continue
    }
    const at = from + between(...RUN)
    let leaves = at + between(0.25, 0.9)
    if (way && leaves + 2 * RUN[1] > way.from) leaves = way.from
    if (i === wet && at < red.at && leaves > red.at - 1) leaves = red.at + 0.4
    const waits = at < red.at && leaves > red.at
    const zone = zoneAt(zones, Math.min(leaves + RUN[1], four))
    const others = runs.flatMap((list, j) => (j !== i && list.length > 0 ? [list.at(-1)!] : []))
    const point = waits && i === wet
      ? near(red, red.radius * 0.5)
      : freePoint(others, zone, 12, (one) =>
          apart(one, zone) < zone.radius * 0.92 && !isAtPlace(one, count) && (at < red.at || at > red.until || !isRed(one)))
    runs[i]!.push({ from, at, ...point })
    // Whoever stands in the red zone when it appears runs at once.
    next[i] = waits && isRed(point) ? Math.min(red.at + between(0.1, 0.4), leaves) : leaves
  }

  const parcel = { at: open * 0.78, lands: open * 0.93 }
  return { picks, order, zones, red, four, parcel, open, runs, safeAt, chances: chancesOf(last, open - four - CLOSER / 2) }
}

/**
 * Values that change like news from the zone. Each step is a hint, mostly noise, that favors the first one a little;
 * the chances are what somebody who knows all hints so far would say. So among all turns that show 40% for
 * somebody, this one is drawn in 40%, and the numbers never say more than that.
 */
export function chancesOf(count: number, seconds: number) {
  const steps = Math.max(Math.round(seconds / CHANCE_PAUSE), 1)
  const weight = TOLD / steps
  const sums = Array<number>(count).fill(0)
  return Array.from({ length: steps }, () => {
    sums.forEach((_, i) => {
      const noise = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random())
      sums[i]! += Math.sqrt(weight) * noise + (i === 0 ? weight : 0)
    })
    const shares = sums.map((sum) => Math.exp(sum))
    const all = shares.reduce((a, b) => a + b)
    return shares.map((share) => share / all)
  })
}

/** Whole percents that add up to 100, at least 1 for everybody. */
export function percents(shares: number[]) {
  const whole = shares.map((share) => Math.floor(share * 100))
  const missing = 100 - whole.reduce((a, b) => a + b, 0)
  const rest = shares.map((share, i) => ({ i, part: share * 100 - whole[i]! })).sort((a, b) => b.part - a.part)
  for (const { i } of rest.slice(0, missing)) whole[i]!++
  // 0 would say impossible, and 100 certain.
  whole.forEach((one, i) => {
    if (one > 0) return
    whole[whole.indexOf(Math.max(...whole))]!--
    whole[i] = 1
  })
  return whole
}

/** Where a student is who began at `start`, as long as the zone is not the last one. */
export function placeAt(runs: Run[], start: Point, time: number): Point {
  let place = start
  for (const { from, at, x, y } of runs) {
    if (time <= from) break
    place = mixed(place, { x, y }, smooth((time - from) / (at - from)))
  }
  return place
}

interface Turn {
  plan: Plan
  /** For each student the token in the plan. */
  tokenOf: number[]
  still: boolean
}

/** Places for the whole class before the start: rows that leave the four places free. */
function startPlaces(count: number, width: number, height: number): Point[] {
  for (let cells = count; ; cells++) {
    const columns = Math.max(Math.round(Math.sqrt((cells * width) / height / 1.3)), 1)
    const rows = Math.ceil(cells / columns)
    const places = Array.from({ length: columns * rows }, (_, i) => {
      const [column, row] = [i % columns, Math.floor(i / columns)]
      // Every second row is moved by half a place.
      return { x: ((column + (row % 2 ? 0.75 : 0.25)) / columns) * 1.84 - 0.92, y: ((row + 0.55) / rows) * 1.76 - 0.86 }
    }).filter((place) => !isAtPlace(place, count))
    if (places.length >= count) return places.slice(0, count)
  }
}

function drawIsland(view: View, players: Player[], turn: Turn | null, time: number) {
  const { ctx, width, height, color, textScale } = view
  const plan = turn?.plan
  const count = players.length
  const label = Math.min(textScale, 1.25)
  const side = Math.min(width, height)

  const zone = plan ? zoneAt(plan.zones, time) : null
  const end = plan?.zones.at(-1) ?? { x: 0, y: 0, radius: 0 }
  /** How far the picture has moved closer to the last zone, from 0 to 1. */
  const closerAt = (when: number) => (plan ? smooth((when - plan.four) / CLOSER) : 0)
  const goneAt = (when: number) => (plan ? smooth((when - plan.open) / ARRIVAL) : 0)
  const toScreen = ({ x, y }: Point, when: number): Point => {
    const near = closerAt(when)
    const zoom = 1 + (ZOOM - 1) * near
    return { x: (width / 2) * (1 + (x - end.x * near) * zoom), y: (height / 2) * (1 + (y - end.y * near) * zoom + LOWER * near) }
  }
  const [closer, gone] = [closerAt(time), goneAt(time)]
  const zoom = 1 + (ZOOM - 1) * closer
  /** While the picture moves closer, all but the zone and the last ones disappears. */
  const away = Math.max(1 - 2 * closer, 0)
  const toX = (x: number) => toScreen({ x, y: 0 }, time).x
  const toY = (y: number) => toScreen({ x: 0, y }, time).y

  // Everybody has the same size. It grows when the picture moves closer.
  const small = Math.min(side * 0.045, Math.sqrt((width * height) / count) * 0.16)
  const size = small + (side * 0.065 - small) * closer

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  drawGround(view, toX, toY, zoom, label, away)
  if (zone && time > 0) drawZone()
  if (plan && time > plan.red.at && time < plan.red.until + 0.3) drawRed(plan.red)

  const starts = startPlaces(count, width, height)
  const wayOf = (i: number, when: number) => placeAt(plan!.runs[turn!.tokenOf[i]!]!, starts[i]!, when)
  /** The place of each student among the last ones, in the order in which they are drawn, or -1. */
  const lastOf = players.map((_, i) => (plan ? plan.order.slice(0, LAST).indexOf(turn!.tokenOf[i]!) : -1))
  // The last ones stand around the parcel in the order in which they come, so nobody has to cross.
  const angleOf = (i: number) => {
    const { x, y } = wayOf(i, plan!.four)
    return Math.atan2(y - end.y, x - end.x)
  }
  const seats = players.map((_, i) => i).filter((i) => lastOf[i]! >= 0).sort((a, b) => angleOf(a) - angleOf(b))

  /** Where a student is in the picture at a moment: on the way, around the parcel, or blown out of the zone. */
  const placeOf = (i: number, when: number): Point => {
    if (!plan) return toScreen(starts[i]!, when)
    const way = wayOf(i, when)
    if (lastOf[i]! < 0 || when <= plan.four) return toScreen(way, when)
    const since = Math.min(when, plan.open) - plan.four
    const seat = seats.indexOf(i)
    const angle = seatAngle(seat, seats.length)
    const [turned, far] = [angle + 0.15 * Math.sin(since), end.radius * CIRCLE * (1 + 0.06 * Math.sin(since * 1.7 + seat * 2))]
    const around = toScreen(mixed(way, { x: end.x + far * Math.cos(turned), y: end.y + far * Math.sin(turned) }, smooth(since / CLOSER)), when)
    if (lastOf[i]! < plan.picks) return around
    const corner = { x: width * (0.5 + 0.43 * Math.sign(Math.cos(angle))), y: height * (0.5 + 0.31 * (Math.sign(Math.sin(angle)) || 1)) }
    return mixed(around, corner, goneAt(when))
  }

  // The speed of those who will be blown away must not change before the parcel opens.
  const soon = plan && time < plan.open ? Math.min(time + 0.05, plan.open) : time + 0.05
  const tokens = players.map((player, i) => {
    const [before, after] = [placeOf(i, Math.max(time - 0.05, 0)), placeOf(i, soon)]
    const last = lastOf[i]!
    const safe = plan !== undefined && (last < 0 ? time >= plan.safeAt[turn!.tokenOf[i]!]! : last >= plan.picks && time > plan.open)
    return {
      ...placeOf(i, time), player, last, safe,
      speed: apart(before, after) / 0.1,
      home: plan !== undefined && last >= 0 && last < plan.picks && gone > 0,
    }
  })
  const onMap = tokens.filter(({ home, last }) => !home && (last >= 0 || away > 0)).sort((a, b) => a.y - b.y)
  /** The strength of white letters on somebody with this speed. The last ones only sway: their chances stay clear. */
  const clearAt = (speed: number) => {
    const letters = turn?.still || (closer === 1 && gone === 0) ? 0 : speed / (size * 0.45 * label)
    return 1 - (1 - FAINT) * smooth((letters - CALM) / (FAST - CALM))
  }
  const chances = plan && time < plan.open && closer > 0.5 ? percents(plan.chances[
    Math.min(Math.floor((time - plan.four - CLOSER / 2) / CHANCE_PAUSE), plan.chances.length - 1)
  ]!) : null
  for (const { player, x, y, speed, last, safe } of onMap) {
    const hop = Math.abs(Math.sin(time * 14 + player.number)) * smooth(speed / (size * 8)) * size * 0.35
    ctx.globalAlpha = last < 0 ? away : 1
    drawToken(view, player, x, y - hop, size, safe, clearAt(speed))
  }
  ctx.globalAlpha = 1
  drawLabels()
  if (plan && time > plan.parcel.at) drawParcel(plan)
  // After the parcel, which would cover it on its way down.
  if (chances) drawCaption()
  if (gone > 0) drawSigns()
  ctx.restore()

  function drawZone() {
    const { x, y, radius } = zone!
    const [midX, midY, wide, high] = [toX(x), toY(y), (radius * zoom * width) / 2, (radius * zoom * height) / 2]
    ctx.fillStyle = color('boost')
    ctx.globalAlpha = 0.16
    ctx.beginPath()
    ctx.rect(-30, -30, width + 60, height + 60)
    ctx.ellipse(midX, midY, wide, high, 0, 0, 2 * Math.PI)
    ctx.fill('evenodd')
    ctx.strokeStyle = color('boost')
    for (const [share, alpha] of [[0.035, 0.3], [0.01, 1]] as const) {
      ctx.globalAlpha = alpha
      ctx.lineWidth = Math.max(side * share, 2)
      ctx.beginPath()
      ctx.ellipse(midX, midY, wide, high, 0, 0, 2 * Math.PI)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }

  /** Strawberries fall into a red circle. */
  function drawRed({ at, until, x, y, radius }: Plan['red']) {
    const strength = smooth((time - at) / 0.3) * (1 - smooth((time - until) / 0.3))
    const [midX, midY, wide, high] = [toX(x), toY(y), (radius * zoom * width) / 2, (radius * zoom * height) / 2]
    ctx.fillStyle = color('bumper')
    ctx.strokeStyle = color('bumper')
    ctx.lineWidth = Math.max(side * 0.008, 2)
    ctx.beginPath()
    ctx.ellipse(midX, midY, wide, high, 0, 0, 2 * Math.PI)
    ctx.globalAlpha = 0.45 * strength
    ctx.fill()
    ctx.globalAlpha = strength
    ctx.stroke()
    const berry = Math.max(side * 0.018, 4)
    for (let i = 0; i < 16; i++) {
      // Each falls again and again, always to another point.
      const fall = (time - at) * 1.6 + i * 0.37
      const [round, share] = [Math.floor(fall), fall % 1]
      const spot = i * 7 + round * 3
      const [angle, far] = [spot * 2.4, Math.sqrt(((spot * 0.618) % 1) * 0.8)]
      const [toRight, down] = [midX + Math.cos(angle) * far * wide, midY + Math.sin(angle) * far * high]
      drawBerry(view, toRight, down - (1 - share) * high * 1.2, berry)
    }
    ctx.globalAlpha = 1
  }

  function drawLabels() {
    const text = size * 0.75 * label
    /** Beside the edge of the picture a text is moved inward. */
    const write = (words: string, x: number, y: number, size: number, room: number) => {
      ctx.font = font(size)
      const half = Math.min(ctx.measureText(words).width, room) / 2 + 3
      fitText(ctx, words, Math.min(Math.max(x, half), width - half), Math.min(y, height - size / 2 - 3), size, room)
    }
    ctx.fillStyle = color('on-board')
    for (const { player, x, y, speed, last, safe } of onMap) {
      if (x < 0 || x > width || y < 0 || y > height) continue
      // While the picture moves closer all texts grow and move, and would flash.
      ctx.globalAlpha = clearAt(speed) * (last < 0 ? away : (1 - 2 * closer) ** 2)
      // In the corners there is less room, because of the signs.
      const room = last < 0 || closer <= 0.5 ? Math.max(width, height) * 0.16 : width * (safe ? 0.115 : 0.26)
      if (count <= MAX_NAMES || (last >= 0 && closer > 0.5)) write(player.shortName, x, y - size * 1.75 - text * 0.5, text, room)
      if (safe) write('An toàn', x, y + size * 1.55, Math.max(size * 0.6 * label, 9), last < 0 ? width : room)
      if (last >= 0 && chances) write(`${chances[last]}%`, x, y + size * 1.75, size * 1.05 * label, width)
    }
    ctx.globalAlpha = 1
  }

  /** What the chances mean, as large as the names. */
  function drawCaption() {
    const line = Math.max(side * 0.048 * label, 11)
    const words = plan!.picks === 1 ? 'Cơ hội được mời' : 'Cơ hội được gọi số 1'
    ctx.font = font(line)
    const long = ctx.measureText(words).width + line
    ctx.fillStyle = color('message')
    ctx.beginPath()
    ctx.roundRect((width - long) / 2, 3, long, line * 1.4, line * 0.4)
    ctx.fill()
    ctx.fillStyle = color('on-message')
    ctx.fillText(words, width / 2, 3 + line * 0.74)
  }

  /** It comes down on a parachute, waits in the middle and opens. */
  function drawParcel({ parcel, open }: Plan) {
    const box = Math.min(side * 0.055, width * 0.05)
    const share = Math.min((time - parcel.at) / (parcel.lands - parcel.at), 1)
    const middle = toY(end.y)
    const [x, y] = [width / 2, middle - (1 - share) * (middle + box * 3)]
    const since = time - open
    if (since < 0 && time < parcel.lands + 0.3) {
      ctx.globalAlpha = 1 - smooth((time - parcel.lands) / 0.3)
      drawParachute(view, x, y - box * 2.6, box * 1.5, y - box)
      ctx.globalAlpha = 1
    }
    if (gone === 1) return
    // The wind: rings that run outward, so pale that they do not flash.
    if (since > 0) {
      ctx.strokeStyle = color('on-board')
      ctx.globalAlpha = 0.2 * (1 - gone)
      ctx.lineWidth = side * 0.025
      for (const ring of [0.35, 0.65, 1]) {
        ctx.beginPath()
        ctx.ellipse(x, y, width * 0.5 * ring * gone, height * 0.5 * ring * gone, 0, 0, 2 * Math.PI)
        ctx.stroke()
      }
      ctx.globalAlpha = 1 - gone
    }
    drawBox(view, x, y, box, Math.max(since, 0) * box * 6)
    ctx.globalAlpha = 1
  }

  /** The picked students get large signs, in the order in which they were drawn. */
  function drawSigns() {
    const { picks } = plan!
    const row = Math.min((height * 0.94) / picks, height * 0.4)
    const [wide, high] = [width * 0.72, row * 0.84]
    const large = Math.min(high * 0.3, wide * 0.09)
    const home = tokens.filter((one) => one.home).sort((a, b) => a.last - b.last)
    home.forEach(({ player, x, y, last }) => {
      const [left, midY] = [(width - wide) / 2, height / 2 + row * (last - (picks - 1) / 2)]
      const rank = picks > 1 ? Math.min(high * 0.45, wide * 0.09) : 0
      const endX = left + large * 1.5 + rank
      // The sign is there at once, because names that grow would flash.
      if (gone === 1) {
        drawSign(view, player.shortName, left, midY, wide, high, large * 3 + rank)
        if (rank > 0) {
          ctx.font = font(rank)
          ctx.fillText(`${last + 1}.`, left + rank * 0.75, midY)
        }
      }
      drawToken(view, player, x + (endX - x) * gone, y + (midY + large * 0.3 - y) * gone, size + (large - size) * gone, false, 1)
    })
  }
}

/** Seats around the parcel, evenly spread, never right above or below it. */
function seatAngle(seat: number, count: number) {
  return -Math.PI + ((seat + (count > 2 ? 0.5 : 0)) * 2 * Math.PI) / count
}

type Scale = (share: number) => number

/** The island in the sea with paths and trees, and the four places in this strength. */
function drawGround(view: View, toX: Scale, toY: Scale, zoom: number, label: number, places: number) {
  const { ctx, width, height, color } = view
  const side = Math.min(width, height)
  // Everything reaches beyond the edges, because the picture can shake.
  ctx.fillStyle = color('water')
  ctx.fillRect(-30, -30, width + 60, height + 60)
  for (const [name, inset] of [['board-frame', 0.012], ['board', 0.03]] as const) {
    const [left, top] = [toX(-1) + side * inset * zoom, toY(-1) + side * inset * zoom]
    ctx.fillStyle = color(name)
    ctx.beginPath()
    ctx.roundRect(left, top, toX(1) - side * inset * zoom - left, toY(1) - side * inset * zoom - top, side * 0.16 * zoom)
    ctx.fill()
  }
  ctx.strokeStyle = color('board-frame')
  ctx.globalAlpha = 0.35
  ctx.lineWidth = side * 0.022 * zoom
  ctx.beginPath()
  for (const [a, b] of [[0, 3], [1, 2]] as const) {
    ctx.moveTo(toX(PLACES[a]!.x), toY(PLACES[a]!.y))
    ctx.quadraticCurveTo(toX(a ? 0.1 : -0.1), toY(a ? 0.12 : -0.12), toX(PLACES[b]!.x), toY(PLACES[b]!.y))
  }
  ctx.stroke()
  ctx.globalAlpha = 1
  for (const [x, y] of [[-0.9, -0.05], [-0.3, -0.72], [0.28, -0.8], [0.9, 0.08], [0.24, 0.78], [-0.26, 0.66], [-0.36, 0.1], [0.4, -0.12]] as const) {
    ctx.fillStyle = color('student-4')
    ctx.globalAlpha = 0.6
    ctx.beginPath()
    for (const [dx, dy] of [[-0.6, 0.2], [0.6, 0.2], [0, -0.4]] as const) {
      const radius = side * 0.02 * zoom
      ctx.moveTo(toX(x) + dx * radius + radius, toY(y) + dy * radius)
      ctx.arc(toX(x) + dx * radius, toY(y) + dy * radius, radius, 0, 2 * Math.PI)
    }
    ctx.fill()
  }
  ctx.globalAlpha = places
  const unit = Math.min(width * ROOM_X, height * ROOM_Y) * 0.37 * zoom
  for (const place of PLACES) {
    const [x, y] = [toX(place.x), toY(place.y)]
    ctx.save()
    ctx.translate(x, y - unit * 0.3)
    ctx.scale(unit, unit)
    place.draw(view)
    ctx.restore()
    ctx.fillStyle = color('on-board')
    fitText(ctx, place.name, x, y + unit * 1.05, Math.max(side * 0.034, 10) * label, width * ROOM_X * zoom)
  }
  ctx.globalAlpha = 1
}

// The places are drawn from -1 to 1.

function drawBamboo({ ctx, color }: View) {
  ctx.strokeStyle = color('student-9')
  for (let i = 0; i < 6; i++) {
    const x = -0.85 + i * 0.34
    ctx.lineWidth = 0.13
    ctx.beginPath()
    ctx.moveTo(x, 0.8)
    ctx.lineTo(x + (i % 2 ? 0.12 : -0.08), -0.9 + (i % 3) * 0.2)
    ctx.stroke()
    ctx.lineWidth = 0.07
    ctx.beginPath()
    ctx.moveTo(x, -0.2 + (i % 3) * 0.2)
    ctx.lineTo(x + 0.26, -0.45 + (i % 3) * 0.2)
    ctx.stroke()
  }
}

function drawBoat({ ctx, color }: View) {
  ctx.fillStyle = color('water')
  ctx.beginPath()
  ctx.ellipse(0, 0.45, 1.25, 0.45, 0, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = color('beak')
  ctx.beginPath()
  ctx.moveTo(-0.9, 0.2)
  ctx.lineTo(0.9, 0.2)
  ctx.quadraticCurveTo(0.6, 0.65, 0, 0.65)
  ctx.quadraticCurveTo(-0.6, 0.65, -0.9, 0.2)
  ctx.fill()
  ctx.fillStyle = color('bumper')
  ctx.beginPath()
  ctx.moveTo(0, -0.95)
  ctx.lineTo(0.65, 0.1)
  ctx.lineTo(0, 0.1)
  ctx.fill()
}

function drawMarket({ ctx, color }: View) {
  ctx.fillStyle = color('board-frame')
  ctx.fillRect(-0.8, 0, 1.6, 0.8)
  ctx.fillStyle = color('ink')
  ctx.fillRect(-0.55, 0.1, 1.1, 0.4)
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = color(i % 2 ? 'on-student' : 'bumper')
    ctx.fillRect(-1 + i / 3, -0.6, 1 / 3, 0.65)
  }
}

function drawHills({ ctx, color }: View) {
  for (const [x, wide, high] of [[0.45, 0.75, 1.1], [-0.35, 0.85, 1.5]] as const) {
    ctx.fillStyle = color('student-9')
    ctx.beginPath()
    ctx.ellipse(x, 0.75, wide, high, 0, Math.PI, 2 * Math.PI)
    ctx.fill()
    ctx.strokeStyle = color('board')
    ctx.lineWidth = 0.06
    for (const row of [0.35, 0.7]) {
      ctx.beginPath()
      ctx.ellipse(x, 0.75, wide * row, high * row, 0, Math.PI, 2 * Math.PI)
      ctx.stroke()
    }
  }
}

/** A round child with the number of the student and a conical hat. `size` is the radius. */
function drawToken(view: View, player: Player, x: number, y: number, size: number, safe: boolean, clear: number) {
  const { ctx, color } = view
  const strength = ctx.globalAlpha
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 20, size / 20)
  if (safe) ctx.globalAlpha = strength * 0.6
  ctx.fillStyle = color(player.color)
  ctx.strokeStyle = color('ink')
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(0, 0, 20, 0, 2 * Math.PI)
  ctx.fill()
  ctx.stroke()
  // About as bright as the students. A brighter hat flashes when many run through one place.
  ctx.fillStyle = color('student-2')
  ctx.beginPath()
  ctx.moveTo(-21, -11)
  ctx.quadraticCurveTo(-7, -20, 0, -33)
  ctx.quadraticCurveTo(7, -20, 21, -11)
  ctx.quadraticCurveTo(0, -5, -21, -11)
  ctx.fill()
  ctx.stroke()
  ctx.font = font(22, 800)
  ctx.globalAlpha *= clear
  ctx.fillStyle = color('on-student')
  view.fillText(String(player.number), 0, 5)
  ctx.restore()
}

function drawBerry({ ctx, color }: View, x: number, y: number, size: number) {
  ctx.fillStyle = color('bumper')
  ctx.beginPath()
  ctx.moveTo(x - size, y - size * 0.5)
  ctx.quadraticCurveTo(x, y - size * 1.2, x + size, y - size * 0.5)
  ctx.quadraticCurveTo(x + size * 0.8, y + size * 0.7, x, y + size * 1.3)
  ctx.quadraticCurveTo(x - size * 0.8, y + size * 0.7, x - size, y - size * 0.5)
  ctx.fill()
  ctx.fillStyle = color('student-4')
  ctx.beginPath()
  ctx.ellipse(x, y - size * 0.75, size * 0.6, size * 0.3, 0, 0, 2 * Math.PI)
  ctx.fill()
}

/** Its top is at `y`; the lines end at `down`. */
function drawParachute({ ctx, color }: View, x: number, y: number, radius: number, down: number) {
  ctx.strokeStyle = color('on-board')
  ctx.lineWidth = Math.max(radius * 0.03, 1)
  ctx.beginPath()
  for (const share of [-1, -0.33, 0.33, 1]) {
    ctx.moveTo(x + share * radius, y + radius)
    ctx.lineTo(x, down)
  }
  ctx.stroke()
  for (const [share, name] of [[1, 'beak'], [0.62, 'bumper'], [0.25, 'beak']] as const) {
    ctx.fillStyle = color(name)
    ctx.beginPath()
    ctx.ellipse(x, y + radius, radius * share, radius, 0, Math.PI, 2 * Math.PI)
    ctx.fill()
  }
}

/** The middle of the box is at `y`. Its lid flies up by `lifted`. */
function drawBox({ ctx, color }: View, x: number, y: number, size: number, lifted: number) {
  ctx.fillStyle = color('board-frame')
  ctx.fillRect(x - size, y - size * 0.6, size * 2, size * 1.4)
  ctx.fillStyle = color('bumper')
  ctx.fillRect(x - size * 0.2, y - size * 0.6, size * 0.4, size * 1.4)
  ctx.fillStyle = color('beak')
  ctx.fillRect(x - size * 1.1, y - size - lifted, size * 2.2, size * 0.45)
}
