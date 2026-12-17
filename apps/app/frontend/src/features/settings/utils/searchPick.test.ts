// Run: node --test apps/app/frontend/src/features/settings/utils/searchPick.test.ts
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'

import { chosenRows, foldText, leavingValues, matchingOptions, type PickOption } from './searchPick.ts'

const TOOLS: PickOption[] = [
  { value: 'searchConfluence', label: 'Search Confluence' },
  { value: 'readConfluencePage', label: 'Read a Confluence page' },
  { value: 'createJiraIssue', label: 'Create a Jira issue' },
  { value: 'timKiem', label: 'Tìm kiếm đồng bộ' },
]

describe('what the open list offers', () => {
  test('an empty query offers every option not chosen, in the order given', () => {
    assert.deepEqual(matchingOptions(TOOLS, ['createJiraIssue'], '  ').map(o => o.value),
      ['searchConfluence', 'readConfluencePage', 'timKiem'])
  })

  test('every word typed must be in the label, in any order, and a chosen one is never offered', () => {
    assert.deepEqual(matchingOptions(TOOLS, [], 'page confluence').map(o => o.value), ['readConfluencePage'])
    assert.deepEqual(matchingOptions(TOOLS, ['readConfluencePage'], 'confluence').map(o => o.value), ['searchConfluence'])
    assert.deepEqual(matchingOptions(TOOLS, [], 'slack'), [])
  })

  test('a label starting with the query comes first', () => {
    assert.deepEqual(matchingOptions(TOOLS, [], 'read').map(o => o.value), ['readConfluencePage'])
    assert.deepEqual(matchingOptions(TOOLS, [], 'c').map(o => o.value),
      ['createJiraIssue', 'searchConfluence', 'readConfluencePage'])
  })

  test('case and accents are ignored, Vietnamese d included', () => {
    assert.deepEqual(matchingOptions(TOOLS, [], 'TIM KIEM DONG').map(o => o.value), ['timKiem'])
    assert.equal(foldText('  Đồng   Bộ '), 'dong bo')
  })

  test('options a server already matched are only kept from the chosen', () => {
    assert.deepEqual(matchingOptions(TOOLS, ['searchConfluence'], 'nothing matches this', false).map(o => o.value),
      ['readConfluencePage', 'createJiraIssue', 'timKiem'])
  })
})

describe('the chosen list under the box', () => {
  const labelOf = (v: string) => TOOLS.find(o => o.value === v)?.label ?? v

  test('each chosen value once, by its label', () => {
    assert.deepEqual(chosenRows(['searchConfluence', 'createJiraIssue', 'searchConfluence'], [], labelOf, 'en'), [
      { value: 'createJiraIssue', label: 'Create a Jira issue', leaving: false },
      { value: 'searchConfluence', label: 'Search Confluence', leaving: false },
    ])
  })

  test('a row taken away keeps its place, marked leaving, until it is chosen again', () => {
    const rows = chosenRows(['searchConfluence'], ['readConfluencePage'], labelOf, 'en')
    assert.deepEqual(rows.map(r => [r.value, r.leaving]), [['readConfluencePage', true], ['searchConfluence', false]])
    assert.deepEqual(chosenRows(['readConfluencePage'], ['readConfluencePage'], labelOf, 'en').map(r => r.leaving), [false])
  })

  test('a value no option names is still listed, so it can be taken away', () => {
    assert.deepEqual(chosenRows(['goneTool'], [], labelOf, 'en'), [{ value: 'goneTool', label: 'goneTool', leaving: false }])
  })

  test('what leaves is what was chosen and is not now', () => {
    assert.deepEqual(leavingValues(['a', 'b', 'c'], ['c', 'd']), ['a', 'b'])
    assert.deepEqual(leavingValues([], ['a']), [])
  })
})
