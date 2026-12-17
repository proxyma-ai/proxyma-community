package ai.proxyma.desktop.launcher;

import ai.proxyma.desktop.common.ProxymaMark;
import org.slf4j.LoggerFactory;

import javax.swing.*;
import java.awt.*;
import java.awt.event.*;
import java.awt.geom.RoundRectangle2D;
import java.awt.image.BufferedImage;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

// Splash screen shown by ProxymaLauncher during startup. Pure Swing, no Spring dependency,
// created on the AWT event thread.
//
// A CALM SPLASH, since 2026-12-17 (the maintainer: the splash "is currently still using the old in-app
// UI, also have too many cards and boxes"; his choice, "Calm splash, no scenes: mark, name, one line that
// changes with the phase, the progress bar. No app redrawn at all"). From 2026-10-31 the window was
// 880 x 580 and played five scenes redrawing the app in Java2D (SplashSlides, with its icons and agent
// art); they went with that decision. The window is now the kit's SplashScreen card again - the one
// Proxyma shows inside its own window while it restarts - at the card's size, 440 x 260, and with its
// composition, so the two are one design: the 72px mark, the name, ONE status line, the wave bar, and a
// second line under the bar. Change one and change the other (libs/ui-kit/react/SplashScreen.tsx).
//
// AMBER, also since 2026-12-17, when amber became Proxyma's default accent. The splash is always Dark,
// so the name, the bar and the mark take the Dark amber tokens; the neutrals are the Dark appearance's.
//
// THE MARK TURNS, since 2026-09-27 (the maintainer's request): slowly and steadily, at the header
// logo's own idle speed, so the window reads as alive through a Python install that can take
// minutes. Motion, not a signal - it carries no progress and does not speed up. It stops on an
// error, where a turning mark would read as work still going on.
//
// THE BAR IS THE APP'S WAVE BAR, also since 2026-09-27: the Updates page's download bar
// (`.progress-wave` in index.css), not a segment sweeping an empty track. Brand-accent fill with a
// light band travelling along it when the size is known; a dim full-width track with the band
// travelling along it when it is not - the Python install, and everything around it. The band's
// pace is the one motion here that carries information: it tracks how far along startup is.
//
// State transitions (called from the launcher thread, all fields volatile):
//   create()               -> IDLE    indeterminate wave, slow
//   setCheckingPrereqs()   -> PREREQ  same, with its own status line
//   setPrereqsReady()      -> READY   same
//   setDownloading()       -> DOWNLOAD bar fills to the fraction downloaded, the wave rides the
//                                     fill - the one phase whose length is known
//   setChromaStarting()    -> CHROMA  wave accelerates to full pace over 1.2s
//   setChromaRunning()     -> APP     full pace
//   setAppRunning()        -> DONE    bar fills solid, then auto-close after 1.2s
//   setError()             -> ERROR   the mark stops, the bar goes, the sentence takes its place;
//                                     auto-close after 12s
// A minute after the window opened, any phase but DOWNLOAD, DONE and ERROR adds SLOW_HINT under
// the bar.
class SplashWindow extends JFrame implements Splash {

    // -- tokens, mirroring the Dark appearance of proxyma-tokens.css (the glass kit's since 2026-12-06) ---
    // The fill is the app window's own dark gray (--field-base, desktop-shell's backgroundColor), so
    // the splash and the window it hands over to are one color.
    static final Color FILL         = new Color(0x0F, 0x0F, 0x10); // --field-base   #0f0f10
    static final Color LINE         = new Color(0x36, 0x36, 0x38); // --line         #363638
    static final Color INK_PRIMARY  = new Color(0xF2, 0xF2, 0xF2); // --ink-primary  #f2f2f2
    static final Color INK_CAPTION  = new Color(0xA0, 0xA0, 0xA0); // --ink-caption  #a0a0a0
    private static final Color INK_DISABLED = new Color(0x76, 0x76, 0x78); // --ink-disabled #767678
    // The amber accent's Dark brand tokens (2026-12-17).
    static final Color BRAND_LEGIBLE= new Color(252, 211, 77);  // --brand-legible p300
    static final Color BRAND_ACCENT = new Color(251, 191, 36);  // --brand-accent   p400
    static final Color DANGER       = new Color(0xF8, 0x71, 0x71); // --danger

