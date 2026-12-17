import { Activity, CircleDot, Shapes, User, Wrench } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ChoiceFilter, cn, ColumnMenu, FilterBar, FilterRow, InlineNotice, LIST_PAGE_SIZE, Presence, Readout, SearchInput, Select, type SortState,
  TABLE_CLASS, TableEmptyRow, TableSkeletonRows, TD_COMPACT, THEAD_TR, TR, TR_INTERACTIVE, usePageFor, useTableColumns, RowStepper, TableCard,
  type ColumnFilter, type ColumnSort,
} from '@/components/ui/kit'
import { useColumnMenuLabels } from '@/components/ui/useColumnMenuLabels'
import { ListPager } from '@/components/ui/ListPager'
import { keys } from '@/services/queryKeys'
import { useTranslation, type Translate } from '@/i18n'
import { withReason } from '@/services/apiError'
import { useDebounce } from '@/hooks/useDebounce'
import { toolDisplayName } from '@/features/chat/utils/toolDisplayName'
import {
  auditApi, type AuditEventRow, type AuditEventsQuery, type AuditSummary, type AuditTab,
} from '../services/auditApi'
import {
  ACTIVITY_CATEGORIES, actionLabel, actorText, categoryLabel, durationText, outcomeLabel, outcomeTone,
  LOCAL_ONLY_CATEGORIES, SERVER_ONLY_CATEGORIES, guardrailCategoryLabel, summaryText,
} from '../utils/auditLabels'
import { argumentLabel, argumentRows } from '@/features/chat/utils/argumentRows'
import { AuditEventDialog } from './AuditEventDialog'
import { periodFilter } from './PeriodSelect'
import { useDates } from '@/hooks/useDates'

/**
 * One tab's entries, newest first - the same table, filters, search and pager as the LLM call log
 * beside it (LlmCallLogTable), so the page's five tabs read as one log.
 *
 * <p>PAGED, twenty entries a page since 2026-10-14 (LIST_PAGE_SIZE, like every list), with the page
 * numbers between Previous and Next (2026-10-12, maintainer's request: a long list somebody jumps
 * around in).
 *
 * <p>Everything is applied by the SERVER (AuditController), because the log is paged: a filter or a
 * sort over the twenty rows in the browser would answer for a slice while looking like the period.
 * The filters' choices come from the tab's summary, which ignores them, so choosing one never hides
 * the others.
 */
