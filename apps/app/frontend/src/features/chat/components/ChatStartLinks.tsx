import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Cpu, FolderPlus, KeyRound } from 'lucide-react'
import type { TabKey } from '@/features/settings/components/SettingsModal'
import { FEATURES } from '@/config/features'
import { useAuthStore } from '@/store/authStore'
import { useSettingsModalStore } from '@/store/settingsModalStore'
import { useSettings } from '@/features/settings/hooks/useSettings'
import { indexingApi } from '@/features/indexing/services/indexingApi'
import { providersApi } from '@/features/settings/services/providersApi'
import { GeminiQuickStart } from '@/features/settings/components/GeminiQuickStart'
import { useOpenRouterSignIn } from '@/features/settings/hooks/useOpenRouterSignIn'
import { offersGeminiQuickStart } from '@/features/settings/utils/geminiQuickStart'
import { Caption, ChatStartLinks as KitChatStartLinks, ExternalLink, cn } from '@/components/ui/kit'
import { keys } from '@/services/queryKeys'
import { useCanReadAgentSettings } from '../hooks/useCanReadAgentSettings'
import { useTranslation } from '@/i18n'

/**
 * Under the new-chat composer: the ONE thing that would make this chat work better right now, if
 * there is one, and a quiet way to the documentation.
 *
 * It was five chips (the maintainer's request, 2026-09-28): Connectors, Add a source, and three
 * documents - using Proxyma from Claude Code, VS Code or Copilot, its API, and what the agent can
 * do. The review's F27 (approved 2026-09-30) found a row of centered chips, three of them external
 * links, on the one screen whose job is to get a question typed. So it asks the deployment instead:
 *
 *   - no AI provider at all, on Desktop and Home Server -> Get a free Gemini key (GeminiQuickStart,
 *     since 2026-10-30), with "Use another provider" beside it for anyone who has a key elsewhere;
 *   - no chat model set up  -> Set up a model (Settings > AI Providers), for whoever may set one;
 *   - no sources at all     -> Add a source;
 *   - otherwise             -> nothing but Help.
 *
 * TWO QUIET WAYS IN BESIDE HELP, since 2026-10-01 (maintainer: "is it really only this link?"):
 * Skills and the AI Assistants tab - both in the app, both things a new reader would not otherwise
 * find from here, and both plain caption-colored links rather than the chips F27 removed.
 *
 * Help goes to the documentation index, which lists the three documents the chips linked to.
 * Settings > About already links the manual, the API and MCP guide, the Q&A and the release notes.
 *
 * A guest on server mode has no Settings and no Sources, so sees Help only.
 */
/** `onStage`: on the new chat's stage - left-aligned at every width, a step larger (the kit's). */
export function ChatStartLinks({ onStage = false }: { onStage?: boolean } = {}) {
  const { t, locale } = useTranslation()
  const navigate = useNavigate()
  const user = useAuthStore(s => s.user)
  const canManage = !FEATURES.auth || !!user
  // The chat settings are an administrator's to read on Enterprise Server (see useAgentModel), so
  // only those who could fix a missing model are told about one.
  const canSetModel = useCanReadAgentSettings()
  const { data: chat } = useSettings('chat', canSetModel)
  const { data: summary } = useQuery({
    queryKey: keys.connectorSummary(true),
    queryFn: () => indexingApi.getSummary(true),
    enabled: canManage,
  })
  // The provider list, on Desktop and Home Server only: on Enterprise Server it is an
  // administrator's (/api/v1/providers/** is ADMIN-gated), and a guest asking would be a 401.
  const { data: providers, isSuccess: providersLoaded } = useQuery({
    queryKey: keys.providerInstances(),
    queryFn: providersApi.list,
    enabled: !FEATURES.auth,
  })
  const guide = offersGeminiQuickStart({ multiUser: FEATURES.auth, providersLoaded, providerCount: providers?.length ?? 0 })
  const [guideOpen, setGuideOpen] = useState(false)
  // Sign in with OpenRouter (2026-11-07): an AI model with no key copied, beside the free Gemini key.
  const openRouter = useOpenRouterSignIn()
  const noModel = canSetModel && !!chat && !String(chat.model ?? '').trim()
  const noSources = canManage && !!summary && summary.totalSources === 0
  const docs = `https://proxyma.ai${locale === 'en' ? '' : `/${locale}`}/docs/`

  const action = guide
    ? { icon: KeyRound, label: t('Get a free Gemini key'), onClick: () => setGuideOpen(true) }
    : noModel
    ? { icon: Cpu, label: t('Set up a model'), onClick: () => useSettingsModalStore.getState().open('AI Providers') }
    : noSources
      ? { icon: FolderPlus, label: t('Add a source'), onClick: () => navigate('/sources') }
      : null

  const openTab = (tab: TabKey) => () => useSettingsModalStore.getState().open(tab)

  const links = [
    ...(guide ? [
      {
        key: 'openrouter',
        render: (cls: string) => (
          <button type="button" onClick={() => void openRouter.start()} disabled={openRouter.waiting} className={cls}>
            {openRouter.waiting ? t('Waiting for OpenRouter...') : t('Sign in with OpenRouter')}
          </button>
        ),
      },
      { key: 'provider', render: (cls: string) => <button type="button" onClick={openTab('AI Providers')} className={cls}>{t('Use another provider')}</button> },
    ] : []),
    ...(canManage ? [
      { key: 'skills', render: (cls: string) => <button type="button" onClick={openTab('Skills')} className={cls}>{t('Skills')}</button> },
      { key: 'assistants', render: (cls: string) => <button type="button" onClick={openTab('AI Assistants')} className={cls}>{t('Use from other AI assistants')}</button> },
    ] : []),
    { key: 'help', render: (cls: string) => <ExternalLink href={docs} className={cls} iconSize={11}>{t('Help')}</ExternalLink> },
  ]

  return (
    // The kit's row: from the left edge on a phone, where it sits above the docked composer -
    // nothing to tap is placed mid-screen there - and centered under the composer from `sm` up.
    // `tour-model` while a model is missing: the walkthrough's last stop on Desktop and Home Server
    // points here (tourSteps.ts). Both copies carry it, one per layout; the walkthrough takes the one drawn.
    <nav aria-label={t('Get started')} data-tour-id={guide || noModel ? 'tour-model' : undefined}>
      {/* SAID BEFORE IT IS FOUND OUT (the 2026-12-09 UX audit): with no model the composer looks ready
          and the links under it read as extras, so a new person typed a question first. One line over
          the links, aligned as they are (left on a phone and on the stage, centered under the composer). */}
      {(guide || noModel) && (
        <Caption className={cn('mb-2', !onStage && 'sm:text-center')}>
          {t('Proxyma needs an AI model to answer.')}
        </Caption>
      )}
      <KitChatStartLinks
        onStage={onStage}
        primary={action ? {
          label: action.label,
          icon: action.icon,
          render: (cls, body) => <button type="button" onClick={action.onClick} className={cls}>{body}</button>,
        } : undefined}
        links={links}
      />
      {guideOpen && <GeminiQuickStart onClose={() => setGuideOpen(false)} />}
    </nav>
  )
}
