/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/List.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import { createContext, useContext, type ComponentType, ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { Button } from './Button'
import { ExternalLink } from './ExternalLink'
import { cn } from './cn'
import { FieldFrameContext } from './fieldFrame'
import { TEXT } from './typeScale'
import { ToggleSwitch } from './ToggleSwitch'
import { Tooltip } from './Tooltip'

/**
 * THE LIST: items separated by a hairline (`divide-line/30`), nothing round the outside. Every tab,
 * dialog and page that lists things uses it - the Settings `SETTINGS_LIST` constant was retyped in
 * four places and drawn at three opacities.
 */
export function List({ children, className, as: As = 'div', ariaLabel }: {
  children: ReactNode
  className?: string
  as?: 'div' | 'ul'
  ariaLabel?: string
}) {
  return <As aria-label={ariaLabel} className={cn('divide-y divide-line/30', className)}>{children}</As>
}

/**
 * THE LIST ROW: a title and a caption on the left, the row's action on the right.
 *
 * TOP-ALIGNED (maintainer, 2026-10-01): the action and the leading mark sit on the TITLE's line,
 * not halfway down a two-line caption; the text column is `flex-1 min-w-0`, so a caption runs the
 * full width left of the action however many lines it takes. `gap-3 py-3`.
 *
 * A row that OPENS something is a `<button>` (`onClick`) - the history list's rows were a `div`
 * with a click handler, which a keyboard could not reach - with colour-only hover and, with
 * `chevron`, the affordance of a row that opens a dialog. `selected` is the row you are on: the
 * NEUTRAL selected fill and the primary ink at medium weight (`SELECTED_ROW`, since 2026-10-28 -
 * it was a teal-tinted fill, which in Dark failed contrast under a caption), and no bar on an edge.
 * `meta` sits beside the title (badges, chips); `trailing` beside the action (a readout).
 *
 * A row that opens AND has its own action (a skill with Delete, a conversation with pin and
 * delete) cannot be one button - a button inside a button is invalid and the inner one is
 * unreachable. Its text becomes the button and the action sits beside it, while the whole row
 * still takes the hover fill, so it reads as one row.
 */
/**
 * A SELECTED ROW: the neutral selected fill (surface-alt) and the primary ink at medium weight. For a row of any list
 * that is not a `ListRow` (a table row, a picker's line). NO BAR ON AN EDGE (the maintainer's standing rule: never a
 * colored strip down one side of a row to mark it - a fill, a weight or an ink instead); it had a 2px brand bar at its
 * left edge until 2026-11-18.
 */
export const SELECTED_ROW = 'bg-surface-alt text-ink-primary font-medium'

/**
 * WHERE A ROW'S CONTROL STANDS: on its title's line (`title`, the kit's default) or centered on the title and the lines
 * under it together (`words`). A window whose rows are settings - a name, what it does, and the switch or button that
 * changes it - sets `words` once round its content (2026-12-02, the maintainer, after a channel's Settings: "make the
 * 1024 settings rows align the same way" - the Settings window put a switch on its title's line, a 36px button across
 * both lines, and "Reset everything" at the top of three). `ListRow` and `SwitchRow` read it; an `align` passed to one
 * row still wins.
 */
export type RowAlign = 'title' | 'words'
const RowAlignContext = createContext<RowAlign>('title')
export function RowAlignProvider({ align, children }: { align: RowAlign; children: ReactNode }) {
  return <RowAlignContext.Provider value={align}>{children}</RowAlignContext.Provider>
}
/** The row alignment in force here - for a row the kit does not draw that should stand as its neighbours do. */
export function useRowAlign(align?: RowAlign): RowAlign {
  const inherited = useContext(RowAlignContext)
  return align ?? inherited
}

export function ListRow({ title, caption, meta, leading, action, trailing, onClick, selected, chevron, disabled, titleClamp, inset, align, className, ariaLabel }: {
  title?: ReactNode
  caption?: ReactNode
  meta?: ReactNode
  leading?: ReactNode
  action?: ReactNode
  trailing?: ReactNode
  onClick?: () => void
  selected?: boolean
  chevron?: boolean
  disabled?: boolean
  /** Cut the title at one or two lines (a conversation's first message) instead of wrapping it all. */
  titleClamp?: 1 | 2
  /**
   * The row's hover and selection drawn INSIDE the list's edges rather than bleeding 8px past them
   * - for a list that is itself the full width of a dialog (the conversation history, `px-5`).
   */
  inset?: boolean
  /** Where the action stands - see `RowAlignProvider`; unset, the provider's, else on the title's line. */
  align?: RowAlign
  className?: string
  ariaLabel?: string
}) {
  // AN ITEM'S ROW STANDS ON ITS TITLE (the maintainer, 2026-12-09, of a connection's picture and its buttons, both centered
  // on three lines of words: "Top align these with the title. Do the same for other connectors and similar UI
  // components"): a row led by a picture or a mark - a connection, a provider, an add-on, a source - puts that picture and
  // its actions on the title's line, whatever the window's `words` says. A setting's row (a name, what it does, its
  // switch - no picture) keeps its control centered on its words (2026-12-02).
  const words = useRowAlign(align) === 'words' && !leading
  const text = (
    // At least 12rem for the words: a row whose action does not fit beside them puts it UNDER them, at the left (2026-11-16,
    // the mobile pass - "Reset everything" beside its sentence left the sentence three words a line on a phone). Icon
    // actions are narrow and stay beside.
    <div className="flex-1 min-w-[min(12rem,100%)] flex items-start gap-3">
      {/* A row's title and caption are text in a list, never a field's box (fieldFrame.ts). */}
      <FieldFrameContext.Provider value={false}>
      {/* ON THE TITLE'S LINE (2026-12-09, above): a mark as tall as a line centered on it, a picture taller than one with its
          top at the title's top. It was centered on the title and the lines under it (2026-11-17). */}
      {leading && <div className="shrink-0 min-h-5 self-start flex items-center">{leading}</div>}
      <div className="flex-1 min-w-0">
        {(title || meta) && (
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            {title && <span className={cn(TEXT.label, 'min-w-0 break-words', titleClamp === 1 && 'truncate', titleClamp === 2 && 'line-clamp-2')}>{title}</span>}
            {meta}
          </div>
        )}
        {/* 4px under the title, the kit's description rule - 2px left a badge's foot on the line under it (the License row). */}
        {caption && <div className={cn(TEXT.caption, title && 'mt-1')}>{caption}</div>}
      </div>
      </FieldFrameContext.Provider>
    </div>
  )
  // ON A PHONE A WORDED ACTION GOES UNDER THE WORDS (the maintainer, 2026-11-17, the License tab: "Make vertical layout") -
  // "Change license key", "Release": a button or link with words of its own, at the left, under the words' own edge. An
  // icon action (named by its aria-label) and a chevron stay beside, as the Skills list draws them.
  const right = (trailing || action || chevron) && (
    <div className={cn('shrink-0 min-h-5 flex items-center gap-2',
      '[@media(max-width:639px)]:[&:has(:is(button,a):not([aria-label]))]:basis-full',
      leading && '[@media(max-width:639px)]:[&:has(:is(button,a):not([aria-label]))]:pl-7')}>
      {trailing}
      {action}
      {chevron && <ChevronRight size={16} className="text-ink-caption" aria-hidden="true" />}
    </div>
  )
  const base = cn('flex flex-wrap justify-between gap-3 py-3', words ? 'items-center' : 'items-start', className)

  if (onClick && action) {
    return (
      <div className={cn(
        base,
        'group rounded-md transition-colors', inset ? 'px-2' : '-mx-2 px-2',
        selected ? SELECTED_ROW : 'mouse:hover:bg-ink-caption/5 focus-within:bg-ink-caption/5',
        disabled && 'opacity-50',
      )}>
        <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-current={selected || undefined}
          className="flex-1 min-w-0 flex text-left focus-ring rounded-sm"
        >
          {text}
        </button>
        {right}
      </div>
    )
  }
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-current={selected || undefined}
        className={cn(
          base,
          // Not inset, the row bleeds 8px past the list on BOTH sides: `w-full` with `-mx-2` only moved
          // it left, so its chevron sat 16px short of the right edge every other row ends on.
          'text-left transition-colors focus-ring rounded-md disabled:opacity-50', inset ? 'w-full px-2' : 'w-[calc(100%+1rem)] -mx-2 px-2',
          selected ? SELECTED_ROW : 'mouse:hover:bg-ink-caption/5',
        )}
      >
        {text}
        {right}
      </button>
    )
  }
  return <div className={cn(base, selected && SELECTED_ROW, disabled && 'opacity-50')}>{text}{right}</div>
}

