/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/joinWords.ts
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

/**
 * WORDS JOINED AS A SENTENCE JOINS THEM, in the reader's language (from the review of a third-party kit, 2026-12-05):
 * "Lan, Minh and Hoa", "Lan, Minh va Hoa" - by Intl.ListFormat, which knows each language's "and" and "or" and where its
 * commas go, so no page builds a list with `join(', ')` and an English "and". Where Intl.ListFormat is missing, commas and
 * the English word.
 */
export function joinWords(words: readonly string[], locale?: string, type: 'conjunction' | 'disjunction' = 'conjunction'): string {
  const list = words.filter(w => w !== '')
  try {
    const LF = (Intl as unknown as { ListFormat?: new (l?: string, o?: { type: string; style: string }) => { format: (w: readonly string[]) => string } }).ListFormat
    if (LF) return new LF(locale, { type, style: 'long' }).format(list)
  } catch {
    // An unknown locale: the plain join below.
  }
  if (list.length <= 1) return list[0] ?? ''
  const word = type === 'conjunction' ? 'and' : 'or'
  return `${list.slice(0, -1).join(', ')} ${word} ${list[list.length - 1]}`
}
