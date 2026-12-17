/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/Knob.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { cn } from './cn'
import { Tooltip } from './Tooltip'
import { faderValue, knobFraction, knobStep, knobText, knobWheelSteps, meterFill, meterZones, shiftFill } from './knobMath'

/** The arc a knob turns through: 270 degrees, open at the bottom, as a hardware knob's. */
const SWEEP = 270
const START = 135

/** Pixels of drag for the whole range; Shift makes it ten times finer. */
const DRAG_RANGE = 200

/** A wheel's notch, in its delta's pixels: a trackpad's small steps are added up to one. */
const WHEEL_NOTCH = 50

/** How long the dial takes to reach a value it was set to from outside - a click, the wheel, a reset - ms. */
const EASE_MS = 140

/**
 * The dial's place, eased toward `target` when it changes - not while dragged (`follow`), where it stays under the
 * pointer - and at once when a person asks for less motion.
 */
function useEased(target: number, follow: boolean): number {
  const [shown, setShown] = useState(target)
  const from = useRef(target)
  from.current = shown
  useEffect(() => {
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (follow || reduce || Math.abs(target - from.current) < 1e-4) {
      setShown(target)
      return
    }
    const start = performance.now()
    const a = from.current
    let raf = 0
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / EASE_MS)
      setShown(a + (target - a) * (1 - (1 - k) ** 3))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, follow])
  return shown
}

const SIZE = { xs: 28, sm: 40, md: 52, lg: 64 } as const

/**
 * THE HARDWARE KNOB'S PROPORTIONS, per size (the Flute studio's mockup, 2026-12-06: "I want to have the mock UI layout
 * and style"): the lit arc's width, the cap's radius, how far its pointer reaches from the middle, where the pointer starts
 * along that (a share of it) and how thick it is.
 */
const LOOK = {
  xs: { band: 2.5, cap: 8, reach: 6, from: 0.4, line: 2, shadow: 'drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.45))' },
  sm: { band: 2.5, cap: 14, reach: 12, from: 0.44, line: 2, shadow: 'drop-shadow(0 4px 5px rgb(0 0 0 / 0.5))' },
  md: { band: 4, cap: 16, reach: 11, from: 0.46, line: 2.5, shadow: 'drop-shadow(0 5px 7px rgb(0 0 0 / 0.52))' },
  lg: { band: 4, cap: 22, reach: 16, from: 0.48, line: 3, shadow: 'drop-shadow(0 7px 9px rgb(0 0 0 / 0.55))' },
} as const

function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
}

function arc(cx: number, cy: number, r: number, from: number, to: number): string {
  if (Math.abs(to - from) < 0.01) return ''
  const [x0, y0] = polar(cx, cy, r, Math.min(from, to))
  const [x1, y1] = polar(cx, cy, r, Math.max(from, to))
  const large = Math.abs(to - from) > 180 ? 1 : 0
  return `M ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1}`
}

/**
 * A ROTARY CONTROL, as on a mixer or an effect: a 270-degree arc whose filled part is the value, a pointer at it, its
 * name above it and its value below. Dragged up or down (Shift for fine), stepped by the arrow keys (Page Up and Down for
 * ten steps, Home and End for the ends), set back to `defaultValue` by a double-click. A slider to assistive technology,
 * named by its label and read by its readout.
 *
 * `description` says what it does (the maintainer, 2026-12-13: "each knob should have tooltip explain about the knob"):
 * under its name and value in its tooltip and its name's, and to assistive technology as its description.
 *
 * `origin` is where the fill starts: the minimum for an amount, the middle for a boost or cut around zero.
 */
