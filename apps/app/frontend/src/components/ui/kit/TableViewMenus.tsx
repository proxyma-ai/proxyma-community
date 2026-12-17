/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/TableViewMenus.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import { cloneElement, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactElement, type RefObject } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, Columns3, Eye, EyeOff, Filter, Pin, PinOff, X } from 'lucide-react'
import { Button } from './Button'
import { Checkbox } from './Checkbox'
import { cn } from './cn'
import { IconButton } from './IconButtons'
import { MenuGroup } from './menu'
import { MOTION_MS, prefersReducedMotion } from './motion'
import { MenuEmpty, MenuRow, Popover } from './Popover'
import { Presence } from './Presence'
import { SearchInput } from './SearchInput'
import {
  activeCount, applyView, canHide, columnChoices, compositeColors, EMPTY_VIEW, parseCssColor, pinnedCount, pinOffsets, readView, sortBy, toggleHidden,
  togglePinned, visibleColumns, withFacet, writeView, type SortDir, type TableView, type ViewColumn,
} from './tableView'
import { Tooltip } from './Tooltip'
import { usePhone } from './usePhone'

/** The words of a column's menu, translated by the app (its wrapper hook), never here. */
export interface ColumnMenuLabels {
  /** The chevron's name, with the column's: "Options for When". */
  menu: (column: string) => string
  sortAsc: string
  sortDesc: string
  clearSort: string
  /** The search over a column's values, and a text column's "contains" box. */
  search: string
  /** Clears what is chosen in this column. */
  clearFilter: string
  /** Said when no value matches the search. */
  noMatch: string
  /** Said, unseen, after a filtered column's name. */
  filtered: string
  pin: string
  unpin: string
  hide: string
  /** A hidden column's row in any header's menu: "Show Took". */
  show: (column: string) => string
}

const TH = 'px-4 py-3 text-xs font-medium text-ink-caption whitespace-nowrap'
const TH_COMPACT = 'px-3 py-2 text-xs font-medium text-ink-caption whitespace-nowrap'
const TH_WRAP = 'whitespace-normal align-bottom'

// ---- The table's columns: shown, hidden, pinned - remembered in this browser ----

/**
 * THE PLANE A TABLE STANDS ON, as the reader sees it: every translucent background from the page up to the table laid over
 * the canvas - and, in a dialog, the scrim between the page and the panel, which is no ancestor of it. A pinned column is
 * filled with it, so what scrolls under the column is hidden and the column reads as the plane round it. Read again as
 * the appearance changes (the frontend rule: code that caches a plane observes data-mode).
 */
function planeUnder(table: HTMLElement): string | null {
  const chain: HTMLElement[] = []
  for (let n = table.parentElement; n; n = n.parentElement) chain.unshift(n)
  const layers: [number, number, number, number][] = []
  for (const n of chain) {
    if (n.hasAttribute('data-dialog-panel')) {
      document.querySelectorAll<HTMLElement>('.modal-scrim').forEach(scrim => {
        const c = parseCssColor(getComputedStyle(scrim).backgroundColor)
        if (c && c[3] > 0) layers.push(c)
      })
    }
    const c = parseCssColor(getComputedStyle(n).backgroundColor)
    if (c && c[3] > 0) layers.push(c)
  }
  const canvas = getComputedStyle(document.documentElement).getPropertyValue('--canvas').trim().split(/\s+/).map(Number)
  if (canvas.length !== 3 || canvas.some(v => !Number.isFinite(v))) return null
  return `rgb(${compositeColors(layers, [canvas[0], canvas[1], canvas[2]]).join(' ')})`
}

/** A column as its table names it: its id, its heading (translated) and whether it is always shown. */
export interface TableColumnDef {
  id: string
  label: string
  /** Never hidden - the row's name. */
  fixed?: boolean
}

