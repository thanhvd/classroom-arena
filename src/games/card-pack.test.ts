import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import type { Player, Scene } from '../games'
import { cardPack, cluesFor, planTimes, TURN } from './card-pack'
import { recorder, seededRandom, somePlayers, type Drawn } from './recorder'
import { shuffled } from './tools'

const { random } = Math
beforeEach(() => void (Math.random = seededRandom(1)))
afterEach(() => void (Math.random = random))

const LARGE = [1264, 566] as const // the picture at 1280 x 720 px
const SIZES = [LARGE, [1904, 910], [1384, 890], [320, 430], [310, 180], [568, 180], [374, 640], [900, 1500]] as const
type Size = readonly [number, number]
const CLASSES = [[1, 1], [2, 1], [2, 2], [3, 3], [4, 1], [8, 2], [9, 1], [12, 1], [12, 3], [35, 1], [35, 2], [60, 1], [60, 3]] as const
const SECONDS = [8, 15, 20] as const
const WORDS = ['LẤP LÁNH', 'RỰC RỠ', 'CHÓI LỌI']

const FAMILIES = ['Nguyễn', 'Trần', 'Nguyễn', 'Đặng', 'Nguyễn', 'Lê', 'Trần']
const GIVEN = [['Ánh', 'A'], ['Đạt', 'Đ'], ['Dũng', 'D'], ['Ân', 'Â'], ['Bình', 'B'], ['An', 'A'], ['Ổn', 'Ô'], ['Ý', 'Y'], ['Oanh', 'O'], ['Ước', 'Ư'], ['Duy', 'D']] as const
/** What somebody would say about each student without looking into the code: family name and first letter. */
const mixed = (count: number) => {
  const players = somePlayers(count, (i) => `${FAMILIES[i % 7]} Văn ${GIVEN[i % 11]![0]}`)
  return players.map((one, i) => ({ ...one, family: FAMILIES[i % 7]!.toUpperCase(), letter: GIVEN[i % 11]![1] as string }))
}

function played<P extends Player>(players: P[], picks: number, seconds = 8, winners = shuffled(players).slice(0, picks)) {
  return { players, winners, scene: cardPack.prepare(players, winners, seconds), times: planTimes(picks, seconds) }
}

type Box = Drawn['box']
const overlap = (a: Box, b: Box) => a.left < b.right - 1e-6 && b.left < a.right - 1e-6 && a.top < b.bottom - 1e-6 && b.top < a.bottom - 1e-6
const touching = (list: Box[]) => list.flatMap((one, i) => list.slice(i + 1).filter((two) => overlap(one, two)))
const within = (a: Box, b: Box) => a.left >= b.left && a.right <= b.right && a.top >= b.top && a.bottom <= b.bottom
const inside = (box: Box, [right, bottom]: Size) => within(box, { left: 0, top: 0, right, bottom })
const isDisc = (one: Drawn, next?: Drawn) => one.kind === 'fill' && /^student-/.test(String(one.color)) && /^\d+$/.test(next?.text ?? '')

/** What a picture shows. */
function look(scene: Scene, time: number, [width, height]: Size = LARGE, textScale = 1) {
  const { view, drawn, log } = recorder(width, height, textScale)
  scene.draw(view, time)
  const from = drawn.findIndex(({ color }) => color === 'board')
  const table = from < 0 ? drawn : drawn.slice(0, from)
  const discs = (list: Drawn[]) => list.flatMap((disc, i) => isDisc(disc, list[i + 1])
    ? [{ number: Number(list[i + 1]!.text), text: list[i + 1]!, box: disc.box, color: disc.color, alpha: Number(disc.alpha), ring: list[i + 2]?.kind === 'stroke' && list[i + 2]!.color === 'beak' }] : [])
  const cards: { box: Box; frame: unknown; rank: string; panels: { box: Box; open: boolean; alpha: number; texts: Drawn[]; number: number | undefined }[] }[] = []
  let texts: Drawn[] | null = null
  drawn.slice(Math.max(from, 0)).forEach((one, i, list) => {
    if (from < 0) return
    if (one.color === 'board') {
      cards.push({ box: list[i + 1]!.box, frame: list[i + 1]!.color, rank: '', panels: [] })
      texts = null
    } else if (one.kind === 'fill' && ['on-board', 'student-8'].includes(String(one.color)) && !isDisc(one, list[i + 1]) && one.points.length === 4) {
      texts = []
      cards.at(-1)!.panels.push({ box: one.box, open: one.color === 'on-board', alpha: Number(one.alpha), texts, number: discs(list.slice(i + 1, i + 3))[0]?.number })
    } else if (one.kind === 'text') {
      if (texts) texts.push(one)
      else cards.at(-1)!.rank = one.text
    }
  })
  return {
    drawn, log, cards,
    numbers: discs(table),
    names: table.filter(({ kind, text }) => kind === 'text' && !/^\d+$|sáng/.test(text) && !WORDS.includes(text)),
    legend: table.filter(({ text }) => /sáng/.test(text)),
    word: drawn.find(({ text }) => WORDS.includes(text)),
    stars: drawn.filter(({ color, points }) => color === 'beak' && points.length === 10),
  }
}
type Picture = ReturnType<typeof look>
const textsOf = ({ texts }: { texts: Drawn[] }) => texts.map(({ text }) => text)
/** The clues of a card as the class reads them, each with its count. */
const cluesOn = (card: Picture['cards'][0]) => card.panels.filter(({ open }) => open).map((panel) => {
  const [, ...rest] = textsOf(panel)
  const count = rest.at(-1)!.match(/^(\d+) em khớp$/)
  return { says: rest.slice(0, count ? -1 : undefined).join(', '), count: count ? Number(count[1]) : null }
})
const strong = ({ numbers }: Picture) => numbers.filter(({ alpha }) => alpha === 1).map(({ number }) => number)

