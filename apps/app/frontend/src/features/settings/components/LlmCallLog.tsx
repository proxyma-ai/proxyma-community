import { Cpu, MessageSquare, Shapes } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  llmCallsApi, type LlmCallBucket, type LlmCallGroup, type LlmCallRow, type LlmCallsQuery,
  type LlmCallsSummary, type LlmCallSubjectGroup,
} from '../services/chatCostApi'
import { conversationOptions, triggerLabel } from '../utils/callConversation'
import { keys } from '@/services/queryKeys'
import { formatUsd, formatCompactCount } from '@/utils/formatters'
import {
  BarList, Button, Caption, cn, ColumnChart, ConfirmDialog, EmptyState, FieldLabel, FilterBar, FilterRow, InlineNotice, List,
  LIST_PAGE_SIZE, ListRow, MetaList, Presence, Readout, RowActions, SearchInput, SectionHeading, Select, Skeleton, type SortState,
  StatGrid, StatTile, StatusMark, TABLE_CLASS, TABLE_PAIRS, TableEmptyRow, TableSkeletonRows, TD_COMPACT, TEXT, THEAD_TR,
  Tooltip, TR, usePagedList, usePageFor, TableCard, ColumnMenu, useTableColumns, type ColumnFilter, type ColumnSort,
} from '@/components/ui/kit'
import { useColumnMenuLabels } from '@/components/ui/useColumnMenuLabels'
import { cacheOutcome, cacheVerdict, costOrigin, isAvoidableMiss, noCache } from '../utils/callCost'
import { ListPager } from '@/components/ui/ListPager'
import { useTranslation } from '@/i18n'
import { withReason } from '@/services/apiError'
import { useDebounce } from '@/hooks/useDebounce'
import { useToastStore } from '@/store/toastStore'
import { FEATURES } from '@/config/features'
import { DownloadMenu } from '@/components/ui/DownloadMenu'
import { serviceLabel } from '@/features/audit/utils/auditLabels'
import { PeriodSelect, periodFilter } from '@/features/audit/components/PeriodSelect'
import { useDates } from '@/hooks/useDates'

/**
 * What model calls cost over a period, then every call in it - TWO sections, one period.
 *
 * <p>ONE COMPONENT FOR THREE SURFACES - Settings on desktop, Settings on Enterprise Server, and
 * Administration - because the question is identical and only the SCOPE differs, and the scope is
 * decided by the server rather than by which screen mounted this. `scope` in the response says
 * which answer came back; a user who may see only their own calls is told so rather than being
 * shown an unexplained subset.
 *
 * <p>Restructured 2026-09-24 at the maintainer's request. The breakdowns used to be the FILTER for
 * the table below them; they are a summary now, beside a cost-over-time chart, and the one period
 * dropdown governs the chart, the breakdowns and the log alike. The log is its own "Logs" section
 * and shows cache writes and reads, and a warning on every call nothing priced (no reported cost, no
 * rate, no list price) - that call's $0 is a missing price, not a free call.
 *
 * <p>Rendered as a FRAGMENT of two sections, so the page's SettingsSections (Logs, on Settings and on
 * Administration) rules them off like any two of its own sections.
 *
 * <p>TWO REQUESTS since 2026-10-07 (maintainer's feedback: the table reloaded very slowly after a
 * filter changed): the summary once per period (useLlmCallSummary), and the log on its own as the
 * reader filters, sorts and scrolls (useLlmCallLog) - so a filter waits for one paged query rather
 * than for the chart and every breakdown being worked out again.
 */
