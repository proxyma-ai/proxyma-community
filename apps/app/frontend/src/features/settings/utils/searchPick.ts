/**
 * A SEARCH-AND-SELECT FIELD'S ARITHMETIC (the maintainer, 2026-12-13, of the skill editor's connectors and tools: "Search
 * the box and select. Only selected tools/connectors listed below the box."): which options the open list offers for what
 * was typed, and which rows the chosen list under the box shows - a row taken away stays, marked leaving, while it eases
 * out. Pure, so `node --test` reaches it (searchPick.test.ts).
 */

/** One thing that can be chosen: what is saved, what a person reads, and an optional line beside it. */
export interface PickOption {
  value: string
  label: string
  caption?: string
}

/** A row of the chosen list. `leaving` is a row just taken away, drawn while it eases out. */
export interface ChosenRow {
  value: string
  label: string
  leaving: boolean
}

/** Text as a search compares it: no case, no accents (Vietnamese "đ" included), single spaces. */
export function foldText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * The options the list offers: none already chosen, and - for a query - each whose label holds every word typed, in any
 * order. Labels that START with the query come first; otherwise the options keep the order they were given in. An empty
 * query offers every option not chosen. `filter: false` is for options a server already matched to the query.
 */
export function matchingOptions(
  options: readonly PickOption[],
  chosen: readonly string[],
  query: string,
  filter = true,
): PickOption[] {
  const taken = new Set(chosen)
  const open = options.filter(o => !taken.has(o.value))
  const q = foldText(query)
  if (!filter || !q) return open
  const words = q.split(' ')
  const hits = open.filter(o => {
    const label = foldText(o.label)
    return words.every(w => label.includes(w))
  })
  const leading = hits.filter(o => foldText(o.label).startsWith(q))
  return [...leading, ...hits.filter(o => !leading.includes(o))]
}

/** What was chosen before and is not now - the rows to ease out. */
export function leavingValues(before: readonly string[], now: readonly string[]): string[] {
  const kept = new Set(now)
  return before.filter(v => !kept.has(v))
}

/**
 * The chosen list: every chosen value once, and every one leaving that has not come back, by its label in the reader's
 * alphabet - a leaving row keeps its place while it goes. A value the options no longer name (a tool this build has
 * not got, a connector removed since) is still listed, by the label `labelOf` gives it, so it can be taken away.
 */
export function chosenRows(
  chosen: readonly string[],
  leaving: readonly string[],
  labelOf: (value: string) => string,
  locale?: string,
): ChosenRow[] {
  const rows = new Map<string, ChosenRow>()
  for (const value of chosen) if (!rows.has(value)) rows.set(value, { value, label: labelOf(value), leaving: false })
  for (const value of leaving) if (!rows.has(value)) rows.set(value, { value, label: labelOf(value), leaving: true })
  return [...rows.values()].sort((a, b) => a.label.localeCompare(b.label, locale) || a.value.localeCompare(b.value))
}
