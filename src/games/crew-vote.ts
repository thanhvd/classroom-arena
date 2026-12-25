import type { Beat, Cue, Game, Player, View } from '../games'
import { VoteIcon } from '../icons'
import { drawSign, fitText, font, shuffled, smooth } from './tools'

// Times are in seconds of the turn.

/** Seconds from the signs to the end of the turn. */
const REST = 1.2
/** Seconds in which the ship disappears before the signs come. */
const LEAVE = 0.35
/** Seconds of a star from a robot to a card. */
const FLIGHT = 0.4
/** Seconds between two sounds of votes at least. Faster ones would be a hum. */
const TICK_PAUSE = 0.15
/** Up to this many students there is room for names before the start. */
const MAX_NAMES = 12
const ROBOTS = 3

/** What candidates say. Each line fits everybody and is given out by chance. */
export const QUOTES = [
  'Mình xin ghế cạnh cửa sổ!',
  'Ngoài kia có trà sữa không?',
  'Để mình chào mặt trăng nhé!',
  'Mình sẽ vẫy tay về Trái Đất!',
  'Ngôi sao kia giống cái bánh!',
  'Ơ, cái bút đang bay kìa!',
  'Robot ơi, chụp hình nhé!',
  'Đếm ngược đi: ba, hai, một!',
  'Mình mang bánh mì theo nhé?',
  'Thiên thạch ơi, chờ mình với!',
]

export const crewVote: Game = {
  id: 'crew-vote',
  title: 'Robot bỏ phiếu',
  tag: 'Phiếu nhân đôi',
  description:
    'Robot trên phi thuyền bầu người bước ra ngoài không gian. Phiếu cuối tính gấp đôi, ai nhiều phiếu nhất thì mời em đó.',
  Icon: VoteIcon,

  prepare(players, winners, seconds) {
    if (winners.length === 0) {
      return {
        seconds,
        beats: [{ at: 0, text: 'Cả lớp đã có mặt trên phi thuyền.' }],
        draw: (view) => drawShip(view, players, null, 0),
      }
    }
    const count = Math.min(players.length, Math.max(4, winners.length + 2))
    const plan = planVote(count, winners.length, seconds)
    const { times, votes } = plan
    // The drawn students get the cards that will be first, chance fills the others.
    const candidates: Player[] = []
    const others = shuffled(players.filter((one) => !winners.includes(one)))
    plan.order.forEach((card, place) => (candidates[card] = winners[place] ?? others[place - winners.length]!))
    const quotes = shuffled(QUOTES).slice(0, count)

    // The light passes some others on its way to each candidate.
    const passes = Math.max(Math.round((times.picked - times.pick) / count / 0.14), 2)
    const stops = candidates.flatMap((candidate, i) => {
      const free = players.filter((one) => !candidates.slice(0, i).includes(one))
      return Array.from({ length: passes }, (_, j) => (j === passes - 1 ? candidate : free[Math.floor(Math.random() * free.length)]!))
    })

    const names = winners.map(({ name, shortName }) => (winners.length === 1 ? name : shortName))
    const beats: Beat[] = [
      { at: 0, text: 'Robot đang tìm ứng viên trong cả lớp…' },
      { at: times.cards, text: `${count} ứng viên! Ai sẽ ra ngoài không gian?` },
      { at: votes[0]!.at, text: 'Phiếu đang bay về từng thẻ!' },
      { at: times.swing, text: count > 1 ? 'Phiếu nhân đôi! Đổi người dẫn đầu!' : 'Phiếu nhân đôi!', urgent: true },
      { at: times.last, text: `${count > 1 ? 'Sát nút! ' : ''}${winners.length > 1 ? 'Những phiếu' : 'Phiếu'} nhân đôi cuối cùng sẽ bay về đâu?` },
      { at: times.signs, text: `Robot đã chọn: ${new Intl.ListFormat('vi').format(names)}!` },
    ]

    const cues: Cue[] = candidates.map((_, i) => ({ at: chosenAt(times, i, count), sound: 'tick' }))
    for (const { at, weight } of votes) {
      if (weight === 2) {
        if (cues.at(-1)!.at === at) continue
        const strong = at === times.swing || at === votes.at(-1)!.at
        cues.push({ at, sound: 'bump', ...(strong && { shake: 0.6, flash: 0.4 }) })
      } else if (at >= cues.at(-1)!.at + TICK_PAUSE) cues.push({ at, sound: 'tick' })
    }

    return {
      seconds: times.signs + REST,
      beats,
      cues,
      draw: (view, time) => drawShip(view, players, { plan, candidates, quotes, stops, picks: winners.length }, time),
    }
  },
}

