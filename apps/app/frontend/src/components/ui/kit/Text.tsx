/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/Text.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import type { ComponentType, ElementType, ReactNode } from 'react'
import { cn } from './cn'
import { Tooltip } from './Tooltip'
import { TEXT } from './typeScale'

/**
 * The text ROLES of the type scale in `typeScale.ts`, as components - so a page, a dialog and a card
 * name things at the same size without anybody typing one. Each takes `as` for the element and
 * `className` for placement only (margins, truncation); a size passed through `className` is the
 * thing this file exists to stop.
 */

type RoleProps = { children: ReactNode; as?: ElementType; className?: string; id?: string }

/**
 * A HEADING'S TOOLTIP (the maintainer, 2026-12-13, asked whether the detail the one-line subtitles dropped on 2026-12-12 should
 * come back as tooltips: "yes"): what the subtitle leaves out - a condition, a consequence, where else it is done - shown on
 * hovering the heading's own words, as a field's description is on its title. The subtitle stays in sight and stays one line;
 * this is the second sentence it no longer has room for. Inside the heading element, so the heading keeps its name; the
 * heading draws the words again for a screen reader (`TitleTipText`), after itself. `truncate` for a heading cut to one line.
 */
export function TitleTip({ tip, truncate, children }: { tip?: ReactNode; truncate?: boolean; children: ReactNode }) {
  if (!tip) return <>{children}</>
  return <Tooltip label={tip} className="inline-block max-w-full align-top"><span className={truncate ? 'block truncate' : undefined}>{children}</span></Tooltip>
}

/** A heading's tooltip for a screen reader, which reads it after the heading's subtitle (TitleTip). */
export function TitleTipText({ tip }: { tip?: ReactNode }) {
  return tip ? <span className="sr-only">{tip}</span> : null
}

/**
 * A dialog's or a Settings tab's own name, a card's heading - 14/20 600. A PAGE's is `PageTitle`. `tooltip`: the detail its
 * subtitle leaves out, on hovering the title (TitleTip).
 */
export function Title({ children, as: As = 'h2', className, id, tooltip }: RoleProps & { tooltip?: ReactNode }) {
  return (
    <>
      <As id={id} className={cn(TEXT.title, className)}><TitleTip tip={tooltip}>{children}</TitleTip></As>
      <TitleTipText tip={tooltip} />
    </>
  )
}

/**
 * A title with the one action that belongs to the whole page on its line - "Add connection",
 * "Connect" - top-aligned with it, so the action reads as the page's rather than the first row's.
 * `meta` is the caption line under the title (a count, a last-synced time).
 *
 * A PAGE's title is 16/22 600 (`TEXT.pageTitle`, the scale's largest since 2026-10-31); `level="tab"` is a
 * Settings tab's, 14/20 - the tab is a page inside a dialog, and its name a dialog title's size.
 */
export function PageTitle({ children, actions, meta, tooltip, as: As = 'h1', level = 'page', className, actionsRef }: {
  children: ReactNode
  actions?: ReactNode
  meta?: ReactNode
  /** The detail `meta` leaves out, on hovering the title (TitleTip) - never a second line under it. */
  tooltip?: ReactNode
  as?: ElementType
  level?: 'page' | 'tab'
  className?: string
  /** A slot the caller fills by portal (Settings' `TitleAction`). Rendered even when empty. */
  actionsRef?: (el: HTMLDivElement | null) => void
}) {
  // A PAGE'S ACTIONS GO UNDER ITS TITLE ON A PHONE (2026-11-16, the mobile pass): beside it they left the title and
  // its caption half the width of a 375px screen. From `sm` they sit at the right as before. A tab's title (Settings)
  // keeps its actions beside it: they are one small control filled in by portal.
  return (
    // A TAB'S TITLE ROW IS ONE HEIGHT, its title centered on it, whether or not it holds a button (2026-11-18: a tab
    // with Add started its content 16px lower than one without, its title 8px above the button's middle). On a touch
    // screen the title is its page's large title: on glass the title step (16px) sat under its own sections' 17px.
    <div className={cn('flex', level === 'page' ? 'flex-col gap-4 sm:gap-3 sm:flex-row sm:items-start sm:justify-between' : 'gap-3 items-center justify-between min-h-7 touch:min-h-tap', className)}>
      <div className="min-w-0">
        <As className={level === 'page' ? TEXT.pageTitle : TEXT.heading}><TitleTip tip={tooltip}>{children}</TitleTip></As>
        {meta && <div className={cn(TEXT.caption, 'mt-1')}>{meta}</div>}
        <TitleTipText tip={tooltip} />
      </div>
      {/* On a phone the first action - the page's own button, Connect, New account - is the row's width, a 44px button
          like every phone button; an icon beside it keeps its size (2026-11-17: the button alone at its label's width,
          then a filter chip alone under it, read as "bad layout + dimensions"). */}
      {(actions || actionsRef) && (
        <div ref={actionsRef} className={cn('shrink-0 flex items-center gap-2 empty:hidden', level === 'page' && '[@media(max-width:639px)]:[&>:first-child]:flex-1')}>{actions}</div>
      )}
    </div>
  )
}

