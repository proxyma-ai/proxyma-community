/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/FilterBar.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import type { ReactNode } from 'react'
import { cn } from './cn'
import { HScroll } from './HScroll'
import { Select } from './Select'
import { usePhone } from './usePhone'

export interface FilterOption<K extends string> {
  key: K
  label: ReactNode
  count?: number
}

/**
 * A ROW OF FILTERS over a list - All, Files, Jira, Web; Applies, Tailored out, All. One chosen at a
 * time, each with its count. In the kit's `HScroll`, so a long row scrolls sideways with no
 * scrollbar.
 *
 * THE SHAPE OF A TAB BAR, since 2026-10-30 (the maintainer: "should be similar to the sub menu bar
 * as the other pages"): SegmentedControl's track - 8px, the control's edge, 2px in - with the chosen
 * filter in the brand's fill, as SubNavTabs draws it (the glass kit's, since 2026-12-06; a sunken well
 * with a lifted pill before). The semantics stay a filter's: buttons with `aria-pressed` in a labelled
 * group, since nothing here is a tab panel. They were outlined chips from 2026-10-14.
 *
 * `wrap` lays the chips out on as many lines as they need instead: for a row in a NARROW column -
 * a list beside its detail - where the last chip would otherwise start cut off behind the fade at
 * every width, and a person has to discover that the row scrolls to find a filter at all.
 */
export function FilterChips<K extends string>({ options, active, onChange, ariaLabel, className, wrap = false }: {
  options: readonly FilterOption<K>[]
  active: K
  onChange: (key: K) => void
  ariaLabel: string
  className?: string
  wrap?: boolean
}) {
  const row = (
    <div role="group" aria-label={ariaLabel}
      className={cn('inline-flex items-center gap-0.5 rounded-md border border-edge bg-surface-alt p-0.5', wrap ? 'flex-wrap' : 'w-max')}>
      {options.map(o => {
        const on = o.key === active
        return (
          <button
            key={o.key}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.key)}
            className={cn(
              'shrink-0 flex items-center gap-1.5 whitespace-nowrap h-6 touch:h-10 px-3 rounded-sm text-xs font-medium focus-ring',
              'transition-[background-color,color] duration-base ease-out',
              on ? 'bg-brand-solid text-brand-on-solid' : 'text-ink-secondary mouse:hover:text-ink-primary',
            )}
          >
            <span>{o.label}</span>
            {o.count !== undefined && <span className={cn('text-xs font-normal data-readout', on ? 'text-brand-on-solid/80' : 'text-ink-caption')}>{o.count}</span>}
          </button>
        )
      })}
    </div>
  )
  if (wrap) return <div className={className}>{row}</div>
  return <HScroll focusable={false} className={className}>{row}</HScroll>
}

export interface ChoiceChip<K extends string> {
  key: K
  label: ReactNode
  /** A 14px glyph before the label. */
  icon?: ReactNode
}

/**
 * CHOICE CHIPS - one of a few ways to see a list, a shop's "Popular, Price low to high" (2026-11-09, the maintainer,
 * pointing at one for the Approvals page's sort): outlined buttons as tall as a field, each with its glyph, the chosen
 * one in the brand's border and ink. Buttons with `aria-pressed` in a labelled group; they wrap.
 */
export function ChoiceChips<K extends string>({ options, active, onChange, ariaLabel, className }: {
  options: readonly ChoiceChip<K>[]
  active: K
  onChange: (key: K) => void
  ariaLabel: string
  className?: string
}) {
  // ON A PHONE ONE CHIP (the mobile audit, 2026-11-16: a sort of four ways was two rows of chips over the list): the
  // chosen way, with its glyph, opening the others - as a filter's chip does. Words only: a label that is not text
  // keeps the row.
  const phone = usePhone()
  const chosen = options.find(o => o.key === active)
  if (phone && options.every(o => typeof o.label === 'string')) {
    return (
      <Select<K>
        look="chip"
        className={cn('max-w-full', className)}
        ariaLabel={ariaLabel}
        chipIcon={chosen?.icon}
        value={active}
        onChange={onChange}
        options={options.map(o => ({ value: o.key, label: o.label as string }))}
      />
    )
  }
  return (
    <div role="group" aria-label={ariaLabel} className={cn('flex flex-wrap items-center gap-2', className)}>
      {options.map(o => {
        const on = o.key === active
        return (
          <button
            key={o.key}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.key)}
            className={choiceChipClass(on)}
          >
            {o.icon}
            <span>{o.label}</span>
          </button>
        )
      })}
    </div>
  )
}