    // -- geometry: the kit's SplashScreen card, to the pixel -------------------
    static final int W = 440;
    static final int H = 260;
    // The kit's surface corner (rounded-lg, 10px since the glass kit, 2026-12-06) - a dialog's, a card's.
    static final int RADIUS   = 10;
    // The 72px mark centred 82px from the top.
    static final int LOGO     = 72;
    static final int LOGO_CX  = W / 2;
    static final int LOGO_CY  = 82;
    // The name in the brand face, bold, 19px, tracking-wider, baseline at 160.
    static final float WORDMARK_SIZE = 19f;
    static final int WORDMARK_BASELINE = 160;
    // ONE status line, 12px caption ink, baseline at 190.
    static final float TEXT_SIZE = 12f;
    static final int STATUS_BASELINE = 190;
    // The 200 x 4 wave bar at 214. 4, not 3: the wave is a lighter band INSIDE the bar, and at 3px it was
    // a flicker nobody saw.
    static final int BAR_W    = 200;
    static final int BAR_H    = 4;
    static final int BAR_X    = (W - BAR_W) / 2;
    static final int BAR_Y    = 214;
    // The line under the bar that says a start is taking longer than usual - see SLOW_AFTER_MS.
    static final int HINT_BASELINE = 242;
    // An error's sentence takes the bar's place and the line under it: up to three lines from 214,
    // 16px apart (text-xs's line height), inside the card's 24px side margins.
    static final int ERROR_BASELINE = 214;
    static final int ERROR_LEADING = 16;
    static final int ERROR_LINES = 3;
    static final int TEXT_W = W - 48;

    // A START THAT IS TAKING LONGER THAN USUAL SAYS SO, after a minute (maintainer's request,
    // 2026-10-10). A start after an update rebuilds the Python runtime first, and a slow machine
    // with a busy antivirus can take minutes over a healthy start - a minute of the same status
    // line read as stuck. The app's own restart screen (RestartingModal) shows the same sentence
    // at the same moment. Not while downloading, where the bar and its megabytes say how far along
    // it is; not on an error. The text is English, like every other line this window draws: the
    // launcher starts before the application and its saved language.
    static final long SLOW_AFTER_MS = 60_000;
    static final String SLOW_HINT = "This is taking a little longer than usual. Please wait.";
    static final String ERROR_STATUS = "Proxyma could not start";
    // The hint and an error's sentence fade in over the app's --motion-slow.
    private static final double FADE_MS = 300.0;

    // -- animation ------------------------------------------------------------
    // One pass of the wave, as `.progress-wave` runs it: 1.8s, ease-in-out, entering one bar-width
    // before the bar and leaving two after it. The indeterminate phases scale that pace by
    // sweepRate; the download runs it at full pace so a stalled download still visibly lives.
    private static final double WAVE_MS = 1_800.0;
    // The mark's one speed, 30 degrees a second (one turn in 12s): it MUST equal the kit's token
    // `--mark-turn` (libs/ui-kit/tokens/proxyma-tokens.css), which every mark in the four apps turns
    // at - the maintainer, 2026-11-08: "the same speed everywhere". libs/ui-kit/react/markTurn.test.ts
    // reads this line and fails when the two differ.
    private static final double MARK_DEG_PER_MS = 30.0 / 1_000.0;

    enum Phase { IDLE, PREREQ, DOWNLOAD, READY, CHROMA, APP, DONE, ERROR }

    private final View view = new View(System::currentTimeMillis);
    private final AtomicBoolean disposed = new AtomicBoolean(false);
    private Timer animTimer;

    // -- faces ------------------------------------------------------------------

    // Orbitron, the face the web header draws the wordmark in (--font-brand, frontend
    // proxyma-tokens.css). It is not installed system-wide on any of the three platforms, so the
    // splash used to draw the wordmark in the platform sans - Segoe UI on Windows - and the first
    // thing a user saw of the product was its name in a different typeface from the one it uses
    // everywhere afterwards. The TTF ships in the jar (src/main/resources/fonts, SIL Open Font
    // License, OFL.txt beside it) and is loaded from the classpath, which needs no installation and
    // no GraphicsEnvironment registration - deriveFont is enough to draw with.
    //
    // THE 700 CUT, since 2026-11-10. The jar carried Orbitron's variable font, which Java2D draws at
    // its default instance (400) and thickened into a synthesized bold - visibly not the header's
    // letterforms. Orbitron-Bold.ttf is @fontsource/orbitron's 700 latin file, the very data the app
    // bundle ships, unwrapped from WOFF with every table kept as it was.
    //
    // Inter Regular is the kit's UI face (OFL-Inter.txt beside it), for the status line, the hint and
    // an error's sentence - all of them regular weight, so it is the one cut the launcher carries.
    //
    // Loaded ONCE, statically. createFont parses the file on every call, and this is on the path
    // that has to put a window on screen before anything else happens.
    private static final Font BRAND_FONT = loadFont("/fonts/Orbitron-Bold.ttf");
    private static final Font UI_FONT = loadFont("/fonts/Inter.ttf");