/**
 * A section's heading - H3, 16/22 600 (`TEXT.section`), or H4 for a group inside one (`level`) - with its subtitle under it and an
 * action beside it (a switch that turns the section on, an Add button). `tone="danger"` is the heading of a danger zone.
 * `flush` drops the bottom margin, for a heading inside a `space-y-*` stack.
 *
 * THE SUBTITLE IS IN SIGHT, AND THERE IS NO LINE (the maintainer, 2026-12-12: "I don't want to use the underline, I want
 * pageTitle, heading, section, title ... always has a subtitle instead"): the caption directly under the heading, 4px below
 * it, about 70 characters a line, in caption ink - what the section holds, read before its content. It was the heading's
 * tooltip over a hairline from 2026-12-11; a FIELD's title keeps its description as its tooltip (FieldTitle, Described).
 */
export function SectionHeading({ children, caption, tooltip, action, tone = 'default', flush, level = 3, as, className }: {
  children: ReactNode
  /** REQUIRED (the maintainer, 2026-12-06: "Every section title ... must have a short, concise subtitle" - as the glass
   *  kit's Section requires its hint). A heading written by hand with `TEXT.section` has no place for one; use this. */
  caption: ReactNode
  /** The detail the one-line caption leaves out, on hovering the heading (TitleTip, 2026-12-13). */
  tooltip?: ReactNode
  action?: ReactNode
  tone?: 'default' | 'danger'
  flush?: boolean
  /**
   * THE HEADING'S LEVEL (2026-12-12): 3, a section of a page or a group of a dialog (TEXT.section); 4, a group inside one of
   * those, a popover's or a panel's (TEXT.title) - a step smaller, so a group never reads as its parent's equal.
   */
  level?: 3 | 4
  as?: ElementType
  className?: string
}) {
  const As = as ?? (level === 4 ? 'h4' : 'h3')
  return (
    // The action under the heading, at the left, when it does not fit beside 12rem of it (2026-11-16, the mobile pass).
    // Its action on the TITLE's line (`h-[1lh]` at the title's size), not halfway down its subtitle.
    <div className={cn('flex flex-wrap items-start justify-between gap-x-3 gap-y-2', !flush && 'mb-4', className)}>
      <div className="flex-1 min-w-[min(12rem,100%)]">
        <As className={cn(level === 4 ? TEXT.title : TEXT.section, tone === 'danger' && 'text-danger')}><TitleTip tip={tooltip}>{children}</TitleTip></As>
        {caption && <p className={cn(TEXT.caption, 'mt-1 max-w-[60ch]')}>{caption}</p>}
        <TitleTipText tip={tooltip} />
      </div>
      {action && <div className={cn(level === 4 ? TEXT.title : TEXT.section, 'shrink-0 h-[1lh] flex items-center gap-2')}>{action}</div>}
    </div>
  )
}

