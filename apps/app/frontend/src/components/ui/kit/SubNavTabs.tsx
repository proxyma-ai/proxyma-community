/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/SubNavTabs.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import { Lock } from 'lucide-react'
import type { GlyphComponent } from './BrandMark'
import { cn } from './cn'
import { moveIndex, type NavKey } from './listNav'
import { Tooltip } from './Tooltip'
import { Select } from './Select'
import { TRACK_ROOM, TrackCopy, TrackMore, useTrackFit } from './TrackMore'
import { usePhone } from './usePhone'

export interface SubNavTab<T extends string> {
  key: T
  label: string
  // OPTIONAL since 2026-09-30. A lucide icon, or a source's mark from markIcon() where the tabs are
  // things that have a real mark (source types, AI clients). Page sections - Overview, Users - pass
  // none: a generic line icon before every word is decoration, not information.
  icon?: GlyphComponent
  count?: number
  // Tier-gated: the tab stays in the bar, dimmed, with a lock glyph and `lockReason` as its
  // tooltip. It is NOT disabled - onChange still fires, and the caller decides what a click means
  // (the Connectors page opens the upgrade offer). Disabling it would kill the tooltip too, since
  // a disabled button fires no pointer events, leaving a greyed tab with no stated reason.
  locked?: boolean
  lockReason?: string
}

interface Props<T extends string> {
  tabs: readonly SubNavTab<T>[]
  active: T
  onChange: (key: T) => void
  /** Names the tab list for a screen reader - "Administration sections", say. */
  ariaLabel?: string
  /**
   * `compact` - 20px tabs with less padding (SegmentedControl's `sm`) - for a row inside a narrow panel (a
   * Constellations agent's seven tabs in a 32rem panel, maintainer's review 2026-10-29), so it fits rather than scrolls.
   */
  density?: 'regular' | 'compact'
}

/** How many tabs a phone keeps as a strip; more are a Select. */
const PHONE_TAB_LIMIT = 3

