// Builds docs/ui-guideline.html - Proxyma's UI design guideline - from the UI kit itself.
//
//   node tools/docs/build-ui-guideline.mjs           write docs/ui-guideline.html
//   node tools/docs/build-ui-guideline.mjs --check   exit 1 if the committed file is out of date
//
// Needs `npm ci` in apps/app/frontend: the kit is rendered with the app's own React, Tailwind and
// esbuild, and nothing is added to any package.json.
//
// Sources, all read at build time:
//   apps/app/frontend/src/dev/kitRegistry.ts    every component: purpose, use, avoid, props
//   apps/app/frontend/src/dev/kitSpecimens.tsx  the gallery's specimens (/__kit), drawn here too
//   apps/app/frontend/src/dev/kitTokens.ts      the token tables
//   libs/ui-kit/tokens/proxyma-tokens.css       the token values, per appearance
//   libs/ui-kit/react/index.ts + sources        the API index; BrandMark.tsx's sources and terms
//   tools/docs/ui-guideline/pictures.tsx        the guideline's own pictures, and dialogs drawn open
//   tools/docs/ui-guideline/sections.mjs        the words
//
// EVERY SPECIMEN IS THE KIT'S OWN MARKUP, rendered with react-dom/server and styled by the kit's
// compiled CSS (Tailwind over exactly that markup, scoped under `.kit`) - a live page in all four
// appearances, not screenshots. The page around it is tools/docs/lib/doc-page.mjs, the shell the
// architecture document uses, with its theme in a cascade layer so the kit's CSS always wins
// inside a specimen and never reaches outside one.
//
// The output is GENERATED and committed, like docs/architecture.html. Edit the sources, run this,
// commit both.

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { REPO, renderDocPage } from './lib/doc-page.mjs'
import { APP, SCOPE, bundleKit, kitCss } from './lib/kit-render.mjs'
import { apiIndex, componentEntry, componentsIntro, esc, extending, guidelineBody, md } from './ui-guideline/sections.mjs'
import { kitExports, tokenBlocks } from './ui-guideline/sources.mjs'

const OUT = join(REPO, 'docs', 'ui-guideline.html')
const check = process.argv.includes('--check')
const DEV = join(APP, 'src', 'dev')

const kit = await bundleKit({
  REGISTRY: join(DEV, 'kitRegistry.ts'),
  SPECIMENS: join(DEV, 'kitSpecimens.tsx'),
  TOKENS: join(DEV, 'kitTokens.ts'),
  GUIDE: join(REPO, 'tools', 'docs', 'ui-guideline', 'pictures.tsx'),
  TAILWIND: join(APP, 'tailwind.config.ts'),
})

// -- rendering ------------------------------------------------------------------------------------

const rendered = []   // markup, in placeholder order
const failures = []

function renderNode(node, label) {
  const prefix = `k${rendered.length}-`
  const errors = []
  const original = console.error
  console.error = (...args) => { errors.push(args.map(String).join(' ')) }
  try {
    return kit.render(node, prefix)
  } catch (err) {
    failures.push(`${label}: ${err.message}`)
    return ''
  } finally {
    console.error = original
    for (const e of new Set(errors)) console.warn(`warning: ${label}: ${e.split('\n')[0]}`)
  }
}

/** Renders a picture now and returns the placeholder the page carries until the end. */
function place(markup) {
  // ASCII out, like every other file here: a middle dot or a no-break space as a character reference.
  rendered.push(markup.replace(/[^\x00-\x7f]/gu, c => `&#${c.codePointAt(0)};`))
  return `<!--kit:${rendered.length - 1}-->`
}

function specimen({ title, render, wide, stage }, label) {
  const markup = renderNode(render(), label)
  const body = stage
    ? `<div class="${SCOPE} gl-stage" style="height:${Number(stage)}px">${markup}</div>`
    : `<div class="${SCOPE} gl-frame"><div class="flex flex-wrap items-start gap-3 min-w-0">${markup}</div></div>`
  return `<div class="gl-spec${wide ? ' gl-wide' : ''}"><p class="gl-spec-title">${esc(title)}</p>${place(body)}</div>`
}

