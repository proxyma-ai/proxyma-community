import { useQuery } from '@tanstack/react-query'
import { FEATURES } from '@/config/features'
import { useSettings } from '@/features/settings/hooks/useSettings'
import { providersApi } from '@/features/settings/services/providersApi'
import { keys } from '@/services/queryKeys'
import { useCanReadAgentSettings } from './useCanReadAgentSettings'
import { modelGap, type ModelGap } from '../utils/modelGap'

/**
 * What stands between a message and an answer, from the two answers the new chat's links already ask
 * for (ChatStartLinks): the chat settings and, on Desktop and Home Server, the provider list. The rule
 * is utils/modelGap.ts.
 */
export function useModelGap(): ModelGap {
  const canSetModel = useCanReadAgentSettings()
  const { data: chat } = useSettings('chat', canSetModel)
  const { data: providers, isSuccess: providersLoaded } = useQuery({
    queryKey: keys.providerInstances(),
    queryFn: providersApi.list,
    enabled: !FEATURES.auth,
  })
  return modelGap({
    canSetModel,
    multiUser: FEATURES.auth,
    chatLoaded: !!chat,
    model: chat?.model,
    providersLoaded,
    providerCount: providers?.length ?? 0,
  })
}
