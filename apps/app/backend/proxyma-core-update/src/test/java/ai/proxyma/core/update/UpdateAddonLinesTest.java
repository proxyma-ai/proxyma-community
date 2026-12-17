package ai.proxyma.core.update;

import ai.proxyma.core.settings.dto.UpdatesSettings;
import ai.proxyma.core.settings.service.SettingsService;
import ai.proxyma.core.system.parts.PartsFetcher;
import ai.proxyma.core.system.parts.PartsManifest;
import ai.proxyma.core.system.parts.PartsStore;
import ai.proxyma.core.system.parts.Platform;
import ai.proxyma.core.system.parts.ReleaseSignatures;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.Signature;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assumptions.assumeTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

/**
 * The 0.43.0 feedback, "Don't see the Karaoke add-on": 0.42.7's updater staged 0.43.0 without the {@code addon} line
 * it did not know, so the release ran with no add-on part listed and Karaoke video was never offered. A check that
 * finds the running release as the newest takes its add-on lines back from its signed manifest.
 * <p>Verifies [PROXYMA-AD 065], [PROXYMA-AD 140].
 */
class UpdateAddonLinesTest {

    private static final String API = "https://api.example.test/repos/proxyma-ai/proxyma-releases";
    private static final String BASE = "https://example.test/parts/";
    private static final String SHA = "a".repeat(64);

    @TempDir Path dir;

    @AfterEach
    void clearProperty() {
        System.clearProperty(UpdateService.PARTS_DIR_PROPERTY);
    }

    @Test
    @DisplayName("the running release's addon lines, lost by an older updater, are taken back from its signed manifest")
    void addonLinesTakenBack() throws Exception {
        String platform = Platform.current();
        assumeTrue(platform != null, "the parts channel needs a supported platform");
        System.setProperty(UpdateService.PARTS_DIR_PROPERTY, dir.toString());

        PartsManifest published = new PartsManifest("0.43.0", platform, BASE,
                List.of(part("app", "1111111111111111")), List.of(part("karaoke-engine", "2222222222222222")));
        PartsStore store = new PartsStore(dir);
        store.activate(PartsManifest.parse(published.format().replace("addon ", "future-key ")));
        assumeTrue(store.active().orElseThrow().addons().isEmpty());

        KeyPair key = KeyPairGenerator.getInstance("Ed25519").generateKeyPair();
        String asset = PartsManifest.assetName(platform);
        String release = "https://example.test/download/v0.43.0/";
        byte[] manifest = published.format().getBytes(StandardCharsets.UTF_8);
        byte[] sums = (PartsFetcher.sha256(manifest) + "  " + asset + "\n").getBytes(StandardCharsets.UTF_8);

        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo(API + "/releases/latest")).andRespond(withSuccess("""
                {"tag_name":"v0.43.0","assets":[{"name":"%s","browser_download_url":"%s%s"}]}"""
                .formatted(asset, release, asset), MediaType.APPLICATION_JSON));
        server.expect(requestTo(release + asset)).andRespond(withSuccess(manifest, MediaType.APPLICATION_OCTET_STREAM));
        server.expect(requestTo(release + ReleaseSignatures.CHECKSUMS_ASSET))
                .andRespond(withSuccess(sums, MediaType.APPLICATION_OCTET_STREAM));
        server.expect(requestTo(release + ReleaseSignatures.SIGNATURE_ASSET))
                .andRespond(withSuccess(sign(key, sums), MediaType.APPLICATION_OCTET_STREAM));

        SettingsService settingsService = mock(SettingsService.class);
        when(settingsService.getSettings(UpdatesSettings.PREFIX, UpdatesSettings.class)).thenReturn(new UpdatesSettings());
        UpdateService service = new UpdateService(builder, settingsService, mock(UpdateHistory.class));
        ReflectionTestUtils.setField(service, "currentVersion", "0.43.0");
        ReflectionTestUtils.setField(service, "releasesApiUrl", API);
        ReflectionTestUtils.setField(service, "signatures", new ReleaseSignatures(List.of(key.getPublic()), List.of()));

        service.checkNow();

        assertEquals(UpdateService.UpdateStatus.UP_TO_DATE, service.getStatus());
        assertEquals(published, store.active().orElseThrow());
        assertTrue(store.active().orElseThrow().addon("karaoke-engine").isPresent());
        server.verify();
    }

    private static PartsManifest.Part part(String name, String id) {
        return new PartsManifest.Part(name, id, "proxyma-" + name + "-" + id + ".zip", SHA, 1);
    }

    private static byte[] sign(KeyPair key, byte[] data) throws Exception {
        Signature s = Signature.getInstance("Ed25519");
        s.initSign(key.getPrivate());
        s.update(data);
        return s.sign();
    }
}
