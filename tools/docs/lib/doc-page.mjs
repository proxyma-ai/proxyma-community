// Assembles one self-contained HTML document - tokens, fonts, styles, behavior and inline SVG all
// in the file - so a generated document opens from a file:// URL, an artifact host or a GitHub
// "raw" view with no build step and no network.
//
// Colors are the product's: libs/ui-kit/tokens/proxyma-tokens.css is inlined as the first style
// block, so the document has exactly the Light, Proxyma and Dark appearances the apps have and
// follows any change to them on the next build. The page offers two of them, Light and Dark.

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
export const REPO = join(HERE, '..', '..', '..')

const read = p => readFileSync(join(REPO, p), 'utf8')
const b64 = p => readFileSync(join(REPO, p)).toString('base64')
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const stripTags = s => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()

export function slugify(text) {
  return stripTags(text).toLowerCase().replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

function fontFaces() {
  return [
    // The reading face of the documents is the app's own (maintainer, 2026-10-16: "use Proxyma's
    // font"), as are the UI guideline's specimens: Inter since 2026-10-30, the kit's --font-ui, at
    // the four weights the app loads (proxyma-fonts.css). This embedded Space Grotesk until
    // 2026-12-06, which the tokens no longer named, so every document fell back to the system face.
    ...[400, 500, 600, 700].map(w =>
      `@font-face{font-family:'Inter';font-style:normal;font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${b64(`design/docs-theme/fonts/inter-${w}-latin.woff2`)}) format('woff2')}`),
    `@font-face{font-family:'Orbitron';font-style:normal;font-weight:700;font-display:swap;src:url(data:font/woff2;base64,${b64('design/docs-theme/fonts/orbitron-700-latin.woff2')}) format('woff2')}`,
  ].join('\n')
}

/** The mark, without its XML prolog and comment, with ids made unique to this use. */
export function logoSvg(idPrefix = 'logo') {
  return read('design/proxyma.svg')
    .replace(/<\?xml[^?]*\?>/, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\sid="([^"]+)"/g, ` id="${idPrefix}-$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${idPrefix}-$1)`)
    .replace('<svg ', '<svg aria-hidden="true" focusable="false" ')
    .trim()
}

/**
 * THE APP'S SCROLLBAR, taken from the kit rather than restated: the global thin-scrollbar rules in
 * libs/ui-kit/tokens/proxyma-primitives.css, cut out of that file at build time, so a document's
 * page and contents panel scroll exactly as every region of the app does and follow any change to
 * it on the next build (maintainer, 2026-10-15). Fails the build if the block cannot be found -
 * a document quietly back on the browser's wide default bar is the thing this exists to prevent.
 */
export function scrollbarCss() {
  const css = read('libs/ui-kit/tokens/proxyma-primitives.css')
  const m = /\n\s*\* \{\s*scrollbar-width:[\s\S]*?\*::-webkit-scrollbar-thumb:hover \{[^}]*\}/.exec(css)
  if (!m) throw new Error('proxyma-primitives.css: the global scrollbar rules were not found - update scrollbarCss()')
  return m[0].trim().replace(/\n\s+/g, '\n')
}

/**
 * Gives every h2/h3 an id (kept when the source sets one) and returns the body plus a two-level
 * outline for the table of contents.
 */
export function outline(body) {
  const seen = new Set()
  const sections = []
  const html = body.replace(/<h([23])(\s[^>]*)?>([\s\S]*?)<\/h\1>/g, (m, level, attrs = '', inner) => {
    let id = (/\sid="([^"]+)"/.exec(attrs) || [])[1]
    if (!id) {
      id = slugify(inner) || `section-${seen.size + 1}`
      let n = 2
      while (seen.has(id)) id = `${slugify(inner)}-${n++}`
      attrs = `${attrs} id="${id}"`
    }
    seen.add(id)
    // A section number is its own span; keep a space between it and the title in the contents.
    const text = stripTags(inner.replace(/<\/span>/g, '</span> '))
    if (level === '2') sections.push({ id, text, children: [] })
    else if (sections.length) sections[sections.length - 1].children.push({ id, text })
    return `<h${level}${attrs}>${inner}</h${level}>`
  })
  return { html, sections }
}

const CARET = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>'

function tocHtml(sections, open = false) {
  const items = sections.map((s, i) => {
    if (!s.children.length) return `<li><div class="toc-row"><a href="#${s.id}">${esc(s.text)}</a></div></li>`
    const subId = `sub-${i}`
    const kids = s.children.map(c => `<li><a href="#${c.id}">${esc(c.text)}</a></li>`).join('')
    return `<li><div class="toc-row"><a href="#${s.id}">${esc(s.text)}</a><button class="toc-caret" type="button" aria-expanded="${open}" aria-controls="${subId}" aria-label="${open ? 'Collapse' : 'Expand'} ${esc(s.text)}">${CARET}</button></div><ol id="${subId}"${open ? '' : ' hidden'}>${kids}</ol></li>`
  })
  return `<ol>${items.join('')}</ol>`
}

/**
 * THE SEARCH INDEX of a document with `search` (the UI guideline, 2026-12-12 - the maintainer: "can't search"): one entry
 * per h2, h3 and h4 - its id, its title, the titles of the headings above it, and the start of its text - written into
 * the page as JSON for doc-search.js, so the search runs with no network and no build step. ASCII out, as every
 * generated document is.
 */
function searchIndex(html) {
  const heads = []
  const re = /<h([234])(\s[^>]*)?>([\s\S]*?)<\/h\1>/g
  let m
  while ((m = re.exec(html))) {
    const id = (/\sid="([^"]+)"/.exec(m[2] || '') || [])[1]
    heads.push({ level: Number(m[1]), id, title: stripTags(m[3].replace(/<\/span>/g, '</span> ')), start: m.index, end: re.lastIndex })
  }
  const path = []
  return heads.filter(h => h.id).map((h, i) => {
    const next = heads[i + 1]
    path.length = h.level - 2
    const parents = path.filter(Boolean).slice()
    path[h.level - 2] = h.title
    const part = html.slice(h.end, next ? next.start : undefined)
      .replace(/<!--[\s\S]*?-->/g, ' ')
      // What a reader would not search for - a component's level and file - is marked to be left out.
      .replace(/<(\w+)[^>]*\sdata-nosearch[^>]*>[\s\S]*?<\/\1>/g, ' ')
      .replace(/<(td|th|li|p)\b/g, ' <$1')
    const text = decode(stripTags(part))
    // A chapter's number is the contents' business, not the path's.
    return { id: h.id, t: decode(h.title.replace(/^\d+\s+/, '')), p: parents.map(x => decode(x.replace(/^\d+\s+/, ''))).join(' / '), l: h.level, x: text.slice(0, 360) }
  })
}

const decode = t => t.replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))

const asciiJson = v => JSON.stringify(v).replace(/[\u007f-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).replace(/</g, '\\u003c')

const SEARCH_ICON = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg>'

// Runs before first paint, so a stored appearance never flashes the default one, nor a stored
// contents width the default width. Mirrors apply() and the TOC_* bounds in doc-theme.js; change
// both together. Light unless this reader chose Dark - the operating system is not asked
// (maintainer, 2026-10-26: "just light and dark, default to light").
const PREPAINT = `(function(){var r=document.documentElement;var d=false;try{d=localStorage.getItem('proxyma-docs-theme')==='dark'}catch(e){}r.setAttribute('data-mode',d?'dark':'light');try{var w=parseInt(localStorage.getItem('proxyma-docs-toc-width'),10);if(w>=200&&w<=480)r.style.setProperty('--toc-width',w+'px');}catch(e){}})();`

// The Light/Dark switch's thumb carries the sun or the moon of the appearance it is on.
const SUN = '<svg class="sun" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="2.6"/><path d="M8 1.8v1.4M8 12.8v1.4M1.8 8h1.4M12.8 8h1.4M3.6 3.6l1 1M11.4 11.4l1 1M3.6 12.4l1-1M11.4 4.6l1-1"/></svg>'
const MOON = '<svg class="moon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.2 9.6A5.4 5.4 0 0 1 6.4 2.8a5.4 5.4 0 1 0 6.8 6.8z"/></svg>'

/**
 * @param {object} o
 * @param {string} o.title        page title and h1
 * @param {string} o.doctype      the small caps line above the contents ("Architecture")
 * @param {string} o.description  meta description
 * @param {string} o.lede         one-paragraph introduction under the h1 (HTML)
 * @param {string} o.body         the document's sections (HTML with h2/h3)
 * @param {string} [o.extraCss]   page-specific CSS, after the theme
 * @param {string} [o.extraHead]  extra <head> markup (e.g. a component stylesheet)
 * @param {string} [o.footer]     HTML under the table of contents
 * @param {string} [o.themeLayer] puts the theme in this cascade layer, so unlayered CSS after it
 *                                (a component stylesheet scoped to a subtree) wins whatever its
 *                                specificity. Omitted, the theme is unlayered as it always was.
 * @param {boolean} [o.search]    a search box over the contents, searching every h2, h3 and h4 (doc-search.js)
 * @param {boolean} [o.panelIntro] the title and the lede at the top of the contents panel, as the user manual has
 *                                them, rather than over the first section
 * @param {boolean} [o.openContents] every section of the contents open at first, as the manual's chapters are
 */
export function renderDocPage({ title, doctype, description, lede = '', body, extraCss = '', extraHead = '', footer = '', themeLayer, search = false, panelIntro = false, openContents = false }) {
  const { html, sections } = outline(body)
  const tokens = read('libs/ui-kit/tokens/proxyma-tokens.css')
  const theme = readFileSync(join(HERE, 'doc-theme.css'), 'utf8') +
    `\n/* The app's scrollbar, from libs/ui-kit/tokens/proxyma-primitives.css (scrollbarCss) */\n${scrollbarCss()}\n`
  const behavior = readFileSync(join(HERE, 'doc-theme.js'), 'utf8')
  return `<!doctype html>
