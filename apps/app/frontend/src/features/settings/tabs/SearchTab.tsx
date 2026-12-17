import type { ReactNode } from 'react'
import {
  Caption, FieldSkeleton, Presence, RadioGroupSkeleton, SettingsSection,
  SettingsSections, SwitchRow, SwitchRowSkeleton,
} from '@/components/ui/kit'
import { useSettings } from '../hooks/useSettings'
import { useResolved, useSaveSetting } from '../pages/shared'
import { useTranslation } from '@/i18n'
import type { TabProps } from '../pages/shared'
import { ChoiceField, ProviderModelRow } from '../components/settingsParts'
import { SettingSecret, SettingText } from '../components/SettingFields'

// Search tab: the embedding block always renders (provider radio group, model input, the
// concurrency group), then three switches - Knowledge Graph, Query Expansion, Reranking -
// whose nested fields only appear once enabled, so the skeleton shows the collapsed toggle row
// shape since the real enabled/disabled state is not known until data loads.
//
// ONE skeleton for what used to be two tabs. Both halves load from the same settings endpoint, so
// two stacked skeletons could only ever flash a half-rendered page.
function RetrievalTabSkeleton() {
  return (
    <div className="space-y-6">
      <RadioGroupSkeleton count={3} />
      <FieldSkeleton />
      <RadioGroupSkeleton count={5} />
      <SwitchRowSkeleton />
      <SwitchRowSkeleton />
      <SwitchRowSkeleton />
    </div>
  )
}

// - Search Engine tab -

const QUERY_EXPANSION_VARIANTS_OPTIONS = [
  { key: '2', label: '2' },
  { key: '3', label: '3' },
  { key: '4', label: '4' },
]

// GraphRAG's gleaning rounds - how many times the extractor is asked "did you miss anything"
// after its first pass. The most direct cost lever in the feature: each round is another full
// call over the same chunk, so 1 is roughly double the extraction bill and 2 is triple, for
// diminishing recall. 0 is a legitimate choice on a large corpus, which is why it is offered.
const GRAPH_GLEANINGS_OPTIONS = [
  { key: '0', label: '0' },
  { key: '1', label: '1' },
  { key: '2', label: '2' },
]

// Retrieval - Embedding and Search Engine, which were two tabs until 2026-09-02.
//
// They are ONE PIPELINE and were already adjacent for that reason: embedding turns documents into
// vectors at ingest, and everything below turns a question into the documents that come back. Two
// rail entries made that look like two subjects, and the split put "which embedding model" a click
// away from "why are the answers bad", which is the same conversation.
//
// Order is the direction the data travels: what is indexed, then what happens to a query. The
// Knowledge Graph section stays last and keeps its warning, because it is the odd one out - the
// only thing here that spends at INGEST time, per chunk of every document, whether or not anybody
// ever asks a question.
function EmbeddingFields({ trackChange, pending }: TabProps) {
  const { t } = useTranslation()
  const maxConcurrentRequests = useResolved('embedding', 'max-concurrent-requests', pending, '4')
  return (
    <>
      {/* Before the fields it warns about, as the Knowledge Graph section's does (the field rule of
          2026-10-29) - it was the section's last line. */}
      <Caption tone="warning">
        {t('Changing the embedding model means re-indexing every source.')}
      </Caption>
      <ProviderModelRow
        role="embedding"
        providerLabel="Embedding provider"
        providerHint={t('The service that runs the embedding model.')}
        modelLabel="Embedding model"
        modelHint={t('The model that reads documents for search.')}
        modelPlaceholder="qwen3-embedding:latest"
        trackChange={trackChange}
        pending={pending}
      />
      <ChoiceField
        label={t('Max concurrent embedding requests')}
        hint={t('Embedding requests sent in parallel.')}
        value={maxConcurrentRequests}
        onChange={v => trackChange('embedding', 'max-concurrent-requests', v)}
        options={EMBEDDING_CONCURRENCY_OPTIONS}
        horizontal
        figures
      />
    </>
  )
}

function QueryExpansionFields({ trackChange, pending }: TabProps) {
  const { t } = useTranslation()
  const qeVariants = useResolved('query-expansion', 'variants', pending, '3')
  return (
    <>
      <ProviderModelRow
        role="query-expansion"
        providerLabel="Query expansion provider"
        providerHint={t('The service that rewords the question.')}
        modelLabel="Query expansion model"
        modelHint={t('A small, fast model is enough.')}
        modelPlaceholder="gemma4:31b"
        trackChange={trackChange}
        pending={pending}
      />
      <ChoiceField
        label={t('Variants')}
        hint={t('How many other wordings are searched.')}
        value={qeVariants}
        onChange={v => trackChange('query-expansion', 'variants', v)}
        options={QUERY_EXPANSION_VARIANTS_OPTIONS}
        horizontal
        figures
      />
    </>
  )
}

