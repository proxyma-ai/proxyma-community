import type { CSSProperties, ReactNode } from 'react'
import { Bot, Brain, Check, FileSearch, FileText, Globe, Plus, Search, Settings, Sparkles, Workflow, X } from 'lucide-react'
import {
  ActivityLine, Badge, Button, Caption, EditableText, EmptyState, ErrorState, Eyebrow, Field, IconButton, IconCountButton, InlineCode, Kbd, PageTitle, SectionHeading,
  List, ListRow, ListRowSkeleton, OptionalLabel, Pager, Select, SettingsSection, SubNavTabs, SwitchRow, TABLE_CLASS, TD, THEAD_TR,
  TR, TableCard, Th, TEXT, ToolCallRow, cn,
} from '@/components/ui/kit'
import { BREAKPOINTS, LAYERS, MOTION } from '@/dev/kitTokens'
import type { Picture } from './pictures'

/**
 * A PICTURE FOR EVERY SECTION (the maintainer, 2026-12-12: "Each section should have visual description instead of just
 * text", and of typography: "it should have sample content", with a type specimen as the reference - each heading level
 * at its sizes beside each other, then body text and lists). Drawn with the kit like every other picture here; the build
 * renders them to static HTML (build-ui-guideline.mjs). English only, as the guideline is.
 */

const noop = () => undefined

/** Two columns side by side under their own names - Mouse and Touch, Light and Dark, Write and Not. */
function Columns({ heads, children, className }: { heads: ReactNode[]; children: ReactNode[]; className?: string }) {
  return (
    <div className={cn('grid w-full gap-x-8 gap-y-3 grid-cols-1 sm:grid-cols-2', className)}>
      {heads.map((h, i) => (
        <div key={i} className="min-w-0">
          <p className="mb-3 border-b border-line/60 pb-2 text-xs font-medium text-ink-caption">{h}</p>
          {children[i]}
        </div>
      ))}
    </div>
  )
}

// -- typography -------------------------------------------------------------------------------------------------------

// Each level's size under a mouse, and the variables an app shell on a touch screen sets (proxyma-tokens.css, "THE TYPE
// SCALE ON GLASS") - set here on the Touch column's own box, so the same TEXT roles draw at their touch sizes.
const TOUCH_VARS = {
  '--text-page': '26px', '--leading-page': '32px', '--text-heading': '21px', '--leading-heading': '28px',
  '--text-section': '18px', '--leading-section': '24px', '--text-lg': '16px', '--leading-lg': '22px',
  '--text-sm': '15px', '--leading-sm': '20px', '--text-base': '15px', '--leading-base': '22px',
  '--text-xs': '13px', '--leading-xs': '18px', '--text-code': '13px', '--leading-code': '20px',
} as CSSProperties

const LEVELS = [
  { tag: 'Heading 1', role: TEXT.pageTitle, token: 'text-page', weight: 'Semibold', mouse: '22/28', touch: '26/32', sub: 'A page\'s title, and what the page is for under it.' },
  { tag: 'Heading 2', role: TEXT.heading, token: 'text-heading', weight: 'Semibold', mouse: '18/24', touch: '21/28', sub: 'A dialog\'s or a Settings tab\'s title, with its subtitle.' },
  { tag: 'Heading 3', role: TEXT.section, token: 'text-section', weight: 'Semibold', mouse: '16/22', touch: '18/24', sub: 'A section of a page, or a group of a dialog.' },
  { tag: 'Heading 4', role: TEXT.title, token: 'text-lg', weight: 'Semibold', mouse: '14/20', touch: '16/22', sub: 'A group inside one, or a card\'s or a panel\'s title.' },
  { tag: 'Label', role: TEXT.label, token: 'text-sm', weight: 'Medium', mouse: '13/18', touch: '15/20', sub: null },
]

function Spec({ children }: { children: ReactNode }) {
  return <p className="mt-1.5 font-mono text-xs text-ink-disabled">{children}</p>
}

function Headings({ touch }: { touch?: boolean }) {
  return (
    <div className="space-y-5" style={touch ? TOUCH_VARS : undefined}>
      {LEVELS.map(l => (
        <div key={l.tag}>
          <p className={l.role}>{l.tag}</p>
          {/* Every heading's subtitle under it, 4px down, in caption ink (2026-12-12); a field's label has none - its
              description is its tooltip. */}
          {l.sub && <p className={cn(TEXT.caption, 'mt-1')}>{l.sub}</p>}
          <Spec>Inter {l.weight} {touch ? l.touch : l.mouse} - {l.token}{l.sub ? ' - subtitle: caption, 4px under it' : ' - its description is its tooltip'}</Spec>
        </div>
      ))}
    </div>
  )
}

