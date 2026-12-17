/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/FormField.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import type { ReactNode } from 'react'
import { useId } from 'react'
import { cn } from './cn'
import { FieldFrameContext } from './fieldFrame'
import { fieldWords } from './field'
import { FIELD_BODY, FIELD_HEAD, FIELD_STACK, FieldHint, FieldNote, FieldTitle } from './Input'
import { TEXT } from './typeScale'

/** What `Field` hands its render function to tie a control to its words. */
export interface FieldAria {
  'aria-describedby'?: string
  'aria-invalid'?: true
}

/**
 * A FIELD: its name, the words under the name, the control, and the error under the control - for
 * any control that does not carry its own label (`Select`, `Combobox`, `SecretInput`, a
 * `RadioGroup`, a slider, a row of swatches, a group of switches).
 *
 * The name is a real `<label htmlFor>` when the control has an id - pass `id`, or let the render
 * function receive a generated one.
 *
 * WHERE THE WORDS GO, since 2026-10-29 (the maintainer's review: "Description should be placed below
 * the section title, and have reasonable padding/margins"): `hint` sits directly UNDER THE NAME and
 * ABOVE the control - the name, 4px, the hint (12/16 caption ink, about 70 characters a line), 8px,
 * the control - so the explanation is read before the control it explains. It sat under the control
 * until then, jammed against a swatch row and pushed away from its name by a textarea. `error` stays
 * UNDER the control, which is what it points at, and the control is described by both. With no
 * `label` the hint stays under the control (`fieldWords`): words over a bare control read as its
 * title. `description` is the same place as the hint (the older name for it, from when only a
 * skill's instructions sat above the control); both may be given, description first.
 *
 * DO NOT ALSO hand the hint to the control inside (a `Combobox`'s or `SecretInput`'s own `hint`):
 * those draw it under themselves, so the field would carry its words in two places.
 *
 * Hints were once in six positions across Settings, two of them pulled up with negative margins
 * under the wrong field; this is the one place.
 *
 * `aside` is a small readout at the label's right (a character count, "optional").
 */
export function Field({ label, id, description, hint, error, aside, layout = 'stacked', children, className }: {
  label?: ReactNode
  id?: string
  /**
   * `inline` puts the name BESIDE a short control (a time, a count) from `sm` - the backup
   * schedule's rows: the name and its hint in the left column, the control at the right, the error
   * under the row. Below `sm` it stacks as `stacked` does. `stacked` is everything else.
   */
  layout?: 'stacked' | 'inline'
  /** Under the name, above the control - the same place as `hint` (see above). */
  description?: ReactNode
  /** Under the name, above the control; under the control when there is no `label`. */
  hint?: ReactNode
  error?: string
  aside?: ReactNode
  /**
   * The control, or a function of the field's id that draws it. The function's second argument is
   * what ties the control to its words - spread it on the control: `aria-describedby` naming the
   * hint and the error, and `aria-invalid` while there is an error.
   */
  children: ReactNode | ((id: string, aria: FieldAria) => ReactNode)
  className?: string
}) {
  const generated = useId()
  const fieldId = id ?? generated
  const words = fieldWords(fieldId, { labelled: !!label, hint: !!hint, error: !!error, description: !!description })
  // With no label the description still opens the field (what to type before typing it) and the
  // hint goes under the control.
  const shownHint = words.hintAbove ? hint : null
  const above = words.above
    ? <>{description}{description && shownHint ? <div className="mt-1">{shownHint}</div> : shownHint}</>
    : null
  const below = words.hintAbove ? undefined : hint
  const aria: FieldAria = {
    'aria-describedby': words.describedBy,
    'aria-invalid': error ? true : undefined,
  }
  const control = typeof children === 'function' ? children(fieldId, aria) : children
  if (layout === 'inline') {
    return (
      <div className={cn('min-w-0', className)}>
        <div className="grid grid-cols-1 gap-y-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-x-4">
          {(label || above) && (
            <div className="min-w-0">
              {label ? <FieldTitle htmlFor={fieldId} label={label} hint={above ?? undefined} hintId={words.hintId} />
                : above && <FieldHint id={words.hintId} className="mb-0">{above}</FieldHint>}
            </div>
          )}
          <div className="min-w-0 flex items-center gap-2">
            <FieldFrameContext.Provider value>{control}</FieldFrameContext.Provider>
            {aside && <span className="text-xs text-ink-caption data-readout">{aside}</span>}
          </div>
        </div>
        <FieldNote id={words.noteId} error={error} hint={below} />
      </div>
    )
  }
  const head = !!(label || aside || above)
  return (
    <div className={cn('flex flex-col min-w-0', head && FIELD_STACK, className)}>
      {head && (
        <div className={FIELD_HEAD}>
          {/* Its hint is the name's tooltip (FieldTitle, 2026-12-11); a field with no name keeps its words over the control. */}
          {label ? <FieldTitle htmlFor={fieldId} label={label} hint={above ?? undefined} hintId={words.hintId} aside={aside} />
            : (
              <>
                {aside && <div className="mb-2 flex justify-end"><span className="text-xs text-ink-caption data-readout">{aside}</span></div>}
                {above && <FieldHint id={words.hintId}>{above}</FieldHint>}
              </>
            )}
        </div>
      )}
      <div className={FIELD_BODY}>
        {/* A click-to-edit text here is this field's box (fieldFrame.ts). */}
        <FieldFrameContext.Provider value>{control}</FieldFrameContext.Provider>
        <FieldNote id={words.noteId} error={error} hint={below} />
      </div>
    </div>
  )
}

