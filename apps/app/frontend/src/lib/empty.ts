// Implements [PROXYMA-AD 121].
/**
 * NOTHING, IN PLACE OF A PACKAGE NOT SHIPPED (vite.config.ts aliases it here). jassub imports `rvfc-polyfill`, which is
 * GPL-3.0, to give a browser without it `requestVideoFrameCallback`; the karaoke editor draws on a canvas at its own time
 * and never through a video element, and the desktop window's Chromium has the call itself.
 */
export {}