/** What `useTableColumns` gives a table: the columns to draw and how to draw each one's cells. */
export interface TableColumns {
  /** The columns drawn, in order: the pinned ones first, the hidden left out (on a phone, every column, as written). */
  order: string[]
  /** Every column of the table, as given. */
  all: readonly TableColumnDef[]
  /** The hidden ones, to bring back. */
  hidden: readonly TableColumnDef[]
  isPinned: (id: string) => boolean
  canHide: (id: string) => boolean
  togglePin: (id: string) => void
  hide: (id: string) => void
  show: (id: string) => void
  /** A cell's key: it changes when the column is pinned or let go, so its cells come in afresh, fading. */
  cellKey: (id: string) => string
  /** A cell's own attributes, header and body alike: its place among the pinned, and its motion. */
  cellProps: (id: string) => { className?: string; 'data-pin'?: string; 'data-pin-last'?: string }
  /**
   * A row's cells in the drawn order: each `<td>` of `cells` (by column id) keyed and given its place among the pinned
   * and its motion, its own class kept - `{columns.draw({ name: <td ...>, size: <td ...> })}`. A column not drawn is
   * left out; one with no cell given draws nothing.
   */
  draw: (cells: Readonly<Record<string, ReactElement<{ className?: string }>>>) => ReactElement[]
  /**
   * A LEADING cell's place, header and body alike - a row's selection box, drawn before every column (`leading` in
   * useTableColumns): while any column is pinned it stands pinned too, first, so a pinned column never covers it.
   */
  leadProps: (index: number) => { 'data-pin'?: string }
  /** The table's class while a column is pinned - `cn(TABLE_CLASS, columns.tableClass)`. */
  tableClass: string
  /** On the `<table>`: where the pinned columns stand is measured from its header. */
  tableRef: RefObject<HTMLTableElement>
}

/**
 * A TABLE'S COLUMNS AS ITS READER LEFT THEM (the maintainer, 2026-12-13: "Each column header have a chevron-down button to
 * open a menu which has: sort, filter, pin column, hide column"): which are hidden and which pinned at the left, kept in
 * this browser under `storageKey` (tableView.ts readView, checked as it is read). The sort and the filters are the page's
 * own - the server's, on a paged log - and never kept here.
 *
 * A column shown or pinned fades in; one hidden fades out first (MOTION_MS.fast), and under reduced motion it goes at
 * once. The pinned columns' offsets are measured from the header cells after every render and as the table resizes, and
 * set on the table as `--pin-N` (proxyma-primitives.css, "PINNED COLUMNS"). On a phone the table stacks, so every column
 * is drawn in its own order there: a hidden one is not lost to a reader who cannot reach the headers.
 */