/**
 * ONE CHOICE AS A CHIP - the sort's ways (ChoiceChips), a list's kinds on a filter row (the Sources page's types, 2026-11-17:
 * "similar to sort cards in Youtube assistant, with 'Files', 'Confluence' and 'More'"): the field's plane and a line edge,
 * the chosen one in the brand's border and ink. A `FilterRow` item fits it to the line and puts the rest under More.
 */
export function choiceChipClass(on: boolean): string {
  return cn(
    'inline-flex items-center gap-1.5 h-7 touch:h-tap px-2.5 rounded-md border bg-surface text-sm font-ui whitespace-nowrap focus-ring',
    'transition-colors duration-fast ease-out',
    on ? 'border-brand-solid/60 text-brand-legible font-medium'
      : 'border-edge text-ink-secondary mouse:hover:border-ink-caption/60 mouse:hover:text-ink-primary',
  )
}

/**
 * The bar over a list: the filters on the left, a search and toggles on the right, stacking on a
 * phone (search first, full width). Its slots take kit parts.
 */
export function FilterBar({ filters, search, children, className }: {
  filters?: ReactNode
  search?: ReactNode
  /** Toggles or actions beside the search. */
  children?: ReactNode
  className?: string
}) {
  // ON A PHONE THE FILTERS AND THE SEARCH SHARE A ROW while they fit (2026-11-17: a Type chip on a line of its own, at
  // its label's width, over a search field): the chips at their own width, the search taking the rest and at least
  // 12rem - more chips than fit leave the search a line of its own under them.
  //
  // FROM `sm` ON ONE LINE TOO (the maintainer, 2026-12-13, of Settings > Logs: "Should be in the same line"): the chips
  // take what the search leaves - the FilterRow puts what does not fit under More - and the search a field's width at the
  // right. With toggles beside the search there is no room for one line: the filters over the search and the toggles.
  if (!children) {
    return (
      <div className={cn('flex flex-wrap sm:flex-nowrap items-center gap-4 sm:gap-3', className)}>
        {filters && <div className="min-w-0 max-w-full sm:flex-1">{filters}</div>}
        {search && (
          <div className={cn('flex-1 min-w-0 basis-48', filters ? 'sm:flex-none sm:basis-auto sm:w-64 lg:w-72' : 'sm:min-w-[16rem] sm:max-w-sm')}>
            {search}
          </div>
        )}
      </div>
    )
  }
  return (
    // 16px between its lines on a phone, the page header's own rhythm there (2026-11-17: "Unbalance line spacing").
    <div className={cn('flex flex-wrap items-center gap-4 sm:block sm:space-y-3', className)}>
      {filters && <div className="min-w-0 max-w-full">{filters}</div>}
      {/* The row WRAPS rather than overflow (the maintainer, 2026-11-05: the call log's search shrank to
          nothing and its Download ran off the edge in a narrow Settings window). The search keeps a
          usable width and the controls move under it when both do not fit; the controls wrap among
          themselves too, so the last of them is never cut off. Spread to the row's two ends rather than pushed
          right (the maintainer, 2026-11-10, the call log: the controls under the search sat at the right edge,
          lined up with nothing): on one line the controls end at the right; wrapped, they start under the search. */}
      {(search || children) && (
        // With controls beside the search (a toggle), they take the whole row under the chips on a phone: beside a chip the
        // search shrank and the toggle's words wrapped three to a line (Enterprise's Sources, 2026-11-17).
        <div className={cn('flex-1 min-w-0 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-4 sm:gap-3', children ? 'basis-full' : 'basis-48')}>
          {search && <div className="flex-1 min-w-0 sm:min-w-[16rem] sm:max-w-sm">{search}</div>}
          {children && <div className="flex flex-wrap items-center gap-3 min-w-0">{children}</div>}
        </div>
      )}
    </div>
  )
}

/**
 * A ROW OF CONTROLS OVER A PAGE'S CONTENT - a period and a version picker at the left, an export
 * and a refresh at the right: wrapping onto a second line on a phone rather than overflowing it,
 * `gap-3` between controls (the spacing table's action row). Not `role="toolbar"`, which promises
 * arrow-key movement between its controls; a labelled group when `label` names it. The filters a
 * LIST takes are `FilterBar`; the page header's own actions are `PageHeader`'s.
 */
export function Toolbar({ start, end, label, className }: {
  start?: ReactNode
  end?: ReactNode
  label?: string
  className?: string
}) {
  return (
    <div role={label ? 'group' : undefined} aria-label={label} className={cn('flex flex-wrap items-center justify-between gap-3', className)}>
      {start && <div className="flex flex-wrap items-center gap-3 min-w-0">{start}</div>}
      {end && <div className="flex flex-wrap items-center gap-3 ml-auto">{end}</div>}
    </div>
  )
}
