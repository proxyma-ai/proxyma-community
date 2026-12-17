import { test } from 'node:test'
import assert from 'node:assert/strict'
import { answerText, askedList, splitTold } from './toldQuestions.ts'

// As ConstellationTellPerson.fenced writes them (TellPersonTest.questionsAreCards).
const told = 'About how replies address viewers.\n\n```questions\n'
  + '{"questions":[{"question":"How do you call yourself?","options":[{"label":"Anh"},{"label":"Minh"}]},'
  + '{"question":"Which endings may a reply use?","options":[{"label":"hen"},{"label":"nha"}],"multiSelect":true}]}\n```'

test('the words and the questions a lead told the person come apart', () => {
  const { words, questions } = splitTold(told)
  assert.equal(words, 'About how replies address viewers.')
  assert.deepEqual(questions, [
    { question: 'How do you call yourself?', options: [{ label: 'Anh' }, { label: 'Minh' }] },
    { question: 'Which endings may a reply use?', options: [{ label: 'hen' }, { label: 'nha' }], multiSelect: true },
  ])
})

test('questions alone, from the server, have no words', () => {
  const { words, questions } = splitTold('```questions\n{"questions":[{"question":"Chi?","options":[]}]}\n```')
  assert.equal(words, '')
  assert.equal(questions.length, 1)
})

test('words with no block, or a code block of another kind, are words only', () => {
  assert.deepEqual(splitTold('Three drafts wait for you.'), { words: 'Three drafts wait for you.', questions: [] })
  const code = 'See:\n```json\n{"questions":[]}\n```'
  assert.deepEqual(splitTold(code), { words: code, questions: [] })
})

test('an unreadable block asks nothing, and its words still show', () => {
  assert.deepEqual(splitTold('Hi\n```questions\n{not json\n```'), { words: 'Hi', questions: [] })
})

test('the answer the lead reads: each question over its answer, several as a list', () => {
  const { questions } = splitTold(told)
  assert.equal(answerText(questions, ['Anh', ['hen', 'my own']]),
    'How do you call yourself?\nAnh\n\nWhich endings may a reply use?\n- hen\n- my own')
  assert.equal(askedList(questions), '- How do you call yourself?\n- Which endings may a reply use?')
})
