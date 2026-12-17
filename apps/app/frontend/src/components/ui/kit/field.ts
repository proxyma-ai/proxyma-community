/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/field.ts
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

/**
 * The one field recipe, shared by Input, Textarea, PasswordInput, SecretInput, SearchInput, Select,
 * Combobox and DateTimePicker. A field's NAME is the type scale's `TEXT.label` (typeScale.ts) - the
 * `FIELD_LABEL` copy of it and the label-derived `fieldId` went on 2026-10-14 (ids are `useId()`).
 *
 * This constant exists because these five had already drifted apart inside a single
 * application. In proxyma-app, Input rendered `rounded-md font-grotesk bg-canvas
 * focus:border-brand-solid disabled:opacity-40` while Select rendered `rounded-input
 * font-ui bg-transparent focus:border-brand-accent disabled:opacity-50` - a different
 * radius source, a different fill, a different focus colour and a different disabled
 * weight. Side by side in one form they read as controls from two different products, and
 * nothing in either file said they were meant to match.
 *
 * The rules, so a sixth control can be added without re-deriving them:
 *
 * - `bg-field` (since 2026-10-29, the depth review). The lightest plane in Light, so a field on a
 *   card is drawn by its edge and never reads as a gray slab; RAISED a step over its card in Dark,
 *   as the glass kit draws it (since 2026-12-06; a well sunk into the card before). It was
 *   `bg-canvas` - "a hole in the surface" - while the canvas was white, and would have turned every
 *   field gray once the page did.
 * - `rounded-md` literal, not `rounded-input`. The token indirection existed for
 *   deploy-time theming that no longer exists, and --radius-input's own fallback was
 *   --radius-control, a full pill - so an unset token silently turned text boxes into
 *   lozenges.
 * - Focus moves the BORDER and lays a soft NEUTRAL shadow round it (`focus-border focus-glow`), not a
 *   ring. Reserve the ring for `focus-ring`, which is for controls that have no border of their own.
 * - The focused edge is the accent (`--focus-line`, brand-accent), the glass kit's; with the neutral
 *   shadow beside it the edge reads in Dark too, where the accent alone was a pale line.
 * - 12/16 text and a 28px MINIMUM height (44px on glass), matching Button's default `md` - the
 *   glass kit's control, since 2026-12-06 (14/20 in 36px before). A form row has to line up with
 *   the button that submits it. A minimum, not a height, so a textarea grows; an input centers its
 *   line in it. `py-1` keeps the line and its inset UNDER the minimum - 16 + 8 + the 2px of border is
 *   26 - so the minimum, not the padding, sets an input's height: `py-1.5` made every field 30px
 *   beside a 28px button (the UI review, 2026-12-06). A textarea adds its own `py-2` line inset.
 * - The glass kit's edge and focus: `border-edge`, darker under the pointer, the accent with a
 *   soft neutral shadow on focus (`focus-border focus-glow`), and an italic caption placeholder.
 */
export const FIELD_BASE =
  // 16px ON GLASS, BY VALUE (touch:text-[16px]; it was touch:text-xl, the 16px step, until the touch scale of
  // 2026-11-16 made that step 18px on glass - Safari's floor is a number, not a step of the scale) for every
  // field, the Select's button trigger included: the primitives' touch rule reaches input, textarea
  // and select only, so a Select read smaller beside a Combobox's 16px in one form on a phone (the UI
  // review, 2026-10-28). Under 16px, Safari zooms the page on focus and never zooms back.
  'block w-full min-h-7 touch:min-h-tap py-1 rounded-md border text-xs touch:text-[16px] touch:leading-[22px] font-ui text-ink-primary bg-field ' +
  'placeholder:italic placeholder:text-ink-caption outline-none transition-all duration-fast focus-border focus-glow ' +
  'disabled:opacity-40 disabled:cursor-not-allowed ' +
  // Fades in where it mounts: most fields arrive in place of a FieldSkeleton when their value
  // loads. `animate-fade-in` lets go when it ends, so `disabled:opacity-40` still applies.
  'animate-fade-in'

/** Border colour is the only thing an error state changes. */
export const fieldBorder = (error?: string) =>
  error ? 'border-danger focus:border-danger' : 'border-edge focus:border-brand-accent'

/**
 * Both browser-drawn password affordances, suppressed. Edge draws its own reveal eye
 * (`::-ms-reveal`) and Chrome an autofill key button; either one sitting beside the kit's
 * own reveal toggle gives the field two of the same control, one of them unstyleable.
 */
export const FIELD_NO_NATIVE_PASSWORD_UI =
  '[&::-ms-reveal]:hidden [&::-webkit-credentials-auto-fill-button]:hidden'

/** What `fieldWords` decides: where the hint goes, and the ids that tie the words to the control. */
export interface FieldWords {
  /** The hint sits under the label, above the control (`FieldHint`); else under it (`FieldNote`). */
  hintAbove: boolean
  /** Anything is drawn over the control: the hint, or `Field`'s `description` (always above). */
  above: boolean
  /** The id of the words over the control. */
  hintId: string
  /** The id of the line under the control - the error, or a label-less field's hint. */
  noteId: string
  /** For the control's `aria-describedby`: every line of words that shows, or nothing. */
  describedBy?: string
}

/**
 * WHERE A FIELD'S WORDS GO, since 2026-10-29 (the maintainer's review: "Description should be
 * placed below the section title"). A field with a label takes its hint UNDER THE LABEL and above
 * the control; its error stays under the control, which is what it points at. A field with no label
 * keeps its hint under the control - a caption over a bare control reads as its title. The control
 * is described by both lines when both show. Every kit field (`Input`, `Textarea`, `PasswordInput`,
 * `CopyField`, `Field`) asks this rather than deciding again. `description` is `Field`'s: it opens
 * the field, label or not.
 */
export function fieldWords(id: string, { labelled, hint, error, description = false }: {
  labelled: boolean
  hint: boolean
  error: boolean
  description?: boolean
}): FieldWords {
  const hintAbove = labelled && hint
  const above = hintAbove || description
  const hintId = `${id}-hint`
  const noteId = `${id}-note`
  const below = error || (hint && !hintAbove)
  const ids = [above ? hintId : null, below ? noteId : null].filter((x): x is string => !!x)
  return { hintAbove, above, hintId, noteId, describedBy: ids.length ? ids.join(' ') : undefined }
}
