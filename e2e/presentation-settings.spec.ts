import { expect, test, type Locator, type Page } from '@playwright/test'
import { defaultState } from '../src/state'
import { measureFlashes } from './flashes'
import {
  card, classTab, cut, drawer, finish, lobby, message, openClasses, openDisplaySettings, openResult, openStage, openWithSaved,
  result, saved, seedRandom, stage, withClasses,
} from './helpers'
import {
  contexts, endSentence, ENGLISH, heardNow, LINH, listen, ONLINE, reportVoices, SILENT, spoken, stops, tones, type Sound,
} from './media'

const twelve = Array.from({ length: 12 }, (_, i) => `Trần Văn Em${i + 1}`)
const CLASS = { 'Lớp 6A': twelve }
const QUESTIONS = [
  { subject: 'Toán', text: 'Tính $\\frac{1}{2} + 1$.', answer: 'Bằng $\\frac{3}{2}$.' },
  { subject: 'Sử', text: 'Nêu ý nghĩa.', answer: 'Tự do.' },
]
const run = (page: Page, ms: number) => page.clock.runFor(ms)

// Pitches by which the tests recognize a sound; see src/sound.ts.
const [STORY, URGENT, RESULT, TICK, BEEP, OVER] = [784, 233, 1047, 1500, 880, 440]

/** The page tells that it is hidden, as when the teacher opens another tab. */
const hide = (page: Page) =>
  page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })

test.describe('settings', () => {
  test('all are saved, shown in the drawer, and kept over a reload', async ({ page }) => {
    await page.goto('/')
    await openDisplaySettings(page)
    const { sound, voice, textSize, overscan, shake, reduceFlash, reduceMotion } = drawer(page)
    const switches = [sound, voice, overscan, reduceFlash, reduceMotion]
    const states = () => Promise.all(switches.map((one) => one.getAttribute('aria-checked')))
    expect(await states()).toEqual(['true', 'false', 'false', 'false', 'false'])
    await expect(textSize(100)).toBeChecked()
    await expect(shake).toHaveValue('70')
    for (const one of switches) await one.click()
    await textSize(125).check()
    await shake.focus()
    await page.keyboard.press('ArrowRight')
    await expect(shake).toHaveValue('75')
    await expect(shake).toHaveAttribute('aria-valuetext', '75%')
    await page.reload()
    expect((await saved(page)).settings).toEqual({
      ...defaultState.settings, sound: false, voice: true, textSize: 125, overscan: true, shake: 75, reduceFlash: true, reduceMotion: true,
    })
    await openDisplaySettings(page)
    expect(await states()).toEqual(['false', 'true', 'true', 'true', 'true'])
    await expect(textSize(125)).toBeChecked()
    await expect(shake).toHaveValue('75')
    for (const [key, value] of [['End', '100'], ['Home', '0']] as const) {
      await shake.press(key)
      await expect(shake).toHaveValue(value)
      expect((await saved(page)).settings.shake).toBe(Number(value))
    }
  })

  test('older data, or wrong values, get the defaults and keep the rest', async ({ page }) => {
    const before = JSON.parse(withClasses(CLASS, { settings: { theme: 'dark', turnSeconds: 20 }, questions: QUESTIONS }))
    const { theme, turnSize, turnSeconds, noRepeat, perks, answerSeconds } = before.settings
    const old = { theme, turnSize, turnSeconds, noRepeat, perks, answerSeconds }
    for (const settings of [old, { ...old, shake: 73, textSize: 120, sound: 'no', voice: 1 }]) {
      await openWithSaved(page, JSON.stringify({ ...before, settings }))
      await openDisplaySettings(page)
      await expect(drawer(page).shake).toHaveValue('70')
      await expect(drawer(page).textSize(100)).toBeChecked()
      await expect(drawer(page).sound).toHaveAttribute('aria-checked', 'true')
      await expect(drawer(page).voice).toHaveAttribute('aria-checked', 'false')
      await drawer(page).textSize(125).check() // a change saves everything
      expect(await saved(page)).toEqual({ ...before, settings: { ...before.settings, textSize: 125 } })
    }
  })

  test('the toolbar and the drawer show and change the same sound setting', async ({ page }) => {
    await openStage(page, CLASS)
    for (const place of ['stage', 'lobby']) {
      if (place === 'lobby') await stage(page).back.click()
      await expect(lobby(page).sound).toHaveAttribute('aria-pressed', 'true')
      const icon = await lobby(page).sound.locator('svg').innerHTML()
      await lobby(page).sound.click()
      await expect(lobby(page).sound).toHaveAttribute('aria-pressed', 'false')
      expect(await lobby(page).sound.locator('svg').innerHTML()).not.toBe(icon)
      await openDisplaySettings(page)
      await expect(drawer(page).sound).toHaveAttribute('aria-checked', 'false')
      await drawer(page).sound.click()
      await drawer(page).close.click()
    }
  })
})