/** Counts by hand who fits, from nothing but the words on a card. */
function fitting(players: ReturnType<typeof mixed>, says: string[]) {
  const [number, family, letter] = says
  const [, odd, from, to] = number!.match(/^Số (lẻ|chẵn)(?:, từ (\d+) đến (\d+))?$/)!
  return players.filter((one) => (one.number % 2 === 1) === (odd === 'lẻ') && (!from || (one.number >= Number(from) && one.number <= Number(to)))
    && (!family || one.family === family) && (!letter || one.letter === letter)).map((one) => one.number)
}

describe('the clues', () => {
  const player = (name: string, number = 1): Player => ({ id: name, number, name, shortName: name, color: 'student-1' })
  const say = (names: string[], clue: number) => {
    const players = names.map((name, i) => player(name, i + 1))
    return players.map((one) => cluesFor(players)[clue]!.read(one).join(', '))
  }

  test('the range of numbers is real, also with gaps', () => {
    const players = [2, 3, 5, 8, 13, 21, 22, 30, 34, 35].map((number) => player('Lê An', number))
    const { read } = cluesFor(players)[0]!
    expect(players.map((one) => read(one).join(', '))).toEqual([
      'Số chẵn, từ 2 đến 13', 'Số lẻ, từ 2 đến 13', 'Số lẻ, từ 2 đến 13', 'Số chẵn, từ 2 đến 13', 'Số lẻ, từ 2 đến 13',
      'Số lẻ, từ 21 đến 35', 'Số chẵn, từ 21 đến 35', 'Số chẵn, từ 21 đến 35', 'Số chẵn, từ 21 đến 35', 'Số lẻ, từ 21 đến 35',
    ])
    // A small class gets no range.
    expect(say(Array(8).fill('Lê An'), 0)).toEqual(Array.from({ length: 8 }, (_, i) => (i % 2 ? 'Số chẵn' : 'Số lẻ')))
    expect(say(Array(9).fill('Lê An'), 0)[8]).toBe('Số lẻ, từ 6 đến 9')
  })

  test('the family name is the first word in one spelling, if the list has one', () => {
    expect(say(['An', 'Nguyễn Văn An', 'nguyễn thị bình', 'Đỗ An'.normalize('NFD'), 'Đỗ Bình', 'An 2', 'Hà'], 1)).toEqual(['Không ghi họ', 'NGUYỄN', 'NGUYỄN', 'ĐỖ', 'ĐỖ', 'Không ghi họ', 'Không ghi họ'])
    expect(say(['An', 'Bình', 'Đạt'.normalize('NFD'), 'An 2', 'Y'], 1)).toEqual(['2 chữ cái', '4 chữ cái', '3 chữ cái', '2 chữ cái', '1 chữ cái'])
  })

  test('the first letter follows the Vietnamese alphabet', () => {
    const letters = { Ánh: 'A', An: 'A', Ắng: 'Ă', Ân: 'Â', Ẩn: 'Â', Đạt: 'Đ', Dũng: 'D', Ý: 'Y', Yến: 'Y', Ê: 'Ê', Én: 'E', Ổn: 'Ô', Ơn: 'Ơ', Oanh: 'O', Ước: 'Ư', Uyên: 'U', 'An 2': 'A', 'An B': 'A', 'An (C)': 'A', Phương: 'P', đức: 'Đ', '(Hà)': 'H', 12: '1' }
    for (const form of ['NFC', 'NFD']) {
      expect(say(Object.keys(letters).map((name) => `Trần Văn ${name}`.normalize(form)), 2)).toEqual(Object.values(letters).map((one, i) => (Object.keys(letters)[i] === '12' || one === '1' ? 'V' : one)))
    }
  })

  test('a single letter after "Văn" or "Thị" is the given name, and otherwise an addition', () => {
    const letters = { 'Nguyễn Văn A': 'A', 'Trần Thị B': 'B', 'phạm thị e': 'E', 'Lê Văn C 2': 'C', 'Văn D': 'D', 'An B': 'A', 'An 2': 'A', 'Lê Văn An B': 'A', 'Lê Thị An (C)': 'A' }
    for (const form of ['NFC', 'NFD']) expect(say(Object.keys(letters).map((name) => name.normalize(form)), 2)).toEqual(Object.values(letters))
    expect(say(Object.keys(letters), 1).slice(0, 4)).toEqual(['NGUYỄN', 'TRẦN', 'PHẠM', 'LÊ'])
  })

  test.each([[1, 1], [2, 1], [3, 1], [4, 1], [8, 1], [9, 1], [12, 1], [35, 1], [60, 1], [2, 2], [12, 3], [35, 3], [60, 3]])('of %i students, the counts on %i cards are what somebody counts from the clues', (count, picks) => {
    // Some are absent, so the numbers have gaps.
    const players = mixed(Math.ceil(count * 1.4)).filter(({ number }) => count < 5 || number % 4 !== 2).slice(0, count)
    for (const first of players) {
      const winners = [first, ...shuffled(players).filter((one) => one !== first)].slice(0, picks)
      const { scene, times } = played(players, picks, 8, winners)
      for (const [step, at] of times.counts.entries()) {
        const picture = look(scene, at)
        const alive = new Set<number>()
        const seen = new Map<string, number>()
        for (const [i, card] of picture.cards.entries()) {
          const clues = cluesOn(card)
          expect(clues).toHaveLength(step + 1)
          clues.forEach(({ count }, j) => {
            const fit = fitting(players, clues.slice(0, j + 1).map(({ says }) => says))
            expect(count).toBe(fit.length)
            expect(fit).toContain(winners[i]!.number)
            expect(count!).toBeLessThanOrEqual(clues[j - 1]?.count ?? players.length)
            if (j === step) fit.forEach((one) => alive.add(one))
          })
          const says = clues.map((one) => one.says).join()
          expect(seen.get(says) ?? clues.at(-1)!.count).toBe(clues.at(-1)!.count)
          seen.set(says, clues.at(-1)!.count!)
        }
        // Exactly those are strong in the class.
        expect(strong(picture)).toEqual([...alive].sort((a, b) => a - b))
        for (const { alpha, number } of picture.numbers) if (!alive.has(number)) expect(alpha).toBeCloseTo(0.25, 9)
      }
    }
  })

  test('equal names, one family name and names of one word give true counts, too', () => {
    for (const name of [() => 'Lê An', (i: number) => `Trần Em ${i}`, (i: number) => ['An', 'Bình', 'Minh An'][i % 3]!, () => 'An']) {
      const players = somePlayers(20, name)
      const clues = cluesFor(players)
      for (const winner of players) {
        const { scene, times } = played(players, 1, 8, [winner])
        const shown = cluesOn(look(scene, times.counts[2]!).cards[0]!)
        shown.forEach(({ count }, i) => {
          const same = (one: Player) => clues.slice(0, i + 1).every(({ read }, j) => read(one).join(', ') === shown[j]!.says)
          expect(count).toBe(players.filter(same).length)
          expect(same(winner)).toBe(true)
        })
      }
    }
  })
})

