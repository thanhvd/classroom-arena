import type { Beat, Cue, Game, Player, View } from '../games'
import { DuckIcon } from '../icons'
import { fitText, font, PLACES, shuffled, smooth } from './tools'

// Times are in seconds of the turn. Places along the river are shares of the free width of the picture, so
// that a race is the same on every screen: 0 is the front of the last duck in the picture, 1 the right edge.

/** Seconds a duck takes from the finish to its place in front of everything. */
const ARRIVAL = 0.5
/** Seconds from the last arrival to the end of the turn. */
const REST = 1.2
/** Seconds between two finishes. Each of them can light up the picture then. */
const GAP = 1.05
/** How far the picture moves along the river in a second. */
const FLOW = 0.3
/** Seconds in which the picture begins to move, and in which it comes to rest before the first finish. */
const [START, BRAKE] = [0.4, 1.2]
/** Where the finish line is in the picture while the ducks cross it. */
const LINE = 0.74
/** Where the first ducks of the picture before the start are. */
const FRONT = 0.44
/** Most that a duck falls back in the picture in a second. At one and a half times this it stands on the water. */
const FALL = FLOW * 0.62
/** Seconds before the first finish at which the last sprint begins, and at which those in front are side by side. */
const [SPRINT, CLOSE] = [2, 0.9]
/** How many ducks besides the picked ones fight for the finish. */
const RIVALS = 3
/** Seconds that a rock or a whirlpool holds a duck. */
const HELD = 1
/** Up to this many students there is room for names beside the ducks. */
const MAX_NAMES = 12
/**
 * White letters that pass a place many times a second would flash (WCAG 2.3.1). So names are faint on ducks that
 * move over the screen by more than FAST letters a second, and clear on those that are slower than CALM.
 */
const [CALM, FAST] = [2, 4]
/** How strong a faint name is. */
const FAINT = 0.35
/** Most that a name takes of the length of its duck. Wider ones, in a wide font or large text, flash on the water behind it. */
const NAME_WIDTH = 0.8
/** Seconds between two orders in the list of the first three. Faster ones cannot be read. */
const ORDER_PAUSE = 0.4

export const duckRace: Game = {
  id: 'duck-race',
  title: 'Bầy vịt về bến',
  tag: 'Bơi về bến',
  description:
    'Mỗi em là một chú vịt bơi qua đá ngầm và xoáy nước, cuối sông còn bật lửa xanh để vọt lên. Vịt nào cập bến trước thì mời em đó.',
  Icon: DuckIcon,

  prepare(players, winners, seconds) {
    if (winners.length === 0) {
      return {
        seconds,
        beats: [{ at: 0, text: 'Bầy vịt đã vào vạch xuất phát.' }],
        draw: (view) => drawRace(view, players, null, 0),
      }
    }
    const race = planRace(players.length, winners.length, seconds)
    const { first, last, hurdles, boost } = race
    // The first swimmers of the plan are those who finish.
    const others = shuffled(players.filter((one) => !winners.includes(one)))
    const swimmerOf = players.map((one) => (winners.includes(one) ? winners.indexOf(one) : winners.length + others.indexOf(one)))
    const length = last + ARRIVAL + REST

    const beats: Beat[] = [
      { at: 0, text: 'Bầy vịt xuất phát! Bơi nào!' },
      { at: hurdles[0]!.at - 0.6, text: 'Đá ngầm và xoáy nước! Vịt nào né được?' },
      { at: first - SPRINT - 0.6, text: 'Khúc sông cuối, cả bầy bơi hết sức!', urgent: true },
      { at: boost, text: 'Lửa xanh bật lên! Vịt phía sau đang vọt lên!' },
      ...winners.map(({ name }, i) => ({
        at: first + i * GAP + ARRIVAL,
        text: winners.length === 1 ? `${name} cập bến đầu tiên!` : `${PLACES[i]}: ${name}!`,
      })),
    ]

    const cues: Cue[] = [
      { at: 0.1, sound: 'quack' },
      ...hurdles.filter(({ swimmer }) => swimmer >= 0).map(({ at, rock }): Cue => ({ at, sound: rock ? 'bump' : 'quack' })),
      { at: boost, sound: 'quack' },
      ...winners.map((_, i) => ({ at: first + i * GAP, shake: 0.7, flash: 0.5 })),
    ]

    return {
      seconds: length,
      beats,
      cues,
      draw(view, time) {
        // Only with reduced motion a picture is wanted for exactly the time of a text, and stands still then.
        drawRace(view, players, { race, swimmerOf, still: beats.some(({ at }) => at === time) }, time)
      },
    }
  },
}