/**
 * Fields side by side that stack on a narrow screen. Two named densities: `fields` (`gap-4`, a
 * pair of related fields - host and port) and `columns` (`gap-x-8 gap-y-6`, the two or three
 * columns of a wide create/edit dialog). Six spellings of this grid existed.
 *
 * Its fields LINE UP THEIR CONTROLS, since 2026-10-29: a hint sits under its label now, so a field
 * with one and its neighbor without stood their controls at two heights. When every child is a
 * labelled kit field (`.field-stack`), each becomes a two-row subgrid (`.form-columns` in
 * `proxyma-primitives.css`) and every head in a row takes the tallest one's height. A row with
 * anything else in it is laid out as before.
 */
export function FormColumns({ children, cols = 2, ratio, from = 'sm', density = 'fields', className }: {
  children: ReactNode
  cols?: 2 | 3
  /**
   * Two columns of unequal weight - `3:2` gives the first three fifths (a connector's settings,
   * where the left column holds the long fields). Only with `cols={2}`.
   */
  ratio?: '3:2' | '2:3'
  from?: 'sm' | 'md' | 'lg'
  density?: 'fields' | 'columns'
  className?: string
}) {
  // Spelled out whole, so Tailwind's scanner finds every class.
  const grid = ratio === '3:2' ? {
    sm: 'sm:grid-cols-[3fr_2fr]', md: 'md:grid-cols-[3fr_2fr]', lg: 'lg:grid-cols-[3fr_2fr]',
  }[from] : ratio === '2:3' ? {
    sm: 'sm:grid-cols-[2fr_3fr]', md: 'md:grid-cols-[2fr_3fr]', lg: 'lg:grid-cols-[2fr_3fr]',
  }[from] : {
    sm: cols === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3',
    md: cols === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3',
    lg: cols === 2 ? 'lg:grid-cols-2' : 'lg:grid-cols-3',
  }[from]
  return (
    <div className={cn('form-columns grid grid-cols-1', grid, density === 'fields' ? 'gap-4' : 'gap-x-8 gap-y-6', className)}>
      {children}
    </div>
  )
}

/** A vertical stack of fields - `space-y-4`, the spacing table's form rhythm. */
export function FormStack({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('space-y-4', className)}>{children}</div>
}

/**
 * A VALUE THAT CANNOT BE CHANGED HERE, where a control would be - a connection's service once it is
 * saved, a song's kind, a file it is made from: under its title in a box of a field's height, on a tint
 * rather than a field's fill and edge (2026-12-11, the add-ons' read-only boxes, in the kit "the same
 * way"), so it does not read as something to type in. Not a disabled control: a greyed select reads as
 * "not yet", and this is "not ever". What can be done with it stands beside the box.
 */
export function StaticValue({ icon, children, className }: { icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn(TEXT.option, 'flex min-h-7 min-w-0 items-center gap-2 rounded-md bg-ink-caption/5 px-2.5 py-1 text-ink-primary', className)}>
      {icon}
      {children}
    </div>
  )
}

/**
 * A FIELD'S NAME WITH THE WORD THAT SAYS IT MAY BE LEFT EMPTY, dimmed after it (the maintainer, 2026-12-04: "Use dim
 * text, no ()"): "Email optional", the second word in caption ink. Given as a field's `label`; `word` is translated.
 */
export function OptionalLabel({ children, word }: { children: ReactNode; word: string }) {
  // One box: in a label laid out as a flex row the space between the two was dropped ("Note for the assistantoptional").
  return <span>{children} <span className="font-normal text-ink-caption">{word}</span></span>
}