/**
 * A row whose action is a switch - on the title's line, the `ListRow` geometry, its caption directly
 * under the title at 4px (the field rule of 2026-10-29: a setting's description sits under its
 * name, a step apart, never under the control). `size="sm"` is the
 * inline one over a list ("Show shared sources from other users"): caption-sized words, the small
 * switch, no row padding.
 *
 * `align="words"`: the switch centered on the title and its caption together, as a button beside the
 * same two lines stands (a 36px button spans both) - for a card whose rows mix switches and buttons
 * (2026-12-02, the maintainer: a channel's Approvals card, "make the switches and buttons align the
 * same way").
 *
 * THE SWITCH IS ALWAYS AT THE ROW'S FAR RIGHT (the maintainer, 2026-12-11: "Never put the toggle button on the left, it must
 * be always far right") - a `placement="start"` tried that day for an add-on's Settings was taken out again.
 */
export function SwitchRow({ title, caption, checked, onChange, disabled, disabledReason, footnote, size = 'md', align: asked, className, id }: {
  title: ReactNode
  caption?: ReactNode
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
  /** WHY it cannot be switched now, translated: said under its caption while it is disabled. */
  disabledReason?: ReactNode
  /** Under the caption: a lock notice, a link, a status. */
  footnote?: ReactNode
  size?: 'md' | 'sm'
  /** Where the switch stands: on the title's line, or centered on the title and caption. Unset, `RowAlignProvider`'s. */
  align?: RowAlign
  className?: string
  id?: string
}) {
  const align = useRowAlign(asked)
  if (size === 'sm') {
    return (
      // The kit's ONE switch size and UI-size words (the maintainer, 2026-10-30: the small switch was
      // "too small, not following the UI kit"); only the row's frame is inline.
      // Its words beside the track of two, not a <label> round it: a click on the words would choose the track's first choice.
      <span className={cn('inline-flex items-center gap-2 text-sm text-ink-secondary select-none animate-fade-in', disabled && 'opacity-50', className)}>
        <ToggleSwitch id={id} checked={checked} onChange={onChange} disabled={disabled} ariaLabel={typeof title === 'string' ? title : undefined} />
        <span>{title}</span>
      </span>
    )
  }
  return (
    // Fades in where it mounts - usually in place of a SwitchRowSkeleton.
    <div className={cn('py-3 animate-fade-in', className)}>
      <div className={cn('flex justify-between gap-3', align === 'words' ? 'items-center' : 'items-start')}>
        <div className="flex-1 min-w-0">
          {/* What it turns on, its title's tooltip (Described, 2026-12-11), never a line under it; why it cannot be switched
              now stays in sight. */}
          <label htmlFor={id} className={cn(TEXT.label, 'block')}>{caption ? <Tooltip label={caption}><span>{title}</span></Tooltip> : title}</label>
          {caption && <span className="sr-only">{caption}</span>}
          {disabled && disabledReason != null && <div className={cn(TEXT.caption, 'mt-1 max-w-[60ch]')}>{disabledReason}</div>}
        </div>
        <ToggleSwitch id={id} checked={checked} onChange={onChange} disabled={disabled} ariaLabel={typeof title === 'string' ? title : undefined} />
      </div>
      {footnote && <div className="mt-2">{footnote}</div>}
    </div>
  )
}