export function useTableColumns(storageKey: string, columns: readonly TableColumnDef[], options: {
  /** Cells drawn before the columns in every row, never hidden or moved - a selection box. */
  leading?: number
} = {}): TableColumns {
  const lead = options.leading ?? 0
  const ids = useMemo(() => columns.map(c => c.id), [columns])
  const fixed = useMemo(() => columns.filter(c => c.fixed).map(c => c.id), [columns])
  const [layout, setLayout] = useState(() => {
    const v = readView(storageKey, ids, [])
    return { hidden: v.hidden.filter(h => !fixed.includes(h)), pinned: v.pinned }
  })
  // A column whose cells are fading out, and the ones fading in, for a moment.
  const [leaving, setLeaving] = useState<string | null>(null)
  const [arriving, setArriving] = useState<string[]>([])
  const phone = usePhone()
  const tableRef = useRef<HTMLTableElement>(null)

  useEffect(() => {
    writeView(storageKey, { sort: null, filters: {}, hidden: layout.hidden, pinned: layout.pinned })
  }, [storageKey, layout])

  useEffect(() => {
    if (arriving.length === 0) return
    const timer = setTimeout(() => setArriving([]), MOTION_MS.base)
    return () => clearTimeout(timer)
  }, [arriving])

  const arrive = (id: string) => { if (!prefersReducedMotion()) setArriving(a => [...a, id]) }
  const togglePin = useCallback((id: string) => {
    setLayout(l => togglePinned(l, id))
    arrive(id)
  }, [])
  const show = useCallback((id: string) => {
    setLayout(l => (l.hidden.includes(id) ? toggleHidden(l, id) : l))
    arrive(id)
  }, [])
  const hide = useCallback((id: string) => {
    const commit = () => { setLeaving(null); setLayout(l => (l.hidden.includes(id) ? l : toggleHidden(l, id))) }
    if (prefersReducedMotion()) { commit(); return }
    setLeaving(id)
    setTimeout(commit, MOTION_MS.fast)
  }, [])

  const order = phone ? [...ids] : visibleColumns(ids, layout)
  const pins = phone ? 0 : pinnedCount(ids, layout)

  // Where each pinned column stands - the widths of those before it, read off the header row - and the plane it is filled
  // with; again as the table resizes and as the appearance changes.
  useLayoutEffect(() => {
    const table = tableRef.current
    if (!table || pins === 0) return
    const measure = () => {
      const head = table.tHead?.rows[0]
      if (!head) return
      const cells = Array.from(head.cells).slice(0, lead + pins)
      pinOffsets(cells.map(c => c.getBoundingClientRect().width)).forEach((left, i) => table.style.setProperty(`--pin-${i}`, `${left}px`))
    }
    const fill = () => {
      const plane = planeUnder(table)
      if (plane) table.style.setProperty('--pin-fill', plane)
    }
    measure()
    fill()
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    watch?.observe(table)
    const look = typeof MutationObserver === 'undefined' ? null : new MutationObserver(fill)
    look?.observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode', 'data-backdrop', 'class', 'style'] })
    return () => { watch?.disconnect(); look?.disconnect() }
  })

  const cellProps = (id: string) => {
    const at = order.indexOf(id)
    const pinned = at >= 0 && at < pins
    return {
      className: id === leaving ? 'animate-fade-out' : arriving.includes(id) ? 'animate-fade-in' : undefined,
      ...(pinned ? { 'data-pin': String(lead + at) } : {}),
      ...(pinned && at === pins - 1 ? { 'data-pin-last': '' } : {}),
    }
  }
  const cellKey = (id: string) => (order.indexOf(id) < pins ? `${id}:pinned` : id)

  return {
    order,
    all: columns,
    hidden: phone ? [] : columns.filter(c => layout.hidden.includes(c.id)),
    isPinned: id => layout.pinned.includes(id),
    canHide: id => canHide(ids, layout, id, fixed),
    togglePin,
    hide,
    show,
    cellKey,
    cellProps,
    draw: cells => order.flatMap(id => {
      const cell = cells[id]
      if (!cell) return []
      const { className, ...own } = cellProps(id)
      return [cloneElement(cell, { key: cellKey(id), ...own, className: cn(cell.props.className, className) })]
    }),
    leadProps: index => (pins > 0 && index < lead ? { 'data-pin': String(index) } : {}),
    tableClass: pins > 0 ? 'kit-pins' : '',
    tableRef,
  }
}

// ---- A column's header and its menu ----

/** A column's sort, as the page holds it: which way it is sorted now and how to change it. */
export interface ColumnSort {
  dir: SortDir | null
  onSort: (dir: SortDir | null) => void
  /** A click on the column's name - the page's own turn of the sort; ascending, descending, none when absent. */
  onToggle?: () => void
}

/** One value a column can be filtered by: its words and, where the list counts it, how many rows have it. */
export interface ColumnChoiceOption {
  value: string
  label: string
  count?: number
}

/**
 * A COLUMN'S FILTER, as the page already filters - the same state as its chips, so the header and the chip never disagree:
 * - `choices`: values to keep, several at once (`multiple`) or one (a server's single filter, a period); `active` says
 *   whether the column is narrowed where having a value chosen does not (a period's default);
 * - `text`: the rows whose value contains some words.
 */
export type ColumnFilter =
  | { kind: 'choices'; options: readonly ColumnChoiceOption[]; chosen: readonly string[]; onChange: (values: string[]) => void; multiple?: boolean; active?: boolean }
  | { kind: 'text'; value: string; onChange: (text: string) => void }