export function LlmUsage({ showSubjects = false, intro }: {
  showSubjects?: boolean
  /** Shown under the Usage & Cost heading - the estimates notice, a signpost. */
  intro?: ReactNode
}) {
  const { t } = useTranslation()
  const [days, setDays] = useState(30)
  const [filters, setFilters] = useState<LogFilters>(NO_LOG_FILTERS)
  const { data, isLoading, isError, error } = useLlmCallSummary(days)
  const log = useLlmCallLog(days, filters)

  const total = (data?.byService ?? []).reduce(
    (acc, g) => ({ cost: acc.cost + g.costUsd, calls: acc.calls + g.calls }),
    { cost: 0, calls: 0 },
  )

  // Loading is shaped like what arrives - the figures and the chart, or the log's rows - never a
  // spinner in the middle of the section.
  const body = (content: (d: NonNullable<typeof data>) => ReactNode, skeleton: ReactNode) => {
    if (isLoading) return skeleton
    if (isError || !data) return <InlineNotice tone="danger">{withReason(t('Could not load the call history'), error)}</InlineNotice>
    return content(data)
  }

  return (
    <>
      <section className="space-y-6">
        {/* "Spending", not the tab's own name. The one period picker governs everything below it, and stands at the
            heading's right as on every other tab of Logs (the maintainer, 2026-12-09: "Some dropdowns are too wide, and
            seems not follow normalized element lengths" - it was a 20rem box on a line of its own here, and the other
            four tabs' was beside their heading). */}
        <SectionHeading flush caption={intro} action={<PeriodSelect days={days} onChange={setDays} />}>
          {t('Spending')}
        </SectionHeading>

        {body(d => (
          <>
            {/* The period's two figures, as the kit's stat tiles. A user who may see only their own
                calls is told so under the count rather than shown an unexplained subset. */}
            <StatGrid columns={4}>
              <StatTile label={t('Cost')} value={formatUsd(total.cost)} />
              <StatTile
                label={t('Calls')}
                value={formatCompactCount(total.calls)}
                sub={d.scope === 'mine' ? t('Your own calls only.') : undefined}
              />
            </StatGrid>

            <CostColumns series={d.series} unit={d.seriesUnit} />

            {/* Three abreast once THEIR column has room (a container query): in the Settings window on a tablet the
                window's width said three, and the names were cut to "Ope...". */}
            <div className="[container-type:inline-size]">
              <div className="grid gap-6 [@container(min-width:44rem)]:grid-cols-3">
                <Breakdown title={t('By provider')} rows={d.byProvider} />
                <Breakdown title={t('By model')} rows={d.byModel} />
                <Breakdown title={t('By service')} rows={d.byService} label={k => serviceLabel(k, t)} />
              </div>
            </div>

            <Presence show={showSubjects && !!d.bySubject && d.bySubject.length > 0}>
              <div>
                <FieldLabel as="p">{t('By user')}</FieldLabel>
                <SubjectList rows={d.bySubject ?? []} days={days} />
              </div>
            </Presence>
          </>
        ), (
          <div className="space-y-6">
            <StatGrid columns={4}>
              <StatTile label={t('Cost')} value="" loading />
              <StatTile label={t('Calls')} value="" loading />
            </StatGrid>
            <Skeleton className="h-36 w-full" />
          </div>
        ))}
      </section>

      <section>
        {/* The log's own actions in its heading, Download log then Clear log - the destructive one
            last (the maintainer, 2026-11-08). Download is offered to everyone who reads the log;
            Clear only where the server says this viewer may (`canClear`). */}
        <SectionHeading
          caption={t('Every model call, newest first.')}
          action={(
            <RowActions destructive={data?.canClear ? <ClearLogButton /> : undefined}>
              <LlmCallDownload summary={data} filters={filters} />
            </RowActions>
          )}
        >
          {/* Not "Logs": that is the page's own title, right above (the UI review, 2026-10-28). */}
          {t('Calls')}
        </SectionHeading>
        <LlmCallLogTable
          summary={data}
          log={log}
          showSubjects={showSubjects}
          filters={filters}
          onFilters={setFilters}
          days={days}
          onDays={setDays}
        />
      </section>
    </>
  )
}

/**
 * The per-call log - a row per model call, newest first, with its pager. Exported for the
 * Administration page, which draws its own summary above it from the SAME response, so the log and
 * the figures over it can never be two different periods.
 *
 * <p>The app's one table style since 2026-09-30 (the kit's DataTable parts): sentence-case
 * headers in caption ink, and on a phone each call stacks into labelled lines. `frameClassName` is
 * a class for its table card - a TableCard `flush`, the head's fill from side to side and the columns on the card's
 * text edge (since 2026-12-06; it was a bare TABLE_FLUSH table in Settings until then).
 *
 * <p>FILTERS, A SEARCH AND SORTABLE COLUMNS since the 0.28.0 feedback - all of them applied by the
 * SERVER (LlmCallsController), because the log is paged: sorting or searching one page of twenty in
 * the browser would sort a slice while looking like it sorted the period. The filters' choices are
 * the summary's own breakdowns, which ignore the filters, so choosing one never hides the others.
 *
 * <p>PAGED, twenty calls a page (LIST_PAGE_SIZE). While a changed filter or page loads, the rows
 * already shown stay, dimmed, so the table neither jumps nor passes them off as the answer.
 *
 * <p>BY AGENT since 2026-11-04: a call made for an agent's conversation names that agent under its
 * service, and choosing it - there or in the conversation filter - shows that conversation's calls
 * alone, so one pass of a team reads agent by agent. The download - in the Calls heading, beside
 * Clear log (LlmCallDownload) - can be grouped the same way.
 */
