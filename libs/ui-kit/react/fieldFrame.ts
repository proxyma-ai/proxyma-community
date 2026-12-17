'use client'

import { createContext, useContext } from 'react'

/**
 * WHETHER A CLICK-TO-EDIT TEXT IS A FIELD'S CONTROL (the maintainer, 2026-12-12: "There are still inconsistent text
 * boxes. This must have the border and background just like the other text boxes."). `Field` sets it for what it
 * draws under its name, so an `EditableText` there draws a field's box at rest (`framed`) without every caller
 * remembering to ask; a `ListRow` clears it, since a row's title or caption is text in a list, not a box. An
 * `EditableText`'s own `framed` still wins.
 */
export const FieldFrameContext = createContext(false)

export function useFieldFrame(): boolean {
  return useContext(FieldFrameContext)
}
