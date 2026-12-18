package ai.proxyma.core.common.window;

/**
 * A sign-in opened in the person's own browser came back to Proxyma - a connection's OAuth sign-in or OpenRouter's -
 * whether it went through, was refused or failed. Desktop brings its window forward on it (DesktopIntegrationService),
 * so the person is back where the sign-in started without finding the window themselves (2026-12-19, the maintainer:
 * "after signed in, can the browser ask to open Proxyma instead of the user have to manually open it?"). A plain Spring
 * event; nothing on a server listens.
 */
public record BrowserSignInEndedEvent() {}
