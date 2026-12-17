import { TEXT, cn } from '@/components/ui/kit'
import { fieldRows, type JsonField } from '../utils/jsonFields'

// Indentation by depth (jsonFields' MAX_DEPTH is 5): written out so Tailwind finds each class.
const INDENT = ['pl-0', 'pl-4', 'pl-8', 'pl-12', 'pl-16', 'pl-20']
const indent = (depth: number) => INDENT[Math.min(depth, INDENT.length - 1)]

/**
 * A JSON payload as a FLAT TABLE (the maintainer, 2026-12-13: "Don't use card/box for input/output content. Use headings
 * or table."): no frame and no scrolling box of its own - the dialog's body scrolls as one. Each value is a row, its label
 * in the first column and its value beside it, every row on a hairline; a group (an object, an item of a list, numbered)
 * is a sub-heading row over its own rows, which sit one step further in. On a phone a label stands over its value.
 * Nothing is ever printed as JSON (jsonFields.ts).
 */
export function JsonFieldTree({ fields }: { fields: JsonField[] }) {
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-[fit-content(16rem)_minmax(0,1fr)] animate-fade-in">
      {fieldRows(fields).map((row, i) => {
        // A hairline over every row but the first, unbroken across both columns (no column gap: the label pads its right).
        const rule = i > 0 && 'border-t border-line/45'
        return (
          // `contents`: the pair is grouped for valid markup, and the grid lays out its cells.
          <div key={i} className="contents">
            {row.kind === 'heading' ? (
              <dt className={cn(TEXT.label, 'col-span-full pt-3 pb-1.5 break-words', rule, indent(row.depth))}>{row.label}</dt>
            ) : (<>
              <dt className={cn(TEXT.caption, 'pt-2 sm:pb-2 sm:pr-6 break-words', rule, indent(row.depth))}>{row.label}</dt>
              {/* On a phone the value is under its label, at the same indent and on no rule of its own. */}
              <dd className={cn(
                'text-sm text-ink-primary break-words min-w-0 pb-2 pt-0.5 sm:pt-2 sm:pl-0',
                indent(row.depth),
                i > 0 && 'sm:border-t sm:border-line/45',
                row.block && 'whitespace-pre-wrap',
              )}>
                {row.value}
              </dd>
            </>)}
          </div>
        )
      })}
    </dl>
  )
}
