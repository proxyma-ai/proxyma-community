package ai.proxyma.core.system.util;

import java.util.ArrayList;
import java.util.Collections;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Set;

// Turns a thrown exception into the sentence a user can act on.
//
// Provider SDKs habitually rewrap a failure with a message that names the OPERATION instead of the
// PROBLEM. Spring AI's Gemini integration turns every API error, 400s included, into
// RuntimeException("Failed to generate content", cause) - so the outermost message alone says only
// that something did not work. The reason lives on the cause:
//
//   outer:  Failed to generate content
//   cause:  404 . This model models/gemini-2.5-flash is no longer available to new users.
//           Please update your code to use a newer model.
//
// The second one names the model, the status and the fix. Reporting only getMessage() handed the
// user a sentence with nothing to do about it - observed for real when Google retired that model,
// where a main chat turn explained itself and a delegated turn did not, because the main turn went
// through ChatController's copy of this walk and the tools did not.
//
// Promoted here from ChatController/DelegateTool once the third caller appeared. Every tool result
// and every chat error now goes through the one implementation.
//
// What this returns reaches the browser. That is screened separately: ChatController's SSE
// formatter runs every event's data through SensitivePaths.scrub() on the way out, so a cause that
// quotes a filesystem path is handled there like any other event text.
public final class Failures {

    private static final int MAX_CAUSE_DEPTH = 10;
    private static final int MAX_DESCRIPTION_CHARS = 1500;

    private Failures() {}

    // Up to ten levels of the cause chain, joined - the outer message says which operation failed,
    // and the reason is often two or three levels down rather than at the root, which is what the
    // old both-ends-only walk dropped: a wrapper around a wrapper reported the operation and the
    // socket error and lost the HTTP status in between.
    //
    // Falls back to the class name when nothing in the chain carries a message
    // (NullPointerException typically does not, and "error: null" is worse than the class name).
    public static String describe(Throwable err) {
        if (err == null) return "Unknown error";
        List<String> parts = new ArrayList<>();
        Throwable current = err;
        // Bounded by BOTH a depth cap and a seen-set. The old loop only refused a cause that
        // pointed at itself, so a two-element cycle (A caused by B caused by A - rare, but
        // producible by hand-built exception chains and by some retry wrappers) spun forever
        // inside an error handler, which is the worst possible place to hang.
        Set<Throwable> seen = Collections.newSetFromMap(new IdentityHashMap<>());
        for (int depth = 0; current != null && depth < MAX_CAUSE_DEPTH && seen.add(current); depth++) {
            String message = current instanceof java.nio.file.FileSystemException fse
                    ? describeFileSystem(fse) : current.getMessage();
            if (message != null && !message.isBlank()) {
                String trimmed = withoutHtmlBody(blockTimeout(message.trim()));
                // A rewrapped exception usually quotes its cause verbatim; printing both would say
                // the same sentence twice.
                boolean alreadySaid = parts.stream().anyMatch(p -> p.contains(trimmed));
                if (!alreadySaid) parts.add(trimmed);
            }
            // A streamed provider call's error (Spring's WebClientResponseException) says only
            // "400 Bad Request from POST http://localhost:11434/api/chat": the reason is in the
            // response BODY, which its message leaves out. An Ollama model that cannot use tools
            // reached the user as that line and nothing else (2026-10-27).
            String body = bodyReason(current);
            if (body != null && parts.stream().noneMatch(p -> p.contains(body))) parts.add(body);
            current = current.getCause();
        }
        // A network fault's own words describe the socket, not the situation. "failure when
        // writing TLS control frames" was the whole of what a user behind a corporate proxy was
        // told when that proxy stopped connecting (seen 2026-09-24 in a feedback log) - accurate,
        // and useless. The detail stays, after a sentence saying what it probably means.
        String lead = networkLead(err);
        String said = String.join("\n", parts);
        // A SPENT CREDIT IS SAID IN ONE SENTENCE, and only that (2026-11-11): the provider's own words - "400 Bad Request
        // from POST https://api.anthropic.com/v1/messages: Your credit balance is too low..." - reached a Vietnamese
        // reader's chat four times over, in English and with the address. The sentence is one the page translates whole
        // (serverText); the provider's words stay in the log.
        if (lead == null && noCredit(said)) return NO_CREDIT;
        if (lead == null) lead = providerLead(said);
        // A chain with no message at all still has a lead to give: the class name is what was said
        // before, and "WebClientRequestException" tells a person nothing.
        if (parts.isEmpty()) return lead != null ? lead : err.getClass().getSimpleName();
        String joined = String.join(": ", parts);
        if (lead != null) joined = lead + " (" + joined + ")";
        // A provider that answers a 500 with an HTML page puts the whole page in a message. This
        // string reaches a tool result and a chat error bubble, so it is bounded here rather than
        // at each of the places that display it.
        return joined.length() > MAX_DESCRIPTION_CHARS
                ? joined.substring(0, MAX_DESCRIPTION_CHARS) + " ... [truncated]"
                : joined;
    }

