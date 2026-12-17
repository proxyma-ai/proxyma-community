import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pastedFiles } from './pastedFiles.ts'

const NOW = new Date(2026, 11, 14, 9, 5, 7)
const png = (name = 'image.png') => new File(['x'], name, { type: 'image/png' })

test('a screenshot is attached under the time it was pasted, two of them apart', () => {
  assert.deepEqual(pastedFiles([png()], '', NOW).map(f => [f.name, f.type]), [['pasted-09-05-07.png', 'image/png']])
  assert.deepEqual(pastedFiles([png(), png()], '', NOW).map(f => f.name), ['pasted-09-05-07-1.png', 'pasted-09-05-07-2.png'])
})

test('a file copied in the file manager keeps its name', () => {
  const file = new File(['x'], 'prices.pdf', { type: 'application/pdf' })
  assert.deepEqual(pastedFiles([file], '', NOW), [file])
  assert.deepEqual(pastedFiles([file], 'prices.pdf\n', NOW), [file])
})

test('a paste that carries words is words: the picture Word puts beside its text is not attached', () => {
  assert.deepEqual(pastedFiles([png()], 'a paragraph from a document', NOW), [])
  assert.deepEqual(pastedFiles([], 'plain text', NOW), [])
})