    private static Font loadFont(String path) {
        try (InputStream in = SplashWindow.class.getResourceAsStream(path)) {
            if (in == null) {
                LoggerFactory.getLogger(SplashWindow.class)
                        .warn("Font {} missing from the jar - the splash will use the platform sans", path);
                return null;
            }
            return Font.createFont(Font.TRUETYPE_FONT, in);
        } catch (Exception e) {
            // A font that will not load is not a reason to fail startup before anything has been
            // said to the user - the same rule create() applies to the whole window.
            LoggerFactory.getLogger(SplashWindow.class)
                    .warn("Could not load the font {} ({}) - falling back to the platform sans", path, e.getMessage());
            return null;
        }
    }

    static Font brandFont(float size) {
        return BRAND_FONT != null
                ? BRAND_FONT.deriveFont(Font.PLAIN, size)
                : new Font(Font.SANS_SERIF, Font.BOLD, (int) size);
    }

    static Font uiFont(float size) {
        return UI_FONT != null
                ? UI_FONT.deriveFont(Font.PLAIN, size)
                : new Font(Font.SANS_SERIF, Font.PLAIN, (int) size);
    }

    /** Whether the jar's Orbitron Bold and Inter Regular were both found. */
    static boolean facesLoaded() {
        return BRAND_FONT != null && UI_FONT != null;
    }

    // -- factory --------------------------------------------------------------
    // Never throws. A desktop build wants a real window, but a display that is missing or refuses a
    // window is not a reason to abort startup before anything has been said - it degrades to
    // Splash.NONE, which logs the same sequence. The HeadlessException this used to propagate
    // surfaced as an unexplained stack trace with no window and no message.
    static Splash create() {
        if (java.awt.GraphicsEnvironment.isHeadless()) {
            LoggerFactory.getLogger(SplashWindow.class)
                    .info("No display available - starting without a splash window");
            return Splash.NONE;
        }
        SplashWindow[] ref = new SplashWindow[1];
        try {
            SwingUtilities.invokeAndWait(() -> {
                SplashWindow w = new SplashWindow();
                w.setVisible(true);
                ref[0] = w;
            });
        } catch (Exception e) {
            LoggerFactory.getLogger(SplashWindow.class)
                    .warn("Could not show the splash window ({}) - continuing without it", e.getMessage());
            return Splash.NONE;
        }
        return ref[0];
    }

    private SplashWindow() {
        super("Proxyma");
        setUndecorated(true);
        setSize(W, H);
        setDefaultCloseOperation(DO_NOTHING_ON_CLOSE);
        // The splash is the only window this process ever shows, so its icon IS the taskbar icon
        // during startup. Without this it was Java's default coffee cup. setIconImages (plural)
        // hands Windows the whole size set so it picks a crisp one per surface rather than
        // downscaling a single large bitmap. Taskbar.setIconImage is the macOS/Linux dock
        // equivalent and is a no-op where unsupported - guarded, since it throws if it is not.
        setIconImages(ProxymaMark.appIcons());
        try {
            if (Taskbar.isTaskbarSupported()) {
                Taskbar taskbar = Taskbar.getTaskbar();
                if (taskbar.isSupported(Taskbar.Feature.ICON_IMAGE)) {
                    taskbar.setIconImage(ProxymaMark.icon(256));
                }
            }
        } catch (Exception ignored) {
            // Headless, or a desktop that does not expose a dock icon - nothing to fall back to.
        }
        centerOnMouseScreen();
        // Rounded corners via the SHAPE only, and only where the device advertises it.
        //
        // This used to also call setBackground(new Color(0,0,0,0)), which puts the window on the
        // PERPIXEL_TRANSLUCENT path - an ARGB visual that a compositing manager blends. X11 sessions
        // without a compositor (a stock VirtualBox Ubuntu guest on llvmpipe is exactly one) have
        // nothing to blend it with, so every frame cleared the window to transparent and repainted,
        // which is what the splash was doing 60 times a second: it FLICKERED. The alpha bought
        // nothing anyway - paintComponent fills the whole surface with FILL, and the corners are
        // the shape's job. PERPIXEL_TRANSPARENT is the X11 shape extension, which needs no
        // compositor and is why this one is kept. Unsupported means square corners, not a fault.
        if (shapedWindowsSupported()) {
            setShape(new RoundRectangle2D.Double(0, 0, W, H, RADIUS * 2, RADIUS * 2));
        }

        setContentPane(new SplashPanel(this::minimize));

        animTimer = new Timer(33, e -> {
            view.tick();
            // The whole card is repainted - it is small, and at the timer's 30 frames a second
            // rather than 60, which kept a software-rendered desktop from showing it as flicker.
            getContentPane().repaint();
        });
        animTimer.start();
    }

