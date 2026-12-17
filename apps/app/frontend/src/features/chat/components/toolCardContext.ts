import { createContext, type ReactNode } from 'react'
import type { ToolCallInfo } from '../types/chat.types'

/**
 * A PAGE'S OWN CARD FOR A TOOL CALL (ChatPanel's `toolCard`): a panel beside a page can draw a call of one of its
 * module's tools as a card of its own - the Karaoke song assistant's proposals, with Apply and Dismiss - in the call's
 * place in the thread. A call it draws is taken out of its group's fold, so the card is never hidden behind "Show all
 * steps"; null leaves the call to the thread as any other.
 */
export type ToolCardRenderer = (call: ToolCallInfo) => ReactNode | null

export const ToolCardContext = createContext<ToolCardRenderer | null>(null)
