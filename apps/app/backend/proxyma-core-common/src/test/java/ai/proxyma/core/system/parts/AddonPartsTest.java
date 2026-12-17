package ai.proxyma.core.system.parts;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * An add-on's engine as an OPTIONAL part: listed by the release on an {@code addon} line, never downloaded by the
 * launcher's first start or by an update unless it was installed here before, downloaded on request and checked
 * against the signed manifest's digest like every other part.
 * <p>Verifies [PROXYMA-AD 065], [PROXYMA-AD 140].
 */
class AddonPartsTest {

    private static final String BASE = "https://example.test/parts/";
    private static final String SHA = "a".repeat(64);

    @Test
    @DisplayName("an addon line reads back as an add-on part and is never one of the parts every install needs")
    void addonLinesAreApart() {
        PartsManifest m = new PartsManifest("0.43.0", "windows-x64", BASE,
                List.of(part("app", "1111111111111111")), List.of(part("karaoke-engine", "2222222222222222")));
        PartsManifest back = PartsManifest.parse(m.format());
        assertEquals(m, back);
        assertEquals(List.of("app"), back.parts().stream().map(PartsManifest.Part::name).toList());
        assertTrue(back.addon("karaoke-engine").isPresent());
        assertTrue(back.part("karaoke-engine").isEmpty(), "an add-on part read as a required one");
        assertEquals(1, back.totalSize(), "an add-on part counted in what every install downloads");
    }

    @Test
    @DisplayName("an older reader skips the addon line rather than refusing the manifest, and a name is listed once")
    void olderReadersAndDuplicates() {
        String head = "proxyma-parts 1\nversion 1\nplatform windows-x64\nbase " + BASE + "\n";
        String app = "part app 1111111111111111 app.zip " + SHA + " 1\n";
        String engine = "addon karaoke-engine 2222222222222222 k.zip " + SHA + " 5\n";
        // What an older build did with a key it did not know: the same parse with the key unknown.
        PartsManifest older = PartsManifest.parse(head + app + engine.replace("addon ", "future-key "));
        assertEquals(1, older.parts().size());
        assertTrue(older.addons().isEmpty());
        assertThrows(IllegalArgumentException.class,
                () -> PartsManifest.parse(head + app + engine.replace("karaoke-engine", "app")));
        assertThrows(IllegalArgumentException.class, () -> PartsManifest.parse(head + app + "addon ../x 2222222222222222 k.zip " + SHA + " 5\n"));
    }

    @Test
    @DisplayName("the launcher and an update see no add-on part missing until it was installed here once")
    void notFetchedUntilWanted(@TempDir Path tmp) throws Exception {
        PartsStore store = new PartsStore(tmp);
        PartsManifest m = new PartsManifest("1", "windows-x64", BASE,
                List.of(part("app", "1111111111111111")),
                List.of(part("karaoke-engine", "2222222222222222"), part("studio-engine", "3333333333333333")));
        Files.createDirectories(store.dir(m.parts().get(0)));
        assertTrue(store.missing(m).isEmpty(), "the launcher would download an add-on part");
        assertTrue(store.wantedMissing(m).isEmpty(), "an update would download an add-on part nobody installed");
        store.want("karaoke-engine");
        assertEquals(List.of("karaoke-engine"), store.wantedMissing(m).stream().map(PartsManifest.Part::name).toList());
        Files.createDirectories(store.dir(m.addons().get(0)));
        assertTrue(store.wantedMissing(m).isEmpty());
        store.want("karaoke-engine");
        assertEquals(1, store.wanted().size(), "a name was remembered twice");
    }

    @Test
    @DisplayName("cleaning up keeps an installed add-on part a manifest offers, and drops one none does")
    void garbageKeepsInstalledAddons(@TempDir Path tmp) throws Exception {
        PartsStore store = new PartsStore(tmp);
        PartsManifest m = new PartsManifest("1", "windows-x64", BASE,
                List.of(part("app", "1111111111111111")), List.of(part("karaoke-engine", "2222222222222222")));
        Files.createDirectories(store.dir(m.parts().get(0)));
        Files.createDirectories(store.dir(m.addons().get(0)));
        Path stale = tmp.resolve("karaoke-engine").resolve("9999999999999999");
        Files.createDirectories(stale);
        store.activate(m);
        store.collectGarbage();
        assertTrue(Files.isDirectory(store.dir(m.addons().get(0))), "the installed engine was deleted");
        assertFalse(Files.exists(stale), "an engine no release names was kept");
    }

    @Test
    @DisplayName("an add-on part is downloaded on request, checked, installed and then kept current")
    void installsOnRequest(@TempDir Path tmp) throws Exception {
        byte[] zip = zip(Map.of("karaoke_engine/__main__.py", "print()", "node/node.exe", "MZ"));
        FakeTransport web = new FakeTransport().serve(BASE + "k.zip", zip);
        PartsStore store = new PartsStore(tmp);
        PartsManifest.Part engine = new PartsManifest.Part("karaoke-engine", "2222222222222222", "k.zip", PartsFetcher.sha256(zip), zip.length);
        store.activate(new PartsManifest("1", "windows-x64", BASE, List.of(part("app", "1111111111111111")), List.of(engine)));
        AddonParts parts = new AddonParts(store, web);

        assertTrue(parts.listed("karaoke-engine").isPresent());
        assertTrue(parts.listed("studio-engine").isEmpty());
        assertTrue(parts.installed("karaoke-engine").isEmpty());
        assertFalse(parts.wantedButMissing("karaoke-engine"));
        assertEquals(0, web.requests.size(), "something was downloaded before anybody asked");

        List<Long> progress = new ArrayList<>();
        Path dir = parts.install("karaoke-engine", (p, done, total) -> progress.add(done), () -> false);
        assertEquals("MZ", Files.readString(dir.resolve("node/node.exe")));
        assertEquals(dir, parts.installed("karaoke-engine").orElseThrow());
        assertEquals(zip.length, progress.get(progress.size() - 1));
        assertTrue(store.wanted().contains("karaoke-engine"), "the updater would not keep it current");

        assertThrows(IOException.class, () -> parts.install("studio-engine", (p, d, t) -> {}, () -> false));
    }