// Shared sub-page tab bar (Settings / Admin / Sources and both consoles use it, so the interaction
// cannot drift between them).
//
// SEGMENTEDCONTROL'S TRACK, since 2026-12-06 (the glass kit's; the maintainer, 2026-11-10: one design for every row
// of choices): an 8px track with the control's edge, 2px in, the current tab the brand's fill with white words, the
// rest secondary ink that brightens under the pointer. Words as written, no icons for page sections, a count as a
// plain caption. From 2026-10-29 it was a sunken well with the current tab a lifted pill (the maintainer's review:
// "this sub menu bar should be redesigned"); the underline below is what that replaced.
//
// UNDERLINED, SENTENCE-CASE TABS, from 2026-09-30 (app UI review, finding F2) - the landing site's
// tab shape (ShowcaseSection, GuardrailsSection): the words as written, the selected one in
// ink-primary over a brand rule, the rest in caption ink, one hairline under the row. It was a row
// of bordered, uppercase, icon-led pills from 2026-09-06, which was the loudest thing on every page
// it opened and the "pill row" that reads as generated.
//
// ONE ROW, NEVER WRAPPED: an underline on a second line looks like a typographic accident, which is
// what made the pill version wrap. What does not fit is under the track's More (TrackMore, since
// 2026-12-14) - it scrolled sideways before, with only a fade to say there was more.
//
// The baseline and the selection rule are both drawn INSIDE the row (pseudo-elements at bottom 0)
// rather than as a border with a -1px margin, because a scrolling region clips anything that
// hangs past its edge.
export function SubNavTabs<T extends string>({ tabs, active, onChange, ariaLabel, density = 'regular' }: Props<T>) {
  // ON A PHONE MORE THAN THREE TABS ARE ONE SELECT, the page's width (the mobile audit, 2026-11-16): a strip of six cut
  // its last words at the screen's edge with nothing but a fade to say there was more. Three fit and stay a strip.
  const phone = usePhone()
  const asSelect = phone && tabs.length > PHONE_TAB_LIMIT
  const { fit, room, copy } = useTrackFit(tabs.length, tabs.findIndex(t => t.key === active), { off: asSelect })
  // ONE TAB STOP FOR THE ROW, and the arrows walk it (since 2026-10-14; WAI-ARIA tabs, manual
  // activation): Left/Right move between the tabs, Home/End go to the ends, Enter or Space opens
  // the one focused. Opening on every arrow would load a page per keypress.
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, NavKey> = { ArrowRight: 'ArrowDown', ArrowLeft: 'ArrowUp', Home: 'Home', End: 'End' }
    const nav = keys[e.key]
    if (!nav) return
    const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'))
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const next = moveIndex(at, buttons.length, nav)
    if (next < 0) return
    e.preventDefault()
    buttons[next].focus()
  }
  if (asSelect) {
    return (
      <Select<T>
        value={active}
        onChange={onChange}
        ariaLabel={ariaLabel}
        className="w-full"
        options={tabs.map(t => ({
          value: t.key,
          label: t.count ? `${t.label} (${t.count})` : t.label,
          icon: t.icon ? <t.icon size={14} aria-hidden="true" /> : undefined,
        }))}
      />
    )
  }
  const item = cn('relative shrink-0 flex items-center gap-1.5 whitespace-nowrap font-medium rounded-sm text-xs', density === 'compact' ? 'h-5 touch:h-10 px-2' : 'h-6 touch:h-10 px-3')
  const ON = 'bg-brand-solid text-brand-on-solid'
  const OFF = 'text-ink-secondary mouse:hover:text-ink-primary'
  const words = (t: SubNavTab<T>, isActive: boolean) => {
    const Icon = t.icon
    return (
      <>
        {/* Quiet: the tab's own ink, at the rules' 14px for marks in tabs. */}
        {Icon && <Icon size={14} className={cn('shrink-0', t.locked && 'opacity-50')} aria-hidden="true" />}
        <span>{t.label}</span>
        {/* A locked tab shows the lock INSTEAD of a count. Its count is always zero - the
            plan does not allow the connector, so none can exist - and "0" beside a name
            reads as "you have none of these yet" rather than "this is not in your plan". */}
        {t.locked ? (
          <Lock size={12} className="shrink-0 text-ink-disabled" aria-hidden="true" />
        ) : !!t.count && (
          // A plain caption, not a chip: the number is a fact about the tab, not a control.
          <span className={cn('text-xs font-normal data-readout', isActive ? 'text-brand-on-solid' : 'text-ink-caption')}>{t.count}</span>
        )}
      </>
    )
  }
  const shown = tabs.slice(0, fit)
  const rest = tabs.slice(fit)
  return (
    <div ref={room} className={TRACK_ROOM}>
      <TrackCopy copyRef={copy} items={tabs.map(t => words(t, false))} itemClass={item} />
      {/* ONE SHAPE FOR EVERY TRACK OF TABS (the maintainer, 2026-10-30: corners differed between two
          bars of one kind): an 8px track, a 2px inset and 6px tabs, so the corners are concentric at
          either density - SegmentedControl's. */}
      <div className="inline-flex w-max max-w-full items-center gap-0.5 rounded-md border border-edge bg-surface-alt p-0.5 align-top">
        <div role="tablist" aria-label={ariaLabel} onKeyDown={onKeyDown} className="inline-flex items-center gap-0.5 empty:hidden">
          {shown.map(t => {
            const isActive = active === t.key
            const tab = (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                tabIndex={isActive || (!shown.some(x => x.key === active) && t === tabs[0]) ? 0 : -1}
                onClick={() => onChange(t.key)}
                className={cn(item, 'focus-ring transition-[background-color,color] duration-base ease-out', t.locked ? 'text-ink-disabled' : isActive ? ON : OFF)}
              >
                {words(t, isActive)}
              </button>
            )
            return t.locked && t.lockReason
              ? <Tooltip key={t.key} label={t.lockReason} side="bottom">{tab}</Tooltip>
              : tab
          })}
        </div>
        {rest.length > 0 && (
          <TrackMore
            choices={rest.map(t => ({
              key: t.key, label: t.label, icon: t.icon ? <t.icon size={14} aria-hidden="true" /> : undefined,
              trailing: t.locked ? 'lock' : t.count ? <span className="text-xs text-ink-caption data-readout">{t.count}</span> : undefined,
            }))}
            chosen={active} onChoose={key => onChange(key as T)}
            itemClass={cn(item, 'focus-ring transition-[background-color,color] duration-base ease-out')} onClass={ON} offClass={OFF}
          />
        )}
      </div>
    </div>
  )
}