export function AuditEventLog({ tab, summary, multiUser, filters, setFilters, log, days, onDays }: {
  tab: AuditTab
  summary: AuditSummary | undefined
  multiUser: boolean
  /** Held by the tab (AuditTabBody), whose heading's "Download log" asks for the same rows. */
  filters: EventFilters
  setFilters: (filters: EventFilters) => void
  log: AuditEventsState
  /** The period, as the heading's PeriodSelect holds it - the When column's filter. */
  days: number
  onDays: (days: number) => void
}) {
  const { t } = useTranslation()
  const [openId, setOpenId] = useState<string | null>(null)
  const menuLabels = useColumnMenuLabels()

  const filtered = !!(filters.text.trim() || filters.action || filters.outcome || filters.target
    || filters.actor || filters.category)
  const sortBy = (key: EventSortKey) => setFilters({
    ...filters,
    sort: filters.sort.key === key
      ? { key, dir: filters.sort.dir === 'desc' ? 'asc' : 'desc' }
      : { key, dir: key === 'time' || key === 'duration' ? 'desc' : 'asc' },
  })
  const actionOptions = (summary?.byAction ?? [])
    .filter(a => !filters.category || a.category === filters.category)
  const categories = ACTIVITY_CATEGORIES.filter(c => multiUser ? !LOCAL_ONLY_CATEGORIES.has(c) : !SERVER_ONLY_CATEGORIES.has(c))

  // THE HEADERS' MENUS (the maintainer, 2026-12-13): each column sorts, filters, pins and hides from a chevron beside its
  // name. The sort and the filters are the SAME state as the chips and the search - the server's, since the log is paged -
  // and only which columns are hidden or pinned is kept in this browser, per tab.
  const defs = useMemo(() => COLUMNS[tab].filter(c => c !== 'who' || multiUser).map(c => ({ id: c, label: t(COLUMN_LABEL[c]), fixed: c === 'when' })), [tab, multiUser, t])
  const table = useTableColumns(`proxyma-audit-columns-${tab}`, defs)
  const columns = table.order as Column[]
  const sortOf = (c: Column): ColumnSort => {
    const key = SORT_KEY[c]
    return {
      dir: filters.sort.key === key ? filters.sort.dir : null,
      onSort: dir => setFilters({ ...filters, sort: dir ? { key, dir } : NO_EVENT_FILTERS.sort }),
      onToggle: () => sortBy(key),
    }
  }
  // One value at a time, as the chip and the server take it.
  const one = (value: string, options: { value: string; label: string; count?: number }[], set: (v: string) => void): ColumnFilter => ({
    kind: 'choices', options, chosen: value ? [value] : [], onChange: v => set(v[0] ?? ''),
  })
  const filterOf = (c: Column): ColumnFilter | undefined => {
    switch (c) {
      case 'when': return periodFilter(days, onDays, t)
      case 'tool': return one(filters.target, (summary?.byTarget ?? []).map(g => ({ value: g.target, label: toolDisplayName(g.target, t), count: g.count })),
        target => setFilters({ ...filters, target }))
      case 'check':
      case 'event': return one(filters.action, actionOptions.map(a => ({ value: a.action, label: actionLabel(a.action, t), count: a.count })),
        action => setFilters({ ...filters, action }))
      case 'category': return tab === 'ACTIVITY'
        ? one(filters.category, categories.map(k => ({ value: k, label: categoryLabel(k, t) })), category => setFilters({ ...filters, category, action: '' }))
        : undefined
      case 'who': return one(filters.actor, (summary?.byActor ?? []).map(a => ({ value: a.actorId, label: actorText(a.actorKind, a.actorId, a.actorName, t), count: a.count })),
        actor => setFilters({ ...filters, actor }))
      case 'outcome': return one(filters.outcome, Object.entries(summary?.byOutcome ?? {}).map(([o, n]) => ({ value: o, label: outcomeLabel(o, t), count: n })),
        outcome => setFilters({ ...filters, outcome }))
      default: return undefined
    }
  }

  return (
    <>
      {/* EVERY FILTER ON ONE LINE, AND MORE FOR WHAT DOES NOT FIT (2026-11-16, the maintainer): the category, the event
          or the tool, the outcome and who - chips on the kit's filter row, over the search. */}
      <FilterBar
        className="mb-3"
        filters={(
          <FilterRow label={t('Filter')} moreLabel={t('More')} ariaLabel={t('Filters')} items={[
            ...(tab === 'ACTIVITY' ? [{
              key: 'category',
              active: !!filters.category,
              node: (
                <ChoiceFilter
                  ariaLabel={t('Category')}
                  icon={<Shapes size={14} aria-hidden="true" />}
                  name={t('Category')}
                  defaultKey="ALL"
                  value={filters.category || 'ALL'}
                  active={!!filters.category}
                  onChange={key => setFilters({ ...filters, category: key === 'ALL' ? '' : key, action: '' })}
                  options={[
                    { key: 'ALL', label: t('All') },
                    ...categories.map(c => ({ key: c, label: categoryLabel(c, t) })),
                  ]}
                />
              ),
            }] : []),
            tab === 'TOOL' ? {
              key: 'tool',
              active: !!filters.target,
              node: (
                <Select
                  look="chip"
                  className="max-w-[20rem]"
                  active={!!filters.target}
                  chipIcon={<Wrench size={14} aria-hidden="true" />}
                  value={filters.target}
                  onChange={target => setFilters({ ...filters, target })}
                  ariaLabel={t('Tool')}
                  searchable
                  searchPlaceholder={t('Search...')}
                  emptyLabel={t('No matches')}
                  options={[
                    { value: '', label: t('All tools') },
                    ...(summary?.byTarget ?? []).map(g => ({ value: g.target, label: toolDisplayName(g.target, t) })),
                  ]}
                />
              ),
            } : {
              key: 'event',
              active: !!filters.action,
              node: (
                <Select
                  look="chip"
                  className="max-w-[20rem]"
                  active={!!filters.action}
                  chipIcon={<Activity size={14} aria-hidden="true" />}
                  value={filters.action}
                  onChange={action => setFilters({ ...filters, action })}
                  ariaLabel={t('Event')}
                  options={[
                    { value: '', label: t('All events') },
                    ...actionOptions.map(a => ({ value: a.action, label: actionLabel(a.action, t) })),
                  ]}
                />
              ),
            },
            {
              key: 'outcome',
              active: !!filters.outcome,
              node: (
                <Select
                  look="chip"
                  className="max-w-[20rem]"
                  active={!!filters.outcome}
                  chipIcon={<CircleDot size={14} aria-hidden="true" />}
                  value={filters.outcome}
                  onChange={outcome => setFilters({ ...filters, outcome })}
                  ariaLabel={t('Outcome')}
                  options={[
                    { value: '', label: t('All outcomes') },
                    ...Object.keys(summary?.byOutcome ?? {}).map(o => ({ value: o, label: outcomeLabel(o, t) })),
                  ]}
                />
              ),
            },
            ...(multiUser ? [{
              key: 'who',
              active: !!filters.actor,
              node: (
                <Select
                  look="chip"
                  className="max-w-[20rem]"
                  active={!!filters.actor}
                  chipIcon={<User size={14} aria-hidden="true" />}
                  value={filters.actor}
                  onChange={actor => setFilters({ ...filters, actor })}
                  ariaLabel={t('Who')}
                  searchable
                  searchPlaceholder={t('Search...')}
                  emptyLabel={t('No matches')}
                  options={[
                    { value: '', label: t('Everyone') },
                    ...(summary?.byActor ?? []).map(a => ({ value: a.actorId, label: actorText(a.actorKind, a.actorId, a.actorName, t) })),
                  ]}
                />
              ),
            }] : []),
          ]} />
        )}
        search={(
          <SearchInput
            value={filters.text}
            onChange={text => setFilters({ ...filters, text })}
            placeholder={t('Search the log')}
            ariaLabel={t('Search the log')}
            clearLabel={t('Clear search')}
          />
        )}
      />

      <TableCard flush>
        <table ref={table.tableRef} className={cn(TABLE_CLASS, table.tableClass)}>
          <thead>
            <tr className={THEAD_TR}>
              {columns.map(c => (
                <ColumnMenu key={table.cellKey(c)} id={c} label={t(COLUMN_LABEL[c])} compact wrap align={c === 'duration' ? 'right' : 'left'}
                  sort={sortOf(c)} filter={filterOf(c)} table={table} labels={menuLabels} />
              ))}
            </tr>
          </thead>
          <tbody className={cn('transition-opacity', log.stale && 'opacity-50')}>
            {log.loading ? (
              <TableSkeletonRows compact rows={5} columns={columns.map(() => 'w-20')} />
            ) : log.items.length === 0 ? (
              <TableEmptyRow colSpan={columns.length}>
                {filtered ? t('No matching entries in this period.') : t('Nothing was recorded in this period.')}
              </TableEmptyRow>
            ) : log.items.map(row => (
              <tr
                key={row.id}
                className={cn(TR, TR_INTERACTIVE)}
                tabIndex={0}
                onClick={() => setOpenId(row.id)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpenId(row.id) } }}
              >
                {columns.map(c => <Cell key={table.cellKey(c)} column={c} row={row} t={t} cell={table.cellProps(c)} />)}
              </tr>
            ))}
          </tbody>
        </table>
      </TableCard>

      <Presence show={log.error != null}>
        <InlineNotice tone="danger" className="mt-3">{withReason(t('Could not load the log'), log.error)}</InlineNotice>
      </Presence>
      <ListPager
        page={log.page}
        pages={log.loading ? 0 : log.pages}
        onPage={log.setPage}
        countText={t('1 entry|{count} entries', { count: log.totalItems })}
      />

      {openId && (
        <AuditEventDialog id={openId} multiUser={multiUser} onClose={() => setOpenId(null)}
          stepper={<RowStepper ids={log.items.map(r => r.id)} current={openId} onGo={setOpenId}
            labels={{ previous: t('Previous entry'), next: t('Next entry'), place: (n, of) => t('{n} of {of}', { n, of }) }} />} />
      )}
    </>
  )
}

