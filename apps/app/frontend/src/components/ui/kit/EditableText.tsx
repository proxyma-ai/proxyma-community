/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/EditableText.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import { useEffect, useRef, useState, type ElementType, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { Button } from './Button'
import { cn } from './cn'
import { FadeSwap } from './FadeSwap'
import { useKitWords } from './kitWords'
import { Presence } from './Presence'
import { Caption } from './Text'
import { Tooltip } from './Tooltip'
import { caretAt, editorRows, keyAction, settleChecked } from './clickToEdit'
import { useFieldFrame } from './fieldFrame'

/**
 * The same box in both states, so starting to edit moves nothing: a border that shows only when it means something. It
 * reaches 8px past the text on EACH side, so the text stays on the column's edge - `w-full` with `-mx-2` moved the whole
 * box 8px left instead, out on the left and short on the right (2026-11-10, an approval's note). A caller drawing it as
 * a field, its box on the column's edges, passes `mx-0 w-full`.
 */
const BOX = 'block w-[calc(100%+1rem)] min-w-0 rounded-md border px-2 -mx-2 py-0.5 text-left'
/**
 * `framed`: A FIELD'S BOX AT REST TOO (the maintainer, 2026-12-11, of the add-ons' settings: "textbox, dropdown, etc. below the
 * title"): on the column's edges, a field's fill, edge and height (FIELD_BASE), so a setting's value reads as the box it is
 * edited in - still opened by a click and saved on leaving it.
 */
const FRAMED = 'mx-0 w-full min-h-7 px-2.5 py-1 bg-field'

// The offset in `value` under the pointer, when the pointer is over the text itself; null otherwise.
function offsetUnder(e: MouseEvent<HTMLElement>, value: string): number | null {
  const doc = e.currentTarget.ownerDocument as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null
  }
  let node: Node | null = null
  let offset: number | null = null
  if (typeof doc.caretPositionFromPoint === 'function') {
    const p = doc.caretPositionFromPoint(e.clientX, e.clientY)
    if (p) { node = p.offsetNode; offset = p.offset }
  } else if (typeof doc.caretRangeFromPoint === 'function') {
    const r = doc.caretRangeFromPoint(e.clientX, e.clientY)
    if (r) { node = r.startContainer; offset = r.startOffset }
  }
  // Only a text node that IS the value maps one to one onto the editor's text.
  if (!node || node.nodeType !== Node.TEXT_NODE || !e.currentTarget.contains(node) || node.textContent !== value) return null
  return offset
}

/**
 * A TEXT EDITED WHERE IT IS READ - the one click-to-edit of every app (in the kit since 2026-12-05, so the license and
 * telemetry consoles follow the rule too; its words come from KitWordsProvider) (the maintainer, 2026-11-02: "hover
 * mouse on them turns the pointer to cursor. Click on them could edit them. Unfocus auto saves the
 * changes", to be applied to every text field but the special ones). It replaced the Approvals page's
 * ClickToEditText and the agent panel's InlineText.
 *
 * At rest it is the text - drawn by `children` when the page draws it its own way (a quote), else as it
 * is in `className`'s type style - or `placeholder` in caption ink while it is empty. Under a mouse it
 * shows a text cursor and a field's line. A click, or Enter or Space on the focused text, turns it into
 * an editor of the same box in place, the caret where the text was clicked (else at its end): an input,
 * or a textarea with `multiline`.
 *
 * Leaving the editor COMMITS it (clickToEdit.settle): blur, Enter on a single line, Ctrl+Enter on
 * several. Only a change reaches `onCommit` - trimmed unless `trim` is false; an emptied text becomes
 * `fallback` when there is one, and is refused with `required`'s sentence when it is required. Escape
 * puts back the text it was opened on and calls `onCancel`. `onCommit` may return a promise: the new
 * text shows, a little faded, while it settles, and a rejection puts the old one back (the page says why,
 * in a toast). `onDone` hears every close but Escape, a commit or not - a note left empty goes again.
 *
 * `editable` false is plain text in the same box. `as` names the element the text sits in at rest - a
 * page's title is an `h1`. `validate` checks the draft as it is typed; its sentence, or `error` from the
 * page, shows under it in either state. `startOpen` mounts it already open - a note just added. The swap
 * between the two states fades (FadeSwap, which reduced motion stills).
 *
 * `refuseInvalid` makes `validate` a gate rather than a warning: a draft it finds wrong is not committed,
 * the editor stays open on its sentence and Escape puts the old text back - a number a setting cannot
 * take (Settings, 2026-11-02). `inputMode` picks the on-screen keyboard (`numeric`, `decimal`).
 *
 * `check` refuses the same way with a sentence of its own, without warning as the text is typed - a
 * step limit of 500, a budget that is no number. `onOpen` hears the editor open, for a page that
 * compares what the text was then with what the server says when it is left.
 *
 * A MULTI-LINE EDITOR IS AS TALL AS THE TEXT IT REPLACES (2026-11-25, the maintainer: "keep the height of editing box
 * as the same as the viewing box. Currently, editing text show short editing box"): the text's height at rest is
 * measured as it opens and is the editor's least height, and the editor grows with what is typed - it was held to
 * eight lines and scrolled, so a long text opened in a box a fraction of its size.
 */
