/**
 * WHAT A FAILED TURN TELLS THE PERSON, read off the sentence the server sent (the 2026-12-09 UX audit).
 * Plain .ts with no JSX so `node --test` reaches it (turnFailure.test.ts); MessageBubble words each code.
 *
 * A turn that fails is drawn as the server's own text, and for a provider's refusal that text is the
 * HTTP client's: "401 Unauthorized from POST http://host/v1/chat/completions: <the provider's reason>".
 * A person who pasted a wrong key read a status code and an address, with "Try again" - which fails
 * the same way - as the only thing to press. On a fresh install with no AI model the first message
 * was answered "No model is configured for role CHAT - callers that can run without one must ask
 * isAvailable() first."
 *
 * So the page reads the kind of failure off the text and says it in the reader's words, keeps the
 * provider's own reason under it (never the address or the status line), and offers the one place
 * that fixes it. THE SERVER SHOULD SEND A CODE - this is the net under it, and it is conservative:
 * a text it does not recognize exactly is returned as null and drawn as it arrived.
 */

export type TurnFailureCode =
  | 'no-model'        // no chat model is set up
  | 'key-refused'     // 401 / 403
  | 'not-found'       // 404: the model or the address
  | 'rate-limited'    // 429 that outlasted the waiting
  | 'refused'         // 400 / 422 and the other 4xx
  | 'provider-error'  // 5xx
  | 'unreachable'     // nothing answers at the address
  | 'dropped'         // the connection closed before or during the answer

/** Where the fix is: the model's choice (Settings > Agents) or the provider's entry (Settings > AI Providers). */
export type TurnFailureFix = 'model' | 'providers'

export interface TurnFailure {
  code: TurnFailureCode
  /** The provider's own words, when it gave any worth reading; never an address, a status line or a body of JSON. */
  reason: string | null
  /** The Settings tab that fixes it, when one does. */
  fix: TurnFailureFix | null
  /** Whether asking again can help without changing anything. */
  retry: boolean
}

// Spring's WebClientResponseException: "<status> <reason phrase> from <METHOD> <url>" and, where the
// server read the body (Failures.describe), ": <what the provider said>".
const HTTP = /^(\d{3}) [A-Za-z][A-Za-z '-]* from (?:GET|POST|PUT|PATCH|DELETE) \S+?(?:: ([\s\S]+))?$/

const REASON_MAX = 300

function readable(reason: string | undefined): string | null {
  const text = (reason ?? '').trim()
  if (!text || text.length > REASON_MAX) return null
  // A body nobody rewrote - JSON, HTML - is diagnostics, not a sentence.
  if (/^[[{<]/.test(text)) return null
  return text
}

function byStatus(status: number): Pick<TurnFailure, 'code' | 'fix' | 'retry'> {
  if (status === 401 || status === 403) return { code: 'key-refused', fix: 'providers', retry: false }
  if (status === 404) return { code: 'not-found', fix: 'model', retry: false }
  if (status === 429) return { code: 'rate-limited', fix: null, retry: true }
  if (status >= 500) return { code: 'provider-error', fix: null, retry: true }
  return { code: 'refused', fix: null, retry: true }
}

export function turnFailure(text: string | null | undefined): TurnFailure | null {
  const message = (text ?? '').trim()
  if (!message) return null
  if (/^No model is configured for role [A-Z_]+\b/.test(message)) {
    return { code: 'no-model', reason: null, fix: 'model', retry: false }
  }
  const http = HTTP.exec(message)
  if (http) {
    const status = Number(http[1])
    if (status >= 400 && status <= 599) return { ...byStatus(status), reason: readable(http[2]) }
    return null
  }
  if (/^Connection refused\b/i.test(message)) return { code: 'unreachable', reason: null, fix: 'providers', retry: true }
  if (/^Connection prematurely closed (BEFORE|DURING) response\b/.test(message)) {
    return { code: 'dropped', reason: null, fix: null, retry: true }
  }
  return null
}

/**
 * Whether a turn the page watched end left the person's message with nothing under it: no answer,
 * no tool call, no error row, no notice. A provider that answers with an empty reply (a filtered
 * answer, a model that returned no content) ended the turn in silence - the question, then nothing.
 * Messages still queued for the next turn are not this turn's.
 */
export function endedWithoutAnswer(messages: readonly { role: string; queued?: boolean }[]): boolean {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].queued) continue
    return messages[i].role === 'user'
  }
  return false
}
