import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rowPlace, stepRow } from './rowStep.ts'

const ids = ['a', 'b', 'c', 'd']

test('previous and next walk the list as it is shown, and stop at its ends', () => {
  assert.deepEqual(stepRow(ids, 'b', 1), { id: 'c', index: 2 })
  assert.deepEqual(stepRow(ids, 'b', -1), { id: 'a', index: 0 })
  assert.deepEqual(stepRow(ids, 'd', 1), { id: null, index: -1 })
  assert.deepEqual(stepRow(ids, 'a', -1), { id: null, index: -1 })
  assert.deepEqual(rowPlace(ids, 'c'), { n: 3, of: 4 })
  assert.equal(rowPlace(ids, 'x'), null)
})

test('a row that has just left the list keeps its place: next is the row now there, previous the one before', () => {
  const after = ['a', 'b', 'd']
  assert.deepEqual(stepRow(after, 'c', 1, 2), { id: 'd', index: 2 })
  assert.deepEqual(stepRow(after, 'c', -1, 2), { id: 'b', index: 1 })
  assert.deepEqual(stepRow(['a', 'b'], 'c', 1, 2), { id: null, index: -1 }, 'it was the last')
})
