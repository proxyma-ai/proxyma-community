import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { KeyRound } from 'lucide-react'
import {
  Button, ButtonLink, Callout, Caption, CodeBlock as KitCodeBlock, CopyField, ExternalLink, FadeSwap, Presence, SettingsSection,
  SettingsSections, StepItem, StepList, SubNavTabs, SwitchRow, markIcon,
} from '@/components/ui/kit'
import { FEATURES } from '@/config/features'
import { useTranslation } from '@/i18n'
import { accessApi } from '@/services/accessApi'
import type { TabKey } from './SettingsModal'
import { useResolved, type TabProps } from '../pages/shared'

// "Use the assistant you already pay for." Claude, ChatGPT and Gemini subscriptions come with no
// API key a third-party app may use, so a subscriber has nothing to paste into the AI Providers -
// but each of those vendors ships a client that speaks MCP, and Proxyma is an MCP server. This
// tab turns that around: the assistant keeps its own model and subscription, and reaches the
// user's indexed sources through /mcp.
//
// THE SNIPPETS ARE EACH CLIENT'S OWN DOCUMENTED FORMAT, checked against its documentation on
// 2026-09-26, and they differ in ways that fail silently: Gemini CLI wants `httpUrl` (its `url`
// means SSE), Copilot's key is `servers` and not `mcpServers`, Claude Desktop reaches a local HTTP
// server only through the mcp-remote bridge, and Codex's config is shared by the ChatGPT desktop
// app, the Codex CLI and its IDE extension. Change one only against that client's current docs.
//
// The address is this page's own origin, so it is right for whoever is reading: localhost on
// Desktop, the server's address on Home Server and Enterprise Server.
//
// EVERY EDITION NEEDS A TOKEN NOW. Enterprise Server's are per person, made under API Tokens.
// Desktop and the Home Server have one, the install's own (AccessGate on the backend, since
// 2026-10-14 - /mcp used to answer anyone who could reach the port), and the examples carry it.

type Client = 'claude-code' | 'claude-desktop' | 'chatgpt' | 'gemini' | 'copilot'

const TOKEN = '<your-access-token>'
const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]', '::1'])

