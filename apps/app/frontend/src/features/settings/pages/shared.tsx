import { createContext, useContext, type ComponentType, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ChevronRight } from 'lucide-react'
import {
  Caption, ExternalLink, Field, FieldSkeleton, List, ListRowSkeleton, SectionHeading, TEXT, cn, usePhone,
} from '@/components/ui/kit'
import { useSettings } from '../hooks/useSettings'
import { pendingValue, type SettingChange } from '../utils/settingsSave'

// Primitives shared by the settings pages, lifted out of SettingsModal so that per-edition page
// modules can use them without importing the modal itself. That import would be a runtime cycle:
// the modal imports the edition module (via the @settings-pages alias), so the edition module
// must not import the modal back.
//
// Only genuinely shared, self-contained pieces belong here. Anything that knows what a particular
// tab looks like belongs in that tab's own file.

/** One field to write; '' clears it. The shape of utils/settingsSave.ts, by the name the tabs know. */
export type PendingChange = SettingChange

// EVERY FIELD SAVES ITSELF, since 2026-11-02 (the maintainer's click-to-edit rule): the shared Save
// bar and the pending batch behind it went. The two props every tab is handed kept their names, so
// a tab nobody touched still compiles and still saves:
//
//   trackChange  SAVES that one field NOW - a select, a switch or a radio group, which have no
//                moment of leaving. A failure is said in a toast and the field shows the server's
//                value again.
//   pending      what is being saved and has not been answered yet, newest first. useResolved shows
//                it in place of what the server held, so a choice does not flick back while it saves.
//
// A text field saves when it is left (EditableText's commit, through useSaveSetting), and fields
// meaningless apart save as one when the person leaves the group (useSettingGroup).
export interface TabProps {
  trackChange: (prefix: string, field: string, value: string) => void
  pending: PendingChange[]
}

export interface SettingsSaver {
  /**
   * Writes these fields now, as one save: shown at once, reverted when the server refuses (with a
   * toast saying why). Resolves once the server has them, rejects when it did not take them.
   */
  save: (changes: PendingChange[]) => Promise<void>
  /** A system-configuration tab a server admin reads and only a super admin changes. */
  readOnly: boolean
  /** What is being saved - the tabs' `pending`, for a field that is not handed it. */
  pending: PendingChange[]
}

const SettingsSaveContext = createContext<SettingsSaver>({
  save: () => Promise.reject(new Error('No Settings window')),
  readOnly: true,
  pending: [],
})

/** Provided by the Settings window round the tab it shows. */
export const SettingsSaveProvider = SettingsSaveContext.Provider

/** The window's saver - see SettingsSaver. */
export function useSettingsSaver(): SettingsSaver {
  return useContext(SettingsSaveContext)
}

/** Saving one field on its own: the commit of an EditableText, a promise it shows settling. */
export function useSaveSetting(prefix: string, field: string): (value: string) => Promise<void> {
  const { save } = useSettingsSaver()
  return (value: string) => save([{ prefix, field, value }])
}

const TitleActionSlot = createContext<{ slot: HTMLElement | null; disabled: boolean }>({ slot: null, disabled: false })

/** Where the modal provides the title row's slot to the tab below it, with the read-only state:
 *  the slot is outside the tab's own <fieldset disabled>, so it carries one of its own. */
export const SettingsTitleSlot = TitleActionSlot

/** A tab's primary action, rendered on the Settings title row. Renders nothing until the slot exists. */
export function TitleAction({ children }: { children: ReactNode }) {
  const { slot, disabled } = useContext(TitleActionSlot)
  return slot
    ? createPortal(<fieldset disabled={disabled} className="contents">{children}</fieldset>, slot)
    : null
}

/**
 * A SIGNPOST: a section that is only its heading - a caption saying where something is, and the
 * one action that goes there ("Open Logs", "Replay walkthrough"). The kit `SettingsSection` keeps
 * its heading's bottom margin when it has no children, which left these with a gap under nothing;
 * this is the heading `flush`, in a section of its own so `.settings-sections` rules it off like
 * every other.
 *
 * `navigates`: the action is a link to another place ("Open Logs"). ON A PHONE it is then a row of its own under the
 * caption, with a chevron at its end (the mobile audit, 2026-11-16: a lone brand-ink link beside buttons read as one
 * more control, not as the way somewhere).
 */
