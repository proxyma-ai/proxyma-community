/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/DataTable.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { Card } from './Card'
import { cn } from './cn'
import { HScroll } from './HScroll'
import { EmptyState, ErrorState } from './States'
import { Skeleton } from './Skeleton'
import { Tooltip } from './Tooltip'

/**
 * ONE TABLE for every data table in four apps - header, row and cell - and the phone layout that
 * goes with it. It was the app's own (2026-09-30, app UI review F23/F24) and never reached the
 * kit, so both consoles kept upper-case headers and their own paddings inside one table.
 *
 * - headers are sentence case in caption ink, the sort glyph always TRAILING the label, and a
 *   header aligned the way its column is (numbers and dates right, words left);
 * - `TABLE_CLASS` carries `.table-stack` (proxyma-primitives.css): below `sm` each row is a block
 *   and each cell a line labelled with its `data-label`. Give every cell but the row's name a
 *   `data-label` - the column heading, translated - and the phone layout comes for free.
 * - A table sits in a `Card padding="none"` inside an `HScroll`, which `TableCard` assembles - with
 *   its pager or footer under it. A table that runs on the page's own column (no card) takes
 *   `TABLE_FLUSH`, so its first and last columns line up with the text above it.
 */
export const TABLE_CLASS = 'table-stack w-full text-sm'

/**
 * A TABLE WHOSE ROWS OPEN THEIR DETAIL, BRIEF ON A PHONE (2026-11-16, the mobile audit: a key account's row stacked into
 * eight label/value lines, so five accounts were four screens): there each row is its name and its first two facts,
 * the rest a tap away in the detail it opens. With TABLE_CLASS: `cn(TABLE_CLASS, TABLE_BRIEF)`.
 */
export const TABLE_BRIEF = 'table-stack-brief'

/**
 * A LOG'S TABLE ON A PHONE (2026-11-18, the phone review: a model call stacked into twelve lines): its rows open no detail,
 * so none of their facts can be left out as TABLE_BRIEF does - they stand two to a line, each label over its value, the
 * row's name across both. With TABLE_CLASS: `cn(TABLE_CLASS, TABLE_PAIRS)`.
 */
export const TABLE_PAIRS = 'table-stack-pairs'

/**
 * A TABLE BESIDE A PANEL (2026-12-06, the UI review: a key account's tables scrolled sideways beside the assistant's panel
 * at 1280): with TABLE_CLASS, its rows stack as on a phone while the size container round it - the nearest
 * `container-type` - is under the ladder's `xl` (48rem), whatever the window. The card stays; a row's facts are two to a
 * line and its actions sit at its top right. Only inside a size container: with none round it, it stacks on a phone alone, as any table does.
 */
export const TABLE_NARROW = 'table-stack-narrow'

/**
 * A table WITHOUT a card around it, on the text column: from `sm` the first column has no left
 * padding and the last no right padding, so the words in the cells line up with the heading and
 * the paragraph above. It was typed out by hand at four call sites.
 */
// `table-flush` is a marker the stacked table's CSS reads (proxyma-primitives.css): on a phone its rows add no side padding.
export const TABLE_FLUSH = 'table-flush sm:[&_th:first-child]:pl-0 sm:[&_td:first-child]:pl-0 sm:[&_th:last-child]:pr-0 sm:[&_td:last-child]:pr-0'

/**
 * A table that runs to its card's sides, its first and last columns padded as the card is (`px-4 sm:px-6`): the text on
 * the card's text edge, the head's fill and the rules from side to side (TableCard `flush`).
 */
// Its first and last columns on the page's text edge: no card round a table since 2026-12-09 (no cards, no boxes).
export const TABLE_EDGE = 'sm:[&_th:first-child]:pl-0 sm:[&_td:first-child]:pl-0 sm:[&_th:last-child]:pr-0 sm:[&_td:last-child]:pr-0'

/**
 * THE TABLE'S CARD: `Card padding="none"`, clipped, the table in an `HScroll` (so a wide one
 * scrolls sideways with no bar), and a `footer` under it - a `ListPager` or a `TableFooter`. Every
 * table in the four apps assembled these three by hand; this file's own note named TableCard for
 * months before it existed.
 */
