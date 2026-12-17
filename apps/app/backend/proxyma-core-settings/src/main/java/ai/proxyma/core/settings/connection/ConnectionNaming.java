package ai.proxyma.core.settings.connection;

import ai.proxyma.core.connector.ConnectionProtocol;
import ai.proxyma.core.connector.spi.AccountIdentity;
import ai.proxyma.core.connector.spi.ConnectionPlugin;
import ai.proxyma.core.connector.spi.ConnectionTestResult;
import ai.proxyma.core.connector.spi.ConnectionTokenProvider;
import ai.proxyma.core.connector.spi.ConnectorCatalog;
import ai.proxyma.core.connector.spi.ConnectorHttp;
import ai.proxyma.core.connector.spi.ResolvedCredentials;
import ai.proxyma.core.connector.spi.TokenSupplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import reactor.core.scheduler.Schedulers;

import java.util.List;
import java.util.UUID;

/**
 * A YOUTUBE CONNECTION STILL CALLED "YouTube" IS NAMED AFTER ITS CHANNEL, with nobody pressing Test (2026-11-11, the
 * maintainer: "What if the user don't hit the connection test when quota is come back?"). The Add a channel dialog
 * gives a connection that name until its channel is known; when the check at sign-in could not say - the daily limit
 * spent - a team's comment sync names it on its next pass (CommentQueue.nameAfterChannel), and a connection no team
 * reads is named here: once an hour, each such connection is tested as Test would, and a test that says the channel's
 * title names it (ConnectorConnectionService.nameAfterAccount). One unit each, and none while the built-in sign-in's
 * daily share is spent - this runs on a scheduler thread, which never takes the identity reserve.
 *
 * <p>WHO IT SIGNS IN AS, with the channel's picture and handle (2026-12-09, the maintainer: a YouTube connection's row in
 * Settings "should look similar to Youtube assistant channel avatar, title, name"): read right after each sign-in
 * ({@link #onSignedIn}, off the callback, a person's own identity check), kept by a Test too
 * (ConnectorConnectionController), and, for a signed-in connection that has none - one signed in before this was read, or
 * whose read failed - by the same hourly pass, one unit each and none while the built-in share is spent
 * (ConnectorConnectionService.recordIdentity).
 */
@Component
public class ConnectionNaming {

    private static final Logger log = LoggerFactory.getLogger(ConnectionNaming.class);

    /** The name the Add a channel dialog gives a YouTube connection until the channel is known (youtubeSetup.ts). */
    public static final String YOUTUBE_PLACEHOLDER = "YouTube";

    private final ConnectorConnectionRepository repository;
    private final ConnectorConnectionService service;
    private final ConnectorCatalog catalog;
    private final ConnectorHttp http;
    private final ObjectProvider<ConnectionTokenProvider> tokenProviders;
    private final ObjectProvider<OAuth2ConnectionService> oauth;

    public ConnectionNaming(ConnectorConnectionRepository repository, ConnectorConnectionService service,
                            ConnectorCatalog catalog, ConnectorHttp http,
                            ObjectProvider<ConnectionTokenProvider> tokenProviders,
                            ObjectProvider<OAuth2ConnectionService> oauth) {
        this.repository = repository;
        this.service = service;
        this.catalog = catalog;
        this.http = http;
        this.tokenProviders = tokenProviders;
        this.oauth = oauth;
    }

    @Scheduled(initialDelayString = "PT5M", fixedDelayString = "PT1H")
    public void nameWaitingConnections() {
        try {
            int named = nameWaiting();
            if (named > 0) log.info("[Connections] {} YouTube connection(s) named after their channel", named);
            int identified = identifyWaiting();
            if (identified > 0) log.info("[Connections] {} YouTube connection(s) know their channel", identified);
        } catch (RuntimeException e) {
            log.warn("[Connections] YouTube connections could not be named: {}", e.getMessage());
        }
    }

    /** A sign-in recorded: who it signs in as is read off the callback's thread, as a person's own identity check. */
    @EventListener
    public void onSignedIn(ConnectionSignedInEvent event) {
        if (event == null || event.connectionId() == null) return;
        Schedulers.boundedElastic().schedule(() -> {
            try {
                OAuth2ConnectionService.asIdentityCheck(() -> identify(event.connectionId()));
            } catch (RuntimeException e) {
                log.warn("[Connections] Whose account a sign-in reads as could not be read: {}", e.getMessage());
            }
        });
    }

