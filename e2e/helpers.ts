import type { Page } from '@playwright/test'
import { defaultState } from '../src/state'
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
    classTab: root.getByRole('tab', { name: 'Lớp học' }),
    displayTab: root.getByRole('tab', { name: 'Hiển thị' }),
    light: root.getByRole('radio', { name: 'Sáng' }),
    dark: root.getByRole('radio', { name: 'Tối' }),
    fullscreen: root.getByRole('switch', { name: 'Mở toàn màn hình' }),
  }
}

export async function openDisplaySettings(page: Page) {
  await lobby(page).settings.click()
  await drawer(page).displayTab.click()
}

export const classTab = (page: Page) => {
  const { root } = drawer(page)
  const button = (name: string) => root.getByRole('button', { name, exact: true })
  return {
    select: root.getByRole('combobox', { name: 'Lớp đang chọn' }),
    add: button('Thêm lớp'),
    rename: button('Đổi tên lớp'),
    remove: button('Xóa lớp'),
    names: root.getByRole('textbox', { name: /^Học sinh/ }),
    save: button('Lưu danh sách'),
    import: button('Nhập từ tệp'),
    fileInput: root.locator('input[type=file]'),
    sample: button('Dùng 35 tên mẫu'),
    students: root.getByRole('group', { name: 'Học sinh vắng' }).getByRole('button'),
    everyonePresent: button('Tất cả có mặt'),
  }
}

/** The question or form on top of everything. */
export const dialog = (page: Page) => {
  const root = page.locator('dialog')
  return {
    root,
    name: root.getByRole('textbox', { name: 'Tên lớp' }),
    cancel: root.getByRole('button', { name: 'Hủy' }),
    confirm: root.locator('[type=submit]'),
  }
}

export const lobbyClass = (page: Page) =>
  page.locator('main').getByRole('combobox', { name: 'Lớp đang chọn' })

const student = (name: string | object, i: number) => ({
  id: `s${i}`,
  absent: false,
  ...(typeof name === 'string' ? { name } : name),
})

/** Saved data with these classes; a student is a name or an object with a name and more. */
export const withClasses = (classes: Record<string, (string | object)[]>) => {
  const list = Object.entries(classes).map(([name, students]) => ({
    id: name,
    name,
    students: students.map(student),
  }))
  return JSON.stringify({ ...defaultState, classes: list, activeClassId: list[0]!.id })
}

/** Opens the class settings as if these classes had been saved on an earlier visit. */
export async function openClasses(page: Page, classes: Record<string, (string | object)[]>) {
  await openWithSaved(page, withClasses(classes))
  await lobby(page).settings.click()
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
