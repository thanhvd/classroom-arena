import { expect, test } from 'vitest'
import { defaultState, parseState } from './state'

test('reads valid data', () => {
  expect(parseState('{"version":1,"settings":{"theme":"dark"}}')).toEqual({
    version: 1,
    settings: { theme: 'dark' },
  })
})

test('uses the default for one value that is not allowed and keeps the others', () => {
  expect(
    parseState('{"version":1,"settings":{"theme":"pink","other":5},"more":["a"]}'),
  ).toEqual({ version: 1, settings: { theme: 'light', other: 5 }, more: ['a'] })
})

test.each([
  ['field', '{"version":1,"settings":{}}'],
  ['group of fields', '{"version":1}'],
  ['group that is not an object', '{"version":1,"settings":[]}'],
])('uses the default for a missing %s', (_, text) => {
  expect(parseState(text)?.settings.theme).toBe(defaultState.settings.theme)
})

test.each([
  ['invalid JSON', '{"version":1,'],
  ['empty text', ''],
  ['null', 'null'],
  ['a list', '[1]'],
  ['a number', '1'],
  ['a newer version', '{"version":2,"settings":{"theme":"dark"}}'],
  ['no version', '{"settings":{"theme":"dark"}}'],
])('cannot read %s', (_, text) => {
  expect(parseState(text)).toBeNull()
})
