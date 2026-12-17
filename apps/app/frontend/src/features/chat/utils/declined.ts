// Plain .ts with no imports, so `node --test` reaches it (declined.test.ts).
//
// THE PERSON'S OWN "NO" IS NOT A FAILURE (the 2026-12-09 UX audit). A write they denied and a question
// they skipped come back as failed results whose `error` is the sentence written FOR THE MODEL -
// "The user chose not to answer. Continue with your best judgment and say what you assumed." - and
// the row drew that in red beside a failure mark, as if something had broken. The two sentences are
// the server's own constants (ChatService.awaitApproval, resolveQuestion); matched whole, so anything
// else stays the failure it is.
const DENIED = 'User denied this write action.'
const SKIPPED = 'The user chose not to answer. Continue with your best judgment and say what you assumed.'

/** Whether the person declined this call themselves - denied the write, or skipped the question. */
export function declinedByPerson(result: string | null | undefined): 'denied' | 'skipped' | null {
  if (!result) return null
  try {
    const obj = JSON.parse(result)
    const error = obj && typeof obj.error === 'string' ? obj.error.trim() : ''
    return error === DENIED ? 'denied' : error === SKIPPED ? 'skipped' : null
  } catch {
    return null
  }
}
