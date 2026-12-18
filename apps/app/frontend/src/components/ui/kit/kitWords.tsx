/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/kitWords.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import { createContext, useContext, type ReactNode } from 'react'

/**
 * THE FEW WORDS THE KIT'S OWN COMPONENTS SAY, in the app's language: a click-to-edit text's Cancel and hints and a dialog's
 * "Saving..." (EditableText, SaveStatus), a track's "More" (TrackMore), a switch's Off and On (ToggleSwitch). The kit has no i18n of its own in its components - every other word is passed
 * as a prop - so an app gives these once, translated, by KitWordsProvider near its root; without one they are English.
 */
export interface KitWords {
  cancel: string
  clickToEdit: string
  /** A click-to-edit text's accessible name: its label and its value, and that a click changes it. */
  clickToChange: (label: string, value: string) => string
  saving: string
  saved: string
  /** What holds the choices a track has no room for (TrackMore). */
  more: string
  /** A switch's two choices (ToggleSwitch). */
  off: string
  on: string
}

export const ENGLISH_KIT_WORDS: KitWords = {
  cancel: 'Cancel',
  clickToEdit: 'Click to edit',
  clickToChange: (label, value) => `${label}: ${value}. Click to change it.`,
  saving: 'Saving...',
  saved: 'Saved.',
  more: 'More',
  off: 'Off',
  on: 'On',
}

const Words = createContext<KitWords>(ENGLISH_KIT_WORDS)

export function KitWordsProvider({ words, children }: { words: KitWords; children: ReactNode }) {
  return <Words.Provider value={words}>{children}</Words.Provider>
}

export function useKitWords(): KitWords {
  return useContext(Words)
}
