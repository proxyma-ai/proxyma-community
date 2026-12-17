package ai.proxyma.core.common.desktop;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.io.File;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;

/** What File Explorer is asked: its own program, the whole path in quotes of its own, and the selection an argument apart. */
class FileExplorerTest {

    private static final String ROOT = "C:" + File.separator + "Windows";

    @Test
    @DisplayName("a folder or a file opened: the path whole, absolute and quoted, whatever is in its name")
    void opens() {
        Path file = Path.of("songs", "..", "Karaoke", "A song, take 2.mp4");
        assertThat(FileExplorer.openCommand(file, ROOT))
                .containsExactly(Path.of(ROOT, "explorer.exe").toString(), '"' + file.toAbsolutePath().normalize().toString() + '"');
        // No SystemRoot: the explorer on the path.
        assertThat(FileExplorer.openCommand(file, null).get(0)).isEqualTo("explorer.exe");
        assertThat(FileExplorer.openCommand(file, " ").get(0)).isEqualTo("explorer.exe");
    }

    @Test
    @DisplayName("a file shown: /select, apart from its path - as one argument Explorer opened Documents instead")
    void shows() {
        Path file = Path.of("Karaoke", "A song.mp4");
        assertThat(FileExplorer.showCommand(file, ROOT).subList(1, 3)).containsExactly("/select,", '"' + file.toAbsolutePath().toString() + '"');
    }
}
