import type { Connection } from '../services/connectionsApi'

// - The account a connection signs in as, in words -
//
// EVERY CONNECTION'S ROW IN ONE SHAPE (the maintainer, 2026-12-09: "The youtube avatar is too big compare to the other
// connector's icon. I think we just need to use the youtube icon there, same size with the other connector icons. Also,
// the subtitles of the connectors should also be consistent between connectors"): the service's mark, the connection's
// name with its service, then what it reaches - an address, or the account it signs in as - and how it signs in with what
// the agent may do. A YouTube connection's account is its channel, named with its handle, as the server read them after
// the sign-in and each Test (ConnectorConnectionView.identity); for every other service it is the name the service gave.

const text = (v: string | null | undefined): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null)

/** The account a signed-in connection is ("Cam Am Tieu Dao (@camamtieudao)", "teacher@example.org"); null when unknown. */
export function connectionAccountName(connection: Connection): string | null {
  const who = connection.protocol === 'YOUTUBE' ? connection.identity ?? null : null
  const name = text(who?.title) ?? text(connection.accountLabel)
  const handle = text(who?.handle)
  if (name && handle && name !== handle) return `${name} (${handle})`
  return name ?? handle
}
