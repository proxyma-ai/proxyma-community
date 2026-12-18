package ai.proxyma.core.system.controller;

import ai.proxyma.core.common.live.LiveUpdateEvent;
import ai.proxyma.core.registry.service.ConnectorService;
import ai.proxyma.core.system.event.EventSinkService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import reactor.core.Disposable;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CopyOnWriteArrayList;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

/**
 * Something for open pages to read again reaches the page's one event stream (2026-12-19, the maintainer: a channel's
 * details told, not polled) - to every page on the editions with one person, else to the users it names and nobody else.
 */
class LiveUpdateStreamTest {

    @Test
    @DisplayName("a live update is an event of its type with its fields, heard by everyone or by its audience alone")
    void carried() throws Exception {
        EventSinkService sink = new EventSinkService();
        List<EventSinkService.SseMessage> received = new CopyOnWriteArrayList<>();
        Disposable subscription = sink.getFlux().subscribe(received::add);
        EventStreamController controller = new EventStreamController(sink, mock(ConnectorService.class), new ObjectMapper());

        controller.on(new LiveUpdateEvent("cx-project-changed", Map.of("projectId", "p1", "part", "channel", "type", "x"), true, null));
        controller.on(new LiveUpdateEvent("cx-project-changed", Map.of("projectId", "p2", "part", "audience"), false, Set.of("u1")));
        subscription.dispose();

        assertThat(received).hasSize(2);
        JsonNode first = new ObjectMapper().readTree(received.get(0).json());
        assertThat(first.path("type").asText()).as("a field never replaces the type").isEqualTo("cx-project-changed");
        assertThat(first.path("projectId").asText()).isEqualTo("p1");
        assertThat(first.path("part").asText()).isEqualTo("channel");
        assertThat(received.get(0).scope().visibleTo(null)).isTrue();
        assertThat(received.get(1).scope().visibleTo("u1")).isTrue();
        assertThat(received.get(1).scope().visibleTo("u2")).isFalse();
        assertThat(received.get(1).scope().visibleTo(null)).isFalse();
    }
}
