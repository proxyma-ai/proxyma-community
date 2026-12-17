package ai.proxyma.core.tools.youtube;

import ai.proxyma.core.connector.spi.ConnectorHttp;
import ai.proxyma.core.connector.spi.YouTubePicture;
import com.fasterxml.jackson.databind.JsonNode;

import java.util.Set;

/**
 * A CHANNEL'S PICTURE AS AN INLINE IMAGE (2026-11-09, the maintainer: "can we get avatar of the channel? ... add it into
 * the card"). YouTube names the picture by an address on its image hosts; the app's pages load no image from another host
 * (SecurityHeadersConfig: img-src is the app's own origin, data: and blob:), and a reader's browser asks Google for
 * nothing. So the server downloads it - without the connection's credential, from YouTube's image hosts alone - once a day
 * with the channel's numbers, and the channel's dashboard carries it as {@code data:image/...;base64,...}. The rules are
 * YouTubePicture's, which the YouTube connection's own picture is downloaded by too.
 */
final class YouTubeAvatar {

    /** A YouTube channel id ("UC" and 22 characters): only such ids are asked about. */
    static final java.util.regex.Pattern CHANNEL_ID = java.util.regex.Pattern.compile("^UC[A-Za-z0-9_-]{22}$");

    /** The hosts YouTube serves channel pictures from; any other address is not fetched. */
    static final Set<String> HOSTS = YouTubePicture.HOSTS;
    /** The largest picture kept: a 240px avatar is some ten kilobytes. */
    static final int MAX_BYTES = YouTubePicture.MAX_BYTES;

    private YouTubeAvatar() {}

    /** The picture's address from a channels.list snippet - its 240px one, else its 88px one; null when it has none. */
    static String url(JsonNode snippet) {
        return YouTubePicture.url(snippet, "medium", "default");
    }

    /** Whether an address is one of YouTube's picture hosts, over https. */
    static boolean allowed(String url) {
        return YouTubePicture.allowed(url);
    }

    /** The picture as an inline image, or null: not one of YouTube's hosts, not an image it serves, too large, or failed. */
    static String inline(ConnectorHttp http, String url) {
        return YouTubePicture.inline(http, url);
    }

    /** Bytes of one of the allowed types, within the limit, as a data: address; null otherwise. */
    static String encode(String contentType, byte[] bytes) {
        return YouTubePicture.encode(contentType, bytes);
    }
}
