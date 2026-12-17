import { useEffect, useState } from 'react'
import { Button, Caption, Input, Presence, SettingsSection, SettingsSections, cn, CONTROL_WIDTH } from '@/components/ui/kit'
import { useSettings } from '../hooks/useSettings'
import { TabFieldsSkeleton, TitleAction, useSettingsSaver } from '../pages/shared'
import { FEATURES } from '@/config/features'
import { useTranslation } from '@/i18n'
import type { TabProps } from '../pages/shared'
import { useNumberCheck } from '../components/SettingFields'
import { DAYS } from '../utils/settingNumbers'
import { lowered, stagedChanges, stagedProblems } from '../utils/stagedSave'
import { useSettingsModalStore } from '@/store/settingsModalStore'

// - Data Retention tab -
//
// Several of these tables had no expiry at all: one row per chat turn, one per search, one per
// platform LLM call, plus every piece of feedback ever submitted. On a busy deployment they are
// the fastest-growing tables in the database and nothing ever removed a row.
//
// It also surfaces a number that used to be hardcoded. Idle conversations were deleted after seven
// days with no setting and nothing in the UI saying so.
//
// SAVED BY A BUTTON, NOT AS A FIELD IS LEFT (the maintainer, 2026-11-10: "For danger/destructive actions, it should
// always use explicit Save button"): a lower number deletes data at the next daily sweep, so the values are held as typed
// until Save on the title row, which is said under the fields when a limit goes down. Every other tab saves a field as
// it is left.

/** Each kind of data's field, with the backend's own default (RetentionSettings) while none is stored. */
const FIELDS = [
  { field: 'conversation-days', fallback: '7', server: false },
  { field: 'evaluation-days', fallback: '90', server: true },
  { field: 'usage-days', fallback: '365', server: false },
  { field: 'audit-days', fallback: '90', server: false },
  { field: 'feedback-days', fallback: '90', server: true },
] as const

export function DataRetentionTab(_props: TabProps) {
  const { t } = useTranslation()
  const { data, isLoading } = useSettings('retention')
  const { save, readOnly } = useSettingsSaver()
  const check = useNumberCheck(DAYS)
  const [typed, setTyped] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [tried, setTried] = useState(false)
  // What is typed here is lost with the tab, so the window is told while anything is: it then asks
  // before it lets the reader leave (SettingsModal). Every other tab has nothing unsaved to lose.
  const setStaged = useSettingsModalStore(s => s.setStaged)
  const hasTyped = Object.keys(typed).length > 0
  useEffect(() => {
    setStaged(hasTyped)
    return () => setStaged(false)
  }, [hasTyped, setStaged])

  if (isLoading) return <TabFieldsSkeleton count={4} />

  const shown = FIELDS.filter(f => !f.server || FEATURES.auth)
  const saved: Record<string, string> = Object.fromEntries(shown.map(f => {
    const v = data?.[f.field]
    return [f.field, v != null && v !== '' ? String(v) : f.fallback]
  }))
  const changes = stagedChanges(saved, typed)
  const problems = stagedProblems(typed, DAYS)
  const dirty = Object.keys(changes).length > 0 || problems.length > 0
  const deletes = lowered(saved, changes).length > 0

  const onSave = async () => {
    setTried(true)
    if (problems.length > 0 || Object.keys(changes).length === 0) return
    setSaving(true)
    try {
      await save(Object.entries(changes).map(([field, value]) => ({ prefix: 'retention', field, value })))
      setTyped({})
      setTried(false)
    } catch {
      // The saver has said why in a toast and put the saved values back; what was typed stays to try again.
    } finally {
      setSaving(false)
    }
  }

  const label = (field: string) => {
    switch (field) {
      case 'conversation-days': return t('Conversations (days)')
      case 'evaluation-days': return t('Evaluation data (days)')
      case 'usage-days': return t('Usage records (days)')
      case 'audit-days': return t('Logs (days)')
      default: return t('Feedback (days)')
    }
  }
  const hint = (field: string) => {
    switch (field) {
      case 'conversation-days': return t("Idle conversations. Pinned, project and channel conversations are kept.")
      case 'evaluation-days': return t('Per-turn and per-search records.')
      case 'usage-days': return t('Every model call, with the cost.')
      case 'audit-days': return t('Tool calls, guardrail checks and activity.')
      default: return t('Submitted feedback, with attachments.')
    }
  }

  return (
    <>
      {!readOnly && (
        <TitleAction>
          <Presence show={dirty} collapse={false} className="flex items-center gap-2">
            <Button variant="secondary" disabled={saving} onClick={() => { setTyped({}); setTried(false) }}>{t('Cancel')}</Button>
            <Button loading={saving} onClick={() => void onSave()}>{t('Save')}</Button>
          </Presence>
        </TitleAction>
      )}
      <SettingsSections intro={<>
        {t('How long each kind of data is kept. Cleanup runs daily.')}{' '}
        <strong className="text-ink-secondary">{t('0 keeps the data forever')}</strong>.
      </>}>
        {/* ONE GROUP of the fields (the add-ons' grammar, 2026-12-12): a heading over them, what each kind of data is the
            label's tooltip. One field a row, each the one control length (the maintainer, 2026-12-09: "Some settings are
            placed on left half of the content area while some other content is placed on both halfs"). They were three
            columns, whose captions wrapped to three lines. */}
        <SettingsSection title={t('Retention periods')} caption={t('Days each kind of data is kept. 0 keeps the data forever.')}>
          {shown.map(f => {
            const text = typed[f.field] ?? saved[f.field]
            const problem = text.trim() === '' ? t('Enter a number.') : check?.(text) ?? null
            return (
              <Input
                key={f.field}
                label={label(f.field)}
                hint={hint(f.field)}
                value={text}
                inputMode="numeric"
                disabled={readOnly || saving}
                error={tried || f.field in typed ? problem ?? undefined : undefined}
                onChange={e => setTyped(prev => ({ ...prev, [f.field]: e.target.value }))}
                className={cn('data-readout', CONTROL_WIDTH)}
              />
            )
          })}
          {/* Said in sight, under the fields, while a limit goes down: a warning is never a tooltip. */}
          <Presence show={deletes}>
            <Caption tone="warning">{t('Data older than a lowered limit is deleted at the next daily cleanup.')}</Caption>
          </Presence>
        </SettingsSection>
      </SettingsSections>
    </>
  )
}