export function EditableText({
  value, onCommit, editable = true, multiline = false, label, placeholder, maxLength, trim, fallback, required,
  validate, error, startOpen, onCancel, onDone, cancelButton, truncate, as: As = 'div', className, children,
  refuseInvalid, inputMode, check, onOpen, framed: framedAsked, onReset, spellCheck, counted = false,
}: {
  value: string
  /** The text as it is left, when it changed - see `settle`. A promise holds the new text until it settles. */
  onCommit: (text: string) => void | Promise<unknown>
  editable?: boolean
  /** A textarea, a new line on Enter and Ctrl+Enter to commit; else one line. */
  multiline?: boolean
  /** Its accessible name - "Project name", "Reply to post". */
  label: string
  /** Shown in caption ink while the text is empty, in either state. */
  placeholder?: string
  maxLength?: number
  /** Strip the ends before comparing and committing. Default true. */
  trim?: boolean
  /** What an emptied text becomes - "Untitled Project". */
  fallback?: string
  /** An emptied text is refused, and this says why under the editor. */
  required?: string
  /** Checks the draft as it is typed; the sentence shows under the editor. Never blocks the commit. */
  validate?: (draft: string) => string | null | undefined
  /** The page's own sentence about the text, shown under it in either state. */
  error?: string
  startOpen?: boolean
  onCancel?: () => void
  onDone?: (text: string) => void
  /** A quiet Cancel under a multi-line editor, for a reader who does not know Escape. */
  cancelButton?: boolean
  /** One line at rest, cut with an ellipsis - a panel's header; else the text wraps. */
  truncate?: boolean
  as?: ElementType
  /** The type style both states share - `TEXT.pageTitle`, `TEXT.caption`. */
  className?: string
  /** The text at rest, drawn as the page draws it (a quote); the bare text when absent. */
  children?: ReactNode
  /** A draft `validate` finds wrong is refused - the editor stays open on the sentence - not committed. */
  refuseInvalid?: boolean
  /** A field's box at rest as well as open (FRAMED): a setting's value under its title. Unset, a `Field`'s control is framed (fieldFrame.ts). */
  framed?: boolean
  /** The on-screen keyboard a single-line editor asks for. */
  inputMode?: 'text' | 'numeric' | 'decimal' | 'url'
  /**
   * A changed text that cannot be saved - a number out of range - gets its sentence: the commit is
   * refused and the editor stays open saying it, as an emptied required text does. Escape still reverts.
   */
  check?: (text: string) => string | null | undefined
  /** Heard when the editor opens - a page that must know what the text was when the edit began. */
  onOpen?: () => void
  /** The browser's spelling check while it is edited: off for a title of names in several languages. Default the browser's. */
  spellCheck?: boolean
  /**
   * `maxLength` COUNTED, NEVER CUT (the maintainer's rule for long text, 2026-11-20: a hard maxLength cuts a paste without a
   * word): typing goes on past it, the count shows under the box from 90% of it - red once over - and the caller's `check`
   * refuses a text over it.
   */
  counted?: boolean
  /**
   * DOUBLE-CLICKED, BACK TO ITS DEFAULT (the maintainer, 2026-12-11: "all control must support double click to reset to
   * default"): the editor the first click opened is closed without a word kept, and this is called.
   */
  onReset?: () => void
}) {
  const inField = useFieldFrame()
  const framed = framedAsked ?? inField
  // Its few words, in the app's language (KitWordsProvider).
  const words = useKitWords()
  const [draft, setDraft] = useState<string | null>(startOpen && editable ? value : null)
  const [missing, setMissing] = useState(false)
  // A draft `validate` refused (refuseInvalid): the editor stays open with the field's line in danger.
  const [refused, setRefused] = useState(false)
  // The sentence `check` refused a draft with, until the draft changes.
  const [invalid, setInvalid] = useState<string | null>(null)
  // The text a commit still settling put up, shown in place of `value` until the page has it.
  const [pending, setPending] = useState<string | null>(null)
  const caret = useRef<number>(value.length)
  const latest = useRef(value)
  latest.current = value
  // Whether the editor is open, read by the handlers: the box unmounting after Enter or Escape may still
  // report a blur, which must not commit a second time - or at all, after Escape.
  const active = useRef(draft !== null)
  // Closed from the keyboard: the focus goes back to the text, not to the page's start.
  const refocus = useRef(false)
  const rest = useRef<HTMLSpanElement>(null)
  // The text's height at rest when the editor opened: a multi-line editor is at least as tall, so nothing moves.
  const [restHeight, setRestHeight] = useState<number | undefined>(undefined)
  // The page has the text now (or another): what it says wins.
  useEffect(() => { setPending(null) }, [value])

  const editing = draft !== null
  useEffect(() => {
    if (!editing && refocus.current) {
      refocus.current = false
      rest.current?.focus()
    }
  }, [editing])
  const shown = pending ?? value
  const rules = { trim, fallback, required: required !== undefined, check }

  const open = (offset: number | null) => {
    if (!editable) return
    caret.current = caretAt(shown.length, offset)
    setRestHeight(rest.current?.getBoundingClientRect().height || undefined)
    active.current = true
    setMissing(false)
    setRefused(false)
    setInvalid(null)
    setDraft(shown)
    onOpen?.()
  }
  const finish = () => {
    if (draft === null || !active.current) return
    const s = settleChecked(shown, draft, rules, refuseInvalid ? validate : undefined)
    if (s.kind === 'missing' || s.kind === 'invalid') {
      refocus.current = false
      if (s.kind === 'missing') setMissing(true)
      else {
        setRefused(true)
        setInvalid(s.reason)
      }
      return
    }
    active.current = false
    setDraft(null)
    setMissing(false)
    setRefused(false)
    setInvalid(null)
    if (s.kind === 'commit') {
      const result = onCommit(s.text)
      if (result && typeof (result as Promise<unknown>).then === 'function') {
        setPending(s.text)
        ;(result as Promise<unknown>).then(
          () => { if (latest.current === s.text) setPending(null) },
          () => setPending(null),
        )
      }
    }
    onDone?.(s.kind === 'commit' ? s.text : draft)
  }
  const cancel = () => {
    if (!active.current) return
    active.current = false
    setDraft(null)
    setMissing(false)
    setRefused(false)
    setInvalid(null)
    onCancel?.()
  }
  const onEditorKey = (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const action = keyAction({ key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey, isComposing: e.nativeEvent.isComposing }, multiline)
    if (action === 'cancel') {
      // Its own Escape: a dialog or panel around it does not close as well.
      e.preventDefault()
      e.stopPropagation()
      refocus.current = true
      cancel()
    } else if (action === 'commit') {
      e.preventDefault()
      refocus.current = true
      finish()
    }
  }
  const onRestKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      open(null)
    }
  }

  const note = missing ? required : editing && validate ? validate(draft) ?? invalid ?? error : invalid ?? error
  const empty = shown.trim() === ''
  const flow = truncate ? 'truncate' : multiline ? 'break-words whitespace-pre-line' : 'break-words'
  // Italic, as a field's placeholder is (FIELD_BASE): side by side they read as two kinds of empty (the UI review, 2026-12-06).
  const body = empty ? <span className="italic text-ink-caption">{placeholder}</span> : children ?? shown

  if (!editable) {
    return <As className={cn(BOX, className, framed ? cn(FRAMED, 'border-edge opacity-60') : 'border-transparent', flow)}>{body}</As>
  }

  const editorProps = {
    autoFocus: true,
    value: draft ?? '',
    maxLength: counted ? undefined : maxLength,
    spellCheck,
    placeholder,
    'aria-label': label,
    'aria-invalid': missing || refused || undefined,
    onBlur: finish,
    onKeyDown: onEditorKey,
    className: cn(BOX, className, framed && FRAMED, 'bg-field outline-none placeholder:italic placeholder:text-ink-caption',
      missing || refused ? 'border-danger' : 'border-line focus:border-brand-solid'),
  }
  const reset = onReset ? (e: MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (active.current) {
      active.current = false
      setDraft(null)
      setMissing(false)
      setRefused(false)
      setInvalid(null)
    }
    onReset()
  } : undefined
  return (
    <div className="min-w-0" onDoubleClick={reset}>
      <FadeSwap swapKey={editing}>
        {editing ? (
          multiline ? (
            <div className="space-y-2">
              <textarea
                {...editorProps}
                rows={editorRows(draft ?? '', 1, 40)}
                style={restHeight ? { minHeight: restHeight } : undefined}
                onChange={e => { setDraft(e.target.value); setMissing(false); setRefused(false); setInvalid(null) }}
                onFocus={e => e.currentTarget.setSelectionRange(caret.current, caret.current)}
                // As tall as what is typed, wrapping included, and never shorter than the text it replaced.
                className={cn(editorProps.className, 'resize-y [field-sizing:content] overflow-y-auto')}
              />
              {cancelButton && (
                // Pressed without taking the focus, so the box is not left (and kept) before Cancel runs.
                <Button variant="quiet" size="sm" onMouseDown={e => e.preventDefault()} onClick={cancel}>{words.cancel}</Button>
              )}
            </div>
          ) : framed && !truncate && !inputMode ? (
            // A FIELD THAT WRAPS AT REST WRAPS WHILE IT IS EDITED (the maintainer, 2026-12-12: "Focus a text box should keep word
            // wrap as when blur"): one line of text all the same - Enter keeps it, a line break typed or pasted is a space - in a
            // box that grows as its words wrap, never shorter than the text it replaced.
            <textarea
              {...editorProps}
              rows={1}
              style={restHeight ? { minHeight: restHeight } : undefined}
              onChange={e => { setDraft(e.target.value.replace(/\r?\n/g, ' ')); setMissing(false); setRefused(false); setInvalid(null) }}
              onFocus={e => e.currentTarget.setSelectionRange(caret.current, caret.current)}
              className={cn(editorProps.className, 'block resize-none overflow-hidden break-words [field-sizing:content]')}
            />
          ) : (
            <input
              {...editorProps}
              inputMode={inputMode}
              onChange={e => { setDraft(e.target.value); setMissing(false); setRefused(false); setInvalid(null) }}
              onFocus={e => e.currentTarget.setSelectionRange(caret.current, caret.current)}
              // As wide as what is typed (2026-12-03, the maintainer: "don't increase the box width when editing"): where
              // the column takes the width of what is in it - a song's word, a grid of facts - an input's own width of
              // about twenty characters widened the column as the box opened. A column of set width is not changed.
              className={cn(editorProps.className, !framed && '[field-sizing:content]')}
            />
          )
        ) : (
          <Tooltip label={words.clickToEdit} fullWidth>
            <As className="m-0 min-w-0">
              <span
                ref={rest}
                role="button"
                tabIndex={0}
                aria-busy={pending !== null || undefined}
                aria-label={words.clickToChange(label, (shown || placeholder || '').replace(/[.!?]+$/, ''))}
                onClick={e => open(offsetUnder(e, shown))}
                onKeyDown={onRestKey}
                // Empty on a touch screen it keeps a field's outline: its placeholder alone read as a hint, not something
                // to tap (Administration's maintenance Reason, 2026-11-18) - a mouse finds it by hovering.
                // Its outline inside the column on a touch screen (2026-11-25, the phone review: the box's -mx-2 put it 8px past
                // the column's edge each side), the placeholder then a field's inset in from it.
                className={cn(BOX, className, framed ? cn(FRAMED, 'border-edge mouse:hover:border-ink-caption/60') : 'border-transparent', 'cursor-text', flow,
                  !framed && empty && 'touch:border-line touch:mx-0 touch:w-full',
                  'transition-[border-color,opacity] duration-base focus-ring', !framed && 'mouse:hover:border-line',
                  pending !== null && 'opacity-60')}
              >
                {body}
              </span>
            </As>
          </Tooltip>
        )}
      </FadeSwap>
      <Presence show={!!note}>
        <Caption tone="danger" className="mt-1">{note ?? ''}</Caption>
      </Presence>
      {counted && maxLength !== undefined && (
        <Presence show={editing && (draft ?? '').length >= maxLength * 0.9}>
          <Caption tone={(draft ?? '').length > maxLength ? 'danger' : 'default'} className="mt-1 text-right tabular-nums">
            {`${(draft ?? '').length} / ${maxLength}`}
          </Caption>
        </Presence>
      )}
    </div>
  )
}
