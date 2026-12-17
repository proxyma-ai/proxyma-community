/**
 * WHAT STANDS BETWEEN A MESSAGE AND AN ANSWER before it is sent (the 2026-12-09 UX audit): no AI
 * provider at all, or a provider with no model chosen to answer. Plain .ts so `node --test` reaches it
 * (modelGap.test.ts).
 *
 * A fresh install opens on a composer that looks ready. The first thing a new person does is type a
 * question - and the turn failed with the server's own exception text, the quiet links that would
 * have set a model up gone from the page. The page knows there is no model before the message leaves,
 * so it holds the message in the composer and opens the way to a model instead.
 *
 * Only for a reader who can do something about it and may be told: everyone on Desktop and Home
 * Server, an administrator on Enterprise Server (`canSetModel`). Anyone else's message is sent, and
 * the server answers. Nothing is held while either answer is still loading - a gap is only ever
 * something the server said.
 */
export type ModelGap = 'provider' | 'model' | null

export interface ModelGapInput {
  /** The reader may read and set the agent's model (useCanReadAgentSettings). */
  canSetModel: boolean
  /** The build has accounts - Enterprise Server, whose provider list is an administrator's. */
  multiUser: boolean
  /** The chat settings have arrived, and the model they name. */
  chatLoaded: boolean
  model: unknown
  /** The provider list has arrived (asked on single-user installs only), and how many it holds. */
  providersLoaded: boolean
  providerCount: number
}

export function modelGap(o: ModelGapInput): ModelGap {
  if (!o.canSetModel) return null
  if (!o.multiUser && o.providersLoaded && o.providerCount === 0) return 'provider'
  if (o.chatLoaded && !String(o.model ?? '').trim()) return 'model'
  return null
}
