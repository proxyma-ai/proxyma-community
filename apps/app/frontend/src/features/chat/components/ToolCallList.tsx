import { useContext, useState } from 'react'
import { Presence, ToolCallGroup, cn } from '@/components/ui/kit'
import { ToolCallDetailModal } from './ToolCallDetailModal'
import { ToolCallRow } from './ToolCallRow'
import { AgentPanel } from './AgentPanel'
import { toolBlocks } from '../utils/toolBlocks'
import type { ToolCallInfo, PendingApproval, PendingEnableRequest } from '../types/chat.types'
import { useTranslation } from '@/i18n'
import { ToolCardContext } from './toolCardContext'

// What the agent did between two things it said, as BLOCKS in the order it worked: a group of its
// own tool calls, each agent it deployed, the next group of tool calls (toolBlocks.ts).
//
// The tool NAME and a dump of its argument values used to be what a row and the header said -
// "Search Indexed Sources - release notes 5 0.3". Both now read as a clause about what is
// happening ("Searching your sources - release notes", then "Searched 2 sources"), which is
// toolActivity's whole job; see that file for why it is separate from toolDisplayName.

interface Props {
  toolCalls: ToolCallInfo[]
  // One entry per write-capable tool call currently awaiting the user's Accept/Deny. While it waits
  // the card is drawn under its group's list, in the order of the calls; answered, the call is a
  // row in the list again, with which way it went beside it.
  pendingApprovals?: PendingApproval[]
  // One entry per write-capable tool call currently paused awaiting the user's Enable/Keep
  // Disabled decision (a gate ahead of pendingApprovals - see ToolEnablePrompt's docs). Matched
  // by callId the same way pendingApprovals is; mutually exclusive per call with pendingApprovals,
  // so both can be looked up unconditionally.
  pendingEnableRequests?: PendingEnableRequest[]
  conversationId?: string
}

export function ToolCallList({
  toolCalls, pendingApprovals = [], pendingEnableRequests = [], conversationId,
}: Props) {
  const [modalTool, setModalTool] = useState<ToolCallInfo | null>(null)

  if (!toolCalls.length) return null

  return (
    <>
      {/* No horizontal padding, matching the assistant message below it, which has none either
          since 2026-09-14 - the two must change together or the tool rows and the answer stop
          lining up. */}
      <div className="mb-2 space-y-2">
        {toolBlocks(toolCalls).map(block => block.kind === 'agent' ? (
          <AgentPanel
            key={block.call.callId}
            call={block.call}
            conversationId={conversationId}
            onOpenDetail={setModalTool}
          />
        ) : (
          <ToolGroup
            key={block.calls[0].callId}
            calls={block.calls}
            // The agent's own prompts. A workflow step's are drawn at the foot of the thread
            // (AgentPrompts).
            pendingApprovals={pendingApprovals.filter(a => block.calls.some(tc => tc.callId === a.callId))}
            pendingEnableRequests={pendingEnableRequests.filter(r => block.calls.some(tc => tc.callId === r.callId))}
            conversationId={conversationId}
            onOpenDetail={setModalTool}
          />
        ))}
      </div>
      {modalTool && (
        <ToolCallDetailModal
          toolName={modalTool.toolName}
          arguments={modalTool.arguments}
          result={modalTool.result}
          running={!modalTool.done}
          onClose={() => setModalTool(null)}
        />
      )}
    </>
  )
}

interface GroupProps {
  calls: ToolCallInfo[]
  pendingApprovals: PendingApproval[]
  pendingEnableRequests: PendingEnableRequest[]
  conversationId?: string
  onOpenDetail: (tc: ToolCallInfo) => void
}

// A run of the main agent's own tool calls: THE FIVE LATEST AS ROWS, and "Show more" above them for the
// rest (the maintainer, 2026-12-14: "Show max 5 latest tool calls + a 'Show more' on the top" - it
// replaced "always show all tool calls" of the day before). A call still running is always drawn (the
// kit's toolFold).
function ToolGroup({ calls, pendingApprovals, pendingEnableRequests, conversationId, onOpenDetail }: GroupProps) {
  const { t } = useTranslation()
  // A call the turn is waiting on the user for: its approval card, or its enable prompt. Those are
  // drawn UNDER the list, never inside it - a write the agent is blocked on is answered where the turn
  // waits. Once answered, the call goes back to its place in the list.
  const asking = (tc: ToolCallInfo) =>
    pendingApprovals.some(a => a.callId === tc.callId && !(a.decision && a.decisionSent))
    || pendingEnableRequests.some(r => r.callId === tc.callId)
  // A call the page draws as a card of its own (toolCardContext.ts): out of the list, in the call's order.
  const cardOf = useContext(ToolCardContext)
  const cards = calls.map(tc => (cardOf && !asking(tc) ? cardOf(tc) : null))
  const listed = calls.filter((tc, i) => !asking(tc) && !cards[i])
  const waiting = calls.filter(asking)
  const carded = calls.flatMap((tc, i) => (cards[i] ? [{ key: tc.callId, node: cards[i] }] : []))

  const row = (tc: ToolCallInfo) => (
    <ToolCallRow
      key={tc.callId}
      tc={tc}
      approval={pendingApprovals.find(a => a.callId === tc.callId)}
      enableRequest={pendingEnableRequests.find(r => r.callId === tc.callId)}
      conversationId={conversationId}
      onOpenDetail={() => onOpenDetail(tc)}
    />
  )

  return (
    // Flush with the thread, not indented (maintainer, 2026-10-02): an indent cost a phone a fifth
    // of its width. The group itself is the kit's ToolCallGroup, which the site's scenes draw too.
    <div>
      {listed.length > 0 && (
        <ToolCallGroup
          rows={listed.map(tc => ({ key: tc.callId, node: row(tc), running: !tc.done }))}
          words={{ more: hidden => t('Show {count} more', { count: hidden }), less: t('Show less') }}
        />
      )}
      {carded.length > 0 && (
        <div className={cn('space-y-2', listed.length > 0 && 'mt-2')}>
          {carded.map(c => <div key={c.key} className="animate-fade-in">{c.node}</div>)}
        </div>
      )}
      {/* Eases in and out as calls start and stop waiting on the reader. */}
      <Presence show={waiting.length > 0}>
        <div className={cn('space-y-1', listed.length > 0 && 'mt-1')}>
          {waiting.map(row)}
        </div>
      </Presence>
    </div>
  )
}
