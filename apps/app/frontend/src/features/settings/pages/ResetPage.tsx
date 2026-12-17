import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { AlertTriangle } from 'lucide-react'
import { Button, cn, ConfirmDialog, DANGER_ZONE_ACTION, List, ListRow, SettingsSection, SettingsSections } from '@/components/ui/kit'
import { apiErrorText } from '@/services/apiError'
import { useAwaitRestart } from '../components/RestartBanner'
import { systemApi } from '@/services/systemApi'
import { useToastStore } from '@/store/toastStore'
import { useTranslation } from '@/i18n'
import { useKaraokeShown, useStudioShown } from '@edition'

// Reset, DESKTOP edition.
//
// The server offers three resets at the bottom of Administration > System. Desktop has no
// Administration page, and had no reset at all - the only way to start over was to uninstall,
// find the data directory by hand and delete it.
//
// TWO of the three, not three. "Reset Users" has no meaning here: there are no accounts. The
// remaining two map onto the questions a desktop user actually has - "my configuration is a mess"
// and "I want my machine back".
//
// Credential encryption keys survive both: losing them would turn every stored token into
// undecryptable bytes rather than deleting them. (There is no license to keep: Desktop is Community.)
//
// KARAOKE VIDEO'S AND FLUTE STUDIO'S SONGS SURVIVE "RESET EVERYTHING" (the maintainer, 2026-12-14): they are the person's own
// work in Proxyma's data folder, which nothing can fetch again. The dialog says so where the add-on is, or was, in use
// (PendingReset lists what goes; PendingResetTest pins that these two folders are not in it).
//
// Both endpoints self-restart the app. The desktop launcher already restarts the child on exit
// code 3 (it treats it as the update signal and applyPendingUpdate no-ops when nothing is
// staged), so the app comes back on its own against the freshly-created schema.

// THE TAB IS A DANGER ZONE (the maintainer, 2026-12-16: "make the Reset tab a danger zone too"): its box red-bordered, its two
// buttons the danger fill and one width (DANGER_ZONE_ACTION); on a phone both are the row's width, under their words.
const PHONE_WIDE = '[@media(max-width:639px)]:w-full'

export function ResetPage() {
  const { t } = useTranslation()
  const addToast = useToastStore(s => s.addToast)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [everythingOpen, setEverythingOpen] = useState(false)
  const awaitRestart = useAwaitRestart()
  const karaoke = useKaraokeShown()
  const studio = useStudioShown()

  // Both resets restart the app, so the request itself is expected to be interrupted - the app is
  // gone before it can answer. Waiting for it to come back and reloading is the completion signal,
  // exactly as the server's Administration page does it.
  //
  // RestartingModal (rendered from AppShell off useRestartStore) covers the whole wait. Without it
  // this page closed its confirmation dialog and then sat there looking finished and interactive
  // for up to two minutes while the backend was not running - every control on it dead, every
  // request failing, and no statement anywhere that a restart was in progress. On desktop that gap
  // is the widest of any: the app exits, the launcher deletes the data directory and only then
  // starts the process again.
  const afterReset = async () => {
    if (!(await awaitRestart())) {
      addToast(t('Reset started, but Proxyma did not restart in time. Restart Proxyma manually.'), 'danger')
    }
  }

  const resetSettings = useMutation({
    mutationFn: () => systemApi.resetSettings('RESET SETTINGS'),
    onSuccess: () => { setSettingsOpen(false); void afterReset() },
    // The server's reason, never axios's "Request failed with status code 400".
    onError: (e: unknown) => addToast(apiErrorText(e) ?? t('Could not reset settings'), 'danger'),
  })

  const resetEverything = useMutation({
    mutationFn: () => systemApi.reset('RESET EVERYTHING'),
    onSuccess: () => { setEverythingOpen(false); void afterReset() },
    onError: (e: unknown) => addToast(apiErrorText(e) ?? t('Could not reset'), 'danger'),
  })

  return (
    <SettingsSections>
      <SettingsSection title={t('Danger zone')} caption={t('Both actions restart Proxyma when done.')} tone="danger" gap="list">
      <List>
        <ListRow
          title={t('Reset settings')}
          caption={t('Settings go back to defaults. Sources and chats are kept.')}
          action={
            <Button variant="danger" className={cn(DANGER_ZONE_ACTION, PHONE_WIDE)} onClick={() => setSettingsOpen(true)}>
              {t('Reset settings')}
            </Button>
          }
        />

        <ListRow
          title={t('Reset everything')}
          caption={t('Deletes all sources, indexed content, chats and settings. Your files on disk are kept.')}
          action={
            <Button variant="danger" className={cn(DANGER_ZONE_ACTION, PHONE_WIDE)} onClick={() => setEverythingOpen(true)}>
              {t('Reset everything')}
            </Button>
          }
        />
      </List>
      </SettingsSection>

      {/* The kit confirmation with a typed gate: Confirm stays off until the phrase is typed. */}
      {settingsOpen && (
        <ConfirmDialog
          title={t('Reset settings')}
          icon={AlertTriangle}
          description={t('Are you sure you want to {verb}', { verb: t('reset') })}
          subject={`${t('all settings')}?`}
          consequences={[
            t('Providers, models and API keys go back to defaults'),
            { kept: t('Connectors, indexed documents and chat history are kept') },
            t('Proxyma restarts when the reset finishes'),
          ]}
          typedConfirmation={{ value: 'RESET SETTINGS', label: t('Type "{value}" to confirm', { value: 'RESET SETTINGS' }) }}
          confirmLabel={t('Reset settings')}
          cancelLabel={t('Cancel')}
          pendingLabel={t('Resetting...')}
          pending={resetSettings.isPending}
          onConfirm={() => resetSettings.mutate()}
          onCancel={() => setSettingsOpen(false)}
        />
      )}

      {everythingOpen && (
        <ConfirmDialog
          title={t('Reset everything')}
          icon={AlertTriangle}
          description={t('Are you sure you want to {verb}', { verb: t('permanently delete') })}
          subject={`${t('everything Proxyma has stored')}?`}
          consequences={[
            t('All sources and indexes are deleted'),
            t('All chat history and conversations will be deleted'),
            t('All settings return to defaults'),
            { kept: t('Your own files on disk are NOT touched') },
            ...(karaoke ? [{ kept: t('Your Karaoke video songs and templates are kept') }] : []),
            ...(studio ? [{ kept: t('Your Flute studio songs and recordings are kept') }] : []),
            t('Proxyma restarts as a fresh install when the reset finishes'),
          ]}
          typedConfirmation={{ value: 'RESET EVERYTHING', label: t('Type "{value}" to confirm', { value: 'RESET EVERYTHING' }) }}
          confirmLabel={t('Reset everything')}
          cancelLabel={t('Cancel')}
          pendingLabel={t('Resetting...')}
          pending={resetEverything.isPending}
          onConfirm={() => resetEverything.mutate()}
          onCancel={() => setEverythingOpen(false)}
        />
      )}
    </SettingsSections>
  )
}