function RerankingFields({ trackChange, pending }: TabProps) {
  const { t } = useTranslation()
  return (
    <ProviderModelRow
      role="reranking"
      providerLabel="Reranking provider"
      providerHint={t('The service that runs the reranking model.')}
      modelLabel="Reranking model"
      modelHint={t('The model that puts the results in order.')}
      modelPlaceholder="gemma4:31b"
      trackChange={trackChange}
      pending={pending}
    />
  )
}

function KnowledgeGraphFields({ trackChange, pending }: TabProps) {
  const { t } = useTranslation()
  const kgGleanings = useResolved('graph', 'gleanings', pending, '1')
  const kgTimeout = useResolved('graph', 'call-timeout-seconds', pending, '120')
  return (
    <>
      <Caption tone="warning">
        {t('Can triple indexing cost. Use a cheap model.')}
      </Caption>
      <ProviderModelRow
        role="graph"
        providerLabel="Extraction provider"
        providerHint={t('The service that runs the extraction model.')}
        modelLabel="Extraction model"
        modelHint={t('The model that finds the facts in each passage.')}
        modelPlaceholder="gemma4:31b"
        trackChange={trackChange}
        pending={pending}
      />
      <ChoiceField
        label={t('Gleaning rounds')}
        hint={t('Extra passes to find missed facts. Each pass adds roughly the same cost.')}
        value={kgGleanings}
        onChange={v => trackChange('graph', 'gleanings', v)}
        options={GRAPH_GLEANINGS_OPTIONS}
        horizontal
        figures
      />
      {/* THE SETTING THREE LOG MESSAGES TOLD OPERATORS TO RAISE, and which no screen offered
          until 2026-09-16. A local reasoning model spends most of its budget thinking before
          it answers - measured at 82 seconds for two sentences - so the 120-second default
          times out on ordinary chunks, and a timed-out chunk is one nobody read.

          Three choices since 2026-10-03 (the maintainer's request), like the agent's limits; it
          was a box for any number of seconds. A value saved before then that is not one of them
          still applies and shows no choice selected. */}
      <ChoiceField
        label={t('Extraction timeout')}
        hint={t('Time limit per chunk; raise the limit for slow models.')}
        value={kgTimeout}
        onChange={v => trackChange('graph', 'call-timeout-seconds', v)}
        // "2 minutes", in the reader's language - it was "2m".
        options={EXTRACTION_TIMEOUT_MINUTES.map(m => ({ key: String(m * 60), label: t('{count} minute|{count} minutes', { count: m }) }))}
        translated
        horizontal
        figures
      />
    </>
  )
}

// GraphSettings.callTimeoutSeconds, in seconds; two minutes is its default.
const EXTRACTION_TIMEOUT_MINUTES = [2, 5, 10]