    /**
     * The file and what went wrong with it, for a {@link java.nio.file.FileSystemException}.
     *
     * <p>Its getMessage() is only the PATH for the commonest subclasses - an
     * AccessDeniedException or a NoSuchFileException says "C:\Reports\q3.xlsx" and nothing
     * else, because the reason is carried by the exception's TYPE. Shown as-is, a user read a
     * file name with no hint whether it was locked, missing or forbidden. Public because the
     * connector module's SyncErrorAware.summarize words the same exceptions for a sync status.
     */
    public static String describeFileSystem(java.nio.file.FileSystemException e) {
        String file = e.getFile() != null ? e.getFile() : "A file";
        if (e instanceof java.nio.file.AccessDeniedException) return file + " - access denied";
        if (e instanceof java.nio.file.NoSuchFileException) return file + " - it no longer exists";
        String reason = e.getReason();
        if (reason != null && !reason.isBlank()) return file + " - " + reason.trim();
        // No reason recorded: the subclass name is the only thing left that says anything
        // ("FileAlreadyExistsException", "DirectoryNotEmptyException").
        return file + " - " + e.getClass().getSimpleName();
    }

    private static final java.util.regex.Pattern HTML_BODY =
            java.util.regex.Pattern.compile("\\s*:?\\s*\"?\\s*<(!doctype|html|head|body)\\b",
                    java.util.regex.Pattern.CASE_INSENSITIVE);

    // Spring's HTTP errors quote the whole response body: `404 Not Found: "<!DOCTYPE html>..."`. A
    // web server's error page is kilobytes of markup and says nothing the status did not, and it
    // reached a failed web page's row in the source dialog as a tooltip taller than the window
    // (maintainer's feedback, 2026-09-30). The status before it is kept; an HTML page that is the
    // whole message is left alone, since then there is nothing else to say.
    static String withoutHtmlBody(String message) {
        java.util.regex.Matcher m = HTML_BODY.matcher(message);
        if (!m.find() || m.start() == 0) return message;
        return message.substring(0, m.start()).trim();
    }

    private static final java.util.regex.Pattern BLOCK_TIMEOUT =
            java.util.regex.Pattern.compile("Timeout on blocking read for (\\d+) NANOSECONDS");

    // Reactor's Mono.block(Duration) words its timeout in nanoseconds: "Timeout on blocking read
    // for 600000000000 NANOSECONDS" was the whole of what a user was told when a slow model server
    // took more than ten minutes over one chat step (feedback, 2026-09-29).
    static String blockTimeout(String message) {
        java.util.regex.Matcher m = BLOCK_TIMEOUT.matcher(message);
        if (!m.find()) return message;
        long seconds;
        try {
            seconds = Long.parseLong(m.group(1)) / 1_000_000_000L;
        } catch (NumberFormatException e) {
            return message;
        }
        String wait = seconds >= 120 && seconds % 60 == 0 ? (seconds / 60) + " minutes"
                : seconds + (seconds == 1 ? " second" : " seconds");
        return "No complete answer arrived within " + wait
                + ", so this was stopped. The server may be overloaded or unreachable - try again, "
                + "or pick another model.";
    }

    private static final int MAX_BODY_CHARS = 500;
    private static final java.util.regex.Pattern JSON_REASON = java.util.regex.Pattern.compile(
            "\"(?:error|message|detail)\"\\s*:\\s*\"((?:[^\"\\\\]|\\\\.)*)\"");

    /**
     * What an HTTP error's response body says, or null: its {@code error}, {@code message} or
     * {@code detail} string when it is JSON (Ollama answers {"error":"..."}, OpenAI-style servers
     * nest it as {"error":{"message":"..."}}), else the text itself, bounded. An HTML page is no
     * reason. Read by DUCK TYPING - any exception with a public {@code getResponseBodyAsString()},
     * which Spring's client and server exceptions both have - so this module needs no Spring Web.
     */
    static String bodyReason(Throwable t) {
        String body;
        try {
            java.lang.reflect.Method m = t.getClass().getMethod("getResponseBodyAsString");
            if (m.getReturnType() != String.class) return null;
            body = (String) m.invoke(t);
        } catch (ReflectiveOperationException | RuntimeException e) {
            return null;
        }
        if (body == null || body.isBlank()) return null;
        String text = body.trim();
        if (text.startsWith("<")) return null;
        java.util.regex.Matcher m = JSON_REASON.matcher(text);
        if (m.find()) {
            text = m.group(1).replace("\\\"", "\"").replace("\\n", " ").replace("\\\\", "\\").trim();
        }
        if (text.isEmpty()) return null;
        return text.length() > MAX_BODY_CHARS ? text.substring(0, MAX_BODY_CHARS) + "..." : text;
    }

    /**
     * A plain sentence for a model server's refusal a user can do something about, or null. Ollama
     * words a model it cannot run the request on in two ways: a chat model without tool support
     * ("... does not support tools") - and every Proxyma conversation offers tools - and an
     * embedding model picked as a chat model ("... does not support chat"). Listing models works in
     * both cases, so Test says nothing is wrong while every chat answers 400.
     */
    /** What a failed model call says when the provider's account has no credit or quota left. */
    public static final String NO_CREDIT = notice("The AI provider refused the request: the account has no credit left. "
            + "Add credit with the provider, then try again.");

