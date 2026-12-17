import { useQuery } from '@tanstack/react-query'
import { UserMenu as KitUserMenu, initialsOf } from '@/components/ui/kit'
import { Logo } from '@/components/ui/Logo'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { configApi } from '@/services/configApi'
import { useThemeStore } from '@/store/themeStore'
import { FEATURES } from '@/config/features'
import { useTranslation } from '@/i18n'
import { AppMenuRows } from './AppMenuRows'

/**
 * THE ROW AT THE SIDEBAR'S FOOT, AND THE APP'S MENU OVER IT (the maintainer, 2026-12-15: "In enterprise, the 'Exit
 * Proxyma' is the user account. Make user account clickable to open [a menu] showing these items, instead of leaving them
 * here in the panel. In desktop, since we don't have the user account, think about applying the same"). Settings, Send
 * feedback, the appearance, the language and Sign out or Quit are the menu's rows, the phone's More rows (AppMenuRows),
 * so a person meets them in one order on every screen; from 2026-10-30 to then they were rows of the panel and the
 * account's menu held Sign out alone.
 *
 * On Enterprise Server the row is the person: their initials, their name and their email. On Desktop and the Home
 * Server, which have no account, it is the app itself: its mark, its name and its edition and version - the menu ending
 * on Quit Proxyma where Sign out would be. Folded to icons, the circle or the mark is all that is left. It opens upward.
 * A visitor who is not signed in has no row: the panel offers them Sign in (Sidebar).
 */
export function SidebarAccount({ folded = false }: { folded?: boolean } = {}) {
  const { user } = useAuth()
  const { t } = useTranslation()
  const productName = useThemeStore(s => s.branding.productName)
  // Desktop's caption, from the one payload About reads too (shared under its key, so it costs no request).
  const config = useQuery({ queryKey: ['config'], queryFn: configApi.get, staleTime: Infinity, retry: false, enabled: !FEATURES.auth })
  const rows = (close: () => void) => <AppMenuRows items={[]} account={user ? { email: user.email } : undefined} close={close} />

  if (FEATURES.auth) {
    if (!user) return null
    return (
      // The onboarding tour resolves this wrapper with a plain querySelector, as every other tour target is written.
      <div data-tour-id="tour-account-menu">
        <KitUserMenu label={t('Account menu')} name={user.displayName || user.email} panelClassName="w-72"
          variant="sidebar" caption={user.displayName ? user.email : undefined}
          initials={initialsOf(user.displayName || user.email)} folded={folded}>
          {rows}
        </KitUserMenu>
      </div>
    )
  }
  // "Home Server" and "Desktop" as About names the edition.
  const edition = config.data?.homeServer ? t('Home Server') : t('Desktop')
  return (
    <div data-tour-id="tour-account-menu">
      <KitUserMenu label={t('Proxyma menu')} name={productName} panelClassName="w-72" variant="sidebar"
        caption={config.data ? `${edition} ${config.data.version}` : edition}
        picture={<Logo markOnly size={24} />} folded={folded}>
        {rows}
      </KitUserMenu>
    </div>
  )
}
