import { useState, type ReactNode } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Download, RotateCw, Upload } from 'lucide-react'
import {
  Button, Caption, CardHeader, CheckAll, Checkbox, cn, FadeSwap, Field, FilePickerButton,
  FormStack, InlineCode, InlineNotice, OptionalLabel, PasswordInput, Presence, SettingsSection, SettingsSections,
  TABLE_CLASS, TableCard, TableEmptyRow, TD_COMPACT, THEAD_TR, Tooltip, TR, useListTable, type TableColumns,
} from '@/components/ui/kit'
import { useColumnMenuLabels } from '@/components/ui/useColumnMenuLabels'
import { apiErrorText } from '@/services/apiError'
import { Rich } from '@/i18n/kit'
import { keys } from '@/services/queryKeys'
import { useToastStore } from '@/store/toastStore'
import { FEATURES } from '@/config/features'
import {
  configTransferApi, MIN_PASSPHRASE_CHARS,
  type ConfigExportFile, type ImportEntry, type ImportOutcome, type ImportReport, type TransferGroup,
} from '../services/configTransferApi'
import { RestartBanner, useRestartNow } from '../components/RestartBanner'
import { useTranslation, type Translate } from '@/i18n'
import { serverText } from '@/i18n/serverText'
import { settingLabel } from '@/features/audit/utils/auditLabels'

// Move a whole configuration off this deployment, or put one on.
//
// NOT a backup. The server's Administration page has one of those - it dumps the database and the
// search index for disaster recovery, and its restore is an operator runbook. This is portability:
// the settings, the provider instances, the skills, the workflows and the system prompt, as one
// readable JSON file. Nothing here touches conversations, documents, users or the index.
//
// Shared by both editions, unlike most of this directory: what a configuration IS does not differ
// between desktop and server. Who may do it does - the server gates the endpoint at SUPER_ADMIN -
// but that is enforced on the backend, and this page never consults a role.
//
// WHAT TRAVELS IS CHOSEN, since 2026-09-27 (the maintainer's request): export offers every group,
// import offers the groups the file holds, both named after the Settings tabs. Everything travels
// except API tokens, the account and the connectors' Read/Write switches (a consent record - see
// SettingsPrefixRegistry.EXCLUDED_PREFIXES). An Enterprise Server's license is not a setting at all
// and never travels either.

// Every group, in the Settings rail's order, with the tab name it is known by. Network is the one
// that needs a restart once written - its proxy is read once, at startup. The option does not say
// so (it carried an icon until 2026-10-03; the maintainer asked for it gone): the preview names
// each such setting and the banner after an import offers the restart.
const TRANSFER_GROUPS: { id: TransferGroup; label: string }[] = [
  { id: 'connectors',     label: 'Connections' },
  { id: 'skills',         label: 'Skills' },
  { id: 'workflows',      label: 'Workflows' },
  { id: 'providers',      label: 'AI Providers' },
  { id: 'agents',         label: 'Agents' },
  { id: 'retrieval',      label: 'Search' },
  { id: 'documents',      label: 'Conversion' },
  { id: 'guardrails',     label: 'Guardrails' },
  { id: 'usage',          label: 'Usage & Cost' },
  { id: 'network',        label: 'Network' },
  { id: 'retention',      label: 'Data Retention' },
  { id: 'updates',        label: 'Updates' },
  { id: 'privacy',        label: 'Privacy' },
  { id: 'administration', label: 'Administration' },
  { id: 'other',          label: 'Other' },
]

// What this edition can export. Administration is the server's page; workflows are behind their
// feature flag. Import is not filtered this way - it offers whatever the file holds.
const EXPORTABLE_GROUPS: TransferGroup[] = TRANSFER_GROUPS
  .map(g => g.id)
  .filter(id => (id !== 'administration' || FEATURES.auth) && (id !== 'workflows' || FEATURES.workflows))

// "Created" is work that worked - the brand ink, not a health verdict's green.
function outcomeStyle(outcome: ImportOutcome): string {
  switch (outcome) {
    case 'CREATED':   return 'text-brand-legible'
    case 'UPDATED':   return 'text-warning'
    case 'SKIPPED':   return 'text-ink-disabled'
    case 'UNCHANGED': return 'text-ink-caption'
  }
}

// The outcome as a reader says it - it was the wire value lower-cased, in English in every
// language. Literal calls, so the catalog checker sees each one.
function useOutcomeLabel() {
  const { t } = useTranslation()
  return (outcome: ImportOutcome): string => {
    switch (outcome) {
      case 'CREATED':   return t('Created')
      case 'UPDATED':   return t('Updated')
      case 'SKIPPED':   return t('Skipped')
      case 'UNCHANGED': return t('Unchanged')
    }
  }
}

