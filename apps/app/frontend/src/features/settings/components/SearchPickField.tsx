import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Search, X } from 'lucide-react'
import {
  Field, FIELD_BASE, IconButton, List, ListRow, Presence, Spinner, TEXT, cn, exitingProps, fieldBorder, useFloating, useListbox,
  usePresence, MOTION_MS,
} from '@/components/ui/kit'
import { chosenRows, leavingValues, matchingOptions, type PickOption } from '../utils/searchPick'

// A row of the open list: 32px in the field's own text, inset 4px as the kit Combobox's rows.
const ROW = 'flex items-center gap-2 w-[calc(100%-0.5rem)] mx-1 rounded-md text-left px-2 py-2 touch:min-h-tap text-xs transition-colors'

export interface SearchPickWords {
  placeholder: string
  /** The open list when nothing matches what was typed. */
  noMatches: string
  /** The open list when there is nothing to choose at all. */
  noOptions: string
  /** Under the box while nothing is chosen. */
  noneChosen: string
  loading: string
  clear: string
  remove: (label: string) => string
}

/**
 * SEARCH, THEN CHOOSE (the maintainer, 2026-12-13, of a skill's connectors and tools: "Search the box and select. Only
 * selected tools/connectors listed below the box."). The box is a combobox with the kit's listbox keyboard (useListbox):
 * typing, a click or ArrowDown opens the list of what can still be chosen, the arrows move through it, Enter chooses,
 * Escape closes it (and then empties the box); a choice empties the box and keeps the caret in it for the next. Under the
 * box only what IS chosen, each row with its remove button, easing in and out; a quiet line while nothing is.
 *
 * Several values, so not the kit Combobox (free text, one value); app-local until a second consumer wants it.
 */
