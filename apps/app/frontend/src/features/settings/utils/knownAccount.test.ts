import { test } from 'node:test'
import assert from 'node:assert/strict'
import { accountName, signInOffered } from './knownAccount.ts'

test('a connection whose account is known is named as that account, and offers no sign-in while its sign-in holds', () => {
  const channel = { status: 'CONNECTED' as const, identity: { title: ' Cam am Tieu Dao ' } }
  assert.equal(accountName(channel), 'Cam am Tieu Dao')
  assert.equal(signInOffered(channel), false)
  assert.equal(signInOffered({ ...channel, status: 'NEEDS_RECONNECT' }), true, 'lapsed, or no longer covering what it allows')
  assert.equal(signInOffered({ ...channel, status: null }), true, 'never signed in')
})

test('one whose account is not known keeps its typed name and its sign-in, as every other service', () => {
  assert.equal(accountName({ status: 'CONNECTED', identity: null }), null)
  assert.equal(accountName({ status: 'CONNECTED', identity: { title: '  ' } }), null)
  assert.equal(accountName(null), null)
  assert.equal(signInOffered({ status: 'CONNECTED' }), true)
})