    /**
     * Reads who one connection signs in as through its plugin and keeps it - naming a connection still under the
     * placeholder after it. Whether anything was kept; false for a service that shows no account.
     */
    boolean identify(UUID id) {
        ResolvedConnection r = service.resolve(id).orElse(null);
        if (r == null) return false;
        ConnectionPlugin plugin = catalog.connectionPlugin(r.protocol()).orElse(null);
        if (plugin == null || plugin instanceof LegacyConnectionPlugins.Adapter) return false;
        AccountIdentity who;
        try {
            who = plugin.identity(credentials(r, tokenProviders), http).orElse(null);
        } catch (RuntimeException e) {
            who = null;
        }
        if (who == null || who.isEmpty()) return false;
        boolean kept = service.recordIdentity(id, who);
        if (r.protocol() == ConnectionProtocol.YOUTUBE) service.nameAfterAccount(id, YOUTUBE_PLACEHOLDER, who.title());
        return kept;
    }

    /** Reads who every signed-in YouTube connection with no account yet signs in as. How many now know. */
    int identifyWaiting() {
        List<ConnectorConnection> waiting = repository.findByProtocolAndStatusAndAccountIdIsNull(ConnectionProtocol.YOUTUBE,
                ConnectionStatus.CONNECTED);
        if (waiting.isEmpty()) return 0;
        OAuth2ConnectionService signIns = oauth == null ? null : oauth.getIfAvailable();
        int known = 0;
        for (ConnectorConnection c : waiting) {
            if (signIns != null && signIns.builtInSpentUntil(c.getId()).isPresent()) continue;
            if (identify(c.getId())) known++;
        }
        return known;
    }

    /** Names every YouTube connection still called {@link #YOUTUBE_PLACEHOLDER} whose test says its channel. How many. */
    int nameWaiting() {
        List<ConnectorConnection> waiting = repository.findByProtocolAndName(ConnectionProtocol.YOUTUBE, YOUTUBE_PLACEHOLDER);
        if (waiting.isEmpty()) return 0;
        ConnectionPlugin plugin = catalog.connectionPlugin(ConnectionProtocol.YOUTUBE).orElse(null);
        if (plugin == null) return 0;
        OAuth2ConnectionService signIns = oauth == null ? null : oauth.getIfAvailable();
        int named = 0;
        for (ConnectorConnection c : waiting) {
            if (signIns != null && signIns.builtInSpentUntil(c.getId()).isPresent()) continue;
            ResolvedConnection r = service.resolve(c.getId()).orElse(null);
            if (r == null) continue;
            ConnectionTestResult result = test(plugin, r, tokenProviders, http);
            String channel = result.ok() && result.params() != null ? result.params().get("user") : null;
            if (result.ok() && result.identity() != null) service.recordIdentity(c.getId(), result.identity());
            if (service.nameAfterAccount(c.getId(), YOUTUBE_PLACEHOLDER, channel)) named++;
        }
        return named;
    }

    /**
     * A connection tested through its plugin as Settings > Connections tests it (ConnectorConnectionController): its
     * secrets, settings and a token supplier that refreshes. A plugin that throws is a failed test.
     */
    static ConnectionTestResult test(ConnectionPlugin plugin, ResolvedConnection c,
                                     ObjectProvider<ConnectionTokenProvider> tokenProviders, ConnectorHttp http) {
        try {
            if (plugin instanceof LegacyConnectionPlugins.Adapter legacy) return legacy.test(c);
            return plugin.test(credentials(c, tokenProviders), http);
        } catch (RuntimeException e) {
            return ConnectionTestResult.failed(e.getMessage() == null ? "The test could not run." : e.getMessage());
        }
    }

    // What a plugin is handed for one connection: its secrets, its settings and a token supplier that refreshes.
    private static ResolvedCredentials credentials(ResolvedConnection c, ObjectProvider<ConnectionTokenProvider> tokenProviders) {
        TokenSupplier tokens = tokenProviders == null ? null : tokenProviders.orderedStream()
                .filter(p -> p.supports(c.protocol(), c.authKind()))
                .findFirst().map(p -> p.tokensFor(c.id())).orElse(null);
        return new ResolvedCredentials(c.id(), c.protocol(), c.authKind(), c.baseUrl(), c.username(),
                c.secrets(), c.settings(), tokens, ai.proxyma.core.connector.spi.ConfigJson.parse(c.accountJson()));
    }
}
