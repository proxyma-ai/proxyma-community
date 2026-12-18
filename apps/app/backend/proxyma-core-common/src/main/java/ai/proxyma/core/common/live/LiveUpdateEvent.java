package ai.proxyma.core.common.live;

import java.util.Map;
import java.util.Set;

/**
 * Something for open pages to read again, carried on the page's one /api/v1/events stream by EventStreamController (in
 * proxyma-core-system, which a module publishing this need not depend on). Only the type and short codes or ids - never
 * what changed: the page reads that over HTTP, where every rule applies.
 *
 * @param type     the event's {@code type} on the stream
 * @param fields   its other fields: ids and codes only
 * @param everyone whether every page hears it - Desktop and Home Server, which have one person
 * @param audience otherwise, the signed-in users who hear it and nobody else; empty reaches nobody
 */
public record LiveUpdateEvent(String type, Map<String, String> fields, boolean everyone, Set<String> audience) {

    public LiveUpdateEvent {
        fields = fields == null ? Map.of() : Map.copyOf(fields);
        audience = audience == null ? Set.of() : Set.copyOf(audience);
    }
}