<html lang="en" data-mode="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="generator" content="tools/docs - do not edit this file by hand">
<script>${PREPAINT}</script>
<style>${fontFaces()}</style>
<style>${tokens}</style>
<style>${themeLayer ? `@layer ${themeLayer}{
${theme}}` : theme}</style>

${search ? `<style>${readFileSync(join(HERE, 'doc-search.css'), 'utf8')}</style>` : ''}
${extraCss ? `<style>${extraCss}</style>` : ''}
${extraHead}
</head>
<body>
<div class="layout">
  <aside class="toc${openContents ? ' toc-chapters' : ''}" id="toc">
    <div class="toc-head">
      <div class="toc-brand">
        <a class="brandmark" href="#top">${logoSvg('toc-logo')}<span>Proxyma</span></a>
        <button class="appearance" type="button" role="switch" aria-checked="false" aria-label="Dark appearance" title="Dark appearance"><span class="thumb">${SUN}${MOON}</span></button>
      </div>
      ${panelIntro ? '' : `<p class="doctype">${esc(doctype)}</p>`}
      ${search ? `<div class="doc-search" role="search"><span class="doc-search-icon">${SEARCH_ICON}</span><input id="doc-search" type="search" autocomplete="off" spellcheck="false" placeholder="Search" aria-label="Search this document" aria-controls="doc-results"><kbd class="doc-search-key" aria-hidden="true">/</kbd></div>` : ''}
      ${sections.some(s => s.children.length) ? `<div class="toc-tools" hidden><button type="button" data-toc-all="open">Expand all</button><button type="button" data-toc-all="close">Collapse all</button></div>` : ''}
    </div>
    <div class="toc-body">
      ${panelIntro ? `<div class="toc-intro"><p class="toc-title">${esc(title)}</p>${lede ? `<p class="toc-lede">${lede}</p>` : ''}</div>` : ''}
      ${search ? '<div class="doc-results" id="doc-results" role="region" aria-live="polite" hidden></div>' : ''}
      <nav aria-label="Contents">${tocHtml(sections, openContents)}</nav>
      ${footer ? `<div class="toc-foot">${footer}</div>` : ''}
    </div>
  </aside>
  <div class="toc-resize" role="separator" aria-orientation="vertical"></div>
  <main class="content" id="top">
    <h1${panelIntro ? ' class="sr-only"' : ''}>${esc(title)}</h1>
    ${lede && !panelIntro ? `<p class="lede">${lede}</p>` : ''}
    ${html}
  </main>
</div>
<script>${behavior}</script>
${search ? `<script type="application/json" id="doc-search-index">${asciiJson(searchIndex(html))}</script>
<script>${readFileSync(join(HERE, 'doc-search.js'), 'utf8')}</script>` : ''}
</body>
</html>
`
}
