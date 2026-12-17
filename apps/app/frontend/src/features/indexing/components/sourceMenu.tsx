import { LayoutList, ListRestart, RefreshCw, Rocket, Share2, SlidersHorizontal, Trash2, RotateCcw, Waypoints } from 'lucide-react'
import type { ActionMenuGroups, ActionMenuItem } from '@/components/ui/kit'
import { FEATURES } from '@/config/features'
import { useTranslation } from '@/i18n'
import { useConnectorOperationStore } from '@/store/connectorOperationStore'
import { useReindex, useRetryFailed, useSetPriority, useSetShared, useSyncNow } from '../hooks/useConnectors'
import type { ConnectorConfig } from '../types/indexing.types'
import { canConfigureConnector } from './ConnectorSettingsModal'

/** The source dialog's own dialogs, which a menu item opens. */
export type SourceOpening = 'settings' | 'chunks' | 'graph' | 'delete'

/**
 * A SOURCE'S ACTIONS, as the source dialog's menu groups them - and, since 2026-12-04, its row's right-click menu on the
 * Sources page too (the maintainer: "We should try to use it as much as possible to simplify the UI"), so the two never
 * offer different things. What you can LOOK at, what you can SET, what you can RUN, and Delete last, apart from the
 * rest, because it is the one thing that cannot be undone. A source somebody else owns and shares offers nothing.
 *
 * `open` opens one of the dialog's own dialogs; the row opens the source dialog at that dialog. `deleting` is the
 * caller's delete in flight.
 */
export function useSourceMenu(connector: ConnectorConfig, open: (dialog: SourceOpening) => void, deleting = false) {
  const { t } = useTranslation()
  const syncNow = useSyncNow()
  const setShared = useSetShared()
  const setPriority = useSetPriority()
  const retryFailed = useRetryFailed()
  const reindex = useReindex()
  const activeOperation = useConnectorOperationStore(s => s.operations[connector.id])
  const busy = !!activeOperation
  // The click's request in flight, then the server's own word that a pass or a drain is running (the request alone
  // lasted milliseconds - the sync runs on a thread of its own).
  const syncActive = syncNow.isPending || connector.syncing === true
  const canConfigure = canConfigureConnector(connector)
  // Gates Retry. Deliberately tied to failedCount alone: retryFailed() resets every FAILED item back to QUEUED, so the
  // entry disappears right along with it rather than lingering for a connector-level status that has not caught up.
  const hasFailed = connector.failedCount > 0
  const readOnly = !connector.ownedByMe
  const wait = t('The previous action is still running.')

  const syncItem: ActionMenuItem = {
    label: syncActive ? t('Syncing...') : t('Sync now'),
    icon: <RefreshCw size={16} aria-hidden="true" />,
    disabled: syncActive ? t('This source is already syncing.') : busy && wait,
    onSelect: () => syncNow.mutate(connector.id),
  }
  const settingsItem: ActionMenuItem | false = canConfigure && {
    label: t('Settings'),
    icon: <SlidersHorizontal size={16} aria-hidden="true" />,
    disabled: busy && wait,
    onSelect: () => open('settings'),
  }
  /** With `labeled` the dialog's two labeled actions join the menu - on a phone, and on the row, which has none. */
  const groups = (labeled: boolean): ActionMenuGroups => readOnly ? [] : [
    labeled ? [syncItem, settingsItem] : [],
    [
      connector.itemCount > 0 && {
        label: t('View indexed chunks'), icon: <LayoutList size={16} aria-hidden="true" />, onSelect: () => open('chunks'),
      },
      connector.graphEnabled && {
        label: t('View the knowledge graph'), icon: <Waypoints size={16} aria-hidden="true" />, onSelect: () => open('graph'),
      },
    ],
    [
      // Hidden, not refused: the server rejects sharing a type that is read as its owner, and an entry that can only
      // fail is worse than none.
      FEATURES.sharing && connector.shareable !== false && {
        label: connector.shared ? t('Stop sharing') : t('Share with others'),
        icon: <Share2 size={16} aria-hidden="true" />,
        onSelect: () => setShared.mutate({ id: connector.id, shared: !connector.shared }),
      },
      {
        label: connector.priority ? t('Remove priority') : t('Prioritize'),
        icon: <Rocket size={16} aria-hidden="true" />,
        disabled: setPriority.isPending && wait,
        onSelect: () => setPriority.mutate({ id: connector.id, priority: !connector.priority }),
      },
    ],
    [
      hasFailed && {
        label: t('Retry failed items'),
        icon: <RotateCcw size={16} aria-hidden="true" />,
        disabled: (retryFailed.isPending || busy) && wait,
        onSelect: () => retryFailed.mutate(connector.id),
      },
      {
        label: t('Re-index'),
        icon: <ListRestart size={16} aria-hidden="true" />,
        disabled: (reindex.isPending || busy) && wait,
        onSelect: () => reindex.mutate(connector.id),
      },
    ],
    [
      {
        label: t('Delete source'),
        icon: <Trash2 size={16} aria-hidden="true" />,
        danger: true,
        disabled: (deleting || busy) && wait,
        onSelect: () => open('delete'),
      },
    ],
  ]
  return { syncItem, settingsItem, groups, syncActive, busy, canConfigure, hasFailed }
}