/**
 * A row's action cluster, `gap-2`, with the destructive one LAST and set apart (`ml-2`) - a text
 * `danger-quiet` button on a row that carries a name, by the Settings rule. Icon actions belong
 * only to dense sub-lists (a price list, a header list, a step list).
 *
 * `icons` is that sub-list's cluster (0.28.0 feedback: the price list's actions floated with odd
 * gaps): 24px `iconButton('sm')` targets one even `gap-1` apart, the destructive one included -
 * a glyph is set apart by its danger hover, not by a wider gap - and pulled up by the 2px the 24px
 * target is taller than the row's 20px title line, so the icons sit ON that line rather than
 * pushing the row taller under it.
 */
const PAIR_ON_PHONE = '[@media(max-width:639px)]:grid [@media(max-width:639px)]:grid-cols-2 [@media(max-width:639px)]:w-full [@media(max-width:639px)]:gap-2 [@media(max-width:639px)]:[&>*]:w-full [@media(max-width:639px)]:[&>*]:!ml-0 [@media(max-width:639px)]:[&_button]:w-full [@media(max-width:639px)]:[&_button]:min-h-tap [@media(max-width:639px)]:[&_button]:justify-center [@media(max-width:639px)]:[&_button]:border [@media(max-width:639px)]:[&_button.border-none]:[border-style:solid] [@media(max-width:639px)]:[&_button.border-none]:border-line [@media(max-width:639px)]:[&_button]:rounded-md'

