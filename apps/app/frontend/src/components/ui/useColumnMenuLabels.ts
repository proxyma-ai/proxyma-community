import { useMemo } from 'react'
import type { ColumnMenuLabels } from '@/components/ui/kit'
import { useTranslation } from '@/i18n'

/**
 * The words of the kit's column menus (ColumnMenu), translated - one place for every table that has them: the Logs
 * page's entries, the model calls, a channel's log, the key accounts.
 */
export function useColumnMenuLabels(): ColumnMenuLabels {
  const { t } = useTranslation()
  return useMemo(() => ({
    menu: (column: string) => t('Options for {column}', { column }),
    sortAsc: t('Sort ascending'),
    sortDesc: t('Sort descending'),
    clearSort: t('Clear the sort'),
    search: t('Search'),
    clearFilter: t('Clear the filter'),
    noMatch: t('No match'),
    filtered: t('Filtered'),
    pin: t('Pin column'),
    unpin: t('Unpin column'),
    hide: t('Hide column'),
    show: (column: string) => t('Show {column}', { column }),
  }), [t])
}
