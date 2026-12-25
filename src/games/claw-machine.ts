import type { Beat, Cue, Game, Player, View } from '../games'
import { ClawIcon } from '../icons'
import { drawSign, fitText, font, shuffled, smooth } from './tools'

// Times are in seconds of the turn.

/** Seconds from the last sign to the end of the turn. */
const REST = 1.2
/** Seconds of a ball from the claw back to its place. */
const FALL = 0.45
/** Seconds in which the balls fall into the chute, and then the machine disappears while the first ball comes out. */
const INTO_CHUTE = 0.3
const LEAVE = 0.35
/** Up to this many students there is room for names on the balls. */
const MAX_NAMES = 12
/** More balls in the claw would be too small. */
const MAX_ARMS = 7

/** What balls say that roll back. Each line fits everybody and is given out by chance. */
export const LINES = [
  'Về với cả lớp thôi!',
  'Hẹn gặp lại cua nhé!',
  'Hạ cánh êm ru!',
  'Lăn một vòng cho vui!',
  'Cảm ơn cua đã cho đi dạo!',
  'Trên cao nhìn đẹp ghê!',
]

export const clawMachine: Game = {
  id: 'claw-machine',
  title: 'Cua máy gắp bóng',
  tag: 'Tới vạch là rơi',
  description:
    'Chú cua máy gắp vài quả bóng của cả lớp. Lực kẹp tụt tới vạch nào thì rơi một quả ở vạch đó, bóng còn lại của ai thì mời em đó.',
  Icon: ClawIcon,

  prepare(players, winners, seconds) {
    if (winners.length === 0) {
      return {
        seconds,
        beats: [{ at: 0, text: 'Cả lớp đã ở trong máy gắp.' }],
        draw: (view) => drawMachine(view, players, null, 0),
      }
    }
    const wanted = seconds > 8 ? 3 + Math.floor(Math.random() * 3) : 2
    const drops = Math.min(wanted, MAX_ARMS - winners.length, players.length - winners.length)
    // Chance decides who comes along, and in which order they fall.
    const fallen = shuffled(players.filter((one) => !winners.includes(one))).slice(0, drops)
    // In the order of the list, not of the result.
    const held = players.filter((one) => winners.includes(one) || fallen.includes(one))
    const plan = planGrip(held.length, drops, seconds)
    const { times, falls } = plan
    const lines = shuffled(LINES)
    const opened = winners.map((_, i) => times.clear + ((times.signs - times.clear) * (i + 1)) / winners.length)

    const names = winners.map(({ name, shortName }) => (winners.length === 1 ? name : shortName))
    const beats: Beat[] = [
      { at: 0, text: 'Cua máy đang ngắm bóng…' },
      {
        at: times.lifted,
        text: `${held.length} quả bóng đã lên! ${drops > 0 ? 'Cứ tới một vạch là rơi một quả.' : 'Lực kẹp đang tụt dần…'}`,
      },
    ]
    if (drops > 1) beats.push({ at: falls.at(-2)! + FALL, text: 'Chỉ còn một vạch nữa! Quả nào sẽ rơi?', urgent: true })
    beats.push(
      { at: times.go, text: `Cua giữ được ${winners.length > 1 ? `${winners.length} quả` : 'rồi'}! Mang ra cửa nào!` },
      { at: times.signs, text: `Mở bóng ra: mời ${new Intl.ListFormat('vi').format(names)}!` },
    )

    const cues: Cue[] = [
      { at: times.grab, sound: 'tick' },
      ...falls.flatMap((at, i): Cue[] => [
        { at, sound: 'tick' },
        { at: at + FALL, sound: 'bump', ...(i === drops - 1 && { shake: 0.4 }) },
      ]),
      { at: times.release, sound: 'tick' },
      ...opened.map((at, i): Cue => ({ at, sound: 'bump', ...(i === winners.length - 1 && { shake: 0.6, flash: 0.4 }) })),
    ]

    return {
      seconds: times.signs + REST,
      beats,
      cues: cues.sort((a, b) => a.at - b.at),
      draw: (view, time) => drawMachine(view, players, { plan, held, fallen, winners, opened, lines }, time),
    }
  },
}

