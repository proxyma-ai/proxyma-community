package ai.proxyma.core.system.parts;

import java.io.IOException;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;
import java.util.function.BooleanSupplier;

/**
 * AN ADD-ON'S ENGINE AS A PART: listed by the release, downloaded by the application only when asked, and verified
 * exactly as every other part is.
 *
 * <p>A release offers an add-on's engine as an {@code addon} line of its signed parts manifest (PartsManifest): the
 * launcher never downloads one, and the updater only one this installation installed before (addons.txt,
 * {@link PartsStore#wantedMissing}). So a computer whose person never turned the add-on on never receives a byte of
 * it. Which add-on is in force is the add-on's own question; this class answers only what the RELEASE carries and
 * what is installed, and downloads what it is told to.
 *
 * <p>It reads the manifest the launcher started this process from ({@code active.txt} in the parts directory the
 * launcher names, {@link PartsStore#DIR_PROPERTY}). A jar run by hand has no parts directory: nothing is listed and
 * nothing is downloaded, and an add-on runs only from a developer's own engine folder.
 *
 * Implements [PROXYMA-AD 065], [PROXYMA-AD 140].
 */
public final class AddonParts {

    private static final Object INSTALLING = new Object();

    private final PartsStore store;
    private final PartsTransport transport;
    /** The fetcher's first pause between attempts. A field so a test need not wait. */
    long retryPauseMillis = 2_000;

    public AddonParts(PartsStore store, PartsTransport transport) {
        this.store = store;
        this.transport = transport;
    }

    /** The parts directory this process was started from, or none (a jar run by hand). */
    public static AddonParts fromLauncher(PartsTransport transport) {
        String dir = System.getProperty(PartsStore.DIR_PROPERTY);
        return new AddonParts(dir == null || dir.isBlank() ? null : new PartsStore(Path.of(dir.trim())), transport);
    }

    /** The add-on part {@code name} as the running release lists it. */
    public Optional<PartsManifest.Part> listed(String name) {
        if (store == null) return Optional.empty();
        return store.active().flatMap(m -> m.addon(name));
    }

    /** Where the running release's {@code name} is installed, once it is. */
    public Optional<Path> installed(String name) {
        if (store == null) return Optional.empty();
        return listed(name).filter(store::installed).map(store::dir);
    }

    /** Whether this installation installed {@code name} before (addons.txt) and the running release's is not here yet. */
    public boolean wantedButMissing(String name) {
        return store != null && listed(name).isPresent() && installed(name).isEmpty() && store.wanted().contains(name);
    }

    /**
     * Downloads and installs the running release's {@code name}, its SHA-256 checked against the signed manifest before
     * anything is extracted, and remembers it was asked for so the updater keeps it current.
     *
     * @return the part's folder
     * @throws IOException when the release lists no such part, or it could not be downloaded
     */
    public Path install(String name, PartsFetcher.Progress progress, BooleanSupplier cancelled) throws IOException {
        if (store == null) throw new IOException("This installation was not started by the Proxyma launcher");
        // One download at a time into the parts folder: two of the same file would write one .part together.
        synchronized (INSTALLING) {
            PartsManifest manifest = store.active().orElseThrow(() -> new IOException("No release is active"));
            PartsManifest.Part part = manifest.addon(name)
                    .orElseThrow(() -> new IOException("Release " + manifest.version() + " carries no " + name));
            PartsFetcher fetcher = new PartsFetcher(store, transport);
            fetcher.retryPauseMillis = retryPauseMillis;
            fetcher.install(manifest, List.of(part), progress, cancelled);
            store.want(name);
            return store.dir(part);
        }
    }
}