export function SignpostSection({ title, caption, action, navigates = false }: {
  title: ReactNode
  caption: ReactNode
  action: ReactNode
  navigates?: boolean
}) {
  const phone = usePhone()
  if (phone && navigates) {
    return (
      <section data-settings-section="">
        <SectionHeading flush caption={caption}>{title}</SectionHeading>
        <div className="mt-2 flex items-center justify-between gap-3 min-h-tap border-t border-line/60">
          {action}
          <ChevronRight size={16} className="shrink-0 text-ink-caption" aria-hidden="true" />
        </div>
      </section>
    )
  }
  return (
    // A settings section with nothing under its heading: it stands as close to its neighbours as a switch-only one does.
    <section data-settings-section="">
      <SectionHeading flush caption={caption} action={action}>{title}</SectionHeading>
    </section>
  )
}

/**
 * A SIGNPOST AS A ROW OF A GROUP (the add-ons' grammar, SettingRows): its title, what it points at as the title's
 * tooltip, and the one action that goes there under it - "Open Logs", "Replay walkthrough". Where a signpost would be a
 * heading over nothing, it is this row inside the group it belongs to.
 *
 * `navigates`: the action is a link to another place. ON A PHONE it is then a row of its own with a chevron at its end,
 * as SignpostSection draws it.
 */
export function SignpostRow({ title, caption, action, navigates = false }: {
  title: ReactNode
  caption: ReactNode
  action: ReactNode
  navigates?: boolean
}) {
  const phone = usePhone()
  return (
    <Field label={title} hint={caption}>
      {phone && navigates ? (
        <div className="flex items-center justify-between gap-3 min-h-tap">
          {action}
          <ChevronRight size={16} className="shrink-0 text-ink-caption" aria-hidden="true" />
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">{action}</div>
      )}
    </Field>
  )
}

/** One link out of a LinkList: what it is for is the link's own tooltip; `note` is a fact that stays in sight. */
export interface SettingsLink {
  icon?: ComponentType<{ size?: number | string; className?: string }>
  title: ReactNode
  description?: string
  note?: ReactNode
  href: string
}

/**
 * Links out to documents, one a line - the kit LinkRow's mark and link, with what each is for as the link's tooltip rather
 * than a line under it (descriptions are tooltips, the add-ons' grammar). The title is the link; the row is not.
 */
export function LinkList({ links }: { links: SettingsLink[] }) {
  return (
    <ul className="space-y-2">
      {links.map((l, i) => {
        const Icon = l.icon
        return (
          <li key={i} className="flex items-start gap-3 min-w-0">
            {Icon && <span className="flex h-5 shrink-0 items-center"><Icon size={16} className="text-ink-caption" aria-hidden="true" /></span>}
            <div className="min-w-0">
              <ExternalLink href={l.href} title={l.description} className={cn(TEXT.label, 'mouse:hover:text-brand-legible')}>{l.title}</ExternalLink>
              {l.description && <span className="sr-only">{l.description}</span>}
              {l.note && <Caption className="mt-0.5">{l.note}</Caption>}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export function TabFieldsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-6">
      {Array.from({ length: count }, (_, i) => <FieldSkeleton key={i} />)}
    </div>
  )
}

/**
 * A LIST loading: the kit's `ListRowSkeleton` - a name over a caption - in the kit `List`, divided,
 * so every Settings list loads with bones shaped like the rows that arrive, never field-shaped ones
 * and never "Loading..." on its own.
 */
export function ListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <List>
      {Array.from({ length: count }, (_, i) => <ListRowSkeleton key={i} action={false} />)}
    </List>
  )
}

// The value a field should show right now: one being saved if there is one, otherwise what the
// server holds, otherwise the supplied fallback. `enabled` defers the underlying settings fetch
// for sections that are collapsed until opened.
export function useResolved(
  prefix: string, field: string, pending: PendingChange[], fallback?: string, enabled = true,
): string {
  const { data } = useSettings(prefix, enabled)
  const saving = pendingValue(pending, prefix, field)
  if (saving !== undefined) return saving
  const serverVal = data?.[field]
  if (serverVal != null && serverVal !== '') return String(serverVal)
  return fallback ?? ''
}
