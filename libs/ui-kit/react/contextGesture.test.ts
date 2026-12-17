import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ECHO_MS, isEcho, isMenuKey, keyboardPoint, movedTooFar } from './contextGesture.ts'

test('the Menu key and Shift+F10 open it, nothing else does', () => {
  assert.equal(isMenuKey({ key: 'ContextMenu', shiftKey: false }), true)
  assert.equal(isMenuKey({ key: 'F10', shiftKey: true }), true)
  assert.equal(isMenuKey({ key: 'F10', shiftKey: false }), false)
  assert.equal(isMenuKey({ key: 'F10', shiftKey: true, ctrlKey: true }), false)
  assert.equal(isMenuKey({ key: 'Enter', shiftKey: false }), false)
})

test('a finger that drifts is scrolling, one that rests is pressing', () => {
  assert.equal(movedTooFar({ x: 0, y: 0 }, { x: 3, y: 4 }), false)
  assert.equal(movedTooFar({ x: 0, y: 0 }, { x: 0, y: 11 }), true)
})

test("a long press and the browser's own menu event are one opening", () => {
  assert.equal(isEcho(null, 1000), false)
  assert.equal(isEcho(1000, 1000 + ECHO_MS - 1), true)
  assert.equal(isEcho(1000, 1000 + ECHO_MS), false)
  assert.equal(isEcho(2000, 1000), false)
})

test('from the keyboard it opens by the start of the control, inside the window', () => {
  assert.deepEqual(keyboardPoint({ left: 100, top: 50, width: 300, height: 200 }, { width: 1000, height: 800 }), { x: 116, y: 90 })
  assert.deepEqual(keyboardPoint({ left: 100, top: 50, width: 10, height: 20 }, { width: 1000, height: 800 }), { x: 105, y: 70 })
  assert.deepEqual(keyboardPoint({ left: 990, top: 790, width: 300, height: 200 }, { width: 1000, height: 800 }), { x: 992, y: 792 })
})