export function Knob({ value, min, max, step = 1, onChange, label, description, caption, abbr, oneLine = false, readout, defaultValue, origin, size = 'md', inline = false, bare = false, disabled, className }: {
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
  /** Its name, above it; its accessible name. */
  label: string
  /**
   * What it does, a sentence or two: its tooltip's second paragraph, under its name and value, and its accessible
   * description. Its name and value alone without it.
   */
  description?: string
  /** A shorter name shown above it in place of `label`, which is then its tooltip. */
  caption?: string
  /**
   * Its name in three characters or so ("Thr"), shown in place of the name above it only where that name does not fit its
   * column - so two neighbors' names never touch (the maintainer, 2026-12-06: "Only use abbreviations if the window width is
   * too narrow"). The knob needs a width of its own for it: a column it fills, not its name's width.
   */
  abbr?: string
  /** The name on one line, cut with an ellipsis if it must be, its full name its tooltip - for a narrow column. */
  oneLine?: boolean
  /** The value as it reads ("+1.5 dB", "2.0 s"); the number by default. */
  readout?: ReactNode
  /** What a double-click sets it back to. */
  defaultValue?: number
  /** Where the fill starts; the minimum by default. */
  origin?: number
  /** `lg` for a few big controls standing alone - Flute studio's simple view - its name and value a size up too. */
  size?: 'xs' | 'sm' | 'md' | 'lg'
  /** On one line - the dial, then its value - with its name as its tooltip: for a row with no room above and below. */
  inline?: boolean
  /**
   * The dial alone, its name and value its tooltip: for a pair whose names go without saying, a track's volume and balance
   * stacked beside its meter (the maintainer, 2026-12-05: "Use nobes without dB and balance letter").
   */
  bare?: boolean
  disabled?: boolean
  className?: string
}) {
  const drag = useRef<{ y: number; value: number } | null>(null)
  const [dragging, setDragging] = useState(false)
  const px = SIZE[size]
  const c = px / 2
  // Eased into a value it is set to, so a step of the wheel or a reset turns it rather than jumping.
  const at = START + SWEEP * useEased(knobFraction(value, min, max), dragging)
  const from = START + SWEEP * knobFraction(origin ?? min, min, max)
  // React's ids carry colons, which a url(#...) reference does not survive in every browser.
  const ownId = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const capId = `knob-cap${ownId}`
  const aboutId = `knob-about${ownId}`
  const text = typeof readout === 'string' ? readout : knobText(value)

  const set = (v: number) => {
    const next = knobStep(v, 0, min, max, step)
    if (next !== value) onChange(next)
  }
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { y: e.clientY, value }
    setDragging(true)
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    const range = DRAG_RANGE * (e.shiftKey ? 10 : 1)
    set(d.value + ((d.y - e.clientY) / range) * (max - min))
  }
  const onPointerUp = () => {
    drag.current = null
    setDragging(false)
  }
  // THE WHEEL turns it over the dial (the maintainer, 2026-12-05: "Mouse scroll culd changes the nobe value"), a fiftieth
  // of its range a notch, Shift a step; the page does not scroll under it. A listener of its own, since React's wheel
  // handler cannot keep the page from scrolling.
  const dialRef = useRef<HTMLDivElement>(null)
  const latest = useRef({ value, min, max, step, disabled, onChange })
  latest.current = { value, min, max, step, disabled, onChange }
  useEffect(() => {
    const el = dialRef.current
    if (!el) return
    let notch = 0
    const onWheel = (e: WheelEvent) => {
      const k = latest.current
      if (k.disabled || e.ctrlKey || e.metaKey) return
      e.preventDefault()
      notch += e.deltaY || e.deltaX
      if (Math.abs(notch) < WHEEL_NOTCH) return
      const dir = notch < 0 ? 1 : -1
      notch = 0
      const next = knobStep(k.value, dir * knobWheelSteps(k.min, k.max, k.step, e.shiftKey), k.min, k.max, k.step)
      if (next !== k.value) k.onChange(next)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    const steps: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }
    if (e.key in steps) set(knobStep(value, steps[e.key], min, max, step))
    else if (e.key === 'Home') set(min)
    else if (e.key === 'End') set(max)
    else return
    e.preventDefault()
  }

  // A HARDWARE KNOB (the mockup): the lit arc on its track at the rim, a gap, then a raised cap lit from above - its shadow
  // under it, a hairline of light on its top - and a short pointer near the cap's edge.
  const look = LOOK[size]
  const arcR = c - look.band / 2
  const [px1, py1] = polar(c, c, look.reach * look.from, at)
  const [px2, py2] = polar(c, c, look.reach, at)
  const dial = (
    <div
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={text}
      aria-disabled={disabled || undefined}
      aria-describedby={description ? aboutId : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      ref={dialRef}
      onDoubleClick={() => { if (!disabled && defaultValue !== undefined) set(defaultValue) }}
      className={cn('rounded-full focus-ring touch-none', disabled ? 'cursor-default' : 'cursor-ns-resize')}
      style={{ width: px, height: px }}
    >
      <svg width={px} height={px} viewBox={`0 0 ${px} ${px}`} aria-hidden="true" className="overflow-visible">
        <defs>
          <radialGradient id={capId} cx="50%" cy="28%" r="72%">
            <stop offset="0%" style={{ stopColor: 'rgb(var(--knob-cap-hi))' }} />
            <stop offset="60%" style={{ stopColor: 'rgb(var(--knob-cap-mid))' }} />
            <stop offset="100%" style={{ stopColor: 'rgb(var(--knob-cap-lo))' }} />
          </radialGradient>
        </defs>
        <path d={arc(c, c, arcR, START, START + SWEEP)} className="stroke-line" strokeWidth={look.band} fill="none" />
        <path d={arc(c, c, arcR, from, at)} className="stroke-brand-accent" strokeWidth={look.band} fill="none" />
        <circle cx={c} cy={c} r={look.cap} fill={`url(#${capId})`} stroke="rgb(255 255 255 / 0.07)" strokeWidth={1} style={{ filter: look.shadow }} />
        <line x1={px1} y1={py1} x2={px2} y2={py2} className="stroke-ink-primary" strokeWidth={look.line} strokeLinecap="round" />
      </svg>
      {description && <span id={aboutId} className="sr-only">{description}</span>}
    </div>
  )
  if (inline) {
    return (
      <Tooltip label={knobTip(label, description)}>
        <div className={cn('inline-flex items-center gap-1.5 select-none', disabled && 'opacity-50', className)}>
          {dial}
          <span className="data-readout min-w-10 text-xs text-brand-accent-legible">{readout ?? knobText(value)}</span>
        </div>
      </Tooltip>
    )
  }
  if (bare) {
    return (
      <Tooltip label={knobTip(`${label}: ${text}`, description)}>
        <div className={cn('inline-flex select-none', disabled && 'opacity-50', className)}>{dial}</div>
      </Tooltip>
    )
  }
  return (
    <div className={cn('inline-flex flex-col items-center select-none', size === 'lg' ? 'gap-1.5' : 'gap-1', disabled && 'opacity-50', className)}>
      {/* Its name above it and its value below, as a DAW's plug-in panel has them (the maintainer, 2026-12-04, of Studio
          One's: "see how Studio One place the title and the value"). Two lines are kept for the name, from its top, so a row
          of knobs whose names wrap differently still lines its knobs up, and a box's title lines up with the names. */}
      {oneLine || caption ? (
        <KnobTitle text={caption ?? label} abbr={abbr} tip={knobTip(label, description)} />
      ) : description ? (
        <Tooltip label={knobTip(label, description)} className="flex h-8 max-w-full items-start justify-center">
          <span className="text-center text-xs font-medium leading-tight text-ink-secondary"><span className="line-clamp-2">{label}</span></span>
        </Tooltip>
      ) : (
        <span className="flex h-8 items-start justify-center text-center text-xs font-medium leading-tight text-ink-secondary"><span className="line-clamp-2">{label}</span></span>
      )}
      {/* The dial says its name and value when the pointer rests on it (the maintainer, 2026-12-05: "Mouse hover on nobes
          should display tooltip"). */}
      <Tooltip label={knobTip(`${label}: ${text}`, description)}>{dial}</Tooltip>
      <span className={cn('data-readout whitespace-nowrap text-brand-accent-legible', size === 'lg' ? 'text-sm' : 'text-xs')}>{readout ?? knobText(value)}</span>
    </div>
  )
}

/**
 * A knob's tooltip: its name (and value), then what it does as a short paragraph in caption ink under it, kept to about 36
 * characters a line so it reads as a note rather than a banner. The name alone without a description.
 */
function knobTip(head: string, description?: string): ReactNode {
  if (!description) return head
  return (
    <>
      <span className="block font-medium">{head}</span>
      <span className="mt-1 block max-w-[36ch] text-ink-caption">{description}</span>
    </>
  )
}

/** Room kept either side of a knob's name before its abbreviation takes its place, px. */
const TITLE_ROOM = 4

/**
 * A knob's name over it on one line - its abbreviation where the name does not fit the knob's column with a little room to
 * spare, measured again whenever the column changes width.
 */
function KnobTitle({ text, abbr, tip }: { text: string; abbr?: string; tip: ReactNode }) {
  const box = useRef<HTMLSpanElement>(null)
  const full = useRef<HTMLSpanElement>(null)
  const [tight, setTight] = useState(false)
  useLayoutEffect(() => {
    const b = box.current
    const f = full.current
    if (!abbr || !b || !f || typeof ResizeObserver === 'undefined') return
    const check = () => setTight(f.offsetWidth > b.clientWidth - TITLE_ROOM)
    check()
    const watch = new ResizeObserver(check)
    watch.observe(b)
    return () => watch.disconnect()
  }, [abbr, text])
  const cls = 'block h-4 truncate text-center text-xs font-medium leading-4 text-ink-secondary'
  if (!abbr) {
    return (
      <Tooltip label={tip} className="max-w-full">
        <span className={cn(cls, 'max-w-full')}>{text}</span>
      </Tooltip>
    )
  }
  return (
    <Tooltip label={tip} fullWidth>
      <span ref={box} className={cn(cls, 'relative w-full')}>
        {tight ? abbr : text}
        {/* The whole name, unseen, measured against the column. */}
        <span ref={full} aria-hidden="true" className="invisible absolute left-0 top-0 whitespace-nowrap">{text}</span>
      </span>
    </Tooltip>
  )
}

/**
 * AN AUDIO METER, upright as on a mixer's channel strip or lying along a horizontal row. A `level` - a peak in dBFS -
 * fills from the bottom (the left) and turns warning near clipping and danger at it; a `reduction` - how many dB a stage
 * is taking off - hangs from the top (the right), in the secondary ink, as a compressor's gain-reduction meter does. It
 * moves with the readings it is given, as they come - no easing between them, which a meter read many times a second only
 * makes late (the maintainer, 2026-12-05: the meters "doesn't update fast enough"). Lying down, its word is under the bar's right end.
 */
export function LevelMeter({ db, kind = 'level', range = 12, label, height = 96, orientation = 'vertical', readout, compact = false, className }: {
  db: number | null | undefined
  kind?: 'level' | 'reduction'
  /** For a reduction: the dB a full meter stands for. */
  range?: number
  /** Its accessible name, and the word under (or before) it. */
  label: string
  /** Its length, px: upright its height; lying down it takes the width it is given. */
  height?: number
  orientation?: 'vertical' | 'horizontal'
  /** Lying down: the reading in words ("-12 dB"), under the bar's left end, opposite its word. */
  readout?: ReactNode
  /** Lying down: the bar alone, its word its accessible name only - for a row with no room under it. */
  compact?: boolean
  className?: string
}) {
  const fill = meterFill(db, kind, range)
  const tone = kind === 'reduction' ? 'bg-ink-secondary' : db != null && db > -1 ? 'bg-danger-solid' : db != null && db > -3 ? 'bg-warning-solid' : 'bg-brand-solid'
  if (orientation === 'horizontal') {
    // The bar on top and its word under its right end (the maintainer, 2026-12-04: "Bar top right, title below the bar,
    // right aligned"), so a stack of them reads down one edge.
    return (
      <div className={cn('flex min-w-0 flex-col items-stretch gap-1', className)}>
        <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fill * 100)}
          className="relative h-2 w-full overflow-hidden rounded-sm bg-surface-alt">
          <div className={cn('absolute inset-y-0', kind === 'reduction' ? 'right-0' : 'left-0', tone)}
            style={{ width: `${fill * 100}%` }} />
        </div>
        {!compact && (
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="data-readout text-ink-secondary">{readout}</span>
            <span className="truncate text-ink-caption">{label}</span>
          </div>
        )}
      </div>
    )
  }
  return (
    <div className={cn('inline-flex flex-col items-center gap-1', className)}>
      <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fill * 100)}
        className="relative w-2 overflow-hidden rounded-sm bg-surface-alt" style={{ height }}>
        <div className={cn('absolute inset-x-0', kind === 'reduction' ? 'top-0' : 'bottom-0', tone)}
          style={{ height: `${fill * 100}%` }} />
      </div>
      <span className="text-xs text-ink-caption">{label}</span>
    </div>
  )
}

