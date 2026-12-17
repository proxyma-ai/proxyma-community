import { Coffee, Heart } from 'lucide-react'
import { Field } from '@/components/ui/kit'
import { useTranslation } from '@/i18n'
import { COMMUNITY_GITHUB_SPONSORS_URL, COMMUNITY_KOFI_URL } from '@/config/openSource'
import { LinkList } from './shared'

// About's support links, COMMUNITY edition (Desktop and the Home Server): the maintainer's GitHub
// Sponsors and Ko-fi pages, the one income Proxyma Community has (the maintainer, 2026-10-26). The
// addresses are in config/openSource.ts.
//
// Enterprise Server renders nothing here (index.server.tsx): it is paid.
//
// A ROW of About's "Proxyma" group (the add-ons' grammar, 2026-12-12), not a section of its own.
export function SponsorSection() {
  const { t } = useTranslation()
  return (
    <Field label={t('Support Proxyma')} hint={t('Proxyma Community is free and built by one developer.')}>
      <LinkList links={[
        { icon: Heart, title: t('Sponsor the developer on GitHub'), href: COMMUNITY_GITHUB_SPONSORS_URL },
        { icon: Coffee, title: t('Buy the developer a coffee on Ko-fi'), href: COMMUNITY_KOFI_URL },
      ]} />
    </Field>
  )
}
