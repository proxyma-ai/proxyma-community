package ai.proxyma.core.connector.spi;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Who a connection signs in as (2026-12-09): whatever a service answered, only an id, a name, an "@" handle and an inline
 * image of a type a page draws safely are kept - the row in Settings > Connections draws them as they are.
 */
class AccountIdentityTest {

    // A musical note, U+1F3B5: two UTF-16 halves, made from its code point so the source stays ASCII.
    private static final String NOTE = new String(Character.toChars(0x1F3B5));

    @Test
    @DisplayName("a channel as YouTube states it is kept whole")
    void kept() {
        AccountIdentity who = new AccountIdentity(" UCabc_-1 ", " Cam Am Tieu Dao ", "@camamtieudao",
                "data:image/jpeg;base64,AQID");
        assertThat(who).isEqualTo(new AccountIdentity("UCabc_-1", "Cam Am Tieu Dao", "@camamtieudao",
                "data:image/jpeg;base64,AQID"));
        assertThat(who.isEmpty()).isFalse();
    }

    @Test
    @DisplayName("a picture that is not an inline jpeg, png or webp is dropped - never an address, never SVG")
    void pictureOnlyInline() {
        assertThat(new AccountIdentity(null, null, null, "https://yt3.ggpht.com/a").picture()).isNull();
        assertThat(new AccountIdentity(null, null, null, "data:image/svg+xml;base64,PHN2Zy8+").picture()).isNull();
        assertThat(new AccountIdentity(null, null, null, "data:text/html;base64,AQID").picture()).isNull();
        assertThat(new AccountIdentity(null, null, null, "data:image/png;base64,AQ\"onerror=x").picture()).isNull();
        assertThat(new AccountIdentity(null, null, null, "javascript:alert(1)").picture()).isNull();
        String huge = "data:image/png;base64," + "A".repeat(AccountIdentity.MAX_PICTURE);
        assertThat(new AccountIdentity(null, null, null, huge).picture()).isNull();
    }

    @Test
    @DisplayName("an id or a handle not of its shape is dropped; a long name is cut, never inside an emoji")
    void shapes() {
        assertThat(new AccountIdentity("UC/../x", null, null, null).id()).isNull();
        assertThat(new AccountIdentity(null, null, "camamtieudao", null).handle()).as("no @").isNull();
        assertThat(new AccountIdentity(null, null, "@a b", null).handle()).isNull();
        assertThat(new AccountIdentity(null, null, "@a/b", null).handle()).isNull();
        assertThat(new AccountIdentity(null, "  ", null, null).isEmpty()).isTrue();
        String name = "a".repeat(254) + NOTE + "b";
        String cut = new AccountIdentity(null, name, null, null).title();
        assertThat(cut).hasSize(254);
        assertThat(Character.isHighSurrogate(cut.charAt(cut.length() - 1))).isFalse();
    }
}
