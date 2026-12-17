/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/ContextMenu.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import type { IconButtonSize } from './iconButton'
import { MenuGroup } from './menu'
import { ActionMenu, MenuRow, Popover, type ActionMenuGroups, type ActionMenuItem, type Placement } from './Popover'
import { LONG_PRESS_MS, isEcho, isMenuKey, keyboardPoint, movedTooFar } from './contextGesture'
import { menuGroups } from './menuOrder'

/** Where a pointer menu opens, and whether the keyboard opened it (then focus goes into it). */
export interface MenuAt { x: number; y: number; keyboard?: boolean }

/** The groups that have a row, each with its rows. */
export function visibleGroups(groups: ActionMenuGroups): ActionMenuItem[][] {
  // What was left out dropped and the destructive rows last, in one group of their own (menuOrder.ts).
  return menuGroups(groups)
}

/**
 * A MENU WHERE THE POINTER IS - the right button's, a long press's, Shift+F10's - with the kit's panel and keyboard:
 * `ActionMenu`'s rows in its groups, anchored to a point rather than a button. `useContextMenu` opens one on an item;
 * a surface that works out its own groups per point (the karaoke editor's timeline) renders it directly.
 */
export function PointerMenu({ at, label, groups, onClose, returnFocusRef, widthClass = 'w-64' }: {
  at: MenuAt | null
  /** The menu's accessible name, translated - what it is the menu of. */
  label: string
  groups: ActionMenuGroups
  onClose: () => void
  /** Where focus goes back to on closing: the item it is the menu of. */
  returnFocusRef?: RefObject<HTMLElement | null>
  widthClass?: string
}) {
  const visible = visibleGroups(groups)
  // Kept for the exit, which shrinks back where it opened.
  const last = useRef<MenuAt>({ x: 0, y: 0 })
  if (at) last.current = at
  const point = at ?? last.current
  return (
    <Popover open={!!at && visible.length > 0} onOpenChange={open => { if (!open) onClose() }} placement="bottom-start" ariaLabel={label}
      widthClass={widthClass} panelClassName="max-h-[min(44rem,var(--float-room))]" enterOnOpen={!!at?.keyboard} returnFocusRef={returnFocusRef}
      // On the body: the item it is over may be a box of its own for anything fixed in it (a transformed card).
      trigger={({ ref }) => typeof document === 'undefined' ? null : createPortal(
        <span ref={ref} tabIndex={-1} aria-hidden="true" className="pointer-events-none fixed h-px w-px" style={{ left: point.x, top: point.y }} />,
        document.body,
      )}>
      {close => visible.map((group, i) => (
        <MenuGroup key={i}>
          {group.map(item => (
            <MenuRow key={item.label} icon={item.icon} title={item.label} tone={item.danger ? 'danger' : 'default'} disabled={!!item.disabled} disabledReason={item.disabled || undefined}
              onSelect={() => { close(); item.onSelect() }} />
          ))}
        </MenuGroup>
      ))}
    </Popover>
  )
}

/** Inside a text field the browser's own menu - cut, copy, paste, spelling - is the one wanted. */
function inEditable(t: EventTarget | null): boolean {
  if (!(t instanceof Element)) return false
  return !!t.closest('input:not([type=button]):not([type=checkbox]):not([type=radio]):not([type=submit]), textarea, [contenteditable=""], [contenteditable="true"]')
}

/** Text selected inside the item: the right button is for copying it. */
function selectionIn(el: HTMLElement): boolean {
  const s = typeof window === 'undefined' ? null : window.getSelection()
  if (!s || s.isCollapsed || s.rangeCount === 0) return false
  return el.contains(s.getRangeAt(0).commonAncestorContainer)
}

export interface ContextMenuHandle {
  /** On the item - a callback ref. The right button, a long press and Shift+F10 anywhere inside it open its menu. */
  ref: (el: HTMLElement | null) => void
  /** The menu; render it anywhere in the item's component (it is portaled). */
  menu: ReactNode
  /** The same groups behind a "..." button - the menu's visible twin, for a pointer that never thinks to right-click. */
  more: ReactNode
  /** Whether the menu is open, for an item that shows it is the one the menu is about. */
  open: boolean
  /** Opens it at a point - a surface that finds its item under the pointer itself. */
  openAt: (at: MenuAt) => void
}

/**
 * THE RIGHT-CLICK MENU OF AN ITEM (the maintainer, 2026-12-04: "We should try to use it as much as possible to
 * simplify the UI") - a song, a channel, a track, an agent, an approval, a question: its SECONDARY actions in one
 * menu, so the item shows only what it is and its primary action, which stays a click.
 *
 * IT HOLDS ONLY WHAT THE ITEM DOES NOT ALREADY SHOW (the maintainer, 2026-12-14: "right click menu should only contain
 * actions that's not already shown"): nothing a button, a switch or a click on the item does - its "..." is the one
 * exception, being this menu - and with nothing left there is no menu.
 *
 * Opens on the right button where the pointer is, on a long press of a finger (that press's click is swallowed), and
 * on Shift+F10 or the Menu key while focus is inside the item, where focus goes into the menu and comes back to where
 * it was. It leaves the browser's own menu where that is the one wanted: in a text field, over selected text, and with
 * Shift held. An item inside another item opens its own menu, not both. With no row to offer it opens nothing.
 *
 * `more` is its "..." twin with the same groups: the right button is a shortcut nobody is told about, so a list keeps
 * the twin where a person looks for actions (`HoverActions` shows it on hover and focus, and always on touch). `disabled`
 * turns both off - a row whose actions are icons on a wide screen and the "..." on a phone has a menu on the phone alone.
 */