/** A star that flies from a robot to a card and counts from `at` on. */
export interface Vote {
  card: number
  from: number
  at: number
  weight: 1 | 2
  /** Double votes are held up from here on. */
  shown: number
  robot: number
}

/** `pick` to `picked` the light chooses, at `cards` the cards are there, at `live` the votes begin, `swing` is the first double vote. */
interface Times {
  pick: number
  picked: number
  cards: number
  live: number
  swing: number
  last: number
  signs: number
}

export interface Plan {
  /** The cards from the one with the most votes at the end to the one with the fewest. */
  order: number[]
  times: Times
  /** In the order in which they count. */
  votes: Vote[]
}

/** When the light stays on a candidate. */
const chosenAt = ({ pick, picked }: Times, i: number, count: number) => pick + ((picked - pick) * (i + 1)) / count

/**
 * The votes for cards without names. Before the last double votes all cards are within one vote of each other, and
 * who is ahead then is decided without looking at the end. So up to there nothing can tell who will be drawn: whoever
 * leads, before the first double vote or after it, is drawn as often as each of the others.
 */
export function planVote(count: number, picks: number, seconds: number): Plan {
  const signs = seconds - REST
  const times: Times = {
    pick: signs * 0.02, picked: signs * 0.16, cards: signs * 0.22, live: signs * 0.33, swing: signs * 0.62, last: signs * 0.7, signs,
  }
  const cards = Array.from({ length: count }, (_, i) => i)
  const order = shuffled(cards)
  // By dice of their own: who leads after the usual votes, and who takes the lead with the first double vote.
  const [first, second = first] = shuffled(cards)
  const votes: Vote[] = []
  const cast = (card: number, at: number, weight: 1 | 2 = 1, shown = at - FLIGHT) =>
    votes.push({ card, from: at - FLIGHT, at, weight, shown, robot: Math.floor(Math.random() * ROBOTS) })
  const spread = (list: number[], from: number, to: number) =>
    list.forEach((card, i) => cast(card, from + ((to - from) * (i + 0.5)) / list.length))

  const each = 2 + Math.round(seconds / 4) + Math.floor(Math.random() * 4)
  spread(shuffled([...cards.flatMap((card) => Array<number>(each).fill(card)), first!]), times.live, signs * 0.56)
  cast(second!, times.swing, 2, signs * 0.56)
  // The others catch up, so that the leader is only one vote ahead.
  spread(shuffled(cards.filter((card) => card !== first && card !== second)), signs * 0.64, signs * 0.69)
  // One double vote for all who are drawn, one more for all but the last of them, and so on: no two are equal at the end.
  for (let round = 0; round < picks; round++) {
    const at = signs * (0.89 - 0.045 * (picks - 1 - round))
    for (const card of order.slice(0, picks - round)) cast(card, at, 2, times.last)
  }
  return { order, times, votes }
}

/** How many votes each card has. */
export function countVotes(votes: Vote[], count: number, time: number) {
  const sums = Array<number>(count).fill(0)
  for (const { card, at, weight } of votes) if (at <= time) sums[card]! += weight
  return sums
}

interface Turn {
  plan: Plan
  /** For each card the student. */
  candidates: Player[]
  quotes: string[]
  /** Where the light stays, one after the other. */
  stops: Player[]
  picks: number
}

