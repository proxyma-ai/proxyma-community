// Verifies [PROXYMA-AD 013].
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FOUND_IN_LIMIT, foundIn, foundInByAnswer, sameFound } from './foundIn.ts'
import type { ChatMessage, ToolCallInfo } from '../types/chat.types.ts'

const search = (rows: unknown[], done = true): ToolCallInfo =>
  ({ callId: Math.random().toString(36), toolName: 'searchIndexedSources', arguments: '{}', result: JSON.stringify({ success: true, results: rows }), done })

test('the documents a turn found: each once at its best match, best first, a source\'s item apart from another\'s', () => {
  // (the maintainer, 2026-12-09: "yes" to a "Found in" list under an answer from the person's files)
  const found = foundIn([
    search([
      { source: 'notes.md', sourceId: 'a', type: 'files', score: 0.4, content: 'x' },
      { source: 'notes.md', sourceId: 'a', type: 'files', score: 0.9, content: 'y' },
      { source: 'ticket:1', sourceId: 'zendesk', type: 'zendesk', score: 0.7 },
    ]),
    search([{ source: 'ticket:1', sourceId: 'freshdesk', type: 'freshdesk', score: 0.5 }, { source: 'https://example.com/a', score: 2 }]),
  ])
  assert.deepEqual(found, [
    { source: 'https://example.com/a', score: 1, type: 'files' },
    { source: 'notes.md', score: 0.9, type: 'files' },
    { source: 'ticket:1', score: 0.7, type: 'zendesk' },
    { source: 'ticket:1', score: 0.5, type: 'freshdesk' },
  ])
})

test('only finished searches of the person\'s sources count; a result that is not one is passed over', () => {
  assert.deepEqual(foundIn([search([{ source: 'a.md', score: 0.5 }], false)]), [], 'still running')
  assert.deepEqual(foundIn([{ ...search([{ source: 'a.md', score: 0.5 }]), toolName: 'webSearch' }]), [], 'the web is not your sources')
  assert.deepEqual(foundIn([{ ...search([]), result: '{"success":false,"guardrailBlocked":true}' }]), [])
  assert.deepEqual(foundIn([{ ...search([]), result: 'not json' }]), [])
  assert.deepEqual(foundIn([search([{ source: '', score: 1 }, null, 'x'])]), [])
  const many = Array.from({ length: 12 }, (_, i) => ({ source: `f${i}.md`, score: i / 12 }))
  assert.equal(foundIn([search(many)]).length, FOUND_IN_LIMIT)
})

test('once a turn, on its last answer, and only once the turn has ended', () => {
  const user = (content: string): ChatMessage => ({ role: 'user', content })
  const said = (content: string, toolCalls?: ToolCallInfo[]): ChatMessage => ({ role: 'assistant', content, toolCalls })
  const messages: ChatMessage[] = [
    user('q1'), said('', [search([{ source: 'a.md', score: 0.5 }])]), said('Looking.'), said('The answer.'),
    user('q2'), said('No search here.'),
    user('q3'), said('Partial', [search([{ source: 'b.md', score: 0.5 }])]),
  ]
  const ended = foundInByAnswer(messages, messages.length, false)
  assert.deepEqual([...ended.keys()], [3, 7])
  const running = foundInByAnswer(messages, messages.length, true)
  assert.deepEqual([...running.keys()], [3], 'the turn still running gets none yet')
  const failed = foundInByAnswer([user('q'), { ...said('', [search([{ source: 'a.md', score: 0.5 }])]), error: true }], 2, false)
  assert.equal(failed.size, 0, 'no answer to cite under')
})

test('two lists alike are the same list', () => {
  const a = [{ source: 'a.md', score: 0.5, type: 'files' }]
  assert.equal(sameFound(a, [{ ...a[0] }]), true)
  assert.equal(sameFound(a, [{ ...a[0], score: 0.6 }]), false)
  assert.equal(sameFound(undefined, undefined), true)
  assert.equal(sameFound(a, undefined), false)
})
