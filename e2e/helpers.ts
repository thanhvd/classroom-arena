import type { Page } from '@playwright/test'
import { COPY_PREFIX, STORAGE_KEY } from '../src/storage'

export const lobby = (page: Page) => ({
  theme: page.getByRole('button', { name: 'Dùng giao diện tối' }),
  fullscreen: page.getByRole('button', { name: 'Mở toàn màn hình' }),
  settings: page.getByRole('button', { name: 'Cài đặt', exact: true }),
})

export const drawer = (page: Page) => {
  const root = page.getByRole('dialog', { name: 'Cài đặt' })
  return {
    root,
    close: root.getByRole('button', { name: 'Đóng cài đặt' }),
    light: root.getByRole('radio', { name: 'Sáng' }),
    dark: root.getByRole('radio', { name: 'Tối' }),
    fullscreen: root.getByRole('switch', { name: 'Mở toàn màn hình' }),
  }
}

export const message = (page: Page) => page.getByRole('status').locator('p')

/** Opens the app as if this text had been saved on an earlier visit. */
export async function openWithSaved(page: Page, text: string) {
  await page.goto('/')
  await page.evaluate(([key, value]) => localStorage.setItem(key!, value!), [STORAGE_KEY, text])
  await page.reload()
}

export const saved = (page: Page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), STORAGE_KEY)

export const copies = (page: Page) =>
  page.evaluate(
    (prefix) =>
      Object.keys(localStorage)
        .filter((key) => key.startsWith(prefix))
        .map((key) => localStorage.getItem(key)),
    COPY_PREFIX,
  )

/** Fills the real storage of the browser until not even one more character fits. */
export const fillStorage = (page: Page) =>
  page.evaluate(() => {
    let chunk = 'x'.repeat(1 << 20)
    for (let i = 0; chunk; i++) {
      try {
        localStorage.setItem(`fill${i}`, chunk)
      } catch {
        chunk = chunk.slice(0, chunk.length >> 1)
      }
    }
  })

export const refuseFullscreen = (page: Page) =>
  page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new TypeError('refused'))
  })

export const inFullscreen = (page: Page) =>
  page.evaluate(() => document.fullscreenElement === document.documentElement)