describe('the picture', () => {
  test('before the start there are the closed pack and all numbers, and no clue', () => {
    for (const size of SIZES) for (const textScale of [1, 1.5]) for (const count of [1, 2, 3, 4, 5, 11, 12, 13, 35, 59, 60]) {
      const players = mixed(count)
      const { numbers, names, cards, legend, word, stars, drawn } = look(cardPack.prepare(players, [], 8), 0, size, textScale)
      const where = `${count} at ${size} x${textScale}`
      expect(numbers.map(({ number }) => number)).toEqual(players.map(({ number }) => number))
      expect(numbers.map(({ color }) => color)).toEqual(players.map(({ color }) => color))
      expect(names.map(({ text }) => text)).toEqual(count > 12 ? [] : players.map(({ shortName }) => shortName))
      expect([cards, legend]).toEqual([[], []])
      expect(word!.text).toBe(WORDS[0])
      expect(stars.map(({ alpha }) => alpha)).toEqual([1, 0.2, 0.2])
      const pack = drawn.find(({ kind, points }) => kind === 'fill' && points.length > 20)!.box
      const all = [...numbers.map(({ box }) => box), ...names.map(({ box }) => box), pack]
      expect(touching(all), where).toEqual([])
      for (const box of all) expect(inside(box, size), where).toBe(true)
      for (const { text, box, alpha } of numbers) {
        expect(within(text.box, { ...box, left: box.left - 1, right: box.right + 1 }), where).toBe(true)
        expect(alpha).toBe(1)
        if (size === LARGE) expect(text.box.bottom - text.box.top).toBeGreaterThan(23)
      }
      names.forEach(({ box }, i) => expect(Math.abs(box.left + box.right - numbers[i]!.box.left - numbers[i]!.box.right)).toBeLessThan(1))
    }
  })

  test.each(CLASSES)('with %i students (%i drawn) the pack gets two and three stars, then opens, and the levels are gone', (count, picks) => {
    for (const seconds of SECONDS) {
      const { scene, times } = played(mixed(count), picks, seconds)
      const level = (time: number) => {
        const { word, stars, drawn } = look(scene, time)
        const pack = drawn.find(({ kind, points }) => kind === 'fill' && points.length > 20)
        return [word?.text, stars.filter(({ alpha }) => alpha === 1).length, pack?.color]
      }
      expect([0, times.two - 0.01, times.two, times.three - 0.01, times.three, times.open].map(level)).toEqual([
        [WORDS[0], 1, 'student-6'], [WORDS[0], 1, 'student-6'], [WORDS[1], 2, 'student-3'], [WORDS[1], 2, 'student-3'], [WORDS[2], 3, 'beak'], [WORDS[2], 3, 'beak'],
      ])
      // It jumps with each star.
      const wide = (time: number) => { const { box } = look(scene, time).drawn.find(({ kind, points }) => kind === 'fill' && points.length > 20)!; return box.right - box.left }
      for (const at of [times.two, times.three]) expect(wide(at + 0.15)).toBeGreaterThan(wide(at) * 1.03)
      // A ring of stars around the place of the pack.
      const ring = look(scene, times.open + 0.2).stars.slice(-14)
      expect(ring).toHaveLength(14)
      expect(ring.at(-1)!.alpha).toBeCloseTo(0.5, 5)
      const spread = (stars: Drawn[]) => Math.max(...stars.map(({ box }) => box.right)) - Math.min(...stars.map(({ box }) => box.left))
      expect(spread(look(scene, times.open + 0.35).stars.slice(-14))).toBeGreaterThan(spread(ring) * 1.2)
      for (let time = times.open + 0.41; time <= seconds; time += 0.05) {
        const { word, stars } = look(scene, time)
        expect([word, stars]).toEqual([undefined, []])
      }
    }
  })

  const LONG = 'Nguyễn Phan Hoàng Gia BảoLongThànhĐạtPhúcLộcThọ'
  test('cards, clues, names and numbers lie beside each other in every size of the picture', () => {
    for (const name of [(i: number) => `Trần Văn Em${i}`, () => LONG, (i: number) => `${'W'.repeat(60)} ${i}x`, () => 'An']) for (const count of [3, 12, 35, 60]) {
      const players = somePlayers(count, name)
      for (const picks of [1, 2, 3]) {
        const { scene, times, winners } = played(players, picks)
        for (const size of SIZES) for (const textScale of [1, 1.5]) {
          const where = `${count}, ${picks} at ${size} x${textScale}`
          const start = look(scene, 0, size, textScale)
          for (const time of [times.clues[0]!, times.counts[0]!, times.counts[2]!, times.guess, times.names[0]!, scene.seconds]) {
            const { cards, numbers, names, legend } = look(scene, time, size, textScale)
            expect(cards).toHaveLength(picks)
            expect(cards.map(({ rank }) => rank)).toEqual(picks > 1 ? winners.map((_, i) => `${i + 1}.`) : [''])
            // Nothing in the class has moved.
            expect(numbers.map(({ box }) => box)).toEqual(start.numbers.map(({ box }) => box))
            expect(legend).toHaveLength(time >= times.counts[0]! && time < times.names.at(-1)! ? 1 : 0)
            expect(touching([...numbers.map(({ box }) => box), ...names.map(({ box }) => box), ...legend.map(({ box }) => box), ...cards.map(({ box }) => box)]), where).toEqual([])
            for (const { box } of [...cards, ...legend]) expect(inside(box, size), where).toBe(true)
            for (const { box, panels } of cards) {
              expect(box.right - box.left).toBeCloseTo(cards[0]!.box.right - cards[0]!.box.left, 6)
              expect(box.bottom - box.top).toBeCloseTo(cards[0]!.box.bottom - cards[0]!.box.top, 6)
              expect(panels).toHaveLength(time >= times.guess ? 4 : 3)
              expect(touching(panels.map((panel) => panel.box)), where).toEqual([])
              for (const panel of panels) {
                expect(within(panel.box, box), where).toBe(true)
                expect(touching(panel.texts.map((text) => text.box)), `${textsOf(panel)}, ${where}`).toEqual([])
                for (const text of panel.texts) expect(within(text.box, panel.box), `${text.text}, ${where}`).toBe(true)
              }
            }
          }
        }
      }
    }
  })

  test('clues and names can be read from the back at 1280 x 720', () => {
    const high = ({ box }: Drawn) => box.bottom - box.top
    for (const [picks, least] of [[1, 42], [2, 34], [3, 34]] as const) {
      const { scene, times } = played(mixed(35), picks)
      for (const { panels } of look(scene, times.counts[2]!).cards) for (const { texts } of panels) expect(Math.max(...texts.map(high))).toBeGreaterThan(least)
      for (const { panels } of look(scene, scene.seconds).cards) expect(high(panels[0]!.texts.at(-1)!)).toBeGreaterThan(50)
      if (picks === 1) for (const { texts } of look(scene, times.guess).cards[0]!.panels) for (const text of texts) expect(high(text)).toBeGreaterThan(22)
    }
  })

  test.each(CLASSES)('with %i students all %i cards turn over their clues at once, then the numbers become paler, then the counts come', (count, picks) => {
    for (const seconds of SECONDS) {
      const { scene, times } = played(mixed(count), picks, seconds)
      times.clues.forEach((start, i) => {
        const state = (time: number) => look(scene, time).cards.map(({ panels }) => panels.map(({ open }) => open))
        const wanted = (open: number) => Array(picks).fill([0, 1, 2].map((clue) => clue < open))
        expect(state(start)).toEqual(wanted(i))
        expect(state(start + TURN / 2 - 0.01)).toEqual(wanted(i))
        expect(state(start + TURN / 2 + 0.01)).toEqual(wanted(i + 1))
        // It turns: in the middle it is flat.
        const high = (time: number) => { const { top, bottom } = look(scene, time).cards[0]!.panels[i]!.box; return bottom - top }
        expect(high(start + TURN / 2 + 0.01)).toBeLessThan(high(start) * 0.2)
        expect(high(start + TURN)).toBeCloseTo(high(start), 6)
        expect(high(times.counts[i]!)).toBeCloseTo(high(start), 6)
        // What is closed says only what kind of clue it is.
        for (const { panels } of look(scene, start).cards) expect(panels.slice(i).map((panel) => textsOf(panel))).toEqual([['Số thứ tự', '?'], ['Họ', '?'], ['Chữ cái đầu của tên', '?']].slice(i))
        const earlier = strong(look(scene, start))
        expect(strong(look(scene, start + TURN))).toEqual(earlier)
        const before = look(scene, times.counts[i]! - 0.01)
        for (const card of before.cards) expect(cluesOn(card).at(-1)!.count).toBeNull()
        const later = strong(look(scene, times.counts[i]!))
        const leaving = earlier.filter((number) => !later.includes(number))
        if (leaving.length > 2) {
          // One after the other.
          const alphas = look(scene, (start + TURN + times.counts[i]!) / 2).numbers.filter(({ number }) => leaving.includes(number)).map(({ alpha }) => alpha)
          expect(alphas[0]).toBeLessThan(alphas.at(-1)!)
        }
        expect(strong(look(scene, times.clues[i + 1] ?? times.names[0]! - 0.01))).toEqual(later)
      })
    }
  })
})

