/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/toolFold.ts
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

/**
 * WHICH CALLS OF A RUN OF TOOL CALLS ARE DRAWN (the maintainer, 2026-12-14: "Show max 5 latest tool calls + a 'Show
 * more' on the top if total no. of tool calls is more than 5"): the five latest, and every earlier one still running;
 * the rest are behind a "Show more" row above them, which opens the whole run.
 *
 * `hidden` is how many are behind that row - the same number while the run is opened, so the row stays to fold it
 * again - and 0 when there is nothing to fold: five calls or fewer, or every earlier one still at work.
 */
export const TOOLS_SHOWN = 5

export interface ToolFold {
  shown: boolean[]
  hidden: number
}

export function toolFold(running: readonly boolean[], open: boolean): ToolFold {
  const from = running.length - TOOLS_SHOWN
  const folded = running.map((r, i) => i >= from || r)
  const hidden = folded.filter(s => !s).length
  return { shown: open ? running.map(() => true) : folded, hidden }
}
