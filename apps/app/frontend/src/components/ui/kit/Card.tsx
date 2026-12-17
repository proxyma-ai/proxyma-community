/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/Card.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import type { ReactNode } from 'react'
import { cn } from './cn'
import { TEXT } from './typeScale'
import { TitleTip, TitleTipText } from './Text'

type CardVariant = 'subtle' | 'outline' | 'solid'

/**
 * The classes of a card, for an element that is not a `div` (a link card, a button card).
 *
 * THE SPACING TABLE'S CARD since the 2026-10 kit rebuild, padding `px-4 sm:px-6 py-4`. Since
 * 2026-10-29 (the depth review) a card is a SHEET on the page: the card plane (`bg-surface`, white
 * in Light), a full-strength `line` border and `shadow-card` - and since the glass, the same day, in
 * an app shell a pane of glass on the glass page (`.surface-card`: translucent, a light edge, no
 * blur of its own). It was `bg-surface/40` with no shadow,
 * which on the white page of the time read as a faint hole rather than as something on it. The kit
 * Card had been `bg-surface`, a shadow and `px-6` once before, and nothing in the app used it - the
 * app wrote its own (`CARD` in Administration, ~25 class strings with six fills and four borders).
 *
 * - `subtle` (default) - the app's card and panel.
 * - `outline` - border only, for the marketing site's feature and plan cards on the canvas.
 * - `solid` - the same sheet as `subtle`; kept for a card that floats over a picture (a scene, a
 *   canvas), where it says so.
 *
 * `kit-card` marks it for the kit's CSS: a card inside a card (or inside a settings section's card)
 * keeps its line and drops its shadow - a sheet on a sheet needs no height - and a `TableCard flush`
 * inside one is the card's own content, not a second card (proxyma-primitives.css).
 *
 * `tone="danger"` is a danger zone; `highlighted` promotes one card in a row with a brand BORDER
 * (never a second fill, never a glow). `interactive` gives a card that opens something the
 * focus-border response and a pointer.
 */
export type CardState = 'proposed' | 'agent' | 'confirmed'

/*
 * NO BOXES (the maintainer, 2026-12-09: "Avoid to use cards/boxes. Infact, review all and every pages, and avoid using
 * boxes, cards."): a card no longer draws a box. `subtle` and `outline` are a group with no border, fill, shadow or padding
 * of its own - grouped by its heading and the space around it, its content on the page's text edge. What keeps a box is
 * what the box SAYS: a record's state (`proposed` dashed, `agent` dashed brand, `confirmed` success - not yet confirmed is
 * the meaning), and `solid`, a sheet over a picture or a canvas, which needs a surface to be read on. `highlighted` is a
 * neutral fill, as every chosen thing is.
 *
 * AN ITEM OF A COLLECTION IS A CARD (the maintainer, 2026-12-09, of Karaoke video's brands, flattened by the line above:
 * "this kind of things should be cards. Check and fix every pages."): an `interactive` card - a channel, a song, a
 * project, a brand in a grid, each a thing that opens - keeps its sheet, its edge and its padding. What lost its box is
 * a card that only GROUPS content: a section, a panel, a list.
 */

export function cardClass({ variant = 'subtle', tone = 'default', highlighted, interactive, item, padding = 'md', state, className }: {
  variant?: CardVariant
  tone?: 'default' | 'danger'
  highlighted?: boolean
  /**
   * WHERE A RECORD STANDS, for a card that holds one someone has to look at (a key account's
   * rating, move or report): `proposed` a dashed line - not confirmed yet; `agent` a dashed brand
   * line, no tint - the agent proposed it; `confirmed` a line in the success ink. Five
   * key-account tabs drew these three by hand, five ways.
   */
  state?: CardState
  interactive?: boolean
  /** An item of a collection that does not open anything itself (a plan, a link tile): boxed, as `interactive` is. */
  item?: boolean
  padding?: 'none' | 'sm' | 'md' | 'lg'
  className?: string
} = {}): string {
  const boxed = variant === 'solid' || !!state || !!interactive || !!item || tone === 'danger'
  return cn(
    'kit-card min-w-0',
    // A sheet over a picture or a canvas, or a record whose state its outline says: a box, padded. Anything else: no box.
    boxed && 'rounded-lg border',
    (variant === 'solid' || ((interactive || item) && variant !== 'outline')) && 'surface-card shadow-card',
    variant === 'outline' && boxed && 'bg-transparent border-line',
    state === 'proposed' && 'border-dashed border-line',
    state === 'agent' && 'border-dashed border-brand-solid/50',
    state === 'confirmed' && 'border-success/40',
    !boxed && 'kit-card-flat',
    highlighted && 'rounded-lg bg-ink-caption/10',
    interactive && 'focus-border cursor-pointer transition-colors',
    // A DANGER ZONE IS A BOX (the maintainer, 2026-12-09, after the boxes went: "Danger zones should still using card/box"):
    // its edge in the danger ink and NO red in its fill (the maintainer, 2026-12-16: "don't use red color for the danger zone
    // background, just use red border") - what is inside cannot be undone. Its buttons are the danger fill, DANGER_ZONE_ACTION.
    tone === 'danger' && 'border-danger',
    boxed && padding === 'sm' && 'px-3 py-3',
    boxed && padding === 'md' && 'px-4 sm:px-6 py-4',
    boxed && padding === 'lg' && 'p-6 sm:p-8',
    // A chosen group with no box still needs a little room inside its fill.
    !boxed && highlighted && padding !== 'none' && 'p-3',
    className,
  )
}

