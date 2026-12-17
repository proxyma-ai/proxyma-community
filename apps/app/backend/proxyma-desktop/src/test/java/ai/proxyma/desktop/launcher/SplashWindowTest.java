package ai.proxyma.desktop.launcher;

import org.junit.jupiter.api.Test;

import java.awt.*;
import java.awt.image.BufferedImage;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

/**
 * The calm splash (2026-12-17): the card's state and drawing, driven through every phase with a clock of
 * the test's own and painted into an image - no display needed.
 */
class SplashWindowTest {

    private final AtomicLong now = new AtomicLong(1_000_000L);
    private final SplashWindow.View view = new SplashWindow.View(now::get);

    private BufferedImage paint() {
        BufferedImage img = new BufferedImage(SplashWindow.W, SplashWindow.H, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = img.createGraphics();
        assertThatCode(() -> view.paint(g, false)).as("painting %s", view.phase()).doesNotThrowAnyException();
        g.dispose();
        return img;
    }

    private void advance(long ms) {
        for (long t = 0; t < ms; t += 33) {
            now.addAndGet(33);
            view.tick();
        }
    }

    @Test
    void everyPhasePaints() {
        paint();
        for (SplashWindow.Phase p : SplashWindow.Phase.values()) {
            if (p == SplashWindow.Phase.DOWNLOAD) view.downloading("Downloading Proxyma - 12 of 240 MB", 0.05);
            else view.enter(p, p == SplashWindow.Phase.ERROR
                    ? "Proxyma could not be downloaded. Check your internet connection, then start Proxyma again."
                    : "Starting");
            for (int i = 0; i < 20; i++) {
                advance(100);
                paint();
            }
        }
    }

    @Test
    void theMarkTurnsWhileWorkIsUnderWayAndStopsOnAnError() {
        advance(1_000);
        double turned = view.markDegrees();
        assertThat(turned).isBetween(28.0, 32.0);
        view.enter(SplashWindow.Phase.ERROR, "Something failed.");
        advance(2_000);
        assertThat(view.markDegrees()).isEqualTo(turned);
    }

    @Test
    void aSlowStartSaysSoAfterAMinuteButNotWhileDownloading() {
        advance(30_000);
        assertThat(view.hintAlpha()).isZero();
        advance(31_000);
        assertThat(view.hintAlpha()).isEqualTo(1.0);
        view.downloading("Downloading", 0.5);
        advance(100);
        assertThat(view.hintAlpha()).isZero();
    }

    @Test
    void theMarkIsAmber() {
        BufferedImage img = paint();
        // The disc's centre, a little off the dome's highlight: p400 under a light overlay.
        Color c = new Color(img.getRGB(SplashWindow.LOGO_CX + 6, SplashWindow.LOGO_CY + 6), true);
        assertThat(c.getRed()).isGreaterThan(200);
        assertThat(c.getGreen()).isBetween(140, 230);
        assertThat(c.getBlue()).isLessThan(110);
    }

    @Test
    void anErrorsSentenceIsAtMostThreeLinesInsideTheCard() {
        BufferedImage img = new BufferedImage(1, 1, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = img.createGraphics();
        FontMetrics fm = g.getFontMetrics(SplashWindow.uiFont(SplashWindow.TEXT_SIZE));
        String long_ = "word ".repeat(200).trim();
        List<String> lines = SplashWindow.View.wrap(long_, fm, SplashWindow.TEXT_W, SplashWindow.ERROR_LINES);
        assertThat(lines).hasSize(SplashWindow.ERROR_LINES);
        assertThat(lines.get(lines.size() - 1)).endsWith("...");
        for (String l : lines) assertThat(fm.stringWidth(l)).isLessThanOrEqualTo(SplashWindow.TEXT_W);
        assertThat(SplashWindow.View.wrap("Short.", fm, SplashWindow.TEXT_W, 3)).containsExactly("Short.");
        g.dispose();
        assertThat(SplashWindow.ERROR_BASELINE + (SplashWindow.ERROR_LINES - 1) * SplashWindow.ERROR_LEADING
                + fm.getDescent()).isLessThan(SplashWindow.H);
    }

    @Test
    void theJarsFacesAreFound() {
        assertThat(SplashWindow.facesLoaded()).isTrue();
        assertThat(SplashWindow.brandFont(13).getFontName()).isEqualTo("Orbitron Bold");
        assertThat(SplashWindow.brandFont(13).isBold()).as("never synthesized").isFalse();
        assertThat(SplashWindow.uiFont(12).getFontName()).isEqualTo("Inter Regular");
        assertThat(SplashWindow.uiFont(12).canDisplayUpTo("Proxyma 0123456789 $%/.,:-@")).isEqualTo(-1);
    }

    /** SplashMark's paths are ProxymaIcon's own, in its order - see SplashMark's javadoc. */
    @Test
    void markIsTheKitsGeometry() throws Exception {
        Path icon = Path.of("../../../../libs/ui-kit/react/ProxymaIcon.tsx");
        assumeTrue(Files.isRegularFile(icon), "the kit is not in this tree");
        String tsx = Files.readString(icon);
        List<String> kit = new ArrayList<>();
        // The filled paths only - the clipPath's copies carry no fill.
        Matcher m = Pattern.compile("<path d=\"([^\"]+)\" fill=").matcher(tsx);
        while (m.find()) kit.add(m.group(1));
        List<String> ours = Stream.of(SplashMark.OUTER_PATHS, SplashMark.SPOKE_PATHS, SplashMark.INNER_PATHS)
                .flatMap(Stream::of).toList();
        assertThat(ours).containsExactlyElementsOf(kit);
        assertThat(tsx).contains("<circle cx=\"256\" cy=\"256\" r=\"96\" fill=\"rgb(var(--mark-disc))\" />");
    }
}