/** `grab` the balls are taken, at `lifted` the grip begins to fall, at `go` the claw leaves for the chute, at `release` it opens there, at `clear` the balls are in the chute and the machine begins to disappear. */
interface Times {
  grab: number
  lifted: number
  go: number
  release: number
  clear: number
  signs: number
}

export interface Plan {
  times: Times
  /** When a ball falls, and the whole percentage that the grip reaches at this moment. */
  falls: number[]
  marks: number[]
  /** For each part of the way down how far the grip slips at once, from 0 to 1. */
  slips: number[]
  /** Where each ball is in its swing. */
  swings: number[]
}

/**
 * How the grip goes down, without looking at who is drawn or who falls. It reaches each mark exactly when a ball
 * falls, and 0 exactly when the claw opens above the chute.
 */
export function planGrip(arms: number, drops: number, seconds: number): Plan {
  const signs = seconds - REST
  const release = signs - 0.9 - 0.06 * seconds
  const go = release - 0.3 - 0.065 * seconds
  const times: Times = { grab: signs * 0.17, lifted: signs * 0.3, go, release, clear: release + INTO_CHUTE, signs }
  const [gap, step] = [(go - FALL - times.lifted) / drops, 100 / (drops + 1)]
  const around = (width: number) => (Math.random() - 0.5) * width
  return {
    times,
    falls: Array.from({ length: drops }, (_, i) => times.lifted + gap * (i + 1 + (i < drops - 1 ? around(0.3) : 0))),
    marks: Array.from({ length: drops }, (_, i) => Math.round(100 - step * (i + 1 + around(0.5)))),
    slips: Array.from({ length: drops + 1 }, () => 0.5 + Math.random() * 0.3),
    swings: Array.from({ length: arms }, () => Math.random() * 2 * Math.PI),
  }
}

/** From 100 to 0. It only goes down, in jerks. */
export function gripAt({ times, falls, marks, slips }: Plan, time: number) {
  const part = falls.filter((at) => at <= time).length
  const [from, to] = [falls[part - 1] ?? times.lifted, falls[part] ?? times.release]
  const [high, low] = [marks[part - 1] ?? 100, marks[part] ?? 0]
  const share = Math.min(Math.max((time - from) / (to - from), 0), 1)
  const jerks = Math.max(Math.round((to - from) / 1.4), 1)
  const [done, rest] = [Math.floor(share * jerks), (share * jerks) % 1]
  const slip = slips[part]!
  return high + ((low - high) * (done + slip * smooth(rest / 0.35) + (1 - slip) * rest ** 6)) / jerks
}

interface Turn {
  plan: Plan
  /** In the claw, in the order of the list. */
  held: Player[]
  /** Those who roll back, in this order. */
  fallen: Player[]
  winners: Player[]
  /** When the ball of each winner opens. */
  opened: number[]
  lines: string[]
}

const mix = (a: number, b: number, share: number) => a + (b - a) * share

