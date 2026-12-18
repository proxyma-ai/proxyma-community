/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/buttonClass.ts
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

/**
 * THE BUTTON'S CLASSES, apart from the component: a plain module, so a server component on the
 * landing site can call `buttonClass()` for a Next.js `Link` - a function exported from a
 * 'use client' module cannot be called on the server at all. `Button.tsx` is the component.
 */
import { cn } from './cn'
import { textLink } from './typeScale'

export type ButtonVariant = 'primary' | 'featured' | 'secondary' | 'hyperlink' | 'quiet' | 'danger' | 'danger-quiet'
export type ButtonSize = 'sm' | 'md' | 'lg'

const TEXT_VARIANTS: ButtonVariant[] = ['hyperlink', 'quiet', 'danger-quiet']

/**
 * A DANGER ZONE'S BUTTON (the maintainer, 2026-12-16: "the buttons are red filled. If a danger zone has more than one button, all
 * buttons should have the same width"): `variant="danger"` with this class - one floor wide enough for the longest label a zone
 * has in either language, the words centered, so every button of a zone is one width though each sits in its own row.
 */
export const DANGER_ZONE_ACTION = 'min-w-40 justify-center'

/**
 * The classes of a button of this variant and size - shared by `Button`, `ButtonLink` and any
 * router link that has to look like one (the kit cannot import a router, so a react-router or
 * Next.js `Link` takes `className={buttonClass(...)}`).
 */
export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string): string {
  // The three TEXT variants are links in a button's clothing: no padding, no floor width, no fill.
  // They are the kit's one text-link recipe (`textLink` in typeScale.ts), so a `hyperlink` Button
  // and a hand-written anchor with `textLink()` are the same thing.
  if (TEXT_VARIANTS.includes(variant)) {
    return cn(
      textLink(variant === 'hyperlink' ? 'brand' : variant === 'quiet' ? 'quiet' : 'danger'),
      size === 'sm' && 'text-xs',
      size === 'md' && 'text-sm',
      size === 'lg' && 'text-base',
      // As tall as its words (12-13px), so hit 24px each way (hit-24, WCAG 2.5.8) - true by construction, not by the row's spacing.
      'hit-24 whitespace-nowrap leading-none aria-disabled:opacity-40 aria-disabled:cursor-not-allowed aria-disabled:no-underline',
      // A gated one is still under the pointer (its reason's tooltip): no underline and no brighter ink there either.
      'aria-disabled:mouse:hover:no-underline',
      variant === 'quiet' && 'aria-disabled:mouse:hover:text-ink-caption',
      className,
    )
  }
  return cn(
    // THE GLASS KIT'S SIZES (2026-12-06): 600 weight; HEIGHTS, not paddings, so a button lines up
    // with the 28px field beside it - `md` (the default) and `sm` 28px at 12px, `lg` 44px for the
    // site's calls to action - and the touch target grows on glass (`touch:`), the label does not.
    // ONE HEIGHT FOR EVERY BUTTON IN THE APP (the maintainer, 2026-12-14, of Approve all at 24px under filter chips at 28:
    // "Shouldn't they have the same height?"): `sm` is the narrower one, 10px beside its label, for a row's own actions.
    'inline-flex items-center justify-center font-semibold font-ui rounded-md no-underline',
    // NEVER NARROWER THAN ITS LABEL (`shrink-0`, 2026-11-17): the label does not wrap, so a flex row that squeezed
    // the button cut its words at both edges ("onfirm and continu" beside a hint in a key account's narrow column).
    // A caller's `flex-1` still shares a row out - `cn` lets it replace this.
    'transition-all duration-fast cursor-pointer whitespace-nowrap leading-none shrink-0',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-solid focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
    'disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none',
    'aria-disabled:opacity-40 aria-disabled:cursor-not-allowed',
    // DISABLED UNDER THE POINTER TOO (the maintainer, 2026-12-18: "The button is disabled, but mouse hover makes it look enabled"): a
    // gated button stays reachable (aria-disabled) so its reason shows on hover, and the hover below must not lift it back to full
    // opacity or step its fill - each undone here, a selector one attribute stronger than the hover's.
    'aria-disabled:mouse:hover:opacity-40 aria-disabled:active:scale-100',
    variant === 'secondary' && 'aria-disabled:mouse:hover:bg-surface aria-disabled:mouse:hover:border-edge',
    'active:scale-[0.98] min-w-[100px]',
    size === 'sm' && 'h-7 touch:h-tap px-2.5 text-xs gap-1',
    size === 'md' && 'h-7 touch:h-tap px-3.5 text-xs gap-1.5',
    size === 'lg' && 'h-11 px-6 text-base gap-2',
    // No lift-on-hover and no coloured drop shadow. A colored shadow under a solid button reads as
    // a halo in light mode, because it has nowhere to fade to. `text-brand-on-solid` rather than
    // `text-white` so the pairing stays correct if --brand-solid is ever given a light value.
    // The transparent border makes a filled button exactly as tall as the outlined one beside it;
    // the landing site wrote `border border-transparent` by hand in three places for that.
    variant === 'primary' && 'bg-brand-solid text-brand-on-solid border border-transparent mouse:hover:opacity-90',
    // A pale chip rather than a second solid fill. brand-pale/brand-legible are a matched pair in
    // both modes; --brand-accent cannot back a label (it flips which foreground it needs per mode).
    variant === 'featured' && 'bg-brand-pale text-brand-legible border border-brand-solid/30 mouse:hover:opacity-90',
    // Outlined, on the card's own fill (the glass kit's): its edge darkens and its fill steps down under the pointer.
    variant === 'secondary' && 'bg-surface text-ink-primary border border-edge mouse:hover:border-ink-caption/60 mouse:hover:bg-surface-hover',
    // The SOLID danger fill (`--danger-solid`), not `bg-danger`: that token is brightened for dark
    // mode precisely because it backs error TEXT on the canvas, and white on it clears only 2.4:1 as
    // a fill. The solid step holds 4.8:1 in every appearance.
    variant === 'danger' && 'bg-danger-solid text-on-status border border-transparent mouse:hover:opacity-90',
    className,
  )
}