describe('the names', () => {
  test.each([1, 2, 4, 12])('each of %i students can be on the card', (count) => {
    const players = mixed(count)
    for (const winner of players) {
      const { scene } = played(players, 1, 8, [winner])
      const { cards, numbers } = look(scene, scene.seconds)
      expect([cards[0]!.panels[0]!.number, textsOf(cards[0]!.panels[0]!).slice(1).join(' ')]).toEqual([winner.number, winner.name])
      expect(numbers.filter(({ ring }) => ring).map(({ number }) => number)).toEqual([winner.number])
      expect(strong(look(scene, scene.seconds))).toEqual([winner.number])
    }
  })

  test.each(CLASSES)('of %i students, after "???" the %i cards show the drawn ones in their order', (count, picks) => {
    for (const seconds of SECONDS) {
      const { scene, times, winners } = played(mixed(count), picks, seconds)
      const guess = look(scene, times.guess)
      const clues = look(scene, times.counts[2]!).cards.map((card) => cluesOn(card).map(({ says }) => says))
      const below = ({ panels }: Picture['cards'][0]) => panels.slice(1).map((panel) => textsOf(panel).join(', '))
      expect(guess.cards.map(({ panels: [name] }) => [name!.open, ...textsOf(name!)])).toEqual(clues.map(() => [false, '???']))
      expect(guess.cards.map(below)).toEqual(clues)
      const named = (time: number) => look(scene, time).cards.flatMap(({ panels: [name], frame }) => (name!.open ? [[name!.number, frame, textsOf(name!).slice(1).join(' ')]] : []))
      times.names.forEach((at, i) => {
        const wanted = (many: number) => winners.slice(0, many).map(({ number, name }) => [number, 'beak', name])
        expect(named(at - TURN / 2 - 0.01)).toEqual(wanted(i))
        expect(named(at)).toEqual(wanted(i + 1))
        const { numbers } = look(scene, at)
        expect(numbers.filter(({ ring }) => ring).map(({ number }) => number).sort()).toEqual(winners.slice(0, i + 1).map(({ number }) => number).sort())
        expect(look(scene, at - 0.01).numbers.filter(({ ring }) => ring)).toHaveLength(i)
        // The clues below stay.
        expect(look(scene, at).cards.map(below)).toEqual(clues)
        // Until the last name everybody who fits a card stays strong.
        if (i < picks - 1) expect(strong(look(scene, at))).toEqual(strong(guess))
      })
      // With the last name others who fit become paler, so the line that explains it is gone.
      const last = times.names.at(-1)!
      expect(look(scene, last - 0.01).legend.map(({ text }) => text)).toEqual([picks > 1 ? 'Ai còn sáng là khớp ít nhất một thẻ' : 'Ai còn sáng là còn khớp'])
      for (const time of [last, last + 0.5, seconds]) expect(look(scene, time).legend).toEqual([])
      const end = look(scene, seconds)
      expect(strong(end)).toEqual(winners.map(({ number }) => number).sort((a, b) => a - b))
      for (const { alpha, number } of end.numbers) if (!winners.some((one) => one.number === number)) expect(alpha).toBe(0.25)
    }
  })
})

