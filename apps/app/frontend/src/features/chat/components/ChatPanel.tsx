import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ChatInstanceProvider, useChatInstance, useChatStore } from '../instance/ChatInstanceContext'
import { ChatWindow } from './ChatWindow'
import { ChatComposer } from './ChatComposer'
import { ChatHistoryModal } from './ChatHistoryModal'
import { useAgentTranscript } from './AgentTranscriptDialog'
import { AgentTranscriptContext } from './agentTranscriptContext'
import { ToolCardContext, type ToolCardRenderer } from './toolCardContext'
import { useChat } from '../hooks/useChat'
import { useAttachmentUploader } from '../hooks/useAttachmentUploader'
import { bindsBeforeSend, withPanelSkills } from '../utils/panelSend'
import { STALE_TURN_MS, agentIdleAction } from '../utils/chatStream'
import type { ChatAttachment } from '../types/chat.types'
import type { ConversationListSource } from '../services/chatApi'
import { useDraftState } from '@/store/composerDraftStore'
import { useToastStore } from '@/store/toastStore'
import { Caption, DropOverlay, FadeSwap, List, ListRow, Title, cn, useFileDrop, usePhone } from '@/components/ui/kit'
import { useTranslation } from '@/i18n'

export interface ChatPanelProps {
  /**
   * Which chat this panel is. One key is one chat - its thread, its stream, its draft - and it
   * outlives a remount of the panel (features/chat/instance). Keep it STABLE for what the panel is
   * about (`key-account:{accountId}`), never derived from the conversation id: binding a
   * conversation must not swap the chat it was started in.
   */
  instanceKey: string
  /**
   * Where this chat's conversations are held (the backend's ConversationSurface, e.g.
   * `key-account`): recorded from a conversation's first message and never changed, and what keeps
   * them out of the chat page's history and search. Read when the instance is first made.
   */
  surface?: string
  /**
   * The conversation to open and continue - one that exists, or an id the page minted and bound
   * itself before anything was sent (it opens empty; the first message creates it under this id).
   * Absent: the panel starts a new conversation on its first message, minting the id itself.
   */
  conversationId?: string
  /** Skills picked on EVERY message, beside any the user picks (the panel's own skill). By name. */
  skillMentions?: string[]
  /**
   * Called with the id of a conversation the PANEL starts (no `conversationId` prop), before its
   * first message is sent - awaited, so the page can bind it first (a POST of its own). Rejecting
   * keeps the message unsent, in the composer. Ids are minted by the client and the server uses a
   * named one as given (ChatController.chat), so this id is the conversation's.
   */
  onConversationCreated?: (conversationId: string) => void | Promise<void>
  /**
   * The composer's New conversation, shown once the thread has messages. The PAGE starts it: it
   * names the new conversation through `conversationId` (a key account mints an id and binds it
   * first), and the panel follows. Absent: no such button.
   */
  onNewConversation?: () => void
  /**
   * The composer's History: a dialog listing this panel's own conversations (`history`), and the one
   * picked is handed to the page, which names it through `conversationId` (a key account binds it
   * again first). Absent, or without `history`: no such button.
   */
  onOpenConversation?: (conversationId: string) => void
  /**
   * What the History dialog lists - the page's own record of its conversations (a key account's:
   * the ones bound to the account). Keep it stable between renders.
   */
  history?: ConversationListSource
  /**
   * A conversation deleted from the History dialog. The PAGE decides where the panel goes when it was
   * the one open (a key account opens the next most recent bound one, or a fresh one).
   */
  onConversationDeleted?: (conversationId: string) => void
  /**
   * Above the thread: the panel's title and its actions (collapse, close). A function is handed the
   * History dialog's opener, for a header that lists the conversations itself (an agent's Chat tab).
   */
  header?: ReactNode | ((openHistory: () => void) => ReactNode)
  /** What the empty panel says: a title, a sentence, and up to three prompts sent on a click. */
  emptyTitle: ReactNode
  emptyDescription?: ReactNode
  suggestions?: string[]
  placeholder?: string
  className?: string
  /**
   * Shows the conversations and lets nobody write in them: no composer (so no send, stop or new
   * conversation), no retry, no rewind, no prompts and no file drop. The thread still follows a turn
   * that runs, and History still lists and opens. A Constellations agent's own Chat tab - its team is
   * talked to through its lead (the maintainer, 2026-11-02).
   */
  readOnly?: boolean
  /** Draws the words of a teammate's message or reply under its line (ChatWindow's `mailText`). */
  mailText?: boolean
  /**
   * Draws what the person and the agent said and did, without its teammates' mail (ChatWindow's
   * `personOnly`) - a Constellations project's lead chat, whose teammates' work is read in the agent's panel.
   */
  personOnly?: boolean
  /** With `personOnly`: tools whose calls the thread does not draw (ChatWindow's `hiddenTools`). */
  hiddenTools?: readonly string[]
  /**
   * Changed by the page when it learns that words were written into the open conversation with no
   * turn behind them (a lead telling the person from a run): the conversation is read again in place.
   * `{ conversationId, at }`, so only the conversation it names is read, once per change.
   */
  refresh?: { conversationId: string; at: string } | null
  /**
   * Whether the open conversation's agent is at work, as a read the page makes of its own says (a
   * Constellations project's poll of its lead) - a backstop for a stream that missed something
   * (chatStream.ts's agentIdleAction): once the agent stops, a chat following no turn reads the
   * conversation in place, and one still showing a turn gone quiet loads it as the server has it.
   * Undefined: the page has no such read.
   */
  agentWorking?: boolean
  /**
   * A message the page sends for the reader from a box of its own outside the panel (a Constellations project's
   * "ask the lead" box over its sections): sent once, exactly as if typed in the composer - a conversation the panel
   * starts is bound first - and handed back through `onOutboxTaken` as it is taken, so the page clears it and a
   * remount cannot send it twice. One that could not be sent is put in the composer instead, never lost.
   */
  outbox?: { id: number; text: string } | null
  onOutboxTaken?: (id: number) => void
  /**
   * The page's own card for a call of its module's tools, drawn in the call's place in the thread (toolCardContext.ts) - the
   * Karaoke song assistant's proposals. Keep it stable between renders.
   */
  toolCard?: ToolCardRenderer
  /**
   * A message here is words and files, nothing else: the chat of a product of its own inside the app - a YouTube channel's
   * assistant (the maintainer, 2026-12-14: "don't show and don't allow to use anything not related to this add-on e.g.
   * skills, sources, connectors"). An attach button in the + menu's place, files pasted and dropped as anywhere, and "/"
   * and "@" are typed as they are; what an older draft had picked is not sent. The server takes no more either
   * (ChatModule.ownToolSetsOnly, takesFiles).
   */
  plainMessages?: boolean
}