const READING = 'Proxyma indexes the documents a team already has - on a share, in Jira, in Confluence - keeps them in sync as they change, and answers with the passage it found, cited.'

function BodyText({ touch }: { touch?: boolean }) {
  const t = (mouse: string, glass: string) => (touch ? glass : mouse)
  return (
    <div className="space-y-5" style={touch ? TOUCH_VARS : undefined}>
      <div>
        <Caption>Lead</Caption>
        <Spec>Inter Regular {t('14/20', '16/22')} - TEXT.lead</Spec>
        <p className={cn(TEXT.lead, 'mt-2 max-w-[60ch]')}>Search and an AI agent over your own documents and systems.</p>
      </div>
      <div>
        <Caption>Reading text</Caption>
        <Spec>Inter Regular {t('13/20', '15/22')} - TEXT.body</Spec>
        <p className={cn(TEXT.body, 'mt-2 max-w-[60ch]')}>{READING}</p>
      </div>
      <div>
        <Caption>UI text and caption</Caption>
        <Spec>Inter Regular {t('13/18 and 12/16', '15/20 and 13/18')} - TEXT.option, TEXT.caption</Spec>
        <p className={cn(TEXT.option, 'mt-2')}>Re-index the folder every hour</p>
        <p className={TEXT.caption}>Last synced 4 minutes ago - 1,284 documents</p>
      </div>
      <div className="grid grid-cols-2 gap-6">
        <div>
          <Caption>Numbered list</Caption>
          <ol className={cn(TEXT.body, 'mt-2 list-decimal space-y-1 pl-5 marker:text-ink-caption')}>
            <li>Add a source.</li><li>Pick an AI model.</li><li>Ask a question.</li>
          </ol>
        </div>
        <div>
          <Caption>List</Caption>
          <ul className={cn(TEXT.body, 'mt-2 list-disc space-y-1 pl-5 marker:text-ink-caption')}>
            <li>Files and folders</li><li>Web pages</li><li>Jira and Confluence</li>
          </ul>
        </div>
      </div>
      <div>
        <Caption>Code</Caption>
        <Spec>The code face {t('12/18', '13/20')} - TEXT.code</Spec>
        <p className="mt-2"><InlineCode>docker compose up -d</InlineCode></p>
      </div>
    </div>
  )
}

// -- the calm panel, for Principles and Appearance --------------------------------------------------------------------

function CalmPanel() {
  return (
    <div className="space-y-4">
      <SettingsSection title="Web search" caption="How the agent searches the public web.">
        <SwitchRow title="Search the web" caption="Lets the agent search and read public pages." checked onChange={noop} />
        <Field label={<OptionalLabel word="optional">Search engine ID</OptionalLabel>} hint="The ID of your Programmable Search Engine.">
          <EditableText value="" placeholder="a1b2c3d4e5f6g7h8i" label="Search engine ID" onCommit={noop} framed />
        </Field>
      </SettingsSection>
      <div className="flex justify-end gap-2"><Button variant="secondary">Cancel</Button><Button>Save</Button></div>
    </div>
  )
}

function NoisyPanel() {
  // What the principles rule out, drawn on purpose: a brand-colored background, an eyebrow pill, an icon in a tile, upper
  // case, two primary actions and a glow.
  return (
    <div className="space-y-4 rounded-lg bg-brand-pale p-4">
      <span className="inline-block rounded-full bg-brand-solid px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-brand-on-solid">New</span>
      <div className="flex items-center gap-3">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-solid text-brand-on-solid"><Sparkles size={18} aria-hidden="true" /></span>
        <p className="text-sm font-bold uppercase tracking-wide text-brand-legible">Supercharge your search!</p>
      </div>
      <div className="flex gap-2"><Button>Search The Web</Button><Button>Learn More</Button></div>
    </div>
  )
}

function Verdict({ ok, children }: { ok: boolean; children: ReactNode }) {
  const I = ok ? Check : X
  return <span className={cn('inline-flex items-center gap-1.5', ok ? 'text-success' : 'text-danger')}><I size={14} aria-hidden="true" />{children}</span>
}

