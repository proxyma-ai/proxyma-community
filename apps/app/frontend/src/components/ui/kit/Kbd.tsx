/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/Kbd.tsx
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

import type { ReactNode } from 'react'
import { cn } from './cn'

/**
 * A KEY ON THE KEYBOARD, as a shortcut list names it ("Ctrl+D", "Space"): its words in the code face on a small raised
 * cap, so a key reads as a key and not as a word in the sentence beside it (2026-12-05, the studio's shortcuts).
 */
export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd className={cn('inline-flex h-6 min-w-6 items-center justify-center rounded-sm border border-line bg-surface-alt px-1.5 font-mono text-xs text-ink-secondary shadow-well', className)}>
      {children}
    </kbd>
  )
}
