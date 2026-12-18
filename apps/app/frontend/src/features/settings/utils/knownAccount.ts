/**
 * A CONNECTION THAT IS ITS ACCOUNT (2026-12-19, the maintainer, of a YouTube connection's Edit dialog: the name "should always
 * [be] the channel name, not editable", "Signed in as" is "not needed", and the sign-in buttons asked "Is these really necessary
 * here?"). Where the server has read who a connection signs in as (its identity - a YouTube channel), the connection is named
 * as that account and the name is not typed; and while its sign-in holds there is nothing to sign in to, so the dialog shows
 * no sign-in at all - only when it was never made, has lapsed or no longer covers what the connection allows. Plain .ts so
 * `node --test` reads it.
 */
export interface AccountShape {
  status: 'CONNECTED' | 'NEEDS_RECONNECT' | null
  identity?: { title: string | null } | null
}

/** The account's own name, where the server has read it; null otherwise. */
export function accountName(c: AccountShape | null | undefined): string | null {
  const title = c?.identity?.title?.trim()
  return title ? title : null
}

/** Whether the dialog offers a sign-in: always without a known account, else only when one is needed. */
export function signInOffered(c: AccountShape): boolean {
  return accountName(c) === null || c.status !== 'CONNECTED'
}
