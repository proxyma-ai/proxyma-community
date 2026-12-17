import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  EMPTY_VIEW, activeCount, addFacet, applyView, canHide, compositeColors, parseCssColor, columnChoices, pinOffsets, pinnedCount, sortBy, toggleFacet, toggleHidden,
  togglePinned, viewFromStore, viewToStore, visibleColumns, withFacet, type TableView, type ViewColumn,
} from './tableView.ts'

interface Row { name: string; tier: string; tags: string[]; arr: number | null }
const rows: Row[] = [
  { name: 'Beta', tier: 'A', tags: ['ops', 'cloud'], arr: 30 },
  { name: 'alpha', tier: 'B', tags: ['ops'], arr: null },
  { name: 'Gamma', tier: 'A', tags: [], arr: 10 },
  { name: 'Delta', tier: 'C', tags: ['cloud'], arr: 20 },
]
const columns: ViewColumn<Row>[] = [
  { id: 'name', sortValue: r => r.name },
  { id: 'tier', sortValue: r => r.tier, filterValue: r => r.tier },
  { id: 'tags', filterValue: r => r.tags },
  { id: 'arr', sortValue: r => r.arr },
]
const view = (v: Partial<TableView>): TableView => ({ ...EMPTY_VIEW, ...v })

test('a column sorts up, then down, then not at all; text by its letters, an empty value last either way', () => {
  let v = sortBy(EMPTY_VIEW, 'name')
  assert.deepEqual(applyView(rows, columns, v).map(r => r.name), ['alpha', 'Beta', 'Delta', 'Gamma'])
  v = sortBy(v, 'name')
  assert.deepEqual(applyView(rows, columns, v).map(r => r.name), ['Gamma', 'Delta', 'Beta', 'alpha'])
  assert.equal(sortBy(v, 'name').sort, null)
  assert.deepEqual(applyView(rows, columns, sortBy(EMPTY_VIEW, 'arr', 'desc')).map(r => r.arr), [30, 20, 10, null])
  assert.deepEqual(applyView(rows, columns, sortBy(EMPTY_VIEW, 'arr', 'asc')).map(r => r.arr), [10, 20, 30, null])
})

test('any chosen value of a column keeps a row, and every filtered column must', () => {
  const v = view({ filters: { tier: ['A', 'C'], tags: ['cloud'] } })
  assert.deepEqual(applyView(rows, columns, v).map(r => r.name), ['Beta', 'Delta'])
  assert.equal(activeCount(v.filters), 2)
})

test('a column\'s choices are counted over what the other filters keep, and a chosen value no row has stays at 0', () => {
  const v = view({ filters: { tags: ['ops'], tier: ['C'] } })
  assert.deepEqual(columnChoices(rows, columns, v, 'tier'), [{ value: 'A', count: 1 }, { value: 'B', count: 1 }, { value: 'C', count: 0 }])
  assert.deepEqual(columnChoices(rows, columns, EMPTY_VIEW, 'tags'), [{ value: 'cloud', count: 2 }, { value: 'ops', count: 2 }])
  assert.deepEqual(columnChoices(rows, columns, EMPTY_VIEW, 'name'), [], 'not filterable')
})

test('choosing values: set, toggled, added, cleared - the same object when nothing changes', () => {
  const f = withFacet({}, 'tier', ['A', 'A', ''])
  assert.deepEqual(f, { tier: ['A'] })
  assert.equal(withFacet(f, 'tier', ['A']), f)
  assert.deepEqual(toggleFacet(f, 'tier', 'B'), { tier: ['A', 'B'] })
  assert.deepEqual(toggleFacet(f, 'tier', 'A'), {})
  assert.equal(addFacet(f, 'tier', 'A'), f)
})

test('a hidden column is shown again by the same toggle', () => {
  const v = toggleHidden(EMPTY_VIEW, 'arr')
  assert.deepEqual(v.hidden, ['arr'])
  assert.deepEqual(toggleHidden(v, 'arr').hidden, [])
})

test('the sort and the hidden columns are kept, checked when read back; the filters never', () => {
  const kept = viewToStore(view({ sort: { column: 'arr', dir: 'desc' }, hidden: ['tags', 'gone'], filters: { tier: ['A'] } }))
  assert.deepEqual(viewFromStore(kept, ['name', 'tier', 'tags', 'arr'], ['name', 'tier', 'arr']), { sort: { column: 'arr', dir: 'desc' }, filters: {}, hidden: ['tags'], pinned: [] })
  assert.deepEqual(viewFromStore(kept, ['name'], ['name']), EMPTY_VIEW, 'columns that are no more are dropped')
  assert.deepEqual(viewFromStore('{broken', ['name']), EMPTY_VIEW)
  assert.deepEqual(viewFromStore('{"sort":{"column":"name","dir":"up"},"hidden":"x"}', ['name']), EMPTY_VIEW)
  assert.deepEqual(viewFromStore(null, ['name']), EMPTY_VIEW)
})

