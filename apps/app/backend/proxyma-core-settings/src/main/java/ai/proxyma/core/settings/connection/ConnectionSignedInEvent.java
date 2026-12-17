package ai.proxyma.core.settings.connection;

import java.util.UUID;

/**
 * Published when a connection's OAuth sign-in has been recorded (OAuth2ConnectionService.complete) - after its
 * ConnectionChangedEvent. What reads who the connection now signs in as listens for it (ConnectionNaming.onSignedIn).
 */
public record ConnectionSignedInEvent(UUID connectionId) {}