function filterActive(filter: ColumnFilter | undefined): boolean {
  if (!filter) return false
  if (filter.kind === 'text') return filter.value.trim() !== ''
  return filter.active ?? filter.chosen.length > 0
}

// A search box keeps its own editing keys: the menu's keyboard would take Home and End to its first and last rows.
function keepEditingKeys(e: KeyboardEvent<HTMLElement>) {
  if (e.key === 'Home' || e.key === 'End' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') e.stopPropagation()
}

/**
 * A COLUMN'S HEADER WITH ITS MENU (the maintainer, 2026-12-13): its name - a click sorts by it where it sorts - and a
 * chevron, an icon button with no fill, opening the kit's menu: sort ascending, descending or not at all; the column's
 * filter (its values, checked - counted where the list counts them - or a "contains" box); pin the column at the left or
 * let it go; hide it; and every hidden column, to show again. Each part only where the page gives it. A `<th>`, so it
 * sits in the kit's tables; the header row is not drawn on a phone, where the chips and the search filter the list.
 */
export function ColumnMenu({ id, label, tooltip, align = 'left', compact, wrap, className, sort, filter, table, labels }: {
  /** The column's id in `table`. */
  id: string
  label: string
  /** What the column holds, said on hover over its name. */
  tooltip?: string
  align?: 'left' | 'right'
  /** The log tables' density (`Th compact`). */
  compact?: boolean
  /** A heading that may take two lines, bottom-aligned. */
  wrap?: boolean
  className?: string
  /** Absent: the column does not sort. */
  sort?: ColumnSort
  /** Absent: the column has no filter. */
  filter?: ColumnFilter
  /** The table's columns (useTableColumns): pin, hide and the hidden ones; absent, the menu offers none of them. */
  table?: TableColumns
  labels: ColumnMenuLabels
}) {
  const [query, setQuery] = useState('')
  const dir = sort?.dir ?? null
  const filtered = filterActive(filter)
  const pinned = table?.isPinned(id) ?? false
  const own = table?.cellProps(id)

  const name = sort ? (
    <button type="button" onClick={() => (sort.onToggle ? sort.onToggle() : sort.onSort(dir === null ? 'asc' : dir === 'asc' ? 'desc' : null))}
      className={cn('inline-flex items-center gap-1 rounded-sm focus-ring transition-colors mouse:hover:text-ink-primary',
        align === 'right' && 'flex-row-reverse', (dir || filtered) && 'text-ink-primary')}>
      <span>{label}</span>
      {dir === 'asc' ? <ArrowUp size={12} aria-hidden="true" /> : dir === 'desc' ? <ArrowDown size={12} aria-hidden="true" />
        : <ArrowUpDown size={12} className="opacity-40" aria-hidden="true" />}
    </button>
  ) : <span className={cn(filtered && 'text-ink-primary')}>{label}</span>

  const options = filter?.kind === 'choices' ? filter.options : []
  const shown = options.filter(o => !query || o.label.toLowerCase().includes(query.toLowerCase()))

  return (
    <th scope="col" aria-sort={dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : undefined}
      data-pin={own?.['data-pin']} data-pin-last={own?.['data-pin-last']}
      className={cn(compact ? TH_COMPACT : TH, align === 'right' ? 'text-right' : 'text-left', wrap && TH_WRAP, own?.className, className)}>
      <span className={cn('flex items-center gap-1 max-w-full', align === 'right' && 'flex-row-reverse')}>
        {tooltip ? <Tooltip label={tooltip}>{name}</Tooltip> : name}
        {filtered && <Filter size={12} className="shrink-0 text-ink-primary" aria-hidden="true" />}
        {filtered && <span className="sr-only">{labels.filtered}</span>}
        <Popover placement={align === 'right' ? 'bottom-end' : 'bottom-start'} widthClass="w-64" ariaLabel={labels.menu(label)}
          onOpenChange={o => { if (!o) setQuery('') }}
          trigger={({ open, toggle, ref }) => (
            <IconButton ref={ref} icon={ChevronDown} size="sm" label={labels.menu(label)} aria-haspopup="menu" aria-expanded={open}
              onClick={toggle}
              // The header keeps its height: the 24px target hangs over the cell's padding.
              className={cn('-my-1 [&>svg]:transition-transform [&>svg]:duration-fast', open && 'text-ink-primary [&>svg]:rotate-180')} />
          )}>
          {close => (
            <div className="text-left font-normal whitespace-normal">
              {sort && (
                <MenuGroup>
                  <MenuRow role="menuitemradio" icon={<ArrowUp aria-hidden="true" />} title={labels.sortAsc} trailing={dir === 'asc' ? 'check' : undefined}
                    onSelect={() => { sort.onSort('asc'); close() }} />
                  <MenuRow role="menuitemradio" icon={<ArrowDown aria-hidden="true" />} title={labels.sortDesc} trailing={dir === 'desc' ? 'check' : undefined}
                    onSelect={() => { sort.onSort('desc'); close() }} />
                  {dir && <MenuRow icon={<X aria-hidden="true" />} title={labels.clearSort} onSelect={() => { sort.onSort(null); close() }} />}
                </MenuGroup>
              )}
              {filter?.kind === 'choices' && (
                <MenuGroup>
                  {options.length > 6 && (
                    <div className="px-3 py-1" onKeyDown={keepEditingKeys}>
                      <SearchInput value={query} onChange={setQuery} ariaLabel={labels.search} placeholder={labels.search} />
                    </div>
                  )}
                  {shown.map(o => {
                    const on = filter.chosen.includes(o.value)
                    return (
                      <MenuRow key={o.value} role={filter.multiple ? 'menuitemcheckbox' : 'menuitemradio'}
                        title={(
                          <span className="flex items-baseline justify-between gap-3">
                            <span className={cn('truncate', o.count === 0 && 'text-ink-caption')}>{o.label}</span>
                            {o.count !== undefined && <span className="text-xs tabular-nums text-ink-caption">{o.count.toLocaleString()}</span>}
                          </span>
                        )}
                        // The check's room is kept on every row, so the counts stand in one column.
                        trailing={on ? 'check' : <span className="w-3.5 shrink-0" aria-hidden="true" />}
                        onSelect={() => {
                          if (filter.multiple) filter.onChange(on ? filter.chosen.filter(v => v !== o.value) : [...filter.chosen, o.value])
                          else { filter.onChange([o.value]); close() }
                        }} />
                    )
                  })}
                  {shown.length === 0 && <MenuEmpty>{labels.noMatch}</MenuEmpty>}
                  {filtered && <MenuRow icon={<X aria-hidden="true" />} title={labels.clearFilter} onSelect={() => { filter.onChange([]); close() }} />}
                </MenuGroup>
              )}
              {filter?.kind === 'text' && (
                <MenuGroup>
                  <div className="px-3 py-1" onKeyDown={keepEditingKeys}>
                    <SearchInput value={filter.value} onChange={filter.onChange} ariaLabel={labels.search} placeholder={labels.search} />
                  </div>
                </MenuGroup>
              )}
              {table && (
                <MenuGroup>
                  <MenuRow icon={pinned ? <PinOff aria-hidden="true" /> : <Pin aria-hidden="true" />} title={pinned ? labels.unpin : labels.pin}
                    onSelect={() => { table.togglePin(id); close() }} />
                  {table.canHide(id) && (
                    <MenuRow icon={<EyeOff aria-hidden="true" />} title={labels.hide} onSelect={() => { close(); table.hide(id) }} />
                  )}
                </MenuGroup>
              )}
              {table && table.hidden.length > 0 && (
                <MenuGroup>
                  {table.hidden.map(c => (
                    <MenuRow key={c.id} icon={<Eye aria-hidden="true" />} title={labels.show(c.label)} onSelect={() => { table.show(c.id); close() }} />
                  ))}
                </MenuGroup>
              )}
            </div>
          )}
        </Popover>
      </span>
    </th>
  )
}

/** A column of a list held whole in the browser (useListTable): its heading, what it sorts by and what it is filtered by. */
export interface ListColumn<R> extends ViewColumn<R>, TableColumnDef {
  align?: 'left' | 'right'
  /** On the heading (the cell carries its own): a column that waits for a wider window. */
  className?: string
  tooltip?: string
  /** A filtered value in words; the value itself when absent. */
  choiceLabel?: (value: string) => string
}

/**
 * A WHOLE LIST'S TABLE, SORTED AND FILTERED IN THE BROWSER from its headers' menus: each column sorts by its `sortValue`
 * and is filtered by the values of its `filterValue`, counted; its columns are useTableColumns'. Only where the page holds
 * every row - a list the server pages is sorted and filtered by the server, with ColumnMenu and the page's own state.
 * `header` is the header row's cells, `rows` what is left in its order; a filter can leave none, so say `labels.noMatch`.
 * `clear` stands over the table and is drawn only while a column is filtered: the one way out of a filter where the table
 * is stacked and its headers are not drawn, which otherwise left a short list with nothing saying why.
 */
export function useListTable<R>(storageKey: string, columns: readonly ListColumn<R>[], rows: readonly R[], labels: ColumnMenuLabels, options: {
  compact?: boolean
} = {}): { table: TableColumns; view: TableView; rows: R[]; header: ReactElement[]; clear: ReactElement } {
  const [view, setView] = useState<TableView>(EMPTY_VIEW)
  const table = useTableColumns(storageKey, columns)
  const header = table.order.map(id => {
    const c = columns.find(x => x.id === id)!
    return (
      <ColumnMenu key={table.cellKey(id)} id={id} label={c.label} tooltip={c.tooltip} align={c.align} compact={options.compact} className={c.className}
        table={table} labels={labels}
        sort={c.sortValue && { dir: view.sort?.column === id ? view.sort.dir : null, onSort: dir => setView(v => sortBy(v, id, dir)) }}
        filter={c.filterValue && {
          kind: 'choices', multiple: true, chosen: view.filters[id] ?? [],
          options: columnChoices(rows, columns, view, id).map(o => ({ value: o.value, label: c.choiceLabel?.(o.value) ?? o.value, count: o.count })),
          onChange: values => setView(v => ({ ...v, filters: withFacet(v.filters, id, values) })),
        }} />
    )
  })
  const clear = (
    <Presence show={activeCount(view.filters) > 0}>
      <Button variant="hyperlink" onClick={() => setView(v => ({ ...v, filters: {} }))}>{labels.clearFilter}</Button>
    </Presence>
  )
  return { table, view, rows: applyView(rows, columns, view), header, clear }
}

/**
 * THE TABLE'S COLUMNS, SHOWN OR HIDDEN: an icon (no background) and a checklist of the columns - how a column hidden from
 * its own header comes back, beside the filters. A column always shown is listed, checked and fixed.
 */
export function ColumnsMenu({ table, label, className }: {
  table: TableColumns
  /** Its name, translated - "Columns". */
  label: string
  className?: string
}) {
  return (
    <Popover placement="bottom-end" widthClass="w-56" ariaLabel={label} role="dialog" menuKeys={false}
      trigger={({ open, toggle, ref }) => (
        <span ref={ref} className={className}>
          <IconButton icon={Columns3} size="sm" label={label} aria-expanded={open} onClick={toggle} />
        </span>
      )}>
      {() => (
        <ul className="space-y-1 px-3 py-2">
          {table.all.map(c => {
            const hidden = table.hidden.some(h => h.id === c.id)
            return (
              <li key={c.id}>
                <Checkbox checked={!hidden} disabled={!hidden && !table.canHide(c.id)}
                  onChange={on => (on ? table.show(c.id) : table.hide(c.id))}>{c.label}</Checkbox>
              </li>
            )
          })}
        </ul>
      )}
    </Popover>
  )
}