test('pinned columns are drawn first, in the table\'s own order; hidden ones not at all', () => {
  const ids = ['when', 'tool', 'who', 'outcome', 'took']
  assert.deepEqual(visibleColumns(ids, EMPTY_VIEW), ids)
  const v = view({ pinned: ['outcome', 'tool'], hidden: ['who'] })
  assert.deepEqual(visibleColumns(ids, v), ['tool', 'outcome', 'when', 'took'])
  assert.equal(pinnedCount(ids, v), 2)
  assert.deepEqual(visibleColumns(ids, view({ pinned: ['gone'], hidden: ['gone'] })), ids, 'a column the table no longer has changes nothing')
  assert.equal(pinnedCount(ids, view({ pinned: ['gone'] })), 0)
})

test('a column is pinned and let go by the same toggle, and hiding it lets it go', () => {
  const v = togglePinned(EMPTY_VIEW, 'tool')
  assert.deepEqual(v.pinned, ['tool'])
  assert.deepEqual(togglePinned(v, 'tool').pinned, [])
  const hidden = toggleHidden(v, 'tool')
  assert.deepEqual([hidden.hidden, hidden.pinned], [['tool'], []])
  assert.deepEqual(toggleHidden(hidden, 'tool').hidden, [], 'shown again, not pinned again')
})

test('a pinned column stands after the widths of the pinned ones before it', () => {
  assert.deepEqual(pinOffsets([]), [])
  assert.deepEqual(pinOffsets([96.4, 120, 80]), [0, 96, 216])
  assert.deepEqual(pinOffsets([100, Number.NaN, -5, 40]), [0, 100, 100, 100], 'a width that is no width adds nothing')
})

test('a column may be hidden only while another stays, and never one the table always shows', () => {
  const ids = ['when', 'tool', 'took']
  assert.equal(canHide(ids, EMPTY_VIEW, 'tool'), true)
  assert.equal(canHide(ids, EMPTY_VIEW, 'when', ['when']), false, 'fixed')
  assert.equal(canHide(ids, view({ hidden: ['when', 'took'] }), 'tool'), false, 'the last one shown')
  assert.equal(canHide(ids, view({ hidden: ['tool'] }), 'tool'), false, 'already hidden')
})

test('the pinned columns are kept with the hidden ones, checked when read back; never every column hidden', () => {
  const kept = viewToStore(view({ hidden: ['b'], pinned: ['a', 'b', 'gone'] }))
  assert.deepEqual(viewFromStore(kept, ['a', 'b', 'c']), { sort: null, filters: {}, hidden: ['b'], pinned: ['a'] })
  assert.deepEqual(viewFromStore('{"hidden":["a","b"],"pinned":["a"]}', ['a', 'b']), { sort: null, filters: {}, hidden: [], pinned: ['a'] })
  assert.deepEqual(viewFromStore('{"pinned":"a"}', ['a']), EMPTY_VIEW)
})

test('a computed color is read in each of the browser\'s spellings, and anything else is not', () => {
  assert.deepEqual(parseCssColor('rgb(20, 20, 21)'), [20, 20, 21, 1])
  assert.deepEqual(parseCssColor('rgba(40, 40, 41, 0.74)'), [40, 40, 41, 0.74])
  assert.deepEqual(parseCssColor('rgb(40 40 41 / 74%)'), [40, 40, 41, 0.74])
  assert.deepEqual(parseCssColor('color(srgb 1 0.5 0 / 0.5)'), [255, 127.5, 0, 0.5])
  assert.deepEqual(parseCssColor('transparent'), [0, 0, 0, 0])
  assert.equal(parseCssColor('linear-gradient(red, blue)'), null)
  assert.equal(parseCssColor(''), null)
})

test('the plane under a pinned column is its translucent layers over the canvas, an opaque one hiding what is under it', () => {
  assert.deepEqual(compositeColors([], [237, 237, 239]), [237, 237, 239])
  assert.deepEqual(compositeColors([[0, 0, 0, 0.5]], [200, 100, 50]), [100, 50, 25])
  assert.deepEqual(compositeColors([[10, 10, 10, 1], [40, 40, 41, 0.74]], [255, 255, 255]), [32, 32, 33])
  assert.deepEqual(compositeColors([[0, 0, 0, 0]], [1, 2, 3]), [1, 2, 3], 'a transparent layer changes nothing')
})