    // -- state transitions ----------------------------------------------------

    @Override public void setCheckingPrereqs()              { view.enter(Phase.PREREQ, "Checking prerequisites"); }
    @Override public void setInstallingPrereqs(String what) { view.enter(Phase.PREREQ, "Installing " + what); }
    @Override public void setPrereqsReady()                 { view.enter(Phase.READY,  "Prerequisites ready"); }
    @Override public void setChromaStarting()               { view.enter(Phase.CHROMA, "Starting"); }
    @Override public void setChromaRunning()                { view.enter(Phase.APP,    "Starting"); }

    @Override
    public void setAppRunning() {
        view.enter(Phase.DONE, "Ready");
        closeAfter(1_200);
    }

    @Override public void setStatus(String s) { view.status(s); }

    @Override
    public void setDownloading(String status, double fraction) {
        view.downloading(status, fraction);
    }

    @Override
    public void setError(String message) {
        view.enter(Phase.ERROR, message);
        // Long enough to read a sentence about a failed download; the launcher decides when the
        // process actually ends.
        closeAfter(12_000);
    }

    private void closeAfter(long ms) {
        new Thread(() -> {
            try { Thread.sleep(ms); } catch (InterruptedException ignored) {}
            dispose();
        }, "splash-close-timer").start();
    }

    // Whether this device can clip a window to a shape. Defensive rather than trusting the call:
    // this runs before anything has been said to the user, so a splash that cannot round its
    // corners has to degrade to square ones, never to an exception out of the constructor.
    private boolean shapedWindowsSupported() {
        try {
            GraphicsConfiguration gc = getGraphicsConfiguration();
            GraphicsDevice device = gc != null
                    ? gc.getDevice()
                    : GraphicsEnvironment.getLocalGraphicsEnvironment().getDefaultScreenDevice();
            return device.isWindowTranslucencySupported(
                    GraphicsDevice.WindowTranslucency.PERPIXEL_TRANSPARENT);
        } catch (Exception e) {
            return false;
        }
    }

    private void minimize() { setState(JFrame.ICONIFIED); }

    @Override
    public void dispose() {
        if (disposed.compareAndSet(false, true)) {
            SwingUtilities.invokeLater(() -> {
                if (animTimer != null) animTimer.stop();
                super.dispose();
            });
        }
    }

    private void centerOnMouseScreen() {
        Point mouse = MouseInfo.getPointerInfo().getLocation();
        for (GraphicsDevice gd : GraphicsEnvironment.getLocalGraphicsEnvironment().getScreenDevices()) {
            Rectangle bounds = gd.getDefaultConfiguration().getBounds();
            if (bounds.contains(mouse)) {
                setLocation(bounds.x + (bounds.width - W) / 2, bounds.y + (bounds.height - H) / 2);
                return;
            }
        }
        setLocationRelativeTo(null);
    }

    private class SplashPanel extends JPanel {

        private final Rectangle minBtn = View.MIN_BUTTON;
        private final Runnable minimizeAction;
        private boolean minHover;