// A row's second line WRAPS, two lines at most, rather than running off the side: one long line
// of arguments or of a setting's name pushed the Outcome column out of a 1280px window.
const SUMMARY = 'block text-ink-caption line-clamp-2 [overflow-wrap:anywhere]'

/**
 * A tool call's arguments as the chat's own tool rows word them - "Query: pump seals; Limit: 5" -
 * rather than as JSON. Recorded arguments are cut at a couple of hundred characters, so one that no
 * longer parses is shown with its punctuation thinned instead.
 */
function argumentsText(summary: string): string {
  const rows = argumentRows(summary)
  if (rows && rows.length > 0) return rows.map(r => `${r.label}: ${r.value.replace(/\s+/g, ' ')}`).join('; ')
  // The chat's rows leave out a server path; here it is already scrubbed to its last segment, so it
  // is shown - with its key in words, like every other argument.
  return summary.replace(/^\{|\}$/g, '').replace(/"([^"]+)":/g, (_, key: string) => `${argumentLabel(key)}: `)
    .replace(/"/g, '').replace(/,(?=\s*[A-Z][a-z ]*: )/g, '; ')
}

/** The log's query, as a download asks for it: every row, so no page and no page size. */
export function exportQuery(q: Omit<AuditEventsQuery, 'page'>): Omit<AuditEventsQuery, 'page' | 'size'> {
  const { size: _size, ...rest } = q
  return rest
}