    // A provider refusing the ACCOUNT for its balance: Anthropic's "credit balance is too low", OpenAI's insufficient_quota,
    // and OpenRouter's 402 "This request requires more credits, or fewer max_tokens" - which reaches here only once
    // OpenRouterCreditCeiling has found the balance covers fewer than its floor of output tokens, so it is spent too. A
    // Vietnamese reader's failed run said "402 Payment Required from POST https://openrouter.ai/..." in English (the UI
    // review, 2026-12-06).
    static boolean noCredit(String said) {
        String m = said.toLowerCase(java.util.Locale.ROOT);
        return m.contains("credit balance is too low") || m.contains("insufficient_quota")
                || m.contains("exceeded your current quota") || m.contains("requires more credits");
    }

    /** What an item says when it could not be indexed because ChromaDB, the search index, is not running. */
    public static final String INDEX_NOT_RUNNING = notice("The search index is not running; restart Proxyma to start the search index.");

    /** What an item says when it could not be written to the search index, with the reason after. */
    public static String indexWriteFailed(String reason) {
        return notice("Could not add this item to the search index: " + reason);
    }

    // What ChromaStoreService threw before 2026-12-06: the operation and the collection's id, then the cause.
    private static final java.util.regex.Pattern OLD_INDEX_WRITE =
            java.util.regex.Pattern.compile("^ChromaDB upsert failed for collection [0-9A-Za-z_-]+(?:: )?");

    /**
     * A failure STORED before its sentence existed - a run's note, a source item's reason - said as it would be now, or
     * the text as it was. Applied where such a text is read for a person; what is written now already reads this way.
     * Only shapes this class knows: a spent credit, and the search index's two older messages ("ChromaDB upsert failed
     * for collection 357cbd...: ChromaApi must not be null" - an id and a library's internal check, in English).
     */
    public static String reword(String stored) {
        if (stored == null || stored.isBlank()) return stored;
        if (noCredit(stored)) return NO_CREDIT;
        if (stored.contains("ChromaApi must not be null")) return INDEX_NOT_RUNNING;
        java.util.regex.Matcher old = OLD_INDEX_WRITE.matcher(stored);
        if (old.lookingAt() && old.end() < stored.length()) return indexWriteFailed(stored.substring(old.end()));
        return stored;
    }

    // A sentence the page translates (tools/i18n/server-messages.mjs reads notice("...")).
    private static String notice(String sentence) {
        return sentence;
    }

    static String providerLead(String said) {
        if (said.contains("does not support tools")) {
            return "This model cannot use tools, and every Proxyma conversation offers them. Pick a model "
                    + "that can - in Ollama, one whose 'ollama show' lists tools under Capabilities, such as "
                    + "qwen3 or llama3.1.";
        }
        if (said.contains("does not support chat")) {
            return "This is an embedding model, not a chat model. Pick a chat model for the agent.";
        }
        return null;
    }

    /**
     * A plain sentence for the network faults a user can do something about, or null. Matched by
     * CLASS NAME for the ones from libraries this module does not depend on (Netty's proxy
     * handler), so the check costs no dependency.
     */
    static String networkLead(Throwable err) {
        Set<Throwable> seen = Collections.newSetFromMap(new IdentityHashMap<>());
        String lead = null;
        for (Throwable t = err; t != null && seen.add(t); t = t.getCause()) {
            String name = t.getClass().getSimpleName();
            String message = t.getMessage() == null ? "" : t.getMessage();
            if (name.equals("ProxyConnectException")) {
                return "Could not connect through the proxy. Check that it is running, or change it in Settings > Network.";
            }
            // A NIO client (Reactor Netty, the JDK's HttpClient) reports a name it could not resolve
            // as UnresolvedAddressException, which has no message: a streamed chat turn to a host
            // the local DNS does not know said "WebClientRequestException" and nothing else (0.36.0
            // feedback, a gateway reachable only through a proxy and sent direct by No proxy).
            if (t instanceof java.net.UnknownHostException
                    || t instanceof java.nio.channels.UnresolvedAddressException) {
                lead = "The server's name could not be resolved. Check the address and your network.";
            } else if (t instanceof javax.net.ssl.SSLException && lead == null) {
                lead = "The secure connection was cut off - often by a proxy or firewall. "
                        + "Check the proxy in Settings > Network.";
            } else if (t instanceof java.net.ConnectException && lead == null) {
                lead = "The server refused the connection or could not be reached.";
            } else if (message.contains("Request cancelled") && lead == null) {
                lead = "The server did not answer in time.";
            }
        }
        return lead;
    }

    // describe(), with a caller-supplied stand-in for the case where the exception explains
    // nothing. Tool results use this: "Delegation failed" reads better in a tool result than
    // "IllegalStateException", and the tool knows what it was trying to do.
    public static String describe(Throwable err, String fallback) {
        if (err == null) return fallback;
        String detail = describe(err);
        return detail.equals(err.getClass().getSimpleName()) ? fallback : detail;
    }
}
