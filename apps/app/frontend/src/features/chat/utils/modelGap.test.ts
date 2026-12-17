import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modelGap, type ModelGapInput } from './modelGap.ts'

const ready: ModelGapInput = {
  canSetModel: true, multiUser: false, chatLoaded: true, model: 'gemini-2.5-flash', providersLoaded: true, providerCount: 1,
}

test('a provider and a model: nothing in the way', () => {
  assert.equal(modelGap(ready), null)
})

test('no provider at all on a single-user install', () => {
  assert.equal(modelGap({ ...ready, providerCount: 0, model: '' }), 'provider')
  // Even with a model name left over from a provider since deleted.
  assert.equal(modelGap({ ...ready, providerCount: 0 }), 'provider')
})

test('a provider but no model chosen to answer', () => {
  assert.equal(modelGap({ ...ready, model: '' }), 'model')
  assert.equal(modelGap({ ...ready, model: '   ' }), 'model')
  assert.equal(modelGap({ ...ready, model: null }), 'model')
  assert.equal(modelGap({ ...ready, model: undefined }), 'model')
})

test('nothing is held while an answer is still loading', () => {
  assert.equal(modelGap({ ...ready, providersLoaded: false, providerCount: 0 }), null)
  assert.equal(modelGap({ ...ready, chatLoaded: false, model: undefined }), null)
})

test('a reader who cannot set a model is never held', () => {
  assert.equal(modelGap({ ...ready, canSetModel: false, model: '', providerCount: 0 }), null)
})

test('Enterprise Server: the provider list is not asked, the missing model still counts for an administrator', () => {
  assert.equal(modelGap({ ...ready, multiUser: true, providersLoaded: false, providerCount: 0 }), null)
  assert.equal(modelGap({ ...ready, multiUser: true, providersLoaded: false, providerCount: 0, model: '' }), 'model')
})