type Column = 'when' | 'tool' | 'check' | 'fired' | 'event' | 'category' | 'who' | 'outcome' | 'duration'

// Each column's heading, a catalog key - translated where it is drawn.
const COLUMN_LABEL: Record<Column, string> = {
  when: 'When', tool: 'Tool', check: 'Check', fired: 'Triggered rules', event: 'Event', category: 'Category', who: 'Who', outcome: 'Outcome', duration: 'Duration',
}

// What a column sorts by on the server (AuditController's whitelisted sort keys).
const SORT_KEY: Record<Column, EventSortKey> = {
  when: 'time', tool: 'target', check: 'action', fired: 'target', event: 'action', category: 'category', who: 'actor', outcome: 'outcome', duration: 'duration',
}

const COLUMNS: Record<AuditTab, Column[]> = {
  TOOL: ['when', 'tool', 'who', 'outcome', 'duration'],
  GUARDRAIL: ['when', 'check', 'outcome', 'fired', 'who', 'duration'],
  DIAGNOSTICS: ['when', 'event', 'outcome'],
  ACTIVITY: ['when', 'category', 'event', 'who', 'outcome'],
}

const TONE_CLASS = {
  success: 'text-brand-legible',
  danger: 'text-danger',
  warning: 'text-warning',
  neutral: 'text-ink-caption',
} as const

// A cell's place among the pinned columns and its motion (useTableColumns' cellProps).
type CellProps = { className?: string; 'data-pin'?: string; 'data-pin-last'?: string }