/** Where a duck is in the picture at a moment. */
interface Knot {
  at: number
  place: number
}

/** A rock or a whirlpool, and the swimmer it holds from `at` on, or -1. */
interface Hurdle {
  at: number
  rock: boolean
  swimmer: number
  /** Where it is at the time 0, in the picture. */
  place: number
  /** Its lane from 0 to 1, if it holds nobody. */
  lane: number
}

export interface Race {
  picks: number
  /** Times of the first and the last finish. */
  first: number
  last: number
  /** When the ducks that come from behind are fastest, and the one that comes from furthest behind. */
  boost: number
  back: number
  /** For each swimmer its way, from its first knot on. Swimmer i of the first `picks` finishes as number i + 1. */
  ways: Knot[][]
  hurdles: Hurdle[]
}

const between = (low: number, high: number) => low + Math.random() * (high - low)

/**
 * A race of swimmers without names. Up to the last sprint all ways come from the same dice, whoever will
 * finish; only the one that is to come from far behind falls back before it.
 */
export function planRace(count: number, picks: number, seconds: number): Race {
  // At 8 seconds there is too little time for a second and a third finish.
  const length = Math.max(seconds, 7 + picks)
  const last = length - REST - ARRIVAL
  const first = last - (picks - 1) * GAP
  const sprint = first - SPRINT

  const ways = Array.from({ length: count }, () => {
    const way: Knot[] = []
    for (let at = between(1.1, 1.5); at < sprint - 0.9; at += between(1.1, 1.7)) way.push({ at, place: between(0.06, 0.62) })
    way.push({ at: sprint + between(-0.2, 0.2), place: between(0.06, 0.6) })
    return way
  })

  // Hurdles, one after the other, each for any duck that has not been held for a while.
  const hurdles: Hurdle[] = []
  const free = new Float64Array(count)
  const step = count > MAX_NAMES ? 0.4 : 0.9
  for (let at = Math.max(first * 0.28, 1.9), i = 0; at < sprint - HELD - 0.1; at += step, i++) {
    const able = ways.map((_, j) => j).filter((j) => free[j]! <= at)
    const swimmer = able.length > 0 ? able[Math.floor(Math.random() * able.length)]! : -1
    hurdles.push({ at, rock: i % 2 === 0, swimmer, place: between(0.6, 0.8), lane: Math.random() })
    if (swimmer < 0) continue
    free[swimmer] = at + 2.6
    const place = between(0.36, 0.62)
    ways[swimmer] = [
      ...ways[swimmer]!.filter((knot) => knot.at < at - 0.8),
      { at, place }, { at: at + HELD, place: place - FALL * HELD },
      ...ways[swimmer]!.filter((knot) => knot.at > at + HELD + 0.7 || knot.at > sprint - 0.3),
    ]
  }

  // The last sprint. Those who fight for the finish come together, in any order, and the one of them that is
  // furthest back comes from far behind.
  const fighting = ways.slice(0, picks + RIVALS).map((way) => way.at(-1)!)
  const back = fighting.reduce((a, b) => (b.place < a.place ? b : a))
  back.at = sprint
  back.place = Math.min(back.place, 0.28)
  for (const way of ways) {
    // Nobody swims backwards.
    for (let i = way.length - 2; i >= 0; i--) {
      way[i]!.place = Math.min(way[i]!.place, way[i + 1]!.place + FALL * (way[i + 1]!.at - way[i]!.at))
    }
    way[0]!.place = Math.max(way[0]!.place, FRONT - FALL * (way[0]!.at - 0.3))
  }
  ways.forEach((way, i) => {
    const fights = i < picks + RIVALS
    const { at, place } = way.at(-1)!
    const wanted = fights ? between(0.52, 0.62) : Math.min(between(0.1, 0.5), place + 0.22)
    const now = Math.max(wanted, place - FALL * (first - CLOSE - at))
    way.push({ at: first - CLOSE, place: now })
    if (i < picks) way.push({ at: first + i * GAP, place: LINE })
    else way.push({ at: last, place: fights ? between(0.65, 0.71) : Math.min(now + between(0.03, 0.1), 0.66) })
  })
  for (const hurdle of hurdles) {
    if (hurdle.swimmer >= 0) hurdle.place = placeAt(ways[hurdle.swimmer]!, 0, hurdle.at)
    hurdle.place += flowAt({ first, last }, hurdle.at)
  }
  // One that holds nobody must not be in the way of the others.
  const holding = hurdles.filter(({ swimmer }) => swimmer >= 0)
  return {
    picks, first, last, boost: sprint + (SPRINT - CLOSE) / 2, back: fighting.indexOf(back), ways,
    hurdles: hurdles.filter((one) => one.swimmer >= 0 || holding.every(({ place }) => Math.abs(place - one.place) > 0.22)),
  }
}