/**
 * A TITLE AND ITS DESCRIPTION AS ITS TOOLTIP, across the app (the maintainer, 2026-12-11: "a title, and "optional" next to the
 * title if it's optional - description for every title but via tooltip only - textbox, dropdown, etc. below the title", "No
 * need the "i" icon next to every title. Mouse hover on the title shows the tooltip", then "Make the dialog subtitles tooltips
 * too, and not only this, but also the how each settings look, for across the app"): hovering the title shows what it is for;
 * a screen reader reads it as the text after the title (or, given `id`, where a control's aria-describedby points). Nothing is
 * drawn under the title. With no description, the title alone.
 */
export function Described({ description, id, children, className }: {
  description?: ReactNode
  /** The description's id, for a control that names it in `aria-describedby`. */
  id?: string
  children: ReactNode
  /** The title's wrapper: `flex min-w-0` where the title truncates. */
  className?: string
}) {
  if (!description) return <>{children}</>
  return (
    <>
      <Tooltip label={description} className={className ?? 'inline-flex min-w-0 max-w-full'}><span className="block min-w-0">{children}</span></Tooltip>
      <span id={id} className="sr-only">{description}</span>
    </>
  )
}

/**
 * A field's name, over its control - 13/18 500. A real `<label>`: the Settings one was a `<p>`, so
 * not one settings input was associated with its own name and a screen reader announced each as
 * "edit text". Pass `htmlFor` (or wrap the control in `Field`, which does).
 */
export function FieldLabel({ children, htmlFor, className, as }: {
  children: ReactNode
  htmlFor?: string
  className?: string
  /** `'p'` (or `'span'`) where the name labels a group rather than one control. */
  as?: 'label' | 'p' | 'span'
}) {
  const As = as ?? (htmlFor ? 'label' : 'p')
  return <As htmlFor={As === 'label' ? htmlFor : undefined} className={cn(TEXT.label, 'block mb-2', className)}>{children}</As>
}

export type CaptionTone = 'default' | 'warning' | 'danger' | 'success' | 'brand'

const CAPTION_TONE: Record<CaptionTone, string> = {
  default: 'text-ink-caption',
  warning: 'text-warning',
  danger: 'text-danger',
  success: 'text-success',
  brand: 'text-brand-legible',
}

/**
 * Small explanatory text - 12/16. `tone` colours a warning or a verdict; never a
 * filled box (that is `Callout`). `icon` is a 14px glyph top-aligned with the first line.
 */
export function Caption({ children, tone = 'default', icon: Icon, as: As = 'p', className, role, id }: {
  children: ReactNode
  tone?: CaptionTone
  icon?: ComponentType<{ size?: number | string; className?: string }>
  as?: ElementType
  className?: string
  role?: string
  /** For a control's `aria-describedby` - the error line under a consent box. */
  id?: string
}) {
  return (
    <As id={id} role={role} className={cn('text-xs', CAPTION_TONE[tone], Icon && 'flex items-start gap-2', className)}>
      {Icon && <Icon size={14} className="shrink-0 mt-0.5" aria-hidden="true" />}
      {Icon ? <span className="min-w-0">{children}</span> : children}
    </As>
  )
}

/**
 * The label inside a card naming what it shows ("Requests per day"), or over a block ("Input",
 * "Output"). Sentence case in caption ink since 2026-09-30 - an upper-case eyebrow on every card
 * made each one open with the same shout. `.label-upper` stays for a genuine badge-like eyebrow.
 */
export function Eyebrow({ children, action, className, as: As = 'p' }: {
  children: ReactNode
  action?: ReactNode
  className?: string
  as?: ElementType
}) {
  if (!action) return <As className={cn(TEXT.eyebrow, className)}>{children}</As>
  return (
    <div className={cn('flex items-center justify-between gap-3', className)}>
      <As className={TEXT.eyebrow}>{children}</As>
      {action}
    </div>
  )
}

/**
 * A code token inside prose - a command, a key, a file name, a placeholder. `font-mono` is for
 * CODE only; a figure, a date or an ID is a `Readout`. `rounded-md` like every other small box (it
 * was 4px, the one radius nothing else used). Its size is `code-inline-size` (primitives): 0.9em of
 * the sentence rounded to a whole pixel, never under 12px - Consolas's x-height is the UI face's own.
 */
