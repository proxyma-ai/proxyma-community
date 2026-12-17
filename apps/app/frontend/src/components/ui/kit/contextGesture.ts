/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/contextGesture.ts
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

/**
 * THE CONTEXT MENU'S GESTURES, as decisions (the maintainer, 2026-12-04: "We should try to use it as much as possible to
 * simplify the UI"): which key opens it, when a press is long, where a menu opened from the keyboard appears, and when
 * a second request for the same opening is the same opening - a long press on Android also fires the browser's own
 * `contextmenu`, and Shift+F10 fires a `keydown` and then a `contextmenu`. Pure, so they are tested without a DOM.
 */

/** How long a finger rests before the menu opens - the platforms' own long press. */
export const LONG_PRESS_MS = 500

/** How far a finger may drift, in CSS pixels, and still be pressing rather than scrolling. */
export const PRESS_SLOP = 10

/** Within this many milliseconds of an opening, another request is the same gesture's echo. */
export const ECHO_MS = 700

/** Shift+F10 and the Menu key - the keyboard's right click. */
export function isMenuKey(e: { key: string; shiftKey: boolean; ctrlKey?: boolean; altKey?: boolean; metaKey?: boolean }): boolean {
  if (e.ctrlKey || e.altKey || e.metaKey) return false
  return e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)
}

/** Whether a finger that went down at `from` and is now at `to` has moved: a scroll or a drag, not a press. */
export function movedTooFar(from: { x: number; y: number }, to: { x: number; y: number }, slop = PRESS_SLOP): boolean {
  return Math.hypot(to.x - from.x, to.y - from.y) > slop
}

/** Whether an opening request at `now` echoes the one at `last` (a long press and the browser's own menu event). */
export function isEcho(last: number | null, now: number, window = ECHO_MS): boolean {
  return last != null && now - last >= 0 && now - last < window
}

/**
 * Where a menu opened from the keyboard appears: under the start of the focused control, never further down than 40
 * pixels into it (a tall card's menu still opens by its title), inside the viewport.
 */
export function keyboardPoint(rect: { left: number; top: number; width: number; height: number }, viewport: { width: number; height: number }): { x: number; y: number } {
  const x = Math.min(Math.max(0, rect.left + Math.min(16, rect.width / 2)), Math.max(0, viewport.width - 8))
  const y = Math.min(Math.max(0, rect.top + Math.min(rect.height, 40)), Math.max(0, viewport.height - 8))
  return { x, y }
}
