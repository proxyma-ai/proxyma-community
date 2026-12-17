/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/rowStep.ts
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

/**
 * ONE ROW AFTER ANOTHER IN A ROW'S DIALOG (from the review of a third-party kit, 2026-12-05): which row Previous and Next
 * open from the one shown, and its place ("3 of 41") - over the rows the list shows NOW. When the row shown has just
 * left the list (its filter no longer keeps it, it was resolved), its last place stands for it: Next opens the row now
 * at that place, Previous the one before it, so reviewing a list one by one does not start over. Pure.
 */
export interface RowStep<K> {
  /** The row to open, or null at that end. */
  id: K | null
  /** Where it is in the list, from 0. */
  index: number
}

/** The row `dir` from `current` in `ids`; `lastIndex` is where `current` was when it was last in the list. */
export function stepRow<K>(ids: readonly K[], current: K, dir: 1 | -1, lastIndex = -1): RowStep<K> {
  const at = ids.indexOf(current)
  const i = at >= 0 ? at + dir : dir > 0 ? Math.max(0, lastIndex) : lastIndex - 1
  return i >= 0 && i < ids.length ? { id: ids[i], index: i } : { id: null, index: -1 }
}

/** Where `current` is - its place from 1 and how many there are - or null when it is not in the list. */
export function rowPlace<K>(ids: readonly K[], current: K): { n: number; of: number } | null {
  const at = ids.indexOf(current)
  return at >= 0 ? { n: at + 1, of: ids.length } : null
}