/**
 * ONE METER FOR A STAGE (the maintainer, 2026-12-04: "we just need one bar for both volume and compression. Volume use
 * theme color, grow up, compression use amber, grow down. No need to use title"): an upright bar whose level fills from
 * the bottom in the theme color (danger at clipping) and whose gain reduction hangs from the top in amber, either or
 * both. Its name is its accessible name only. It moves with the readings it is given.
 */
export function StageMeter({ level, reduction, range = 12, label, height = 96, className }: {
  /** A peak in dBFS; undefined for a stage with no level to show. */
  level?: number | null
  /** A reduction in dB (zero or negative); undefined for a stage that takes nothing off. */
  reduction?: number | null
  /** The dB a full reduction stands for. */
  range?: number
  label: string
  height?: number
  className?: string
}) {
  const up = level === undefined ? 0 : meterFill(level, 'level')
  const down = reduction === undefined ? 0 : meterFill(reduction, 'reduction', range)
  const z = meterZones()
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((level === undefined ? down : up) * 100)}
      className={cn('relative w-2.5 shrink-0 overflow-hidden rounded-sm bg-surface-alt', className)} style={{ height }}>
      {/* The level shows its zones: the theme color, orange near full scale, red where it clips (meterZones) - only the
          part of it above each mark changes color. */}
      {level !== undefined && (
        <div className="absolute inset-x-0 bottom-0 overflow-hidden" style={{ height: `${up * 100}%` }}>
          <div className="absolute inset-x-0 bottom-0 flex flex-col-reverse" style={{ height: up > 0 ? `${100 / up}%` : 0 }}>
            <div className="bg-brand-solid" style={{ height: `${z.warn * 100}%` }} />
            <div className="bg-warning-solid" style={{ height: `${(z.danger - z.warn) * 100}%` }} />
            <div className="flex-1 bg-danger-solid" />
          </div>
        </div>
      )}
      {reduction !== undefined && <div className="absolute inset-x-0 top-0 bg-warning-solid" style={{ height: `${down * 100}%` }} />}
    </div>
  )
}

