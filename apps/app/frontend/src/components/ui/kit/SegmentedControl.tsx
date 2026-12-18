/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/SegmentedControl.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import type { ReactNode } from 'react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { cn } from './cn'
import { TRACK_ROOM, TrackCopy, TrackMore, useTrackFit } from './TrackMore'

// A layout effect in the browser, an ordinary one on the server (the landing site renders this).
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export interface SegmentedOption<T extends string> {
  value: T
  label: ReactNode
  /** `warning` for a choice that overwrites or discards (an upload's Overwrite). */
  tone?: 'default' | 'warning'
  disabled?: boolean
  /** Accessible name when `label` is not text. */
  ariaLabel?: string
  /** A walkthrough's handle on the option (`data-tour-id`). */
  tourId?: string
  /** The option's own id - a `<label htmlFor>` naming the control points at the chosen one (ToggleSwitch). */
  id?: string
}

interface Props<T extends string> {
  options: readonly SegmentedOption<T>[]
  /** `null` while nothing is chosen yet - the first enabled option is then the tab stop. */
  value: T | null
  onChange: (value: T) => void
  ariaLabel: string
  size?: 'sm' | 'md'
  /**
   * `boxed` (the default) is a track with an edge and the choice in the brand's fill. `text` is a row
   * of words with the choice in primary ink - for a chart's period picker, where a box would
   * outweigh the chart it governs.
   */
  variant?: 'boxed' | 'text'
  /**
   * `well` (the default) is the track on the page or card it sits on. `float` is for a switch
   * floating over a canvas beside its other floating controls: the track is the float's glass, with
   * its shadow; the chosen option is the brand's fill either way.
   */
  surface?: 'well' | 'float'
  /**
   * The track as wide as its container, each option an equal share of it (2026-11-16, the mobile pass): a
   * project's sections on a phone, a row of icons across the screen rather than a cluster at its left.
   */
  fill?: boolean
  /**
   * What does not fit goes under a More at the track's end (TrackMore, 2026-12-14): for a switch of four choices or more, or whose number
   * is the data's, in a place that can be narrow. The control then gives way to the room it has; without it, it keeps its own width.
   */
  fold?: boolean
  disabled?: boolean
  className?: string
}

/**
 * ONE OF A FEW, ALL VISIBLE - a `radiogroup` with arrow keys.
 *
 * Seven of these existed and none in the kit: a boxed track with a solid brand selection, two kit
 * Buttons primary/secondary, `bg-brand-solid/20` pills, `bg-warning/20` pills, underlined words,
 * and a radio group. THE GLASS KIT'S TRACK since 2026-12-06 (the maintainer: "I want to achieve the
 * same design as the kit"): an 8px track with the control's edge (`border-edge`) on the frame's
 * gray, 2px in, and the chosen option the brand's fill with white words, its 6px corner concentric
 * with the track's. It was a well with the choice a lifted pill in primary ink (2026-10-29).
 *
 * ONE TRACK FOR EVERY SWITCH (the maintainer, 2026-11-10, a channel's Canvas/Figures switch beside the Approvals page's
 * Waiting/Decided: "this is not follow the same height ... ensure we have a common design in the UI kit and it's used
 * everywhere"): the track, the options and the chosen one's fill are SubNavTabs' and FilterChips' too - `md` options
 * 24px at 12px (the glass kit's chip height; the track with its 2px inset and edge is 30px, as the glass kit's is),
 * `sm` 20px for a caller that asks for it.
 */