export function RetrievalTab({ trackChange, pending }: TabProps) {
  const { t } = useTranslation()
  const { isLoading: embLoading } = useSettings('embedding')
  const { isLoading: qeLoading } = useSettings('query-expansion')
  const { isLoading: rrLoading } = useSettings('reranking')
  const { isLoading: kgLoading } = useSettings('graph')
  const { isLoading: chatLoading } = useSettings('chat')
  const { isLoading: webLoading } = useSettings(WEB_SEARCH_GROUP.prefix)
  const qeEnabled = useResolved('query-expansion', 'enabled', pending) === 'true'
  const rrEnabled = useResolved('reranking', 'enabled', pending) === 'true'
  const kgEnabled = useResolved('graph', 'enabled', pending) === 'true'
  const kgInSearch = useResolved('graph', 'search-channel', pending) === 'true'

  // One skeleton for the whole tab rather than two stacked ones. Both halves load from the same
  // settings endpoint, so a split skeleton would only ever flash a half-rendered page.
  if (embLoading || qeLoading || rrLoading || kgLoading || chatLoading || webLoading) return <RetrievalTabSkeleton />

  return (
    <SettingsSections intro={t('How your sources are indexed and searched.')}>
      {/* THREE GROUPS, in the direction the data travels (the add-ons' grammar, 2026-12-12: a group holds several settings,
          a setting is a field or a switch row, never a heading of its own): what is indexed, what happens to a question,
          and the one search that is not of your sources. */}

      {/* THE SEARCH INDEX. First because nothing below it can return anything until documents have been
          embedded, and because changing the model here invalidates everything downstream. The
          knowledge graph is here, not with the search switches, because it spends at INGEST time,
          per chunk of every document, whether or not anybody ever asks a question - a reader of
          three switches in a row would assume they cost alike. */}
      <SettingsSection title={t('Search index')} caption={t('How documents are prepared for search.')}>
        <EmbeddingFields trackChange={trackChange} pending={pending} />
        <SwitchWithFields
          id="search-knowledge-graph"
          title={t('Knowledge graph')}
          caption={t('Links facts across documents.')}
          checked={kgEnabled}
          onChange={v => trackChange('graph', 'enabled', String(v))}
        >
          <KnowledgeGraphFields trackChange={trackChange} pending={pending} />
        </SwitchWithFields>
      </SettingsSection>

      {/* QUERIES: what happens to a question - spent at SEARCH time, per question asked. */}
      <SettingsSection title={t('Queries')} caption={t('How a question finds the matching passages.')}>
        <SwitchWithFields
          id="search-query-expansion"
          title={t('Query expansion')}
          caption={t('Also searches with other wordings.')}
          checked={qeEnabled}
          onChange={v => trackChange('query-expansion', 'enabled', String(v))}
        >
          <QueryExpansionFields trackChange={trackChange} pending={pending} />
        </SwitchWithFields>
        <SwitchWithFields
          id="search-reranking"
          title={t('Reranking')}
          caption={t('A model reorders results by relevance.')}
          checked={rrEnabled}
          onChange={v => trackChange('reranking', 'enabled', String(v))}
        >
          <RerankingFields trackChange={trackChange} pending={pending} />
        </SwitchWithFields>
        {/* Independent of extraction: the graph also holds exact relationships read from Jira,
            Confluence, Bitbucket and SVN metadata with no model at all. Off by default, and the
            caption says why - it helps "how is X connected" questions and can crowd plain lookups. */}
        <SwitchRow
          className="py-0"
          id="search-graph-channel"
          title={t('Knowledge graph in search')}
          caption={t('Also ranks passages by how the names in each passage connect.')}
          checked={kgInSearch}
          onChange={v => trackChange('graph', 'search-channel', String(v))}
        />
        <SearchTimeoutField trackChange={trackChange} pending={pending} />
      </SettingsSection>

      {/* LAST: the one search here that is not of your sources. On this tab since 2026-10-10 (the
          maintainer's request) - it sat under AI Providers as "Other integrations". Same prefix,
          same two fields, same admin-only scope as the rest of this tab. */}
      <WebSearchSection trackChange={trackChange} pending={pending} />
    </SettingsSections>
  )
}

/**
 * A setting that is a switch and what it turns on: the switch row (its title at the left, the switch at the far right,
 * what it does as the title's tooltip), then - while on - its fields, eased in and out under it.
 */
function SwitchWithFields({ id, title, caption, checked, onChange, children }: {
  id: string
  title: string
  caption: string
  checked: boolean
  onChange: (v: boolean) => void
  children: ReactNode
}) {
  return (
    <div>
      <SwitchRow className="py-0" id={id} title={title} caption={caption} checked={checked} onChange={onChange} />
      {/* The gap inside what collapses, so it opens and closes with the fields. */}
      <Presence show={checked}><div className="space-y-6 pt-6">{children}</div></Presence>
    </div>
  )
}

/**
 * Settings > Search > Google Programmable Search: the Google credential, both fields optional. Named for Google, not
 * "Web search" (the maintainer, 2026-12-12): web search works without it, and these two fields are Google's alone.
 */
function WebSearchSection({ trackChange, pending }: TabProps) {
  const { t } = useTranslation()
  return (
    <SettingsSection title={t(WEB_SEARCH_GROUP.label)} caption={t(WEB_SEARCH_GROUP.description)}
      tooltip={t('Web search works without a key. With a key, web search uses Google Custom Search.')}>
      {WEB_SEARCH_GROUP.fields.map(f => (
        <CredentialField
          key={f.key}
          prefix={WEB_SEARCH_GROUP.prefix}
          field={f.key}
          label={f.label}
          hint={f.description}
          placeholder={f.placeholder}
          type={f.type}
          trackChange={trackChange}
          pending={pending}
        />
      ))}
    </SettingsSection>
  )
}

