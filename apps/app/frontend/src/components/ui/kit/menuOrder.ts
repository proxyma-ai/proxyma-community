/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/menuOrder.ts
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

/**
 * A MENU'S ROWS IN ORDER (from the review of a third-party kit, 2026-12-05): the groups a call site wrote, what it left
 * out (a false or a null) dropped, empty groups gone - and every destructive row (`danger`) moved out of its group into
 * one of their own at the end, in the order written, so Delete and Remove are always last and set apart wherever a page
 * put them. Pure, so it is tested without a DOM.
 */
export function menuGroups<T extends { danger?: boolean }>(groups: ReadonlyArray<ReadonlyArray<T | false | null | undefined>>): T[][] {
  const kept = groups.map(g => g.filter((i): i is T => !!i))
  const safe = kept.map(g => g.filter(i => !i.danger)).filter(g => g.length > 0)
  const danger = kept.flatMap(g => g.filter(i => i.danger))
  return danger.length > 0 ? [...safe, danger] : safe
}
