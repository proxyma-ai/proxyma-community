package ai.proxyma.core.connector.spi;

import ai.proxyma.core.connector.testing.LoopbackApi;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.HttpMethod;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * A FILE AS A REQUEST'S BODY (ApiClient.sendFile, 2026-12-07 - Karaoke video's uploads to YouTube): a part of a file sent
 * as it is read, with its own content type and length, the credential on it, the bytes counted as they go, and never sent
 * twice by the client - a resumable upload asks the server how much arrived instead. Against a loopback API.
 * <p>Verifies [PROXYMA-AD 003].
 */
class SendFileTest {

    @TempDir
    Path dir;

    private LoopbackApi api;

    @BeforeEach
    void start() {
        api = LoopbackApi.start();
    }

    @AfterEach
    void stop() {
        api.close();
    }

    private ApiClient client() {
        return ConnectorHttp.direct(wait -> { }).client(api.baseUrl()).service("Fake").auth(ApiAuth.bearer("tok")).maxAttempts(1).build();
    }

    private Path file(String text) throws IOException {
        Path f = dir.resolve("video.bin");
        Files.writeString(f, text, StandardCharsets.US_ASCII);
        return f;
    }

    @Test
    @DisplayName("a part of a file reaches the server whole, with its own type and length and the credential")
    void partOfAFile() throws IOException {
        api.on("PUT", "/upload/session").json("{'id':'v1'}");
        Path f = file("0123456789abcdefghij");

        ApiResponse answer = client().sendFile(HttpMethod.PUT, "upload/session", Map.of(), f, 5, 10, "video/mp4",
                Map.of("Content-Range", "bytes 5-14/20"), null);

        assertThat(answer.status()).isEqualTo(200);
        LoopbackApi.Recorded r = api.last();
        assertThat(r.body()).isEqualTo("56789abcde");
        assertThat(r.header("Content-Type")).isEqualTo("video/mp4");
        assertThat(r.header("Content-Length")).isEqualTo("10");
        assertThat(r.header("Content-Range")).isEqualTo("bytes 5-14/20");
        assertThat(r.header("Authorization")).isEqualTo("Bearer tok");
    }

    @Test
    @DisplayName("the bytes sent are told as they go, the last count the whole part")
    void progressIsTold() throws IOException {
        api.on("POST", "/thumb").json("{}");
        Path f = dir.resolve("big.bin");
        Files.write(f, new byte[3 * 1024 * 1024 + 17]);
        List<Long> told = new ArrayList<>();

        client().sendFile(HttpMethod.POST, "thumb", Map.of("videoId", "v1"), f, 0, Files.size(f), "image/jpeg", Map.of(), told::add);

        assertThat(told).isNotEmpty().isSorted();
        assertThat(told.get(told.size() - 1)).isEqualTo(Files.size(f));
        assertThat(api.last().param("videoId")).isEqualTo("v1");
    }

    @Test
    @DisplayName("a server error is given back, the file not sent again")
    void neverSentTwice() throws IOException {
        api.on("PUT", "/upload/session").status(503).json("{}");
        Path f = file("abc");

        ApiResponse answer = client().sendFile(HttpMethod.PUT, "upload/session", Map.of(), f, 0, 3, "video/mp4", Map.of(), null);

        assertThat(answer.status()).isEqualTo(503);
        assertThat(api.requests("/upload/session")).hasSize(1);
    }

    @Test
    @DisplayName("Google's 308 Resume Incomplete, with no Location, is given back with its Range")
    void resumeIncompleteIsAnAnswer() throws IOException {
        api.on("PUT", "/upload/session").status(308).header("Range", "bytes=0-1").json("{}");
        Path f = file("abc");

        ApiResponse answer = client().sendFile(HttpMethod.PUT, "upload/session", Map.of(), f, 0, 3, "video/mp4", Map.of(), null);

        assertThat(answer.status()).isEqualTo(308);
        assertThat(answer.headers().getFirst("Range")).isEqualTo("bytes=0-1");
    }
}