/**
 * A RADIAL METER, drawn as a knob is (the maintainer, 2026-12-04: "Radial VU meter (similar look as the nobes)"): the same
 * 270-degree arc, its `level` - a peak in dBFS - filling it from the start in the theme color, warning near clipping and
 * danger at it, and its `reduction` - the dB a stage takes off - running back from the end in amber, inside it. The
 * level reads in its middle. Either may be left out. It moves with the readings it is given; its name is its accessible
 * name only.
 */
export function RadialMeter({ level, reduction, range = 12, shift, shiftRange = 100, center, label, size = 'md', className }: {
  /** A peak in dBFS, null while nothing plays; undefined for a stage with no level to show. */
  level?: number | null
  /** A reduction in dB (zero or negative); undefined for a stage that takes nothing off. */
  reduction?: number | null
  /** The dB a full reduction stands for. */
  range?: number
  /**
   * A shift either way - a pitch correction in cents - filling the arc from its top, left for down and right for up;
   * undefined for a stage with none (shiftFill).
   */
  shift?: number | null
  /** The shift the half arc stands for. */
  shiftRange?: number
  /** Drawn in its middle in place of the reading - a stage's switch (the maintainer, 2026-12-05: "no need to show the numbers"). */
  center?: ReactNode
  label: string
  size?: 'sm' | 'md'
  className?: string
}) {
  const px = SIZE[size]
  const c = px / 2
  const r = c - 4
  const up = level === undefined ? 0 : meterFill(level, 'level')
  const down = reduction === undefined ? 0 : meterFill(reduction, 'reduction', range)
  const tone = level != null && level > -1 ? 'stroke-danger-solid' : level != null && level > -3 ? 'stroke-warning-solid' : 'stroke-brand-solid'
  const end = START + SWEEP
  const mid = START + SWEEP / 2
  const moved = shift === undefined ? 0 : shiftFill(shift, shiftRange)
  const text = level === undefined
    ? reduction == null || reduction > -0.5 ? '-' : `${Math.round(reduction)}`
    : level == null || level <= -60 ? '-' : `${Math.round(level)}`
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((level === undefined ? down : up) * 100)}
      className={cn('relative inline-flex select-none', className)} style={{ width: px, height: px }}>
      <svg width={px} height={px} viewBox={`0 0 ${px} ${px}`} aria-hidden="true">
        {center === undefined && <circle cx={c} cy={c} r={r - 5} className="fill-surface-alt" />}
        <path d={arc(c, c, r, START, end)} className="stroke-line" strokeWidth={3} fill="none" strokeLinecap="round" />
        {Math.abs(moved) > 0.005 && <path d={arc(c, c, r, mid, mid + (SWEEP / 2) * moved)} className="stroke-brand-solid" strokeWidth={3} fill="none" strokeLinecap="round" />}
        {up > 0.005 && <path d={arc(c, c, r, START, START + SWEEP * up)} className={tone} strokeWidth={3} fill="none" strokeLinecap="round" />}
        {down > 0.005 && <path d={arc(c, c, r - 4, end - SWEEP * down, end)} className="stroke-warning-solid" strokeWidth={2} fill="none" strokeLinecap="round" />}
      </svg>
      {center !== undefined
        ? <div className="absolute inset-0 flex items-center justify-center">{center}</div>
        : shift === undefined && <span className="data-readout absolute inset-0 flex items-center justify-center text-xs tracking-tight text-ink-secondary">{text}</span>}
    </div>
  )
}

