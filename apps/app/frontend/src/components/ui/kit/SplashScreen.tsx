/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/SplashScreen.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import type { ReactNode } from 'react'
import { cn } from './cn'
import { ProgressBar } from './Meter'
import { Presence } from './Presence'
import { ProxymaIcon } from './ProxymaIcon'

/**
 * THE DESKTOP SPLASH, INSIDE THE WINDOW - for Proxyma itself restarting, quitting and stopped.
 *
 * A CARD, since 2026-10-10 (maintainer's request: "use the same modal size as startup, don't show it
 * the whole page"). It was the whole page for a day. Until 2026-10-31 it drew what SplashWindow.java
 * drew, where it drew it; that day the launcher's window became 880 x 580 with the slides
 * (SplashSlides), and this card kept the earlier 440 x 260 composition - a restart takes seconds over
 * the app's own page. What the two still share is the corner (10px, the kit's surface corner, which
 * SplashWindow.RADIUS follows since 2026-12-06), the mark's turn and the bar's wave. Whether the card
 * should follow the launcher again - its size, or its palette, which is always Dark where this card
 * takes the reader's appearance - is the maintainer's call (the UI review, 2026-12-06). Its geometry:
 *
 *   - 440 x 260, `rounded-lg`, a 1px hairline, on what floats NEARLY SOLID
 *     (`float-dialog`, as a dialog is since 2026-12-06: at the glass's 74% over the dark scrim the card
 *     read as a gray slab in Light)
 *   - the 72px mark centred 82px from the top (LOGO, LOGO_CY)
 *   - the name in the brand face, bold, 19px, tracking-wider, brand-legible, baseline at 160
 *     (WORDMARK_SIZE)
 *   - ONE status line: a phase in sentence case, 12px caption ink, baseline at 190
 *   - the 200 x 4 wave bar at 214 (BAR_W, BAR_H, BAR_Y) while something is under way
 *   - a second line under the bar, baseline at 242 (HINT_BASELINE): the launcher's "taking longer
 *     than usual" sentence, or what to do now that nothing is under way
 *
 * Change one and change the other. The positions are absolute for that reason: a flow would put the
 * lines wherever the fonts' line boxes fall, and the point is that they fall where the window's do.
 * On a screen narrower than the card it narrows and the lines stay centred.
 *
 * THE MARK TURNS while something is under way, at the speed every mark turns at (the kit's
 * `.mark-turn`, one turn in `--mark-turn`, as SplashWindow.MARK_DEG_PER_MS turns the launcher's) -
 * motion that says the app is alive, carrying no progress - and the bar runs beside it. Both STOP
 * when nothing is going on any more (Proxyma has stopped), where they would promise work that is not
 * happening; the launcher's splash stops its mark on an error for the same reason. The mark is
 * PAUSED rather than unturned, so it holds the angle it reached as the launcher's does. Reduced
 * motion: the mark stands still and nothing fades.
 *
 * Presentational, like every screen here: the layer, the scrim, the focus trap and the words are the
 * app's (StatusLayer).
 */
export function SplashScreen({ turning, status, detail, productName = 'Proxyma', className }: {
  /** Something is under way: the mark turns and the bar runs. */
  turning: boolean
  /** The one line under the name - "Restarting", "Starting", "Proxyma has stopped". */
  status: ReactNode
  /** The line under the bar, faded in when it arrives. */
  detail?: ReactNode
  productName?: string
  className?: string
}) {
  return (
    // The kit's surface corner, as the launcher's window draws it (SplashWindow.RADIUS = 10, since 2026-12-06 - both
    // were 14px, off the scale, before).
    <div className={cn('relative w-[440px] max-w-full h-[260px] rounded-lg border surface-float float-dialog shadow-float text-center animate-slide-up', className)}>
      <div className="absolute inset-x-0 top-[46px] flex justify-center">
        <ProxymaIcon size={MARK_SIZE} className={cn('mark-turn', !turning && '[animation-play-state:paused]')} />
      </div>
      {/* 19px is the launcher's WORDMARK_SIZE, not a step of the type scale - the name is drawn,
          not set. */}
      <div className="absolute inset-x-0 top-[141px] font-brand font-bold text-[19px] leading-6 tracking-wider text-brand-legible">
        {productName}
      </div>
      <div className="absolute inset-x-6 top-[176px] text-xs text-ink-caption truncate">{status}</div>
      <Presence show={turning} collapse={false} className="absolute inset-x-0 top-[214px] mx-auto w-[200px] max-w-[calc(100%-3rem)]">
        <ProgressBar size="xs" />
      </Presence>
      <div className="absolute inset-x-6 top-[228px] text-xs text-ink-caption">
        <Presence show={!!detail} collapse={false}>{detail}</Presence>
      </div>
    </div>
  )
}

const MARK_SIZE = 72