function drawShip(view: View, players: Player[], turn: Turn | null, time: number) {
  const { ctx, width, height, color, textScale } = view
  const label = Math.min(textScale, 1.25)
  const side = Math.min(width, height)
  /** The robots stand on the right. Stars fly only there, so they never cover a text. */
  const deck = Math.min(width * 0.2, height * 0.32)
  const space = width - deck
  const robot = Math.min(deck * 0.27, height * 0.09)
  const robotAt = (i: number) => ({ x: width - deck * 0.4, y: height * (0.2 + 0.3 * i) })

  const times = turn?.plan.times
  /** From the class to the cards, from 0 to 1. */
  const moved = times ? smooth((time - times.picked) / (times.cards - times.picked)) : 0
  const ship = times ? 1 - smooth((time - times.signs + LEAVE) / LEAVE) : 1

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  drawSpace(view)
  drawDeck()
  const seats = classSeats(players.length, space, height)
  drawClass()
  if (turn && moved > 0) {
    const { plan, candidates, quotes, picks } = turn
    const count = candidates.length
    const gap = Math.max(side * 0.018, 4)
    const row = Math.min((height - gap) / count, height * 0.26, width * 0.4)
    const [wide, high] = [space - gap * 2, row - gap]
    const topOf = (card: number) => (height - row * count + gap) / 2 + row * card
    /** On narrow screens the number has a line of its own. */
    const narrow = wide < high * 4.5
    const face = Math.min(high * 0.27, wide * 0.07)
    const faceAt = (card: number) => ({ x: gap + face * 1.7, y: topOf(card) + high * 0.52 })
    const votes = countVotes(plan.votes, count, time)
    /** The votes of a full card: as many as the leader before the last double votes can reach. Not the real end, which would tell who wins. */
    const full = Math.max(...countVotes(plan.votes, count, times!.last)) + 2 * picks

    ctx.globalAlpha = Math.max(2 * moved - 1, 0) * ship
    if (ctx.globalAlpha > 0) candidates.forEach((player, card) => drawCard(player, card))
    drawCandidates()
    if (ship > 0) drawStars()

    function drawCard(player: Player, card: number) {
      const [left, top] = [gap, topOf(card)]
      /** The card fills like a glass, the double votes in another color. */
      const twice = countVotes(plan.votes.filter(({ weight }) => weight === 2), count, time)[card]!
      const [plain, double] = [(votes[card]! - twice) / full, twice / full]
      ctx.fillStyle = color('board')
      ctx.fillRect(left, top, wide, high)
      ctx.fillStyle = color('student-4')
      ctx.fillRect(left, top, wide * plain, high)
      ctx.fillStyle = color('student-2')
      ctx.fillRect(left + wide * plain, top, wide * double, high)
      // Both colors are equally bright, so a dark line parts them.
      ctx.fillStyle = color('ink')
      ctx.fillRect(left + wide * plain, top, double > 0 ? Math.max(high * 0.02, 1.5) : 0, high)
      const leads = votes.every((one, other) => other === card || one < votes[card]!)
      ctx.strokeStyle = color(leads ? 'beak' : 'board-frame')
      ctx.lineWidth = Math.max(high * (leads ? 0.06 : 0.02), leads ? 3 : 1)
      ctx.beginPath()
      ctx.rect(left, top, wide, high)
      ctx.stroke()

      ctx.fillStyle = color('on-student')
      const right = left + wide - face * 0.6
      const number = Math.min(narrow ? high * 0.34 : high * 0.5, wide * 0.13)
      const numberX = right - number * 0.75
      const words = left + face * 3.2
      const room = (narrow ? right : right - number * 1.7) - words
      ctx.textAlign = 'left'
      const quote = `“${quotes[card]}”`
      /** Low cards have no room for the word below the number. It stands beside the name then, and the line below both. */
      const low = high <= 60
      const flat = wide > high * 12
      if (flat) {
        // On very flat cards both stand in one line.
        fitText(ctx, player.name, words, top + high * 0.52, high * 0.46, room * 0.48)
        fitText(ctx, quote, words + room * 0.5, top + high * 0.52, high * 0.36 * label, room * 0.48)
      } else {
        fitText(ctx, player.name, words, top + high * (narrow ? 0.2 : 0.32), high * (narrow ? 0.26 : 0.36), room)
        fitText(ctx, quote, words, top + high * (narrow ? 0.49 : 0.73), high * (narrow ? 0.2 : 0.25) * label, low ? right - words : room)
      }
      if (narrow) {
        ctx.textAlign = 'right'
        fitText(ctx, `${votes[card]} phiếu`, right, top + high * 0.79, number * 0.85, room)
        ctx.textAlign = 'center'
        return
      }
      ctx.textAlign = 'center'
      fitText(ctx, String(votes[card]), numberX, top + high * (flat ? 0.52 : low ? 0.32 : 0.4), number * (low ? 0.9 : 1), number * 1.5)
      if (!low) fitText(ctx, 'phiếu', numberX, top + high * 0.8, high * 0.17, number * 1.7)
    }

    /** They fly from their seat to their card, and those who are drawn to their sign. */
    function drawCandidates() {
      const seat = classSize(players.length, space, height)
      const signRow = Math.min((height * 0.94) / picks, height * 0.4)
      const [signWide, signHigh] = [width * 0.72, signRow * 0.84]
      const large = Math.min(signHigh * 0.3, signWide * 0.09)
      const rank = picks > 1 ? Math.min(signHigh * 0.45, signWide * 0.09) : 0
      const left = (width - signWide) / 2
      // One after the other as the cards stand, not as they will end.
      candidates.forEach((player, card) => {
        const place = plan.order.indexOf(card)
        if (place >= picks && ship === 0) return
        const [from, to] = [seats[players.indexOf(player)]!, faceAt(card)]
        const midY = height / 2 + signRow * (place - (picks - 1) / 2)
        const out = place < picks ? 1 - ship : 0
        const mix = (a: number, b: number, c: number) => (a + (b - a) * moved) * (1 - out) + c * out
        ctx.globalAlpha = place < picks ? 1 : ship
        if (time >= times!.signs && place < picks) {
          drawSign(view, player.shortName, left, midY, signWide, signHigh, large * 3 + rank)
          if (rank > 0) {
            ctx.font = font(rank)
            ctx.fillText(`${place + 1}.`, left + rank * 0.75, midY)
          }
          // The votes stand beside the sign.
          const beside = Math.min((width - signWide) * 0.22, signHigh * 0.4)
          drawStar(view, left + signWide + (width - signWide) / 4, midY, beside, String(votes[card]))
        }
        drawAstronaut(view, player, mix(from.x, to.x, left + large * 1.5 + rank), mix(from.y, to.y, midY), mix(seat, face, large))
      })
      ctx.globalAlpha = 1
    }

    function drawStars() {
      const small = Math.min(deck * 0.09, high * 0.14)
      const big = Math.min(deck * 0.21, high * 0.42)
      const landed = Array<number>(count).fill(0)
      ctx.globalAlpha = ship
      for (const { card, shown, from, at, weight, robot } of plan.votes) {
        const [x, y] = [space + (weight === 2 ? big * 0.75 : 0), topOf(card) + high / 2]
        if (weight === 2 && time >= at) landed[card]! += weight
        else if (time > shown && time < at) {
          const share = smooth((time - from) / (at - from))
          const hand = robotAt(robot)
          // A double vote looks around at all cards before it flies, by the same way whoever gets it.
          const start = weight === 1 ? hand : { x: width - deck * 0.28, y: height * (0.5 + 0.36 * Math.sin((time - shown) * 2.6)) }
          drawStar(view, start.x + (x - start.x) * share, start.y + (y - start.y) * share, weight === 1 ? small : big, weight === 1 ? '' : '×2')
        }
      }
      // What double votes have brought stays beside the card.
      landed.forEach((sum, card) => sum > 0 && drawStar(view, space + big * 0.75, topOf(card) + high / 2, big, `+${sum}`))
      ctx.globalAlpha = 1
    }
  }
  ctx.restore()

  function drawDeck() {
    if (ship === 0) return
    ctx.globalAlpha = ship
    ctx.fillStyle = color('water')
    ctx.fillRect(space, -30, deck + 30, height + 60)
    for (let i = 0; i < ROBOTS; i++) {
      const { x, y } = robotAt(i)
      const last = turn?.plan.votes.filter((vote) => vote.robot === i && vote.weight === 1 && vote.from <= time).at(-1)
      drawRobot(view, x, y, robot, last ? 1 - smooth((time - last.from) / 0.3) : 0, `student-${[7, 3, 8][i]}`)
    }
    ctx.globalAlpha = 1
  }

  /** Everybody who can be called, until the candidates have left for their cards. */
  function drawClass() {
    const alpha = 1 - Math.min(2 * moved, 1)
    if (alpha === 0) return
    const size = classSize(players.length, space, height)
    const chosen = turn ? turn.candidates.filter((_, i) => time >= chosenAt(times!, i, turn.candidates.length)) : []
    const lit = turn && time > times!.pick ? [...chosen, ...turn.stops.slice(
      Math.min(Math.floor(((time - times!.pick) / (times!.picked - times!.pick)) * turn.stops.length), turn.stops.length - 1),
    ).slice(0, 1)] : []
    players.forEach((player, i) => {
      const { x, y } = seats[i]!
      ctx.globalAlpha = alpha
      if (lit.includes(player)) {
        ctx.fillStyle = color('beak')
        ctx.beginPath()
        ctx.arc(x, y, size * 1.45, 0, 2 * Math.PI)
        ctx.fill()
      }
      if (moved === 0 || !turn!.candidates.includes(player)) drawAstronaut(view, player, x, y, size)
      if (players.length > MAX_NAMES) return
      ctx.fillStyle = color('on-board')
      fitText(ctx, player.shortName, x, y + size * 1.95, size * 0.5 * label, seats[0]!.room)
    })
    ctx.globalAlpha = 1
  }
}

