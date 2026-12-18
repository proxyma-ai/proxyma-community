/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/ToggleSwitch.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import { cn } from './cn'
import { useKitWords } from './kitWords'
import { SegmentedControl } from './SegmentedControl'

interface Props {
  checked: boolean
  /** Omit for a switch drawn as a picture (a landing-site replica) - it then cannot be pressed. */
  onChange?: (v: boolean) => void
  disabled?: boolean
  /** Its accessible name, when no visible label names it - a bare switch was unnamed in three places. */
  ariaLabel?: string
  /** `sm` for a dense row; `md` is the default 24px-tall switch. */
  size?: 'sm' | 'md'
  id?: string
  className?: string
}

/**
 * A SWITCH IS A TRACK OF TWO, OFF AND ON (the maintainer, 2026-12-18: "I want to have the same style as the local/hosted AI model. And I
 * want to replace all toggle buttons in the app as well"): the kit's SegmentedControl, its chosen choice the brand's fill - it was a
 * round knob on a pill. It still acts at once, as a switch does (CTL-1), and keeps its props, so every row and section that offers
 * one changed with it. Its words are the app's (KitWordsProvider: `off`, `on`).
 *
 * Its own width on a phone too: a choice of two in a settings row, never the row's width as a SegmentedControl of choices is there.
 * `id` names the chosen choice, so a `<label htmlFor>` still names the control and a click on it changes nothing. With no `onChange`
 * it is a picture (a landing-site replica): drawn, and out of reach of the pointer and the keyboard.
 */
const OWN_WIDTH = '[@media(max-width:639px)]:inline-flex [@media(max-width:639px)]:w-auto'

export function ToggleSwitch({ checked, onChange, disabled, ariaLabel, size = 'md', id, className }: Props) {
  const words = useKitWords()
  const picture = !onChange
  const track = (
    <SegmentedControl<'off' | 'on'>
      ariaLabel={ariaLabel ?? `${words.off} / ${words.on}`}
      value={checked ? 'on' : 'off'}
      onChange={v => onChange?.(v === 'on')}
      disabled={disabled}
      size={size}
      options={[
        { value: 'off', label: words.off, id: checked ? undefined : id },
        { value: 'on', label: words.on, id: checked ? id : undefined },
      ]}
      className={cn(OWN_WIDTH, 'shrink-0', className)}
    />
  )
  return picture ? <span ref={el => el?.setAttribute('inert', '')} className="inline-flex shrink-0 pointer-events-none" aria-hidden="true">{track}</span> : track
}
