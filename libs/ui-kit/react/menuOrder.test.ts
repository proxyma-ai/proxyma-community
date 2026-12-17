import { test } from 'node:test'
import assert from 'node:assert/strict'
import { menuGroups } from './menuOrder.ts'

const r = (label: string, danger = false) => ({ label, danger })

test('what was left out goes, and destructive rows are last, together, in the order written', () => {
  const groups = [[r('Open'), false, r('Delete', true)], [null], [r('Rename'), r('Remove', true), undefined], [r('Copy')]]
  assert.deepEqual(menuGroups(groups).map(g => g.map(i => i.label)), [['Open'], ['Rename'], ['Copy'], ['Delete', 'Remove']])
  assert.deepEqual(menuGroups([[r('Open')]]).map(g => g.map(i => i.label)), [['Open']], 'no destructive row, no extra group')
  assert.deepEqual(menuGroups([[false], []]), [])
})
