import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CONTAINERS, firstFit, flowColumns } from './layoutRules.ts'

test('the runtime ladder is the preset\'s, step for step', () => {
  const preset = readFileSync(new URL('../tokens/tailwind-preset.ts', import.meta.url), 'utf8')
  const body = preset.match(/export const CONTAINER_LADDER = \{([\s\S]*?)\} as const/)
  assert.ok(body, 'CONTAINER_LADDER not found in tailwind-preset.ts')
  const ladder = Object.fromEntries([...body[1].matchAll(/'?([0-9a-z]+)'?:\s*([0-9.]+)/g)].map(m => [m[1], Number(m[2])]))
  assert.deepEqual(ladder, { ...CONTAINERS })
})

test('parts fit side by side at the first step wide enough for them and their gaps', () => {
  assert.equal(firstFit([12, 12]), 'xs', '12 + 1 + 12 = 25rem fits in 30')
  assert.equal(firstFit([20, 20], 2), 'lg', '42rem needs the 44rem step')
  assert.equal(firstFit([40, 40]), null, 'wider than the ladder')
  assert.equal(firstFit([10]), '2xs')
})

test('a flow never leaves one item alone in its last row', () => {
  assert.equal(flowColumns(5, 50, 10), 3, '4 fit, but 4 and 1 leaves one alone')
  assert.equal(flowColumns(4, 50, 10), 4)
  assert.equal(flowColumns(7, 50, 10), 4, '4 and 3')
  assert.equal(flowColumns(3, 15, 10), 1, 'only one fits')
  assert.equal(flowColumns(1, 50, 10), 1)
  assert.equal(flowColumns(0, 50, 10), 1)
  assert.equal(flowColumns(3, 50, 10), 3)
})