function drawMachine(view: View, players: Player[], turn: Turn | null, time: number) {
  const { ctx, width, height, color, textScale } = view
  const label = Math.min(textScale, 1.25)
  const times = turn?.plan.times
  /** 1 while the machine is there. */
  const machine = times ? 1 - smooth((time - times.clear) / LEAVE) : 1

  const panel = Math.min(height * 0.13, width * 0.16)
  const chute = Math.min(width * 0.15, height * 0.3)
  const floor = height * 0.985
  const heapTop = height * 0.57
  const heap = heapPlaces(players.length, width - chute, floor - heapTop - height * 0.01)
  const placeOf = (player: Player) => {
    const [x, y] = heap.places[players.indexOf(player)]!
    return { x: chute + x, y: floor - y }
  }
  const named = players.length <= MAX_NAMES
  const body = Math.min(height * 0.05, width * 0.06)
  const home = { x: chute + (width - chute) / 2, y: panel + body * 1.5 }

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  // Beyond the edges, because the picture can shake.
  ctx.fillStyle = color('ink')
  ctx.fillRect(-30, -30, width + 60, height + 60)
  if (machine > 0) {
    ctx.globalAlpha = machine
    drawWall()
    drawPanel()
    // The balls that are on their way are drawn later, in front of the others.
    const away = turn && time >= times!.grab
      ? turn.held.filter((one) => time < (turn.plan.falls[turn.fallen.indexOf(one)] ?? Infinity) + FALL) : []
    for (const player of players) {
      const { x, y } = placeOf(player)
      if (!away.includes(player)) drawBall(view, player, x, y, heap.size, named)
    }
    if (turn) drawClaw(turn)
    else drawHome()
    drawChute()
    if (turn) drawLine(turn)
    ctx.globalAlpha = 1
  }
  if (turn && time > times!.clear) drawOpening(turn)
  ctx.restore()

  /** Stripes behind the balls. They reach beyond the edges, too. */
  function drawWall() {
    ctx.globalAlpha = machine * 0.35
    ctx.fillStyle = color('water')
    const stripe = (width + 60) / 13
    for (let i = 0; i < 13; i += 2) ctx.fillRect(stripe * i - 30, -30, stripe, height + 60)
    ctx.globalAlpha = machine
  }

  /** The grip as a number and a bar, with a mark for each ball that will fall. */
  function drawPanel() {
    ctx.fillStyle = color('water')
    ctx.fillRect(-30, -30, width + 60, panel + 30)
    ctx.fillStyle = color('beak')
    for (let i = 0; i < 24; i++) {
      ctx.beginPath()
      ctx.arc((width * (i + 0.5)) / 24, panel, panel * 0.05, 0, 2 * Math.PI)
      ctx.fill()
    }
    const grip = turn ? gripAt(turn.plan, time) : 100
    const [left, wide, high] = [width * 0.4, width * 0.57, panel * 0.34]
    const top = panel * 0.47 - high / 2
    ctx.fillStyle = color('on-board')
    ctx.textAlign = 'left'
    // One size for the whole turn, that of the longest text.
    ctx.font = font(100)
    ctx.font = font(Math.min(panel * 0.5 * label, (width * 36) / ctx.measureText('Lực kẹp 100%').width))
    // Rounded up, so that a mark is not shown before it is reached.
    ctx.fillText(`Lực kẹp ${Math.ceil(grip)}%`, width * 0.025, panel * 0.47)
    ctx.textAlign = 'center'
    ctx.fillStyle = color('ink')
    ctx.fillRect(left, top, wide, high)
    ctx.fillStyle = color('student-4')
    ctx.fillRect(left, top, (wide * grip) / 100, high)
    if (!turn || time < times!.lifted) return
    const thick = Math.max(panel * 0.08, 3)
    turn.plan.marks.forEach((mark, i) => {
      ctx.fillStyle = color(time < turn.plan.falls[i]! ? 'beak' : 'rock')
      ctx.fillRect(left + (wide * mark) / 100 - thick / 2, top - panel * 0.12, thick, high + panel * 0.24)
    })
  }

  function drawHome() {
    drawHand(view, home.x, home.y + body * 1.3, body * 0.6, 0)
    drawCrab(view, home.x, home.y, body)
  }

  function drawClaw({ plan, held, fallen, winners }: Turn) {
    if (time === 0) return drawHome()
    const { grab, lifted, go, release } = plan.times
    const spacing = (width - chute) / held.length
    const zone = home.y + body
    /** The balls hang at one, two or three heights, whichever gives the largest names: by the height or by the width. */
    const lettersAt = (levels: number) => Math.min(((heapTop - zone) / levels) * 0.18, (spacing * levels) / 8)
    const levels = [1, 2, 3].slice(0, held.length).reduce((a, b) => (lettersAt(b) > lettersAt(a) ? b : a))
    const level = (heapTop - zone) / levels
    const size = Math.min(level * 0.28, spacing * levels * 0.36, chute * 0.42)
    const letters = Math.min(level * 0.18, height * 0.06) * label

    const out = smooth(time / (grab * 0.5))
    // The hands wait at the balls before they lift them, so that hand and ball do not pass a place within a second.
    const down = time < grab ? smooth((time / grab - 0.2) / 0.55) : 1 - smooth((time - grab) / (lifted - grab))
    const away = smooth((time - go) / (release - go))
    const crab = { x: mix(home.x, Math.max(chute / 2, body * 1.6), away), y: home.y }

    // From left to right as the balls lie, so that the arms do not cross.
    const sorted = held.map((player, i) => ({ player, swing: plan.swings[i]!, place: placeOf(player) })).sort((a, b) => a.place.x - b.place.x)
    const together = sorted.filter(({ player }) => winners.includes(player))
    const hands = sorted.map((one, arm) => {
      const fall = plan.falls[fallen.indexOf(one.player)] ?? Infinity
      // An empty hand stays where it was when its ball fell.
      const moment = Math.min(time, fall)
      const x = chute + spacing * (arm + 0.5 + Math.sin(moment * 1.7 + one.swing) * 0.04)
      const y = zone + level * ((arm % levels) + 0.33) + size * 0.3 * (1 - gripAt(plan, moment) / 100)
      const hand = { ...one, fall, x: mix(mix(home.x, x, out), one.place.x, down), y: mix(mix(home.y, y, out), one.place.y, down) }
      if (fall < Infinity) return hand
      const beside = (together.indexOf(one) - (together.length - 1) / 2) * (chute / 2 - size)
      return { ...hand, x: mix(hand.x, chute / 2 + beside, away), y: mix(hand.y, zone + size * 1.6, away) }
    })

    const loose = 1 - gripAt(plan, time) / 100
    /** The radius of a ball in the claw: as in the heap when it is taken, then larger. */
    const radius = mix(size, heap.size, down)
    for (const { x, y, fall } of hands) {
      const back = smooth((time - fall) / 0.4)
      if (back === 1) continue
      const [handX, handY, hand] = [mix(x, crab.x, back), mix(y, crab.y, back), radius * (1 - 0.7 * back)]
      ctx.strokeStyle = color('rock')
      ctx.lineWidth = Math.max(size * 0.1, 2)
      ctx.beginPath()
      ctx.moveTo(crab.x, crab.y)
      ctx.lineTo(handX, handY - hand)
      ctx.stroke()
      drawHand(view, handX, handY, hand, time >= Math.min(fall, release) ? 1 : loose * 0.4)
    }
    drawCrab(view, crab.x, crab.y, body)
    if (time < grab) return

    /** White text that passes quickly would flash, so it is faint in the middle of the way up and of the way to the chute. */
    const faint = 1 - Math.min(6 * Math.max(down * (1 - down), away * (1 - away)), 1) * 0.85
    for (const { player, place, fall, x, y } of hands) {
      const share = (time - fall) / FALL
      const into = Math.max((time - release) / INTO_CHUTE, 0) ** 2
      if (share >= 1 || (fall === Infinity && into >= 1)) continue
      if (share >= 0) drawBall(view, player, mix(x, place.x, share), mix(y, place.y, share ** 2), mix(size, heap.size, share), named)
      else drawBall(view, player, x, mix(y, height * 0.86, into), radius, named, faint)
    }

    // The names are there while the balls hang.
    const strength = machine * smooth(1 - down * 8) * (1 - smooth((time - go) / 0.3))
    if (strength === 0) return
    ctx.globalAlpha = strength
    ctx.fillStyle = color('on-board')
    // At several heights the last name moves to the left to stay in the picture, and its neighbor must have room for that.
    const room = spacing * Math.min(levels * 0.88, (levels + 0.35) / 1.5)
    for (const { player, fall, x, y } of hands) {
      if (time >= fall) continue
      ctx.font = font(letters)
      const half = Math.min(ctx.measureText(player.shortName).width, room) / 2 + 4
      fitText(ctx, player.shortName, Math.min(Math.max(x, half), width - half), y + size + letters * 0.8, letters, room)
    }
    ctx.globalAlpha = machine
  }

  /** The way out on the left. The balls fall behind its front. */
  function drawChute() {
    const top = height * 0.7
    ctx.fillStyle = color('water')
    ctx.fillRect(-30, top, chute + 30, height)
    ctx.fillStyle = color('board-frame')
    ctx.fillRect(chute - 4, top - height * 0.08, 4, height)
    ctx.fillRect(-30, top, chute + 30, Math.max(height * 0.012, 3))
    ctx.fillStyle = color('on-board')
    fitText(ctx, 'CỬA RA', chute / 2, height * 0.84, height * 0.05 * label, chute * 0.8)
  }

  /** What the last ball says that has rolled back, beside its place. */
  function drawLine({ plan, fallen, lines }: Turn) {
    const last = plan.falls.filter((at) => at + FALL <= time).length - 1
    if (last < 0 || time > plan.falls[last]! + FALL + 1.3) return
    const words = Math.min(height * 0.05, width * 0.05) * label
    ctx.font = font(words)
    const half = Math.min(ctx.measureText(lines[last]!).width / 2 + words * 0.6, (width - chute) / 2 - 4)
    const { x, y } = placeOf(fallen[last]!)
    const midX = Math.min(Math.max(x, chute + half + 4), width - half - 4)
    // Below the ball if there is a name above it.
    const above = y - heap.size - words
    const midY = above > heapTop + words * 0.9 ? above : y + heap.size + words
    ctx.fillStyle = color('board')
    ctx.strokeStyle = color('board-frame')
    ctx.lineWidth = Math.max(words * 0.08, 1.5)
    ctx.beginPath()
    ctx.roundRect(midX - half, midY - words * 0.85, half * 2, words * 1.7, words * 0.5)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = color('on-board')
    fitText(ctx, lines[last]!, midX, midY, words, half * 2 - words)
  }

  /** One after the other the balls come out of the chute and open, in the order in which the students were drawn. */
  function drawOpening({ winners, opened }: Turn) {
    const picks = winners.length
    const row = Math.min((height * 0.94) / picks, height * 0.4)
    const [wide, high] = [width * 0.9, row * 0.84]
    const large = Math.min(high * 0.36, wide * 0.09)
    const rank = picks > 1 ? Math.min(high * 0.45, wide * 0.09) : 0
    const left = (width - wide) / 2
    drawConfetti(view, time - times!.clear)
    winners.forEach((player, i) => {
      const midY = height / 2 + row * (i - (picks - 1) / 2)
      const open = opened[i]!
      const slot = open - (opened[i - 1] ?? times!.clear)
      if (time <= open - slot) return
      const besides = left + large * 1.5 + rank
      if (time >= open) {
        drawSign(view, player.shortName, left, midY, wide, high, large * 3 + rank)
        if (rank > 0) {
          ctx.font = font(rank)
          ctx.fillText(`${i + 1}.`, left + rank * 0.75, midY)
        }
        drawBall(view, player, besides, midY, large, false, 1, 1)
        return
      }
      const rolls = Math.min(slot * 0.3, 0.3)
      const out = smooth((time - open + slot) / Math.min(slot - rolls, 0.8))
      const beside = smooth((time - open + rolls) / rolls)
      const shiver = out === 1 ? Math.sin(time * 14) * large * 0.05 : 0
      drawBall(view, player, mix(mix(chute / 2, width / 2, out), besides, beside) + shiver, mix(height * 0.86, midY, out), mix(large * 0.4, large, out), false)
    })
  }
}

