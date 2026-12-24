import type { Scene } from './games'

/** Returns a function that draws the scene at a time, sharply in the present size of the canvas. */
export function scenePainter(canvas: HTMLCanvasElement, scene: Scene) {
  const ctx = canvas.getContext('2d')!
  const style = getComputedStyle(canvas)
  const color = (name: string) => style.getPropertyValue(`--${name}`)
  const fillText = textCopier(ctx)

  return (time: number) => {
    const { clientWidth: width, clientHeight: height } = canvas
    if (width === 0 || height === 0) return
    const [pixelsX, pixelsY] = [width, height].map((size) => Math.round(size * devicePixelRatio))
    // Setting the size allocates new memory, so not for every picture.
    if (canvas.width !== pixelsX) canvas.width = pixelsX!
    if (canvas.height !== pixelsY) canvas.height = pixelsY!
    // Whatever a picture leaves behind, such as a clip or transparency, ends with it.
    ctx.save()
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
    ctx.clearRect(0, 0, width, height)
    scene.draw({ ctx, width, height, color, fillText }, time)
    ctx.restore()
  }
}

/**
 * Letters are expensive to draw at a new angle or scale each time. So each text is drawn once, and
 * again only when its style changes or it would be blurred, and then copied.
 */
function textCopier(ctx: CanvasRenderingContext2D) {
  interface Copy {
    shift: number
    style?: string
    draw?: (x: number, y: number) => void
  }
  const copies = new Map<string, Copy>()

  return (text: string, x: number, y: number, maxWidth?: number) => {
    const { a, b } = ctx.getTransform()
    let copy = copies.get(text)
    // Spread evenly from 0 to 1, so that a zoom does not need all new copies in the same picture.
    if (!copy) copies.set(text, (copy = { shift: (copies.size * 0.618) % 1 }))
    // 1.2 to 1.7 times as fine as the screen: sharp at any angle, and a zoom needs few new copies.
    const steps = Math.log2(Math.hypot(a, b)) * 2 + 0.5
    const scale = 2 ** ((Math.ceil(steps - copy.shift) + copy.shift) / 2)
    const { font, fillStyle, textAlign, textBaseline } = ctx
    const style = [scale, font, fillStyle, textAlign, textBaseline, maxWidth].join()
    if (copy.style !== style) {
      const box = ctx.measureText(text)
      const left = box.actualBoundingBoxLeft + 1
      const top = box.actualBoundingBoxAscent + 1
      const picture = document.createElement('canvas')
      picture.width = Math.ceil((left + box.actualBoundingBoxRight + 1) * scale)
      picture.height = Math.ceil((top + box.actualBoundingBoxDescent + 1) * scale)
      const to = picture.getContext('2d')!
      to.scale(scale, scale)
      Object.assign(to, { font, fillStyle, textAlign, textBaseline })
      to.fillText(text, left, top, maxWidth)
      const [width, height] = [picture.width / scale, picture.height / scale]
      copy.style = style
      copy.draw = (x, y) => ctx.drawImage(picture, x - left, y - top, width, height)
    }
    copy.draw!(x, y)
  }
}
