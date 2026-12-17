/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/SaveStatus.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import type { SaveWord } from './autosave'
import { FadeSwap } from './FadeSwap'
import { useKitWords } from './kitWords'
import { Presence } from './Presence'
import { Caption } from './Text'

/**
 * "Saving..." while a change is on its way and "Saved." for a moment after (autosave.ts saveWord) - the
 * Settings window's word beside its tab's title, and every dialog's that saves field by field, beside
 * the dialog's title (DialogHeader's `actions`). In the reader's eye line without a bar of its own;
 * fades in and out (Presence), and across (FadeSwap). A refusal is said where it happened, not here.
 */
export function SaveStatus({ word }: { word: SaveWord }) {
  const words = useKitWords()
  return (
    <Presence show={!!word} collapse={false}>
      <FadeSwap swapKey={word}>
        <Caption as="span" role="status" tone={word === 'saved' ? 'brand' : 'default'}>
          {word === 'saving' ? words.saving : words.saved}
        </Caption>
      </FadeSwap>
    </Presence>
  )
}