export function AssistantsTab({ onOpenTab, trackChange, pending }: { onOpenTab: (tab: TabKey) => void } & TabProps) {
  const { t } = useTranslation()
  // WHAT AN ASSISTANT MAY CHANGE (2026-11-14): over MCP no approval pause applies, so a write ran the moment the
  // assistant's model asked. Off by default: assistants read; a write is refused and says to come here
  // (WebFetchMcpToolConfig.gated). The person's own, saved as any setting is.
  const writes = useResolved('connector-tools', 'assistant-writes', pending, 'false') === 'true'
  const [client, setClient] = useState<Client>('claude-code')
  const url = `${window.location.origin}/mcp`
  const { data: installToken } = useQuery({
    queryKey: ['access-token'],
    queryFn: accessApi.token,
    enabled: !FEATURES.auth,
    staleTime: Infinity,
  })
  const needsToken = true
  const token = FEATURES.auth ? TOKEN : (installToken ?? TOKEN)
  // A Home Server read from another machine answers /mcp only with PROXYMA_EXPOSE_MCP on.
  const remoteWithoutAuth = !FEATURES.auth && !LOOPBACK.has(window.location.hostname)

  // ONE FAMILY OF MARKS, the kit's (BrandMark.tsx records each one's source and terms). Claude
  // Code, Claude and Copilot are the vendors' own marks; OpenAI and Google give no license to show
  // theirs, so ChatGPT and Gemini are generic glyphs drawn in the same filled style rather than
  // lucide outlines beside three filled marks.
  const tabs = [
    { key: 'claude-code' as const, label: 'Claude Code', icon: markIcon('claudecode') },
    { key: 'claude-desktop' as const, label: 'Claude Desktop', icon: markIcon('claude') },
    { key: 'chatgpt' as const, label: 'ChatGPT', icon: markIcon('chatgpt') },
    { key: 'gemini' as const, label: 'Gemini', icon: markIcon('gemini') },
    { key: 'copilot' as const, label: 'GitHub Copilot', icon: markIcon('copilot') },
  ]

  return (
    // Opens like every other tab with an introduction - SettingsSections' intro, at the caption
    // size; it was a 14px paragraph here alone. Then two groups: where the assistants connect and
    // what they may do, and how each one is set up.
    <SettingsSections intro={t("Assistants search your sources; the assistant's AI provider sees what the assistant reads.")}
      introTooltip={t('Works with assistants such as Claude, ChatGPT and Gemini.')}>
      {/* ONE GROUP (the add-ons' grammar, 2026-12-12): where an assistant connects and whether it may change things. The
          switch was a section of its own, its heading the only thing in it; the address stood above with no heading. */}
      <SettingsSection title={t('Access')} caption={t('The address assistants connect to, and what assistants may do.')}>
        {/* A value to copy, shown as a field - the kit's CopyField. */}
        <CopyField
          label={t('Proxyma address for assistants')}
          hint={t('The address an assistant connects to.')}
          value={url}
          copyLabel={t('Copy')}
          copiedLabel={t('Copied')}
        />

        <Presence show={FEATURES.auth}>
          <Callout
            tone="neutral"
            actions={(
              <Button variant="secondary" onClick={() => onOpenTab('API Tokens')}>
                <KeyRound size={14} aria-hidden="true" />
                {t('Open API Tokens')}
              </Button>
            )}
          >
            {t('Each assistant needs an access token from API Tokens. Replace {token} with the token.', { token: TOKEN })}
          </Callout>
        </Presence>

        <Presence show={!!remoteWithoutAuth}>
          <Callout tone="warning">
            {t("From another computer, assistants work only if the server sets PROXYMA_EXPOSE_MCP=true. Anyone with this token can then use Proxyma's tools.")}
          </Callout>
        </Presence>

        {/* A setting of the group, its switch at the row's far right - no row padding in a stack of fields. */}
        <SwitchRow
          className="py-0"
          title={t('Let assistants make changes')}
          caption={t('When off, assistants can only read. When on, assistants can also make changes; most assistant apps ask for confirmation first.')}
          checked={writes}
          onChange={v => trackChange('connector-tools', 'assistant-writes', v ? 'true' : 'false')}
        />
      </SettingsSection>

      {/* A section with its name, as every other picker in Settings has (on a phone the tabs are one Select, and with no
          heading it read as part of "Changes", 2026-11-18). */}
      <SettingsSection title={t('Connect an assistant')} caption={t('Set up an AI app to use your sources and tools.')}>
        <SubNavTabs tabs={tabs} active={client} onChange={setClient} />
        <FadeSwap swapKey={client}>
          {client === 'claude-code' && <ClaudeCode url={url} needsToken={needsToken} token={token} />}
          {client === 'claude-desktop' && <ClaudeDesktop url={url} needsToken={needsToken} token={token} />}
          {client === 'chatgpt' && <ChatGpt url={url} needsToken={needsToken} token={token} />}
          {client === 'gemini' && <Gemini url={url} needsToken={needsToken} token={token} />}
          {client === 'copilot' && <Copilot url={url} needsToken={needsToken} token={token} />}
        </FadeSwap>
        <Caption>
          {t('Web versions of ChatGPT and Gemini cannot connect. Use the apps above.')}{' '}
          <ExternalLink href="https://proxyma.ai/docs/api/#mcp">{t('MCP setup guide')}</ExternalLink>
        </Caption>
      </SettingsSection>
    </SettingsSections>
  )
}

interface ClientProps { url: string; needsToken: boolean; token: string }

function ClaudeCode({ url, needsToken, token }: ClientProps) {
  const { t } = useTranslation()
  const command = `claude mcp add --transport http proxyma ${url}`
    + (needsToken ? ` --header "Authorization: Bearer ${token}"` : '')
  return (
    <StepList intro={t("Anthropic's coding assistant for the terminal and VS Code.")}>
      <StepItem text={t('Run this in a terminal:')}><CodeBlock text={command} secret={token} /></StepItem>
      <StepItem text={t('Start Claude Code and ask Claude about your documents.')} />
    </StepList>
  )
}