describe('nothing is told before a clue says it', () => {
  /** Everything that can be seen, heard and read until a moment, but not at it. */
  const until = ({ beats, cues }: Scene, time: number) => [beats, cues!].map((list) => (list as { at: number }[]).filter(({ at }) => at < time))

  test.each([[2, 1], [2, 2], [3, 1], [4, 1], [12, 1], [12, 2], [12, 3], [35, 1], [35, 3]])('of %i students with %i drawn, results with equal clues are equal until a clue or a name differs', (count, picks) => {
    const players = mixed(count)
    const clues = cluesFor(players)
    /** What has been shown after so many steps: the clues, and then the names one after the other. */
    const reads = (winners: Player[], step: number) => winners.map((one, i) => [...clues.slice(0, step).map(({ read }) => read(one).join()), i < step - 3 ? one.id : ''].join()).join('|')
    const results = picks === 1 ? players.map((one) => [one]) : Array.from({ length: 24 }, () => shuffled(players).slice(0, picks))
    // Also some that agree in everything but the last clues of one card.
    if (picks > 1) results.push(...players.filter((one) => !results[0]!.includes(one)).map((one) => [...results[0]!.slice(1), one]))
    for (const seconds of [8, 20]) {
      const { clues: starts, names } = planTimes(picks, seconds)
      const visible = [0, ...[...starts, ...names.map((at) => at - TURN)].map((at) => at + TURN / 2)]
      const scenes = results.map((winners) => ({ winners, scene: cardPack.prepare(players, winners, seconds) }))
      for (let step = 0; step < 3 + picks; step++) {
        const groups = new Map<string, typeof scenes>()
        for (const one of scenes) groups.set(reads(one.winners, step), [...(groups.get(reads(one.winners, step)) ?? []), one])
        const times = Array.from({ length: 8 }, (_, i) => visible[step]! + ((visible[step + 1]! - visible[step]!) * (i + 1)) / 8 - 1e-6)
        for (const [first, ...others] of groups.values()) {
          for (const time of times) {
            const wanted = look(first!.scene, time).log
            for (const { scene } of others) expect(look(scene, time).log, `step ${step} at ${time}`).toEqual(wanted)
          }
          for (const { scene } of others) expect(until(scene, visible[step + 1]!)).toEqual(until(first!.scene, visible[step + 1]!))
        }
        // And then it can be seen.
        const after = new Set(scenes.map(({ scene }) => look(scene, visible[step + 1]! + 0.01).log.join()))
        expect(after.size).toBe(new Set(results.map((winners) => reads(winners, step + 1))).size)
      }
    }
  })

  test('times, sounds and the pack are the same for everybody', () => {
    const players = mixed(35)
    const scenes = players.map((one) => cardPack.prepare(players, [one], 15))
    for (const { cues, beats } of scenes) {
      expect(cues).toEqual(scenes[0]!.cues)
      expect(beats.map(({ at, urgent }) => [at, urgent])).toEqual(scenes[0]!.beats.map(({ at, urgent }) => [at, urgent]))
    }
  })
})

