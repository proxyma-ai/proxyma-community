import { ArrowUpRight, LogOut, Pause, Play, Square } from 'lucide-react'
import type { ActionMenuGroups } from '@/components/ui/kit'
import type { Translate } from '@/i18n'
import type { AgentAction } from '../hooks/useAgentTree'

/**
 * A DEPLOYED AGENT'S MENU - its panel in the thread and its row in the agents map, right-clicked or through their "..."
 * (the maintainer, 2026-12-04: "We should try to use it as much as possible to simplify the UI"): pause, resume or
 * dismiss it, and Stop last, apart, as the one that ends its work. `onOpen` is the thread panel's alone: its title opens
 * the call's details, where the map's name opens the transcript itself.
 */
export function agentMenuGroups(t: Translate, { controls, held, onOpen, onControl }: {
  controls: { pause: boolean; resume: boolean; stop: boolean; dismiss: boolean } | null
  held: boolean
  onOpen?: () => void
  onControl: (action: AgentAction) => void
}): ActionMenuGroups {
  return [
    [onOpen && { label: t("Open the agent's transcript"), icon: <ArrowUpRight size={16} aria-hidden="true" />, onSelect: onOpen }],
    [
      controls?.pause && { label: t('Pause this agent'), icon: <Pause size={16} aria-hidden="true" />, disabled: held && t('The previous action is still running.'), onSelect: () => onControl('pause') },
      controls?.resume && { label: t('Resume this agent'), icon: <Play size={16} aria-hidden="true" />, disabled: held && t('The previous action is still running.'), onSelect: () => onControl('resume') },
      controls?.dismiss && { label: t('Dismiss this agent'), icon: <LogOut size={16} aria-hidden="true" />, disabled: held && t('The previous action is still running.'), onSelect: () => onControl('dismiss') },
    ],
    [controls?.stop && { label: t('Stop this agent'), icon: <Square size={16} aria-hidden="true" />, danger: true, disabled: held && t('The previous action is still running.'), onSelect: () => onControl('stop') }],
  ]
}