/** Place of a duck in the picture that began at `start`. */
export function placeAt(way: Knot[], start: number, time: number) {
  let from = { at: 0, place: start }
  for (const knot of way) {
    if (time < knot.at) return from.place + (knot.place - from.place) * smooth((time - from.at) / (knot.at - from.at))
    from = knot
  }
  return from.place
}

/** How far the picture has moved along the river. After the last finish it goes on beyond the line. */
export function flowAt({ first, last }: Pick<Race, 'first' | 'last'>, time: number) {
  const from = first - BRAKE
  const braked = Math.min(Math.max(time - from, 0), BRAKE)
  const started = time < START ? (time * time) / (2 * START) : Math.min(time, from) - START / 2
  return FLOW * (started + braked - (braked * braked) / (2 * BRAKE)) + 1.1 * smooth((time - last) / ARRIVAL)
}

interface Turn {
  race: Race
  /** For each student the swimmer in the race. */
  swimmerOf: number[]
  still: boolean
}

/** A duck as it is drawn: the middle of its body, its length, how it is turned. */
interface Duck {
  player: Player
  x: number
  y: number
  size: number
  angle: number
  /** 1 when it looks to the right, -1 to the left, and between them while it turns around. */
  turn: number
  /** Strength of the flame behind it, from 0 to 1. */
  flame: number
  /** How far it moves over the screen in a second. */
  speed: number
}

/** The duck size at which the ducks of the first picture lie beside each other in few columns. */
function sizeFor(count: number, wide: number, high: number) {
  let size = Math.min(high * 0.3, wide * 0.17, Math.sqrt((wide * high * 0.22) / count))
  const columns = () => Math.max(Math.ceil((0.8 * size * count) / high), 1)
  while (columns() * size * 1.1 > wide * FRONT && size > 1) size *= 0.97
  return { size, columns: columns() }
}