function ClaudeDesktop({ url, needsToken, token }: ClientProps) {
  const { t } = useTranslation()
  const args = ['mcp-remote', url]
  if (url.startsWith('http://')) args.push('--allow-http')
  // The header travels in an environment variable: Claude Desktop on Windows does not escape
  // spaces inside args, so "Authorization: Bearer x" would arrive split in three.
  if (needsToken) args.push('--header', 'Authorization:${AUTH_HEADER}')
  const server: Record<string, unknown> = { command: 'npx', args }
  if (needsToken) server.env = { AUTH_HEADER: `Bearer ${token}` }
  const config = JSON.stringify({ mcpServers: { proxyma: server } }, null, 2)
  // ONE FILE, OPENED (2026-11-14): Proxyma packs itself as a Claude Desktop extension with this install's address and
  // token (AccessController.claudeExtension) - no Node.js to install and no config to edit. Desktop and the Home Server
  // only: Enterprise Server's tokens are each person's own, made under API Tokens.
  if (!FEATURES.auth) {
    return (
      <StepList intro={t('The Claude desktop app.')}>
        <StepItem text={t('Download Proxyma for Claude:')}>
          <ButtonLink variant="secondary" href="/api/v1/access/claude-extension" download="Proxyma.mcpb">
            {t('Download for Claude')}
          </ButtonLink>
        </StepItem>
        <StepItem text={t('Claude opens the file: choose Install. From a browser, open the downloaded file first.')} />
        <StepItem text={t('Ask Claude about your documents, or ask Claude to handle your YouTube comments.')} />
      </StepList>
    )
  }
  return (
    <StepList intro={t('The Claude desktop app. Needs Node.js 18 or later.')}>
      <StepItem text={t('Install Node.js from nodejs.org if Node.js is not installed.')} />
      <StepItem text={t('In Claude, open Settings > Developer > Edit Config, and add this to the file:')}><CodeBlock text={config} secret={token} /></StepItem>
      <StepItem text={t('Quit Claude completely and open Claude again.')} />
    </StepList>
  )
}

function ChatGpt({ url, needsToken }: ClientProps) {
  const { t } = useTranslation()
  const command = `codex mcp add proxyma --url ${url}`
    + (needsToken ? ' --bearer-token-env-var PROXYMA_TOKEN' : '')
  return (
    <StepList intro={t('The ChatGPT desktop app and Codex share one setting.')}>
      <StepItem text={t('Install the Codex CLI, then run this in a terminal:')}><CodeBlock text={command} /></StepItem>
      {needsToken && (
        <StepItem text={t('Set the environment variable PROXYMA_TOKEN to your access token, then restart ChatGPT and Codex.')} />
      )}
      <StepItem text={t('Proxyma now shows up in ChatGPT and Codex.')} />
    </StepList>
  )
}

function Gemini({ url, needsToken, token }: ClientProps) {
  const { t } = useTranslation()
  const command = 'gemini mcp add -s user --transport http'
    + (needsToken ? ` --header "Authorization: Bearer ${token}"` : '')
    + ` proxyma ${url}`
  return (
    <StepList intro={t("Google's assistant for the terminal.")}>
      <StepItem text={t('Install Gemini CLI, then run this in a terminal:')}><CodeBlock text={command} secret={token} /></StepItem>
      <StepItem text={t('Start Gemini CLI and ask Gemini about your documents.')} />
    </StepList>
  )
}

function Copilot({ url, needsToken, token }: ClientProps) {
  const { t } = useTranslation()
  const server: Record<string, unknown> = { type: 'http', url }
  if (needsToken) server.headers = { Authorization: `Bearer ${token}` }
  const config = JSON.stringify({ servers: { proxyma: server } }, null, 2)
  return (
    <StepList intro={t('Copilot Chat in VS Code, in agent mode.')}>
      <StepItem text={t('Add this to .vscode/mcp.json:')}><CodeBlock text={config} secret={token} /></StepItem>
    </StepList>
  )
}

// The kit's code block with its copy button - one line scrolls sideways (a command is copied and
// pasted whole, so it must not wrap), a block of JSON keeps its indentation. The copy falls back to
// a hidden textarea where the clipboard API is refused, as on a Home Server read over plain http.
//
// THE ACCESS TOKEN IS SHOWN BY ITS ENDS AND COPIED WHOLE (the review of 2026-12-07: the command carried this install's
// token in full, so anyone looking at the screen, or any screenshot of it, carried it too).
function CodeBlock({ text, secret }: { text: string; secret?: string }) {
  const { t } = useTranslation()
  const hidden = secret && secret !== TOKEN && secret.length > 12 ? `${secret.slice(0, 8)}...${secret.slice(-4)}` : null
  return <KitCodeBlock text={text} copyLabel={t('Copy')} copiedLabel={t('Copied')}>{hidden && secret ? text.split(secret).join(hidden) : undefined}</KitCodeBlock>
}
