import { test } from 'node:test'
import assert from 'node:assert/strict'
import { joinWords } from './joinWords.ts'

test('a list reads as a sentence in its language: commas, then the language\'s own and or or', () => {
  assert.equal(joinWords(['Lan', 'Minh', 'Hoa'], 'en'), 'Lan, Minh, and Hoa')
  assert.equal(joinWords(['Lan', 'Minh'], 'en'), 'Lan and Minh')
  assert.equal(joinWords(['Lan', 'Minh', 'Hoa'], 'vi'), 'Lan, Minh và Hoa')
  assert.equal(joinWords(['Lan', 'Minh'], 'en', 'disjunction'), 'Lan or Minh')
  assert.equal(joinWords(['Lan'], 'en'), 'Lan')
  assert.equal(joinWords([], 'en'), '')
  assert.equal(joinWords(['', 'Lan', ''], 'en'), 'Lan', 'an empty word is no word')
})
