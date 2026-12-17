package ai.proxyma.core.license;

import java.util.Set;

/**
 * The add-ons in force on this computer changed while the application runs: a trial started, a key was activated,
 * released, revoked or ended. {@code added} are those that just came into force - what an add-on whose engine is a part
 * of the release downloads it on (KaraokeTools, StudioEngine). Not published for what was in force at startup: an
 * add-on reads that when the application is ready.
 *
 * Implements [PROXYMA-AD 140].
 */
public record AddonsInForceEvent(Set<String> inForce, Set<String> added) {

    public AddonsInForceEvent {
        inForce = Set.copyOf(inForce);
        added = Set.copyOf(added);
    }
}