        SplashPanel(Runnable minimizeAction) {
            this.minimizeAction = minimizeAction;
            // Opaque, so Swing's repaint is a plain blit into this panel's own double buffer rather
            // than a clear-and-recomposite of a transparent hierarchy against the window behind it.
            // paint() covers every pixel with FILL regardless; matching the panel background to it
            // means the pre-fill and the paint are the same colour, so a partial repaint can never
            // show a seam.
            setOpaque(true);
            setBackground(FILL);
            addMouseListener(new MouseAdapter() {
                @Override public void mouseClicked(MouseEvent e) {
                    if (minBtn.contains(e.getPoint())) minimizeAction.run();
                }
                @Override public void mouseExited(MouseEvent e) { minHover = false; repaint(); }
            });
            addMouseMotionListener(new MouseMotionAdapter() {
                @Override public void mouseMoved(MouseEvent e) {
                    boolean over = minBtn.contains(e.getPoint());
                    if (over != minHover) { minHover = over; repaint(); }
                }
            });
        }

        @Override
        protected void paintComponent(Graphics g) {
            Graphics2D g2 = (Graphics2D) g.create();
            view.paint(g2, minHover);
            g2.dispose();
        }
    }

    // -- the card: its state and its drawing, apart from the window -------------
    // Apart so a test can drive every phase and paint it into an image, with no display and no clock
    // of its own (SplashWindowTest).
    static final class View {

        static final Rectangle MIN_BUTTON = new Rectangle(W - 34, 12, 22, 22);

        private final java.util.function.LongSupplier clock;
        private final long createdAt;
        private volatile double  sweepPos  = 0.0;  // 0..1, one pass of the wave
        private volatile double  sweepRate = 0.45; // 0..1, scales the wave's pace
        private volatile double  markDeg   = 0.0;
        private volatile double  solidFill = 0.0;  // 0..1, the download's fill and DONE's
        private volatile String  statusText = "Starting";
        private volatile double  downloadFraction = 0.0;
        private volatile double  hintAlpha = 0.0;
        private volatile double  errorAlpha = 0.0;
        private volatile Phase   phase = Phase.IDLE;
        private volatile long    phaseEnteredAt;
        private long lastTick;

        // The mark, drawn ONCE at the screen's real pixel size and turned from that copy every frame.
        private BufferedImage mark;
        private double markScale;

        View(java.util.function.LongSupplier clock) {
            this.clock = clock;
            this.createdAt = clock.getAsLong();
            this.phaseEnteredAt = createdAt;
            this.lastTick = createdAt;
        }

        Phase phase() { return phase; }
        String status() { return statusText; }
        double markDegrees() { return markDeg; }
        double hintAlpha() { return hintAlpha; }

        void enter(Phase next, String status) {
            phaseEnteredAt = clock.getAsLong();
            statusText = status;
            phase = next;
        }

        void status(String s) { statusText = s; }

        void downloading(String status, double fraction) {
            downloadFraction = Math.max(0.0, Math.min(1.0, fraction));
            if (phase != Phase.DOWNLOAD) enter(Phase.DOWNLOAD, status);
            else statusText = status;
        }

        void tick() {
            long now = clock.getAsLong();
            long elapsed = Math.max(0, now - lastTick);
            lastTick = now;
            long inPhase = Math.max(0, now - phaseEnteredAt);

            switch (phase) {
                // Prerequisite work is genuinely open-ended (a Python download can take minutes), so
                // the bar stays deliberately unhurried here rather than implying imminent completion.
                case IDLE, PREREQ, READY -> sweepRate = 0.45;
                // Eased toward the real fraction so 64 KB steps read as motion, not as a stutter.
                case DOWNLOAD -> solidFill = Math.max(0.001, solidFill + (downloadFraction - solidFill) * 0.2);
                // From here on the remaining work is bounded and short, so the sweep speeds up - the
                // one piece of motion in this window that actually carries information.
                case CHROMA -> sweepRate = 0.45 + 0.55 * Math.min(1.0, inPhase / 1_200.0);
                case APP    -> sweepRate = 1.0;
                case DONE   -> solidFill = Math.min(1.0, inPhase / 300.0);
                case ERROR  -> errorAlpha = Math.min(1.0, inPhase / FADE_MS);
            }

            if (phase == Phase.DOWNLOAD) {
                // The wave across the filled part: a fixed pace, so a stalled download still visibly
                // lives while a moving one is read off the fill itself.
                sweepPos = (sweepPos + elapsed / WAVE_MS) % 1.0;
            } else if (phase != Phase.DONE && phase != Phase.ERROR) {
                sweepPos = (sweepPos + elapsed / WAVE_MS * sweepRate) % 1.0;
            }
            if (phase != Phase.ERROR) markDeg = (markDeg + elapsed * MARK_DEG_PER_MS) % 360.0;
            long slowFor = now - createdAt - SLOW_AFTER_MS;
            boolean hintAllowed = phase != Phase.DOWNLOAD && phase != Phase.DONE && phase != Phase.ERROR;
            hintAlpha = hintAllowed && slowFor > 0 ? Math.min(1.0, slowFor / FADE_MS) : 0.0;
        }

