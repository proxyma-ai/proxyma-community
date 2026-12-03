package ai.proxyma.core.network;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import reactor.core.publisher.Mono;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * swx-06: every response carries a Content-Security-Policy and a Referrer-Policy, in every edition.
 * The policy is what still holds when another defense has a gap - the .docx preview's embedded HTML
 * (swx-01), an answer's remote image (swx-02) - so its load-bearing directives are pinned one by one.
 * <p>Verifies [PROXYMA-AD 091].
 */
class SecurityHeadersTest {

    private static HttpHeaders headersFor(String path) {
        MockServerWebExchange exchange = MockServerWebExchange.from(MockServerHttpRequest.get(path));
        new SecurityHeadersConfig().securityHeadersFilter().filter(exchange, ex -> Mono.empty()).block();
        return exchange.getResponse().getHeaders();
    }

    @Test
    void thePageAndTheApiCarryTheStrictPolicy() {
        for (String path : java.util.List.of("/", "/api/v1/chat/conversations/x/files/report.html", "/assets/a.js")) {
            String csp = headersFor(path).getFirst("Content-Security-Policy");
            assertThat(csp).as(path)
                    .contains("script-src 'self'")
                    .contains("img-src 'self' data: blob:")
                    .contains("media-src 'self' blob:")
                    .contains("connect-src 'self'")
                    .contains("frame-ancestors 'none'")
                    // The whole of script-src: this origin, and its WebAssembly compiled (libass, for the karaoke editor) - never
                    // JavaScript eval'd, never an inline script.
                    .contains("script-src 'self' 'wasm-unsafe-eval'; ")
                    .doesNotContain("'unsafe-eval'");
            assertThat(headersFor(path).getFirst("Referrer-Policy")).isEqualTo("no-referrer");
        }
    }

    @Test
    void onlyTheSignInPagesMayRunTheirOwnInlineScript() {
        for (String path : java.util.List.of("/api/v1/mcp-oauth/callback", "/api/v1/connections/oauth/callback",
                "/api/v1/providers/openrouter/callback")) {
            String csp = headersFor(path).getFirst("Content-Security-Policy");
            assertThat(csp).as(path).contains("default-src 'none'").contains("script-src 'unsafe-inline'")
                    .contains("frame-ancestors 'none'");
        }
        assertThat(headersFor("/api/v1/connections/instances/x/oauth/start").getFirst("Content-Security-Policy"))
                .contains("script-src 'self'");
    }
}