/**
 * A LEVEL BAR, lying along a horizontal row as a DAW's track volume does (the maintainer, 2026-12-04: "This is horizontal
 * layout, so elements should be horizontal placement e.g. the volume bars"): its name before it, a thin bar with a
 * handle at the value, and the value after it. With `meter`, the track's live level fills the bar behind the handle;
 * without, the bar fills from `origin` to the value (a pan from the middle). A press on the bar moves the handle there and
 * a drag carries it (Shift for fine); the arrow keys step it (Page Up and Down ten steps, Home and End the ends); a
 * double-click sets it back to `defaultValue`. A slider to assistive technology, named by its label, read by its readout.
 */
export function LevelBar({ value, min, max, step = 1, onChange, label, readout, defaultValue, origin, meter, compact = false, disabled, className }: {
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
  label: string
  readout?: ReactNode
  defaultValue?: number
  /** Where the fill starts when there is no meter; the minimum by default. */
  origin?: number
  /** A live level, dBFS, shown in the bar; undefined for a bar with no meter. */
  meter?: number | null
  /** Its name not drawn - its tooltip and accessible name only - where the row has no room (a track header). */
  compact?: boolean
  disabled?: boolean
  className?: string
}) {
  const bar = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; value: number; width: number } | null>(null)
  const at = knobFraction(value, min, max)
  const from = knobFraction(origin ?? min, min, max)
  const text = typeof readout === 'string' ? readout : knobText(value)
  const set = (v: number) => {
    const next = knobStep(v, 0, min, max, step)
    if (next !== value) onChange(next)
  }
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const box = bar.current?.getBoundingClientRect()
    if (!box) return
    // A press on the handle carries it from where it is; a press on the bar puts it there first.
    const handle = box.left + at * box.width
    if (Math.abs(e.clientX - handle) > 8) {
      const v = faderValue((e.clientX - box.left) / box.width, min, max, step)
      set(v)
      drag.current = { x: e.clientX, value: v, width: box.width }
      return
    }
    drag.current = { x: e.clientX, value, width: box.width }
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    const scale = (e.shiftKey ? 0.1 : 1) / Math.max(1, d.width)
    set(d.value + (e.clientX - d.x) * scale * (max - min))
  }
  const onPointerUp = () => {
    drag.current = null
  }
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    const steps: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }
    if (e.key in steps) set(knobStep(value, steps[e.key], min, max, step))
    else if (e.key === 'Home') set(min)
    else if (e.key === 'End') set(max)
    else return
    e.preventDefault()
  }
  const level = meter === undefined ? null : meterFill(meter, 'level')
  const tone = meter != null && meter > -1 ? 'bg-danger-solid' : meter != null && meter > -3 ? 'bg-warning-solid' : 'bg-brand-solid'
  return (
    <div className={cn('flex min-w-0 items-center gap-2 select-none', disabled && 'opacity-50', className)} title={compact ? label : undefined}>
      {!compact && <span className="w-16 shrink-0 truncate text-xs font-medium text-ink-caption">{label}</span>}
      <div
        ref={bar}
        role="slider"
        aria-orientation="horizontal"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={text}
        aria-disabled={disabled || undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        onDoubleClick={() => { if (!disabled && defaultValue !== undefined) set(defaultValue) }}
        className={cn('relative h-5 min-w-16 flex-1 rounded-md focus-ring touch-none', disabled ? 'cursor-default' : 'cursor-ew-resize')}
      >
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-surface-alt" aria-hidden="true">
          {level != null ? (
            <div className={cn('absolute inset-y-0 left-0 transition-[width] duration-fast', tone)} style={{ width: `${level * 100}%` }} />
          ) : (
            <div className="absolute inset-y-0 bg-brand-solid/60" style={{ left: `${Math.min(from, at) * 100}%`, width: `${Math.abs(at - from) * 100}%` }} />
          )}
        </div>
        <div className="absolute top-1/2 h-4 w-2 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-line bg-surface-float shadow-card" aria-hidden="true"
          style={{ left: `${at * 100}%` }} />
      </div>
      <span className={cn('data-readout shrink-0 text-right text-xs text-ink-secondary', compact ? 'w-12' : 'w-14')}>{readout ?? knobText(value)}</span>
    </div>
  )
}

