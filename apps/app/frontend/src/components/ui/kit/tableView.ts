/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/tableView.ts
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

/**
 * A TABLE'S VIEW, WITHOUT A DOM (from the review of a third-party kit, 2026-12-05): what a reader did to a client-side
 * table from its column headers - sorted by one column, kept only some values of others, hidden some - and what that
 * makes of its rows. Pure, so it is tested without a DOM; ColumnMenu and ColumnsMenu draw it.
 *
 * FILTERS ARE CHOSEN VALUES, SEVERAL A COLUMN: a row is kept by ANY chosen value of a column and by every column chosen
 * (the Questions and Approvals pages' rule, listFacets.ts, which takes its value functions from here). A column's choices
 * are counted over the rows the OTHER columns' filters keep - as a spreadsheet's filters count - and a chosen value no
 * row has any more stays offered at 0, so it never vanishes from under the pointer.
 *
 * REMEMBERED PER BROWSER: the sort, the hidden and the pinned columns, behind try/catch and checked on reading (an unknown
 * column, a broken value - nothing is taken from it). The filters start empty with the page.
 *
 * PINNED COLUMNS (the maintainer, 2026-12-13: "Each column header have a chevron-down button to open a menu which has:
 * sort, filter, pin column, hide column"): a pinned column stands at the left, in the table's own order among the pinned,
 * and stays there while the rest scroll sideways under it (visibleColumns, pinOffsets; tableColumns.tsx draws it).
 */

export type SortDir = 'asc' | 'desc'

/** What is chosen, by column id: the values a row must have one of; none for "all". */
export type Facets<K extends string = string> = Partial<Record<K, string[]>>

export interface TableView {
  sort: { column: string; dir: SortDir } | null
  filters: Facets
  hidden: string[]
  /** The columns kept at the left while the table scrolls sideways. */
  pinned: string[]
}

export const EMPTY_VIEW: TableView = { sort: null, filters: {}, hidden: [], pinned: [] }

/** A column as the view needs it: its id, the value it sorts by, and the values it is filtered by. */
export interface ViewColumn<R> {
  id: string
  /** What the column sorts by: a number or a text; null or undefined sorts last. */
  sortValue?: (row: R) => number | string | null | undefined
  /** What the column is filtered by: one value or several (a row's tags); absent, it is not filterable. */
  filterValue?: (row: R) => string | readonly string[] | null | undefined
}

// ---- Chosen values: the same rules the server-filtered lists use (listFacets.ts) ----

/** The facets with one column's values set (empty or null clears it) - the same object when nothing changes. */
export function withFacet<K extends string>(facets: Facets<K>, key: K, values: readonly string[] | null | undefined): Facets<K> {
  const v = [...new Set((values ?? []).filter(x => x !== ''))]
  const now = facets[key] ?? []
  if (now.length === v.length && now.every((x, i) => x === v[i])) return facets
  const next: Facets<K> = { ...facets }
  if (v.length === 0) delete next[key]
  else next[key] = v
  return next
}

/** The facets with one value of a column added, or taken away when it is already there. */
export function toggleFacet<K extends string>(facets: Facets<K>, key: K, value: string): Facets<K> {
  const now = facets[key] ?? []
  return withFacet(facets, key, now.includes(value) ? now.filter(x => x !== value) : [...now, value])
}

/** The facets with one value of a column added (a tag clicked on a row) - the same object when it is there. */
export function addFacet<K extends string>(facets: Facets<K>, key: K, value: string): Facets<K> {
  const now = facets[key] ?? []
  return now.includes(value) ? facets : withFacet(facets, key, [...now, value])
}

/** How many columns are filtered. */
export function activeCount(facets: Facets): number {
  return Object.values(facets).filter(v => !!v && v.length > 0).length
}

// ---- Sorting and hiding ----

/** The view sorted by `column` in `dir`; null clears the sort. Without `dir`: ascending, then descending, then cleared. */
export function sortBy(view: TableView, column: string, dir?: SortDir | null): TableView {
  if (dir === null) return { ...view, sort: null }
  if (dir) return { ...view, sort: { column, dir } }
  const now = view.sort?.column === column ? view.sort.dir : null
  return { ...view, sort: now === null ? { column, dir: 'asc' } : now === 'asc' ? { column, dir: 'desc' } : null }
}

