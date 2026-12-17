// Run: node --test libs/ui-kit/react/toolFold.test.ts
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'

import { TOOLS_SHOWN, toolFold } from './toolFold.ts'

const done = (n: number) => Array.from({ length: n }, () => false)

describe('which calls of a run are drawn', () => {
  test('up to five calls, every one is drawn and there is nothing to show more of', () => {
    assert.equal(TOOLS_SHOWN, 5)
    assert.deepEqual(toolFold([], false), { shown: [], hidden: 0 })
    assert.deepEqual(toolFold(done(1), false), { shown: [true], hidden: 0 })
    assert.deepEqual(toolFold(done(5), false), { shown: [true, true, true, true, true], hidden: 0 })
  })

  test('past five, the five latest are drawn and the rest are counted', () => {
    assert.deepEqual(toolFold(done(8), false), {
      shown: [false, false, false, true, true, true, true, true], hidden: 3,
    })
  })

  test('an earlier call still running stays drawn, and is not counted as hidden', () => {
    assert.deepEqual(toolFold([false, true, false, false, false, false, false, true], false), {
      shown: [false, true, false, true, true, true, true, true], hidden: 2,
    })
    // Every one at work: none is hidden, so no row offers more.
    assert.equal(toolFold(Array.from({ length: 9 }, () => true), false).hidden, 0)
  })

  test('opened, every call is drawn, and the count stays so it can be folded again', () => {
    const open = toolFold(done(8), true)
    assert.ok(open.shown.every(Boolean))
    assert.equal(open.hidden, 3)
    assert.equal(toolFold(done(4), true).hidden, 0)
  })
})