/**
 * A place for each student in a heap `wide` and `high`, from its top: rows in which each ball lies in the hollow of
 * two below. `size` is the radius; y counts from the ground up.
 */
function heapPlaces(count: number, wide: number, high: number) {
  let best = { bottom: 1, rows: 1, ball: 0 }
  for (let bottom = 1; bottom <= count; bottom++) {
    let [rows, room] = [0, 0]
    while (room < count && rows < bottom) room += bottom - rows++
    if (room < count) continue
    const ball = Math.min(wide / bottom, high / (1 + 0.87 * (rows - 1)), high * 0.5)
    if (ball > best.ball) best = { bottom, rows, ball }
  }
  const { bottom, rows, ball } = best
  const places: [x: number, y: number][] = []
  let left = count
  for (let row = 0; row < rows; row++) {
    const inRow = Math.min(bottom - row, left)
    left -= inRow
    // An upper row that is not full begins above a hollow, near the middle.
    const skip = Math.floor((bottom - row - inRow) / 2)
    for (let i = inRow - 1; i >= 0; i--) {
      places.unshift([wide / 2 + ball * (i + skip + (row + 1 - bottom) / 2), ball * (0.5 + 0.87 * row)])
    }
  }
  return { places, size: ball / 2 }
}

/** A ball with the number of a student and, if there is room, the given name. `size` is the radius; `strength` is that of the text, `open` lifts the cap. */
function drawBall({ ctx, color, fillText }: View, player: Player, x: number, y: number, size: number, named: boolean, strength = 1, open = 0) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 20, size / 20)
  ctx.fillStyle = color(player.color)
  ctx.beginPath()
  ctx.arc(0, 0, 19, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = color('on-student')
  const { globalAlpha } = ctx
  ctx.globalAlpha *= strength
  ctx.font = font(named ? 14 : 19, 800)
  fillText(String(player.number), 0, named ? -1 : 3)
  if (named) fitText(ctx, player.name.split(' ').at(-1)!, 0, 10.5, 9, 28)
  ctx.globalAlpha = globalAlpha
  // Each lies a little different, but always the same way.
  ctx.rotate(open ? -0.35 : ((player.number * 0.618) % 1) * 0.6 - 0.3)
  ctx.translate(0, open * -9)
  ctx.fillStyle = color('rock')
  ctx.beginPath()
  ctx.arc(0, 0, 19, Math.PI * 1.17, Math.PI * 1.83)
  ctx.fill()
  ctx.restore()
}