describe('the turn', () => {
  test('takes as long as the setting, gives the clues the most time and never waits long', () => {
    for (const seconds of SECONDS) for (const picks of [1, 2, 3]) {
      const { scene, times: { two, three, open, clues, counts, guess, names } } = played(mixed(12), picks, seconds)
      expect(scene.seconds).toBe(seconds)
      const visible = [...clues, names[0]! - TURN]
      const each = visible.slice(1).map((at, i) => at - visible[i]!)
      for (const one of each) {
        expect(one).toBeGreaterThan(1)
        for (const level of [two, three - two, open - three]) expect(one).toBeGreaterThan(level * 1.8)
      }
      for (const level of [two, three - two, open - three]) expect(level).toBeGreaterThan(0.35)
      // Once they lie open and before the next one turns over, there is time to read and count.
      counts.forEach((at, i) => expect((clues[i + 1] ?? guess) - at).toBeGreaterThan(0.5))
      expect(clues[0]! - open).toBeGreaterThan(0.25)
      names.slice(1).forEach((at, i) => expect(at - names[i]!).toBeGreaterThan(0.5))
      expect(seconds - names.at(-1)!).toBeGreaterThan(1.3)
      let [last, since] = ['', 0]
      for (let time = 0; time <= seconds; time += 0.05) {
        const now = look(scene, time).log.join()
        if (now !== last) [last, since] = [now, time]
        expect(time - since).toBeLessThan(3)
      }
    }
  })

  test('has a sound when the pack opens and with each clue, light and a shake with the pack, and light with the last name', () => {
    for (const [count, picks] of CLASSES) for (const seconds of SECONDS) {
      const { scene, times } = played(mixed(count), picks, seconds)
      expect(scene.cues).toEqual([
        { at: times.open, sound: 'bump', shake: 0.5, flash: 0.4 },
        ...times.clues.map((at) => ({ at, sound: 'tick' })),
        { at: times.names.at(-1), flash: 0.4 },
      ])
    }
  })

  test('each story text has a picture of its own that shows what it says', () => {
    for (const [count, picks] of CLASSES) for (const seconds of SECONDS) {
      const { scene, times, winners } = played(mixed(count), picks, seconds)
      const { beats } = scene
      expect(beats.map(({ at }) => at)).toEqual([0, times.two, times.three, ...times.counts, times.guess, ...times.names])
      expect(beats.map(({ urgent }) => urgent === true)).toEqual(beats.map((_, i) => i === 2))
      const pictures = beats.map(({ at }) => look(scene, at))
      expect(new Set(pictures.map(({ log }) => log.join())).size).toBe(beats.length)
      ;[/một sao/, /hai sao/, /Ba sao.*số thứ tự/].forEach((words, i) => expect(beats[i]!.text).toMatch(words))
      expect(beats[3]!.text).toContain(' phần họ…')
      expect(beats[4]!.text).toContain(' chữ cái đầu của tên…')
      if (picks === 1) for (const i of [3, 4, 5]) {
        const { count: left } = cluesOn(pictures[i]!.cards[0]!)[i - 3]!
        const before = i > 3 ? cluesOn(pictures[i]!.cards[0]!)[i - 4]!.count : count
        expect(beats[i]!.text).toMatch(left === 1 ? /[Cc]hỉ một em khớp!/ : new RegExp(`${left === before ? 'Vẫn còn' : '^Còn'} ${left} em khớp!`))
        // The question who it is comes only while it is open.
        if (left === 1) expect(beats[i]!.text).not.toMatch(/ai nào|đoán/)
      }
      if (picks > 1) for (const i of [3, 4, 5]) {
        const clear = pictures[i]!.cards.every((card) => cluesOn(card)[i - 3]!.count === 1)
        expect(beats[i]!.text).toMatch(clear ? /^Mỗi thẻ chỉ còn một em khớp!/ : /^Mỗi thẻ còn mấy em khớp\?/)
      }
      const known = pictures[5]!.cards.every((card) => cluesOn(card)[2]!.count === 1)
      expect(beats[6]!.text).toMatch(known ? /cả lớp cùng gọi tên/ : picks > 1 ? /Thẻ nào ghi tên ai/ : new RegExp(`Ai trong ${cluesOn(pictures[5]!.cards[0]!)[2]!.count} em`))
      winners.slice(0, -1).forEach(({ shortName }, i) => expect(beats[7 + i]!.text).toBe(`Thẻ ${i + 1} ghi tên ${shortName}!`))
      const [one, two, three] = winners.map(({ shortName }) => shortName)
      expect(beats.at(-1)!.text).toBe(`Thẻ mời ${[winners[0]!.name, `${one} và ${two}`, `${one}, ${two} và ${three}`][picks - 1]}!`)
      // No text before says a name, a family name or a letter, and none speaks of money or luck.
      for (const { text } of beats.slice(0, 7)) for (const { family, name } of mixed(count)) expect(text.toUpperCase().split(/\P{L}+/u).includes(family) || text.includes(name)).toBe(false)
      for (const { text } of beats) expect(text).not.toMatch(/mua|tiền|may|hiếm|xịn|trúng|thường/i)
    }
  })

  test('the texts for a student who is alone from the first or the second clue on', () => {
    const players = somePlayers(5, (i) => ['Lê An', 'Trần Bình', 'Lê Chi', 'Đỗ Dũng', 'Lê Yến'][i]!)
    const texts = (winner: number, all = players) => cardPack.prepare(all, [all[winner]!], 8).beats.slice(3, 7).map(({ text }) => text)
    expect(texts(0, players.slice(0, 1))).toEqual(['Chỉ một em khớp! Cùng xem thử phần họ…', 'Vẫn chỉ một em khớp! Cùng xem thử chữ cái đầu của tên…', 'Vẫn chỉ một em khớp! Cả lớp biết là ai rồi!', 'Nào, cả lớp cùng gọi tên!'])
    expect(texts(1)).toEqual(['Còn 2 em khớp! Tiếp theo là phần họ…', 'Chỉ một em khớp! Cùng xem thử chữ cái đầu của tên…', 'Vẫn chỉ một em khớp! Cả lớp biết là ai rồi!', 'Nào, cả lớp cùng gọi tên!'])
    expect(texts(0)).toEqual(['Còn 3 em khớp! Tiếp theo là phần họ…', 'Vẫn còn 3 em khớp! Tiếp theo là chữ cái đầu của tên…', 'Chỉ một em khớp! Cả lớp biết là ai rồi!', 'Nào, cả lớp cùng gọi tên!'])
    expect(texts(0, somePlayers(4, () => 'An'))[0]).toBe('Còn 2 em khớp! Tiếp theo là độ dài của tên…')
  })

  test('the texts when each of several cards has one student left, and when only some have', () => {
    const texts = (names: string[], ...winners: number[]) => {
      const players = somePlayers(names.length, (i) => names[i]!)
      return cardPack.prepare(players, winners.map((i) => players[i - 1]!), 8).beats.slice(3, 7).map(({ text }) => text)
    }
    const clear = ['Mỗi thẻ chỉ còn một em khớp! Cùng xem thử phần họ…', 'Mỗi thẻ chỉ còn một em khớp! Cùng xem thử chữ cái đầu của tên…', 'Mỗi thẻ chỉ còn một em khớp! Cả lớp biết là ai rồi!', 'Nào, cả lớp cùng gọi tên!']
    const open = ['Mỗi thẻ còn mấy em khớp? Tiếp theo là phần họ…', 'Mỗi thẻ còn mấy em khớp? Tiếp theo là chữ cái đầu của tên…', 'Mỗi thẻ còn mấy em khớp? Cả lớp cùng đoán nào!', 'Thẻ nào ghi tên ai? Sắp lật rồi…']
    /** The present texts until this clue, then those for a clear case. */
    const from = (clue: number) => [...open.slice(0, clue), ...clear.slice(clue)]
    const five = ['Lê An', 'Trần Bình', 'Phạm Chi', 'Đỗ Dũng', 'Lê Yến']
    expect(texts(['Lê An', 'Lê An'], 1, 2)).toEqual(from(0))
    expect(texts(five, 2, 4)).toEqual(from(1))
    expect(texts(five, 1, 2)).toEqual(from(2)) // the second card is clear before the first one
    // Three cards can't all be clear after the first clue: there are only two kinds of numbers, and in a class of 9 or more each half has at least four students.
    expect(texts(five, 2, 3, 4)).toEqual(from(1))
    expect(texts(five, 1, 2, 3)).toEqual(from(2))
    expect(texts(['Lê An', 'Trần Bình', 'Lê An', 'Đỗ Dũng'], 1, 2)).toEqual(open)
    expect(texts(['Lê An', 'Trần Bình', 'Lê An', 'Đỗ Dũng'], 1, 2, 4)).toEqual(open)
  })
})
