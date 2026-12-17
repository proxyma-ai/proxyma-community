// Implements [PROXYMA-AD 013].
import type { ChatMessage, ChatSource, ToolCallInfo } from '../types/chat.types'
import { drawsBubble } from './guardrailNotes.ts'

// WHERE AN ANSWER'S FACTS WERE FOUND (the maintainer, 2026-12-09, deciding the UX audit's question "an answer from your
// files shows no source": "yes" to a "Found in" list under the answer). The turn's own searches of the person's sources
// say it: each `searchIndexedSources` result names its document (`source` - the page's address, or a file's bare name),
// the source it was indexed in (`sourceId`, `sourceName`), its type and its match. Read from the stored tool results, so
// it is the same live and after a reload, and asks the server for nothing.
//
// It lists what the searches FOUND, not what the model used - hence "Found in", never "Sources used".
//
// Plain .ts, so `node --test` reaches it - foundIn.test.ts.

/** One document found, the best match of each once, best first; at most this many. */
export const FOUND_IN_LIMIT = 8

/** The documents a set of tool calls' searches found. */
export function foundIn(calls: readonly ToolCallInfo[]): ChatSource[] {
  const best = new Map<string, ChatSource>()
  for (const tc of calls) {
    if (!tc.done || tc.toolName !== 'searchIndexedSources' || !tc.result) continue
    let parsed: unknown
    try {
      parsed = JSON.parse(tc.result)
    } catch {
      continue
    }
    const rows = parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).results)
      ? (parsed as { results: unknown[] }).results : []
    for (const row of rows) {
      if (!row || typeof row !== 'object') continue
      const r = row as Record<string, unknown>
      const source = typeof r.source === 'string' ? r.source.trim() : ''
      if (!source) continue
      // A document is its item within the source it was indexed in: two sources' `ticket:1` are two.
      const key = `${typeof r.sourceId === 'string' ? r.sourceId : ''}\u0000${source}`
      const score = typeof r.score === 'number' && Number.isFinite(r.score) ? Math.max(0, Math.min(1, r.score)) : 0
      const type = typeof r.type === 'string' && r.type ? r.type : 'files'
      const was = best.get(key)
      if (!was || score > was.score) best.set(key, { source, score, type })
    }
  }
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, FOUND_IN_LIMIT)
}

/**
 * Which answer carries a turn's "Found in": message index to the documents. Once a turn, on its last message that draws a
 * bubble, and only once the turn has ended - as the withheld-source note (guardrailNotes.withheldByAnswer).
 */
export function foundInByAnswer(messages: readonly ChatMessage[], settled: number, streaming: boolean): Map<number, ChatSource[]> {
  const out = new Map<number, ChatSource[]>()
  const flush = (from: number, to: number) => {
    const found = foundIn(messages.slice(from, to).flatMap(m => (m.role === 'assistant' && m.toolCalls) || []))
    if (found.length === 0) return
    for (let i = to - 1; i >= from; i--) {
      // An error or a withheld answer is no answer to cite under.
      if (drawsBubble(messages[i]) && !messages[i].error && !messages[i].guardrail) {
        out.set(i, found)
        return
      }
    }
  }
  let start = 0
  for (let i = 0; i < settled; i++) {
    if (messages[i].role !== 'user') continue
    flush(start, i)
    start = i + 1
  }
  if (!streaming) flush(start, settled)
  return out
}

/** Whether two lists say the same - so a bubble re-renders when, and only when, its list changes. */
export function sameFound(a: readonly ChatSource[] | undefined, b: readonly ChatSource[] | undefined): boolean {
  if (a === b) return true
  if (!a || !b || a.length !== b.length) return false
  return a.every((x, i) => x.source === b[i].source && x.score === b[i].score && x.type === b[i].type)
}
