/* =====================================================================================
 * GENERATED FILE - DO NOT EDIT.
 * 
 * Source: libs/ui-kit/react/layout.ts
 * Regenerate: node libs/ui-kit/sync.mjs   (from the repository root)
 * 
 * Edits made here are silently reverted by the next sync. Change the source instead;
 * a change that only one surface wants does not belong in the shared kit at all.
 * ===================================================================================== */

/**
 * THE PAGE COLUMN: the one width every Proxyma surface lays its content out in.
 *
 * <p>`AppHeader` centres its content in this box, and a page's content has to sit in the SAME box
 * or the header reads as detached from the page under it - the logo and nav outside the text
 * column's edges, most visibly on a wide screen. It was a class string retyped in the header and
 * in every page and section that wanted to line up with it, and a retyped string is one that can
 * drift; a page now imports the string the header itself uses.
 *
 * <p>`max-w-7xl` from `2xl` so a 1080p screen is not two wide empty margins.
 *
 * <p>`PAGE_GUTTER` is the inset inside the column. The header writes its own right side, since it
 * reserves room for the preference cluster there (see AppHeader), but its LEFT side is this.
 *
 * <p>16px on a phone again since 2026-11-16 (the mobile audit, "fix all": Material's and iOS's margin, and one keyline -
 * a page's title, a settings section and a field now start on the same edge). It was 12px from 2026-10-02, when a
 * card's own padding stood its text 28px in.
 */
export const PAGE_COLUMN = 'max-w-5xl 2xl:max-w-7xl mx-auto'
export const PAGE_GUTTER = 'px-4 sm:px-6'

/**
 * THE MEASURE for running prose that spans a page or section: it ends on the grid's eight-column
 * line (2/3 of the column less a third of a 3rem gap) - where the second of three equal columns
 * ends, and where the FAQ's and the download section's text ends - and never past about 70
 * characters a line (since 2026-10-28; the review measured 114-142 on the site's widest prose).
 */
export const PROSE_MEASURE = 'max-w-[70ch] lg:max-w-[min(70ch,calc(66.6667%-1rem))]'

/**
 * THE COLUMN'S EDGES FOR SOMETHING PLACED ABSOLUTELY in a box as wide as the window - a control
 * floating over a full-bleed canvas (Constellations), which cannot sit inside `PAGE_COLUMN` and has
 * to land on its lines anyway (since 2026-10-28; the review found the canvas's controls at x=12
 * under a header starting at x=232). The same arithmetic as PAGE_COLUMN plus PAGE_GUTTER: the
 * gutter on a phone, and from `sm` half of what the column leaves plus the gutter.
 */
export const PAGE_INSET_LEFT =
  'left-3 sm:left-[max(1.5rem,calc((100%_-_64rem)_/_2_+_1.5rem))] 2xl:left-[max(1.5rem,calc((100%_-_80rem)_/_2_+_1.5rem))]'
export const PAGE_INSET_RIGHT =
  'right-3 sm:right-[max(1.5rem,calc((100%_-_64rem)_/_2_+_1.5rem))] 2xl:right-[max(1.5rem,calc((100%_-_80rem)_/_2_+_1.5rem))]'

/**
 * THE SETTINGS COLUMN AND ITS CONTROLS (the maintainer, 2026-12-09, of the Settings window: "Toggle button is far right
 * while its title is on far left", "Some settings are placed on left half of the content area while some other content
 * is placed on both halfs", "Some dropdowns are too wide, and seems not follow normalized element lengths"): a settings
 * page is ONE column of 42rem - its title, its sections and every row, a row's switch or button at the column's right
 * edge - and its controls come in two lengths. A dropdown, a number or a short text is 20rem (CONTROL_WIDTH); two that
 * belong together (a provider and its model, a limit and its reset day) stand side by side, 20rem each with 2rem
 * between (FIELD_PAIR), so a single control lines up with the first of a pair. A long value - an address, a key, a
 * prompt - takes the whole column.
 */
export const SETTINGS_COLUMN = 'max-w-[42rem]'
export const CONTROL_WIDTH = 'w-full sm:w-80'
export const FIELD_PAIR = 'grid gap-6 sm:grid-cols-2 sm:gap-x-8'
