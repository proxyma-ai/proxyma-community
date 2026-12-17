import type { Translate } from '@/i18n'
import { serverText } from '@/i18n/serverText'
import type { ConnectionTestResult } from './connectionsApi'

/**
 * A connection Test's verdict in the reader's language.
 *
 * The backend sends its English sentence as `message` and the same sentence with placeholders as
 * `template`, plus the values. Every template it can send is named here as a literal, which is what
 * lets the catalog checker see them: a template reaching the lookup as a variable would be in
 * neither of its reports. A template not listed - a raw error from a library - stays the English
 * `message`, which is also what an older backend sends.
 */
export function connectionTestMessage(result: ConnectionTestResult, t: Translate): string {
  const p = result.params ?? {}
  switch (result.template) {
    case 'Signed in as {user}': return t('Signed in as {user}', p)
    case 'Signed in as {user} ({account})': return t('Signed in as {user} ({account})', p)
    // YouTube: whether the channel's numbers can be read too (YouTubeConnectionPlugin).
    case 'Signed in as {user}. YouTube Analytics is allowed.':
      return t('Signed in as {user}. YouTube Analytics is allowed.', p)
    case 'Signed in as {user}. YouTube Analytics is not allowed yet; sign in again to allow YouTube Analytics.':
      return t('Signed in as {user}. YouTube Analytics is not allowed yet; sign in again to allow YouTube Analytics.', p)
    case "Signed in as {user}. Enable the YouTube Analytics API in the Google Cloud project to read the channel's numbers.":
      return t("Signed in as {user}. Enable the YouTube Analytics API in the Google Cloud project to read the channel's numbers.", p)
    case 'Signed in as {user}. Enable the YouTube Reporting API in the Google Cloud project to read impressions and click-through rate.':
      return t('Signed in as {user}. Enable the YouTube Reporting API in the Google Cloud project to read impressions and click-through rate.', p)
    // Facebook: the person and the Pages allowed at sign-in (Karaoke video's Facebook connection, 2026-12-16).
    case 'Signed in as {user}, with {count} Pages.': return t('Signed in as {user}, with {count} Pages.', p)
    case 'Signed in as {user}, but no Facebook Page was allowed. Sign in again and choose the Pages to post videos to.':
      return t('Signed in as {user}, but no Facebook Page was allowed. Sign in again and choose the Pages to post videos to.', p)
    case 'Signed in to {workspace} as {user}': return t('Signed in to {workspace} as {user}', p)
    case 'Signed in as {user} on {site}': return t('Signed in as {user} on {site}', p)
    case 'Signed in to portal {portal}': return t('Signed in to portal {portal}', p)
    case 'Signed in as {user} on {instance}': return t('Signed in as {user} on {instance}', p)
    case 'Connected': return t('Connected')
    case 'Enter the server URL first.': return t('Enter the server URL first.')
    case 'Enter a username and password first.': return t('Enter a username and password first.')
    case 'Enter an access token first.': return t('Enter an access token first.')
    case '{service} did not accept the token.': return t('{service} did not accept the token.', p)
    case '{service} did not accept the user token.': return t('{service} did not accept the user token.', p)
    case '{service} did not accept the username or password.':
      return t('{service} did not accept the username or password.', p)
    case '{service} denied access to this account.': return t('{service} denied access to this account.', p)
    case "No server found at the URL. Check that the URL is the server's root address.":
      return t("No server found at the URL. Check that the URL is the server's root address.")
    case '{service} answered {status}.': return t('{service} answered {status}.', p)
    case 'Could not reach {url}: {reason}': return t('Could not reach {url}: {reason}', p)
    case "The server's certificate expired on {date}; the server's administrator has to renew the certificate.":
      return t("The server's certificate expired on {date}; the server's administrator has to renew the certificate.", p)
    case "The server's certificate has expired; the server's administrator has to renew the certificate.":
      return t("The server's certificate has expired; the server's administrator has to renew the certificate.")
    case "The server's certificate is not valid yet. Check this computer's date and time.":
      return t("The server's certificate is not valid yet. Check this computer's date and time.")
    case "This computer does not trust the server's certificate; if your company uses a private certificate authority, add the certificate authority in Settings > Network.":
      return t("This computer does not trust the server's certificate; if your company uses a private certificate authority, add the certificate authority in Settings > Network.")
    case "The server answered with a web page instead of the API; check that the URL is the server's own address.":
      return t("The server answered with a web page instead of the API; check that the URL is the server's own address.")
    case 'This connection type cannot be tested here.': return t('This connection type cannot be tested here.')
    case 'This connection type has no test.': return t('This connection type has no test.')
    case 'Sign in to Microsoft 365 first.': return t('Sign in to Microsoft 365 first.')
    case 'Microsoft 365 could not be reached: {reason}': return t('Microsoft 365 could not be reached: {reason}', p)
    case 'Connected to {server}. Tools available: {count}.': return t('Connected to {server}. Tools available: {count}.', p)
    case 'Could not connect: {reason}': return t('Could not connect: {reason}', p)
    case 'Could not connect: {reason}. MCP servers usually end in /mcp or /sse.':
      return t('Could not connect: {reason}. MCP servers usually end in /mcp or /sse.', p)
    case "This is not a Subversion repository. Use the repository's root URL.":
      return t("This is not a Subversion repository. Use the repository's root URL.")
    case 'GitLab answers at {address}. Use that address as the GitLab URL.':
      return t('GitLab answers at {address}. Use that address as the GitLab URL.', p)
    case "No Zendesk account found at {address}. Check the connection's address.":
      return t("No Zendesk account found at {address}. Check the connection's address.", p)
    case "No Freshdesk account found at {address}. Check the connection's address.":
      return t("No Freshdesk account found at {address}. Check the connection's address.", p)
    default: return serverText(result.message)
  }
}