export function SegmentedControl<T extends string>({
  options, value, onChange, ariaLabel, size = 'md', variant = 'boxed', surface = 'well', fill = false, fold = false, disabled, className,
}: Props<T>) {
  const float = surface === 'float'
  // THE CHOSEN ONE IS THE BRAND'S FILL (the glass kit's, 2026-12-06), white words on it.
  const chosenFill = 'bg-brand-solid'
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const { fit, room, copy } = useTrackFit(options.length, options.findIndex(o => o.value === value), { off: !fold, gap: variant === 'text' ? 12 : 2, inset: variant === 'text' ? 0 : 6 })
  const trackRef = useRef<HTMLDivElement>(null)
  // With no option chosen every option was tabIndex -1, and the group could not be reached from
  // the keyboard at all (the feedback mood picker, an unresolved upload row).
  const chosen = options.findIndex(o => o.value === value)
  const tabStop = chosen >= 0 && chosen < fit ? chosen : options.findIndex(o => !o.disabled)

  // THE CHOICE SLIDES (boxed only): one fill under the options, moved to the chosen one, instead of
  // a fill on each button that jumped between them. Measured from the button itself, so labels of
  // any width work; re-measured when the track changes size (a font arriving, a translated label).
  // No transition until the first measurement has landed, so it never slides in from the left edge.
  const [slot, setSlot] = useState<{ left: number; width: number } | null>(null)
  const [placed, setPlaced] = useState(false)
  useIsoLayoutEffect(() => {
    if (variant !== 'boxed') return
    const measure = () => {
      const el = chosen >= 0 ? refs.current[chosen] : null
      setSlot(el ? { left: el.offsetLeft, width: el.offsetWidth } : null)
    }
    measure()
    const track = trackRef.current
    if (!track || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(track)
    return () => ro.disconnect()
  }, [chosen, variant, size, options.length, fit])
  useEffect(() => {
    if (!slot || placed) return
    const id = requestAnimationFrame(() => setPlaced(true))
    return () => cancelAnimationFrame(id)
  }, [slot, placed])
  const warning = chosen >= 0 && options[chosen].tone === 'warning'
  // More choices than a phone's row holds equal: each its own width there, the control scrolling.
  const many = options.length > 3
  // Some of its choices are under More: it is its own width then, at any screen's.
  const folding = fold && fit < options.length

  const move = (from: number, step: number) => {
    const n = fit
    for (let i = 1; i <= n; i++) {
      const idx = (from + step * i + n) % n
      if (!options[idx].disabled) {
        onChange(options[idx].value)
        refs.current[idx]?.focus()
        return
      }
    }
  }

  const itemClass = cn(
    'inline-flex items-center justify-center gap-2 whitespace-nowrap',
    variant === 'boxed' ? cn('relative rounded-sm font-medium touch:min-h-tap-sm', size === 'sm' ? 'h-5 px-2 text-xs' : 'h-6 touch:h-10 px-3 text-xs') : size === 'sm' ? 'text-xs' : 'text-sm',
  )
  const track = (
    <div
      ref={trackRef}
      role="radiogroup"
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      className={cn(
        fill ? 'flex w-full items-center' : 'inline-flex items-center',
        // ON A PHONE A BOXED ONE IS THE ROW'S WIDTH, ITS CHOICES EQUAL (the maintainer, 2026-11-17, the feedback's mood: "should be
        // full width, equally items"). Wider, its own width unless `fill`.
        variant === 'boxed' && !folding && '[@media(max-width:639px)]:flex [@media(max-width:639px)]:w-full',
        fold && 'max-w-full align-top',
        // PAST THREE CHOICES IT SCROLLS (the add-ons review of 2026-12-10): squeezed equal, five or six choices of real words
        // ran into each other at 390px ("SupportedRefutedConfirmed"). Each takes its own width, the row's spare shared out.
        variant === 'boxed' && many && !fold && '[@media(max-width:639px)]:overflow-x-auto [@media(max-width:639px)]:overscroll-x-contain',
        variant === 'boxed' && cn('relative rounded-md p-0.5 gap-0.5 border', float ? 'surface-float shadow-float' : 'border-edge bg-surface-alt'),
        variant === 'text' && 'gap-3',
        disabled && 'opacity-40 pointer-events-none',
        className,
      )}
    >
      {variant === 'boxed' && slot && (
        <span
          aria-hidden="true"
          className={cn(
            // rounded-sm: the track's 8px less its 2px inset, so the two corners are concentric.
            'absolute top-0.5 bottom-0.5 left-0 rounded-sm pointer-events-none', chosenFill,
            placed && 'transition-[transform,width,background-color] duration-base ease-out',
            warning && 'bg-warning/15',
          )}
          style={{ width: slot.width, transform: `translateX(${slot.left}px)` }}
        />
      )}
      {options.slice(0, fit).map((o, i) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            ref={el => { refs.current[i] = el }}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={o.ariaLabel}
            data-tour-id={o.tourId}
            id={o.id}
            disabled={o.disabled}
            tabIndex={i === tabStop ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={e => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); move(i, 1) }
              if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); move(i, -1) }
            }}
            className={cn(
              'inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors focus-ring tap-area',
              fill && 'flex-1 min-w-0',
              variant === 'boxed' && !folding && (many ? '[@media(max-width:639px)]:flex-auto [@media(max-width:639px)]:shrink-0' : '[@media(max-width:639px)]:flex-1 [@media(max-width:639px)]:min-w-0'),
              'disabled:opacity-40 disabled:cursor-not-allowed',
              variant === 'boxed' && cn(
                // Above the sliding fill; the chosen one's fill IS that fill, so only its ink is here.
                'relative rounded-sm font-medium touch:min-h-tap-sm',
                // `sm` is drawn 20px and hit 24px (hit-24, WCAG 2.5.8).
                size === 'sm' ? 'h-5 px-2 text-xs hit-24' : 'h-6 touch:h-10 px-3 text-xs',
                on
                  ? cn(o.tone === 'warning' ? 'text-warning' : 'text-brand-on-solid', !slot && (o.tone === 'warning' ? 'bg-warning/15' : chosenFill))
                  : 'text-ink-secondary mouse:hover:text-ink-primary',
              ),
              variant === 'text' && cn(
                size === 'sm' ? 'text-xs' : 'text-sm',
                on ? 'text-ink-primary font-semibold' : 'text-ink-caption mouse:hover:text-ink-primary',
              ),
            )}
          >
            {o.label}
          </button>
        )
      })}
      {fit < options.length && (
        <TrackMore
          choices={options.slice(fit).map(o => ({ key: o.value, label: o.ariaLabel ?? o.label, onTrack: o.label, disabled: o.disabled }))} chosen={value} onChoose={key => onChange(key as T)}
          itemClass={cn(itemClass, 'shrink-0 transition-colors focus-ring tap-area')}
          onClass={variant === 'boxed' ? 'bg-brand-solid text-brand-on-solid' : 'text-ink-primary font-semibold'}
          offClass={variant === 'boxed' ? 'text-ink-secondary mouse:hover:text-ink-primary' : 'text-ink-caption mouse:hover:text-ink-primary'}
        />
      )}
    </div>
  )
  if (!fold) return track
  return (
    <div ref={room} className={cn(TRACK_ROOM, variant === 'boxed' && '[@media(max-width:639px)]:w-full')}>
      <TrackCopy copyRef={copy} items={options.map(o => o.label)} itemClass={cn(itemClass, variant === 'text' && 'font-semibold')} inset={variant === 'text' ? 0 : undefined} className={variant === 'text' ? 'gap-3' : undefined} />
      {track}
    </div>
  )
}