function drawRace(view: View, players: Player[], turn: Turn | null, time: number) {
  const { ctx, width, height, color, textScale } = view
  const race = turn?.race
  const count = players.length

  // The upper bank with the list of the first three: beside each other, or below each other on narrow screens.
  const narrow = width < 560 && height > width
  const label = Math.min(textScale, 1.25)
  const bank = narrow ? Math.min(height * 0.2, 84 * label) : Math.min(Math.max(height * 0.13, 30), 110, height * 0.25) * label
  const shore = Math.min(Math.max(height * 0.03, 6), height * 0.1)
  const river = height - bank - shore

  const { size, columns } = sizeFor(count, width, river)
  const pad = size + 6
  const wide = Math.max(width - pad, 1)
  const toX = (place: number) => pad + place * wide
  const flow = race ? flowAt(race, time) : 0
  /** Of something that lies on the river. */
  const onRiver = (place: number) => toX(place - flow)

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  // Everything reaches beyond the edges, because the picture can shake.
  ctx.fillStyle = color('water')
  ctx.fillRect(-30, bank, width + 60, river + shore + 30)
  drawWater(view, bank, river, wide, flow, onRiver)

  // The start, which sinks when the race begins, and the finish.
  if (time < START) drawLine(view, onRiver(0.48), bank, river, size, 1 - smooth(time / START), '')
  const finish = race ? onRiver(LINE + flowAt(race, race.first)) : Infinity
  if (finish < width + size) drawLine(view, finish, bank, river, size, 1, time < race!.first ? 'ĐÍCH' : '')

  const laneY = (lane: number) => bank + size * 0.42 + lane * (river - size * 0.72)
  const hurdles = (race?.hurdles ?? []).flatMap((hurdle) => {
    const { at, place, swimmer, rock } = hurdle
    // It comes up from below shortly before a duck gets there.
    const grown = smooth((time - at + 1.3) / 0.7)
    const lane = swimmer < 0 ? hurdle.lane : (turn!.swimmerOf.indexOf(swimmer) + 0.5) / count
    const radius = Math.max(size * 0.45, 12)
    // The beak meets the rock; into a whirlpool the duck swims with its whole body.
    const x = onRiver(place) + (rock ? radius * 0.8 : -size * 0.2)
    return grown > 0 && x > -2 * size && x < width + 2 * size ? [{ ...hurdle, x, y: laneY(lane), radius, grown }] : []
  })
  for (const { rock, x, y, radius, grown } of hurdles) (rock ? drawRock : drawWhirlpool)(view, x, y, radius * grown, time)

  const placeOf = (i: number, when: number) => {
    // The columns are as far apart on every screen as the ducks are long.
    const start = FRONT - ((i % columns) * size * 1.1) / wide - (columns === 1 ? 0.25 : 0)
    if (!race) return start
    return placeAt(race.ways[turn!.swimmerOf[i]!]!, start, when) - flowAt(race, when) + flowAt(race, Math.min(when, race.last))
  }
  const ducks = players.map((player, i): Duck => {
    const swimmer = turn?.swimmerOf[i] ?? -1
    const x = toX(placeOf(i, time)) - size / 2
    const lane = laneY((i + 0.5) / count)
    let y = lane
    let angle = Math.sin(time * 4 + i * 2.4) * 0.05
    let turned = 1
    for (const hurdle of hurdles) {
      const own = hurdle.swimmer === swimmer
      const since = time - hurdle.at
      if (own && since > 0 && !hurdle.rock) turned = Math.cos(4 * Math.PI * smooth(since / HELD))
      if (own && since > 0 && hurdle.rock) angle -= Math.sin(since * 14) * 0.35 * Math.max(1 - since / 0.7, 0)
      // All others swim around it, and so does the one that has hit a rock.
      if (own && !hurdle.rock) continue
      const apart = (x - hurdle.x) / (size * 1.5)
      const room = hurdle.radius + size * 0.3
      if (Math.abs(apart) >= 1 || Math.abs(lane - hurdle.y) >= room) continue
      // On the nearer side, unless the bank is there.
      const side = lane > hurdle.y ? 1 : -1
      let past = hurdle.y + side * room
      if (past < laneY(0) || past > laneY(1)) past = hurdle.y - side * room
      y += (past - lane) * (1 - apart * apart) ** 2 * hurdle.grown * (own ? smooth((since - 0.25) / 0.5) : 1)
    }
    y = Math.min(Math.max(y, laneY(0)), laneY(1)) + Math.sin(time * 5 + i * 1.7) * size * 0.025
    const pace = (placeOf(i, time + 0.05) - placeOf(i, Math.max(time - 0.05, 0))) / 0.1
    const flame = race && time > race.boost - 0.7 ? smooth((pace - 0.1) / 0.15) : 0
    return { player, x, y, size, angle, turn: turned, flame, speed: Math.abs(pace) * wide }
  })

  const home = race ? Math.min(Math.max(Math.floor((time - race.first) / GAP + 1 + 1e-6), 0), race.picks) : 0
  const swimming = ducks.filter((_, i) => !turn || turn.swimmerOf[i]! >= home)
  if (time > 0) for (const duck of swimming) drawWake(view, duck, time)
  for (const duck of swimming) drawDuck(view, duck)
  if (count <= MAX_NAMES) {
    // Above the back, up to the neck.
    const text = size * 0.2 * label
    ctx.fillStyle = color('on-board')
    ctx.textAlign = 'right'
    for (const { player, x, y, speed } of swimming) {
      const letters = turn?.still ? 0 : speed / (text * 0.6)
      ctx.globalAlpha = 1 - (1 - FAINT) * smooth((letters - CALM) / (FAST - CALM))
      const end = x + size * 0.04
      if (end <= 0) continue // out of the picture
      fitText(ctx, player.name.split(' ').at(-1)!, end, y - size * 0.24, text, Math.min(end, size * NAME_WIDTH))
    }
    ctx.globalAlpha = 1
    ctx.textAlign = 'center'
  }
  drawCry()

  // The banks. The upper one covers what comes too close to it.
  ctx.fillStyle = color('board')
  ctx.fillRect(-30, -30, width + 60, bank + 30)
  ctx.fillRect(-30, height - shore, width + 60, shore + 30)
  ctx.fillStyle = color('board-frame')
  ctx.fillRect(-30, bank - 3, width + 60, 4)
  ctx.fillRect(-30, height - shore - 1, width + 60, 4)
  drawFirst()
  if (home > 0) drawHome()
  ctx.restore()

  function drawCry() {
    const boosted = race && { at: race.boost, swimmer: race.back, text: 'Vọt lên nào!' }
    const held = race?.hurdles.map((one) => ({ ...one, text: one.rock ? 'Cốp! Ui da!' : 'Chóng mặt quá!' })) ?? []
    const cry = [...held, boosted].filter((one) => one && one.swimmer >= 0 && one.at <= time && time < one.at + 0.8).at(-1)
    if (!cry) return
    // It stands still where the duck is after half of that time, because letters that move fast would flash.
    const i = turn!.swimmerOf.indexOf(cry.swimmer)
    const [duckX, duckY] = [toX(placeOf(i, cry.at + 0.4)) - size / 2, laneY((i + 0.5) / count)]
    const line = Math.max(Math.min(size * 0.22, 28), Math.min(width, height) * 0.036, 14) * label
    ctx.font = font(line)
    const long = ctx.measureText(cry.text).width + line
    const x = Math.min(Math.max(duckX - long / 2, 4), width - long - 4)
    const y = Math.max(duckY - size * 0.5 - line * 1.5, bank + 2)
    ctx.fillStyle = color('message')
    ctx.beginPath()
    ctx.roundRect(x, y, long, line * 1.5, line * 0.5)
    ctx.fill()
    ctx.fillStyle = color('on-message')
    ctx.fillText(cry.text, x + long / 2, y + line * 0.8)
  }

  /** The list of the first three. */
  function drawFirst() {
    const rows = Math.min(3, count)
    const line = narrow ? bank / 3.3 : bank * 0.86
    const title = narrow ? 0 : Math.min(width * 0.16, line * 3)
    ctx.fillStyle = color('on-board')
    ctx.textAlign = 'left'
    if (title > 0) fitText(ctx, 'Dẫn đầu', 10, bank / 2, line * 0.42, title - 14)
    if (!race || time < ORDER_PAUSE) return
    const when = Math.floor(time / ORDER_PAUSE + 1e-6) * ORDER_PAUSE
    // Between two orders the list stands still, but whoever has finished is there at once.
    const rank = (i: number) => (turn!.swimmerOf[i]! < home ? 9 - turn!.swimmerOf[i]! : placeOf(i, when))
    const order = players.map((_, i) => i).sort((a, b) => rank(b) - rank(a)).slice(0, rows)
    const room = narrow ? width : (width - title - 8) / 3
    order.forEach((i, row) => {
      const [x, y] = narrow ? [8, bank * 0.03 + line * (row + 0.5)] : [title + 8 + room * row, bank / 2]
      const text = Math.min(line * 0.55, room * 0.12)
      ctx.textAlign = 'left'
      ctx.fillStyle = color('on-board')
      ctx.font = font(text)
      ctx.fillText(`${row + 1}.`, x, y)
      drawBadge(view, players[i]!, x + text * 2, y, text * 0.85)
      ctx.textAlign = 'left'
      ctx.fillStyle = color('on-board')
      fitText(ctx, players[i]!.shortName, x + text * 3.2, y, text, room - text * 3.6)
    })
    ctx.textAlign = 'center'
  }

  /** Those who have finished swim to the front, become large and show their names. */
  function drawHome() {
    const { picks, first } = race!
    const row = river / picks
    const large = Math.min(row * 0.86, width * 0.25)
    // As long as others fight for the next place, which happens on the right, the names leave it free.
    // The signs become wide at once, because names that grow would flash.
    const reach = width * (time < race!.last + ARRIVAL ? 0.5 : 0.97)
    // From the last to the first, so that a duck on its way passes behind the names that are there.
    for (let place = home - 1; place >= 0; place--) {
      const i = turn!.swimmerOf.indexOf(place)
      const share = smooth((time - first - place * GAP) / ARRIVAL)
      const [endX, endY] = [large * 0.62 + width * 0.02, bank + row * (place + 0.5)]
      if (share === 1) {
        const [left, high] = [endX, Math.min(large * 0.8, row * 0.8)]
        const wide = reach - left
        ctx.fillStyle = color('board')
        ctx.strokeStyle = color('board-frame')
        ctx.lineWidth = Math.max(high * 0.04, 2)
        ctx.beginPath()
        ctx.roundRect(left, endY - high / 2, wide, high, high * 0.2)
        ctx.fill()
        ctx.stroke()
        ctx.textAlign = 'left'
        ctx.fillStyle = color('on-board')
        fitText(ctx, players[i]!.shortName, left + large * 0.62, endY, high * 0.55, wide - large * 0.62 - high * 0.2)
        ctx.textAlign = 'center'
      }
      const duck = ducks[i]!
      const fromX = toX(LINE) - size / 2
      drawDuck(view, {
        ...duck, x: fromX + (endX - fromX) * share, y: duck.y + (endY - duck.y) * share, size: size + (large - size) * share,
      })
    }
  }
}

