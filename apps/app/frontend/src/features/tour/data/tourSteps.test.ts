import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getTourSteps, shownForModelGap, type TourStep } from './tourSteps.ts'

const words = (s: TourStep) => [s.title, s.text, ...(s.points ?? []), s.sandboxNote ?? ''].join(' ')

test('Desktop and Home Server: worded for one person, their own files and apps', () => {
  for (const step of getTourSteps(false)) {
    assert.doesNotMatch(words(step), /company|Jira|Confluence|Bitbucket|token|person asking|client|team reviews/i, step.id)
  }
})

test('Enterprise Server keeps its own words and has no model stop', () => {
  const steps = getTourSteps(true)
  assert.deepEqual(steps.map(s => s.id), ['welcome', 'agents', 'sources', 'example', 'settings'])
  assert.equal(steps[0].text, 'Search what your company knows, then let agents act on it.')
  assert.ok(steps.every(s => !s.requiresModelGap))
  assert.match(steps[4].points!.join(' '), /account menu/)
})

test('a single-user install ends on where a model is connected, one stop for each gap', () => {
  const steps = getTourSteps(false)
  const gaps = steps.filter(s => s.requiresModelGap)
  assert.deepEqual(gaps.map(s => s.requiresModelGap), ['provider', 'model'])
  assert.deepEqual(steps.slice(-2), gaps)
  assert.ok(gaps.every(s => s.targetId === 'tour-model' && s.route === '/'))
  assert.ok(steps.every(s => s.id !== 'example'), 'key accounts is an Enterprise Server page')
})

test('the model stop is shown only for its own gap, and none once a model is set', () => {
  const [provider, model] = getTourSteps(false).filter(s => s.requiresModelGap)
  assert.equal(shownForModelGap(provider, 'provider'), true)
  assert.equal(shownForModelGap(provider, 'model'), false)
  assert.equal(shownForModelGap(model, 'model'), true)
  assert.equal(shownForModelGap(provider, null), false)
  assert.equal(shownForModelGap(model, null), false)
  // Every other stop, whatever the gap.
  const sources = getTourSteps(false).find(s => s.id === 'sources')!
  for (const gap of ['provider', 'model', null] as const) assert.equal(shownForModelGap(sources, gap), true)
})

test('still a short walkthrough: at most four stops after the welcome, whichever gap', () => {
  for (const gap of ['provider', 'model', null] as const) {
    const stops = getTourSteps(false).filter(s => s.kind !== 'welcome' && shownForModelGap(s, gap))
    assert.ok(stops.length <= 4, `${gap}: ${stops.length}`)
    assert.ok(stops.every(s => (s.points?.length ?? 0) <= 3))
  }
})
