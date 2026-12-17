import { useState, type ReactNode } from 'react'
import { Button, Caption, DialogBody, DialogHeader, Presence, SectionHeading, Skeleton, TEXT, cn } from '@/components/ui/kit'
import { redactFilePaths } from '../utils/redactFilePaths'
import { jsonFields } from '../utils/jsonFields'
import { JsonFieldTree } from './JsonFieldTree'
import { toolDisplayName } from '../utils/toolDisplayName'
import { toolIcon } from '../utils/toolIcon'
import { useTranslation } from '@/i18n'
import { ModalShell } from '@/components/ui/ModalShell'

function isJson(raw: string): boolean {
  try {
    JSON.parse(raw)
    return true
  } catch {
    return false
  }
}

function formatJson(raw: string): string {
  try {
    return JSON.stringify(redactFilePaths(JSON.parse(raw)), null, 2)
  } catch {
    return raw
  }
}

interface Props {
  toolName: string
  arguments: string
  result?: string
  /** The call is still running: a result is coming (ToolCallList's rows). An approval prompt's call is not. */
  running?: boolean
  onClose: () => void
}

// Opened from ToolCallList's own row (completed calls show a result, pending/in-flight calls -
// including ones awaiting approval - show just the arguments) so every state shares the exact
// same input/output chrome instead of maintaining separate modal layouts per state. The log's
// entry dialog draws the same header and body inside its own window (AuditEventDialog).
export function ToolCallDetailModal({ toolName, arguments: args, result, running = false, onClose }: Props) {
  // ITS SIZE DECIDED WHEN IT OPENS, NEVER CHANGED BY WHAT ARRIVES (the maintainer, 2026-12-10: "Modals should have it's supposed
  // final size"; "go with your recommendations"): a call still running has a result of unknown length coming, so the dialog is
  // as tall as it can be from the start (`fill`), the result's place a skeleton; a finished call's is known, and a call awaiting
  // approval shows its input alone, so the dialog fits them as before. Decided once - a result arriving does not change it.
  const { t } = useTranslation()
  const [waiting] = useState(() => running && !result && toolName !== 'readSkill')
  return (
    <ModalShell
      onClose={onClose}
      // A call's arguments and its result are both of unknown length: the ladder's `lg` step, capped, and its body
      // scrolls as one. Input ABOVE Output, at every width (maintainer's feedback on 0.26.0 - side by side, a one-line
      // query stood in a column as tall as the result beside it).
      size="lg"
      cap={!waiting}
      fill={waiting}
      ariaLabel={toolDisplayName(toolName, t)}
    >
      <ToolCallDetailHeader toolName={toolName} />
      <ToolCallDetailBody toolName={toolName} arguments={args} result={result} waiting={waiting} />
    </ModalShell>
  )
}

/** The tool's mark and name, and what the dialog shows; `actions` at its right (the log's Previous and Next). */
export function ToolCallDetailHeader({ toolName, actions }: { toolName: string; actions?: ReactNode }) {
  const { t } = useTranslation()
  // The same mark the row that opened this modal carries. toolDisplayName exists because three
  // places deriving the same title independently is how a row said "Agent" while the modal it
  // opened still said "Delegate"; an icon map is the same hazard, so it resolves from the one
  // module too.
  const ToolIcon = toolIcon(toolName)
  return (
    <DialogHeader
      icon={<ToolIcon className="text-ink-caption" aria-hidden="true" />}
      title={toolDisplayName(toolName, t)}
      subtitle={t('The input sent to the tool and the result returned.')}
      actions={actions}
    />
  )
}

/**
 * Input over Output, each a SECTION of the dialog, not a box (the maintainer, 2026-12-13: "Don't use card/box for
 * input/output content. Use headings or table."): a heading with its subtitle and the switch to the raw JSON as its action,
 * then the payload as a flat table (JsonFieldTree) or as the text it is. The body is the dialog's one scrolling region -
 * nothing inside it scrolls on its own. `waiting`: a result is coming, its place rows of skeleton until it does.
 */
export function ToolCallDetailBody({ toolName, arguments: args, result, waiting = false }: {
  toolName: string; arguments: string; result?: string; waiting?: boolean
}) {
  const { t } = useTranslation()
  // readSkill's output is the skill's full instruction text, not something a user needs to see
  // here - the skill name in Input is already self-explanatory.
  const output = result && toolName !== 'readSkill' ? result : null
  return (
    <DialogBody scroll className="space-y-8">
      <Payload label={t('Input')} caption={t('Input sent to the tool.')} json={args} />
      {/* Arrives while the dialog is open, for a call still running when it was opened: until then its place, as rows. */}
      {waiting && !output && (
        <section aria-busy="true">
          <SectionHeading caption={t('Result returned by the tool.')}>{t('Output')}</SectionHeading>
          <RowsSkeleton />
        </section>
      )}
      <Presence show={!!output} collapse={false}>
        {output && <Payload label={t('Output')} caption={t('Result returned by the tool.')} json={output} />}
      </Presence>
    </DialogBody>
  )
}

/** Shaped like the table that is coming: a few rows of a label and a value, on hairlines. */
function RowsSkeleton() {
  return (
    <div className="grid grid-cols-[8rem_minmax(0,1fr)] gap-x-6" aria-hidden="true">
      {['w-3/5', 'w-2/5', 'w-4/5', 'w-1/3'].map((w, i) => (
        <div key={i} className="contents">
          <div className={cn('py-2.5', i > 0 && 'border-t border-line/45')}><Skeleton className="h-3 w-20" /></div>
          <div className={cn('py-2.5', i > 0 && 'border-t border-line/45')}><Skeleton className={cn('h-3', w)} /></div>
        </div>
      ))}
    </div>
  )
}

// One side of the dialog: a heading, then the payload as a flat table of fields, as its raw JSON, or as the text it is.
function Payload({ label, caption, json }: { label: string; caption: string; json: string }) {
  const { t } = useTranslation()
  const fields = jsonFields(json)
  const [raw, setRaw] = useState(false)
  const hasFields = !!fields && fields.length > 0
  // An empty object or list - a call with no arguments - says so in a word, not as "{}".
  const empty = !!fields && fields.length === 0
  return (
    <section className="min-w-0">
      <SectionHeading
        caption={caption}
        // The switch between the table and the JSON, a quiet text action on the heading's line.
        action={hasFields && (
          <Button variant="quiet" onClick={() => setRaw(r => !r)} aria-pressed={raw}>
            {raw ? t('Show as fields') : t('Show raw JSON')}
          </Button>
        )}
      >
        {label}
      </SectionHeading>
      {hasFields && !raw ? (
        <JsonFieldTree fields={fields} />
      ) : empty ? (
        <Caption>{t('Empty')}</Caption>
      ) : (
        // JSON is code: the code face, wrapped - never a sideways scroll. Text that is not JSON is set as text. Each view
        // fades in as the switch above swaps them.
        <pre className={cn('whitespace-pre-wrap break-words text-ink-primary animate-fade-in', isJson(json) ? TEXT.code : 'text-sm font-ui')}>
          {formatJson(json)}
        </pre>
      )}
    </section>
  )
}
