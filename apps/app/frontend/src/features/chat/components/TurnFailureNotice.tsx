import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button, Caption } from '@/components/ui/kit'
import { FEATURES } from '@/config/features'
import { GeminiQuickStart } from '@/features/settings/components/GeminiQuickStart'
import { providersApi } from '@/features/settings/services/providersApi'
import { offersGeminiQuickStart } from '@/features/settings/utils/geminiQuickStart'
import { keys } from '@/services/queryKeys'
import { useSettingsModalStore } from '@/store/settingsModalStore'
import { useTranslation, type Translate } from '@/i18n'
import { useCanReadAgentSettings } from '../hooks/useCanReadAgentSettings'
import type { TurnFailure, TurnFailureCode } from '../utils/turnFailure'

// A FAILED TURN IN THE READER'S WORDS (the 2026-12-09 UX audit; utils/turnFailure.ts reads the kind off
// the server's text and says why this is done on the page). The sentence, the provider's own reason
// under it, and - beside "Try again" - the one place that fixes it.

function sentence(code: TurnFailureCode, t: Translate): string {
  switch (code) {
    case 'no-model': return t('Proxyma cannot answer because no AI model is set up.')
    case 'key-refused': return t('The AI provider did not accept the API key.')
    case 'not-found': return t("The AI provider does not have this model, or the provider's address is wrong.")
    case 'rate-limited': return t('The AI provider is still limiting requests. Wait a moment, then try again.')
    case 'refused': return t('The AI provider refused the request.')
    case 'provider-error': return t('The AI provider had an internal problem. Try again in a moment.')
    case 'unreachable': return t('The AI provider could not be reached at the configured address.')
    case 'dropped': return t('The AI provider closed the connection before the answer was finished.')
  }
}

/** The failure said in the reader's words, with what the provider itself said under it. */
export function TurnFailureText({ failure }: { failure: TurnFailure }) {
  const { t } = useTranslation()
  return (
    <>
      <p className="whitespace-pre-wrap break-words">{sentence(failure.code, t)}</p>
      {failure.reason && (
        <Caption className="mt-1 break-words">{t('The provider said: {reason}', { reason: failure.reason })}</Caption>
      )}
    </>
  )
}

/**
 * The way to the fix, for whoever may make it (everyone on Desktop and Home Server, an administrator on
 * Enterprise Server - anyone else is told by the sentence and has nothing here to press). With no
 * provider at all on a single-user install, "Set up a model" is the free-Gemini guide the new chat
 * offers, which leads on to "Use another provider"; otherwise the Settings tab the fix is on.
 */
export function TurnFailureFix({ failure }: { failure: TurnFailure }) {
  const { t } = useTranslation()
  const canFix = useCanReadAgentSettings()
  const { data: providers, isSuccess: providersLoaded } = useQuery({
    queryKey: keys.providerInstances(),
    queryFn: providersApi.list,
    enabled: !FEATURES.auth && failure.code === 'no-model',
  })
  const [guideOpen, setGuideOpen] = useState(false)
  if (!canFix || !failure.fix) return null
  const guide = failure.code === 'no-model'
    && offersGeminiQuickStart({ multiUser: FEATURES.auth, providersLoaded, providerCount: providers?.length ?? 0 })
  const label = failure.code === 'no-model' ? t('Set up a model')
    : failure.fix === 'model' ? t('Choose another model')
    : t('Check the provider')
  const open = () => {
    if (guide) setGuideOpen(true)
    else useSettingsModalStore.getState().open(failure.fix === 'model' ? 'Agents' : 'AI Providers')
  }
  return (
    <>
      <Button variant="hyperlink" className="mt-2" onClick={open}>{label}</Button>
      {guideOpen && <GeminiQuickStart onClose={() => setGuideOpen(false)} />}
    </>
  )
}