test.describe('sound', () => {
  test('a turn has a sound for each story text, ticks, and another sound for the result', async ({ page }) => {
    await listen(page)
    await openStage(page, CLASS)
    expect(await tones(page)).toEqual([])
    await stage(page).start.click()
    const begin = await page.evaluate(() => performance.now())
    await run(page, 8100)
    await expect(result(page).root).toBeVisible()
    const heard = await tones(page)
    const at = (pitch: number) => heard.filter((tone) => tone.pitch === pitch).map(({ from }) => (from - begin) / 1000)
    const story = at(STORY)
    expect(story).toHaveLength(2 + 1) // two calm texts, and one tone of the result has the same pitch
    expect(story[0]).toBeLessThan(0.2)
    expect(Math.abs(story[1]! - 6.8)).toBeLessThan(0.2)
    // Left to chance, between a third and two thirds of the turn.
    expect(at(URGENT)[0]).toBeGreaterThan(2.6)
    expect(at(URGENT)[0]).toBeLessThan(5.4)
    expect(at(TICK).length).toBeGreaterThan(20)
    expect(Math.max(...at(TICK))).toBeLessThan(6.85) // none while the wheel stands still
    expect(at(RESULT)).toHaveLength(1)
    expect(at(RESULT)[0]).toBeGreaterThan(7.99)
  })

  test('off: nothing in a whole turn and clock, also after a reload', async ({ page }) => {
    await listen(page, { voices: [LINH] })
    await page.goto('/')
    await lobby(page).sound.click()
    await page.reload()
    await expect(lobby(page).sound).toHaveAttribute('aria-pressed', 'false')
    await openResult(page, CLASS, { settings: { sound: false }, questions: QUESTIONS })
    await result(page).draw.click()
    await result(page).clockButton.click()
    await run(page, 61_000)
    await expect(result(page).clock).toHaveText('Hết giờ!')
    expect(await tones(page)).toEqual([])
    expect(await spoken(page)).toEqual([])
    expect(await contexts(page)).toBe(0)
  })

  test('turned off during a turn: silent at once, and the turn goes on', async ({ page }) => {
    await listen(page)
    await openStage(page, CLASS)
    await stage(page).start.click()
    expect((await heardNow(page)).tones).toContain(STORY)
    await lobby(page).sound.click()
    expect(await heardNow(page)).toEqual(SILENT)
    const { length } = await tones(page)
    await run(page, 8100)
    await expect(result(page).root).toBeVisible()
    expect(await tones(page)).toHaveLength(length)
  })

  test('nothing is asked of the browser before the first action', async ({ page }) => {
    await listen(page, { voices: [LINH] })
    await openWithSaved(page, withClasses(CLASS, { settings: { voice: true } }))
    await expect(card(page)).toBeVisible()
    expect(await contexts(page)).toBe(0)
    await card(page).click()
    expect(await contexts(page)).toBe(1)
    expect(await tones(page)).toEqual([])
  })

  for (const sound of ['missing', 'throws', 'refuses'] as Sound[]) {
    test(`the browser has no speech and its sound ${sound}: the turn is the same, without an error`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(String(error)))
      page.on('console', (entry) => entry.type() === 'error' && errors.push(entry.text()))
      await listen(page, { sound, voices: null })
      await openStage(page, CLASS, { settings: { voice: true }, questions: QUESTIONS })
      await stage(page).start.click()
      await run(page, 7800)
      await expect(result(page).root).toHaveCount(0)
      await run(page, 300)
      await expect(result(page).names).toHaveCount(1)
      // What waits for a browser that never starts must not pile up.
      expect((await heardNow(page)).tones.length).toBeLessThanOrEqual(4)
      await result(page).draw.click()
      await result(page).clockButton.click()
      await run(page, 61_000)
      await expect(result(page).clock).toHaveText('Hết giờ!')
      expect(errors).toEqual([])
    })
  }

  test('real sound of the browser: something is to be heard, and nothing after leaving', async ({ page }) => {
    await page.addInitScript(() => {
      const connect = AudioNode.prototype.connect as (...args: any[]) => any
      AudioNode.prototype.connect = function (this: AudioNode, ...args: any[]) {
        const [to] = args
        if (to instanceof AudioDestinationNode) {
          // Between the app and the loudspeaker.
          const meter = ((window as any).meter ??= new AnalyserNode(to.context, { fftSize: 2048 }))
          connect.call(meter, to)
          return connect.call(this, meter)
        }
        return connect.apply(this, args)
      }
      Object.assign(window, {
        level: () => {
          const wave = new Float32Array(2048)
          ;(window as any).meter?.getFloatTimeDomainData(wave)
          return Math.max(...wave.map(Math.abs))
        },
      })
    })
    const level = () => page.evaluate(() => (window as any).level() as number)
    await openWithSaved(page, withClasses(CLASS))
    await card(page).click()
    await stage(page).start.click()
    await expect.poll(level, { intervals: [10] }).toBeGreaterThan(0.02)
    await stage(page).back.click()
    await expect.poll(level, { intervals: [10] }).toBe(0)
    await page.waitForTimeout(300)
    expect(await level()).toBe(0)
  })
})