export function TableCard({ children, footer, ariaLabel, flush, className }: {
  /** The `<table className={TABLE_CLASS}>`. */
  children: ReactNode
  /** Under the table, inside the card: a pager, a total, a "showing 20 of 312". */
  footer?: ReactNode
  /** Names the scrolling region, where the table has no caption of its own. */
  ariaLabel?: string
  /**
   * THE TABLE'S TEXT ON THE CARD'S TEXT EDGE, THE TABLE ITSELF EDGE TO EDGE (the glass kit's, the maintainer,
   * 2026-12-06: "Use the glass kit's table header style properly, edge to edge"): the table runs to the card's sides
   * and its first and last columns take the card's own padding (`TABLE_EDGE`, 24px from `sm`), so the words in the cells
   * still line up with the card's text while the head's fill and every row's rule cross the whole card. It was the card
   * that was padded until then, and a fill stopped short of its edges. Since 2026-10-29 (the depth review) a flush table on the page is
   * still a card - the page is the canvas and a table of records stands on it as a sheet; it was no
   * card at all from 2026-10-28. INSIDE a card or a settings section's card it is that card's
   * content: no second card, only its rules (`.kit-card-flush` in proxyma-primitives.css). The app's,
   * the Enterprise pages' and the consoles' tables take it; the site's pages draw the plain card.
   */
  flush?: boolean
  className?: string
}) {
  if (flush) {
    return (
      <Card padding="none" className={cn('kit-card-flush kit-list-card table-flush overflow-hidden', TABLE_EDGE, className)}>
        <HScroll aria-label={ariaLabel}>{children}</HScroll>
        {footer && <div className="border-t border-line/30 px-4 sm:px-6">{footer}</div>}
      </Card>
    )
  }
  return (
    <Card padding="none" className={cn('kit-list-card overflow-hidden', className)}>
      <HScroll aria-label={ariaLabel}>{children}</HScroll>
      {footer && <div className="border-t border-line/30 px-4">{footer}</div>}
    </Card>
  )
}

/**
 * A body row. `interactive` for a row that opens something: pointer and the one row hover. `row-opens` marks it for the
 * stylesheet, whose flush table then lets that hover fill reach 12px past the text (proxyma-primitives.css).
 */
// A row fades in as it mounts - in place of TableSkeletonRows, or as a refetch adds it. Rows are
// keyed, so a re-sort or a live update of a row that is already there does not replay it.
export const TR = 'border-b border-line last:border-b-0 animate-fade-in'
export const TR_INTERACTIVE = 'row-opens cursor-pointer transition-colors mouse:hover:bg-ink-caption/5 focus-within:bg-ink-caption/5'

/**
 * The header row: its words over a line, with no fill - a fill is a box, and there are none since 2026-12-09 (the
 * maintainer: "Avoid to use cards/boxes. Infact, review all and every pages").
 */
export const THEAD_TR = 'border-b border-line'

/** A body cell's padding - one value, so rows line up across every table. */
export const TD = 'px-4 py-3'

/**
 * The COMPACT density, for a log read many rows at a time (the per-call ledger, a transfer
 * report): 12px text (`text-xs`) and `px-3 py-2`, header and body alike. A table uses one density throughout.
 */
export const TD_COMPACT = 'px-3 py-2 text-xs'

const TH = 'px-4 py-3 text-xs font-medium text-ink-caption whitespace-nowrap'
const TH_COMPACT = 'px-3 py-2 text-xs font-medium text-ink-caption whitespace-nowrap'

type Align = 'left' | 'right'

/** `wrap`: a header may take two lines, bottom-aligned - a narrow figures column ("Cache write"). */
const TH_WRAP = 'whitespace-normal align-bottom'

/** `data-pin`: a leading header's place beside pinned columns - `{...columns.leadProps(0)}` (useTableColumns). */
export function Th({ children, align = 'left', compact, wrap, className, 'data-pin': pin }: {
  children?: ReactNode; align?: Align; compact?: boolean; wrap?: boolean; className?: string; 'data-pin'?: string
}) {
  return <th scope="col" data-pin={pin} className={cn(compact ? TH_COMPACT : TH, align === 'right' ? 'text-right' : 'text-left', wrap && TH_WRAP, className)}>{children}</th>
}

export type SortDir = 'asc' | 'desc'
export interface SortState<K extends string> { key: K; dir: SortDir }

/** A header that sorts its column (click to toggle) and explains it (hover). */
export function SortTh<K extends string>({ label, sortKey, sort, onSort, align = 'left', tooltip, compact, wrap, className }: {
  label: string
  sortKey: K
  sort: SortState<K> | null
  onSort: (key: K) => void
  align?: Align
  tooltip?: string
  compact?: boolean
  wrap?: boolean
  className?: string
}) {
  const active = sort?.key === sortKey
  const button = (
    <button
      type="button"
      onClick={() => onSort(sortKey)}
      // A right-aligned column's arrow goes BEFORE its words, so the words end on the column's right
      // edge with the figures under them (the maintainer's review, 2026-10-29: the label sat an
      // arrow's width left of its numbers).
      className={cn('inline-flex items-center gap-1 mouse:hover:text-ink-primary transition-colors focus-ring rounded-sm',
        align === 'right' && 'flex-row-reverse', active && 'text-ink-primary')}
    >
      <span>{label}</span>
      {active
        ? (sort!.dir === 'asc' ? <ArrowUp size={12} aria-hidden="true" /> : <ArrowDown size={12} aria-hidden="true" />)
        : <ArrowUpDown size={12} className="opacity-40" aria-hidden="true" />}
    </button>
  )
  return (
    <th
      scope="col"
      aria-sort={active ? (sort!.dir === 'asc' ? 'ascending' : 'descending') : undefined}
      className={cn(compact ? TH_COMPACT : TH, align === 'right' ? 'text-right' : 'text-left', wrap && TH_WRAP, className)}
    >
      {tooltip ? <Tooltip label={tooltip}>{button}</Tooltip> : button}
    </th>
  )
}

