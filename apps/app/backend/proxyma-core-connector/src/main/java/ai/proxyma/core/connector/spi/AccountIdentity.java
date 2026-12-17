package ai.proxyma.core.connector.spi;

import com.fasterxml.jackson.annotation.JsonIgnore;

import java.util.regex.Pattern;

/**
 * WHO A CONNECTION SIGNS IN AS, AS THE SERVICE SHOWS THEM (2026-12-09, the maintainer, of a YouTube connection in Settings >
 * Connections: "This should look similar to Youtube assistant channel avatar, title, name") - a YouTube channel's id, its
 * name, its handle and its picture. Every part is optional and bounded; the compact constructor drops what is not the
 * shape it should be, so a service's answer can never put anything else on a page.
 *
 * @param id      the account's id at the service ("UC..." for a YouTube channel)
 * @param title   its name as the service shows it ("Cam Am Tieu Dao")
 * @param handle  its handle, "@" first ("@camamtieudao")
 * @param picture its picture as an INLINE image, {@code data:image/(jpeg|png|webp);base64,...} - downloaded by the server
 *                from the service's own picture hosts (YouTubePicture), since the pages load no image from another host
 */
public record AccountIdentity(String id, String title, String handle, String picture) {

    static final int MAX_ID = 100;
    static final int MAX_TITLE = 255;
    static final int MAX_HANDLE = 100;
    /** The longest inline picture kept: a 150 KB picture (YouTubePicture.MAX_BYTES) in base64, and its prefix. */
    public static final int MAX_PICTURE = 210_000;

    private static final Pattern ID = Pattern.compile("[A-Za-z0-9_-]{1," + MAX_ID + "}");
    private static final Pattern HANDLE = Pattern.compile("@[^\\s/?#<>\"']{1," + (MAX_HANDLE - 1) + "}");
    private static final Pattern PICTURE = Pattern.compile("data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}");

    public AccountIdentity {
        id = id == null || !ID.matcher(id.strip()).matches() ? null : id.strip();
        title = title == null || title.isBlank() ? null : cut(title.strip(), MAX_TITLE);
        handle = handle == null || !HANDLE.matcher(handle.strip()).matches() ? null : handle.strip();
        picture = picture == null || picture.length() > MAX_PICTURE || !PICTURE.matcher(picture).matches() ? null : picture;
    }

    /** Whether the service said anything about the account at all. Not a field of the page's JSON. */
    @JsonIgnore
    public boolean isEmpty() {
        return id == null && title == null && handle == null && picture == null;
    }

    private static String cut(String s, int max) {
        if (s.length() <= max) return s;
        // Never between the two halves of an emoji (Utf16.cut's rule, which this module cannot reach).
        int end = Character.isHighSurrogate(s.charAt(max - 1)) ? max - 1 : max;
        return s.substring(0, end).strip();
    }
}