/** Small pieces of paper that sink slowly. They fade in, so that they do not flash. */
function drawConfetti({ ctx, width, height, color }: View, age: number) {
  const size = Math.min(width, height) * 0.03
  ctx.globalAlpha = smooth(age / 0.4) * 0.8
  for (let i = 0; i < 50; i++) {
    const [across, down] = [(i * 0.755) % 1, (i * 0.57 + age * (0.05 + (i % 5) * 0.012)) % 1]
    ctx.fillStyle = color(`student-${(i % 10) + 1}`)
    ctx.fillRect(width * across, height * 1.06 * down - size, size, size * 0.6)
  }
  ctx.globalAlpha = 1
}

/** Two fingers around a ball. `open` goes from 0 to 1. */
function drawHand({ ctx, color }: View, x: number, y: number, size: number, open: number) {
  // As bright as the balls. A brighter one would flash in front of them.
  ctx.strokeStyle = color('student-2')
  ctx.lineWidth = Math.max(size * 0.14, 2)
  for (const way of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(x, y - size)
    ctx.quadraticCurveTo(x + way * size * (1.35 + open * 0.3), y - size * 0.9, x + way * size * (1.03 + open * 0.5), y + size * (0.35 - open * 0.3))
    ctx.stroke()
  }
}

/** The machine is a crab that hangs on its rail. */
function drawCrab({ ctx, color }: View, x: number, y: number, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 20, size / 20)
  ctx.strokeStyle = color('rock')
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.moveTo(0, -30)
  ctx.lineTo(0, 0)
  ctx.stroke()
  ctx.fillStyle = color('bumper')
  ctx.beginPath()
  ctx.ellipse(0, 2, 30, 17, 0, 0, 2 * Math.PI)
  ctx.fill()
  for (const way of [-1, 1]) {
    ctx.fillStyle = color('on-board')
    ctx.beginPath()
    ctx.arc(way * 10, -10, 7, 0, 2 * Math.PI)
    ctx.fill()
    ctx.fillStyle = color('ink')
    ctx.beginPath()
    ctx.arc(way * 10, -8, 3.5, 0, 2 * Math.PI)
    ctx.fill()
  }
  ctx.strokeStyle = color('ink')
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(-8, 7)
  ctx.quadraticCurveTo(0, 13, 8, 7)
  ctx.stroke()
  ctx.restore()
}
