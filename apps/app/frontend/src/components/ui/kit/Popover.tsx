/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/Popover.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import type { ReactNode, RefObject } from 'react'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronRight, Lock, MoreHorizontal } from 'lucide-react'
import { cn } from './cn'
import { iconButton, type IconButtonSize } from './iconButton'
import { place, type Place, type Placement } from './floating'
import { MenuGroup, menuRow, type MenuTone } from './menu'
import { exitingProps, usePresence } from './motion'
import { focusTrigger, useMenuFocus } from './useMenuFocus'
import { menuGroups } from './menuOrder'
import { Tooltip } from './Tooltip'

export type { Placement } from './floating'

/** One layer for every floating panel, above dialogs (a menu opened inside a dialog must be on top). */
export const FLOATING_Z = 'z-float'

/** The panel of every popover and menu - `MENU_PANEL`'s surface, `border-line/45`, `rounded-lg`. */
export const POPOVER_PANEL = 'surface-float border rounded-lg shadow-float overflow-hidden animate-dropdown'

export interface PopoverProps {
  /** The anchor. Give it `aria-expanded={open}` and `aria-haspopup` as fits. */
  trigger: (args: { open: boolean; toggle: () => void; ref: (el: HTMLElement | null) => void }) => ReactNode
  /** The panel's content; `close` dismisses it. */
  children: (close: () => void) => ReactNode
  placement?: Placement
  /** Panel width class - `w-56` by default, the menus' width. */
  widthClass?: string
  panelClassName?: string
  role?: 'menu' | 'dialog' | 'listbox'
  ariaLabel?: string
  /** Controlled open state, for a panel the page opens by itself (a mention list as you type). */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Close on a scroll outside the panel - the anchor has moved away. On for menus in lists. */
  closeOnScroll?: boolean
  /**
   * The menus' keyboard (`useMenuFocus`) - on for `role="menu"`, off otherwise. Off for a list a
   * text field drives itself while the person types (the composer's mentions).
   */
  menuKeys?: boolean
  /** Into the menu on opening, wherever focus was (`useMenuFocus`'s `enter`) - a context menu opened from the keyboard. */
  enterOnOpen?: boolean
  /** Where focus goes back to when that is not the trigger (`useMenuFocus`'s `returnRef`) - a context menu's item. */
  returnFocusRef?: RefObject<HTMLElement | null>
}

/**
 * A FLOATING PANEL ANCHORED TO A TRIGGER, portaled to the body. The kit's `MenuSurface` positions
 * its panel absolutely under the trigger, which is right in a header and wrong in anything that
 * clips or scrolls - a dialog's list, a composer at the bottom of the window. Five panels in chat
 * and three in Sources were built by hand for that reason, each with its own outside-click and
 * none with the same Escape contract. This is the one: outside pointer and Escape close it, Escape
 * is marked handled (`preventDefault`) so the dialog beneath stays open, and it flips to fit.
 *
 * A `menu` (the default role) has the menus' keyboard, `useMenuFocus`: opened from the keyboard,
 * focus moves onto the checked row or the first; the arrows, Home/End and typing move between
 * rows; Escape and Tab close it and return focus to the trigger. A panel the page drives from a
 * text field (the composer's mention list, whose editor keeps the arrows) passes `menuKeys={false}`.
 */
