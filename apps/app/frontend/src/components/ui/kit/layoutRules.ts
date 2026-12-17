/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/layoutRules.ts
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

/**
 * LAYOUT BY THE ROOM A PART HAS (from the review of a third-party kit, 2026-12-05): the container ladder the kit's `cq-*`
 * variants use (tailwind-preset.ts CONTAINER_LADDER - layoutRules.test.ts holds the two equal), and two decisions about it,
 * pure so they are tested without a DOM: the first width at which parts fit side by side, and how many columns a flow of
 * items takes so its last row has no item alone.
 */
export const CONTAINERS = {
  '2xs': 18, xs: 30, sm: 36, md: 40, lg: 44, xl: 48, '2xl': 52, '3xl': 56, '4xl': 60, '5xl': 72,
} as const

export type ContainerName = keyof typeof CONTAINERS

/** The narrowest step of the ladder at which parts of these least widths (rem) fit side by side, `gap` rem apart; null past it. */
export function firstFit(mins: readonly number[], gap = 1): ContainerName | null {
  const need = mins.reduce((a, b) => a + b, 0) + gap * Math.max(0, mins.length - 1)
  const step = (Object.entries(CONTAINERS) as [ContainerName, number][]).find(([, rem]) => rem >= need)
  return step ? step[0] : null
}

/**
 * How many columns `count` items take in `width` rem, each at least `minItem` wide and `gap` apart: as many as fit, then
 * fewer while that would leave one item alone in the last row (5 in 4 columns is 3 and 2, not 4 and 1).
 */
export function flowColumns(count: number, width: number, minItem: number, gap = 1): number {
  if (count <= 1) return Math.max(1, count)
  let cols = Math.max(1, Math.min(count, Math.floor((width + gap) / (minItem + gap))))
  while (cols > 2 && count % cols === 1) cols--
  return cols
}
