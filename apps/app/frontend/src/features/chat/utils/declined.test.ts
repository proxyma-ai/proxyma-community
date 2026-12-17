import { test } from 'node:test'
import assert from 'node:assert/strict'
import { declinedByPerson } from './declined.ts'

const result = (error: string) => JSON.stringify({ success: false, error })

test('a write the person denied and a question they skipped are their decision', () => {
  assert.equal(declinedByPerson(result('User denied this write action.')), 'denied')
  assert.equal(declinedByPerson(result('The user chose not to answer. Continue with your best judgment and say what you assumed.')), 'skipped')
})

test('any other failure stays a failure', () => {
  assert.equal(declinedByPerson(result('Not approved: no answer within 5 minutes')), null)
  assert.equal(declinedByPerson(result('The page could not be reached.')), null)
  assert.equal(declinedByPerson(JSON.stringify({ success: true })), null)
  assert.equal(declinedByPerson('not json'), null)
  assert.equal(declinedByPerson(null), null)
  assert.equal(declinedByPerson(''), null)
})
