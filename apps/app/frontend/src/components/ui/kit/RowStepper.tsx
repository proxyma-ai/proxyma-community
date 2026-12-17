/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/RowStepper.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import { useEffect, useRef } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from './cn'
import { IconButton } from './IconButtons'
import { rowPlace, stepRow } from './rowStep'

/**
 * PREVIOUS AND NEXT IN A ROW'S DIALOG, AND WHERE IT IS (from the review of a third-party kit, 2026-12-05): a list reviewed
 * one row after another without closing the dialog - the row before and after the one shown, over the rows the list
 * shows now, and "3 of 41". A row that has just left the list (its filter no longer keeps it) keeps its place: Next opens
 * the row now there (rowStep.ts). Alt+ArrowUp and Alt+ArrowDown step while it is shown, except in a field. Its buttons
 * are icons with no background; its words are passed translated.
 */
export function RowStepper<K>({ ids, current, onGo, labels, className }: {
  /** The rows the list shows now, in its order. */
  ids: readonly K[]
  current: K
  onGo: (id: K) => void
  labels: { previous: string; next: string; place: (n: number, of: number) => string }
  className?: string
}) {
  const last = useRef(-1)
  const at = ids.indexOf(current)
  if (at >= 0) last.current = at
  const prev = stepRow(ids, current, -1, last.current)
  const next = stepRow(ids, current, 1, last.current)
  const place = rowPlace(ids, current)
  const go = useRef<(dir: 1 | -1) => void>(() => undefined)
  go.current = dir => {
    const s = dir > 0 ? next : prev
    if (s.id != null) onGo(s.id)
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return
      const el = e.target as HTMLElement | null
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return
      e.preventDefault()
      go.current(e.key === 'ArrowDown' ? 1 : -1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return (
    <div className={cn('inline-flex items-center gap-1', className)}>
      <IconButton icon={ChevronUp} size="sm" label={labels.previous} tooltip={`${labels.previous} (Alt+Up)`} disabled={prev.id == null} onClick={() => go.current(-1)} />
      <IconButton icon={ChevronDown} size="sm" label={labels.next} tooltip={`${labels.next} (Alt+Down)`} disabled={next.id == null} onClick={() => go.current(1)} />
      <span aria-live="polite" className="min-w-12 text-xs tabular-nums text-ink-caption">{place ? labels.place(place.n, place.of) : ''}</span>
    </div>
  )
}