/** The callback sections.mjs places pictures with: a guide picture, or one brand mark inline. */
function picture(pic) {
  if (pic && pic.mark) return place(`<span class="${SCOPE} gl-inline">${renderNode(kit.GUIDE.markPicture(pic.mark), `mark ${pic.mark}`)}</span>`)
  if (!pic) throw new Error('a section names a picture pictures.tsx does not have')
  return specimen(pic, pic.title)
}

// Components whose picture is a closed trigger: what the reader is told under them.
const OPENS = new Set(['Select', 'Combobox', 'DateTimePicker', 'Tooltip', 'SubmenuRow', 'AppearanceMenuRow', 'LanguageMenuRow', 'ActionMenu',
  'IconMenu', 'MobileMenu', 'UserMenu', 'AppearanceMenu', 'LanguageMenu', 'FadeSwap', 'Presence', 'ErrorBoundary', 'FilePickerButton'])
const SHELL_OF = { ActionMenu: 'Popover', IconMenu: 'MenuSurface', MobileMenu: 'MenuSurface', UserMenu: 'MenuSurface', AppearanceMenu: 'MenuSurface', LanguageMenu: 'MenuSurface', AppearanceMenuRow: 'MenuSurface', LanguageMenuRow: 'MenuSurface' }

function noteFor(name) {
  if (name === 'AppHeader' || name === 'AutoHideHeader') return 'Its padding follows the window, not its box: from `xl` the edge controls sit in the page margin, which a frame narrower than the window does not have.'
  if (kit.GUIDE.OPEN[name]) return 'Opens on use: the first picture is its closed trigger; the last is drawn open.'
  if (SHELL_OF[name]) return `Opens on use: the picture is its trigger. Its panel is ${SHELL_OF[name]}'s, drawn open under [${SHELL_OF[name]}](#${SHELL_OF[name]}); try it live in the gallery, \`/__kit#${name}\`.`
  if (OPENS.has(name)) return `Interactive: the picture is its resting state. Try it live in the gallery, \`/__kit#${name}\`.`
  return null
}

// -- the body -----------------------------------------------------------------------------------

// THE CHAPTERS (the maintainer, 2026-12-12: "The page doesn't have a good chapter organization ... Remake it similar to
// the user manual"). A chapter is an h2, numbered, with a sentence under it; each part the words below write as an h2
// becomes one of its sections (h3), and its parts details (h4) - in the contents a chapter lists its sections, and the
// search finds every level. A section that no chapter names fails the build, so a new one cannot quietly go missing.
const CHAPTERS = [
  // A SUMMARY FIRST (the maintainer, 2026-12-12: "make a summary page with all element, from page title until the smallest
  // element, with all components, so I can easily review it and decide"): every text level, a page put together, and one
  // picture of every component, each linked to its entry - the whole kit on one screenful after another.
  { id: 'glance', title: 'At a glance', lede: 'Everything on one page to review: every text level from a page\'s title to the smallest, a page put together, and every component of the kit, drawn once.', sections: [] },
  { id: 'foundations', title: 'Foundations', lede: 'What every surface is made of: the principles, the two appearances, color, type, space, shape, motion, icons and access for everyone.',
    sections: ['principles', 'appearance', 'color', 'typography', 'spacing', 'shape', 'motion', 'icons', 'accessibility'] },
  { id: 'patterns', title: 'Patterns', lede: 'How the parts are put together: windows of every size, dialogs, lists, fields, menus, states and the agent at work.',
    sections: ['responsive', 'dialogs', 'patterns'] },
  { id: 'brand', title: 'Brand and words', lede: 'The logo and the assets around it, the words in the product, and how Proxyma speaks for itself.',
    sections: ['brand-logo', 'brand-assets', 'words', 'messaging'] },
  { id: 'components', title: 'Components', lede: null, sections: [] },
  { id: 'reference', title: 'Reference', lede: 'Everything the kit exports that is not a component, and how to add to the kit.', sections: [] },
]