/** Lines of waves and leaves of water lilies. They lie on the river and show how fast the picture moves. */
function drawWater({ ctx, width, color }: View, top: number, high: number, wide: number, flow: number, onRiver: (place: number) => number) {
  ctx.strokeStyle = color('on-board')
  ctx.globalAlpha = 0.13
  ctx.lineWidth = Math.max(high * 0.005, 1.5)
  const wave = wide * 0.11
  for (let row = 0; row < 7; row++) {
    const y = top + high * ((row + 0.6) / 7)
    const from = onRiver(0) + row * wave * 0.37
    ctx.beginPath()
    for (let i = Math.floor((-30 - from) / wave); from + i * wave < width + 30; i++) {
      ctx.moveTo(from + i * wave, y)
      ctx.quadraticCurveTo(from + (i + 0.3) * wave, y - high * 0.016, from + (i + 0.6) * wave, y)
    }
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  ctx.fillStyle = color('board')
  const leaf = high * 0.035
  for (let i = Math.floor((flow - 0.4) / 0.17); i * 0.17 < flow + 1.2; i++) {
    const [x, y] = [onRiver(i * 0.17), top + high * (0.04 + 0.92 * ((((i * 0.618) % 1) + 1) % 1))]
    ctx.beginPath()
    ctx.ellipse(x, y, leaf * 1.7, leaf, 0, 0.35, 2 * Math.PI)
    ctx.lineTo(x, y)
    ctx.fill()
  }
}

/** A line of buoys across the river, with or without a name. */
function drawLine(view: View, x: number, top: number, high: number, size: number, strength: number, name: string) {
  const { ctx, color } = view
  const radius = Math.max(size * 0.11, 4)
  ctx.globalAlpha = strength
  ctx.fillStyle = color('on-board')
  ctx.fillRect(x - 1, top, 2, high)
  const buoys = Math.max(Math.round(high / (radius * 4)), 3)
  for (let i = 0; i <= buoys; i++) {
    ctx.beginPath()
    ctx.arc(x, top + (high * i) / buoys, radius, 0, 2 * Math.PI)
    ctx.fillStyle = color(i % 2 ? 'bumper' : 'board-frame')
    ctx.fill()
  }
  if (name) {
    const line = Math.max(high * 0.07, 14)
    ctx.font = font(line)
    ctx.fillStyle = color('bumper')
    ctx.beginPath()
    ctx.roundRect(x - line * 1.7, top + 4, line * 3.4, line * 1.4, line * 0.3)
    ctx.fill()
    ctx.fillStyle = color('on-student')
    ctx.fillText(name, x, top + 4 + line * 0.75)
  }
  ctx.globalAlpha = 1
}

function drawRock({ ctx, color }: View, x: number, y: number, radius: number) {
  ctx.fillStyle = color('on-board')
  ctx.globalAlpha = 0.25
  ctx.beginPath()
  ctx.ellipse(x, y + radius * 0.35, radius * 1.25, radius * 0.6, 0, 0, 2 * Math.PI)
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.fillStyle = color('rock')
  ctx.beginPath()
  ;[[-1, 0.4], [-0.75, -0.35], [-0.2, -0.85], [0.35, -0.6], [0.8, -0.2], [1, 0.4], [0.3, 0.65], [-0.5, 0.62]].forEach(([dx, dy], i) =>
    ctx[i ? 'lineTo' : 'moveTo'](x + dx! * radius, y + dy! * radius),
  )
  ctx.closePath()
  ctx.fill()
}

function drawWhirlpool({ ctx, color }: View, x: number, y: number, radius: number, time: number) {
  ctx.strokeStyle = color('on-board')
  ctx.lineWidth = Math.max(radius * 0.12, 1.5)
  // Three pale arms on a pale disc: bright ones on the dark water flash while they turn.
  ctx.fillStyle = color('on-board')
  ctx.globalAlpha = 0.14
  ctx.beginPath()
  ctx.ellipse(x, y, radius * 1.35, radius, 0, 0, 2 * Math.PI)
  ctx.fill()
  ctx.globalAlpha = 0.27
  for (let arm = 0; arm < 3; arm++) {
    ctx.beginPath()
    for (let i = 0; i <= 12; i++) {
      const [angle, far] = [arm * 2.094 + i * 0.3 - time * 3, radius * (0.15 + i * 0.1)]
      ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(angle) * far, y + Math.sin(angle) * far * 0.75)
    }
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}

/** Two waves behind the duck, and the blue flame of a sprint. */
function drawWake({ ctx, color }: View, { x, y, size, flame }: Duck, time: number) {
  ctx.strokeStyle = color('on-board')
  ctx.globalAlpha = 0.3
  ctx.lineWidth = Math.max(size * 0.03, 1)
  ctx.beginPath()
  const long = Math.min(time / START, 1) * size * 0.35
  for (const side of [0.1, 0.32]) {
    ctx.moveTo(x - size * 0.4, y + size * side)
    ctx.lineTo(x - size * 0.4 - long, y + size * (side * 1.4 - 0.05))
  }
  ctx.stroke()
  ctx.globalAlpha = 1
  if (flame === 0) return
  for (const [name, share] of [['boost', 1], ['on-student', 0.45]] as const) {
    const [tail, thick] = [size * 0.95 * share * flame, size * 0.2 * share]
    ctx.fillStyle = color(name)
    ctx.beginPath()
    ctx.moveTo(x - size * 0.36, y - thick)
    ctx.quadraticCurveTo(x - size * 0.5 - tail * 0.4, y - thick, x - size * 0.4 - tail, y + size * 0.04)
    ctx.quadraticCurveTo(x - size * 0.5 - tail * 0.4, y + thick * 1.3, x - size * 0.36, y + thick * 1.2)
    ctx.fill()
  }
}

/** Swims to the right. `size` is its length from the tail to the beak. */
function drawDuck(view: View, { player, x, y, size, angle, turn }: Duck) {
  const { ctx, color } = view
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.save()
  ctx.scale(size * turn, size)
  ctx.strokeStyle = color('water')
  ctx.lineWidth = 0.05
  const part = (name: string, path: () => void) => {
    ctx.beginPath()
    path()
    ctx.closePath()
    ctx.fillStyle = color(name)
    ctx.stroke()
    ctx.fill()
  }
  part('beak', () => {
    ctx.moveTo(0.33, -0.3)
    ctx.quadraticCurveTo(0.42, -0.27, 0.5, -0.2)
    ctx.quadraticCurveTo(0.42, -0.13, 0.33, -0.14)
  })
  // Body with tail, neck and head in one line.
  part(player.color, () => {
    ctx.moveTo(-0.5, -0.16)
    ctx.quadraticCurveTo(-0.3, -0.1, -0.12, -0.12)
    ctx.quadraticCurveTo(0.06, -0.12, 0.07, -0.2)
    ctx.bezierCurveTo(0.03, -0.44, 0.4, -0.46, 0.37, -0.2)
    ctx.quadraticCurveTo(0.35, -0.1, 0.4, 0.02)
    ctx.bezierCurveTo(0.44, 0.28, 0.2, 0.34, -0.05, 0.34)
    ctx.bezierCurveTo(-0.35, 0.34, -0.48, 0.12, -0.5, -0.16)
  })
  ctx.fillStyle = color('on-student')
  ctx.beginPath()
  ctx.arc(0.25, -0.26, 0.05, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = color('ink')
  ctx.beginPath()
  ctx.arc(0.265, -0.26, 0.027, 0, 2 * Math.PI)
  ctx.fill()
  ctx.restore()
  ctx.font = font(size * 0.36, 800)
  ctx.fillStyle = color('on-student')
  view.fillText(String(player.number), -size * 0.04 * turn, size * 0.11)
  ctx.restore()
}

/** The number of a student in the color of the student. */
function drawBadge({ ctx, color }: View, player: Player, x: number, y: number, radius: number) {
  ctx.fillStyle = color(player.color)
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, 2 * Math.PI)
  ctx.fill()
  ctx.textAlign = 'center'
  ctx.font = font(radius * 1.1, 800)
  ctx.fillStyle = color('on-student')
  ctx.fillText(String(player.number), x, y + radius * 0.05)
}
