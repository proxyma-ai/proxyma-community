/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/TrackMore.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from './cn'
import { trackFit } from './filterFit'
import { useKitWords } from './kitWords'
import { MenuGroup } from './menu'
import { MenuRow, Popover } from './Popover'

/**
 * A TRACK OF CHOICES ON ONE LINE, AND WHAT DOES NOT FIT UNDER "MORE" (the maintainer, 2026-12-14: "Move controls that don't fit into the
 * "..." menu", then "Check and fix all other similar toolbars"): SubNavTabs, a SegmentedControl that says `fold`, and the Settings window's
 * row of tabs. They scrolled sideways with nothing but a fade to say there was more.
 */

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** The gap between two choices, and the track's inset and edge on both sides. */
const GAP = 2
const TRACK = 6
/** The More button's arrow with the space before it. */
const ARROW = 18

/** The box a track is measured in: one of its own (`flow-root`), so beside something floated - a section's message box - it has what is left. */
export const TRACK_ROOM = 'flow-root min-w-0'

/** How many of `count` choices stay, measured on an unseen copy of the track (TrackCopy) in the room the track has. */
export function useTrackFit(count: number, chosen: number, { gap = GAP, inset = TRACK, off = false }: { gap?: number; inset?: number; off?: boolean } = {}): {
  fit: number; room: RefObject<HTMLDivElement>; copy: RefObject<HTMLDivElement>
} {
  const room = useRef<HTMLDivElement>(null)
  const copy = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState(count)
  const measure = useCallback(() => {
    if (!room.current || !copy.current) return
    const widths = Array.from(copy.current.children).map(c => c.getBoundingClientRect().width)
    setFit(trackFit(widths.slice(0, count), widths[count] ?? 0, ARROW, chosen, Math.max(0, room.current.clientWidth - inset), gap))
  }, [count, chosen, gap, inset])
  useIsoLayoutEffect(() => {
    if (off) return
    measure()
    if (typeof ResizeObserver === 'undefined' || !room.current || !copy.current) return
    const watch = new ResizeObserver(measure)
    watch.observe(room.current)
    watch.observe(copy.current)
    return () => watch.disconnect()
  }, [measure, off])
  return { fit: off ? count : Math.min(fit, count), room, copy }
}

/**
 * The unseen copy a track is measured on: every choice and the More button at their own widths, no higher than nothing. It is in the flow,
 * so a track in a row of other things asks for the width of all its choices and gives way only where there is not that much.
 */
export function TrackCopy({ copyRef, items, itemClass, className, inset = TRACK }: {
  copyRef: RefObject<HTMLDivElement>
  items: readonly ReactNode[]
  itemClass: string
  className?: string
  inset?: number
}) {
  const words = useKitWords()
  return (
    <div aria-hidden="true" className="relative invisible h-0 overflow-hidden pointer-events-none" style={{ paddingInline: inset / 2 }}>
      <div ref={copyRef} className={cn('flex w-max items-center gap-0.5', className)}>
        {items.map((item, i) => <span key={i} className={cn('shrink-0', itemClass)}>{item}</span>)}
        {/* Out of the copy's own width, which is what the track asks for: More is there only where there is less. */}
        <span className={cn('shrink-0', itemClass, 'absolute')}><MoreWords>{words.more}</MoreWords></span>
      </div>
    </div>
  )
}

function MoreWords({ children, open = false }: { children: ReactNode; open?: boolean }) {
  return <><span className="truncate">{children}</span><ChevronDown size={14} aria-hidden="true" className={cn('-ml-0.5 shrink-0 transition-transform', open && 'rotate-180')} /></>
}

export interface TrackChoice {
  key: string
  label: ReactNode
  /** What the track itself says of it, where that is not its label: an icon whose name is the label. */
  onTrack?: ReactNode
  icon?: ReactNode
  trailing?: ReactNode
  disabled?: boolean
}

/** The track's last choice: what did not fit, as a menu - named by the chosen one, in its fill, while that one is in it. */
export function TrackMore({ choices, chosen, onChoose, itemClass, onClass, offClass }: {
  choices: readonly TrackChoice[]
  chosen: string | null
  onChoose: (key: string) => void
  /** A choice's own classes on this track; with the chosen one's, or the others'. */
  itemClass: string
  onClass: string
  offClass: string
}) {
  const words = useKitWords()
  const here = choices.find(c => c.key === chosen)
  return (
    <Popover
      placement="bottom-end"
      ariaLabel={words.more}
      trigger={({ open, toggle, ref }) => (
        <button ref={ref} type="button" aria-haspopup="menu" aria-label={here && typeof here.label === 'string' ? `${words.more}: ${here.label}` : undefined} aria-expanded={open} onClick={toggle}
          className={cn('animate-fade-in', itemClass, 'min-w-0 shrink', here ? onClass : offClass)}>
          <MoreWords open={open}>{here ? here.onTrack ?? here.label : words.more}</MoreWords>
        </button>
      )}
    >
      {close => (
        <MenuGroup>
          {choices.map(c => (
            <MenuRow key={c.key} role="menuitemradio" icon={c.icon} title={c.label} disabled={c.disabled}
              tone={c.key === chosen ? 'active' : 'default'} trailing={c.key === chosen ? 'check' : c.trailing}
              onSelect={() => { close(); onChoose(c.key) }} />
          ))}
        </MenuGroup>
      )}
    </Popover>
  )
}