export function LlmCallLogTable({ summary, log, showSubjects = false, filters, onFilters, frameClassName, days, onDays }: {
  /** The period's summary - the filters' choices and the names of who. Undefined while it loads. */
  summary: LlmCallsSummary | undefined
  log: LlmCallLogState
  showSubjects?: boolean
  filters: LogFilters
  onFilters: (filters: LogFilters) => void
  frameClassName?: string
  /** The period, as the section's PeriodSelect holds it - the When column's filter. */
  days: number
  onDays: (days: number) => void
}) {
  const { t } = useTranslation()
  const menu = useColumnMenuLabels()
  // A USER row carries an id; the by-subject breakdown carries its name when it has one.
  const names = new Map((summary?.bySubject ?? []).filter(s => s.label).map(s => [s.subjectId, s.label as string]))
  const filtered = !!(filters.service || filters.model || filters.conversation || filters.text.trim())
  // A column's first click sorts it largest (or newest, or last in the alphabet) first; a second
  // click turns it round.
  const sortBy = (key: LogSortKey) => onFilters({
    ...filters,
    sort: filters.sort.key === key
      ? { key, dir: filters.sort.dir === 'desc' ? 'asc' : 'desc' }
      : { key, dir: 'desc' },
  })
  // THE HEADERS' MENUS (the maintainer, 2026-12-13): each column sorts, filters, pins and hides from a chevron beside its
  // name - the sort and the filters the same state as the chips and the search, applied by the server; only which columns
  // are hidden or pinned is kept in this browser.
  const defs = useMemo(() => CALL_COLUMNS.filter(c => c !== 'who' || showSubjects).map(c => ({ id: c, label: t(CALL_COLUMN_LABEL[c]), fixed: c === 'when' })), [showSubjects, t])
  const table = useTableColumns(`proxyma-llm-call-columns${showSubjects ? '-all' : ''}`, defs)
  const columns = table.order as CallColumn[]
  const sortOf = (c: CallColumn): ColumnSort | undefined => {
    if (c === 'who') return undefined
    const key: LogSortKey = c === 'when' ? 'time' : c
    return {
      dir: filters.sort.key === key ? filters.sort.dir : null,
      onSort: dir => onFilters({ ...filters, sort: dir ? { key, dir } : NO_LOG_FILTERS.sort }),
      onToggle: () => sortBy(key),
    }
  }
  const filterOf = (c: CallColumn): ColumnFilter | undefined => {
    switch (c) {
      case 'when': return periodFilter(days, onDays, t)
      case 'service': return {
        kind: 'choices', chosen: filters.service ? [filters.service] : [],
        options: (summary?.byService ?? []).map(g => ({ value: g.key, label: serviceLabel(g.key, t), count: g.calls })),
        onChange: v => onFilters({ ...filters, service: v[0] ?? '' }),
      }
      case 'model': return {
        kind: 'choices', chosen: filters.model ? [filters.model] : [],
        options: (summary?.byModel ?? []).filter(g => g.provider != null && g.model != null)
          .map(g => ({ value: modelFilterValue(g.provider!, g.model!), label: g.key, count: g.calls })),
        onChange: v => onFilters({ ...filters, model: v[0] ?? '' }),
      }
      default: return undefined
    }
  }
  return (
    <>
      {/* Service, model and conversation are chips on the kit's filter row, over the search (2026-11-16). */}
      <FilterBar
        className="mb-3"
        filters={(
          <FilterRow label={t('Filter')} moreLabel={t('More')} ariaLabel={t('Filters')} items={[
            {
              key: 'service',
              active: !!filters.service,
              node: (
                <Select
                  look="chip"
                  className="max-w-[20rem]"
                  active={!!filters.service}
                  chipIcon={<Shapes size={14} aria-hidden="true" />}
                  value={filters.service}
                  onChange={service => onFilters({ ...filters, service })}
                  ariaLabel={t('Service')}
                  options={[
                    { value: '', label: t('All services') },
                    ...(summary?.byService ?? []).map(g => ({ value: g.key, label: serviceLabel(g.key, t) })),
                  ]}
                />
              ),
            },
            {
              key: 'model',
              active: !!filters.model,
              node: (
                <Select
                  look="chip"
                  className="max-w-[20rem]"
                  active={!!filters.model}
                  chipIcon={<Cpu size={14} aria-hidden="true" />}
                  value={filters.model}
                  onChange={model => onFilters({ ...filters, model })}
                  ariaLabel={t('Model')}
                  searchable
                  searchPlaceholder={t('Search...')}
                  emptyLabel={t('No matches')}
                  options={[
                    { value: '', label: t('All models') },
                    ...(summary?.byModel ?? [])
                      .filter(g => g.provider != null && g.model != null)
                      .map(g => ({ value: modelFilterValue(g.provider!, g.model!), label: g.key })),
                  ]}
                />
              ),
            },
            {
              key: 'conversation',
              active: !!filters.conversation,
              node: (
                <Select
                  look="chip"
                  className="max-w-[20rem]"
                  active={!!filters.conversation}
                  chipIcon={<MessageSquare size={14} aria-hidden="true" />}
                  value={filters.conversation}
                  onChange={conversation => onFilters({ ...filters, conversation, conversationLabel: undefined })}
                  ariaLabel={t('Conversation')}
                  searchable
                  searchPlaceholder={t('Search...')}
                  emptyLabel={t('No matches')}
                  options={[
                    { value: '', label: t('All conversations') },
                    ...conversationOptions(summary?.byConversation ?? [], filters.conversation, filters.conversationLabel)
                      .map(o => ({ value: o.value, label: o.label ?? t('Conversation {id}', { id: o.shortId }) })),
                  ]}
                />
              ),
            },
          ]} />
        )}
        search={(
          <SearchInput
            value={filters.text}
            onChange={text => onFilters({ ...filters, text })}
            placeholder={showSubjects ? t('Search service, model, provider or user') : t('Search service, model or provider')}
            ariaLabel={t('Search the log')}
            clearLabel={t('Clear search')}
          />
        )}
      />
      {/* On a phone the table stacks and its headings are not drawn, so the sort the headings
          offer is a menu there instead. */}
      <Select
        className="mb-3 sm:hidden"
        value={`${filters.sort.key}:${filters.sort.dir}`}
        onChange={v => {
          const [key, dir] = v.split(':') as [LogSortKey, 'asc' | 'desc']
          onFilters({ ...filters, sort: { key, dir } })
        }}
        ariaLabel={t('Sort by')}
        options={[
          { value: 'time:desc', label: t('Newest first') },
          { value: 'time:asc', label: t('Oldest first') },
          { value: 'cost:desc', label: t('Highest cost first') },
          { value: 'in:desc', label: t('Most input tokens first') },
          { value: 'out:desc', label: t('Most output tokens first') },
          { value: 'service:asc', label: t('By service') },
          { value: 'model:asc', label: t('By model') },
        ]}
      />
      {/* A table needs its own horizontal scroll, and inside a rounded box that clips it is
          not optional - see .claude/rules/frontend.md. */}
      {/* In a table card, its head's fill from side to side (the glass kit's, 2026-12-06). */}
      <TableCard flush className={frameClassName}>
          {/* The kit's COMPACT density - 13px, `px-3 py-2` - NOT the tables' text-sm: this is a LOG, a
              row per model call, and the densest thing on the panel must not also be the loudest. */}
          <table ref={table.tableRef} className={cn(TABLE_CLASS, TABLE_PAIRS, table.tableClass)}>
            <thead>
              {/* Headers WRAP, since 2026-09-30: with nine columns of one-line headings, "Cache
                  write" and "Cache hit" alone were wider than their numbers and Settings' panel cut
                  Cost off at the right edge. A wrapped heading sits on the bottom line, over its
                  column, aligned the way the column is. */}
              <tr className={THEAD_TR}>
                {columns.map(c => (
                  <ColumnMenu key={table.cellKey(c)} id={c} label={t(CALL_COLUMN_LABEL[c])} compact wrap align={RIGHT.has(c) ? 'right' : 'left'}
                    sort={sortOf(c)} filter={filterOf(c)} table={table} labels={menu} />
                ))}
              </tr>
            </thead>
            <tbody className={cn('transition-opacity', log.stale && 'opacity-50')}>
              {log.loading ? (
                <TableSkeletonRows compact rows={5} columns={columns.map(c => SKELETON[c])} />
              ) : log.items.length === 0 ? (
                <TableEmptyRow colSpan={columns.length}>
                  {filtered ? t('No calls in this period match the filters.') : t('No calls in this period.')}
                </TableEmptyRow>
              ) : log.items.map(row => (
                <tr key={row.id} className={TR}>
                  {columns.map(c => (
                    <CallCell key={table.cellKey(c)} column={c} row={row} cell={table.cellProps(c)} subject={names.get(row.subjectId)}
                      onConversation={(conversation, label) => onFilters({ ...filters, conversation, conversationLabel: label })} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
      </TableCard>

      <Presence show={log.error != null}>
        <InlineNotice tone="danger" className="mt-3">{withReason(t('Could not load the call history'), log.error)}</InlineNotice>
      </Presence>
      {/* PAGED, with the page numbers between Previous and Next (2026-10-12, maintainer's request:
          a long list somebody jumps around in). Twenty calls a page since 2026-10-14, like every
          list (LIST_PAGE_SIZE); the count at the left, and no pager while one page holds them all. */}
      <ListPager
        page={log.page}
        pages={log.loading ? 0 : log.pages}
        onPage={log.setPage}
        countText={t('{count} call|{count} calls', { count: log.totalItems })}
      />
    </>
  )
}

/** The log as the table reads it - see useLlmCallLog. */
export interface LlmCallLogState {
  items: LlmCallRow[]
  totalItems: number
  /** The first page of these filters has not arrived and nothing is on screen yet. */
  loading: boolean
  /** The rows shown are an earlier filter's or page's, kept while this one loads. */
  stale: boolean
  error: unknown
  /** 0-based. */
  page: number
  pages: number
  setPage: (page: number) => void
}


/** The period's chart and breakdowns - the summary half, asked for once per period. */
export function useLlmCallSummary(days: number) {
  const query = { days, tz: readerZone() }
  return useQuery({
    queryKey: keys.llmCallsSummary(query),
    queryFn: () => llmCallsApi.summary(query),
    // Changing the period keeps the old figures on screen rather than blanking the section.
    placeholderData: prev => prev,
  })
}

/**
 * The log half: one page of the calls under these filters - twenty a page (LIST_PAGE_SIZE), the
 * page the reader picked, the first again whenever the filters or the period change. The summary is NOT asked again
 * for any of it - see LlmCallsController's `include`.
 */
export function useLlmCallLog(days: number, filters: LogFilters): LlmCallLogState {
  const logQuery = useLogQuery(filters)
  const query: Omit<LlmCallsQuery, 'page'> = { days, size: LIST_PAGE_SIZE, tz: readerZone(), ...logQuery }
  const { page, setPage } = usePageFor(query)
  const q = useQuery({
    queryKey: keys.llmCallsLog({ ...query, page }),
    queryFn: () => llmCallsApi.log({ ...query, page }),
    placeholderData: prev => prev,
  })
  return {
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

/**
 * "Download log", in the Calls heading beside Clear log: the calls under the reader's current
 * filters and order - the same debounced search the rows use - as CSV or JSON, or as CSV with one
 * row per conversation, so one pass of a team reads agent by agent.
 */
function LlmCallDownload({ summary, filters }: { summary: LlmCallsSummary | undefined; filters: LogFilters }) {
  const { t } = useTranslation()
  const logQuery = useLogQuery(filters)
  const query = () => ({ days: summary?.windowDays ?? 30, tz: readerZone(), ...logQuery })
  return (
    <DownloadMenu
      onDownload={format => llmCallsApi.export(query(), format)}
      more={[{
        key: 'by-conversation',
        title: t('CSV by conversation'),
        description: t("One row per conversation, with the agent's name"),
        download: () => llmCallsApi.export(query(), 'csv', 'conversation'),
      }]}
    />
  )
}

/**
 * Clears the log, after saying what that does (2026-10-07 feedback: "there is no way to clear/reset
 * the logs"). Shown only where the server said this viewer may (`canClear`): the local user, or a
 * Super admin on Enterprise Server. The spending limit counts these calls, so the confirmation says
 * that clearing starts the month's count again.
 */
export function ClearLogButton() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const addToast = useToastStore(s => s.addToast)
  const [confirming, setConfirming] = useState(false)
  const clear = useMutation({
    mutationFn: llmCallsApi.clear,
    onSuccess: () => {
      setConfirming(false)
      qc.invalidateQueries({ queryKey: ['llm-calls'] })
      qc.invalidateQueries({ queryKey: ['usages'] })
      addToast(t('Call log cleared'), 'success')
    },
    onError: (e: unknown) => addToast(withReason(t('Could not clear the call log'), e), 'danger'),
  })
  return (
    <>
      {/* Fades in beside Download log: it arrives with the summary that says it may be offered. */}
      <Button variant="danger-quiet" className="animate-fade-in" onClick={() => setConfirming(true)}>{t('Clear log')}</Button>
      {confirming && (
        <ConfirmDialog
          title={t('Clear the call log?')}
          description={t('Deletes every recorded model call.')}
          // On Enterprise Server there are two limits and only the deployment's counts this log -
          // each user's quota counts its own events (UserSpendAdapter) and is not reset.
          consequences={[
            t('Costs and charts on this page reset to zero.'),
            FEATURES.auth
              ? t('Spending toward the monthly limit resets to zero. User quotas are not reset.')
              : t("Spending toward this month's limit resets to zero."),
          ]}
          confirmLabel={t('Clear log')}
          cancelLabel={t('Cancel')}
          pendingLabel={t('Clearing...')}
          pending={clear.isPending}
          onConfirm={() => clear.mutate()}
          onCancel={() => setConfirming(false)}
        />
      )}
    </>
  )
}

/**
 * The service, and under it the agent the call was for when it was for one - a button that shows that
 * conversation's calls alone. ONE child, because the stacked phone row lays a labelled cell out as
 * label and value. The agent's name is cut to the column; the tooltip has it whole, with how its work
 * started.
 */
function ServiceCell({ row, onConversation }: {
  row: LlmCallRow
  onConversation: (conversationId: string, label: string) => void
}) {
  const { t } = useTranslation()
  const agent = row.agent
  const conversationId = row.conversationId
  if (!agent || !conversationId) return <span>{serviceLabel(row.service, t)}</span>
  const trigger = triggerLabel(row.trigger, t)
  return (
    <span className="block">
      <span className="block">{serviceLabel(row.service, t)}</span>
      <Tooltip label={trigger ? t("{agent}, started by {trigger}. Show only this agent's calls.", { agent, trigger }) : t("{agent}. Show only this agent's calls.", { agent })}>
        <button
          type="button"
          className="block max-w-40 truncate text-left text-ink-caption hover:text-ink-primary transition-colors"
          onClick={() => onConversation(conversationId, agent)}
        >
          {agent}
        </button>
      </Tooltip>
    </span>
  )
}

/** The log's sortable columns, by the names LlmCallsController.SORTABLE accepts. */
export type LogSortKey = 'time' | 'service' | 'model' | 'in' | 'out' | 'cacheWrite' | 'cacheRead' | 'cost'

/**
 * What the reader has narrowed and ordered the log by. `model` is a provider and model together;
 * `conversation` one conversation's id, with the agent's name it was picked by from a row - the
 * filter's choices are the period's costliest conversations, and a cheaper one picked from a row
 * still needs a name there.
 */
export interface LogFilters {
  service: string
  model: string
  conversation: string
  conversationLabel?: string
  text: string
  sort: SortState<LogSortKey>
}

export const NO_LOG_FILTERS: LogFilters = { service: '', model: '', conversation: '', text: '', sort: { key: 'time', dir: 'desc' } }

// A provider and a model in one Select value. The unit separator cannot appear in either name.
const PAIR = '\u001f'
function modelFilterValue(provider: string, model: string): string {
  return `${provider}${PAIR}${model}`
}

/**
 * The log's filters as the query's parameters: the search debounced so a word is one request
 * rather than one per keystroke, and the default order (newest first) left unsaid.
 */
export function useLogQuery(filters: LogFilters): Pick<LlmCallsQuery, 'service' | 'provider' | 'model' | 'q' | 'sort' | 'dir' | 'conversation'> {
  const text = useDebounce(filters.text.trim(), 300)
  const [provider, model] = filters.model ? filters.model.split(PAIR) : [undefined, undefined]
  const newestFirst = filters.sort.key === 'time' && filters.sort.dir === 'desc'
  return {
    ...(filters.service ? { service: filters.service } : {}),
    ...(provider && model ? { provider, model } : {}),
    ...(text ? { q: text } : {}),
    ...(filters.conversation ? { conversation: filters.conversation } : {}),
    ...(newestFirst ? {} : { sort: filters.sort.key, dir: filters.sort.dir }),
  }
}

// Said once, above the figures, in both editions. A cost here is the one the provider's response
// stated where it states one (OpenRouter, LiteLLM), else the configured per-model rate - or the
// built-in list price - multiplied by the counted tokens: an estimate of what a provider will
// charge, not a reading of its invoice. Presented without saying so, it invites reconciling against
// an invoice and concluding the product is wrong, when the two were never the same measurement.
export function CostEstimateNote() {
  const { t } = useTranslation()
  return (
    <Caption className="max-w-2xl">
      <span className="font-semibold text-ink-secondary">{t('These costs are estimates.')}</span>{' '}
      {t("Your provider's bill shows the actual charge.")}
    </Caption>
  )
}

// The reader's IANA zone, so a call at 03:00 lands on the day the reader lived it. Undefined when
// the runtime cannot say, and the server then cuts days in UTC.
export function readerZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined
  } catch {
    return undefined
  }
}

export function UnpricedMark() {
  const { t } = useTranslation()
  return <StatusMark state="warning" size={14} label={t('No rate or list price for this model, so the call counts as $0.')} />
}

/**
 * A call's two cache cells: what it wrote, with how long that lives under the count (five minutes,
 * an hour, or some of each - nothing for a row recorded before the hour was), and what it read
 * back. A call that did neither has both in disabled ink, so "no cache" reads at a glance.
 */
// The log's columns, in the table's own order, each heading a catalog key translated where it is drawn.
type CallColumn = 'when' | 'service' | 'model' | 'who' | 'in' | 'out' | 'cacheWrite' | 'cacheRead' | 'cost'
const CALL_COLUMNS: CallColumn[] = ['when', 'service', 'model', 'who', 'in', 'out', 'cacheWrite', 'cacheRead', 'cost']
const CALL_COLUMN_LABEL: Record<CallColumn, string> = {
  when: 'When', service: 'Service', model: 'Model', who: 'Who', in: 'In', out: 'Out', cacheWrite: 'Cache write', cacheRead: 'Cache hit', cost: 'Cost',
}
const RIGHT = new Set<CallColumn>(['in', 'out', 'cacheWrite', 'cacheRead', 'cost'])
const SKELETON: Record<CallColumn, string> = {
  when: 'w-20', service: 'w-16', model: 'w-28', who: 'w-16', in: 'w-10', out: 'w-10', cacheWrite: 'w-12', cacheRead: 'w-12', cost: 'w-12',
}

// A cell's place among the pinned columns and its motion (useTableColumns' cellProps).
type CellProps = { className?: string; 'data-pin'?: string; 'data-pin-last'?: string }

/** One cell of a call's row, by its column - the table draws them in the reader's order, pinned ones first. */
function CallCell({ column, row, cell, subject, onConversation }: {
  column: CallColumn
  row: LlmCallRow
  cell: CellProps
  /** Who made the call, by name, where the summary names them. */
  subject: string | undefined
  onConversation: (conversation: string, label: string | undefined) => void
}) {
  const { t } = useTranslation()
  const dates = useDates()
  const { className: motion, ...pin } = cell
  switch (column) {
    case 'when':
      // The row's name on a phone: the moment the call was made. The date over the time, like the model over its
      // provider - on one line it was the widest column, and in Settings' narrower panel it pushed Cost out of view. One
      // line again on a phone, where it heads the stacked row.
      return (
        <td {...pin} className={cn(TD_COMPACT, motion, 'text-ink-caption whitespace-nowrap data-readout')}>
          <span className="sm:block">{dates.date(row.recordedAt)}</span>{' '}
          <span className="sm:block">{dates.time(row.recordedAt)}</span>
        </td>
      )
    case 'service':
      return (
        <td {...pin} data-label={t('Service')} className={cn(TD_COMPACT, motion, 'text-ink-secondary')}>
          <ServiceCell row={row} onConversation={onConversation} />
        </td>
      )
    case 'model':
      // The model over its provider, each on one line: side by side they made this the widest column and pushed Cost out
      // of view, and left to wrap they broke a model name mid-word. ONE child, because the stacked phone row lays a
      // labelled cell out as label and value, and two would be split apart.
      return (
        <td {...pin} data-label={t('Model')} className={cn(TD_COMPACT, motion, 'text-ink-secondary whitespace-nowrap')}>
          <span>
            <span className="block text-ink-primary">{row.model}</span>
            <span className="block text-ink-caption">{row.provider}</span>
          </span>
        </td>
      )
    case 'who':
      return (
        <td {...pin} data-label={t('Who')} className={cn(TD_COMPACT, motion, 'text-ink-caption truncate max-w-56')}>
          {subject ?? subjectLabel(row.subjectKind, row.subjectId, t)}
        </td>
      )
    case 'in':
      return <td {...pin} data-label={t('In')} className={cn(TD_COMPACT, motion, 'text-right data-readout text-ink-secondary')}>{formatCompactCount(row.inputTokens)}</td>
    case 'out':
      return <td {...pin} data-label={t('Out')} className={cn(TD_COMPACT, motion, 'text-right data-readout text-ink-secondary')}>{formatCompactCount(row.outputTokens)}</td>
    case 'cacheWrite':
      return <CacheCell row={row} part="write" cell={cell} />
    case 'cacheRead':
      return <CacheCell row={row} part="read" cell={cell} />
    case 'cost':
      return (
        <td {...pin} data-label={t('Cost')} className={cn(TD_COMPACT, motion, 'text-right data-readout text-ink-primary whitespace-nowrap')}>
          <CostFigure row={row} />
        </td>
      )
  }
}

function CacheCell({ row, part, cell }: { row: LlmCallRow; part: 'write' | 'read'; cell: CellProps }) {
  const { t } = useTranslation()
  const dates = useDates()
  const outcome = cacheOutcome(row)
  // Under the hit count: until when a hit keeps the cache warm, or why the call missed it.
  const verdict = cacheVerdict(row.cacheOutcome)
  const why = verdict === null ? null : {
    HIT: row.cacheWarmUntil
      ? { label: t('Cached until {time}', { time: dates.time(row.cacheWarmUntil) }), detail: t('The cache expires at this time unless read again.') }
      : null,
    FIRST: { label: t('First write'), detail: t('Nothing was cached for this conversation yet.') },
    EXPIRED: { label: t('Expired'), detail: t('The cache had expired and was written again.') },
    CHANGED_TOOLS: { label: t('Tools changed'), detail: t('The tools changed, so the cache was not reused.') },
    CHANGED_SYSTEM: { label: t('System prompt changed'), detail: t('The system prompt changed, so the cache was not reused.') },
    CHANGED_MESSAGES: { label: t('History changed'), detail: t('The history was condensed or edited, so the cache was not reused.') },
    NOT_KEPT: { label: t('Not kept'), detail: t('The provider did not retain the cache.') },
  }[verdict]
  const ink = noCache(outcome) ? 'text-ink-disabled' : 'text-ink-secondary'
  const lifetime = {
    short: t('5 minutes'),
    long: t('1 hour'),
    mixed: t('5 minutes and 1 hour'),
    none: null,
    unknown: null,
  }[outcome.write]
  const { className: motion, ...pin } = cell
  if (part === 'write') {
    return (
      <td {...pin} data-label={t('Cache write')} className={cn(TD_COMPACT, motion, 'text-right data-readout', ink)}>
        {/* ONE child: the stacked phone row lays a labelled cell out as label and value. */}
        <span className="inline-flex flex-col items-end">
          <span>{formatCompactCount(row.cacheWriteTokens)}</span>
          {lifetime && <span className="text-ink-caption whitespace-nowrap">{lifetime}</span>}
        </span>
      </td>
    )
  }
  return (
    <td {...pin} data-label={t('Cache hit')} className={cn(TD_COMPACT, motion, 'text-right data-readout', ink)}>
      <span className="inline-flex flex-col items-end">
        <span>{formatCompactCount(row.cacheReadTokens)}</span>
        {why && (
          <Tooltip label={why.detail}>
            <span className={cn('whitespace-nowrap', isAvoidableMiss(verdict) ? 'text-warning' : 'text-ink-caption')}>
              {why.label}
            </span>
          </Tooltip>
        )}
      </span>
    </td>
  )
}

/**
 * The cost, and under it where it came from when that is not the ordinary case: "Reported" (the
 * provider's response stated it, used as it is) or "List price" (no rate entered, so the built-in
 * list price). A rate entered in Settings says nothing extra; nothing at all is the warning mark.
 */
function CostFigure({ row }: { row: LlmCallRow }) {
  const { t } = useTranslation()
  const origin = costOrigin(row)
  const source = origin === 'reported'
    ? { label: t('Reported'), detail: t('The provider stated this cost in the response.') }
    : origin === 'list'
      ? { label: t('List price'), detail: t('No rate is set for this model, so the list price was used.') }
      : null
  return (
    <span className="inline-flex flex-col items-end">
      <span className="inline-flex items-center justify-end gap-2">
        {origin === 'unpriced' && <UnpricedMark />}
        {formatUsd(row.costUsd)}
      </span>
      {source && (
        <Tooltip label={source.detail}>
          <span className="text-ink-caption">{source.label}</span>
        </Tooltip>
      )}
    </span>
  )
}

// Cost per day (per month over a year) as the kit's ColumnChart. One series, so no legend: the
// section heading names it. The fill is the brand ACCENT, the decorative step, and every figure a
// reader takes away is text in ink tokens - the hover readout above the plot and the axis labels.
//
// The readout replaces a floating tooltip: it sits in a fixed place, never clips at the panel's
// edge, and with nothing hovered it states the peak, so the chart says something before it is
// touched. Each column's hit target is the full plot height, not just its bar, so a zero day can
// be pointed at too.
function CostColumns({ series, unit }: { series: LlmCallBucket[]; unit: 'day' | 'month' }) {
  const { t, locale } = useTranslation()
  const [hover, setHover] = useState<number | null>(null)
  if (series.length === 0) return null

  const max = Math.max(...series.map(b => b.costUsd), 0)
  // NOTHING TO PLOT IS A SENTENCE, not an empty chart - as on Administration's Usage & cost: a
  // period with no priced call drew thirty empty columns under "No cost in this period."
  if (max <= 0) {
    return (
      <EmptyState>
        {unit === 'month'
          ? t('Priced model calls appear here as cost per month.')
          : t('Priced model calls appear here as cost per day.')}
      </EmptyState>
    )
  }
  const peakIndex = series.reduce((best, b, i) => (b.costUsd > series[best].costUsd ? i : best), 0)
  const label = (b: LlmCallBucket) => bucketLabel(b.bucket, unit, locale)
  // Bounds-checked: the previous period's chart stays on screen while a shorter one loads
  // (placeholderData), so a column hovered then can be past the end of the series that arrives.
  const shown = (hover != null ? series[hover] : undefined) ?? series[peakIndex]

  return (
    <ColumnChart
      values={series.map(b => ({ key: b.bucket, value: b.costUsd }))}
      active={hover}
      onActive={setHover}
      ariaLabel={unit === 'month' ? t('Cost per month') : t('Cost per day')}
      readout={(
        <MetaList items={[
          hover == null && max > 0 && t('Peak'),
          <span className="text-ink-secondary">{label(shown)}</span>,
          <span className="text-ink-primary">{formatUsd(shown.costUsd)}</span>,
          t('{count} call|{count} calls', { count: shown.calls }),
        ]} />
      )}
      labels={series.map(b => bucketAxis(b.bucket, unit, locale).label)}
      groups={series.map(b => bucketAxis(b.bucket, unit, locale).group)}
    />
  )
}

// "2026-09-24" -> "Sep 24", "2026-09" -> "Sep 2026", in the READER's language (`locale`), not the
// browser's. Parsed as UTC noon and printed in UTC: the bucket is already a calendar date in the
// reader's zone, so shifting it again could roll it back.
export function bucketLabel(bucket: string, unit: 'day' | 'month', locale?: string): string {
  const [y, m, d] = bucket.split('-').map(Number)
  if (!y || !m) return bucket
  const date = new Date(Date.UTC(y, m - 1, d || 1, 12))
  return unit === 'month'
    ? date.toLocaleDateString(locale, { month: 'short', year: 'numeric', timeZone: 'UTC' })
    : date.toLocaleDateString(locale, { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

// One column's axis label and the group it belongs to: "24" in "Sep" for a day, "Sep" in "2026" for
// a month. The chart writes the label under every column it has room for and the group once where
// it starts, so a 30-day chart reads 6 7 8 ... 30 1 2 over "Sep ... Oct". Printed in UTC for the
// same reason as bucketLabel.
export function bucketAxis(bucket: string, unit: 'day' | 'month', locale?: string): { label: string; group: string } {
  const [y, m, d] = bucket.split('-').map(Number)
  if (!y || !m) return { label: bucket, group: '' }
  const date = new Date(Date.UTC(y, m - 1, d || 1, 12))
  return unit === 'month'
    ? { label: date.toLocaleDateString(locale, { month: 'short', timeZone: 'UTC' }), group: String(y) }
    : { label: String(d), group: date.toLocaleDateString(locale, { month: 'short', timeZone: 'UTC' }) }
}

// A summary now, not a filter: the kit's BarList under the breakdown's name - a bar per row scaled to
// the largest, the cost beside it. The model breakdown carries the same unpriced warning as the log.
// An empty breakdown says so in a sentence; it was a lone "-".
export function Breakdown({ title, rows, label = k => k }: {
  title: string
  rows: LlmCallGroup[]
  /** A row's name in words - a service's, say - where the key is a code. */
  label?: (key: string) => string
}) {
  const { t } = useTranslation()
  return (
    <div>
      <FieldLabel as="p">{title}</FieldLabel>
      <BarList
        label={title}
        share={false}
        emptyText={t('No calls in this period.')}
        rows={rows.slice(0, 6).map(r => ({
          key: r.key,
          label: label(r.key),
          value: r.costUsd,
          figures: (
            <span className="inline-flex items-center gap-2">
              {r.priced === false && <UnpricedMark />}
              {formatUsd(r.costUsd)}
            </span>
          ),
        }))}
      />
    </div>
  )
}

// SYSTEM is not a user and must not read as one: it is ingest, scheduled work and anything with no
// person behind it. Naming it "System" rather than showing the raw marker is the difference between
// a reader concluding "somebody called system spent this" and "the machine spent this".
/**
 * "By who": what each person (or service) spent in the period, most first as the server sends it.
 * One row per user on Enterprise Server, so it grows with the deployment - twenty a page, in the
 * browser, since the summary arrives whole; a new period starts again at the first page.
 */
function SubjectList({ rows, days }: { rows: LlmCallSubjectGroup[]; days: number }) {
  const { t } = useTranslation()
  const { page, pages, setPage, pageItems } = usePagedList(rows, days)
  return (
    <>
      <List>
        {pageItems.map(s => (
          <ListRow
            key={`${s.subjectKind}:${s.subjectId}`}
            className="py-2"
            title={<span className="font-normal text-ink-secondary">{s.label ?? subjectLabel(s.subjectKind, s.subjectId, t)}</span>}
            trailing={(
              <Readout className={cn(TEXT.option, 'text-ink-primary')}>
                <MetaList items={[formatUsd(s.costUsd), formatCompactCount(s.calls)]} />
              </Readout>
            )}
          />
        ))}
      </List>
      <ListPager page={page} pages={pages} onPage={setPage} />
    </>
  )
}

export function subjectLabel(kind: string, id: string, t: (s: string) => string) {
  if (kind === 'SYSTEM') return t('System')
  if (kind === 'ANONYMOUS') return t('Signed-out visitors')
  return id
}
