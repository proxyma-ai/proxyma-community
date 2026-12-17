import { test } from 'node:test'
import assert from 'node:assert/strict'
import { WHATS_NEW, whatsNewFor } from './whatsNew.ts'

test('a version with an entry is found whatever the build adds to its number, and any other shows nothing', () => {
  assert.equal(whatsNewFor('v0.43.0', false), WHATS_NEW['0.43.0'])
  assert.equal(whatsNewFor('0.43.0-dev4200', false), WHATS_NEW['0.43.0'])
  assert.equal(whatsNewFor('0.43.1', false), null)
  assert.equal(whatsNewFor('', false), null)
})

test("an Enterprise Server is not shown an add-on it does not have", () => {
  const server = whatsNewFor('0.43.0', true)
  assert.ok(server && server.highlights.length > 0)
  assert.doesNotMatch([server.summary, ...server.highlights].join(' '), /Karaoke|Flute|add-on/)
  // A version that says nothing apart for it says the same to everyone.
  assert.equal(whatsNewFor('0.19.0', true), WHATS_NEW['0.19.0'])
})

test('three or four highlights at most: more is a changelog', () => {
  for (const [version, entry] of Object.entries(WHATS_NEW)) {
    assert.ok(entry.highlights.length <= 4 && (entry.server?.highlights.length ?? 0) <= 4, version)
  }
})
