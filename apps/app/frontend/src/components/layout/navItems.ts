import { useLocation } from 'react-router-dom'
import { BarChart3, CirclePlay, Clapperboard, Database, MessageSquare, Mic, Orbit, ShieldCheck, type LucideIcon } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { useConstellationsShown, useKaraokeShown, useKeyAccountsShown, useStudioShown, useYouTubeAssistantShown } from '@edition'
import { FEATURES } from '@/config/features'
import { useTranslation } from '@/i18n'

type NavMinRole = false | 'viewer' | 'admin'

// Settings is not in this list: it is a row at the foot of the sidebar (and of the phone menu). It is account-level
// configuration, not a workspace destination people jump to repeatedly during a session.
//
// Sources is 'viewer' (any logged-in role, not just ADMIN/SUPER_ADMIN) - VIEWERs register and manage
// their own sources too. "Sources", not "Connectors": Settings has a Connections tab, and two
// destinations with one name is one too many.
//
// Key accounts (docs/architecture.html#building-block-view-enterprise-extension) is an Enterprise Server page: signed in, and only
// while the license status says `keyAccountsAllowed`. Constellations is gated the same way, on
// `constellationsAllowed`. Every gate here is a convenience - the route and every endpoint refuse
// without it.
// `short`: the name under the icon on the phone's dock (AppDock), where five share 375px - the page's own name stays
// everywhere else.
const NAV_ITEMS: ReadonlyArray<{ to: string; label: string; short?: string; icon: LucideIcon; auth: NavMinRole; licensed?: 'keyAccounts' | 'constellations' | 'youtubeAssistant' | 'karaoke' | 'studio' }> = [
  { to: '/',               label: 'Chat',           icon: MessageSquare, auth: false    },
  { to: '/sources',        label: 'Sources',        short: 'Sources::dock', icon: Database, auth: 'viewer' },
  { to: '/key-accounts',   label: 'Key accounts',   icon: BarChart3,     auth: 'viewer', licensed: 'keyAccounts' },
  { to: '/youtube',        label: 'YouTube assistant', short: 'YouTube', icon: CirclePlay, auth: 'viewer', licensed: 'youtubeAssistant' },
  { to: '/karaoke',        label: 'Karaoke video', short: 'Karaoke', icon: Clapperboard, auth: 'viewer', licensed: 'karaoke' },
  { to: '/studio',         label: 'Flute studio', short: 'Studio', icon: Mic, auth: 'viewer', licensed: 'studio' },
  { to: '/constellations', label: 'Constellations', icon: Orbit,         auth: 'viewer', licensed: 'constellations' },
  { to: '/admin',          label: 'Administration', icon: ShieldCheck,   auth: 'admin'  },
]

/**
 * A PAGE INSIDE ANOTHER - a channel, a song, a Constellations project, a key account - has a way back and sections of its own,
 * so on a phone the app's own header and dock give way there (AppShell, AppDock): ONE bar, as a phone app's page has
 * (the mobile audit, 2026-11-16).
 */
export const INSIDE_PAGE = /^\/(youtube|karaoke|constellations|key-accounts)\/[^/]+/

export interface NavItem { to: string; label: string; short: string; icon: LucideIcon; isActive: boolean }

/**
 * The app's pages this reader may open, in order, each translated and marked when it is the page
 * on screen - one list for the three places that draw it: the header's words, the phone menu's rows
 * and the sidebar's rows.
 */
export function useNavItems(): NavItem[] {
  const location = useLocation()
  const user = useAuthStore(s => s.user)
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN'
  const keyAccountsAllowed = useKeyAccountsShown()
  const constellationsShown = useConstellationsShown()
  const youtubeAssistantShown = useYouTubeAssistantShown()
  const karaokeShown = useKaraokeShown()
  const studioShown = useStudioShown()
  const { t } = useTranslation()
  return NAV_ITEMS.filter(item => {
    // Administration is server-only, and hidden here AND guarded on the route (RequireServerMode in
    // Router) - a nav item is a convenience, not an access control.
    if (item.auth === 'admin' && !FEATURES.auth) return false
    if (item.auth === 'admin' && FEATURES.auth && !isAdmin) return false
    if (item.auth === 'viewer' && FEATURES.auth && !user) return false
    if (item.licensed === 'keyAccounts' && !keyAccountsAllowed) return false
    if (item.licensed === 'constellations' && !constellationsShown) return false
    if (item.licensed === 'youtubeAssistant' && !youtubeAssistantShown) return false
    if (item.licensed === 'karaoke' && !karaokeShown) return false
    if (item.licensed === 'studio' && !studioShown) return false
    return true
  }).map(item => ({
    to: item.to,
    icon: item.icon,
    label: t(item.label),
    // One literal a call, so the catalog check reads both (a variable reaching t() is invisible to it).
    short: item.short === 'YouTube' ? t('YouTube') : item.short === 'Karaoke' ? t('Karaoke') : item.short === 'Studio' ? t('Studio') : item.short === 'Sources::dock' ? t('Sources::dock') : t(item.label),
    isActive: item.to === '/'
      ? location.pathname === '/' || location.pathname.startsWith('/chat')
      : location.pathname.startsWith(item.to),
  }))
}