export function SearchPickField({
  label, description, options, chosen, onAdd, onRemove, words, disabled, loading, serverFiltered, onOpenChange, onQueryChange,
  labelOf, locale, className,
}: {
  label: ReactNode
  description?: ReactNode
  /** What can be chosen. With `serverFiltered`, already the matches for the query `onQueryChange` was last given. */
  options: readonly PickOption[]
  chosen: readonly string[]
  onAdd: (value: string) => void
  onRemove: (value: string) => void
  words: SearchPickWords
  /** Read-only, or not loaded yet: the box greyed and no remove buttons, the chosen list still shown. */
  disabled?: boolean
  loading?: boolean
  serverFiltered?: boolean
  onOpenChange?: (open: boolean) => void
  onQueryChange?: (query: string) => void
  /** A chosen value's label - the option's, else this, else the value itself. */
  labelOf?: (value: string) => string
  locale?: string
  /** On the field - `lg:flex-1 lg:min-h-0` lets the chosen list take the rest of a column and scroll inside it. */
  className?: string
}) {
  const [query, setQueryState] = useState('')
  const [open, setOpenState] = useState(false)
  const fieldRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const { mounted, exiting } = usePresence(open)
  const floating = useFloating(fieldRef, panelRef, { open, mounted, placement: 'bottom-start', matchWidth: true })

  const setQuery = (q: string) => { setQueryState(q); onQueryChange?.(q) }
  const setOpen = (next: boolean) => {
    if (next && disabled) return
    setOpenState(next)
    onOpenChange?.(next)
  }

  // A pointer pressed outside the box and its list closes the list.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (fieldRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const offered = loading ? [] : matchingOptions(options, chosen, query, !serverFiltered)

  const pick = (value: string) => {
    onAdd(value)
    setQuery('')
    setOpen(false)
    inputRef.current?.focus()
  }

  const list = useListbox({
    open,
    setOpen,
    count: offered.length,
    onPick: i => pick(offered[i].value),
    activateFirst: !!query.trim(),
  })

  // Rows taken away stay a moment, marked leaving, so they ease out where they stood.
  const [leaving, setLeaving] = useState<string[]>([])
  const before = useRef(chosen)
  const timers = useRef<number[]>([])
  useEffect(() => {
    const gone = leavingValues(before.current, chosen)
    before.current = chosen
    if (gone.length === 0) return
    setLeaving(prev => [...prev, ...gone])
    // Each batch ends on its own timer - a second removal inside the first one's exit must not keep the first for ever.
    timers.current.push(window.setTimeout(() => setLeaving(prev => prev.filter(v => !gone.includes(v))), MOTION_MS.base))
  }, [chosen])
  useEffect(() => () => timers.current.forEach(t => window.clearTimeout(t)), [])

  const optionLabel = (value: string) => options.find(o => o.value === value)?.label ?? labelOf?.(value) ?? value
  const rows = chosenRows(chosen, leaving, optionLabel, locale)

  return (
    <Field label={label} description={description} className={className}>
      {(id, aria) => (
        <div className="flex flex-col gap-2 lg:flex-1 lg:min-h-0">
          <div className="relative shrink-0" ref={fieldRef}>
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-disabled pointer-events-none" aria-hidden="true" />
            <input
              ref={inputRef}
              id={id}
              type="text"
              role="combobox"
              aria-autocomplete="list"
              autoComplete="off"
              {...aria}
              {...list.fieldProps}
              value={query}
              disabled={disabled}
              placeholder={words.placeholder}
              onChange={e => { setQuery(e.target.value); if (!open) setOpen(true) }}
              onClick={() => { if (!open) setOpen(true) }}
              onKeyDown={e => {
                // Escape closes an open list first (useListbox), then empties the box; an empty, closed box lets it
                // through to close the dialog.
                if (e.key === 'Escape' && !open && query) { e.preventDefault(); e.stopPropagation(); setQuery(''); return }
                list.onKeyDown(e)
                if (e.key === 'Escape' && open) e.stopPropagation()
              }}
              className={cn(FIELD_BASE, fieldBorder(undefined), 'pl-8 pr-8')}
            />
            {query && !disabled && (
              <button
                type="button"
                onClick={() => { setQuery(''); inputRef.current?.focus() }}
                aria-label={words.clear}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 touch:w-9 touch:h-9 rounded-full inline-flex items-center justify-center text-ink-disabled mouse:hover:text-ink-primary transition-colors focus-ring"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
          {mounted && createPortal(
            <div
              ref={panelRef}
              id={list.listId}
              role="listbox"
              {...exitingProps(exiting)}
              data-side={floating.side}
              style={floating.style}
              className={cn('fixed z-float surface-float border rounded-lg shadow-float overflow-hidden max-h-60 overflow-y-auto py-1 animate-dropdown', exiting && 'animate-pop-out')}
            >
              {loading && (
                <div className={cn(ROW, 'text-ink-caption')} role="presentation"><Spinner size="sm" />{words.loading}</div>
              )}
              {!loading && offered.length === 0 && (
                <div className={cn(ROW, 'text-ink-caption')} role="presentation">
                  {query.trim() ? words.noMatches : words.noOptions}
                </div>
              )}
              {offered.map((o, i) => (
                <div
                  key={o.value}
                  role="option"
                  aria-selected={false}
                  {...list.optionProps(i)}
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => pick(o.value)}
                  className={cn(ROW, 'cursor-pointer text-ink-secondary data-[active]:bg-ink-caption/10 data-[active]:text-ink-primary')}
                >
                  <span className="flex-1 min-w-0 truncate">{o.label}</span>
                  {o.caption && <span className={cn(TEXT.caption, 'shrink-0')}>{o.caption}</span>}
                </div>
              ))}
            </div>,
            document.body,
          )}
          <Presence show={chosen.length === 0 && leaving.length === 0}>
            <p className={TEXT.caption}>{words.noneChosen}</p>
          </Presence>
          {rows.length > 0 && (
            <List className="lg:flex-1 lg:min-h-0 lg:overflow-y-auto">
              {rows.map(row => (
                <Presence key={row.value} show={!row.leaving}>
                  <ListRow
                    className="py-1.5"
                    title={row.label}
                    action={disabled ? undefined : (
                      <IconButton icon={X} size="sm" label={words.remove(row.label)} onClick={() => onRemove(row.value)} />
                    )}
                  />
                </Presence>
              ))}
            </List>
          )}
        </div>
      )}
    </Field>
  )
}