test.describe('silence', () => {
  const both = { voices: [LINH] }
  const withVoice = { settings: { voice: true } }

  for (const way of ['back to the lobby', 'another class', 'the settings', 'a hidden page'] as const) {
    test(`during a turn: ${way}`, async ({ page }) => {
      await listen(page, both)
      await openStage(page, { ...CLASS, 'Lớp 7B': ['Vũ Chi'] }, withVoice)
      await stage(page).start.click()
      const before = await heardNow(page)
      expect(before.tones).toContain(STORY)
      expect(before.voice).toContain('Vòng quay gọi tên')
      if (way === 'back to the lobby') await stage(page).back.click()
      else if (way === 'a hidden page') await hide(page)
      else await lobby(page).settings.click()
      expect(await heardNow(page)).toEqual(SILENT)
      if (way === 'a hidden page') return // the browser then sends no pictures, which stops the turn
      if (way === 'another class') await classTab(page).select.selectOption('Lớp 7B')
      const [{ length }, sentences] = [await tones(page), await spoken(page)]
      await run(page, 20_000)
      expect(await tones(page)).toHaveLength(length)
      expect(await spoken(page)).toEqual(sentences)
      if (way !== 'the settings') return
      await drawer(page).close.click()
      await run(page, 8100)
      await expect(result(page).root).toBeVisible()
      expect((await tones(page)).length).toBeGreaterThan(length)
      expect(await spoken(page)).toHaveLength(2)
    })
  }

  for (const way of ['close', 'Esc', 'record', 'next', 'a hidden page'] as const) {
    test(`while the names are read out: ${way}`, async ({ page }) => {
      await listen(page, both)
      await openResult(page, CLASS, withVoice)
      const before = await heardNow(page)
      expect(before.tones).toContain(RESULT)
      expect(before.voice).toContain('Trần Văn Em')
      if (way === 'a hidden page') await hide(page)
      else if (way === 'Esc') await page.keyboard.press('Escape')
      else await result(page)[way].click()
      const after = await heardNow(page)
      if (way === 'next') {
        // The next turn has begun with its own sounds.
        expect(after.tones).not.toContain(RESULT)
        expect(after.voice).toContain('Vòng quay gọi tên')
      } else {
        expect(after).toEqual(SILENT)
      }
    })
  }

  test('choosing a card, a question and a grade does not repeat sound or names', async ({ page }) => {
    await listen(page, both)
    await openResult(page, CLASS, { ...withVoice, questions: QUESTIONS })
    const [{ length }, sentences] = [await tones(page), await spoken(page)]
    await result(page).cards.first().click()
    await result(page).draw.click()
    await result(page).grade(10).click()
    await run(page, 2000)
    expect(await tones(page)).toHaveLength(length)
    expect(await spoken(page)).toEqual(sentences)
    expect((await heardNow(page)).voice).toBe(sentences[1]!.text) // nor does it stop them
  })
})

test.describe('answer clock', () => {
  async function openClock(page: Page) {
    await listen(page)
    await openResult(page, CLASS, { questions: QUESTIONS })
    await result(page).draw.click()
    await run(page, 1000)
    await result(page).clockButton.click()
    const [begin, { length }] = [await page.evaluate(() => performance.now()), await tones(page)]
    return async () => (await tones(page)).slice(length).map(({ pitch, from }) => [pitch, Math.round((from - begin) / 100) / 10])
  }
  const beeps = [[BEEP, 55], [BEEP, 56], [BEEP, 57], [BEEP, 58], [BEEP, 59]]

  test('a beep in each of the last five seconds, and another tone at the end', async ({ page }) => {
    const heard = await openClock(page)
    await run(page, 54_900)
    expect(await heard()).toEqual([])
    await run(page, 4900)
    expect(await heard()).toEqual(beeps)
    await run(page, 300)
    expect(await heard()).toEqual([...beeps, [OVER, 60], [330, 60]])
    expect((await heardNow(page)).tones).toContain(OVER) // its own end does not cut it off
    await run(page, 10_000)
    expect(await heard()).toHaveLength(7)
  })

  test('a pause is silent at once, and does not repeat the last beep', async ({ page }) => {
    const heard = await openClock(page)
    await run(page, 56_020)
    expect((await heardNow(page)).tones).toEqual([BEEP])
    await result(page).clockButton.click()
    expect(await heardNow(page)).toEqual(SILENT)
    await run(page, 5000)
    expect(await heard()).toEqual(beeps.slice(0, 2))
    await result(page).clockButton.click()
    await run(page, 900)
    expect(await heard()).toEqual(beeps.slice(0, 2))
    await run(page, 200)
    expect(await heard()).toHaveLength(3)
  })

  test('a pause that comes after the end, but before the clock has noticed it, does not swallow the final tone', async ({ page }) => {
    const heard = await openClock(page)
    await run(page, 59_900)
    await result(page).clockButton.evaluate((button) => {
      const now = performance.now.bind(performance)
      performance.now = () => now() + 150 // a busy computer
      ;(button as HTMLElement).click()
      performance.now = now
    })
    await run(page, 200)
    expect(await heard()).toEqual([...beeps, [OVER, 60], [330, 60]])
    await expect(result(page).clock).toHaveText('Hết giờ!')
    await expect(result(page).clockButton).toHaveText('Đếm lại')
  })

  for (const way of ['close', 'Esc', 'record', 'other', 'clockButton'] as const) {
    test(`the final tone ends at once (${way})`, async ({ page }) => {
      await openClock(page)
      await run(page, 60_100)
      expect((await heardNow(page)).tones).toContain(OVER)
      if (way === 'Esc') await page.keyboard.press('Escape')
      else await result(page)[way].click()
      expect(await heardNow(page)).toEqual(SILENT)
    })
  }
})

