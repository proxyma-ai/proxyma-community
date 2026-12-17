package ai.proxyma.desktop.launcher;

import java.awt.*;
import java.awt.geom.Area;
import java.awt.geom.Ellipse2D;
import java.awt.geom.Path2D;
import java.awt.image.BufferedImage;

/**
 * The Proxyma mark as the splash draws it: the kit's ProxymaIcon, in the AMBER ramp.
 *
 * <p>WHY THE SPLASH DRAWS ITS OWN, since 2026-12-17. Amber became Proxyma's default accent that day
 * (the maintainer: "Use amber color as the accent color, the default color for Proxyma"), and the splash
 * is always Dark, so its mark is the Dark mark tokens over the amber ramp - p700 outer arcs, p600 gap
 * arcs, p500 spokes, p400 centre - exactly as ProxymaIcon resolves --mark-outer, --mark-inner,
 * --mark-spoke and --mark-disc. The shipped raster (ProxymaMark, /static/proxyma.png) is the teal mark
 * and stays what the window, taskbar and tray icons are made from; the splash no longer reads it.
 *
 * <p>The paths below are ProxymaIcon's own, which tools/design/build-logo.py writes. A copy of the
 * geometry is what ProxymaMark's javadoc warns about, so it is not left to memory:
 * SplashWindowTest.markIsTheKitsGeometry reads ProxymaIcon.tsx and fails when the two differ.
 * Re-run build-logo.py and paste its paths here, in ProxymaIcon's order.
 */
final class SplashMark {

    private SplashMark() {}

    // The amber ramp's mark steps, Dark (proxyma-tokens.css, the amber accent block).
    static final Color OUTER = new Color(180, 83, 9);   // p700
    static final Color INNER = new Color(217, 119, 6);  // p600
    static final Color SPOKE = new Color(245, 158, 11); // p500
    static final Color DISC  = new Color(251, 191, 36); // p400

    // ProxymaIcon's paths, in its order: three outer arcs, three spokes, three gap arcs.
    static final String[] OUTER_PATHS = {
        "M 328.51 100.49 L 356.3 40.92 A 18 18 0 0 1 381.43 32.83 A 256 256 0 0 1 511.93 250.02 A 18 18 0 0 1 492.99 268.42 L 427.35 264.98 A 12 12 0 0 1 415.98 253.21 A 160 160 0 0 0 333.57 116.06 A 12 12 0 0 1 328.51 100.49 Z",
        "M 85.07 270.95 L 19.58 276.68 A 18 18 0 0 1 0.02 258.96 A 256 256 0 0 1 130.57 32.83 A 18 18 0 0 1 155.7 40.92 L 183.49 100.49 A 12 12 0 0 1 178.43 116.06 A 160 160 0 0 0 96.02 258.79 A 12 12 0 0 1 85.07 270.95 Z",
        "M 359.26 393.03 L 398.82 445.53 A 18 18 0 0 1 394.16 471.52 A 256 256 0 0 1 125.44 476.21 A 18 18 0 0 1 119.88 450.4 L 157.59 396.55 A 12 12 0 0 1 173.6 393.15 A 160 160 0 0 0 343.14 390.19 A 12 12 0 0 1 359.26 393.03 Z",
    };
    static final String[] SPOKE_PATHS = {
        "M 322.21 280.76 L 478.29 339.11 A 18 18 0 0 1 488.32 363.53 A 256 256 0 0 1 475.06 388.47 A 18 18 0 0 1 449.2 393.81 L 313.55 297.05 A 7.04 7.04 0 0 1 311.53 287.82 A 64 64 0 0 0 313.43 284.24 A 7.04 7.04 0 0 1 322.21 280.76 Z",
        "M 246.77 185.92 L 225.02 20.71 A 18 18 0 0 1 241.88 0.39 A 256 256 0 0 1 270.12 0.39 A 18 18 0 0 1 286.98 20.71 L 265.23 185.92 A 7.04 7.04 0 0 1 258.03 192.03 A 64 64 0 0 0 253.97 192.03 A 7.04 7.04 0 0 1 246.77 185.92 Z",
        "M 199.92 299.03 L 67.72 400.47 A 18 18 0 0 1 41.7 396.04 A 256 256 0 0 1 27.57 371.57 A 18 18 0 0 1 36.75 346.82 L 190.69 283.05 A 7.04 7.04 0 0 1 199.59 286.23 A 64 64 0 0 0 201.62 289.74 A 7.04 7.04 0 0 1 199.92 299.03 Z",
    };
    static final String[] INNER_PATHS = {
        "M 423.18 294.6 L 487.24 309.39 A 18 18 0 0 1 500.37 332.29 A 256 256 0 0 1 455.89 415.93 A 18 18 0 0 1 429.56 417.85 L 381.49 373.02 A 12 12 0 0 1 380.34 356.69 A 160 160 0 0 0 409.01 302.78 A 12 12 0 0 1 423.18 294.6 Z",
        "M 211.59 90.27 L 194.58 26.77 A 18 18 0 0 1 208.63 4.42 A 256 256 0 0 1 303.37 4.42 A 18 18 0 0 1 317.42 26.77 L 300.41 90.27 A 12 12 0 0 1 286.53 98.94 A 160 160 0 0 0 225.47 98.94 A 12 12 0 0 1 211.59 90.27 Z",
        "M 134.67 377.33 L 88.19 423.81 A 18 18 0 0 1 61.81 422.81 A 256 256 0 0 1 14.44 340.77 A 18 18 0 0 1 26.77 317.42 L 90.27 300.41 A 12 12 0 0 1 104.72 308.09 A 160 160 0 0 0 135.25 360.97 A 12 12 0 0 1 134.67 377.33 Z",
    };

