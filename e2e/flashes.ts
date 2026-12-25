import type { Page } from '@playwright/test'

/**
 * Starts to measure how much of a canvas flashes too often, by the limits of WCAG 2.3.1: a flash is
 * a change of relative luminance by 0.1 or more and back, where the darker side is below 0.8. More
 * than three in a second are too many when they cover more than a quarter of 10 degrees of the field of
 * view. Returns a function that gives the largest share so far, from 0 to 1. Works on averages of 8 x 8 px
 * and is a computation, not a certified test.
 *
 * WCAG takes 341 x 256 px for these 10 degrees on a screen of 1024 x 768 px, which is a third of its width
 * and height. How large the field is depends on the size of the screen and its distance, not on how many
 * pixels it has, so the box here is a third of the viewport.
 */
export async function measureFlashes(page: Page, selector = '.picture canvas') {
  await page.evaluate((selector) => {
    const CELL = 8
    const [boxWide, boxHigh] = [Math.round(innerWidth / 3 / CELL), Math.round(innerHeight / 3 / CELL)]
    const small = document.createElement('canvas')
    const ctx = small.getContext('2d', { willReadFrequently: true })!
    const linear = Array.from({ length: 256 }, (_, i) => {
      const x = i / 255
      return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
    })
    let cells: { low: number; high: number; up: boolean | null; changes: number[] }[] = []
    const found = Object.assign(window, { flashes: { share: 0, frames: 0 } }).flashes

    const look = () => {
      requestAnimationFrame(look)
      const canvas = document.querySelector<HTMLCanvasElement>(selector)
      if (!canvas) return
      const [wide, high] = [Math.floor(canvas.clientWidth / CELL), Math.floor(canvas.clientHeight / CELL)]
      if (small.width !== wide || small.height !== high) {
        Object.assign(small, { width: wide, height: high })
        cells = []
      }
      ctx.fillStyle = getComputedStyle(document.body).backgroundColor
      ctx.fillRect(0, 0, wide, high)
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(canvas, 0, 0, wide, high)
      const { data } = ctx.getImageData(0, 0, wide, high)
      const now = performance.now()
      found.frames++
      // Sums over all cells above and to the left, so that any box can be counted at once.
      const sums = new Int32Array((wide + 1) * (high + 1))
      let any = false
      for (let i = 0; i < wide * high; i++) {
        const [r, g, b] = [linear[data[i * 4]!]!, linear[data[i * 4 + 1]!]!, linear[data[i * 4 + 2]!]!]
        const light = 0.2126 * r + 0.7152 * g + 0.0722 * b
        const cell = (cells[i] ??= { low: light, high: light, up: null, changes: [] })
        // `low` and `high` are the extremes since the last change; a new one counts when it is large
        // enough and goes the other way.
        cell.low = Math.min(cell.low, light)
        cell.high = Math.max(cell.high, light)
        const rises = light - cell.low >= 0.1 && cell.low < 0.8
        const falls = cell.high - light >= 0.1 && light < 0.8
        if (rises && cell.up !== true) {
          Object.assign(cell, { up: true, high: light })
          cell.changes.push(now)
        } else if (falls && cell.up !== false) {
          Object.assign(cell, { up: false, low: light })
          cell.changes.push(now)
        }
        while (cell.changes[0]! <= now - 1000) cell.changes.shift()
        const tooMany = cell.changes.length >= 8 ? 1 : 0 // two for each flash
        any ||= tooMany > 0
        const [x, y] = [i % wide, Math.floor(i / wide)]
        const at = (y + 1) * (wide + 1) + x + 1
        sums[at] = tooMany + sums[at - 1]! + sums[at - wide - 1]! - sums[at - wide - 2]!
      }
      if (!any) return
      const [w, h] = [Math.min(boxWide, wide), Math.min(boxHigh, high)]
      for (let y = h; y <= high; y++) {
        for (let x = w; x <= wide; x++) {
          const at = y * (wide + 1) + x
          const count = sums[at]! - sums[at - w]! - sums[at - h * (wide + 1)]! + sums[at - h * (wide + 1) - w]!
          found.share = Math.max(found.share, count / (boxWide * boxHigh))
        }
      }
    }
    requestAnimationFrame(look)
  }, selector)
  return () => page.evaluate(() => (window as any).flashes as { share: number; frames: number })
}