test.describe('voice', () => {
  const on = { settings: { voice: true, turnSize: 3 } } as const

  test('is off by default', async ({ page }) => {
    await listen(page, { voices: [LINH] })
    await openResult(page, CLASS)
    expect(await spoken(page)).toEqual([])
  })

  test('opens the turn, and reads out the names of the result only when it is shown', async ({ page }) => {
    await listen(page, { voices: [LINH] })
    await openStage(page, CLASS, on)
    await stage(page).start.click()
    for (let i = 0; i < 79; i++) {
      await run(page, 100)
      expect(await result(page).root.count()).toBe(0)
      const sentences = await spoken(page)
      expect(sentences).toHaveLength(1)
      expect(sentences[0]!.text).toContain('Vòng quay gọi tên')
      for (const { text } of sentences) expect(text).not.toMatch(/Trần|Em\d/)
    }
    await run(page, 200)
    await expect(result(page).names).toHaveCount(3)
    const names = (await result(page).names.allTextContents()).map((text) => text.replace(/^Số \d+ /, ''))
    const [, last, ...more] = await spoken(page)
    expect(more).toEqual([])
    expect(last!.text).toBe(`Mời ba em lên bảng: ${names[0]}, ${names[1]} và ${names[2]}.`)
  })

  test('two picked students with one name are told apart', async ({ page }) => {
    await listen(page, { voices: [LINH] })
    await openResult(page, { 'Lớp 6A': ['Lê An', 'Lê An'] }, { settings: { voice: true, turnSize: 2 } })
    expect((await spoken(page))[1]!.text).toMatch(/^Mời hai em lên bảng: Lê An \(số \d\) và Lê An \(số \d\)\.$/)
  })

  test('an online voice gets no text, whatever else the browser has', async ({ page }) => {
    await listen(page, { voices: [ONLINE, ENGLISH] })
    await openResult(page, CLASS, on)
    await expect(result(page).names).toHaveCount(3)
    expect(await spoken(page)).toEqual([])
    await result(page).close.click()
    // A voice that does not say where it works is not trusted either.
    await reportVoices(page, [{ name: 'Lạ', lang: 'vi-VN' } as any])
    await stage(page).start.click()
    await finish(page)
    expect(await spoken(page)).toEqual([])
  })

  for (const lang of ['vi-VN', 'vi_VN', 'vi']) {
    test(`among several only the Vietnamese one on the device speaks (${lang})`, async ({ page }) => {
      await listen(page, { voices: [ONLINE, ENGLISH, { ...LINH, lang }] })
      await openResult(page, CLASS, on)
      expect((await spoken(page)).map(({ voice }) => voice)).toEqual(['Linh', 'Linh'])
    })
  }

  test('a voice that disappears during the turn is not replaced by an online one', async ({ page }) => {
    await listen(page, { voices: [ONLINE, LINH] })
    await openStage(page, CLASS, on)
    await stage(page).start.click()
    await reportVoices(page, [ONLINE])
    await finish(page)
    await expect(result(page).names).toHaveCount(3)
    expect(await spoken(page)).toHaveLength(1)
  })

  test('without a voice the switch says so; the text goes when a voice is reported late', async ({ page }) => {
    await listen(page, { voices: [] })
    await openStage(page, CLASS)
    await openDisplaySettings(page)
    const { voice, close } = drawer(page)
    await expect(voice).toHaveAccessibleDescription(/chưa có giọng đọc tiếng Việt.*vẫn chạy.*không được dùng/)
    await voice.click()
    await reportVoices(page, [ONLINE])
    await expect(voice).toHaveAccessibleDescription(/chưa có giọng đọc/)
    await reportVoices(page, [ONLINE, LINH])
    await expect(voice).toHaveAccessibleDescription('')
    await close.click()
    await stage(page).start.click()
    expect((await heardNow(page)).voice).toContain('Vòng quay gọi tên')
  })

  test('voices the browser does not tell of are found when the settings open', async ({ page }) => {
    await listen(page, { voices: [] })
    await openStage(page, CLASS)
    await reportVoices(page, [LINH], { tell: false })
    await openDisplaySettings(page)
    await expect(drawer(page).voice).toHaveAccessibleDescription('')
  })

  for (const how of ['onend', 'onerror'] as const) {
    test(`a sentence that is over (${how}) is not stopped again before the names`, async ({ page }) => {
      await listen(page, { voices: [LINH] })
      await openStage(page, CLASS, on)
      await stage(page).start.click()
      await endSentence(page, how)
      await finish(page)
      await expect(result(page).names).toHaveCount(3)
      expect(await spoken(page)).toHaveLength(2)
      expect(await stops(page)).toBe(0)
      await result(page).close.click()
      expect(await stops(page)).toBe(1)
    })
  }

  test('turned off while it speaks: it stops, and sound goes on', async ({ page }) => {
    await listen(page, { voices: [LINH] })
    await openResult(page, CLASS, on)
    expect((await heardNow(page)).voice).not.toBeNull()
    // The settings cannot be reached behind a result, but another window can change them.
    await page.evaluate(() => {
      const key = Object.keys(localStorage)[0]!
      const data = JSON.parse(localStorage.getItem(key)!)
      data.settings.voice = false
      localStorage.setItem(key, JSON.stringify(data))
      dispatchEvent(new StorageEvent('storage'))
    })
    const { tones, voice } = await heardNow(page)
    expect(voice).toBeNull()
    expect(tones).toContain(RESULT)
  })
})

