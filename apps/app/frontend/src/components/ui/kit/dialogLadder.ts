/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/dialogLadder.ts
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

/**
 * THE DIALOG LADDER: the only sizes a dialog comes in, in four apps (the maintainer, 2026-12-13: "Check all modals in the
 * entire app, make different normalized modal size, and 'snap' modals to the nearest normalized size. This to have
 * consistent modal design."). Six steps, by what a dialog holds; each has a width, a floor and a ceiling.
 *
 *   step   holds                                                   width    at least tall   at most tall
 *   sm     a confirmation, an alert                                28rem    19rem           42rem
 *   md     a one-column form, a notice                             32rem    21.5rem         48rem
 *   lg     a detail, a list, a transcript (a tool call, a source)  48rem    32rem           56rem
 *   form   a two-column form; the Settings window                  64rem    43rem           56rem
 *   wide   an editor (skills, a song's export)                     80rem    54rem           64rem
 *   full   a viewer, a canvas (a file preview, the graph)          96rem    64rem           64rem
 *
 * THE SHAPE IS TWO TO THREE (the maintainer, 2026-12-14, of a settings window twice as wide as it was tall: "Modals should have
 * reasonable ratio, try to aim to 2:3"): a step's floor is two thirds of its width, so a dialog with little in it is no strip, and
 * its ceiling at most one and a half times its width, so one with much in it is no ribbon. Only a window too short for the floor
 * makes a dialog flatter than that.
 *
 * THE RULES. A dialog is its step's width, down to the window's less a margin - the floor then two thirds of the window's width.
 * Content shorter than the floor keeps the floor - the body takes the rest. Content taller than the ceiling (or the window less its
 * margin) scrolls VERTICALLY in the body; nothing in a dialog ever scrolls sideways - what is too wide wraps. `fill` makes a dialog
 * one height from the first frame (a list, an editor, a result still coming), so it never changes size as content arrives: its floor
 * from `form` up, where an editor lies two to three, and its ceiling under it, where a transcript is read down a column.
 *
 * Nothing else: no dialog is given a width or a height of its own (tools/ci/dialogSizes.test.mjs fails on one), and the
 * Settings windows are steps of this ladder too (Settings.tsx: the window `form`, an add-on's too, an editor's `full`).
 * The class strings are written out whole so Tailwind finds them; dialogLadder.test.ts holds each to its numbers.
 *
 * Plain .ts, so `node --test` reaches it.
 */

export type DialogSize = 'sm' | 'md' | 'lg' | 'form' | 'wide' | 'full'

export interface DialogStep {
  /** What a dialog of this step holds - the documentation's words. */
  holds: string
  /** Its width, in rem, at its widest. */
  width: number
  /** The least it is tall, in rem, however little it holds. */
  minHeight: number
  /** The most it is tall, in rem; a `fill` dialog up to `lg` is this tall, a wider one its floor. */
  maxHeight: number
}

export const DIALOG_LADDER: Record<DialogSize, DialogStep> = {
  sm: { holds: 'a confirmation, an alert', width: 28, minHeight: 19, maxHeight: 42 },
  md: { holds: 'a one-column form, a notice', width: 32, minHeight: 21.5, maxHeight: 48 },
  lg: { holds: 'a detail, a list, a transcript', width: 48, minHeight: 32, maxHeight: 56 },
  form: { holds: 'a two-column form; the Settings window', width: 64, minHeight: 43, maxHeight: 56 },
  wide: { holds: 'an editor', width: 80, minHeight: 54, maxHeight: 64 },
  full: { holds: 'a viewer, a canvas', width: 96, minHeight: 64, maxHeight: 64 },
}

export const DIALOG_SIZES = Object.keys(DIALOG_LADDER) as DialogSize[]

/**
 * The step's width. The two-column and wider steps are narrower below `lg` (a two-column form is one column there), and
 * every step is `w-full` under it, so the window's width less the overlay's margin is the real limit on a small screen.
 */
export const DIALOG_WIDTH: Record<DialogSize, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-3xl',
  form: 'max-w-2xl lg:max-w-5xl',
  wide: 'max-w-3xl lg:max-w-[80rem]',
  full: 'max-w-3xl lg:max-w-[96rem]',
}

/**
 * The step's floor: never more than the window less its margin, and on a window narrower than the step two thirds of ITS width. The
 * steps that are narrower below `lg` have the narrower width's floor there.
 */
export const DIALOG_MIN_HEIGHT: Record<DialogSize, string> = {
  sm: 'min-h-[min(19rem,max(16rem,66.67vw),calc(100dvh-3rem))]',
  md: 'min-h-[min(21.5rem,max(16rem,66.67vw),calc(100dvh-3rem))]',
  lg: 'min-h-[min(32rem,max(16rem,66.67vw),calc(100dvh-3rem))]',
  form: 'min-h-[min(28rem,max(16rem,66.67vw),calc(100dvh-3rem))] lg:min-h-[min(43rem,max(16rem,66.67vw),calc(100dvh-3rem))]',
  wide: 'min-h-[min(32rem,max(16rem,66.67vw),calc(100dvh-3rem))] lg:min-h-[min(54rem,max(16rem,66.67vw),calc(100dvh-3rem))]',
  full: 'min-h-[min(32rem,max(16rem,66.67vw),calc(100dvh-3rem))] lg:min-h-[min(64rem,max(16rem,66.67vw),calc(100dvh-3rem))]',
}

/** The step's ceiling, never more than the window less its margin. */
export const DIALOG_MAX_HEIGHT: Record<DialogSize, string> = {
  sm: 'max-h-[min(calc(100dvh-3rem),42rem)]',
  md: 'max-h-[min(calc(100dvh-3rem),48rem)]',
  lg: 'max-h-[min(calc(100dvh-3rem),56rem)]',
  form: 'max-h-[min(calc(100dvh-3rem),56rem)]',
  wide: 'max-h-[min(calc(100dvh-3rem),64rem)]',
  full: 'max-h-[min(calc(100dvh-3rem),64rem)]',
}

/** A `fill` dialog's height from the first frame: its ceiling up to `lg`, from `form` its floor - two to three. */
export const DIALOG_FILL_HEIGHT: Record<DialogSize, string> = {
  sm: 'h-[min(calc(100dvh-3rem),42rem)]',
  md: 'h-[min(calc(100dvh-3rem),48rem)]',
  lg: 'h-[min(calc(100dvh-3rem),56rem)]',
  form: 'h-[min(calc(100dvh-3rem),43rem)]',
  wide: 'h-[min(calc(100dvh-3rem),54rem)]',
  full: 'h-[min(calc(100dvh-3rem),64rem)]',
}

/** The step a width (rem) snaps to: the nearest, the wider of two as near. */
export function nearestStep(widthRem: number): DialogSize {
  let best: DialogSize = 'sm'
  for (const size of DIALOG_SIZES) {
    const d = Math.abs(DIALOG_LADDER[size].width - widthRem)
    const bestD = Math.abs(DIALOG_LADDER[best].width - widthRem)
    if (d < bestD || (d === bestD && DIALOG_LADDER[size].width > DIALOG_LADDER[best].width)) best = size
  }
  return best
}