export function Popover({
  trigger, children, placement = 'bottom-end', widthClass = 'w-56', panelClassName, role = 'menu', ariaLabel,
  open: controlled, onOpenChange, closeOnScroll = true, menuKeys, enterOnOpen, returnFocusRef,
}: PopoverProps) {
  const [own, setOwn] = useState(false)
  const open = controlled ?? own
  const setOpen = useCallback((v: boolean) => { if (controlled === undefined) setOwn(v); onOpenChange?.(v) }, [controlled, onOpenChange])
  const [pos, setPos] = useState<Place | null>(null)
  const anchorRef = useRef<HTMLElement | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  // Kept for its exit, where it stays where it was: the position is dropped only once it is gone.
  const { mounted, exiting } = usePresence(open)

  const measure = useCallback(() => {
    const a = anchorRef.current
    const p = panelRef.current
    if (!a) return
    setPos(place(a.getBoundingClientRect(), { width: p?.offsetWidth ?? 224, height: p?.offsetHeight ?? 0 }, placement))
  }, [placement])

  useLayoutEffect(() => {
    if (open) measure()
    else if (!mounted) setPos(null)
  }, [open, mounted, measure])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (anchorRef.current?.contains(t) || panelRef.current?.contains(t)) return
      // A press in ANOTHER floating panel - a Select's list opened from inside this one (FilterRow's More) - is a
      // press in this panel's own work, as the scroll rule below says of a scroll there.
      if (t instanceof Element && t.closest('[data-floating-panel]')) return
      setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      // A panel opened from inside this one (a chip's panel inside a "..." panel) closes first, and this one on the next Escape: the
      // later one is the later element, and its own listener hears the key after this one's.
      const top = Array.from(document.querySelectorAll('[data-floating-panel]')).pop()
      if (e.key === 'Escape' && panelRef.current && top && top !== panelRef.current && !panelRef.current.contains(top)) return
      if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); setOpen(false); if (returnFocusRef?.current) focusTrigger(returnFocusRef.current); else anchorRef.current?.focus() }
    }
    // Focusing a half-hidden trigger scrolls it into view; that scroll must not shut the panel the
    // same click opened.
    const openedAt = performance.now()
    const onScroll = (e: Event) => {
      if (panelRef.current?.contains(e.target as Node)) return
      // A scroll inside ANOTHER floating panel moves nothing this one is anchored to - a submenu
      // opened from this menu (the composer's skills list, portaled beside it) scrolled its list,
      // and this menu took it for the page moving away and closed, taking the submenu with it.
      if (e.target instanceof Element && e.target.closest('[data-floating-panel]')) return
      // ONLY A SCROLL THAT MOVES THE ANCHOR closes it (the maintainer, 2026-12-10, of Karaoke video's Tempo panel: "This modal
      // just auto close after a few seconds" - the song played, and the timeline and the line list beside it scrolled to
      // follow it, both nowhere near the chip the panel hangs from). A list or a timeline elsewhere scrolling only re-measures.
      const target = e.target
      const movesAnchor = target === document || target === document.documentElement || target === document.body
        || (target instanceof Node && !!anchorRef.current && target.contains(anchorRef.current))
      if (!closeOnScroll || !movesAnchor || performance.now() - openedAt < 300) { measure(); return }
      setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', measure)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', measure)
    }
  }, [open, measure, setOpen, closeOnScroll, returnFocusRef])

  const onMenuKeyDown = useMenuFocus(panelRef, {
    open,
    ready: pos !== null,
    triggerRef: anchorRef,
    close: () => setOpen(false),
    enabled: menuKeys ?? role === 'menu',
    enter: enterOnOpen,
    returnRef: returnFocusRef,
  })

  return (
    <>
      {trigger({ open, toggle: () => setOpen(!open), ref: el => { anchorRef.current = el } })}
      {mounted && createPortal(
        <div
          ref={panelRef}
          role={role}
          data-floating-panel=""
          aria-label={ariaLabel}
          {...exitingProps(exiting)}
          // Which way it opened, so it grows out of (and shrinks back into) its anchor's side.
          data-side={pos?.bottom !== undefined ? 'top' : 'bottom'}
          style={pos ?? { visibility: 'hidden', top: 0, left: 0 }}
          // The scroll comes AFTER POPOVER_PANEL: its `overflow-hidden` is a later `overflow`, which
          // twMerge lets drop an earlier `overflow-y-auto`, and every capped panel then clipped its
          // rows - a long @ list could be neither scrolled nor arrowed through (2026-10-07).
          className={cn('fixed max-w-[calc(100vw-1rem)] max-h-[min(24rem,var(--float-room,24rem))]', FLOATING_Z, POPOVER_PANEL, 'overflow-y-auto', widthClass, panelClassName, exiting && 'animate-pop-out')}
          onClick={e => e.stopPropagation()}
          onKeyDown={onMenuKeyDown}
        >
          {children(() => setOpen(false))}
        </div>,
        document.body,
      )}
    </>
  )
}

/**
 * A menu row with a glyph, a title, an optional description line, and a trailing mark - a check
 * for the chosen one, a chevron for a submenu, a lock for something the plan does not include.
 * Built on `menuRow()`, so it is every other menu's row. `tone="brand"` is "Create new...".
 */