export function ConfigTransferPage() {
  const { t } = useTranslation()
  const addToast = useToastStore(s => s.addToast)
  const qc = useQueryClient()

  const [includeSecrets, setIncludeSecrets] = useState(true)
  const [exportPassphrase, setExportPassphrase] = useState('')
  const [importPassphrase, setImportPassphrase] = useState('')
  const [pendingFile, setPendingFile] = useState<ConfigExportFile | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [preview, setPreview] = useState<ImportReport | null>(null)
  const [applied, setApplied] = useState<ImportReport | null>(null)
  const [exportGroups, setExportGroups] = useState<TransferGroup[]>(EXPORTABLE_GROUPS)
  // Null until the file's first preview says which groups it holds; then every one of them.
  const [importGroups, setImportGroups] = useState<TransferGroup[] | null>(null)
  const [restartNeeded, setRestartNeeded] = useState(false)
  const [restartFailed, setRestartFailed] = useState(false)
  const restartNow = useRestartNow()

  const passphraseTooShort = includeSecrets && exportPassphrase.length < MIN_PASSPHRASE_CHARS

  const exportMutation = useMutation({
    mutationFn: () => configTransferApi.exportConfig(includeSecrets ? exportPassphrase : null, exportGroups),
    onSuccess: (file) => {
      // The one place in this SPA that hands the browser a file. A blob URL rather than a data:
      // URI so a large configuration is not pushed through a string, and revoked immediately -
      // the anchor has already been clicked by then, and leaving it alive keeps the whole file,
      // credentials included, reachable from the page for as long as the tab lives.
      const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `proxyma-config-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      setExportPassphrase('')
      addToast(includeSecrets
        ? t('Configuration exported. Keep the passphrase to open the file.')
        : t('Configuration exported without credentials.'), 'success')
    },
    onError: (e: unknown) => addToast(errorText(e, t('Could not export the configuration.')), 'danger'),
  })

  const previewMutation = useMutation({
    mutationFn: ({ file, groups }: { file: ConfigExportFile; groups: TransferGroup[] | null }) =>
      configTransferApi.previewImport(file, importPassphrase || null, groups),
    onSuccess: (report, { groups }) => {
      setPreview(report)
      if (groups === null) setImportGroups(report.groups)
    },
    onError: (e: unknown) => {
      setPreview(null)
      addToast(errorText(e, t('Could not read that file.')), 'danger')
    },
  })

  const applyMutation = useMutation({
    mutationFn: () => configTransferApi.applyImport(pendingFile!, importPassphrase || null, importGroups),
    onSuccess: (report) => {
      setApplied(report)
      setPreview(null)
      // The same banner a Settings save shows: a proxy that changed is not used until a restart,
      // and a line in the report is too easy to read past.
      if (report.requiresRestart) setRestartNeeded(true)
      // Everything this import could have touched. Settings and providers are read through
      // Tanstack Query all over the app, so without this the pages the user visits next would
      // show what was there before the import for as long as their cache stays fresh.
      qc.invalidateQueries({ queryKey: keys.providerInstances() })
      qc.invalidateQueries({ queryKey: keys.chatSkills() })
      qc.invalidateQueries({ queryKey: keys.chatWorkflows() })
      qc.invalidateQueries({ queryKey: ['settings'] })
      addToast(report.requiresRestart
        ? t('Configuration imported; restart Proxyma to apply some of the settings.')
        : t('Configuration imported.'), 'success')
    },
    onError: (e: unknown) => addToast(errorText(e, t('Could not import the configuration.')), 'danger'),
  })

  // The kit's FilePickerButton empties its input after each pick, so choosing the SAME file again
  // still arrives here - otherwise a second attempt after a failed passphrase looked dead.
  function onFileChosen(chosen: File | undefined) {
    if (!chosen) return
    setApplied(null)
    setPreview(null)
    setImportGroups(null)
    chosen.text()
      .then(text => {
        const parsed = JSON.parse(text) as ConfigExportFile
        if (!parsed?.proxyma?.format) {
          throw new Error(t('That file is not a Proxyma configuration export.'))
        }
        setPendingFile(parsed)
        setFileName(chosen.name)
        // Only previewed once a passphrase is in hand for a file that needs one - previewing
        // without it would report every credential as "skipped" and read like a broken file.
        if (!parsed.proxyma.hasSecrets || importPassphrase) previewMutation.mutate({ file: parsed, groups: null })
      })
      .catch(err => {
        setPendingFile(null)
        setFileName(null)
        addToast(err instanceof Error ? err.message : t('That file could not be read.'), 'danger')
      })
  }

  const chooseImportGroups = (groups: TransferGroup[]) => {
    setImportGroups(groups)
    if (pendingFile) previewMutation.mutate({ file: pendingFile, groups })
  }

  const onRestartNow = async () => {
    setRestartNeeded(false)
    setRestartFailed(false)
    if (!(await restartNow())) setRestartFailed(true)
  }

  return (
    <SettingsSections intro={t('Export settings to a file, or import settings from a file.')}>
      {/* Over the two sections while a restart is owed: in and out, never a jump. */}
      <Presence show={restartNeeded || restartFailed}>
        <div className="space-y-3">
          <Presence show={restartNeeded}>
            <RestartBanner
              message={t('Configuration imported; restart Proxyma to apply some of the settings.')}
              onRestartNow={onRestartNow}
              onRestartLater={() => setRestartNeeded(false)}
            />
          </Presence>
          <Presence show={restartFailed}>
            <InlineNotice tone="danger">{t('Proxyma could not restart. Restart Proxyma manually.')}</InlineNotice>
          </Presence>
        </div>
      </Presence>

      <SettingsSection
        gap="list"
        title={t('Export')}
        caption={t('Saves settings to a file, without API tokens. Not a backup.')}
      >
        <FormStack>
          <GroupPicker available={EXPORTABLE_GROUPS} value={exportGroups} onChange={setExportGroups}
            last={(
              <Checkbox checked={includeSecrets} onChange={setIncludeSecrets}>
                {t('Credentials')}
              </Checkbox>
            )} />
          {/* The passphrase, or what happens without one - faded across as the box is ticked. */}
          <FadeSwap swapKey={includeSecrets} className="space-y-4">
          {includeSecrets ? (
            <>
              {/* The warning stays IN SIGHT, under the box (the add-ons' grammar, 2026-12-12: a field's description is its
                  title's tooltip, a warning never is). Stated plainly rather than as a footnote. Once the file leaves
                  this machine the passphrase is the only thing standing between a Downloads folder and every API key
                  this deployment holds, and there is no way to revoke a file. */}
              <Field label={t('Passphrase')}>
                {(id, aria) => (
                  <div className="space-y-2">
                    <PasswordInput labels={{ show: t('Show password'), hide: t('Hide password') }}
                      id={id}
                      {...aria}
                      aria-describedby={`${id}-warning`}
                      value={exportPassphrase}
                      onChange={e => setExportPassphrase(e.target.value)}
                      placeholder={t('At least {count} characters', { count: MIN_PASSPHRASE_CHARS })}
                      autoComplete="new-password"
                    />
                    <Caption tone="warning" icon={AlertTriangle} id={`${id}-warning`}>
                      {t('The passphrase cannot be recovered, and without the passphrase the credentials cannot be read.')}
                    </Caption>
                  </div>
                )}
              </Field>
            </>
          ) : (
            <Caption>
              <Rich
                text={t('Credentials appear as {placeholder}; enter the credentials after importing.')}
                parts={{ placeholder: <InlineCode>***omitted***</InlineCode> }}
              />
            </Caption>
          )}
          </FadeSwap>
          <div>
            <Button
              onClick={() => exportMutation.mutate()}
              disabled={passphraseTooShort || exportGroups.length === 0 || exportMutation.isPending}
            >
              <Download size={14} aria-hidden="true" />
              {exportMutation.isPending ? t('Exporting...') : t('Export configuration')}
            </Button>
          </div>
        </FormStack>
      </SettingsSection>

      <SettingsSection
        gap="list"
        title={t('Import')}
        caption={t('Adds settings from a file. Nothing is deleted.')}
      >
        <FormStack>
          <Field label={<OptionalLabel word={t('optional')}>{t('Passphrase')}</OptionalLabel>}
            hint={t('The passphrase used to export the file, if the file carries credentials.')}>
            {id => (
              <PasswordInput labels={{ show: t('Show password'), hide: t('Hide password') }}
                id={id}
                value={importPassphrase}
                onChange={e => setImportPassphrase(e.target.value)}
                placeholder={t('Passphrase, if the file has credentials')}
                autoComplete="off"
              />
            )}
          </Field>
          {/* The kit's FilePickerButton - the native input hidden behind it, emptied after a pick. */}
          <div className="flex items-center gap-3 min-w-0">
            <FilePickerButton accept="application/json,.json" onFiles={files => onFileChosen(files[0])}>
              <Upload size={14} aria-hidden="true" />
              {t('Choose file')}
            </FilePickerButton>
            <Presence show={!!fileName} collapse={false} className="min-w-0">
              <Caption as="span" className="block truncate">{fileName}</Caption>
            </Presence>
          </div>

          {/* Each step of an import eases in under the last as it becomes possible. */}
          <Presence show={!!pendingFile && !preview && !applied && !!pendingFile?.proxyma.hasSecrets}>
            <div>
              <Button
                variant="secondary"
                onClick={() => pendingFile && previewMutation.mutate({ file: pendingFile, groups: importGroups })}
                disabled={previewMutation.isPending}
              >
                {previewMutation.isPending ? t('Reading...') : t('Preview changes')}
              </Button>
            </div>
          </Presence>

          <Presence show={!!pendingFile && !!importGroups && !!preview && preview.groups.length > 0}>
            {preview && importGroups && (
              <GroupPicker available={preview.groups} value={importGroups} onChange={chooseImportGroups} />
            )}
          </Presence>

          <Presence show={!!preview}>
            {preview && (
              <ReportBlock
                report={preview}
                title={t('Import preview')}
                caption={t('Each item in the file compared with your current settings.')}
                footer={
                  <Button
                    onClick={() => applyMutation.mutate()}
                    disabled={applyMutation.isPending || previewMutation.isPending || importGroups?.length === 0}
                  >
                    {applyMutation.isPending ? t('Importing...') : t('Import settings')}
                  </Button>
                }
              />
            )}
          </Presence>
          <Presence show={!!applied}>
            {applied && <ReportBlock report={applied} title={t('Imported')} caption={t('What the import added and changed.')} />}
          </Presence>
        </FormStack>
      </SettingsSection>
    </SettingsSections>
  )
}

function ReportBlock({ report, title, caption, footer }: {
  report: ImportReport
  title: string
  caption: string
  footer?: React.ReactNode
}) {
  const { t } = useTranslation()
  const outcomeLabel = useOutcomeLabel()
  // EVERY HEADER HAS ITS MENU (the kit's useListTable, 2026-12-13): the whole report is here, so it is sorted and filtered
  // in the browser - "what is new" is one choice under Status - and its columns pinned or hidden.
  const menu = useColumnMenuLabels()
  const { table, header, rows, clear } = useListTable<ImportEntry>('proxyma-config-transfer-columns', [
    { id: 'group', label: t('Group'), sortValue: e => groupText(e, t), filterValue: e => groupText(e, t) },
    { id: 'name', label: t('Name'), fixed: true, sortValue: e => itemText(e, t) },
    { id: 'status', label: t('Status'), sortValue: e => outcomeLabel(e.outcome), filterValue: e => e.outcome, choiceLabel: v => outcomeLabel(v as ImportEntry['outcome']) },
    { id: 'detail', label: t('Detail') },
  ], report.entries, menu, { compact: true })
  return (
    // A GROUP ON THE SECTION, not a card (2026-12-09, the maintainer: "avoid using boxes, cards"): its heading, the notes and
    // the table on the section's text edge, spaced. A hairline over it sets the report apart from the choices above it.
    <div className="space-y-3 border-t border-line/45 pt-4">
      <CardHeader
        title={title}
        caption={caption}
        className="mb-0"
        readout={t('{created} new, {updated} changed, {skipped} skipped', {
          created: report.created, updated: report.updated, skipped: report.skipped,
        })}
      />

      <Presence show={!report.secretsApplied}>
        <Caption tone="warning" icon={AlertTriangle}>
          {t('No credentials in this file. Current ones are kept.')}
        </Caption>
      </Presence>

      {clear}
      {/* A list of unknown length, so it scrolls inside its own region: the kit's table at its COMPACT density, a row per
          entry. */}
      <div className="max-h-72 overflow-y-auto">
        {report.entries.length === 0 ? (
          <Caption>{t('This file matches your current settings.')}</Caption>
        ) : (
          // The kit's TableCard, flush, as the Logs tab's: no frame, its outer columns on the text edge, and on a phone the
          // same stacked rows with no inset.
          <TableCard flush>
            <table ref={table.tableRef} className={cn(TABLE_CLASS, table.tableClass)}>
              <thead>
                <tr className={THEAD_TR}>
                  {header}
                </tr>
              </thead>
              <tbody>
                {rows.map(entry => <ReportRow key={report.entries.indexOf(entry)} entry={entry} table={table} />)}
                {rows.length === 0 && <TableEmptyRow colSpan={table.order.length}>{menu.noMatch}</TableEmptyRow>}
              </tbody>
            </table>
          </TableCard>
        )}
      </div>

      <Presence show={!!report.requiresRestart}>
        <Caption tone="warning" icon={RotateCw}>
          {t('Some changes take effect after Proxyma restarts.')}
        </Caption>
      </Presence>
      {footer && <div className="pt-1">{footer}</div>}
    </div>
  )
}

/**
 * A row's item in the reader's words: a setting by its group's name and its field (the server sends the
 * `prefix.field` it is stored under), the system prompt by name; anything else - a provider's, a skill's, a
 * workflow's name - is the name it was given.
 */
function itemText(entry: ImportEntry, t: Translate): string {
  if (entry.section === 'settings') return settingLabel(entry.item, t)
  if (entry.section === 'systemPrompt') return t('Chat system prompt')
  return entry.item
}

/** The group an entry belongs to, as the group picker names it. */
function groupText(entry: ImportEntry, t: Translate): string {
  const group = TRANSFER_GROUPS.find(g => g.id === entry.group)
  return group ? t(group.label) : entry.section
}

function ReportRow({ entry, table }: { entry: ImportEntry; table: TableColumns }) {
  const { t } = useTranslation()
  const outcomeLabel = useOutcomeLabel()
  // The item is the row's name on a phone, where the table stacks: every other cell is labelled.
  return (
    <tr className={TR}>
      {table.draw({
        group: (
          <td data-label={t('Group')} className={cn(TD_COMPACT, 'text-ink-disabled whitespace-nowrap')}>
            {groupText(entry, t)}
          </td>
        ),
        name: <td className={cn(TD_COMPACT, 'text-ink-primary break-words')}>{itemText(entry, t)}</td>,
        status: (
          <td data-label={t('Status')} className={cn(TD_COMPACT, 'whitespace-nowrap')}>
            <span className="inline-flex items-center gap-2">
              {entry.requiresRestart && (entry.outcome === 'CREATED' || entry.outcome === 'UPDATED') && (
                <Tooltip label={t('Takes effect after Proxyma restarts')}>
                  <span role="img" aria-label={t('Takes effect after Proxyma restarts')} className="inline-flex shrink-0 text-warning">
                    <RotateCw size={12} aria-hidden="true" />
                  </span>
                </Tooltip>
              )}
              <span className={outcomeStyle(entry.outcome)}>{outcomeLabel(entry.outcome)}</span>
            </span>
          </td>
        ),
        detail: (
          <td data-label={t('Detail')} className={cn(TD_COMPACT, 'text-ink-caption')}>
            {entry.detail && (
              <Tooltip label={serverText(entry.detail)}>
                <span className="block max-w-64 truncate">{serverText(entry.detail)}</span>
              </Tooltip>
            )}
          </td>
        ),
      })}
    </tr>
  )
}

// A checkbox per group, "All" first, one list: one choice a line on a phone, three columns from 30rem.
function GroupPicker({ available, value, onChange, last }: {
  available: TransferGroup[]
  value: TransferGroup[]
  onChange: (groups: TransferGroup[]) => void
  /** One more choice that is not a group (Export's credentials), as the list's last box. */
  last?: ReactNode
}) {
  const { t } = useTranslation()
  const groups = TRANSFER_GROUPS.filter(g => available.includes(g.id))
  const toggle = (id: TransferGroup, on: boolean) =>
    onChange(on ? available.filter(g => g === id || value.includes(g)) : value.filter(g => g !== id))
  return (
    // ONE LIST, EVERY BOX ALIKE (the maintainer, 2026-12-13, of a "What to include" name over "All" set apart by a rule and
    // the credentials box set apart below: "Remove this", "Should be listed as the same as each other"): "All", the groups
    // and Export's credentials in the same grid, the same spacing. The section's subtitle says what the list is for. Its
    // columns follow its own width (an iPad's Settings column put three in 364px: "Usage & / Cost").
    <div className="[container-type:inline-size]">
      <div className="grid grid-cols-1 [@container(min-width:30rem)]:grid-cols-3 gap-x-4 gap-y-2">
        <CheckAll items={groups.map(g => g.id)} chosen={value} onChange={onChange} label={t('All')} />
        {groups.map(g => (
          <Checkbox key={g.id} checked={value.includes(g.id)} onChange={on => toggle(g.id, on)}>
            {t(g.label)}
          </Checkbox>
        ))}
        {last}
      </div>
    </div>
  )
}

// The server's reason in any of the shapes it answers in (apiErrorText), else the fallback.
function errorText(e: unknown, fallback: string): string {
  return apiErrorText(e) ?? fallback
}