/** The view with `column` hidden, or shown again when it is hidden. A hidden column is no longer pinned. */
export function toggleHidden<V extends Pick<TableView, 'hidden' | 'pinned'>>(view: V, column: string): V {
  if (view.hidden.includes(column)) return { ...view, hidden: view.hidden.filter(c => c !== column) }
  return { ...view, hidden: [...view.hidden, column], pinned: view.pinned.filter(c => c !== column) }
}

/** The view with `column` pinned at the left, or let go when it is pinned. */
export function togglePinned<V extends Pick<TableView, 'hidden' | 'pinned'>>(view: V, column: string): V {
  return { ...view, pinned: view.pinned.includes(column) ? view.pinned.filter(c => c !== column) : [...view.pinned, column] }
}

/**
 * Whether `column` may be hidden: it is not one the table always shows, and at least one other column stays - a table
 * with every column hidden would have no header left to bring one back from.
 */
export function canHide(ids: readonly string[], view: Pick<TableView, 'hidden'>, column: string, fixed: readonly string[] = []): boolean {
  if (fixed.includes(column) || view.hidden.includes(column)) return false
  return ids.some(id => id !== column && !view.hidden.includes(id))
}

/**
 * The columns drawn, in the order drawn: the pinned ones first, then the rest, each in the table's own order; the hidden
 * left out. A pin or a hide naming no column of the table changes nothing.
 */
export function visibleColumns(ids: readonly string[], view: Pick<TableView, 'hidden' | 'pinned'>): string[] {
  const shown = ids.filter(id => !view.hidden.includes(id))
  return [...shown.filter(id => view.pinned.includes(id)), ...shown.filter(id => !view.pinned.includes(id))]
}

/** How many of the drawn columns are pinned - they are the first ones (visibleColumns). */
export function pinnedCount(ids: readonly string[], view: Pick<TableView, 'hidden' | 'pinned'>): number {
  return ids.filter(id => !view.hidden.includes(id) && view.pinned.includes(id)).length
}

/** Where each pinned column stands from the table's left edge: the widths of the pinned columns before it, in pixels. */
export function pinOffsets(widths: readonly number[]): number[] {
  const out: number[] = []
  let left = 0
  for (const w of widths) {
    out.push(Math.round(left))
    left += Number.isFinite(w) && w > 0 ? w : 0
  }
  return out
}

// ---- What the view makes of the rows ----

function valuesOf<R>(col: ViewColumn<R>, row: R): string[] {
  const v = col.filterValue?.(row)
  if (v == null) return []
  return typeof v === 'string' ? [v] : [...v]
}

function keeps<R>(columns: readonly ViewColumn<R>[], filters: Facets, row: R, except?: string): boolean {
  for (const col of columns) {
    if (col.id === except) continue
    const chosen = filters[col.id]
    if (!chosen || chosen.length === 0) continue
    const have = valuesOf(col, row)
    if (!chosen.some(c => have.includes(c))) return false
  }
  return true
}

function compare(a: number | string | null | undefined, b: number | string | null | undefined): number {
  const none = (x: unknown) => x == null || x === ''
  if (none(a) || none(b)) return none(a) === none(b) ? 0 : none(a) ? 1 : -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' })
}

/** The rows the view keeps, in its order: filtered, then sorted (stable; an empty value last whichever way). */
export function applyView<R>(rows: readonly R[], columns: readonly ViewColumn<R>[], view: TableView): R[] {
  const kept = rows.filter(r => keeps(columns, view.filters, r))
  const col = view.sort ? columns.find(c => c.id === view.sort!.column && c.sortValue) : undefined
  if (!col || !view.sort) return kept
  const dir = view.sort.dir === 'asc' ? 1 : -1
  return kept
    .map((r, i) => ({ r, i, v: col.sortValue!(r) }))
    .sort((x, y) => {
      const none = (v: unknown) => v == null || v === ''
      if (none(x.v) !== none(y.v)) return none(x.v) ? 1 : -1
      return compare(x.v, y.v) * dir || x.i - y.i
    })
    .map(x => x.r)
}

/** One value a column can be filtered by, and how many rows the other columns' filters keep that have it. */
export interface ColumnChoice {
  value: string
  count: number
}

/**
 * A column's choices: every value of it among the rows the OTHER columns' filters keep, with how many have it, the most
 * first then by value; a chosen value no such row has is still there, at 0, last.
 */