    @Test
    @DisplayName("bytes that are not the manifest's are never installed")
    void digestChecked(@TempDir Path tmp) throws Exception {
        byte[] zip = zip(Map.of("a.txt", "a"));
        FakeTransport web = new FakeTransport().serve(BASE + "k.zip", zip);
        PartsStore store = new PartsStore(tmp);
        store.activate(new PartsManifest("1", "windows-x64", BASE, List.of(),
                List.of(new PartsManifest.Part("karaoke-engine", "2222222222222222", "k.zip", SHA, zip.length))));
        AddonParts parts = new AddonParts(store, web);
        parts.retryPauseMillis = 1;
        assertThrows(IOException.class, () -> parts.install("karaoke-engine", (p, d, t) -> {}, () -> false));
        assertTrue(parts.installed("karaoke-engine").isEmpty());
        assertFalse(store.wanted().contains("karaoke-engine"));
    }

    @Test
    @DisplayName("a jar run by hand lists nothing and downloads nothing")
    void noLauncherNoParts() {
        AddonParts parts = new AddonParts(null, new FakeTransport());
        assertTrue(parts.listed("karaoke-engine").isEmpty());
        assertTrue(parts.installed("karaoke-engine").isEmpty());
        assertFalse(parts.wantedButMissing("karaoke-engine"));
        assertThrows(IOException.class, () -> parts.install("karaoke-engine", (p, d, t) -> {}, () -> false));
    }

    @Test
    @DisplayName("a release an older updater staged without its addon lines takes them back from its published manifest, and only from that release")
    void addonLinesTakenBack(@TempDir Path tmp) throws Exception {
        PartsStore store = new PartsStore(tmp);
        List<PartsManifest.Part> every = List.of(part("app", "1111111111111111"));
        PartsManifest published = new PartsManifest("0.43.0", "windows-x64", BASE, every,
                List.of(part("karaoke-engine", "2222222222222222")));
        PartsManifest older = new PartsManifest("0.42.7", "windows-x64", BASE, List.of(part("app", "0000000000000000")));
        // What 0.42.7's updater staged and its launcher switched to: the same release read without its addon line.
        PartsManifest stagedByAnOlderReader = PartsManifest.parse(published.format().replace("addon ", "future-key "));
        store.activate(older);
        store.activate(stagedByAnOlderReader);
        AddonParts parts = new AddonParts(store, null);
        assertTrue(parts.listed("karaoke-engine").isEmpty(), "the 0.43.0 feedback's state");

        // Another release, another platform or other parts lend nothing.
        assertFalse(store.takeAddonsOf(new PartsManifest("0.43.1", "windows-x64", BASE, every, published.addons())));
        assertFalse(store.takeAddonsOf(new PartsManifest("0.43.0", "linux-x64", BASE, every, published.addons())));
        assertFalse(store.takeAddonsOf(new PartsManifest("0.43.0", "windows-x64", BASE,
                List.of(part("app", "9999999999999999")), published.addons())));
        assertTrue(parts.listed("karaoke-engine").isEmpty());

        assertTrue(store.takeAddonsOf(published));
        assertEquals(published, store.active().orElseThrow());
        assertTrue(parts.listed("karaoke-engine").isPresent(), "the add-on's engine is listed again");
        assertEquals("0.42.7", store.previous().orElseThrow().version(), "the rollback was touched");
        assertFalse(store.takeAddonsOf(published), "written again with nothing to change");
    }

    // -- Helpers ---------------------------------------------------------------

    private static PartsManifest.Part part(String name, String id) {
        return new PartsManifest.Part(name, id, "proxyma-" + name + "-" + id + ".zip", SHA, 1);
    }

    private static byte[] zip(Map<String, String> files) throws IOException {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(bytes)) {
            for (var e : files.entrySet()) {
                zip.putNextEntry(new ZipEntry(e.getKey()));
                zip.write(e.getValue().getBytes(StandardCharsets.UTF_8));
                zip.closeEntry();
            }
        }
        return bytes.toByteArray();
    }

    private static final class FakeTransport implements PartsTransport {
        final Map<String, byte[]> files = new HashMap<>();
        final List<String> requests = new ArrayList<>();

        FakeTransport serve(String url, byte[] body) {
            files.put(url, body);
            return this;
        }

        @Override
        public <T> T get(URI url, long offset, ResponseHandler<T> handler) throws IOException {
            requests.add(url.toString());
            byte[] body = files.get(url.toString());
            if (body == null) return handler.handle(404, 0, InputStream.nullInputStream());
            return handler.handle(200, body.length, new ByteArrayInputStream(body));
        }
    }
}
