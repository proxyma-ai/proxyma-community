package ai.proxyma.core.chat.service;

import ai.proxyma.contracts.license.LicenseTier;
import ai.proxyma.core.chat.module.AgentProfile;
import ai.proxyma.core.chat.module.ChatModule;
import ai.proxyma.core.chat.repository.ChatMessageRepository;
import ai.proxyma.core.chat.repository.ConversationRepository;
import ai.proxyma.core.chat.repository.ConversationShareRepository;
import ai.proxyma.core.chat.repository.FeedbackRepository;
import ai.proxyma.core.chat.repository.JpaChatMemoryRepository;
import ai.proxyma.core.graph.service.KnowledgeGraphService;
import ai.proxyma.core.guardrail.GuardrailService;
import ai.proxyma.core.license.FeatureGateService;
import ai.proxyma.core.provider.gateway.LlmGateway;
import ai.proxyma.core.search.domain.SearchContext;
import ai.proxyma.core.settings.config.ProductIdentity;
import ai.proxyma.core.settings.pricing.ModelPricingService;
import ai.proxyma.core.settings.service.McpGuardService;
import ai.proxyma.core.settings.service.SettingsService;
import ai.proxyma.core.settings.usage.ChatSpendService;
import ai.proxyma.core.settings.usage.GlobalQuotaGate;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.ai.chat.messages.AssistantMessage.ToolCall;
import org.springframework.ai.tool.ToolCallback;
import org.springframework.ai.tool.ToolCallbackProvider;
import org.springframework.ai.tool.definition.ToolDefinition;
import org.springframework.context.ApplicationEventPublisher;

import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * A FILE ATTACHED TO A CONVERSATION KEPT TO ITS AGENT'S OWN TOOL SETS IS READ THERE - a YouTube channel's chat, whose
 * assistant is given no set at all (ChatModule.ownToolSetsOnly, takesFiles). convertDocument, which every attached file
 * is read with, is in the Documents and Office groups, so the assistant was neither offered it nor let to call it. It is
 * lent that one tool, only in the person's own conversation, only once something is attached, and over that
 * conversation's folder alone - through the gate, the chat's refusals and the attachment store that ship.
 */
class OwnAttachmentsTest {

    private static final String MINE = "conv-mine";
    private static final String RUN = "conv-run";
    private static final String OTHER = "conv-other";
    private static final String USER = "u-1";

    /** Two conversations of one assistant given no tool set: the person's own, and one the engine runs. */
    private static final class ChannelModule implements ChatModule {
        boolean fails;

        private static boolean channels(String id) { return MINE.equals(id) || RUN.equals(id); }
        @Override public List<Object> toolObjects() { return List.of(); }
        @Override public Map<String, Set<String>> skillToolGroups() { return Map.of(); }
        @Override public Set<String> ownToolNames() { return Set.of(); }
        @Override public boolean offersToolsIn(String conversationId, String userId) { return false; }
        @Override public Optional<String> systemContext(String conversationId, String userId) { return Optional.empty(); }
        @Override public boolean licensed() { return true; }
        @Override public Optional<AgentProfile> profileFor(String conversationId, String userId) {
            return channels(conversationId)
                    ? Optional.of(new AgentProfile(null, null, null, null, null, null, null, false, Set.of())) : Optional.empty();
        }
        @Override public boolean ownToolSetsOnly(String conversationId) { return channels(conversationId); }
        @Override public boolean takesFiles(String conversationId, String userId) {
            if (fails) throw new IllegalStateException("database is down");
            return MINE.equals(conversationId);
        }
    }

    private final List<String> ran = new ArrayList<>();
    private final ChannelModule module = new ChannelModule();
    private SmartChatMemory memory;
    private ToolSkillGating gating;
    private ChatService chat;
    private List<ToolCallback> tools;
    private Path mine;
    private Path other;

    private ToolCallback tool(String name) {
        return new ToolCallback() {
            @Override public ToolDefinition getToolDefinition() {
                return ToolDefinition.builder().name(name).description(name)
                        .inputSchema("{\"type\":\"object\",\"properties\":{\"filePath\":{\"type\":\"string\"}}}").build();
            }
            @Override public String call(String input) {
                ran.add(name + " " + input);
                return "{\"success\":true}";
            }
        };
    }

