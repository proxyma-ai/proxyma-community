package ai.proxyma.core.common.desktop;

import java.io.IOException;
import java.nio.file.Path;
import java.util.List;

/**
 * WINDOWS' OWN FILE EXPLORER, on a computer the person sits at: a folder opened, a file opened as a double-click on it would, or a file shown
 * selected in its folder. Only ever a path the server holds, never one a request names - the caller's to see to. Not waited for: Explorer
 * stays open after its command returns, and answers 1 even when all went well.
 *
 * <p>The path in quotes of its own, and {@code /select,} an argument apart (measured 2026-12-14, Windows 11, a name with commas, spaces and
 * Vietnamese and Chinese letters): given as one argument, {@code /select,"..."}, Java quotes it whole and Explorer opens Documents instead.
 */
public final class FileExplorer {

    private FileExplorer() {}

    /** A folder in a window of its own, or a file in the program that opens its kind. */
    public static void open(Path path) throws IOException {
        new ProcessBuilder(openCommand(path, System.getenv("SystemRoot"))).start();
    }

    /** A file selected in its folder. */
    public static void show(Path file) throws IOException {
        new ProcessBuilder(showCommand(file, System.getenv("SystemRoot"))).start();
    }

    static List<String> openCommand(Path path, String systemRoot) {
        return List.of(program(systemRoot), quoted(path));
    }

    static List<String> showCommand(Path file, String systemRoot) {
        return List.of(program(systemRoot), "/select,", quoted(file));
    }

    /** explorer.exe where SystemRoot says, else the one on the path. */
    private static String program(String systemRoot) {
        return systemRoot == null || systemRoot.isBlank() ? "explorer.exe" : Path.of(systemRoot, "explorer.exe").toString();
    }

    private static String quoted(Path path) {
        return '"' + path.toAbsolutePath().normalize().toString() + '"';
    }
}