export function MenuRow({ icon, title, description, trailing, tone = 'default', onSelect, disabled, disabledReason, role = 'menuitem' }: {
  icon?: ReactNode
  title: ReactNode
  description?: ReactNode
  /**
   * WHY the row cannot be chosen now, translated: its tooltip while it is disabled (the maintainer, 2026-12-14: "Disabled items must
   * have tooltip saying why") - the row keeps its hover and the arrow keys' focus for it. A finger has no tooltip: there it is said
   * under the title.
   */
  disabledReason?: ReactNode
  trailing?: 'check' | 'chevron' | 'lock' | ReactNode
  tone?: MenuTone | 'brand' | 'locked'
  onSelect: () => void
  disabled?: boolean
  /** `menuitemcheckbox` for one of several choices that toggle (a column's filter values), checked by `trailing="check"`. */
  role?: 'menuitem' | 'menuitemradio' | 'menuitemcheckbox' | 'option'
}) {
  const kitTone: MenuTone = tone === 'brand' || tone === 'locked' ? 'default' : tone
  const reasonId = useId()
  const why = disabled && disabledReason ? disabledReason : null
  const row = (
    <button
      type="button"
      role={role}
      aria-checked={role === 'menuitemradio' || role === 'menuitemcheckbox' ? trailing === 'check' : undefined}
      // With a reason it is aria-disabled, so it can be pointed at and reached; a press on it does nothing.
      disabled={disabled && !why}
      aria-disabled={why ? true : undefined}
      aria-describedby={why ? reasonId : undefined}
      onClick={why ? e => e.stopPropagation() : onSelect}
      className={cn(
        menuRow(kitTone),
        'disabled:opacity-50 disabled:pointer-events-none',
        why && 'cursor-not-allowed opacity-50 mouse:hover:bg-transparent',
        description && 'items-start',
        tone === 'brand' && 'text-brand-legible mouse:hover:text-brand-legible',
        tone === 'locked' && 'text-ink-disabled',
      )}
    >
      {/* A danger row's glyph is the row's red, as Sign out's and Quit's are in the account menus (2026-11-10, the UI review). */}
      {icon && <span className={cn('shrink-0 flex items-center text-ink-caption [&>svg]:w-4 [&>svg]:h-4', description && 'mt-0.5', tone === 'brand' && 'text-brand-legible', tone === 'danger' && 'text-danger')}>{icon}</span>}
      <span className="flex-1 min-w-0">
        <span className="block truncate">{title}</span>
        {description && <span className="block text-xs text-ink-caption whitespace-normal">{description}</span>}
        {why && <span id={reasonId} className="hidden touch:block text-xs text-ink-caption whitespace-normal">{why}</span>}
      </span>
      {trailing === 'check' ? <Check size={14} className="shrink-0 text-brand-legible" aria-hidden="true" />
        : trailing === 'chevron' ? <ChevronRight size={14} className="shrink-0 text-ink-caption" aria-hidden="true" />
          : trailing === 'lock' ? <Lock size={12} className="shrink-0 text-ink-disabled" aria-hidden="true" />
            : trailing}
    </button>
  )
  return why ? <Tooltip label={why} fullWidth>{row}</Tooltip> : row
}

/** The line a menu shows when it has no rows ("No skills yet"). */
export function MenuEmpty({ children }: { children: ReactNode }) {
  return <p className="px-4 py-2 text-xs text-ink-caption">{children}</p>
}

export interface ActionMenuItem {
  label: string
  icon?: ReactNode
  onSelect: () => void
  danger?: boolean
  /** WHY it cannot be chosen now, translated - or nothing where it can: an item is never disabled without saying why (MenuRow's tooltip). */
  disabled?: string | false | null
}

/** Groups of rows, divided by hairlines. A falsy entry is dropped, so call sites can inline conditions. */
export type ActionMenuGroups = Array<Array<ActionMenuItem | false | null | undefined>>

/**
 * THE "MORE" MENU - a row's or a dialog header's overflow: an icon-only trigger (`MoreHorizontal`)
 * and a Popover of grouped rows. It was the source dialog's own, the only hand-made menu that got
 * placement and Escape right, so it is everybody's now.
 */
export function ActionMenu({ label, groups, size = 'md', placement = 'bottom-end' }: {
  /** The trigger's accessible name, translated. */
  label: string
  groups: ActionMenuGroups
  size?: IconButtonSize
  placement?: Placement
}) {
  // What was left out dropped and the destructive rows last, in one group of their own (menuOrder.ts).
  const visible = menuGroups(groups)
  if (visible.length === 0) return null
  return (
    <Popover
      placement={placement}
      ariaLabel={label}
      trigger={({ open, toggle, ref }) => (
        <button
          ref={ref}
          type="button"
          aria-label={label}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={e => { e.stopPropagation(); toggle() }}
          className={open ? cn(iconButton(size, null), 'text-ink-primary') : iconButton(size)}
        >
          <MoreHorizontal size={16} aria-hidden="true" />
        </button>
      )}
    >
      {close => visible.map((group, gi) => (
        <MenuGroup key={gi}>
          {group.map(item => (
            <MenuRow
              key={item.label}
              icon={item.icon}
              title={item.label}
              tone={item.danger ? 'danger' : 'default'}
              disabled={!!item.disabled}
              disabledReason={item.disabled || undefined}
              onSelect={() => { close(); item.onSelect() }}
            />
          ))}
        </MenuGroup>
      ))}
    </Popover>
  )
}