function Cell({ column, row, t, cell }: { column: Column; row: AuditEventRow; t: Translate; cell: CellProps }) {
  const dates = useDates()
  const { className: motion, ...pin } = cell
  switch (column) {
    case 'when':
      // The row's name on a phone, as in the call log: the date over the time.
      return (
        <td {...pin} className={cn(TD_COMPACT, motion, 'text-ink-caption whitespace-nowrap data-readout align-top')}>
          <span className="sm:block">{dates.date(row.at)}</span>{' '}
          <span className="sm:block">{dates.time(row.at)}</span>
        </td>
      )
    case 'tool':
      return (
        <td {...pin} data-label={t('Tool')} className={cn(TD_COMPACT, motion, 'align-top min-w-0')}>
          <span>
            <span className="block text-ink-primary">{row.target ? toolDisplayName(row.target, t) : '-'}</span>
            {row.summary && <span className={SUMMARY}>{argumentsText(row.summary)}</span>}
          </span>
        </td>
      )
    case 'check':
      return <td {...pin} data-label={t('Check')} className={cn(TD_COMPACT, motion, 'text-ink-secondary align-top whitespace-nowrap')}>{actionLabel(row.action, t)}</td>
    case 'fired':
      return <td {...pin} data-label={t('Triggered rules')} className={cn(TD_COMPACT, motion, 'text-ink-secondary align-top')}>{row.target ? guardrailCategoryLabel(row.target, t) : '-'}</td>
    case 'event':
      return (
        <td {...pin} data-label={t('Event')} className={cn(TD_COMPACT, motion, 'align-top min-w-0')}>
          <span>
            <span className="block text-ink-primary">{actionLabel(row.action, t)}</span>
            {summaryText(row, t) && <span className={SUMMARY}>{summaryText(row, t)}</span>}
          </span>
        </td>
      )
    case 'category':
      return <td {...pin} data-label={t('Category')} className={cn(TD_COMPACT, motion, 'text-ink-secondary align-top whitespace-nowrap')}>{categoryLabel(row.category, t)}</td>
    case 'who':
      return (
        <td {...pin} data-label={t('Who')} className={cn(TD_COMPACT, motion, 'text-ink-caption align-top truncate max-w-56')}>
          {actorText(row.actorKind, row.actorId, row.actorName, t)}
        </td>
      )
    case 'outcome':
      return (
        <td {...pin} data-label={t('Outcome')} className={cn(TD_COMPACT, motion, 'align-top whitespace-nowrap', TONE_CLASS[outcomeTone(row.outcome)])}>
          {outcomeLabel(row.outcome, t)}
        </td>
      )
    case 'duration':
      return (
        <td {...pin} data-label={t('Duration')} className={cn(TD_COMPACT, motion, 'text-right align-top')}>
          <Readout tone="caption">{durationText(row.durationMs, t)}</Readout>
        </td>
      )
  }
}

// -- the query ------------------------------------------------------------------------------------

export type EventSortKey = 'time' | 'category' | 'action' | 'outcome' | 'target' | 'actor' | 'duration'

export interface EventFilters {
  text: string
  category: string
  action: string
  outcome: string
  target: string
  actor: string
  sort: SortState<EventSortKey>
}

export const NO_EVENT_FILTERS: EventFilters = {
  text: '', category: '', action: '', outcome: '', target: '', actor: '', sort: { key: 'time', dir: 'desc' },
}

/** One page of a tab's entries under its filters - the table's rows, and the query a download asks. */
export type AuditEventsState = ReturnType<typeof useAuditEvents>

/**
 * The tab's entries under these filters: the search debounced so a word is one request, the first
 * page again whenever the filters or the period change, the rows shown kept while the next load.
 */
export function useAuditEvents(tab: AuditTab, days: number, filters: EventFilters) {
  const text = useDebounce(filters.text.trim(), 300)
  const newestFirst = filters.sort.key === 'time' && filters.sort.dir === 'desc'
  const query: Omit<AuditEventsQuery, 'page'> = {
    tab, days, size: LIST_PAGE_SIZE,
    ...(filters.category ? { category: filters.category } : {}),
    ...(filters.action ? { action: filters.action } : {}),
    ...(filters.outcome ? { outcome: filters.outcome } : {}),
    ...(filters.target ? { target: filters.target } : {}),
    ...(filters.actor ? { actor: filters.actor } : {}),
    ...(text ? { q: text } : {}),
    ...(newestFirst ? {} : { sort: filters.sort.key, dir: filters.sort.dir }),
  }
  const { page, setPage } = usePageFor(query)
  const q = useQuery({
    queryKey: keys.auditEvents({ ...query, page }),
    queryFn: () => auditApi.events({ ...query, page }),
    placeholderData: prev => prev,
  })
  return {
    query,
    items: q.data?.items ?? [],
    totalItems: q.data?.totalItems ?? 0,
    loading: q.isLoading,
    stale: q.isPlaceholderData,
    error: q.isError ? q.error : null,
    page,
    pages: q.data?.totalPages ?? 0,
    setPage,
  }
}