// One step down: a section's h2 becomes an h3 and its h3 an h4.
const demote = html => html.replace(/<(\/?)h3\b/g, '<$1h4').replace(/<(\/?)h2\b/g, '<$1h3')
const chapterHead = (n, c, lede) => `<h2 id="${c.id}" class="chapter"><span class="num">${n}</span>${esc(c.title)}</h2>\n${lede ? `<p class="chapter-lede">${lede}</p>` : ''}`

const guideBlocks = new Map()
for (const block of guidelineBody({ repo: REPO, kit, picture }).split(/(?=<h2 )/)) {
  const id = (/^<h2 id="([^"]+)"/.exec(block) || [])[1]
  if (id) guideBlocks.set(id, block)
  else if (block.trim()) throw new Error('the guideline body has words before its first section')
}

const R = kit.REGISTRY
const parts = []
let specimenCount = 0
CHAPTERS.forEach((c, i) => {
  const n = i + 1
  if (c.id === 'components') {
    // The components' own introduction is the chapter's opening; each group a section, each component a detail.
    const intro = componentsIntro(kit).replace(/^<h2 id="components">[^<]*<\/h2>\n?/, '')
    parts.push(chapterHead(n, c, null), intro)
    for (const g of R.KIT_GROUPS) {
      parts.push(`<h3 id="group-${g.id}">${esc(g.title)}</h3>`)
      parts.push(`<p class="lede-sm">${md(g.summary)} <span class="badge">${esc(g.level)}</span></p>`)
      for (const e of R.KIT_REGISTRY.filter(x => x.group === g.id)) {
        const list = [...(kit.SPECIMENS.SPECIMENS[e.name] ?? []), ...(kit.GUIDE.OPEN[e.name] ?? [])]
        specimenCount += list.length
        const html = list.map((s, k) => specimen(s, `${e.name} #${k + 1}`)).join('')
        const note = noteFor(e.name)
        // A markdown-ish link in a note: [text](#anchor).
        parts.push(demote(componentEntry(e, html, { note }).replace(/\[([^\]]+)\]\((#[\w-]+)\)/g, '<a href="$2">$1</a>')))
      }
    }
    return
  }
  parts.push(chapterHead(n, c, c.lede))
  if (c.id === 'glance') {
    const P = kit.GUIDE.PICTURES
    parts.push(`<h3 id="glance-text">Text, largest to smallest</h3>`, picture(P['glance-scale']))
    parts.push(`<h3 id="glance-subtitle">A page title's subtitle</h3>`, `<p>Decided (the maintainer, 2026-12-12): B. A page's title carries its subtitle in caption ink, as every other heading does; the lead style stays for a paragraph that opens a page or a site section. A is drawn beside it for comparison.</p>`, picture(P['glance-subtitle']))
    parts.push(`<h3 id="glance-page">A page put together</h3>`, picture(P['glance-page']))
    parts.push(`<h3 id="glance-components">Every component</h3>`, `<p>One picture of each, by group. A name opens its entry, with its uses, its props and every specimen.</p>`)
    for (const g of R.KIT_GROUPS) {
      const cells = R.KIT_REGISTRY.filter(x => x.group === g.id).map(e => {
        const first = (kit.SPECIMENS.SPECIMENS[e.name] ?? kit.GUIDE.OPEN[e.name] ?? [])[0]
        if (!first) return ''
        const markup = specimen({ ...first, title: '' }, `glance ${e.name}`).replace('<p class="gl-spec-title"></p>', '')
        return `<div class="gl-glance-cell${first.wide || first.stage ? ' gl-wide' : ''}"><p class="gl-glance-name"><a href="#${e.name}">${esc(e.name)}</a></p>${markup}</div>`
      }).join('')
      parts.push(`<h4 id="glance-group-${g.id}">${esc(g.title)}</h4>`, `<div class="gl-glance">${cells}</div>`)
    }
    return
  }
  if (c.id === 'reference') {
    parts.push(demote(apiIndex(REPO, kit)), demote(extending()))
    return
  }
  for (const id of c.sections) {
    const block = guideBlocks.get(id)
    if (!block) throw new Error(`chapter ${c.id} names a section the guideline does not have: ${id}`)
    guideBlocks.delete(id)
    // "Patterns across components" is a chapter's worth already: its parts are the chapter's sections.
    parts.push(id === 'patterns' ? block.replace(/^<h2 id="patterns">[^<]*<\/h2>\n?/, '') : demote(block))
  }
})
if (guideBlocks.size) throw new Error(`sections no chapter names: ${[...guideBlocks.keys()].join(', ')}`)
const body = parts.join('\n\n')

if (failures.length) {
  console.error(`${failures.length} specimen(s) failed to render:\n  ${failures.join('\n  ')}`)
  process.exit(1)
}

// -- CSS ----------------------------------------------------------------------------------------

const tokens = tokenBlocks(REPO)
const appearanceBoxes = ['light', 'dark'].map(ap =>
  `.gl-ap-${ap}{${tokens.overridden.map(v => `--${v}:${tokens[ap][v]}`).join(';')}}`).join('\n')

const GUIDE_CSS = `
/* The guideline's own layout. Its rules name gl-* classes only, so none reaches into a specimen. */
/* THE HEADINGS, one step for each level as the app's (2026-12-12): a chapter (h2) opens with its number in the brand's
   legible ink, large, with room above it and a sentence under it; a section (h3) is a step smaller and a detail (h4) a step
   under that - set apart by space, with no line under any of them, as the app's headings since the same day. Only the
   document's own headings (children of the column), never a heading a kit picture draws. */
.content > h2.chapter{font-size:30px; line-height:38px; font-weight:700; margin:112px 0 10px; padding:0; border:0; display:flex; align-items:baseline; gap:14px}
.content > h2.chapter:first-of-type{margin-top:8px}
.content > h2.chapter .num{font-family:var(--font-readout); font-size:30px; color:rgb(var(--brand-legible)); margin:0}
.chapter-lede{font-size:17px; line-height:1.6; color:rgb(var(--ink-secondary)); margin:0 0 8px; max-width:62ch}
.content > h3{font-size:21px; line-height:30px; font-weight:600; margin:72px 0 14px; padding:0; border:0}
.content > h4, .gl-entry-head{font-size:16px; line-height:24px; font-weight:600; margin:40px 0 10px}
@media (max-width:960px){
  .content > h2.chapter,.content > h2.chapter .num{font-size:24px; line-height:32px}
  .content > h2.chapter{margin-top:72px}
  .content > h3{font-size:18px; line-height:26px; margin-top:48px}
}
/* The column is the theme's - the site's page column, every block its full width (doc-theme.css). */
.lede-sm{color:rgb(var(--ink-caption)); font-size:14px}
.gl-entry{margin:0 0 56px}
.gl-meta{margin:0 0 8px; font-size:13px; color:rgb(var(--ink-caption)); display:flex; flex-wrap:wrap; gap:6px; align-items:center}
.gl-purpose{font-size:16px; line-height:1.625; color:rgb(var(--ink-primary)); max-width:92ch}
.gl-useavoid{display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:4px 32px; max-width:120ch}
.gl-useavoid ul{font-size:14px}
.gl-label{font-size:14px; line-height:20px; font-weight:500; color:rgb(var(--ink-primary)); margin:0 0 4px}
.gl-related,.gl-note{font-size:13px; color:rgb(var(--ink-caption))}
/* A note is a quiet box, never a colored bar down its left edge (the house rule). */
.gl-note{background:rgb(var(--ink-primary) / .04); border:1px solid rgb(var(--line)); border-radius:8px; padding:8px 12px}
.gl-req{color:rgb(var(--danger)); margin-left:2px}
/* A type breaks between its words (break-word, not anywhere, so the column is at least its longest name): it split
   "SegmentedOption<T>[]" mid-name. */
.gl-props td:nth-child(2) code{white-space:normal; overflow-wrap:break-word}
.gl-props td:first-child{white-space:nowrap}
.gl-specs{display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:22px 28px; margin-top:18px}
.gl-spec{min-width:0; margin:0 0 22px}
.gl-specs > .gl-spec{margin:0}
.gl-spec.gl-wide{grid-column:1 / -1}
.gl-spec-title{margin:0 0 6px; font-size:13px; line-height:18px; font-weight:500; color:rgb(var(--ink-caption))}
.gl-spec > .gl-frame{border:1px solid rgb(var(--line) / .7); border-radius:8px; padding:18px; overflow-x:auto; min-width:0}
.gl-spec > .gl-stage{position:relative; transform:translateZ(0); overflow:hidden; border:1px solid rgb(var(--line) / .7); border-radius:8px; padding:0}
.gl-two{display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:0 28px}
.gl-two > .gl-spec{min-width:0}
.gl-sw{display:inline-block; width:26px; height:18px; border-radius:4px; border:1px solid rgb(var(--ink-caption) / .45); vertical-align:middle}
.gl-sw-lg{display:block; width:100%; height:44px; border-radius:6px; margin-bottom:4px}
.gl-hex{font-family:var(--font-readout); font-size:12px; color:rgb(var(--ink-caption)); margin-left:6px}
.gl-tokens td{white-space:nowrap}
.gl-tokens td:last-child{white-space:normal; min-width:16em}
.gl-ramp{display:grid; grid-template-columns:repeat(auto-fill,minmax(84px,1fr)); gap:12px; margin:0 0 22px}
.gl-ramp > div{display:flex; flex-direction:column; font-size:13px; min-width:0}
.gl-ramp .gl-hex{margin:0}
.gl-role{color:rgb(var(--ink-caption)); font-size:12px; line-height:1.4}
.gl-marks{display:flex; flex-wrap:wrap; gap:6px 14px; align-items:center}
.gl-inline{display:inline-flex; vertical-align:middle; margin-right:4px; background:none}
.gl-markterms td:first-child{min-width:11em}
.gl-markterms td:last-child{font-size:13px}
.gl-index{display:grid; grid-template-columns:repeat(auto-fill,minmax(250px,1fr)); gap:14px 24px; margin:0 0 24px}
.gl-index p{margin:4px 0 0; font-size:13px; line-height:1.9}
.gl-index p a{margin-right:8px; white-space:nowrap}
.gl-index-head{font-weight:600}
.gl-api td:first-child{white-space:nowrap}
.gl-types{font-size:13px; line-height:2.1}
.gl-types code{margin-right:4px}
/* On a phone the wide tables stack, each row a block and each cell a labeled line. */
@media (max-width:640px){
  .gl-stack table, .gl-stack tbody, .gl-stack tr, .gl-stack td{display:block; width:auto}
  .gl-stack thead{display:none}
  .gl-stack tr{padding:10px 12px; border-bottom:1px solid rgb(var(--line))}
  .gl-stack tbody tr:last-child{border-bottom:0}
  .gl-stack td{padding:2px 0; border:0; white-space:normal}
  .gl-stack td:empty{display:none}
  .gl-stack td + td::before{content:attr(data-label) ": "; color:rgb(var(--ink-caption)); font-size:13px; margin-right:4px}
  .gl-stack td code{white-space:normal; overflow-wrap:anywhere}
  .gl-tokens td:last-child{min-width:0}
}
@media (max-width:900px){
  .gl-specs,.gl-two,.gl-useavoid{grid-template-columns:minmax(0,1fr)}
  .gl-spec > .gl-frame{padding:12px}
}
/* The section pictures' few marks the kit has no class for (sectionPictures.tsx): the motion demo's dots, crossing in
   their own duration while the picture is under the pointer; a focus ring and a focused field drawn at rest; and the
   target round an icon button, 28px under a mouse and 44px on glass. Under .kit so they outrank the kit's own classes. */
.kit .gl-motion:hover .gl-dot{left:calc(100% - 12px)}
.kit .gl-focus-ring{outline:2px solid rgb(var(--brand-solid)); outline-offset:2px}
.kit .gl-focused{border-color:rgb(var(--brand-solid)); box-shadow:var(--focus-shadow)}
.kit .gl-target::after{content:""; position:absolute; left:50%; top:50%; width:28px; height:28px; transform:translate(-50%,-50%); border:1px dashed rgb(var(--brand-accent)); border-radius:6px; pointer-events:none}
.kit .gl-target-touch::after{width:44px; height:44px}
/* At a glance: every component once, in a grid of cells, each its name over its picture. */
.gl-glance{columns:2 260px; column-gap:22px; margin:8px 0 28px}
.gl-glance-cell{min-width:0; break-inside:avoid; margin:0 0 20px}
.gl-glance-cell.gl-wide{column-span:all}
.gl-glance-cell .gl-spec{margin:0}
.gl-glance-name{margin:0 0 6px; font-size:13px; line-height:18px; font-weight:600}
.gl-glance-name a{color:rgb(var(--ink-primary))}
/* One appearance's tokens on a box, so the three can sit side by side. */
${appearanceBoxes}
/* What the document's theme sets on bare elements goes back to the browser's defaults inside a
   specimen; the kit's own CSS below then styles it exactly as in the app. SVG, images
   and anything sized by an attribute keep their presentation attributes. */
@layer doc-reset{.${SCOPE}, .${SCOPE} *:not(svg, svg *, img, video, canvas, iframe, [width], [height]){all:revert}}
/* A specimen is the app, in the app's own face - restated here because the reset above reverts it. */
.${SCOPE}{font-family:var(--font-ui)}
`

const allMarkup = rendered.join('\n')
const css = await kitCss(allMarkup, kit.TAILWIND.default)

// Transitions are held off until the page has painted, as installMotion() does in the apps.
const MOTION_READY = `<script>requestAnimationFrame(function(){requestAnimationFrame(function(){document.documentElement.setAttribute('data-motion-ready','')})})</script>`

const componentCount = R.KIT_REGISTRY.length
let html = renderDocPage({
  title: 'Proxyma UI design guideline',
  doctype: 'Design - UI guideline',
  description: 'How Proxyma looks, behaves and speaks: principles, appearance, color, type, space, motion, responsive rules, icons, the logo and brand assets, words, copy and accessibility - and every component of the UI kit, drawn live.',
  lede: `How every Proxyma surface looks, behaves and speaks, and all ${componentCount} parts of the UI kit, drawn live by the kit itself. The switch beside the logo shows it in Light or Dark.`,
  body,
  themeLayer: 'doc',
  search: true,
  panelIntro: true,
  openContents: true,
  extraCss: GUIDE_CSS + '\n' + css,
  extraHead: MOTION_READY,
  footer: `Generated from the UI kit by <code>tools/docs/build-ui-guideline.mjs</code>. ${componentCount} components, ${specimenCount} specimens. Live in the gallery: <code>/__kit</code>.`,
})
html = html.replace(/<!--kit:(\d+)-->/g, (_, i) => rendered[Number(i)])

// Every kit export has its anchor - the same promise ui-guideline.test.mjs checks on the file.
const missing = kitExports(REPO).filter(e => !html.includes(`id="${e.name}"`)).map(e => e.name)
if (missing.length) {
  console.error(`Kit exports with no anchor in the guideline: ${missing.join(', ')}`)
  process.exit(1)
}

if (check) {
  const current = existsSync(OUT) ? readFileSync(OUT, 'utf8') : ''
  if (current !== html) {
    console.error('docs/ui-guideline.html is out of date - run: node tools/docs/build-ui-guideline.mjs')
    process.exit(1)
  }
  console.log('docs/ui-guideline.html is up to date')
} else {
  writeFileSync(OUT, html)
  console.log(`Wrote docs/ui-guideline.html - ${componentCount} components, ${specimenCount} specimens, ${Math.round(html.length / 1024)} KB`)
}