test.describe('shake, flash and motion', () => {
  const pixels = (page: Page) =>
    stage(page).picture.evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL())
  /** Whether the picture just after a stop differs from the one half a second later. */
  async function stirs(page: Page, settings: object) {
    await openStage(page, CLASS, { settings })
    await stage(page).start.click()
    await run(page, 6900)
    const controls = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('.live, .banner, .stage-header button, .picture')].map((one) => JSON.stringify(one.getBoundingClientRect())),
      )
    const [picture, places] = [await pixels(page), await controls()]
    await run(page, 500)
    expect(await controls()).toEqual(places)
    return picture !== (await pixels(page))
  }

  for (const [settings, expected] of [
    [{ shake: 100, reduceFlash: true }, true],
    [{ shake: 5, reduceFlash: true }, true],
    [{ shake: 0, reduceFlash: true }, false],
    [{ shake: 0, reduceFlash: false }, true],
    [{ shake: 100, reduceFlash: false, reduceMotion: true }, false],
  ] as const) {
    test(`a stop of the wheel ${expected ? 'stirs' : 'does not stir'} the picture with ${JSON.stringify(settings)}`, async ({ page }) => {
      expect(await stirs(page, settings)).toBe(expected)
    })
  }

  for (const source of ['none', 'app', 'system'] as const) {
    test(`a stop ${source === 'none' ? 'lights up the wheel, not the empty space around it' : 'lights up nothing'}, less motion is asked for by: ${source}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: source === 'system' ? 'reduce' : 'no-preference' })
      await openStage(page, CLASS, { settings: { shake: 0, reduceMotion: source === 'app' } })
      await stage(page).start.click()
      const look = () =>
        stage(page).picture.evaluate((element) => {
          const canvas = element as HTMLCanvasElement
          const at = (x: number, y: number) => [...canvas.getContext('2d')!.getImageData(x, y, 1, 1).data]
          const [r, g, b] = at(Math.round(canvas.width / 2), Math.round(canvas.height / 2)) // the hub, which looks the same at any angle
          return { corner: at(2, 2)[3], hub: r! + g! + b! }
        })
      const usual = await look()
      expect(usual.corner).toBe(0)
      await run(page, 6900)
      const { corner, hub } = await look()
      expect(corner).toBe(0)
      if (source === 'none') expect(hub).toBeGreaterThan(usual.hub + 30)
      else expect(hub).toBe(usual.hub) // a still picture would stay lit up
    })
  }

  for (const source of ['none', 'app', 'system'] as const) {
    test(`cards and drawer ${source === 'none' ? 'move' : 'do not move'} when less motion is asked for by: ${source}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: source === 'system' ? 'reduce' : 'no-preference' })
      await openResult(page, CLASS, { settings: { reduceMotion: source === 'app' } })
      await result(page).cards.first().click()
      const animation = (one: Locator) => one.evaluate((element) => getComputedStyle(element).animationName)
      expect((await animation(result(page).cards.first())) === 'none').toBe(source !== 'none')
      await result(page).close.click()
      await openDisplaySettings(page)
      expect((await animation(drawer(page).root)) === 'none').toBe(source !== 'none')
      const note = source === 'system' ? /Hệ điều hành/ : source === 'app' ? /đứng yên/ : ''
      await expect(drawer(page).reduceMotion).toHaveAccessibleDescription(note)
    })
  }

  for (const [count, theme, width, height] of [
    [3, 'light', 1280, 720], [12, 'dark', 1280, 720], [60, 'light', 1280, 720], [60, 'light', 1920, 1080], [60, 'light', 1400, 1050],
  ] as const) {
    test(`the strongest effects stay within the limit for flashing (${count} students, ${theme}, ${width} x ${height})`, async ({ page }) => {
      test.slow()
      await page.setViewportSize({ width, height })
      await seedRandom(page, 100)
      const names = Array.from({ length: count }, (_, i) => `Nguyễn Hoàng Phương${i}`)
      await openStage(page, { 'Lớp 6A': names }, { settings: { shake: 100, turnSize: 3, theme } })
      const flashes = await measureFlashes(page)
      await stage(page).start.click()
      await run(page, 8100)
      await expect(result(page).root).toBeVisible()
      const { share, frames } = await flashes()
      expect(frames).toBeGreaterThan(400)
      expect(share).toBeLessThan(0.25)
    })
  }

  test('the measurement finds a picture that flashes four times a second, and not one that does so three times', async ({ page }) => {
    await openStage(page, CLASS)
    for (const [rate, expected] of [[4, 1], [3, 0]] as const) {
      await page.evaluate((rate) => {
        document.querySelector('#blink')?.remove()
        const canvas = document.createElement('canvas')
        Object.assign(canvas, { id: 'blink', width: 480, height: 300 })
        canvas.style.cssText = 'position: fixed; inset: 0; width: 480px; height: 300px'
        document.body.append(canvas)
        const ctx = canvas.getContext('2d')!
        const start = performance.now()
        const blink = () => {
          if (!canvas.isConnected) return
          ctx.fillStyle = Math.floor(((performance.now() - start) / 1000) * rate * 2) % 2 ? '#fff' : '#000'
          ctx.fillRect(0, 0, 480, 300)
          requestAnimationFrame(blink)
        }
        blink()
      }, rate)
      const flashes = await measureFlashes(page, '#blink')
      await run(page, 3000)
      expect((await flashes()).share).toBeCloseTo(expected, 1)
    }
  })
})