/**
 * A COMPLETE CHAT IN A COLUMN beside a page - the key-account page's panel
 * (docs/architecture.html#building-block-view-enterprise-extension): the chat page's thread, prompts and composer, as an
 * independent chat instance, so the panel and the chat page never share state. Laid out for
 * 380-480px; the parent gives it its height.
 */
export function ChatPanel(props: ChatPanelProps) {
  return (
    <ChatInstanceProvider instanceKey={props.instanceKey} surface={props.surface}>
      <ToolCardContext.Provider value={props.toolCard ?? null}>
        <ChatPanelBody {...props} />
      </ToolCardContext.Provider>
    </ChatInstanceProvider>
  )
}

// Stable empties for the draft store: a fresh [] each render would read as a change to every
// effect that depends on it.
const NO_NAMES: string[] = []
const NO_ATTACHMENTS: ChatAttachment[] = []
const MAX_SUGGESTIONS = 3

function ChatPanelBody({
  instanceKey, conversationId, skillMentions, onConversationCreated, onNewConversation, onOpenConversation, history,
  onConversationDeleted, header, emptyTitle, emptyDescription, suggestions = NO_NAMES, placeholder, className, readOnly = false,
  mailText = false, personOnly = false, hiddenTools, refresh = null, agentWorking, outbox = null, onOutboxTaken,
  plainMessages = false,
}: ChatPanelProps) {
  const { t } = useTranslation()
  // A phone-length placeholder: the long one is cut on a phone (the mobile audit, 2026-11-16).
  const phone = usePhone()
  const [historyOpen, setHistoryOpen] = useState(false)
  // A deployed agent's transcript, read-only in a dialog - from its panel in the thread or the agents map.
  const transcript = useAgentTranscript()
  const {
    messages, streaming, toolCalls, loadingHistory, send, retry, canRetry, stop, rewind, condense,
    conversationId: openId, resumeConversation, refreshConversation, pendingApprovals, pendingEnableRequests,
    condensing, condenseTokensFreed, attachedToolCallCount, workflowRuns, ensureConversationId,
  } = useChat()

  // Words written into the open conversation with no turn (`refresh`): read once per change, and
  // once more when a turn or a load that held it off is over.
  const refreshKey = refresh ? `${refresh.conversationId}@${refresh.at}` : null
  const refreshed = useRef<string | null>(null)
  const refreshNow = useRef(refreshConversation)
  refreshNow.current = refreshConversation
  useEffect(() => {
    if (!refresh || !refreshKey || refreshed.current === refreshKey) return
    if (refresh.conversationId !== openId || streaming || loadingHistory) return
    refreshed.current = refreshKey
    void refreshNow.current(refresh.conversationId)
  }, [refresh, refreshKey, openId, streaming, loadingHistory])

  // The agent stopped working, as the page's own read says (`agentWorking`): what the stream may have
  // missed is read again - in place, or the whole conversation for a turn still shown and gone quiet.
  const lastEventAt = useChatStore(s => s.lastEventAt)
  const instance = useChatInstance()
  const wasWorking = useRef(agentWorking === true)
  const idleCalls = useRef({ refreshConversation, openId })
  idleCalls.current = { refreshConversation, openId }
  useEffect(() => {
    if (agentWorking === undefined) return
    const was = wasWorking.current
    wasWorking.current = agentWorking
    const decide = () => agentIdleAction({
      wasWorking: was, working: agentWorking, streaming, loading: loadingHistory,
      quietMs: Date.now() - lastEventAt,
    })
    const act = (action: ReturnType<typeof agentIdleAction>) => {
      const { openId: id, refreshConversation: refreshIt } = idleCalls.current
      if (!id) return
      if (action === 'refresh') void refreshIt(id)
      // As for events missed while a tab was hidden: the conversation whole, and what was typed meanwhile
      // that no turn took sent again.
      else if (action === 'reload') void instance.reload.current?.(id)
    }
    const action = decide()
    if (action !== 'later') {
      act(action)
      return
    }
    // Quiet for less than the limit yet: asked again once it is not, if nothing has changed by then.
    const timer = setTimeout(() => act(decide()), Math.max(0, STALE_TURN_MS - (Date.now() - lastEventAt)) + 50)
    return () => clearTimeout(timer)
  }, [agentWorking, streaming, loadingHistory, lastEventAt, instance])

  // The draft is the panel's own, kept while the user is elsewhere - as the chat page's is.
  const draftKey = `panel:${instanceKey}`
  const [text, setText] = useDraftState(draftKey, 'text', '')
  const [mentions, setMentions] = useDraftState<string[]>(draftKey, 'mentions', NO_NAMES)
  const [attachments, setAttachments] = useDraftState<ChatAttachment[]>(draftKey, 'attachments', NO_ATTACHMENTS)
  const [picked, setPicked] = useDraftState<string[]>(draftKey, 'skills', NO_NAMES)
  const uploader = useAttachmentUploader(attachments, setAttachments, ensureConversationId)

  // Opens the conversation the page names, once per id. Through a ref, as ChatPage does: the
  // callbacks useChat returns change identity every render. The conversation this chat already
  // shows is left alone - which is what a page binding the id the panel just started sees.
  const latest = useRef({ openId, resumeConversation })
  latest.current = { openId, resumeConversation }
  useEffect(() => {
    if (conversationId && conversationId !== latest.current.openId) latest.current.resumeConversation(conversationId)
  }, [conversationId])

  // The id already handed to onConversationCreated, so a retry after a failed send does not bind twice.
  const announced = useRef<string | null>(null)
  const binding = useRef(false)

  // Sends one message, binding a conversation the panel starts before its first message. True
  // when it was sent.
  const deliver = useCallback(async (
    msg: string, msgMentions?: string[], files?: string[], names?: string[], msgSkills?: string[],
  ): Promise<boolean> => {
    if (binding.current) return false
    if (!conversationId && onConversationCreated && messages.length === 0 && !streaming) {
      // An attachment may have minted the id already; this returns that one.
      const id = ensureConversationId()
      if (bindsBeforeSend({
        pageConversationId: conversationId, pageBinds: true, messageCount: messages.length, streaming,
        conversationId: id, announcedId: announced.current,
      })) {
        binding.current = true
        try {
          await onConversationCreated(id)
          announced.current = id
        } catch {
          useToastStore.getState().addToast(t('Could not start this conversation. Try again.'), 'danger')
          return false
        } finally {
          binding.current = false
        }
      }
    }
    send(msg, msgMentions, files, names, withPanelSkills(msgSkills, skillMentions))
    return true
  }, [conversationId, onConversationCreated, messages.length, streaming, ensureConversationId, send, skillMentions, t])

  const handleSend = () => {
    const msg = text.trim()
    if (!msg) return
    const done = attachments.filter(a => a.status === 'done').map(a => a.fileName!)
    void (plainMessages ? deliver(msg, NO_NAMES, done, done) : deliver(msg, mentions, done, done, picked)).then(sent => {
      if (!sent) return
      setText('')
      setMentions([])
      setAttachments([])
      setPicked([])
    })
  }

  // The page's message (`outbox`): taken once, through the same path as the composer's Send.
  const outboxCalls = useRef({ deliver, onOutboxTaken, setText })
  outboxCalls.current = { deliver, onOutboxTaken, setText }
  useEffect(() => {
    if (!outbox || readOnly) return
    const { deliver: sendIt, onOutboxTaken: taken, setText: keep } = outboxCalls.current
    taken?.(outbox.id)
    const msg = outbox.text
    void sendIt(msg).then(sent => { if (!sent) keep(msg) })
  }, [outbox, readOnly])

  const handleRewind = useCallback(async (messageId: number) => {
    const content = await rewind(messageId)
    if (content != null) setText(content)
  }, [rewind, setText])

  // A file dropped anywhere on the panel attaches to its composer - over the panel only, not the
  // page beside it.
  const drop = useFileDrop({
    onDrop: data => { if (data.files.length > 0) uploader.handleFiles(data.files) },
  })

  const empty = messages.length === 0 && !loadingHistory && !streaming
  // The composer's readouts (the agents, the context window) ask the server about the conversation.
  // One the panel minted has no row until its first turn is under way, so they wait for that turn's
  // first answer or tool call - a loaded conversation has its answers already. (On the chat page the
  // id usually arrives with the server's reply to the first message, so this rarely comes up there.)
  const serverKnows = !!openId && (toolCalls.length > 0 || messages.some(m => m.role === 'assistant'))

  return (
    // No plane of its own: the thread is on the glass sheet it sits in (or the panel's, `className`).
    <AgentTranscriptContext.Provider value={transcript.open}>
    <div className={cn('relative flex flex-col h-full min-h-0 min-w-0', className)} {...(readOnly ? {} : drop.handlers)}>
      <DropOverlay active={!readOnly && drop.active} label={t('Drop files to attach')} portal={false} />
      {header && (
        <div className="shrink-0 px-3 py-2 border-b border-line/45 animate-fade-in">
          {typeof header === 'function' ? header(() => setHistoryOpen(true)) : header}
        </div>
      )}
      {/* The empty state and the thread swap by a fade (FadeSwap) as the first message goes. */}
      <FadeSwap swapKey={empty} className="flex-1 min-h-0 flex flex-col">
      {empty ? (
        <div className="flex-1 min-h-0 overflow-y-auto px-3 py-6">
          <Title>{emptyTitle}</Title>
          {emptyDescription && <Caption className="mt-1">{emptyDescription}</Caption>}
          {!readOnly && suggestions.length > 0 && (
            <List className="mt-4" ariaLabel={t('Suggested prompts')}>
              {suggestions.slice(0, MAX_SUGGESTIONS).map(prompt => (
                <ListRow key={prompt} title={prompt} chevron onClick={() => { void deliver(prompt) }} />
              ))}
            </List>
          )}
        </div>
      ) : (
        <ChatWindow
          compact
          messages={messages}
          streaming={streaming}
          toolCalls={toolCalls}
          loading={loadingHistory}
          onRetry={canRetry && !readOnly ? retry : undefined}
          conversationId={openId}
          pendingApprovals={pendingApprovals}
          pendingEnableRequests={pendingEnableRequests}
          condensing={condensing}
          onRewind={readOnly ? undefined : handleRewind}
          attachedToolCallCount={attachedToolCallCount}
          workflowRuns={workflowRuns}
          mailText={mailText}
          personOnly={personOnly}
          hiddenTools={hiddenTools}
          onAnswerTold={readOnly ? undefined : async text => { await deliver(text) }}
        />
      )}
      </FadeSwap>
      {!readOnly && <div className="shrink-0 px-3 pt-2 pb-3">
        <ChatComposer
          value={text}
          onChange={setText}
          onSend={handleSend}
          onStop={stop}
          streaming={streaming}
          placeholder={placeholder ?? (phone || plainMessages ? t('Ask anything') : t('Type @ to mention a source or / to use a skill'))}
          plainMessages={plainMessages}
          mentions={plainMessages ? NO_NAMES : mentions}
          onMentionsChange={setMentions}
          attachments={attachments}
          onFiles={uploader.handleFiles}
          onRemoveAttachment={uploader.removeAttachment}
          skillMentions={plainMessages ? NO_NAMES : picked}
          onSkillMentionsChange={setPicked}
          conversationId={serverKnows ? openId : undefined}
          condensing={condensing}
          condenseTokensFreed={condenseTokensFreed}
          onCondense={condense}
          hasMessages={messages.length > 0}
          onNewConversation={onNewConversation}
          onHistoryClick={onOpenConversation && history ? () => setHistoryOpen(true) : undefined}
        />
      </div>}
      {/* Inside the instance's provider, so the list's working dot for the open conversation is
          this chat's. Picking the one already open only closes the dialog. */}
      {historyOpen && onOpenConversation && history && (
        <ChatHistoryModal
          activeId={openId}
          source={history}
          onDeleted={onConversationDeleted}
          onSelect={id => {
            setHistoryOpen(false)
            if (id !== openId) onOpenConversation(id)
          }}
          onClose={() => setHistoryOpen(false)}
        />
      )}
      {transcript.dialog}
    </div>
    </AgentTranscriptContext.Provider>
  )
}