    @BeforeEach
    void setUp(@TempDir Path dir) throws Exception {
        memory = new SmartChatMemory(mock(JpaChatMemoryRepository.class), mock(ConversationRepository.class),
                mock(ChatMessageRepository.class), mock(LlmGateway.class), mock(SettingsService.class),
                mock(ModelPricingService.class), mock(ChatSpendService.class), mock(ApplicationEventPublisher.class),
                mock(ChatEventSink.class), dir.toString(), new ObjectMapper(), true);
        other = attach(OTHER, USER, "salaries.pdf");

        FeatureGateService gate = new FeatureGateService();
        gate.refresh(LicenseTier.ENTERPRISE);
        LicenseToolScope license = new LicenseToolScope(gate);
        license.setModules(List.of(module));
        ChatSkillService skills = mock(ChatSkillService.class);
        when(skills.toolsForSkillName(org.mockito.ArgumentMatchers.anyString())).thenReturn(Optional.empty());
        gating = new ToolSkillGating(skills, mock(KnowledgeGraphService.class), license, List.of(module));

        tools = List.of(tool("read"), tool("grep"), tool("convertDocument"), tool("runPython"), tool("webFetch"));
        ToolCallbackProvider provider = mock(ToolCallbackProvider.class);
        when(provider.getToolCallbacks()).thenReturn(tools.toArray(ToolCallback[]::new));
        ProductIdentity identity = mock(ProductIdentity.class);
        when(identity.getProductName()).thenReturn("Proxyma");
        chat = new ChatService(mock(LlmGateway.class), mock(SettingsService.class), mock(GlobalQuotaGate.class),
                mock(McpGuardService.class), memory, mock(ApplicationEventPublisher.class), identity,
                mock(ConversationUsageRecorder.class), provider, skills, gating, mock(SystemPromptService.class),
                mock(FeedbackRepository.class), mock(ConversationShareRepository.class), mock(ChatEventSink.class),
                mock(ConversationTitleService.class), mock(ModelPricingService.class), mock(WorkflowRunService.class),
                mock(WorkflowService.class), mock(WorkflowRunner.class), mock(GuardrailService.class));
        chat.setChatModules(List.of(module));
        SearchContext.setUserId(USER);
    }

    @AfterEach
    void tearDown() {
        SearchContext.clear();
    }

    private Path attach(String conversation, String user, String name) throws Exception {
        return Path.of(memory.saveAttachment(conversation, user, name, "words".getBytes(StandardCharsets.UTF_8)).absolutePath());
    }

    /** What the next model call in a conversation is offered, as ChatService builds it - nothing unlocked. */
    private List<String> offered(String conversation) {
        List<ToolCallback> core = tools.stream().filter(t -> Set.of("read", "grep").contains(t.getToolDefinition().name())).toList();
        return chat.withAttachmentReader(conversation, gating.resolveAdvertised(tools, core, Set.of(), conversation, USER))
                .stream().map(t -> t.getToolDefinition().name()).toList();
    }

    private String call(String conversation, String tool, Path file) {
        String path = file.toString().replace("\\", "/");
        return chat.callTools(conversation, List.of(new ToolCall("t-" + ran.size(), "function", tool,
                "{\"filePath\":\"" + path + "\"}")), new AtomicBoolean()).getResponses().get(0).responseData();
    }

    @Test
    @DisplayName("the assistant reads a file attached to its own conversation, and is offered the reader only once there is one")
    void readsItsOwn() throws Exception {
        assertThat(offered(MINE)).as("nothing attached: the turn carries no more than it did").containsExactly("read", "grep");
        assertThat(call(MINE, "convertDocument", other)).contains("not given to this agent");

        mine = attach(MINE, USER, "prices.pdf");
        assertThat(chat.picksFor(MINE, USER, List.of("Jira"), List.of("PRX Jira"), List.of(mine.toString())))
                .as("the file, and nothing else the message named")
                .isEqualTo(new ChatService.Picks(List.of(), List.of(), List.of(mine.toString()), false));
        assertThat(offered(MINE)).containsExactly("read", "grep", "convertDocument");
        assertThat(call(MINE, "convertDocument", mine)).contains("\"success\":true");
        assertThat(ran).singleElement().asString().startsWith("convertDocument").contains("prices.pdf");
    }

    @Test
    @DisplayName("never another conversation's file, with any file tool - nor one outside, nor by a path that climbs out")
    void notAnotherConversations() throws Exception {
        mine = attach(MINE, USER, "prices.pdf");
        Path climbing = mine.getParent().resolve("../../" + OTHER + "/attachments/salaries.pdf");
        for (String tool : List.of("convertDocument", "read", "grep")) {
            for (Path p : List.of(other, climbing, Path.of(System.getProperty("user.home"), "notes.txt"))) {
                assertThat(call(MINE, tool, p)).as("%s %s", tool, p).contains("not part of this conversation");
            }
        }
        assertThat(ran).isEmpty();
        // Its own saved results are still read back, and the main chat reads as it did.
        assertThat(call(MINE, "read", mine.getParent().resolveSibling("tool_1.json"))).contains("\"success\":true");
        assertThat(call("conv-ordinary", "read", other)).contains("\"success\":true");
    }

    @Test
    @DisplayName("a conversation the engine runs is offered nothing new, file or no file, and is refused at the call")
    void nothingNewForARun() throws Exception {
        Path file = attach(RUN, USER, "prices.pdf");
        assertThat(offered(RUN)).containsExactly("read", "grep");
        assertThat(call(RUN, "convertDocument", file)).contains("not given to this agent");
        assertThat(chat.picksFor(RUN, USER, null, null, List.of(file.toString())).files()).isEmpty();
        assertThat(ran).isEmpty();
    }

    @Test
    @DisplayName("nothing but the reader comes with a file, and a module that cannot answer gives none")
    void onlyTheReader() throws Exception {
        mine = attach(MINE, USER, "prices.pdf");
        assertThat(offered(MINE)).doesNotContain("runPython", "webFetch");
        assertThat(call(MINE, "runPython", mine)).contains("not given to this agent");
        module.fails = true;
        assertThat(offered(MINE)).containsExactly("read", "grep");
        assertThat(call(MINE, "convertDocument", mine)).contains("not given to this agent");
        assertThat(ran).isEmpty();
    }
}