export function useContextMenu({ label, groups, moreSize = 'sm', morePlacement, disabled = false }: {
  /** The menu's accessible name, translated - "Song actions", or the item's name. */
  label: string
  groups: ActionMenuGroups
  moreSize?: IconButtonSize
  morePlacement?: Placement
  disabled?: boolean
}): ContextMenuHandle {
  const [el, setEl] = useState<HTMLElement | null>(null)
  const [at, setAt] = useState<MenuAt | null>(null)
  const back = useRef<HTMLElement | null>(null)
  const has = !disabled && visibleGroups(groups).length > 0
  const hasRef = useRef(has)
  hasRef.current = has
  // The last opening by a finger or a key, which the browser's own menu event that follows it echoes.
  const echo = useRef<number | null>(null)

  const openAt = useCallback((next: MenuAt) => { if (hasRef.current) setAt(next) }, [])

  useEffect(() => {
    if (!el) return
    let press: { x: number; y: number; id: number; timer: number } | null = null
    const endPress = () => { if (press) { window.clearTimeout(press.timer); press = null } }
    const whereFocus = (): HTMLElement => {
      const a = document.activeElement
      return a instanceof HTMLElement && el.contains(a) ? a : el
    }

    const onContextMenu = (e: MouseEvent) => {
      if (!hasRef.current || e.defaultPrevented) return
      if (isEcho(echo.current, performance.now())) { e.preventDefault(); e.stopPropagation(); return }
      if (e.shiftKey || inEditable(e.target) || selectionIn(el)) return
      e.preventDefault()
      e.stopPropagation()
      back.current = whereFocus()
      setAt({ x: e.clientX, y: e.clientY })
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (!hasRef.current || e.defaultPrevented || !isMenuKey(e) || inEditable(e.target)) return
      e.preventDefault()
      e.stopPropagation()
      const from = whereFocus()
      back.current = from
      echo.current = performance.now()
      setAt({ ...keyboardPoint(from.getBoundingClientRect(), { width: window.innerWidth, height: window.innerHeight }), keyboard: true })
    }
    const onPointerDown = (e: PointerEvent) => {
      if (!hasRef.current || e.pointerType === 'mouse' || !e.isPrimary || inEditable(e.target)) return
      endPress()
      const x = e.clientX
      const y = e.clientY
      press = {
        x, y, id: e.pointerId,
        timer: window.setTimeout(() => {
          press = null
          echo.current = performance.now()
          back.current = whereFocus()
          setAt({ x, y })
        }, LONG_PRESS_MS),
      }
    }
    const onPointerMove = (e: PointerEvent) => {
      if (press && e.pointerId === press.id && movedTooFar(press, { x: e.clientX, y: e.clientY })) endPress()
    }
    // The click a long press ends with is not a click on the item.
    const onClick = (e: MouseEvent) => {
      if (isEcho(echo.current, performance.now()) && e.detail > 0) { e.preventDefault(); e.stopPropagation() }
    }
    el.addEventListener('contextmenu', onContextMenu)
    el.addEventListener('keydown', onKeyDown)
    el.addEventListener('pointerdown', onPointerDown)
    el.addEventListener('pointermove', onPointerMove)
    el.addEventListener('pointerup', endPress)
    el.addEventListener('pointercancel', endPress)
    el.addEventListener('click', onClick, true)
    // No callout over a link or a picture: the press is the menu's.
    const callout = el.style.getPropertyValue('-webkit-touch-callout')
    el.style.setProperty('-webkit-touch-callout', 'none')
    return () => {
      endPress()
      el.removeEventListener('contextmenu', onContextMenu)
      el.removeEventListener('keydown', onKeyDown)
      el.removeEventListener('pointerdown', onPointerDown)
      el.removeEventListener('pointermove', onPointerMove)
      el.removeEventListener('pointerup', endPress)
      el.removeEventListener('pointercancel', endPress)
      el.removeEventListener('click', onClick, true)
      el.style.setProperty('-webkit-touch-callout', callout)
    }
  }, [el])

  const menu = <PointerMenu at={has ? at : null} label={label} groups={groups} onClose={() => setAt(null)} returnFocusRef={back} />
  const more = has ? <ActionMenu label={label} groups={groups} size={moreSize} placement={morePlacement} /> : null
  return { ref: setEl, menu, more, open: has && at !== null, openAt }
}