export function columnChoices<R>(rows: readonly R[], columns: readonly ViewColumn<R>[], view: TableView, column: string): ColumnChoice[] {
  const col = columns.find(c => c.id === column)
  if (!col?.filterValue) return []
  const counts = new Map<string, number>()
  for (const r of rows) {
    if (!keeps(columns, view.filters, r, column)) continue
    for (const v of new Set(valuesOf(col, r))) counts.set(v, (counts.get(v) ?? 0) + 1)
  }
  const out = [...counts].map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, undefined, { numeric: true }))
  for (const v of view.filters[column] ?? []) if (!counts.has(v)) out.push({ value: v, count: 0 })
  return out
}

// ---- Remembered per browser ----

/** The view as kept: its sort, hidden and pinned columns, never its filters. */
export function viewToStore(view: TableView): string {
  return JSON.stringify({ sort: view.sort, hidden: view.hidden, pinned: view.pinned })
}

/** A kept view read back, checked: only columns of `known`, a sort of a sortable column, anything broken left out. */
export function viewFromStore(text: string | null | undefined, known: readonly string[], sortable: readonly string[] = known): TableView {
  if (!text) return EMPTY_VIEW
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return EMPTY_VIEW
  }
  if (!raw || typeof raw !== 'object') return EMPTY_VIEW
  const o = raw as { sort?: unknown; hidden?: unknown; pinned?: unknown }
  const s = o.sort as { column?: unknown; dir?: unknown } | null | undefined
  const sort = s && typeof s === 'object' && typeof s.column === 'string' && sortable.includes(s.column) && (s.dir === 'asc' || s.dir === 'desc')
    ? { column: s.column, dir: s.dir as SortDir }
    : null
  const ids = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((h): h is string => typeof h === 'string' && known.includes(h)))] : [])
  const hidden = ids(o.hidden)
  // Never every column hidden: there would be no header left to bring one back from.
  const kept = hidden.length >= known.length ? [] : hidden
  return { sort, filters: {}, hidden: kept, pinned: ids(o.pinned).filter(p => !kept.includes(p)) }
}

/** The kept view for `key`, or the empty one where storage is blocked or holds nothing good. */
export function readView(key: string, known: readonly string[], sortable?: readonly string[]): TableView {
  try {
    return viewFromStore(globalThis.localStorage?.getItem(key), known, sortable)
  } catch {
    return EMPTY_VIEW
  }
}

/** Keeps `view` for `key`; where storage is blocked it lasts the visit only. */
export function writeView(key: string, view: TableView): void {
  try {
    globalThis.localStorage?.setItem(key, viewToStore(view))
  } catch {
    // Kept for this visit only.
  }
}

// ---- The plane under a pinned column ----

/** A color as the browser computes it - `rgb(...)`, `rgba(...)` or `color(srgb ...)` - as 0-255 channels and an alpha; null if unread. */
export function parseCssColor(text: string | null | undefined): [number, number, number, number] | null {
  if (!text) return null
  const s = text.trim()
  const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(s)
  const alpha = (a: string | undefined) => (a === undefined ? 1 : a.endsWith('%') ? Number(a.slice(0, -1)) / 100 : Number(a))
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), alpha(rgb[4])]
  const srgb = /^color\(\s*srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?\s*\)$/i.exec(s)
  if (srgb) return [Number(srgb[1]) * 255, Number(srgb[2]) * 255, Number(srgb[3]) * 255, alpha(srgb[4])]
  if (s === 'transparent') return [0, 0, 0, 0]
  return null
}

/**
 * What a stack of translucent planes looks like, read bottom first (the page under a dialog's scrim under the dialog): each
 * laid over what is under it by its alpha, from `base` - the canvas - under them all. An opaque one hides what is under it.
 */
export function compositeColors(layers: readonly (readonly [number, number, number, number])[], base: readonly [number, number, number]): [number, number, number] {
  let out: [number, number, number] = [base[0], base[1], base[2]]
  for (const [r, g, b, a] of layers) {
    const k = Math.min(1, Math.max(0, a))
    out = [r * k + out[0] * (1 - k), g * k + out[1] * (1 - k), b * k + out[2] * (1 - k)]
  }
  return [Math.round(out[0]), Math.round(out[1]), Math.round(out[2])]
}