        void paint(Graphics2D g2, boolean minHover) {
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING,      RenderingHints.VALUE_ANTIALIAS_ON);
            g2.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_LCD_HRGB);
            g2.setRenderingHint(RenderingHints.KEY_RENDERING,         RenderingHints.VALUE_RENDER_QUALITY);
            g2.setRenderingHint(RenderingHints.KEY_STROKE_CONTROL,    RenderingHints.VALUE_STROKE_PURE);

            int arc = RADIUS * 2;
            g2.setColor(FILL);
            g2.fillRect(0, 0, W, H);

            // 1px hairline, the app's --line. The window is shaped, so this doubles as the only thing
            // separating it from whatever is behind it. No glow, no inner box: the card is the window.
            g2.setColor(LINE);
            g2.setStroke(new BasicStroke(1f));
            g2.drawRoundRect(0, 0, W - 1, H - 1, arc, arc);

            paintMark(g2);
            drawCentered(g2, "Proxyma", brandFont(WORDMARK_SIZE), BRAND_LEGIBLE, WORDMARK_BASELINE,
                    WORDMARK_SIZE * 0.05f);

            boolean error = phase == Phase.ERROR;
            Font text = uiFont(TEXT_SIZE);
            // The status line is a PHASE, not a sentence: "Starting", "Installing Python packages" - the
            // same line the app's restart screen shows. An error's line says that the start failed, and
            // its sentence takes the bar's place below.
            String status = error ? ERROR_STATUS : ellipsize(statusText, g2.getFontMetrics(text), TEXT_W);
            drawCentered(g2, status, text, error ? DANGER : INK_CAPTION, STATUS_BASELINE, 0f);