/** The cap's height, px: what the fader's travel is short of its height. */
const CAP = 14

/**
 * A FADER, upright, as on a mixing desk's channel strip: a slot, a cap at the value, the name and the value under it. A
 * press on the slot moves the cap there and a drag carries it (Shift for fine); the arrow keys step it (Page Up and Down
 * ten steps, Home and End the ends); a double-click sets it back to `defaultValue`. A slider to assistive technology,
 * named by its label and read by its readout. `children` stands beside the slot - a channel's LevelMeter.
 */
export function Fader({ value, min, max, step = 1, onChange, label, readout, defaultValue, height = 140, disabled, className, children }: {
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
  /** Its name, under it. */
  label: string
  /** The value as it reads ("-3.5 dB"); the number by default. */
  readout?: ReactNode
  /** What a double-click sets it back to. */
  defaultValue?: number
  /** The slot's height, px. */
  height?: number
  disabled?: boolean
  className?: string
  children?: ReactNode
}) {
  const slot = useRef<HTMLDivElement>(null)
  const drag = useRef<{ y: number; value: number } | null>(null)
  const travel = height - CAP
  const at = knobFraction(value, min, max)
  const text = typeof readout === 'string' ? readout : knobText(value)
  const set = (v: number) => {
    const next = knobStep(v, 0, min, max, step)
    if (next !== value) onChange(next)
  }
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const box = slot.current?.getBoundingClientRect()
    // A press on the cap carries it from where it is; a press on the slot puts it there first.
    if (box) {
      const capTop = box.top + (1 - at) * travel
      if (e.clientY < capTop || e.clientY > capTop + CAP) {
        const v = faderValue(1 - (e.clientY - box.top - CAP / 2) / travel, min, max, step)
        set(v)
        drag.current = { y: e.clientY, value: v }
        return
      }
    }
    drag.current = { y: e.clientY, value }
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    const scale = (e.shiftKey ? 0.1 : 1) / travel
    set(d.value + (d.y - e.clientY) * scale * (max - min))
  }
  const onPointerUp = () => {
    drag.current = null
  }
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    const steps: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }
    if (e.key in steps) set(knobStep(value, steps[e.key], min, max, step))
    else if (e.key === 'Home') set(min)
    else if (e.key === 'End') set(max)
    else return
    e.preventDefault()
  }
  return (
    <div className={cn('inline-flex flex-col items-center gap-1 select-none', disabled && 'opacity-50', className)}>
      <div className="flex items-stretch gap-2">
        <div
          ref={slot}
          role="slider"
          aria-orientation="vertical"
          tabIndex={disabled ? -1 : 0}
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          aria-valuetext={text}
          aria-disabled={disabled || undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
          onDoubleClick={() => { if (!disabled && defaultValue !== undefined) set(defaultValue) }}
          className={cn('relative w-7 rounded-md focus-ring touch-none', disabled ? 'cursor-default' : 'cursor-ns-resize')}
          style={{ height }}
        >
          <div className="absolute inset-y-1 left-1/2 w-1 -translate-x-1/2 rounded-full bg-surface-alt" aria-hidden="true" />
          <div className="absolute inset-x-0 rounded-sm border border-line bg-surface-float shadow-card" aria-hidden="true"
            style={{ top: (1 - at) * travel, height: CAP }}>
            <div className="absolute inset-x-1 top-1/2 h-px -translate-y-1/2 bg-ink-secondary" />
          </div>
        </div>
        {children}
      </div>
      <span className="text-xs font-medium text-ink-caption text-center leading-tight">{label}</span>
      <span className="data-readout text-xs text-ink-secondary">{readout ?? knobText(value)}</span>
    </div>
  )
}