export function InlineCode({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <code className={cn('font-mono code-inline-size text-ink-primary bg-surface-alt border border-line/60 rounded-md px-1 py-0.5 break-words', className)}>
      {children}
    </code>
  )
}

export type ReadoutTone = 'default' | 'caption' | 'disabled' | 'warning' | 'danger' | 'brand' | 'inherit'

const READOUT_TONE: Record<ReadoutTone, string> = {
  default: 'text-ink-secondary',
  caption: 'text-ink-caption',
  disabled: 'text-ink-disabled',
  warning: 'text-warning',
  danger: 'text-danger',
  brand: 'text-brand-legible',
  inherit: '',
}

/**
 * A FIGURE - a count, a duration, a percent, a size, a date, an ID. `.data-readout` is the UI face
 * with its TABULAR figures (since 2026-10-28; it drew its digits in Consolas from 2026-10-05), so
 * "12.3k tokens" is one face and a column of figures lines up. Never `font-mono`: a number is not
 * code.
 */
export function Readout({ children, tone = 'inherit', className, title }: {
  children: ReactNode
  tone?: ReadoutTone
  className?: string
  title?: string
}) {
  return <span title={title} className={cn('data-readout', READOUT_TONE[tone], className)}>{children}</span>
}

/**
 * THE GREETING OF AN EMPTY PAGE - a display-size line and a narrower one under it. The new chat
 * draws its Enterprise Server greeting ("Hi, {name}", or the question for a guest) with this,
 * through `ChatStartHero`'s `greeting`; on Community it opens on the wordmark instead.
 * The page title's size (16/22; it was a 30-36px display line until the 2026-10-30 type scale,
 * whose largest text is a page title), balanced, one line from `sm`. The subtitle is narrower and a
 * step smaller (13/18), so it reads as a light touch under the heading rather than a second
 * headline.
 *
 * `as` for a picture of the page (the site's scenes are not the page's heading - `p` there), and
 * `centered` for the greeting the new-chat screen centres from `sm`.
 */
export function PageHero({ title, subtitle, as: As = 'h1', centered, className }: {
  title: ReactNode
  subtitle?: ReactNode
  as?: 'h1' | 'h2' | 'p'
  centered?: boolean
  className?: string
}) {
  return (
    <div className={cn(centered && 'text-center', className)}>
      {/* Semibold in secondary ink since 2026-10-29 (the maintainer's review: the greeting "too
          harsh"): a welcome, not a headline shouting over the page. */}
      <As className="text-page mb-2 text-balance sm:whitespace-nowrap font-semibold text-ink-secondary">
        {title}
      </As>
      {subtitle && (
        <div className="max-w-2xl mx-auto text-sm text-ink-secondary">{subtitle}</div>
      )}
    </div>
  )
}

/**
 * RUNNING TEXT - a paragraph at one of the scale's three reading sizes: `body` (13/20, the default),
 * `lead` (14/20, a page's or a section's opening paragraph) and `small` (12/16, a note under a block),
 * in primary, secondary (the default) or caption ink. The landing site set these sizes by hand on
 * sixty elements in six combinations; a page file should not name a text size at all.
 */
export function Paragraph({ children, size = 'body', tone = 'secondary', as: As = 'p', className, id }: {
  children: ReactNode
  size?: 'body' | 'lead' | 'small'
  tone?: 'primary' | 'secondary' | 'caption'
  as?: ElementType
  className?: string
  id?: string
}) {
  return (
    <As
      id={id}
      className={cn(
        // About 70 characters a line at most, whatever the column (since 2026-10-28).
        'max-w-[70ch]',
        size === 'lead' ? TEXT.lead : size === 'small' ? 'text-xs' : TEXT.body,
        tone === 'primary' && 'text-ink-primary',
        tone === 'secondary' && 'text-ink-secondary',
        tone === 'caption' && 'text-ink-caption',
        className,
      )}
    >
      {children}
    </As>
  )
}