function classGrid(count: number, width: number, height: number) {
  const columns = Math.min(Math.max(Math.round(Math.sqrt((count * width) / height)), 1), count)
  return { columns, rows: Math.ceil(count / columns) }
}

function classSize(count: number, width: number, height: number) {
  const { columns, rows } = classGrid(count, width, height)
  return Math.min((width / columns) * 0.29, (height / rows) * (count > MAX_NAMES ? 0.29 : 0.23), height * 0.11)
}

/** A place in rows for each student, with the room for a name. */
function classSeats(count: number, width: number, height: number) {
  const { columns, rows } = classGrid(count, width, height)
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / columns)
    const inRow = Math.min(columns, count - row * columns)
    return {
      x: (width * ((i % columns) + 0.5 + (columns - inRow) / 2)) / columns,
      y: (height * (row + (count > MAX_NAMES ? 0.5 : 0.42))) / rows,
      room: (width / columns) * 0.94,
    }
  })
}

/** The sky with stars and the edge of the earth. It reaches beyond the edges, because the picture can shake. */
function drawSpace({ ctx, width, height, color }: View) {
  ctx.fillStyle = color('ink')
  ctx.fillRect(-30, -30, width + 60, height + 60)
  ctx.fillStyle = color('student-6')
  ctx.beginPath()
  ctx.ellipse(width * 0.4, height * 1.5, width * 0.75, height * 0.62, 0, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = color('on-board')
  ctx.globalAlpha = 0.6
  const size = Math.max(Math.min(width, height) * 0.004, 1)
  for (let i = 1; i <= 40; i++) {
    ctx.fillRect(((i * 0.618) % 1) * width, ((i * 0.377) % 1) * height * 0.85, size, size)
  }
  ctx.globalAlpha = 1
}

/** The number of a student in a helmet. `size` is the radius. */
function drawAstronaut({ ctx, color, fillText }: View, player: Player, x: number, y: number, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 20, size / 20)
  ctx.fillStyle = color('rock')
  ctx.beginPath()
  ctx.roundRect(-24, -8, 48, 16, 5)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(0, 0, 21, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = color(player.color)
  ctx.beginPath()
  ctx.arc(0, 0, 17, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = color('on-student')
  ctx.font = font(20, 800)
  fillText(String(player.number), 0, 1)
  ctx.restore()
}

/** `up` is how far the arms are raised, from 0 to 1. */
function drawRobot({ ctx, color }: View, x: number, y: number, size: number, up: number, tint: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 20, size / 20)
  ctx.strokeStyle = color('rock')
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(0, -20)
  ctx.lineTo(0, -28)
  for (const way of [-1, 1]) {
    ctx.moveTo(way * 13, 18)
    ctx.lineTo(way * 25, 20 - 22 * up)
  }
  ctx.stroke()
  ctx.fillStyle = color('rock')
  ctx.beginPath()
  ctx.roundRect(-14, 12, 28, 20, 6)
  ctx.fill()
  ctx.fillStyle = color(tint)
  ctx.beginPath()
  ctx.roundRect(-20, -20, 40, 30, 9)
  ctx.fill()
  ctx.fillStyle = color('on-student')
  for (const way of [-1, 1]) {
    ctx.beginPath()
    ctx.arc(way * 8, -7, 4, 0, 2 * Math.PI)
    ctx.fill()
  }
  ctx.fillRect(-7, 2, 14, 2.5)
  ctx.restore()
}

function drawStar({ ctx, color, fillText }: View, x: number, y: number, size: number, text: string) {
  ctx.fillStyle = color('beak')
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const [angle, far] = [(i * Math.PI) / 5 - Math.PI / 2, i % 2 ? size * 0.62 : size]
    ctx.lineTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far)
  }
  ctx.fill()
  if (!text) return
  ctx.fillStyle = color('ink')
  ctx.font = font(size * 0.8, 800)
  fillText(text, x, y + size * 0.06)
}
