import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Caption, DialogBody, DialogHeader, Eyebrow, InlineNotice, KeyValue, KeyValueList, Skeleton, cn,
} from '@/components/ui/kit'
import { ModalShell } from '@/components/ui/ModalShell'
import { keys } from '@/services/queryKeys'
import { useTranslation } from '@/i18n'
import { useDates } from '@/hooks/useDates'
import { withReason } from '@/services/apiError'
import { ToolCallDetailBody, ToolCallDetailHeader } from '@/features/chat/components/ToolCallDetailModal'
import { toolDisplayName } from '@/features/chat/utils/toolDisplayName'
import { JsonFieldTree } from '@/features/chat/components/JsonFieldTree'
import { jsonFields } from '@/features/chat/utils/jsonFields'
import { auditApi, type AuditEventDetail } from '../services/auditApi'
import {
  actionLabel, actorText, categoryLabel, durationText, outcomeLabel, outcomeTone, readableDetail,
  summaryText, targetText,
} from '../utils/auditLabels'

/**
 * One entry, opened. A TOOL CALL opens the dialog the chat's own tool rows open - its input and its
 * result as labelled fields - so a call reads the same in the log as in the conversation it was
 * made in. Every other entry is its facts, then whatever it was recorded with, as fields; nothing
 * here is printed as JSON.
 */
export function AuditEventDialog({ id, multiUser, onClose, stepper }: {
  id: string; multiUser: boolean; onClose: () => void
  /** Previous and Next through the log's rows, in the header (RowStepper). */
  stepper?: ReactNode
}) {
  const { t } = useTranslation()
  const { data, isLoading, isError, error } = useQuery({
    queryKey: keys.auditEvent(id),
    queryFn: () => auditApi.event(id),
    staleTime: Infinity,
  })

  // A TOOL CALL IN THIS WINDOW, NOT ANOTHER (the maintainer, 2026-12-10: "go with your recommendations"): it opened the chat's own
  // tool dialog, a window of another size that replaced this one when the entry arrived and at every Previous or Next onto a
  // call. Its header and its input and result are drawn here instead, the window the same for every entry.
  const tool = data && data.category === 'TOOL' && data.target ? data.target : null
  const toolDetail = data?.detail ?? {}

  return (
    <ModalShell
      onClose={onClose}
      size="lg"
      // ITS FINAL SIZE FROM THE FIRST FRAME (the maintainer, 2026-12-10: "Modals should have it's supposed final size"): the
      // kit's `fill`, so neither the entry arriving nor Previous and Next through entries of other lengths resize it - the
      // body is the one region that scrolls.
      fill
      ariaLabel={tool ? toolDisplayName(tool, t) : data ? actionLabel(data.action, t) : t('Log entry')}
    >
      {tool ? (<>
        <ToolCallDetailHeader toolName={tool} actions={stepper} />
        <ToolCallDetailBody toolName={tool}
          arguments={typeof toolDetail.arguments === 'string' ? toolDetail.arguments : '{}'}
          result={typeof toolDetail.result === 'string' ? toolDetail.result : undefined} />
      </>) : (<>
        <DialogHeader
          title={data ? actionLabel(data.action, t) : t('Log entry')}
          // A line in the subtitle's place while the entry loads, so the header does not grow when it arrives.
          subtitle={data ? summaryText(data, t) || t('All details recorded with this entry.') : isLoading ? <Skeleton className="h-3 w-48 max-w-full my-0.5" /> : t('All details recorded with this entry.')}
          actions={stepper}
          wrapTitle
        />
        {/* The recorded detail is of unknown length, so the body is the one region that scrolls. */}
        <DialogBody scroll className="space-y-6">
          {isLoading ? <EntrySkeleton /> : isError || !data ? (
            <InlineNotice tone="danger">{withReason(t('Could not load this entry'), error)}</InlineNotice>
          ) : (
            <EntryBody entry={data} multiUser={multiUser} />
          )}
        </DialogBody>
      </>)}
    </ModalShell>
  )
}

/** Shaped like the entry that is coming: its facts as rows of a name and a value, then what it was recorded with. */
function EntrySkeleton() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="grid grid-cols-1 sm:grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-2">
        {['w-3/5', 'w-24', 'w-20', 'w-2/5', 'w-16'].map((w, i) => (
          <div key={i} className="contents">
            <Skeleton className="h-4 w-16" />
            <Skeleton className={cn('h-4', w)} />
          </div>
        ))}
      </div>
      <div className="space-y-2">
        <Skeleton className="h-3 w-28 mb-3" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  )
}

function EntryBody({ entry, multiUser }: { entry: AuditEventDetail; multiUser: boolean }) {
  const { t } = useTranslation()
  const dates = useDates()
  const tone = outcomeTone(entry.outcome)
  // Flags as Yes or No and capital codes as words; names, numbers and arguments as recorded.
  const fields = entry.detail ? jsonFields(JSON.stringify(readableDetail(entry.detail, t))) : null
  return (
    <>
      <KeyValueList layout="rows">
        <KeyValue layout="rows" label={t('When')} figures>{dates.dateTime(entry.at)}</KeyValue>
        <KeyValue layout="rows" label={t('Category')}>{categoryLabel(entry.category, t)}</KeyValue>
        <KeyValue layout="rows" label={t('Outcome')}>
          <span className={cn(
            tone === 'danger' && 'text-danger',
            tone === 'warning' && 'text-warning',
            tone === 'success' && 'text-brand-legible',
          )}>
            {outcomeLabel(entry.outcome, t)}
          </span>
        </KeyValue>
        {multiUser && (
          <KeyValue layout="rows" label={t('Who')}>{actorText(entry.actorKind, entry.actorId, entry.actorName, t)}</KeyValue>
        )}
        {/* A setting by its name in Settings, never its key. */}
        {entry.target && <KeyValue layout="rows" label={t('Target')}>{targetText(entry, t)}</KeyValue>}
        {entry.durationMs != null && (
          <KeyValue layout="rows" label={t('Duration')} figures>{durationText(entry.durationMs, t)}</KeyValue>
        )}
        {entry.conversationId && (
          <KeyValue layout="rows" label={t('Conversation')} figures>{entry.conversationId}</KeyValue>
        )}
      </KeyValueList>

      {fields && fields.length > 0 && (
        <div>
          <Eyebrow className="mb-2">{t('Event details')}</Eyebrow>
          <JsonFieldTree fields={fields} />
        </div>
      )}
      {(!fields || fields.length === 0) && (
        <Caption>{t('No other details were recorded.')}</Caption>
      )}
    </>
  )
}
