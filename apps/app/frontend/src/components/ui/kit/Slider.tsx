/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/Slider.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import type { CSSProperties, ReactNode } from 'react'
import { cn } from './cn'

/**
 * A range input in the kit's colours, with its label and a readout of the value. Native under the
 * hood - a range is keyboard- and touch-complete as it is - and DRAWN BY THE KIT (`.kit-range` in
 * proxyma-primitives.css, since 2026-12-06): `accent-color` colored only the knob and the filled part,
 * and Chromium drew the empty track white on a dark page. The track is the control's edge, the part
 * up to the value the brand's fill (`--range-fill`), the knob white ringed in it. It replaces the
 * knowledge graph's two hand-styled ranges.
 */
export function Slider({ value, min, max, step = 1, origin, onChange, label, readout, id, bare = false, disabled, className }: {
  value: number
  min: number
  max: number
  step?: number
  /**
   * Where the fill starts, for a range whose rest is not its minimum - an offset that is zero in the middle: the part
   * between it and the value is filled, so at the origin nothing is. The minimum when not given.
   */
  origin?: number
  onChange: (value: number) => void
  label: ReactNode
  /** The value as it should read ("1.5x", "3 hops"); defaults to the number. */
  readout?: ReactNode
  id?: string
  /**
   * The range alone, on the line of the controls beside it (a transport's position): the label is its accessible name
   * and the readout its spoken value, neither drawn.
   */
  bare?: boolean
  disabled?: boolean
  className?: string
}) {
  const at = (v: number) => (max > min ? Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100)) : 0)
  const from = origin == null ? 0 : Math.min(at(origin), at(value))
  const to = origin == null ? at(value) : Math.max(at(origin), at(value))
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      {!bare && (
        <div className="flex items-center justify-between gap-3 text-xs">
          <label htmlFor={id} className="font-medium text-ink-caption">{label}</label>
          <span className="data-readout text-ink-secondary">{readout ?? value}</span>
        </div>
      )}
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-label={bare && typeof label === 'string' ? label : undefined}
        aria-valuetext={bare && typeof readout === 'string' ? readout : undefined}
        onChange={e => onChange(Number(e.target.value))}
        style={{ '--range-lo': `${from}%`, '--range-fill': `${to}%` } as CSSProperties}
        className="kit-range w-full h-4 touch:h-6 cursor-pointer focus-ring rounded-full disabled:cursor-default disabled:opacity-50"
      />
    </div>
  )
}

/** A hairline across its container - `border-line/30`, the one opacity a rule between parts has. */
export function Divider({ className, vertical }: { className?: string; vertical?: boolean }) {
  if (vertical) return <span role="separator" aria-orientation="vertical" className={cn('inline-block w-px self-stretch bg-line/30', className)} />
  return <hr className={cn('border-0 border-t border-line/30 my-0', className)} />
}