    /**
     * The mark drawn into a transparent square of {@code px} pixels. Drawn once per size and turned from
     * that copy every frame: thirty fills of arcs and gradients a frame is work nobody needs.
     */
    static BufferedImage image(int px) {
        BufferedImage out = new BufferedImage(px, px, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = out.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g.setRenderingHint(RenderingHints.KEY_STROKE_CONTROL, RenderingHints.VALUE_STROKE_PURE);
        g.scale(px / 512.0, px / 512.0);

        Area silhouette = new Area();
        silhouette.add(fill(g, OUTER_PATHS, OUTER));
        silhouette.add(fill(g, SPOKE_PATHS, SPOKE));
        silhouette.add(fill(g, INNER_PATHS, INNER));
        Ellipse2D disc = new Ellipse2D.Double(160, 160, 192, 192);
        g.setColor(DISC);
        g.fill(disc);
        silhouette.add(new Area(disc));

        // Depth is two overlays, as ProxymaIcon draws it: a diagonal sheen clipped to the silhouette,
        // and a dome on the disc. White and black at low alpha, so the ramp is untouched.
        g.setPaint(new LinearGradientPaint(0.08f * 512, 0f, 0.92f * 512, 512f,
                new float[] {0f, 0.42f, 0.58f, 1f},
                new Color[] {white(0.20), white(0.03), black(0.03), black(0.18)}));
        g.fill(silhouette);
        // The dome's gradient is in the disc's own box (objectBoundingBox): centre (0.36, 0.30), r 0.85.
        g.setPaint(new RadialGradientPaint(160 + 0.36f * 192, 160 + 0.30f * 192, 0.85f * 192,
                new float[] {0f, 0.55f, 1f},
                new Color[] {white(0.34), white(0.06), black(0.12)}));
        g.fill(disc);
        g.dispose();
        return out;
    }

    private static Area fill(Graphics2D g, String[] paths, Color color) {
        Area all = new Area();
        g.setColor(color);
        for (String d : paths) {
            Path2D p = SvgPath.parse(d);
            g.fill(p);
            all.add(new Area(p));
        }
        return all;
    }

    private static Color white(double a) { return new Color(255, 255, 255, (int) Math.round(255 * a)); }
    private static Color black(double a) { return new Color(0, 0, 0, (int) Math.round(255 * a)); }
}
