import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseBlocks } from './parseMarkdownBlocks.ts'

// The parser runs on every streamed delta, over half-written text. Each of these is a state a live
// answer passes through; the first three hung the desktop window until 2026-09-30.
test('a heading with no text yet ends, and reads as text', () => {
  for (const text of ['Intro\n\n## ', 'Intro\n\n### ', 'Intro\n\n###\t', 'a\n### \nmore', '## ']) {
    const blocks = parseBlocks(text)
    assert.ok(blocks.length > 0 && blocks.length <= 3, `${JSON.stringify(text)} -> ${blocks.length} blocks`)
    assert.ok(blocks.every(b => b.type !== 'heading'), JSON.stringify(text))
  }
})

test('the heading it becomes is a heading once its text arrives', () => {
  assert.deepEqual(parseBlocks('Intro\n\n## Track 1: FM'), [
    { type: 'paragraph', content: 'Intro' },
    { type: 'heading', content: 'Track 1: FM', level: 2 },
  ])
})

test('every other half-written block marker also ends', () => {
  for (const text of ['- ', '1. ', '> ', '```', '| a | b |\n|', '---', '#', '#######  x', '* ', '1) ']) {
    assert.ok(Array.isArray(parseBlocks(text)), JSON.stringify(text))
  }
})

test('a paragraph runs up to the next heading', () => {
  assert.deepEqual(parseBlocks('one\ntwo\n# Title'), [
    { type: 'paragraph', content: 'one\ntwo' },
    { type: 'heading', content: 'Title', level: 1 },
  ])
})

test('a table needs its separator row', () => {
  const [table] = parseBlocks('| Key | Summary |\n|---|---|\n| SAI-1 | Fix |')
  assert.equal(table.type, 'table')
  assert.deepEqual(table.headers, ['Key', 'Summary'])
  assert.deepEqual(table.rows, [['SAI-1', 'Fix']])
})

// A lead's questions to the person, as a model writes them (2026-12-13: they read "1. ... 1. ...").
test('a numbered list with nested choices and blank lines between its items keeps counting', () => {
  const text = [
    'I have two questions:',
    '',
    '1. **How do you call yourself?**',
    '   - Anh',
    '   - Minh',
    '',
    '2. **How do you call the viewer?**',
    '   - Em',
    '   - Ban',
    '',
    'Answer when you can.',
  ].join('\n')
  const blocks = parseBlocks(text)
  assert.deepEqual(blocks.map(b => b.type), ['paragraph', 'list', 'paragraph'])
  const list = blocks[1].list!
  assert.equal(list.ordered, true)
  assert.equal(list.start, undefined)
  assert.deepEqual(list.items.map(i => i.text), ['**How do you call yourself?**', '**How do you call the viewer?**'])
  assert.deepEqual(list.items[0].children![0].items.map(i => i.text), ['Anh', 'Minh'])
  assert.deepEqual(list.items[1].children![0].items.map(i => i.text), ['Em', 'Ban'])
})

test('an ordered list keeps the number it starts at', () => {
  const list = parseBlocks('3. third\n4. fourth').find(b => b.type === 'list')!.list!
  assert.equal(list.start, 3)
  assert.equal(parseBlocks('1. one\n2. two')[0].list!.start, undefined)
})

test('a number after a list broken by a paragraph starts where it was written', () => {
  const blocks = parseBlocks('1. one\n\nA word between.\n\n2. two')
  assert.deepEqual(blocks.map(b => b.type), ['list', 'paragraph', 'list'])
  assert.equal(blocks[2].list!.start, 2)
})

test('a line indented under an item carries its text on, after a blank line too', () => {
  const list = parseBlocks('1. first\n   more of it\n\n   and more\n2. second')[0].list!
  assert.deepEqual(list.items.map(i => i.text), ['first more of it and more', 'second'])
})

test('a blank line after the last item, and the end of a streamed text, end the list', () => {
  assert.deepEqual(parseBlocks('- a\n- b\n\n').map(b => b.type), ['list'])
  assert.deepEqual(parseBlocks('- a\n\nAfter.').map(b => b.type), ['list', 'paragraph'])
})