            if (error) {
                // Nothing is under way any more, so the bar goes, as the kit's card hides it once
                // nothing is: a bar would promise work that is not happening.
                Color ink = withAlpha(INK_PRIMARY, (int) Math.round(255 * errorAlpha));
                List<String> lines = wrap(statusText, g2.getFontMetrics(text), TEXT_W, ERROR_LINES);
                for (int i = 0; i < lines.size(); i++) {
                    drawCentered(g2, lines.get(i), text, ink, ERROR_BASELINE + i * ERROR_LEADING, 0f);
                }
            } else {
                drawProgressBar(g2);
                double hint = hintAlpha;
                if (hint > 0) {
                    drawCentered(g2, SLOW_HINT, text, withAlpha(INK_CAPTION, (int) Math.round(255 * hint)),
                            HINT_BASELINE, 0f);
                }
            }
            drawMinimizeButton(g2, minHover);
        }

        private void paintMark(Graphics2D g2) {
            double scale = Math.max(1.0, g2.getTransform().getScaleX());
            if (mark == null || scale != markScale) {
                mark = SplashMark.image((int) Math.round(LOGO * scale));
                markScale = scale;
            }
            Graphics2D r = (Graphics2D) g2.create();
            r.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            r.rotate(Math.toRadians(markDeg), LOGO_CX, LOGO_CY);
            r.drawImage(mark, LOGO_CX - LOGO / 2, LOGO_CY - LOGO / 2, LOGO, LOGO, null);
            r.dispose();
        }

        private void drawProgressBar(Graphics2D g2) {
            int x = BAR_X;

            g2.setColor(LINE);
            g2.fillRoundRect(x, BAR_Y, BAR_W, BAR_H, BAR_H, BAR_H);

            Shape saved = g2.getClip();
            g2.clip(new RoundRectangle2D.Double(x, BAR_Y, BAR_W, BAR_H, BAR_H, BAR_H));

            if (phase == Phase.DONE) {
                g2.setColor(BRAND_ACCENT);
                g2.fillRect(x, BAR_Y, (int) (BAR_W * solidFill), BAR_H);
            } else if (phase == Phase.DOWNLOAD) {
                // The Updates page's known-size bar: an accent fill with the wave riding it.
                int fillW = Math.max(1, (int) (BAR_W * solidFill));
                g2.setColor(BRAND_ACCENT);
                g2.fillRect(x, BAR_Y, fillW, BAR_H);
                drawWave(g2, x, fillW, new Color(255, 255, 255, 150));
            } else {
                // Its unknown-size bar: the whole track dimly filled, the wave travelling along it.
                g2.setColor(withAlpha(BRAND_ACCENT, 77));
                g2.fillRect(x, BAR_Y, BAR_W, BAR_H);
                drawWave(g2, x, BAR_W, BRAND_LEGIBLE);
            }

            g2.setClip(saved);
        }

        // `.progress-wave::after`: a band as wide as what it rides, clear at both edges and `peak`
        // in the middle, moving from one width before it to two after it, eased in and out.
        private void drawWave(Graphics2D g2, int x, int width, Color peak) {
            if (width < 4) return;
            double t = sweepPos;
            double eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            int waveX = x - width + (int) Math.round(3 * width * eased);
            Shape before = g2.getClip();
            g2.clipRect(x, BAR_Y, width, BAR_H);
            g2.setPaint(new GradientPaint(waveX, 0, withAlpha(peak, 0), waveX + width / 2f, 0, peak, true));
            g2.fillRect(waveX, BAR_Y, width, BAR_H);
            g2.setPaint(null);
            g2.setClip(before);
        }

        private void drawMinimizeButton(Graphics2D g2, boolean hover) {
            Rectangle b = MIN_BUTTON;
            // An icon-only button: no fill, no border, its state by its ink alone (CTL-9).
            g2.setColor(hover ? INK_PRIMARY : INK_DISABLED);
            g2.setStroke(new BasicStroke(1.5f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
            int my = b.y + b.height / 2;
            g2.drawLine(b.x + 6, my, b.x + b.width - 6, my);
            g2.setStroke(new BasicStroke(1f));
        }

        // Centred on the card. Java2D has no letter-spacing on a plain drawString, and the name needs
        // tracking-wider (0.05em) as the kit's Logo writes it - so with tracking, glyphs are placed one
        // at a time; without it the face keeps its own kerning.
        private static void drawCentered(Graphics2D g2, String s, Font font, Color color, int baseline, float tracking) {
            g2.setFont(font);
            g2.setColor(color);
            FontMetrics fm = g2.getFontMetrics();
            if (tracking == 0f) {
                g2.drawString(s, (W - fm.stringWidth(s)) / 2f, baseline);
                return;
            }
            float width = 0;
            for (char c : s.toCharArray()) width += fm.charWidth(c) + tracking;
            width -= tracking;
            float cx = (W - width) / 2f;
            for (char c : s.toCharArray()) {
                g2.drawString(String.valueOf(c), cx, baseline);
                cx += fm.charWidth(c) + tracking;
            }
        }

        /** {@code text} in lines of at most {@code maxW}, at most {@code max} of them, the last cut with "...". */
        static List<String> wrap(String text, FontMetrics fm, int maxW, int max) {
            List<String> lines = new ArrayList<>();
            String rest = text == null ? "" : text.trim();
            while (!rest.isEmpty() && lines.size() < max - 1 && fm.stringWidth(rest) > maxW) {
                int cut = -1;
                for (int i = rest.indexOf(' '); i > 0; i = rest.indexOf(' ', i + 1)) {
                    if (fm.stringWidth(rest.substring(0, i)) > maxW) break;
                    cut = i;
                }
                if (cut <= 0) break;
                lines.add(rest.substring(0, cut));
                rest = rest.substring(cut + 1).trim();
            }
            if (!rest.isEmpty() || lines.isEmpty()) lines.add(ellipsize(rest, fm, maxW));
            return lines;
        }

        static String ellipsize(String text, FontMetrics fm, int maxW) {
            if (text == null) return "";
            if (fm.stringWidth(text) <= maxW) return text;
            while (text.length() > 1 && fm.stringWidth(text + "...") > maxW) text = text.substring(0, text.length() - 1);
            return text + "...";
        }

        private static Color withAlpha(Color c, int alpha) {
            return new Color(c.getRed(), c.getGreen(), c.getBlue(), alpha);
        }
    }
}