/** One row of a Write / Not pair: what to write, and what not to, each drawn as it would show. */
function DoDont({ rows }: { rows: { why: string; ok: ReactNode; not: ReactNode }[] }) {
  return (
    <div className="w-full">
      <div className="grid grid-cols-[minmax(0,10rem)_1fr_1fr] gap-x-6 border-b border-line/60 pb-2 text-xs font-medium">
        <span className="text-ink-caption">Rule</span><Verdict ok>Write</Verdict><Verdict ok={false}>Not</Verdict>
      </div>
      {rows.map(r => (
        <div key={r.why} className="grid grid-cols-[minmax(0,10rem)_1fr_1fr] items-center gap-x-6 border-b border-line/30 py-3 last:border-b-0">
          <Caption>{r.why}</Caption>
          <div className="min-w-0">{r.ok}</div>
          <div className="min-w-0 opacity-80">{r.not}</div>
        </div>
      ))}
    </div>
  )
}

// -- planes, layers, motion ---------------------------------------------------------------------------------------------

function Planes() {
  return (
    <div className="relative rounded-lg border border-line/45 bg-canvas p-4">
      <p className="mb-2 text-xs font-medium text-ink-caption">The page - canvas</p>
      <div className="rounded-lg border border-line bg-surface p-4 shadow-card">
        <p className="mb-2 text-xs font-medium text-ink-caption">A card - surface, a hairline</p>
        <div className="flex h-7 items-center rounded-md border border-edge bg-field px-2.5 text-xs italic text-ink-caption">A field - field, its edge</div>
        <div className="mt-3 rounded-md bg-ink-caption/5 px-2.5 py-1.5 text-xs text-ink-secondary">A well or a selected fill - a shade over its plane</div>
      </div>
      <div className="surface-float absolute -bottom-3 right-4 rounded-lg border border-line/45 px-3 py-2 text-xs text-ink-primary shadow-float">What floats - a menu, a popover</div>
    </div>
  )
}

const SHOWN_LAYERS = ['z-sticky', 'z-header', 'z-dialog', 'z-toast', 'z-float', 'z-tooltip', 'z-status']

