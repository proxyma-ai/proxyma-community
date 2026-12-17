import { test } from 'node:test'
import assert from 'node:assert/strict'
import { endedWithoutAnswer, turnFailure } from './turnFailure.ts'

test('no chat model set up is named, with the model as the fix and no retry', () => {
  const f = turnFailure('No model is configured for role CHAT - callers that can run without one must ask isAvailable() first.')
  assert.deepEqual(f, { code: 'no-model', reason: null, fix: 'model', retry: false })
})

test('a refused key keeps the provider reason and drops the status line and the address', () => {
  const f = turnFailure('401 Unauthorized from POST http://127.0.0.1:8799/v1/chat/completions: Incorrect API key provided.')
  assert.equal(f?.code, 'key-refused')
  assert.equal(f?.fix, 'providers')
  assert.equal(f?.retry, false)
  assert.equal(f?.reason, 'Incorrect API key provided.')
  assert.equal(turnFailure('403 Forbidden from POST https://api.example.com/v1/messages')?.code, 'key-refused')
})

test('each status family has its own code', () => {
  const at = (line: string) => turnFailure(`${line} from POST https://host/v1/chat/completions`)?.code
  assert.equal(at('404 Not Found'), 'not-found')
  assert.equal(at('429 Too Many Requests'), 'rate-limited')
  assert.equal(at('400 Bad Request'), 'refused')
  assert.equal(at('422 Unprocessable Entity'), 'refused')
  assert.equal(at('500 Internal Server Error'), 'provider-error')
  assert.equal(at('503 Service Unavailable'), 'provider-error')
})

test('a missing model points at the model, not the provider', () => {
  assert.equal(turnFailure('404 Not Found from POST http://localhost:11434/api/chat: model "x" not found')?.fix, 'model')
})

test('a raw body is not a reason; a long one neither', () => {
  assert.equal(turnFailure('400 Bad Request from POST https://host/v1/x: {"error":{"message":"bad"}}')?.reason, null)
  assert.equal(turnFailure('502 Bad Gateway from POST https://host/v1/x: <html><body>nginx</body></html>')?.reason, null)
  assert.equal(turnFailure(`400 Bad Request from POST https://host/v1/x: ${'a'.repeat(400)}`)?.reason, null)
})

test('nothing answering and a dropped connection', () => {
  assert.deepEqual(turnFailure('Connection refused - is the service running at that address?'),
    { code: 'unreachable', reason: null, fix: 'providers', retry: true })
  assert.equal(turnFailure('Connection prematurely closed BEFORE response')?.code, 'dropped')
  assert.equal(turnFailure('Connection prematurely closed DURING response')?.code, 'dropped')
})

test('anything else is left as it arrived', () => {
  assert.equal(turnFailure(''), null)
  assert.equal(turnFailure(null), null)
  assert.equal(turnFailure('Your session has expired. Sign in again to continue this conversation.'), null)
  assert.equal(turnFailure("You've reached your monthly usage limit. Try again after 1/1/2027."), null)
  // A sentence that merely mentions a status is not the HTTP client's line.
  assert.equal(turnFailure('The provider answered 401 Unauthorized from POST somewhere, apparently'), null)
  assert.equal(turnFailure('200 OK from POST https://host/v1/x'), null)
})

test('a turn that left the question with nothing under it', () => {
  assert.equal(endedWithoutAnswer([{ role: 'user' }]), true)
  assert.equal(endedWithoutAnswer([{ role: 'user' }, { role: 'assistant' }, { role: 'user' }]), true)
  assert.equal(endedWithoutAnswer([{ role: 'user' }, { role: 'assistant' }]), false)
  assert.equal(endedWithoutAnswer([]), false)
})

test('messages queued for the next turn are not counted', () => {
  assert.equal(endedWithoutAnswer([{ role: 'user' }, { role: 'assistant' }, { role: 'user', queued: true }]), false)
  assert.equal(endedWithoutAnswer([{ role: 'user' }, { role: 'user', queued: true }]), true)
})