type Props = React.HTMLAttributes<HTMLDivElement> & {
  children: React.ReactNode
  variant?: CardVariant
  tone?: 'default' | 'danger'
  highlighted?: boolean
  interactive?: boolean
  /** `none` for a card whose content runs edge to edge (a table pads its own cells). */
  padding?: 'none' | 'sm' | 'md' | 'lg'
  state?: CardState
}

export function Card({ children, className, variant, tone, highlighted, interactive, padding, state, ...rest }: Props) {
  return (
    <div className={cardClass({ variant, tone, highlighted, interactive, padding, state, className })} {...rest}>
      {children}
    </div>
  )
}

/**
 * The line at the top of a card: what it shows (its title, the label's 13/500, sentence case), a readout at the right
 * of it (a total, a period), and actions. `divided` draws a rule under it and pads it like a
 * dialog header - for a card whose body is a table.
 *
 * `caption` is what the card shows, in a sentence: directly under the title, 4px below it, before
 * the content - never a line after the content (the maintainer's review, 2026-10-29: "Description
 * should be placed below the section title"; the telemetry console's cards closed on theirs).
 */
export function CardHeader({ title, readout, actions, caption, tooltip, divided, className }: {
  title: ReactNode
  readout?: ReactNode
  actions?: ReactNode
  /** The card's description, under the title. REQUIRED (the maintainer, 2026-12-06: "Every section title ... must have a short, concise subtitle" - required, as the glass kit's Section is). */
  caption: ReactNode
  /** The detail the one-line caption leaves out, on hovering the title (TitleTip, 2026-12-13). */
  tooltip?: ReactNode
  divided?: boolean
  className?: string
}) {
  const row = (
    // The row is only as tall as a readout or an action asks (`min-h-5`); with neither it is the title's own line, so the
    // caption stands 4px under it.
    // THE READOUT WRAPS UNDER THE TITLE where the two do not fit one line (the UI review, 2026-12-06: "Health by dimen..."
    // beside "0-100, confirmed ratings only" in a half-row card) - the title is never cut by its own readout.
    <div className={cn('flex flex-wrap items-center justify-between gap-x-3 gap-y-1', (readout || actions) && 'min-h-5', !caption && (divided ? 'px-4 sm:px-6 py-3 border-b border-line/40' : 'mb-3'), !caption && className)}>
      {/* A TITLE OVER ITS CAPTION (the UI review, 2026-12-06): the label's 13px in the primary ink - an eyebrow's 12px
          caption ink over a 12px caption read as one size and nearly one weight, no hierarchy between them. */}
      <p className={cn(TEXT.title, 'min-w-0')}><TitleTip tip={tooltip}>{title}</TitleTip></p>
      {(readout || actions) && (
        <div className="shrink-0 flex items-center gap-3">
          {readout && <span className="text-xs text-ink-caption data-readout">{readout}</span>}
          {actions}
        </div>
      )}
    </div>
  )
  if (!caption) return row
  return (
    <div className={cn(divided ? 'px-4 sm:px-6 py-3 border-b border-line/40' : 'mb-3', className)}>
      {row}
      <p className={cn(TEXT.caption, 'mt-1 max-w-[60ch]')}>{caption}</p>
      <TitleTipText tip={tooltip} />
    </div>
  )
}

/** A card's padded body, for a card with `padding="none"` and a divided header. */
export function CardBody({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('px-4 sm:px-6 py-4', className)}>{children}</div>
}

/**
 * A card holding ONE chart or ranked list: its eyebrow, a readout at the right of it, and a body
 * that FILLS the card's height - so cards side by side in a grid draw their plots to the same
 * bottom edge. A chart library's responsive container goes inside `ChartCard`'s plot box, which
 * it can measure (`absolute inset-0` in a growing body).
 *
 * CONTENT WITH A HEIGHT OF ITS OWN - a `BarList`, rows of anything - is `flow`. In the absolute
 * plot box it takes no room, so the card stays the plot box's minimum and the rows past it are
 * drawn over the card's border and whatever is below (the usage page's "Features and tools used",
 * nine rows in a box of six). In the flow the card grows to the list, and a grid row stretches the
 * charts beside it to the same height, so their plots still share one bottom edge. The body keeps
 * its minimum either way, so a loading skeleton (`absolute inset-0`) or an empty sentence holds
 * the same height as the chart it stands in for.
 */
export function ChartCard({ title, caption, readout, actions, children, flow = false, className }: {
  title: ReactNode
  /** What the chart shows, in a short sentence, under its title. REQUIRED, as CardHeader's. */
  caption: ReactNode
  readout?: ReactNode
  actions?: ReactNode
  children: ReactNode
  /** The content sets the height (a list) rather than filling the box (a chart). */
  flow?: boolean
  className?: string
}) {
  return (
    <div className={cardClass({ className: cn('flex flex-col', className) })}>
      <CardHeader title={title} caption={caption} readout={readout} actions={actions} />
      {flow ? (
        <div className="relative flex-1 min-h-44 min-w-0">{children}</div>
      ) : (
        <div className="relative flex-1 min-h-44">
          <div className="absolute inset-0">{children}</div>
        </div>
      )}
    </div>
  )
}