/**
 * A skeleton column: the bar's width, or the width plus the CELL's own classes - the
 * `hidden sm:table-cell` of a column the table drops on a narrow screen, which a skeleton has to
 * drop too or a loading table shows columns the loaded one does not.
 */
export type SkeletonColumn = string | { width: string; cellClassName?: string }

/** Skeleton rows shaped like the table's columns (Tailwind width classes), at the cells' padding. */
export function TableSkeletonRows({ rows, columns, compact }: { rows: number; columns: SkeletonColumn[]; compact?: boolean }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className={TR}>
          {columns.map((col, c) => {
            const { width, cellClassName } = typeof col === 'string' ? { width: col, cellClassName: undefined } : col
            return <td key={c} className={cn(compact ? TD_COMPACT : TD, cellClassName)}><Skeleton className={cn('h-3', width)} /></td>
          })}
        </tr>
      ))}
    </>
  )
}

/**
 * The line under a table - "Showing 50 of 312" and a way to see more - on the table's own padding,
 * divided from the last row.
 */
export function TableFooter({ children, action, className }: { children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-center justify-between gap-3 px-4 py-3 border-t border-line/30 text-xs text-ink-caption', className)}>
      <span className="data-readout">{children}</span>
      {action}
    </div>
  )
}

/** The one row a table shows when it is empty: the kit `EmptyState` across every column. */
export function TableEmptyRow({ colSpan, children, action }: { colSpan: number; children: ReactNode; action?: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4">
        <EmptyState action={action}>{children}</EmptyState>
      </td>
    </tr>
  )
}

/**
 * THE ONE ROW A TABLE SHOWS WHEN IT COULD NOT LOAD - TableEmptyRow's error twin: an ErrorState across
 * every column, with what went wrong and a way to try again (2026-11-10, the UI review: both consoles
 * drew it by hand, `<tr><td colSpan className="px-4"><ErrorState>`, four times).
 */
export function TableErrorRow({ colSpan, title, children, action }: {
  colSpan: number
  title: ReactNode
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4">
        <ErrorState title={title} action={action}>{children}</ErrorState>
      </td>
    </tr>
  )
}

/**
 * HOW A TABLE ROW OPENS ITS DIALOG: a real button in the row's name cell, announced as opening a
 * dialog (ListRow's approach). The row keeps its click for a pointer anywhere on it, but is no tab
 * stop of its own - a focusable row CONTAINING other focusable controls (a copy button, a checkbox)
 * with no role or name saying what it did. `TR_INTERACTIVE`'s focus-within tint marks the row while
 * this has focus. Moved into the kit on 2026-11-10 (the UI review): both consoles carried the same file.
 */
export function RowOpenButton({ onOpen, label, children }: {
  onOpen: () => void
  /** The accessible name where the visible text alone does not say what opens. */
  label?: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={label}
      // The row's own click would open the same dialog a second time.
      onClick={e => { e.stopPropagation(); onOpen() }}
      className="max-w-full min-w-0 text-left focus-ring rounded-sm"
    >
      {children}
    </button>
  )
}

/**
 * WHO A ROW IS - a name over a second line (an email, a role, an id) in a table's first cell: the
 * name at the row's weight, the line under it in caption ink, both cut rather than wrapped. The
 * user tables drew it by hand, and the site's scenes copied them.
 *
 * `wrap` for a name that is a sentence - a plan's action: it wraps instead. A cut name holds its column at the whole
 * name's width, since a table sizes a column by what it cannot break, and a long one pushed the plan past its card
 * (the UI review, 2026-12-06).
 */
export function IdentityCell({ name, sub, leading, wrap }: { name: ReactNode; sub?: ReactNode; leading?: ReactNode; wrap?: boolean }) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      {leading}
      <div className="min-w-0">
        <div className={cn('text-sm font-medium text-ink-primary', wrap ? 'break-words' : 'truncate')}>{name}</div>
        {sub && <div className="text-xs text-ink-caption truncate">{sub}</div>}
      </div>
    </div>
  )
}