export function RowActions({ children, destructive, icons, pairOnPhone, className }: {
  children?: ReactNode
  destructive?: ReactNode
  icons?: boolean
  /**
   * A DECISION PAIR (Approve and Deny) on a phone: two equal halves of the row, 44px tall, the destructive one a box
   * the same size as its partner with its danger words (the maintainer, 2026-11-17: "Deny button should have the same
   * size as the Approve button"). Wider, the row as always - Deny a quiet word set apart.
   */
  pairOnPhone?: boolean
  className?: string
}) {
  return (
    <div className={cn('flex items-center', icons ? 'gap-1 -my-0.5 touch:-my-3' : 'gap-2', pairOnPhone && PAIR_ON_PHONE, className)}>
      {children}
      {destructive && <span className={cn('inline-flex', !icons && 'ml-2')}>{destructive}</span>}
    </div>
  )
}

/**
 * Actions that show while the pointer or keyboard focus is on their row - and ALWAYS on a touch
 * screen (`touch:`), where there is no hover. The history list's pin and delete had no fallback
 * and could not be reached on a phone at all. Needs a `group` on the row.
 */
export function HoverActions({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn(
      'flex items-center gap-1 transition-opacity',
      'mouse:opacity-0 mouse:group-hover:opacity-100 mouse:group-focus-within:opacity-100',
      className,
    )}>
      {children}
    </div>
  )
}

/**
 * Cancel and a red Confirm in place of a destructive action - for a row that confirms where it
 * stands rather than in a dialog (a conversation in the history, a license being released).
 */
export function InlineConfirm({ cancelLabel, confirmLabel, pendingLabel, pending, onCancel, onConfirm, className }: {
  cancelLabel: string
  confirmLabel: string
  pendingLabel?: string
  pending?: boolean
  onCancel: () => void
  onConfirm: () => void
  className?: string
}) {
  return (
    <div className={cn('flex items-center gap-3 animate-fade-in', className)}>
      <Button variant="quiet" onClick={onCancel} disabled={pending}>{cancelLabel}</Button>
      <Button variant="danger-quiet" onClick={onConfirm} disabled={pending} data-autofocus>{pending && pendingLabel ? pendingLabel : confirmLabel}</Button>
    </div>
  )
}

/** An outbound document: a glyph, the linked title, a one-line description - About's privacy rows. */
export function LinkRow({ icon: Icon, title, description, href }: {
  icon?: ComponentType<{ size?: number | string; className?: string }>
  title: ReactNode
  description?: ReactNode
  href: string
}) {
  return (
    <div className="flex items-center gap-3 py-3">
      {Icon && <Icon size={16} className="shrink-0 text-ink-caption" aria-hidden="true" />}
      <div className="min-w-0">
        {/* The kit's one link out (ExternalLink): its glyph, its rel, its URL guard. */}
        <ExternalLink href={href} className={cn(TEXT.label, 'mouse:hover:text-brand-legible')}>{title}</ExternalLink>
        {description && <div className={cn(TEXT.caption, 'mt-0.5')}>{description}</div>}
      </div>
    </div>
  )
}

/**
 * The bar shown while rows are selected: how many, and what can be done to them. A brand border
 * on the neutral selected fill, `px-4 py-2` - Memory's and the telemetry console's feedback list.
 */
export function BulkActionBar({ countText, children, ariaLabel, className }: {
  countText: ReactNode
  children: ReactNode
  /** The region's name ("Bulk actions"); without it the count names it. */
  ariaLabel?: string
  className?: string
}) {
  return (
    <div role="region" aria-label={ariaLabel ?? (typeof countText === 'string' ? countText : undefined)} className={cn('flex flex-wrap items-center gap-3 rounded-lg border border-brand-solid/40 bg-lift px-4 py-2 animate-fade-in', className)}>
      {/* The count takes what is left of its line, so the actions end it - and wrapped under it they start theirs, as the count does. */}
      <span className="flex-auto text-xs font-medium text-ink-primary data-readout">{countText}</span>
      <div className="flex items-center gap-3">{children}</div>
    </div>
  )
}
