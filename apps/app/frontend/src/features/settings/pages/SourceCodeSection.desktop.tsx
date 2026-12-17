import { useQuery } from '@tanstack/react-query'
import { Code2, Scale } from 'lucide-react'
import { Field } from '@/components/ui/kit'
import { useTranslation } from '@/i18n'
import { configApi } from '@/services/configApi'
import { COMMUNITY_LICENSE_URL, communitySource } from '@/config/openSource'
import { LinkList } from './shared'

// About's source-code offer, COMMUNITY edition (Desktop and the Home Server). Proxyma Community is
// AGPL-3.0-only, and section 13 of that license has a program its users reach over a network offer
// them its source - the Home Server is reached that way, so the offer is made here, where every
// user of it can find it, beside the edition and version it describes. Both addresses are in
// config/openSource.ts, which says what someone running a MODIFIED copy has to change.
//
// EVERY SENTENCE HERE HAS TO BE TRUE OF THE BUILD SHOWING IT (release review 2026-10-15, W14). It
// said "Its complete source code is public" and linked the repository's root - which is a release
// export that moves on, and which never carries a development build's source. So a release links
// its own tag, and a development build says its own source is not published (communitySource).
//
// Enterprise Server renders nothing here (index.server.tsx): it is not open source.
//
// A ROW of About's "Proxyma" group (the add-ons' grammar, 2026-12-12), not a section of its own: its title, what it
// offers as the title's tooltip, and the two links under it.
export function SourceCodeSection() {
  const { t } = useTranslation()
  // The ['config'] query AboutTab and ThemeProvider already hold, so this issues no request.
  const { data: config } = useQuery({ queryKey: ['config'], queryFn: configApi.get, staleTime: Infinity, retry: false })
  const source = communitySource(config?.version)
  const caption = source.kind === 'release'
    ? t('Free software under the GNU AGPL v3. The source of this version is public.')
    : source.kind === 'development'
      ? t('Free software under the GNU AGPL v3. This development build is not published.')
      : t('Free software under the GNU AGPL v3. Each release has public source.')
  return (
    <Field label={t('Source code')} hint={caption}>
      <LinkList links={[
        {
          icon: Code2,
          title: source.kind === 'release'
            ? t('Proxyma Community {version} on GitHub', { version: config?.version ?? '' })
            : t('Proxyma Community on GitHub'),
          description: source.kind === 'release'
            ? t('The source code of this version, to read, build or change.')
            : t('The source code of each release, to read, build or change.'),
          href: source.url,
        },
        {
          icon: Scale,
          title: t('GNU Affero General Public License v3'),
          description: t('The license for this edition and what the license permits.'),
          href: COMMUNITY_LICENSE_URL,
        },
      ]} />
    </Field>
  )
}