function Layers() {
  const shown = LAYERS.filter(l => SHOWN_LAYERS.includes(l.cls))
  return (
    <div className="w-full">
      <div className="relative" style={{ height: 40 + shown.length * 34 }}>
        <div className="absolute left-0 right-[30%] bottom-0 h-10 rounded-md border border-line bg-canvas px-3 text-xs leading-10 text-ink-caption">The page, in the flow</div>
        {shown.map((l, i) => (
          <div key={l.cls} className="absolute h-10 truncate whitespace-nowrap rounded-md border border-line/70 bg-surface px-3 text-xs leading-10 text-ink-primary shadow-card"
            style={{ left: `${(i + 1) * 4}%`, right: `${30 - (i + 1) * 4}%`, bottom: (i + 1) * 34 }}>
            <span className="font-mono">{l.cls}</span> <span className="text-ink-caption">{l.value} - {l.use}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

const EASES: Record<string, string> = Object.fromEntries(MOTION.filter(m => m.token.startsWith('--ease')).map(m => [m.cls, m.value]))

function Curve({ bezier, label }: { bezier: string; label: string }) {
  const [x1, y1, x2, y2] = (/\(([^)]+)\)/.exec(bezier)?.[1] ?? '0,0,1,1').split(',').map(Number)
  const s = 64
  return (
    <div className="flex flex-col items-start gap-1">
      <svg width={s + 8} height={s + 8} viewBox={`-4 -4 ${s + 8} ${s + 8}`} aria-hidden="true">
        <rect x="0" y="0" width={s} height={s} fill="none" stroke="rgb(var(--line))" />
        <path d={`M0 ${s} C ${x1 * s} ${s - y1 * s} ${x2 * s} ${s - y2 * s} ${s} 0`} fill="none" stroke="rgb(var(--brand-accent))" strokeWidth="2" />
      </svg>
      <span className="text-xs font-mono text-ink-primary">{label}</span>
      <span className="text-xs text-ink-caption">{bezier.replace('cubic-bezier', '')}</span>
    </div>
  )
}

function MotionDemo() {
  const durations = MOTION.filter(m => m.token.startsWith('--motion'))
  return (
    <div className="gl-motion w-full space-y-5">
      <div className="space-y-3">
        {durations.map(d => (
          <div key={d.cls} className="grid grid-cols-[7rem_1fr] items-center gap-4">
            <span className="text-xs font-mono text-ink-primary">{d.cls} <span className="text-ink-caption">{d.value}</span></span>
            <div className="gl-track relative h-3 rounded-full bg-ink-caption/10">
              <span className="gl-dot absolute left-0 top-0 h-3 w-3 rounded-full bg-brand-accent" style={{ transition: `left var(${d.token}) var(--ease-out)` }} />
            </div>
          </div>
        ))}
        <Caption>Point at the picture: each dot crosses in its duration, on the arriving curve.</Caption>
      </div>
      <div className="flex flex-wrap gap-8">
        {Object.entries(EASES).map(([cls, v]) => <Curve key={cls} bezier={v} label={cls} />)}
      </div>
    </div>
  )
}

// -- responsive ---------------------------------------------------------------------------------------------------------

const RULER_MAX = 1600

function Breakpoints() {
  const widths = BREAKPOINTS.filter(b => /min-width/.test(b.query)).map(b => ({ cls: b.cls, px: Number(/(\d+)px/.exec(b.query)?.[1]) }))
  const devices = [{ name: 'Phone', px: 375 }, { name: 'Tablet upright', px: 768 }, { name: 'Phone on its side', px: 812 }, { name: 'Laptop', px: 1280 }]
  const at = (px: number) => `${(px / RULER_MAX) * 100}%`
  return (
    <div className="w-full space-y-6">
      <div className="relative h-36">
        <div className="absolute left-0 right-0 top-[4.5rem] h-px bg-line" />
        {widths.map(w => (
          <div key={w.cls} className="absolute top-14 -translate-x-1/2 text-center" style={{ left: at(w.px) }}>
            <div className="mx-auto h-8 w-px bg-brand-accent" />
            <p className="mt-1 text-xs font-mono text-ink-primary">{w.cls}</p>
            <p className="text-xs text-ink-caption data-readout">{w.px}</p>
          </div>
        ))}
        {/* Each device on a line of its own, its mark down to the ruler. */}
        {devices.map((d, i) => (
          <div key={d.name} className="absolute whitespace-nowrap text-xs text-ink-secondary" style={{ left: at(d.px), top: i * 14 }}>
            <span className="absolute left-0 top-3 w-px bg-ink-caption/40" style={{ height: 60 - i * 14 }} />
            <span className="pl-1.5">{d.name} <span className="text-ink-caption data-readout">{d.px}</span></span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-6">
        <Sketch label="Phone - one column; the header steps aside" w={86} h={160}>
          <div className="h-3 rounded-sm bg-ink-caption/15" /><div className="mt-2 flex-1 space-y-1.5"><Bar /><Bar /><Bar short /></div><div className="h-5 rounded-sm border border-edge bg-field" />
        </Sketch>
        <Sketch label="Tablet upright - md: rows side by side" w={130} h={176}>
          <div className="h-3 rounded-sm bg-ink-caption/15" /><div className="mt-2 grid flex-1 grid-cols-2 gap-2"><div className="space-y-1.5"><Bar /><Bar short /></div><div className="space-y-1.5"><Bar /><Bar /></div></div>
        </Sketch>
        <Sketch label="Laptop - lg: the sidebar, the page column" w={220} h={150}>
          <div className="flex flex-1 gap-2"><div className="w-14 space-y-1.5 rounded-sm bg-ink-caption/10 p-1.5"><Bar /><Bar /><Bar short /></div><div className="flex-1 space-y-1.5"><div className="h-3 rounded-sm bg-ink-caption/15" /><Bar /><Bar /><Bar short /></div></div>
        </Sketch>
      </div>
    </div>
  )
}

function Bar({ short }: { short?: boolean }) {
  return <div className={cn('h-2 rounded-sm bg-ink-caption/15', short ? 'w-2/3' : 'w-full')} />
}

function Sketch({ label, w, h, children }: { label: string; w: number; h: number; children: ReactNode }) {
  return (
    <div className="space-y-2" style={{ width: Math.max(w, 130) }}>
      <div className="flex flex-col gap-1 rounded-lg border border-line bg-canvas p-2" style={{ width: w, height: h }}>{children}</div>
      <Caption>{label}</Caption>
    </div>
  )
}

// -- accessibility --------------------------------------------------------------------------------------------------------

function Access() {
  return (
    <div className="grid w-full gap-8 sm:grid-cols-3">
      <div className="space-y-3">
        <p className={TEXT.label}>Focus is always visible</p>
        <div className="flex flex-col items-start gap-4">
          <Button className="gl-focus-ring">Save</Button>
          <div className="gl-focused flex h-7 w-48 items-center rounded-md border border-edge bg-field px-2.5 text-xs text-ink-primary">https://wiki.example.com</div>
        </div>
        <Caption>A ring on a control, the accent edge and a soft shadow on a field.</Caption>
      </div>
      <div className="space-y-3">
        <p className={TEXT.label}>A target, a name</p>
        <div className="flex items-center gap-6">
          <span className="gl-target relative inline-flex"><IconButton icon={Search} label="Search" /></span>
          <span className="gl-target gl-target-touch relative inline-flex"><IconButton icon={Settings} label="Settings" /></span>
        </div>
        <Caption>28px under a mouse, 44px on glass; every icon button has a name read aloud.</Caption>
      </div>
      <div className="space-y-3">
        <p className={TEXT.label}>Contrast</p>
        <div className="space-y-1.5">
          <p className="text-sm text-ink-primary">Primary ink <span className="text-xs text-ink-caption data-readout">9:1 or more</span></p>
          <p className="text-sm text-ink-secondary">Secondary ink <span className="text-xs text-ink-caption data-readout">9:1 or more</span></p>
          <p className="text-sm text-ink-caption">Caption ink <span className="data-readout">5.1:1 or more</span></p>
          <p className="text-sm text-ink-disabled">Disabled ink <span className="data-readout">3:1, never text to read</span></p>
        </div>
      </div>
    </div>
  )
}

// -- patterns -------------------------------------------------------------------------------------------------------------

function FieldAnatomy() {
  const notes = [
    'The title, and "optional" beside it where it may be left empty.',
    'What it is for is the title\'s own tooltip - no line under it, no "i" beside it.',
    'The control under the title: a box at rest as well as open.',
    'An error under the control it is about.',
    'A switch at the far right of its row.',
  ]
  return (
    <div className="grid w-full gap-8 sm:grid-cols-[minmax(0,1fr)_minmax(0,16rem)]">
      <div className="space-y-6">
        <Field label={<OptionalLabel word="optional">Search engine ID</OptionalLabel>} hint="The ID of your Programmable Search Engine.">
          <EditableText value="a1b2c3d4e5f6g7h8i" label="Search engine ID" onCommit={noop} framed />
        </Field>
        <Field label="Provider" hint="Which service answers.">
          {id => <Select id={id} value="anthropic" onChange={noop} options={[{ value: 'anthropic', label: 'Anthropic' }, { value: 'openai', label: 'OpenAI' }]} />}
        </Field>
        <Field label="Base URL" hint="Where the service is reached." error="Enter an address that starts with https://.">
          <EditableText value="api.example.com" label="Base URL" onCommit={noop} framed />
        </Field>
        <List><SwitchRow title="Wait for whole replies" caption="For a gateway that ignores streaming." checked={false} onChange={noop} /></List>
      </div>
      <ol className="list-decimal space-y-2 pl-5 text-xs text-ink-secondary marker:text-ink-caption">{notes.map(n => <li key={n}>{n}</li>)}</ol>
    </div>
  )
}

function Records() {
  return (
    <div className="w-full">
      <List>
        <ListRow title="Product wiki" caption="Confluence - 812 documents - synced 4 minutes ago" leading={<Globe size={16} className="text-ink-caption" aria-hidden="true" />} meta={<Badge label="Syncing" variant="outline" size="sm" />} chevron onClick={noop} />
        <ListRow title="Support tickets" caption="Jira - 4,120 documents" leading={<FileText size={16} className="text-ink-caption" aria-hidden="true" />} chevron onClick={noop} />
        <ListRow title="Shared drive" caption="Network share - 18,940 documents" leading={<FileSearch size={16} className="text-ink-caption" aria-hidden="true" />} chevron onClick={noop} />
      </List>
      <Pager page={0} pages={4} onPage={noop} countText="64 sources" pageText="Page 1 of 4" previousLabel="Previous" nextLabel="Next" numbered pageLabel={p => `Page ${p + 1}`} />
    </div>
  )
}

function States() {
  return (
    <Columns heads={['Empty', 'Loading and failed']}>
      {[
        <EmptyState key="e" title="No skills yet" action={<Button size="sm"><Plus size={14} aria-hidden="true" />Add skill</Button>}>A skill teaches the agent a procedure. Add one and it can be loaded with /.</EmptyState>,
        <div key="l" className="space-y-2"><ListRowSkeleton /><ListRowSkeleton /><ErrorState title="Could not load the preview" action={<Button variant="hyperlink">Try again</Button>}>The file may have been moved.</ErrorState></div>,
      ]}
    </Columns>
  )
}

function AgentAtWork() {
  return (
    <div className="w-full space-y-2">
      <ActivityLine icon={Brain} state="running" label="Thinking" elapsed="4s" />
      <ToolCallRow icon={Search} state="done" label="Searched install base for DX-400" elapsed="2s" onOpen={noop} />
      <ToolCallRow icon={FileText} state="failed" label="Read sbom-dx400.json" error="File not found in the index" onOpen={noop} />
      <ToolCallRow icon={Bot} state="running" label="Asking the release checker" onOpen={noop} />
      <div className="flex items-center gap-3 pt-2">
        <IconCountButton icon={Workflow} label="Agents - 2 working" count="2 agents" working onClick={noop} />
        <Caption as="span">The tool's own icon is its one mark; its color is the call's state.</Caption>
      </div>
    </div>
  )
}

function TabsTables() {
  return (
    <div className="w-full space-y-4">
      <SubNavTabs ariaLabel="Sections" active="users" onChange={noop} tabs={[{ key: 'overview', label: 'Overview' }, { key: 'users', label: 'Users', count: 12 }, { key: 'usage', label: 'Usage & Cost' }]} />
      <TableCard ariaLabel="Users">
        <table className={TABLE_CLASS}>
          <thead><tr className={THEAD_TR}><Th>Name</Th><Th>Role</Th><Th>Status</Th></tr></thead>
          <tbody>
            {[['Anna Weber', 'Admin', 'Active', 'success'], ['Minh Tran', 'Viewer', 'Invited', 'warning']].map(r => (
              <tr key={r[0]} className={TR}>
                <td className={TD}>{r[0]}</td>
                <td className={TD} data-label="Role"><Badge label={r[1]} variant="outline" /></td>
                <td className={TD} data-label="Status"><Badge label={r[2]} variant={r[3] as 'success' | 'warning'} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableCard>
    </div>
  )
}

// -- at a glance ----------------------------------------------------------------------------------------------------------

// EVERY ELEMENT, FROM THE PAGE'S TITLE TO THE SMALLEST (the maintainer, 2026-12-12: "make a summary page with all element, from
// page title until the smallest element, with all components, so I can easily review it and decide").
const SUB = (text: string) => <p className={cn(TEXT.caption, 'mt-1')}>{text}</p>

const SCALE: { name: string; spec: string; node: ReactNode }[] = [
  { name: 'Page title - H1', spec: '22/28 600 + caption', node: <><p className={TEXT.pageTitle}>Sources</p>{SUB('Everything Proxyma searches, and how up to date it is.')}</> },
  { name: 'Dialog or tab title - H2', spec: '18/24 600 + caption', node: <><p className={TEXT.heading}>Add a web page</p>{SUB('The page and the pages it links to.')}</> },
  { name: 'Section - H3', spec: '16/22 600 + caption', node: <><p className={TEXT.section}>Web search</p>{SUB('How the agent searches the public web.')}</> },
  { name: 'Group, card, panel - H4', spec: '14/20 600 + caption', node: <><p className={TEXT.title}>Connected agents</p>{SUB('The agents this one can message.')}</> },
  { name: 'Lead', spec: '14/20 400', node: <p className={TEXT.lead}>Search and an AI agent over your own documents.</p> },
  { name: 'Reading text', spec: '13/20 400', node: <p className={cn(TEXT.body, 'max-w-[60ch]')}>{READING}</p> },
  { name: 'Label - a field, a row', spec: '13/18 500', node: <p className={TEXT.label}>Search engine ID</p> },
  { name: 'UI text - an option', spec: '13/18 400', node: <p className={TEXT.option}>Re-index the folder every hour</p> },
  { name: 'Button', spec: '12/16 600, 28px', node: <div className="flex gap-2"><Button size="sm">Save</Button><Button size="sm" variant="secondary">Cancel</Button></div> },
  { name: 'Field', spec: '12/16 400, 28px', node: <div className="w-64"><EditableText value="" placeholder="https://" label="Address" onCommit={noop} framed /></div> },
  { name: 'Caption', spec: '12/16 400', node: <p className={TEXT.caption}>Last synced 4 minutes ago - 1,284 documents</p> },
  { name: 'Eyebrow', spec: '12/16 500', node: <Eyebrow>This month</Eyebrow> },
  { name: 'Badge', spec: '12/16 500', node: <div className="flex gap-2"><Badge label="Active" variant="success" /><Badge label="Admin" variant="outline" /></div> },
  { name: 'Code', spec: '12/18, the code face', node: <InlineCode>docker compose up -d</InlineCode> },
  { name: 'Key', spec: '12/16, the code face', node: <div className="flex gap-1.5"><Kbd>Ctrl</Kbd><Kbd>K</Kbd></div> },
]

function Scale() {
  return (
    <div className="w-full">
      {SCALE.map(r => (
        <div key={r.name} className="grid grid-cols-1 items-start gap-x-6 gap-y-1 border-b border-line/30 py-3 last:border-b-0 sm:grid-cols-[11rem_1fr]">
          <div>
            <p className="text-xs font-medium text-ink-primary">{r.name}</p>
            <p className="font-mono text-xs text-ink-disabled">{r.spec}</p>
          </div>
          <div className="min-w-0">{r.node}</div>
        </div>
      ))}
    </div>
  )
}

/** A page's head and what follows it, with the page title's subtitle in one style or the other. */
function PageHead({ lead }: { lead: boolean }) {
  return (
    <div className="rounded-lg border border-line/45 bg-canvas p-5">
      <p className={TEXT.pageTitle}>Sources</p>
      <p className={cn(lead ? TEXT.lead : TEXT.caption, 'mt-1 max-w-[60ch]')}>Everything Proxyma searches, and how up to date it is.</p>
      <div className="mt-6">
        <SectionHeading caption="Files and folders on this computer." action={<Button size="sm" variant="secondary">Add</Button>}>Folders</SectionHeading>
        <List><ListRow title="Shared drive" caption="Network share - 18,940 documents" chevron onClick={noop} /></List>
      </div>
    </div>
  )
}

function ComposedPage() {
  return (
    <div className="w-full rounded-lg border border-line/45 bg-canvas p-6">
      <PageTitle meta="How the agent searches your sources and the web." actions={<Button size="sm">Save</Button>}>Search</PageTitle>
      <div className="mt-8 space-y-10">
        <section>
          <SectionHeading caption="What is indexed, and how it is read.">Search index</SectionHeading>
          <div className="space-y-6">
            <Field label="Embedding model" hint="Turns each passage into numbers to compare.">
              {id => <Select id={id} value="m" onChange={noop} options={[{ value: 'm', label: 'text-embedding-3-small' }]} />}
            </Field>
            <List><SwitchRow title="Knowledge graph" caption="Maps who and what each document names." checked={false} onChange={noop} /></List>
          </div>
        </section>
        <section>
          <SectionHeading caption="Optional. Web search works without it.">Google Programmable Search</SectionHeading>
          <div className="space-y-6">
            <SectionHeading level={4} caption="The two values from Google's console.">Credentials</SectionHeading>
            <Field label={<OptionalLabel word="optional">Search engine ID</OptionalLabel>} hint="The ID of your Programmable Search Engine.">
              <EditableText value="" placeholder="a1b2c3d4e5f6g7h8i" label="Search engine ID" onCommit={noop} framed />
            </Field>
            <p className={cn(TEXT.body, 'max-w-[60ch]')}>Reading text sits at 13/20 and keeps to about 70 characters a line, under the heading it belongs to.</p>
            <Caption>A caption explains: 12/16 in caption ink.</Caption>
          </div>
        </section>
      </div>
    </div>
  )
}

export const SECTION_PICTURES: Record<string, Picture> = {
  'glance-scale': {
    title: 'Every text level, largest to smallest, each heading with its subtitle',
    render: () => <Scale />,
    wide: true,
  },
  'glance-subtitle': {
    title: 'A page title\'s subtitle: B, in caption ink like every other heading\'s, is the one used; A, the lead style, for comparison',
    render: () => <Columns heads={['A - lead, 14/20 (not used)', 'B - caption, 12/16 (used)']}>{[<PageHead key="a" lead />, <PageHead key="b" lead={false} />]}</Columns>,
    wide: true,
  },
  'glance-page': {
    title: 'A page put together: H1, H3 and H4 with their subtitles, fields, a switch, text',
    render: () => <ComposedPage />,
    wide: true,
  },
  'type-headings': {
    title: 'Headings: a step for each level, each with its subtitle under it, under a mouse and on a touch screen',
    render: () => <Columns heads={['With a mouse', 'On a touch screen']}>{[<Headings key="m" />, <Headings key="t" touch />]}</Columns>,
    wide: true,
  },
  'type-body': {
    title: 'Body text, lists and code',
    render: () => <Columns heads={['With a mouse', 'On a touch screen']}>{[<BodyText key="m" />, <BodyText key="t" touch />]}</Columns>,
    wide: true,
  },
  principles: {
    title: 'Calm and built from the kit, against everything the principles rule out',
    render: () => <Columns heads={[<Verdict key="o" ok>Calm: neutral planes, one brand action</Verdict>, <Verdict key="n" ok={false}>A brand background, a pill, an icon tile, upper case, two primaries</Verdict>]}>{[<CalmPanel key="c" />, <NoisyPanel key="n" />]}</Columns>,
    wide: true,
  },
  appearance: {
    title: 'The same section in both appearances: only the tokens change',
    render: () => (
      <div className="grid w-full gap-4 sm:grid-cols-2">
        {(['light', 'dark'] as const).map(ap => (
          <div key={ap} className={cn(`gl-ap-${ap}`, 'rounded-lg border border-line/45 bg-canvas p-5')}>
            <p className="mb-3 text-xs font-medium text-ink-caption">{ap === 'light' ? 'Light' : 'Dark'}</p>
            <CalmPanel />
          </div>
        ))}
      </div>
    ),
    wide: true,
  },
  planes: {
    title: 'The planes, from the page to what floats',
    render: () => (
      <div className="grid w-full gap-4 pb-3 sm:grid-cols-2">
        {(['light', 'dark'] as const).map(ap => <div key={ap} className={`gl-ap-${ap}`}><Planes /></div>)}
      </div>
    ),
    wide: true,
  },
  layers: {
    title: 'The layers, each over the one under it',
    render: () => <Layers />,
    wide: true,
  },
  'motion-timing': {
    title: 'Three durations and three curves',
    render: () => <MotionDemo />,
    wide: true,
  },
  access: {
    title: 'Focus, targets, names and contrast',
    render: () => <Access />,
    wide: true,
  },
  breakpoints: {
    title: 'The width ladder, the devices on it, and what changes',
    render: () => <Breakpoints />,
    wide: true,
  },
  'field-anatomy': {
    title: 'A field: its title, the control under it, its error',
    render: () => <FieldAnatomy />,
    wide: true,
  },
  records: {
    title: 'A list of records under its pager',
    render: () => <Records />,
    wide: true,
  },
  states: {
    title: 'A sentence and one action; rows shaped like what is coming; a failure with its retry',
    render: () => <States />,
    wide: true,
  },
  'agent-at-work': {
    title: 'Tool calls in the thread, and the agents button',
    render: () => <AgentAtWork />,
    wide: true,
  },
  'tabs-tables': {
    title: 'Tabs on the segmented track, a table in its card, badges',
    render: () => <TabsTables />,
    wide: true,
  },
  'words-do': {
    title: 'Words in the product',
    render: () => (
      <DoDont rows={[
        { why: 'Sentence case', ok: <Button size="sm">Add a source</Button>, not: <Button size="sm">Add Source</Button> },
        { why: 'No trailing dots on a button', ok: <Button size="sm" variant="secondary">Remove</Button>, not: <Button size="sm" variant="secondary">Remove...</Button> },
        { why: 'A whole sentence for each count', ok: <InlineCode>{"t('Delete {count} files?')"}</InlineCode>, not: <InlineCode>'Delete ' + n + ' file' + s</InlineCode> },
        { why: 'A language in its own words, no flag', ok: <span className="text-sm text-ink-primary">Ti&#7871;ng Vi&#7879;t</span>, not: <span className="text-sm text-ink-primary">VN Vietnamese</span> },
        { why: 'Proxyma named when it restarts', ok: <Button size="sm" variant="secondary">Restart Proxyma</Button>, not: <Button size="sm" variant="secondary">Restart</Button> },
      ]} />
    ),
    wide: true,
  },
  'voice-do': {
    title: 'How Proxyma speaks for itself',
    render: () => (
      <DoDont rows={[
        { why: 'A mechanism, not a superlative', ok: <span className="text-sm text-ink-primary">Keeps them in sync as they change</span>, not: <span className="text-sm text-ink-primary">Always up to date</span> },
        { why: 'What it does', ok: <span className="text-sm text-ink-primary">Cites the current version</span>, not: <span className="text-sm text-ink-primary">Accurate answers</span> },
        { why: 'Data claims name their condition', ok: <span className="text-sm text-ink-primary">With a local model, no text leaves the building</span>, not: <span className="text-sm text-ink-primary">Your data never leaves your network</span> },
        { why: 'The present, never a past fix', ok: <span className="text-sm text-ink-primary">Reads scanned PDFs</span>, not: <span className="text-sm text-ink-primary">Now fixed: scanned PDFs no longer fail</span> },
      ]} />
    ),
    wide: true,
  },
}