test.describe('text size and margin', () => {
  const sizeOf = (one: Locator) => one.evaluate((element) => parseFloat(getComputedStyle(element).fontSize))

  for (const [width, height] of [[1280, 720], [1920, 1080]] as const) {
    test(`125 and 150% are really that much larger at ${width} x ${height}`, async ({ page }) => {
      test.slow()
      await page.setViewportSize({ width, height })
      const measure = async (textSize: 100 | 125 | 150) => {
        await openStage(page, { 'Lớp 6A': ['Lê An'] }, { settings: { textSize }, questions: QUESTIONS })
        const { root, start, banner, live } = stage(page)
        const { names, record, cardStatus, clock, question } = result(page)
        const sizes = [
          await sizeOf(root.getByRole('heading', { level: 1 })), await sizeOf(root.locator('.stage-title p')), await sizeOf(start),
        ]
        await start.click()
        sizes.push(await sizeOf(banner), await sizeOf(live))
        await finish(page)
        sizes.push(await sizeOf(names.first()), await sizeOf(record), await sizeOf(cardStatus))
        await result(page).draw.click()
        sizes.push(await sizeOf(question), await sizeOf(clock), await sizeOf(names.first()))
        return sizes
      }
      const usual = await measure(100)
      for (const textSize of [125, 150] as const) {
        const factors = (await measure(textSize)).map((size, i) => Number((size / usual[i]!).toFixed(2)))
        // The live name, the fifth, grows less, so that the picture keeps its size.
        expect(factors).toEqual(usual.map((_, i) => (i === 4 ? 1.25 : textSize / 100)))
      }
    })
  }

  /** The size at which each text was last drawn in a picture. */
  const watchLabels = (page: Page) =>
    page.addInitScript(() => {
      const sizes: Record<string, number> = {}
      const { fillText } = CanvasRenderingContext2D.prototype
      CanvasRenderingContext2D.prototype.fillText = function (text, ...rest) {
        sizes[text] = parseFloat(/([\d.]+)px/.exec(this.font)![1]!)
        fillText.call(this, text, ...rest)
      }
      Object.assign(window, { sizes })
    })
  const labels = (page: Page) => page.evaluate(() => Object.values((window as any).sizes as Record<string, number>))

  for (const [width, height] of [[1280, 720], [1536, 730], [1920, 1080]] as const) {
    for (const overscan of [false, true]) {
      test(`larger text does not make the names on the wheel smaller (${width} x ${height}${overscan ? ', margin' : ''})`, async ({ page }) => {
        test.slow()
        await watchLabels(page)
        await page.setViewportSize({ width, height })
        for (const count of [3, 12, 35]) {
          const names = Array.from({ length: count }, (_, i) => `Nguyễn Minh Anh${i}`)
          const measure = async (textSize: 100 | 125 | 150) => {
            await openStage(page, { 'Lớp 6A': names }, { settings: { textSize, overscan } })
            const sizes = await labels(page)
            expect(sizes).toHaveLength(count)
            return Math.min(...sizes)
          }
          const usual = await measure(100)
          for (const textSize of [125, 150] as const) expect(await measure(textSize)).toBeGreaterThanOrEqual(usual * 0.95)
        }
      })
    }
  }

  test('short names on the wheel grow with the text size, up to that of a small screen', async ({ page }) => {
    await watchLabels(page)
    const measure = async (textSize: 100 | 125 | 150, width: number, height: number) => {
      await page.setViewportSize({ width, height })
      await openStage(page, { 'Lớp 6A': ['An', 'Bê', 'Chi'] }, { settings: { textSize } })
      return Math.min(...(await labels(page)))
    }
    for (const [width, height, most] of [[1280, 720, 1.5], [320, 640, 1.25]] as const) {
      const usual = await measure(100, width, height)
      expect((await measure(125, width, height)) / usual).toBeGreaterThan(1.18)
      const factor = (await measure(150, width, height)) / usual
      expect(factor).toBeGreaterThan(most * 0.95)
      expect(factor).toBeLessThan(most * 1.05)
    }
  })

  test('on a small screen text grows to 125%, and the settings say so only where it applies', async ({ page }) => {
    await page.goto('/')
    await openDisplaySettings(page)
    const title = drawer(page).root.getByRole('heading', { name: 'Cài đặt' })
    const note = drawer(page).root.getByText('chỉ lớn đến 125%')
    const usual = await sizeOf(title)
    for (const [width, height, isSmall] of [[1280, 720, false], [640, 700, true], [641, 481, false], [900, 480, true]] as const) {
      await page.setViewportSize({ width, height })
      for (const textSize of [100, 125, 150] as const) {
        await drawer(page).textSize(textSize).check()
        expect(await sizeOf(title)).toBeCloseTo((usual * (isSmall ? Math.min(textSize, 125) : textSize)) / 100)
        await expect(note).toBeVisible({ visible: isSmall && textSize === 150 })
      }
    }
  })

  const usualNames = ['Lê Ngọc Bảo Trân', 'Trần Thị Bích Ngọc', 'Phạm Gia Hân']
  for (const [width, height] of [[1280, 720], [1536, 730]] as const) {
    for (const textSize of [125, 150] as const) {
      for (const overscan of [false, true]) {
        test(`${textSize}%${overscan ? ' with margin' : ''} at ${width} x ${height}: cards, grades and last buttons in view without scrolling`, async ({ page }) => {
          test.slow()
          await page.setViewportSize({ width, height })
          const text = 'Đọc đoạn thơ sau và cho biết tác giả dùng biện pháp tu từ nào. '.repeat(8)
          for (const turnSize of [1, 2, 3] as const) {
            await openResult(page, { 'Lớp 6A': usualNames.slice(0, turnSize) }, { settings: { textSize, overscan, turnSize }, questions: [{ text }] })
            const { root, names, cards, record, next, close, draw, question, grade } = result(page)
            /** In the dialog, on top, and never scrolled. */
            const inView = async (parts: Locator[]) => {
              expect(await root.evaluate((element) => element.scrollTop)).toBe(0)
              for (const part of parts) {
                await expect(part).toBeInViewport({ ratio: 0.98 })
                const covered = await part.evaluate((element) => {
                  const { left, right, top, bottom } = element.getBoundingClientRect()
                  return [top + 4, bottom - 4].some((y) => !element.contains(document.elementFromPoint((left + right) / 2, y)))
                })
                expect(covered).toBe(false)
              }
            }
            await inView([...(await cards.all()), record, next, close])
            // A card that has the focus is not covered by the row below it.
            for (let i = 0; i < 3; i++) {
              await page.keyboard.press('Tab')
              await expect(cards.nth(i)).toBeFocused()
              await inView([cards.nth(i)])
            }
            await draw.click()
            const lines = () =>
              question.evaluate((element) => {
                const { paddingTop, lineHeight } = getComputedStyle(element)
                return (element.clientHeight - parseFloat(paddingTop)) / parseFloat(lineHeight)
              })
            const last = [grade(10), grade(8), grade(0), record, next, close]
            await inView([...(await names.all()), ...(await cards.all()), ...last])
            expect(await lines()).toBeGreaterThan(overscan ? 2 : 2.8)
            await cards.first().click()
            expect(await root.evaluate((element) => element.contains(document.activeElement) && document.activeElement !== element)).toBe(true)
            await grade(10).click()
            await expect(result(page).status).toContainText('Đã lưu')
            await inView([...(await names.all()), ...last])
            expect(await lines()).toBeGreaterThan(2.5)
          }
        })
      }
    }
  }

  test('a card that gets the focus does not lie under the last buttons, also when the result scrolls', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 500 })
    await openResult(page, { 'Lớp 6A': usualNames }, { settings: { textSize: 150, turnSize: 3 } })
    const { root, cards, record } = result(page)
    expect(await root.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeGreaterThan(20)
    await page.keyboard.press('Tab')
    await expect(cards.first()).toBeFocused()
    const [low, row] = [(await cards.first().boundingBox())!, (await record.boundingBox())!]
    expect(low.y + low.height).toBeLessThanOrEqual(row.y)
  })

  test('the choice changes the open page at once', async ({ page }) => {
    await page.goto('/')
    await openDisplaySettings(page)
    const title = drawer(page).root.getByRole('heading', { name: 'Cài đặt' })
    const usual = await sizeOf(title)
    await drawer(page).textSize(150).check()
    expect(await sizeOf(title)).toBeCloseTo(usual * 1.5)
    await expect(drawer(page).textSize(150)).toBeInViewport()
  })

  test('with the margin everything keeps its distance from all edges', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 })
    await openStage(page, CLASS, { settings: { overscan: true, turnSize: 3 }, questions: QUESTIONS })
    const [x, y] = [75, 43]
    const inside = async (...parts: Locator[]) => {
      for (const part of parts) {
        const box = (await part.boundingBox())!
        expect(box.x).toBeGreaterThanOrEqual(x)
        expect(box.y).toBeGreaterThanOrEqual(y)
        expect(box.x + box.width).toBeLessThanOrEqual(1920 - x)
        expect(box.y + box.height).toBeLessThanOrEqual(1080 - y)
      }
    }
    const { root, start } = stage(page)
    await inside(root)
    await lobby(page).settings.click()
    await drawer(page).root.evaluate((element) => Promise.all(element.getAnimations().map(({ finished }) => finished)))
    await inside(drawer(page).root)
    await drawer(page).close.click()
    await start.click()
    await finish(page)
    await inside(result(page).root)
    await result(page).draw.click()
    await inside(result(page).root)
    await result(page).record.click()
    await inside(message(page))
    await stage(page).back.click()
    // The lobby can be higher than the screen: its top keeps the distance at first, its end after scrolling.
    const edges = () => page.locator('.lobby').evaluate((element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect()
      return { left, right: innerWidth - right, top, bottom: innerHeight - bottom }
    })
    const first = await edges()
    for (const side of [first.left, first.right]) expect(side).toBeGreaterThanOrEqual(x)
    expect(first.top).toBeGreaterThanOrEqual(y)
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    expect((await edges()).bottom).toBeGreaterThanOrEqual(y)
  })

  const long = ['Nguyễn Phan Hoàng Gia Bảo Long Thành Đạt', 'Trần Lê Nguyễn Phương Quỳnh Anh Thư', 'Nguyễnphươngquỳnhanhthưtrầnlênguyễn']
  const reach = async (controls: Locator[]) => {
    for (const control of controls) {
      await control.evaluate((element) => element.scrollIntoView({ block: 'center' }))
      // The name list can be higher than the part of the drawer that scrolls, and with a wide font a
      // game card higher than a phone. Scrolling shows them in parts.
      const high = await control.evaluate((element) => element.matches('textarea') || element.clientHeight > innerHeight * 0.8)
      await expect(control).toBeInViewport({ ratio: high ? 0.5 : 0.98 })
    }
  }
  const noSideways = (page: Page, selector: string) =>
    expect
      .poll(() => page.locator(selector).evaluate((element) => element.scrollWidth - element.clientWidth), { message: selector })
      .toBeLessThanOrEqual(0)

  for (const [width, height] of [[320, 640], [568, 320], [1280, 720], [1536, 730], [1920, 1080]] as const) {
    for (const [textSize, overscan] of [[125, false], [150, false], [150, true]] as const) {
      const name = `${textSize}%${overscan ? ' with margin' : ''} at ${width} x ${height}`
      const settings = { textSize, overscan, turnSize: 3 } as const
      const [x, y] = overscan ? [width * 0.042, height * 0.042] : [0, 0]

      test(`${name}: stage, result and question`, async ({ page }) => {
        test.slow()
        await page.setViewportSize({ width, height })
        await openStage(page, { ['Lớp ' + 'M'.repeat(12)]: long }, { settings, questions: QUESTIONS })
        const fits = async () => {
          expect(await cut(page, x, y)).toEqual([])
          expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0)
          await noSideways(page, 'html')
          const [bar, line] = [(await stage(page).root.locator('.stage-bar').boundingBox())!, (await stage(page).progress.boundingBox())!]
          expect((await stage(page).banner.boundingBox())!.height).toBeLessThanOrEqual(bar.height)
          expect(bar.y + bar.height).toBeLessThanOrEqual(line.y + 0.5)
          expect((await stage(page).picture.boundingBox())!.height).toBeGreaterThanOrEqual(width > 600 ? 200 : 150)
        }
        await fits()
        const { theme, sound, settings: settingsButton } = lobby(page)
        await reach([stage(page).back, theme, sound, settingsButton, stage(page).start])
        await stage(page).start.click()
        for (let i = 0; i < 5; i++) {
          await run(page, 1550)
          await fits()
        }
        await run(page, 400)
        const { root, names, cards, record, next, close, draw, clock, clockButton, other, question, answer, grade } = result(page)
        const inResult = async (controls: Locator[]) => {
          expect(await cut(page, x, y, '.result, .result *')).toEqual([])
          await noSideways(page, '.result')
          // Beside a question a chosen card can give way to it.
          const shown = (await question.count()) ? [] : await cards.all()
          await reach([...(await names.all()), ...shown, record, next, close, ...controls])
        }
        await inResult([draw])
        await cards.first().click()
        await cards.first().evaluate((one) => Promise.all(one.getAnimations().map(({ finished }) => finished)))
        await inResult([draw])
        await draw.click()
        await answer.click()
        await grade(10).click()
        await expect(result(page).status).toContainText('Đã lưu')
        await inResult([clock, clockButton, other, question, answer, grade(10), grade(8), grade(0)])
        const box = (await root.boundingBox())!
        expect(box.y).toBeGreaterThanOrEqual(y)
        expect(box.y + box.height).toBeLessThanOrEqual(height - y)
      })

      test(`${name}: lobby and settings`, async ({ page }) => {
        await page.setViewportSize({ width, height })
        await openClasses(page, { ['Lớp ' + 'M'.repeat(12)]: long }, { settings, questions: QUESTIONS })
        const { root, close, classTab: first, questionTab: second, displayTab } = drawer(page)
        await root.evaluate((element) => Promise.all(element.getAnimations().map(({ finished }) => finished)))
        for (const tab of [first, second, displayTab]) {
          await tab.click()
          if (tab === first) await classTab(page).designation.click()
          await noSideways(page, '.drawer-body')
          await reach([close, tab, ...(await root.locator('.drawer-body').locator('button:visible, input:visible, textarea:visible, select:visible, summary').all())])
        }
        await close.click()
        await noSideways(page, 'html')
        await reach([...(await page.locator('main').locator('button, input, select').all())])
        const { left, right } = await page.locator('.lobby').evaluate((element) => {
          const { left, right } = element.getBoundingClientRect()
          return { left, right }
        })
        expect(left).toBeGreaterThanOrEqual(x - 0.5) // parts of a pixel
        expect(right).toBeLessThanOrEqual(width - x + 0.5)
      })
    }
  }
})