// EMBEDDING_CONCURRENCY_OPTIONS stays; its tab does not. The controls moved into RetrievalTab
// above, which is where the pipeline they belong to is now configured in one place.
const EMBEDDING_CONCURRENCY_OPTIONS = [
  { key: '1',  label: '1' },
  { key: '2',  label: '2' },
  { key: '4',  label: '4' },
  { key: '8',  label: '8' },
  { key: '16', label: '16' },
]

// How long one search may run, in minutes (ChatSettings.searchTimeoutMinutes) - the agent's
// searches of the indexed sources, the knowledge graph, earlier conversations and its memory.
// Every other tool keeps its fixed minute. Numbers, like the deployed agent's time limit.
const SEARCH_TIMEOUT_OPTIONS = [
  { key: '1', label: '1' },
  { key: '2', label: '2' },
  { key: '5', label: '5' },
  { key: '10', label: '10' },
  { key: '15', label: '15' },
]

// In Settings > Search, not Agents (maintainer, 2026-10-09): it is how long a search of the sources
// may run. Still stored with the agent's settings (chat.search-timeout-minutes) - only its place moved.
function SearchTimeoutField({ trackChange, pending }: TabProps) {
  const { t } = useTranslation()
  const minutes = useResolved('chat', 'search-timeout-minutes', pending, '5')
  return (
    <ChoiceField
      label={t('Search time limit (minutes)')}
      hint={t('How long one search may run.')}
      value={minutes}
      onChange={v => trackChange('chat', 'search-timeout-minutes', v)}
      options={SEARCH_TIMEOUT_OPTIONS}
      horizontal
      figures
    />
  )
}

// A plain group of credential fields. The connectors no longer use this - they are connections,
// each added through ConnectionModal - and the collapsible CredentialCategory that drew a group went
// with its last user on 2026-10-10. What is left is the Web search credential (WEB_SEARCH_GROUP),
// which genuinely is just two API fields, drawn by the Search tab's WebSearchSection.
interface CredentialGroup {
  key: string
  label: string
  description: string
  // `description` is the field's caption (a name the catalog checker's DYNAMIC entry already reads).
  fields: Array<{ key: string; label: string; description: string; placeholder: string; type?: string }>
  prefix: string
}

// A secret keeps its masked input and saves when it is left, a blank one never sent; anything else
// is a text edited where it is read (the click-to-edit rule, 2026-11-02) - SettingFields.tsx.
function CredentialField({ prefix, field, label, hint, placeholder, type, pending }: {
  prefix: string; field: string; label: string; hint: string; placeholder: string; type?: string
} & TabProps) {
  const { t } = useTranslation()
  const value = useResolved(prefix, field, pending)
  const save = useSaveSetting(prefix, field)
  const isSecret = type === 'password' || field.includes('token') || field.includes('secret') || field.includes('credential')

  return isSecret
    ? <SettingSecret prefix={prefix} field={field} label={t(label)} hint={t(hint)} placeholder={placeholder} />
    // The column's whole width, as the key above it.
    : <SettingText label={t(label)} hint={t(hint)} value={value} onCommit={save} placeholder={placeholder} wide />
}

// The web search credential - the Search tab's Web search section (WebSearchSection). It was an
// "Other integrations" section of AI Providers until 2026-10-10 (maintainer's request), where it
// read as one more provider to set up. Not a chat/embedding provider (no base URL, no Test
// Connection via GET /api/v1/providers/{provider}/models) - a plain two-field API credential,
// admin-scoped (web-search isn't in SettingsController's VIEWER_PREFIXES), as the Search tab is.
// Kept as a group so the catalog checker's DYNAMIC entry still sees its prose.
const WEB_SEARCH_GROUP: CredentialGroup = {
  key: 'web-search', label: 'Google Programmable Search', prefix: 'web-search',
  // No longer "Requires". Web search works with these blank - the agent falls back to a keyless
  // search endpoint (see KeylessWebSearch). Filling them in swaps that for Google Custom Search,
  // which is worth doing on a deployment that leans on search, because the keyless path scrapes
  // result markup and can be rate-limited or broken by a redesign.
  description: 'Optional. A Google key makes web search more reliable.',
  fields: [
    { key: 'api-key', label: 'API key', description: 'Your Google Custom Search key.', placeholder: 'AIza...', type: 'password' },
    { key: 'search-engine-id', label: 'Search engine ID', description: 'The ID of your Programmable Search Engine.', placeholder: 'a1b2c3d4e5f6g7h8i' },
  ],
}

