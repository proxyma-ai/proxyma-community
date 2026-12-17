package ai.proxyma.core.chat.service;

import ai.proxyma.contracts.license.LicenseTier;
import ai.proxyma.core.chat.module.AgentProfile;
import ai.proxyma.core.chat.module.AgentProfiles;
import ai.proxyma.core.chat.module.ChatModule;
import ai.proxyma.core.chat.repository.ConversationShareRepository;
import ai.proxyma.core.chat.repository.FeedbackRepository;
import ai.proxyma.core.graph.service.KnowledgeGraphService;
import ai.proxyma.core.guardrail.GuardrailService;
import ai.proxyma.core.license.FeatureGateService;
import ai.proxyma.core.provider.gateway.LlmGateway;
import ai.proxyma.core.search.domain.SearchContext;
import ai.proxyma.core.settings.config.ProductIdentity;
import ai.proxyma.core.settings.pricing.ModelPricingService;
import ai.proxyma.core.settings.service.McpGuardService;
import ai.proxyma.core.settings.service.SettingsService;
import ai.proxyma.core.settings.usage.GlobalQuotaGate;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.messages.AssistantMessage.ToolCall;
import org.springframework.ai.chat.messages.ToolResponseMessage;
import org.springframework.ai.tool.ToolCallback;
import org.springframework.ai.tool.ToolCallbackProvider;
import org.springframework.ai.tool.definition.ToolDefinition;
import org.springframework.context.ApplicationEventPublisher;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * A conversation a product module holds for a saved agent runs on that agent's settings
 * (AgentProfile, Constellations): its model, its step limit, the tools it is not given, its sources
 * and its memory. What is pinned here is the half that lives in chat - that every field only
 * narrows or redirects, that a withheld tool is refused at the call as well as hidden, that a
 * workflow step keeps its own model, and that a module failing to answer costs the one call and
 * leaves an ordinary chat.
 */
class AgentProfileTest {

    private static final String AGENT_CONVERSATION = "conv-agent";

    /** A module holding one conversation for an agent, with whatever profile a test gives it. */
    private static final class AgentModule implements ChatModule {
        AgentProfile profile;
        boolean fails;
        boolean ownSetsOnly;
        boolean ownSetsFail;
        String askedFor;
        String pending;

        @Override public List<Object> toolObjects() { return List.of(); }
        @Override public Map<String, Set<String>> skillToolGroups() { return Map.of(); }
        @Override public Set<String> ownToolNames() { return Set.of(); }
        @Override public boolean offersToolsIn(String conversationId, String userId) { return false; }
        @Override public Optional<String> systemContext(String conversationId, String userId) { return Optional.empty(); }
        @Override public boolean licensed() { return true; }
        @Override public Optional<AgentProfile> profileFor(String conversationId, String userId) {
            askedFor = userId;
            if (fails) throw new IllegalStateException("database is down");
            return AGENT_CONVERSATION.equals(conversationId) ? Optional.ofNullable(profile) : Optional.empty();
        }
        @Override public boolean ownToolSetsOnly(String conversationId) {
            if (ownSetsFail) throw new IllegalStateException("database is down");
            return ownSetsOnly && AGENT_CONVERSATION.equals(conversationId);
        }
        @Override public boolean hasPendingInput(String conversationId) {
            return pending != null && AGENT_CONVERSATION.equals(conversationId);
        }
        @Override public Optional<String> takePendingInput(String conversationId) {
            String out = pending;
            pending = null;
            return Optional.ofNullable(out);
        }
    }

    private static AgentProfile withholding(String... tools) {
        return new AgentProfile(null, null, null, Set.of(tools), null, null);
    }

    private static ToolCallback tool(String name) {
        ToolDefinition definition = mock(ToolDefinition.class);
        when(definition.name()).thenReturn(name);
        ToolCallback callback = mock(ToolCallback.class);
        when(callback.getToolDefinition()).thenReturn(definition);
        when(callback.call(anyString())).thenReturn("{\"success\":true}");
        when(callback.call(anyString(), any())).thenReturn("{\"success\":true}");
        return callback;
    }

    private final AgentModule module = new AgentModule();

    @AfterEach
    void tearDown() {
        SearchContext.clear();
    }

    @Nested
    @DisplayName("the model a turn runs on")
    class Model {

        @Test
        @DisplayName("an ordinary chat runs on the chat role's pair")
        void ordinaryChat() {
            assertThat(TurnModel.of("p-chat", "big", null, null, null))
                    .isEqualTo(new TurnModel("p-chat", "big", false, false));
            assertThat(TurnModel.of("p-chat", "big", null, null, new AgentProfile(null, null, 8, null, null, null)))
                    .as("a profile with no model of its own changes nothing about the model")
                    .isEqualTo(new TurnModel("p-chat", "big", false, false));
        }

        @Test
        @DisplayName("an agent runs on its own model, on its provider or else the chat role's")
        void agentsOwnModel() {
            assertThat(TurnModel.of("p-chat", "big", null, null, new AgentProfile("p-cheap", "small", null, null, null, null)))
                    .isEqualTo(new TurnModel("p-cheap", "small", true, true));
            assertThat(TurnModel.of("p-chat", "big", null, null, new AgentProfile(null, "small", null, null, null, null)))
                    .isEqualTo(new TurnModel("p-chat", "small", true, true));
        }

        @Test
        @DisplayName("the page is told the agent's own model for its conversation, and nothing for an ordinary chat")
        void thePageNamesTheAgentsModel() {
            // A lead chat's "Waiting for ..." named the chat's model while its turns ran on the agent's.
            ChatService chat = new Tools().chatService();
            module.profile = new AgentProfile("p-cheap", "small", null, null, null, null);
            assertThat(chat.agentModelOf(AGENT_CONVERSATION, "user-1"))
                    .contains(new ChatService.ConversationModel("p-cheap", "small"));
            assertThat(module.askedFor).as("asked for the person reading it").isEqualTo("user-1");
            assertThat(chat.agentModelOf("conv-ordinary", "user-1")).isEmpty();

            module.profile = new AgentProfile(null, null, 8, null, null, null);
            assertThat(chat.agentModelOf(AGENT_CONVERSATION, "user-1")).as("no model of its own: the chat's").isEmpty();
            module.profile = new AgentProfile(null, "small", null, null, null, null);
            assertThat(chat.agentModelOf(AGENT_CONVERSATION, "user-1"))
                    .as("on the chat's provider").contains(new ChatService.ConversationModel(null, "small"));
            module.fails = true;
            assertThat(chat.agentModelOf(AGENT_CONVERSATION, "user-1")).as("a module that fails names nothing").isEmpty();
        }

        @Test
        @DisplayName("a workflow step keeps the model it picked, inside an agent's conversation too")
        void workflowFirst() {
            assertThat(TurnModel.of("p-chat", "big", "p-wf", "wf-model", new AgentProfile("p-cheap", "small", null, null, null, null)))
                    .isEqualTo(new TurnModel("p-wf", "wf-model", true, false));
        }
    }

    @Nested
    @DisplayName("tools")
    class Tools {

        private ToolSkillGating gating() {
            FeatureGateService gate = new FeatureGateService();
            gate.refresh(LicenseTier.ENTERPRISE);
            LicenseToolScope license = new LicenseToolScope(gate);
            license.setModules(List.of(module));
            ChatSkillService skills = mock(ChatSkillService.class);
            when(skills.toolsForSkillName(anyString())).thenReturn(Optional.empty());
            return new ToolSkillGating(skills, mock(KnowledgeGraphService.class), license, List.of(module));
        }

        private List<String> offered(String conversationId) {
            ToolSkillGating gating = gating();
            List<ToolCallback> all = List.of(tool("searchIndexedSources"), tool("recall"), tool("webFetch"));
            return gating.resolveAdvertised(all, all, Set.of(), conversationId, "u-1").stream()
                    .map(cb -> cb.getToolDefinition().name()).toList();
        }

        @Test
        @DisplayName("an agent's conversation is not offered the tools it withholds; any other conversation is")
        void withheldIsNotOffered() {
            module.profile = withholding("webFetch");
            assertThat(offered(AGENT_CONVERSATION)).containsExactlyInAnyOrder("searchIndexedSources", "recall");
            assertThat(module.askedFor).as("asked for the turn's user").isEqualTo("u-1");
            assertThat(offered("conv-ordinary")).containsExactlyInAnyOrder("searchIndexedSources", "recall", "webFetch");
        }

        @Test
        @DisplayName("a profile cannot add a tool: withholding one never offered changes nothing")
        void onlyNarrows() {
            module.profile = withholding("deleteEverything");
            assertThat(offered(AGENT_CONVERSATION)).containsExactlyInAnyOrder("searchIndexedSources", "recall", "webFetch");
        }

        @Test
        @DisplayName("a module that fails to answer leaves the conversation NOTHING for that call - never every tool")
        void aFailingModuleOffersNothing() {
            module.profile = withholding("webFetch");
            module.fails = true;
            assertThat(offered(AGENT_CONVERSATION)).isEmpty();
        }

        ChatService chatService(ToolCallback... callbacks) {
            ToolCallbackProvider tools = mock(ToolCallbackProvider.class);
            when(tools.getToolCallbacks()).thenReturn(callbacks);
            ProductIdentity identity = mock(ProductIdentity.class);
            when(identity.getProductName()).thenReturn("Proxyma");
            ChatService chat = new ChatService(mock(LlmGateway.class), mock(SettingsService.class),
                    mock(GlobalQuotaGate.class), mock(McpGuardService.class), mock(SmartChatMemory.class),
                    mock(ApplicationEventPublisher.class), identity,
                    mock(ConversationUsageRecorder.class), tools, mock(ChatSkillService.class),
                    mock(ToolSkillGating.class), mock(SystemPromptService.class), mock(FeedbackRepository.class),
                    mock(ConversationShareRepository.class), mock(ChatEventSink.class),
                    mock(ConversationTitleService.class), mock(ModelPricingService.class),
                    mock(WorkflowRunService.class), mock(WorkflowService.class),
                    mock(WorkflowRunner.class), mock(GuardrailService.class));
            chat.setChatModules(List.of(module));
            return chat;
        }

        @Test
        @DisplayName("a withheld tool the model names anyway is refused at the call, and never runs")
        void withheldIsRefusedAtTheCall() {
            module.profile = withholding("webFetch");
            ToolCallback webFetch = tool("webFetch");
            ToolCallback recall = tool("recall");
            ChatService chat = chatService(webFetch, recall);
            SearchContext.setUserId("u-1");

            ToolResponseMessage refused = chat.callTools(AGENT_CONVERSATION,
                    List.of(new ToolCall("t1", "function", "webFetch", "{\"url\":\"https://example.com\"}")),
                    new AtomicBoolean());
            assertThat(refused.getResponses().get(0).responseData()).contains("not given to this agent");
            verify(webFetch, never()).call(anyString());
            verify(webFetch, never()).call(anyString(), any());

            // The same tool in an ordinary conversation is not this rule's business.
            chat.callTools("conv-ordinary", List.of(new ToolCall("t2", "function", "webFetch", "{}")),
                    new AtomicBoolean());
            // And a tool the agent is given runs as ever.
            chat.callTools(AGENT_CONVERSATION, List.of(new ToolCall("t3", "function", "recall", "{}")),
                    new AtomicBoolean());
            assertThat(org.mockito.Mockito.mockingDetails(recall).getInvocations())
                    .anyMatch(i -> i.getMethod().getName().equals("call"));
        }
    }

    @Nested
    @DisplayName("skills an agent is not given")
    class Skills {

        @Test
        @DisplayName("reading a withheld skill is refused at the call, in any case; another skill is read as ever")
        void readSkillRefused() {
            module.profile = new AgentProfile(null, null, null, null, null, null, Set.of("Jira", "MCP: GitHub"));
            ToolCallback readSkill = tool("readSkill");
            ChatService chat = new Tools().chatService(readSkill);
            SearchContext.setUserId("u-1");

            ToolResponseMessage refused = chat.callTools(AGENT_CONVERSATION,
                    List.of(new ToolCall("t1", "function", "readSkill", "{\"skillName\":\" jira \"}")),
                    new AtomicBoolean());
            assertThat(refused.getResponses().get(0).responseData()).contains("is not given to this agent");
            verify(readSkill, never()).call(anyString());
            verify(readSkill, never()).call(anyString(), any());

            chat.callTools(AGENT_CONVERSATION,
                    List.of(new ToolCall("t2", "function", "readSkill", "{\"skillName\":\"Web\"}")),
                    new AtomicBoolean());
            assertThat(org.mockito.Mockito.mockingDetails(readSkill).getInvocations())
                    .anyMatch(i -> i.getMethod().getName().equals("call"));
        }

        @Test
        @DisplayName("a tool of a withheld group is refused at the call, though the model names it without reading the skill")
        void groupToolRefused() {
            module.profile = new AgentProfile(null, null, null, null, null, null, Set.of("Jira"));
            ToolCallback createJiraIssue = tool("createJiraIssue");
            ToolCallback recall = tool("recall");
            Tools tools = new Tools();
            ChatService chat = tools.chatService(createJiraIssue, recall);
            ToolSkillGating gating = (ToolSkillGating) org.springframework.test.util.ReflectionTestUtils
                    .getField(chat, "toolSkillGating");
            when(gating.skillsUnlocking("createJiraIssue")).thenReturn(Set.of("Jira"));
            SearchContext.setUserId("u-1");

            ToolResponseMessage refused = chat.callTools(AGENT_CONVERSATION,
                    List.of(new ToolCall("t1", "function", "createJiraIssue", "{\"summary\":\"x\"}")),
                    new AtomicBoolean());
            assertThat(refused.getResponses().get(0).responseData()).contains("not given to this agent");
            verify(createJiraIssue, never()).call(anyString());
            verify(createJiraIssue, never()).call(anyString(), any());

            chat.callTools(AGENT_CONVERSATION, List.of(new ToolCall("t2", "function", "recall", "{}")),
                    new AtomicBoolean());
            assertThat(org.mockito.Mockito.mockingDetails(recall).getInvocations())
                    .as("a core tool is not a group's").anyMatch(i -> i.getMethod().getName().equals("call"));
        }

        @Test
        @DisplayName("an MCP tool of a withheld server is refused by its name, without reaching the server")
        void mcpToolRefusedByName() {
            module.profile = new AgentProfile(null, null, null, null, null, null, Set.of("MCP: Prod DB"));
            ChatService chat = new Tools().chatService(tool("recall"));
            ai.proxyma.core.chat.external.ExternalToolSource external = mock(ai.proxyma.core.chat.external.ExternalToolSource.class);
            when(external.skillOf("u-1", "mcp_proddb_drop")).thenReturn(Optional.of("MCP: Prod DB"));
            ToolCallback drop = tool("mcp_proddb_drop");
            when(external.find("u-1", "mcp_proddb_drop")).thenReturn(Optional.of(drop));
            chat.setExternalTools(external);
            SearchContext.setUserId("u-1");

            ToolResponseMessage refused = chat.callTools(AGENT_CONVERSATION,
                    List.of(new ToolCall("t1", "function", "mcp_proddb_drop", "{}")), new AtomicBoolean());
            assertThat(refused.getResponses().get(0).responseData()).contains("not given to this agent");
            verify(drop, never()).call(anyString());
            verify(drop, never()).call(anyString(), any());
            verify(external, never()).toolsFor(anyString(), any());
        }

        @Test
        @DisplayName("a profile compares skill names without regard to case or spacing; none withheld allows all")
        void allowsSkill() {
            AgentProfile profile = new AgentProfile(null, null, null, null, null, null, Set.of("Office Files"));
            assertThat(profile.allowsSkill("office files ")).isFalse();
            assertThat(profile.allowsSkill("Web")).isTrue();
            assertThat(new AgentProfile(null, null, null, null, null, null).allowsSkill("Jira")).isTrue();
        }
    }

    @Nested
    @DisplayName("an agent given ONLY some tool sets (the allow-list)")
    class OnlyTheseSets {

        /** An agent given the YouTube set alone: every other group and MCP server is withheld, one connected later too. */
        private AgentProfile youtubeOnly() {
            return new AgentProfile(null, null, null, null, null, null, Set.of("Memory & Knowledge"), false, Set.of("YouTube"));
        }

        @Test
        @DisplayName("a tool set not named is not given, whenever it came to exist; a skill that is no tool set is not narrowed")
        void allowList() {
            AgentProfile p = youtubeOnly();
            assertThat(p.narrowsSkills()).isTrue();
            assertThat(p.allowsSkill(" youtube")).isTrue();
            assertThat(p.allowsSkill("Jira")).isFalse();
            assertThat(p.allowsSkill("MCP: Added Later")).as("a server connected after the agent was saved").isFalse();
            assertThat(p.allowsSkill("Reply style", false)).as("a person's own instructions").isTrue();
            assertThat(p.allowsSkill("Memory & Knowledge", false)).as("a denial holds for any skill").isFalse();
            AgentProfile none = new AgentProfile(null, null, null, null, null, null, null, false, Set.of());
            assertThat(none.allowsSkill("YouTube")).as("an empty allow-list gives no set").isFalse();
            assertThat(new AgentProfile(null, null, null, null, null, null, null).narrowsSkills()).isFalse();
        }

        private ChatService chat(ToolSkillGating[] gatingOut, ToolCallback... callbacks) {
            ChatService chat = new Tools().chatService(callbacks);
            ToolSkillGating gating = (ToolSkillGating) org.springframework.test.util.ReflectionTestUtils
                    .getField(chat, "toolSkillGating");
            when(gating.isToolGroup(anyString())).thenAnswer(i -> Set.of("jira", "youtube")
                    .contains(((String) i.getArgument(0)).strip().toLowerCase(java.util.Locale.ROOT)));
            gatingOut[0] = gating;
            return chat;
        }

        @Test
        @DisplayName("reading a set it is not given is refused at the call - a group, a server connected since - and a plain skill is read")
        void readSkillOutsideTheList() {
            module.profile = youtubeOnly();
            ToolCallback readSkill = tool("readSkill");
            ToolSkillGating[] gating = new ToolSkillGating[1];
            ChatService chat = chat(gating, readSkill);
            ai.proxyma.core.chat.external.ExternalToolSource external = mock(ai.proxyma.core.chat.external.ExternalToolSource.class);
            when(external.owns(anyString())).thenAnswer(i -> ((String) i.getArgument(0)).startsWith("MCP: "));
            chat.setExternalTools(external);
            SearchContext.setUserId("u-1");

            for (String refused : List.of(" jira ", "MCP: Added Later")) {
                ToolResponseMessage answer = chat.callTools(AGENT_CONVERSATION, List.of(new ToolCall("t-" + refused, "function",
                        "readSkill", "{\"skillName\":\"" + refused + "\"}")), new AtomicBoolean());
                assertThat(answer.getResponses().get(0).responseData()).as(refused).contains("is not given to this agent");
            }
            verify(readSkill, never()).call(anyString());
            verify(readSkill, never()).call(anyString(), any());

            for (String read : List.of("YouTube", "Reply style")) {
                chat.callTools(AGENT_CONVERSATION, List.of(new ToolCall("t-" + read, "function", "readSkill",
                        "{\"skillName\":\"" + read + "\"}")), new AtomicBoolean());
            }
            assertThat(org.mockito.Mockito.mockingDetails(readSkill).getInvocations())
                    .filteredOn(i -> i.getMethod().getName().equals("call")).hasSize(2);
        }

        /**
         * A YOUTUBE CHANNEL'S ASSISTANT TAKES NOTHING FROM THE REST OF THE APP (2026-12-14): its page offers no skill,
         * source, server, file or workflow, and a request naming one all the same switches nothing on.
         */
        @Test
        @DisplayName("a conversation kept to its agent's own sets takes no other pick: no skill, server, source or workflow a request names")
        void picksKeptToItsOwnSets() {
            module.profile = youtubeOnly();
            ChatService chat = chat(new ToolSkillGating[1], tool("readSkill"));
            ai.proxyma.core.chat.external.ExternalToolSource external = mock(ai.proxyma.core.chat.external.ExternalToolSource.class);
            when(external.owns(anyString())).thenAnswer(i -> ((String) i.getArgument(0)).startsWith("MCP: "));
            chat.setExternalTools(external);
            List<String> skills = List.of("YouTube", "Jira", "MCP: GitHub", "Reply style", "Weekly workflow");
            List<String> mentions = List.of("PRX Jira", "Release readiness");
            List<String> files = List.of("C:/data/attachments/prices.pdf");

            assertThat(chat.picksFor(AGENT_CONVERSATION, "u-1", skills, mentions, files))
                    .as("a Constellations agent's picks are left to its profile, as before")
                    .isEqualTo(new ChatService.Picks(skills, mentions, files, true));
            module.ownSetsOnly = true;
            assertThat(chat.picksFor(AGENT_CONVERSATION, "u-1", skills, mentions, files))
                    .isEqualTo(new ChatService.Picks(List.of("YouTube"), List.of(), List.of(), false));
            assertThat(chat.picksFor(AGENT_CONVERSATION, "u-1", null, null, null)).isEqualTo(new ChatService.Picks(List.of(), List.of(), List.of(), false));
            ToolSkillGating gating = (ToolSkillGating) org.springframework.test.util.ReflectionTestUtils.getField(chat, "toolSkillGating");
            when(gating.skillsUnlocking("convertDocument")).thenReturn(Set.of("Documents & Files"));
            assertThat(chat.picksFor(AGENT_CONVERSATION, "u-1", null, null, files).files()).as("nothing it is given reads a file").isEmpty();
            when(gating.skillsUnlocking("convertDocument")).thenReturn(Set.of("Documents & Files", "YouTube"));
            assertThat(chat.picksFor(AGENT_CONVERSATION, "u-1", null, null, files).files()).as("one given a set that does").isEqualTo(files);
            assertThat(chat.picksFor("conv-ordinary", "u-1", skills, mentions, files)).as("the main chat")
                    .isEqualTo(new ChatService.Picks(skills, mentions, files, true));
            module.ownSetsFail = true;
            assertThat(chat.picksFor(AGENT_CONVERSATION, "u-1", skills, mentions, files).mentions()).as("not knowing, nothing is let in").isEmpty();
        }

        @Test
        @DisplayName("nor does its agent read a person's own skill it asks for by name, and a withheld server's instructions stay out of any agent's history")
        void ownSetsAtTheCall() {
            module.profile = youtubeOnly();
            module.ownSetsOnly = true;
            ToolCallback readSkill = tool("readSkill");
            ChatService chat = chat(new ToolSkillGating[1], readSkill);
            SearchContext.setUserId("u-1");
            ToolResponseMessage answer = chat.callTools(AGENT_CONVERSATION, List.of(new ToolCall("t-1", "function", "readSkill",
                    "{\"skillName\":\"Reply style\"}")), new AtomicBoolean());
            assertThat(answer.getResponses().get(0).responseData()).contains("is not given to this agent");
            verify(readSkill, never()).call(anyString());

            module.ownSetsOnly = false;
            ai.proxyma.core.chat.external.ExternalToolSource external = mock(ai.proxyma.core.chat.external.ExternalToolSource.class);
            when(external.owns(anyString())).thenReturn(true);
            chat.setExternalTools(external);
            chat.applyPickedMcpServers(AGENT_CONVERSATION, List.of("MCP: GitHub"), "u-1");
            verify(external, never()).readSkill(anyString(), any());
        }

        @Test
        @DisplayName("a tool of a group or a server outside the list is refused at the call; its own group's and a core tool run")
        void toolsOutsideTheList() {
            module.profile = youtubeOnly();
            ToolCallback createJiraIssue = tool("createJiraIssue");
            ToolCallback listComments = tool("listYouTubeComments");
            ToolCallback recall = tool("recall");
            ToolSkillGating[] gating = new ToolSkillGating[1];
            ChatService chat = chat(gating, createJiraIssue, listComments, recall);
            when(gating[0].skillsUnlocking("createJiraIssue")).thenReturn(Set.of("Jira"));
            when(gating[0].skillsUnlocking("listYouTubeComments")).thenReturn(Set.of("YouTube"));
            ai.proxyma.core.chat.external.ExternalToolSource external = mock(ai.proxyma.core.chat.external.ExternalToolSource.class);
            when(external.skillOf("u-1", "mcp_later_query")).thenReturn(Optional.of("MCP: Added Later"));
            ToolCallback mcp = tool("mcp_later_query");
            when(external.find("u-1", "mcp_later_query")).thenReturn(Optional.of(mcp));
            chat.setExternalTools(external);
            SearchContext.setUserId("u-1");

            for (String refused : List.of("createJiraIssue", "mcp_later_query")) {
                ToolResponseMessage answer = chat.callTools(AGENT_CONVERSATION,
                        List.of(new ToolCall("t-" + refused, "function", refused, "{}")), new AtomicBoolean());
                assertThat(answer.getResponses().get(0).responseData()).as(refused).contains("not given to this agent");
            }
            verify(createJiraIssue, never()).call(anyString(), any());
            verify(mcp, never()).call(anyString(), any());
            verify(createJiraIssue, never()).call(anyString());
            verify(mcp, never()).call(anyString());

            for (String runs : List.of("listYouTubeComments", "recall")) {
                chat.callTools(AGENT_CONVERSATION, List.of(new ToolCall("t-" + runs, "function", runs, "{}")), new AtomicBoolean());
            }
            assertThat(org.mockito.Mockito.mockingDetails(listComments).getInvocations())
                    .anyMatch(i -> i.getMethod().getName().equals("call"));
            assertThat(org.mockito.Mockito.mockingDetails(recall).getInvocations())
                    .anyMatch(i -> i.getMethod().getName().equals("call"));
        }

        @Test
        @DisplayName("a group's tools are not offered while it is outside the list, though a skill of the person's own lists them")
        void hiddenFromTheList() {
            module.profile = youtubeOnly();
            FeatureGateService gate = new FeatureGateService();
            gate.refresh(LicenseTier.ENTERPRISE);
            LicenseToolScope license = new LicenseToolScope(gate);
            license.setModules(List.of(module));
            ChatSkillService skills = mock(ChatSkillService.class);
            when(skills.toolsForSkillName(anyString())).thenReturn(Optional.empty());
            when(skills.toolsForSkillName("My Jira notes")).thenReturn(Optional.of(Set.of("createJiraIssue")));
            ToolSkillGating gating = new ToolSkillGating(skills, mock(KnowledgeGraphService.class), license, List.of(module));
            List<ToolCallback> core = List.of(tool("searchIndexedSources"));
            List<ToolCallback> all = List.of(core.get(0), tool("createJiraIssue"), tool("listYouTubeComments"));
            Set<String> unlocked = Set.of("My Jira notes", "YouTube");

            assertThat(gating.resolveAdvertised(all, core, unlocked, AGENT_CONVERSATION, "u-1"))
                    .extracting(cb -> cb.getToolDefinition().name())
                    .containsExactlyInAnyOrder("searchIndexedSources", "listYouTubeComments");
            assertThat(gating.resolveAdvertised(all, core, unlocked, "conv-ordinary", "u-1"))
                    .extracting(cb -> cb.getToolDefinition().name())
                    .containsExactlyInAnyOrder("searchIndexedSources", "createJiraIssue", "listYouTubeComments");
            assertThat(gating.isToolGroup(" youtube ")).isTrue();
            assertThat(gating.isToolGroup("My Jira notes")).isFalse();
        }

        @Test
        @DisplayName("the system prompt lists only the skills the agent may read; an ordinary conversation lists every one")
        void listedInThePrompt() {
            module.profile = youtubeOnly();
            ToolSkillGating[] gating = new ToolSkillGating[1];
            ChatService chat = chat(gating);
            ChatSkillService skills = (ChatSkillService) org.springframework.test.util.ReflectionTestUtils
                    .getField(chat, "chatSkillService");
            List<String> visible = List.of("Jira", "YouTube", "Reply style", "Memory & Knowledge");
            when(skills.formatForSystemPrompt(anyString())).thenReturn(String.join(",", visible));
            when(skills.formatForSystemPrompt(anyString(), any())).thenAnswer(i -> {
                java.util.function.Predicate<String> listed = i.getArgument(1);
                return String.join(",", visible.stream().filter(listed).toList());
            });
            SystemPromptService prompts = (SystemPromptService) org.springframework.test.util.ReflectionTestUtils
                    .getField(chat, "systemPromptService");
            when(prompts.read()).thenReturn(SystemPromptService.DEFAULT);
            GuardrailService guardrails = (GuardrailService) org.springframework.test.util.ReflectionTestUtils
                    .getField(chat, "guardrailService");
            when(guardrails.canaryLine()).thenReturn("");

            String agent = org.springframework.test.util.ReflectionTestUtils.invokeMethod(chat, "resolveSystemPrompt",
                    "Ana", "u-1", AGENT_CONVERSATION);
            assertThat(agent).contains("YouTube,Reply style").doesNotContain("Jira,YouTube").doesNotContain("Reply style,Memory");
            String ordinary = org.springframework.test.util.ReflectionTestUtils.invokeMethod(chat, "resolveSystemPrompt",
                    "Ana", "u-1", "conv-ordinary");
            assertThat(ordinary).contains("Jira,YouTube,Reply style,Memory & Knowledge");
        }
    }

    @Nested
    @DisplayName("a module's messages for a conversation")
    class PendingInput {

        @Test
        @DisplayName("a message a module holds is background work the page keeps following, until taken")
        void owed() {
            ChatService chat = new Tools().chatService();
            module.pending = "[From Researcher] done";
            assertThat(chat.hasBackgroundWork(AGENT_CONVERSATION)).isTrue();
            assertThat(chat.hasBackgroundWork("conv-ordinary")).isFalse();
            module.takePendingInput(AGENT_CONVERSATION);
            assertThat(chat.hasBackgroundWork(AGENT_CONVERSATION)).isFalse();
        }

        @Test
        @DisplayName("a module's message once taken is never lost: owed until a step has written it")
        void takenIsKept() {
            ChatService chat = new Tools().chatService();
            module.pending = "[Reply from Researcher] the release is blocked";

            org.springframework.ai.chat.messages.Message taken = org.springframework.test.util.ReflectionTestUtils
                    .invokeMethod(chat, "takeReports", AGENT_CONVERSATION);
            assertThat(taken).isNotNull();
            assertThat(((org.springframework.ai.chat.messages.UserMessage) taken).getText())
                    .contains("the release is blocked");
            @SuppressWarnings("unchecked")
            Map<String, org.springframework.ai.chat.messages.Message> owed =
                    (Map<String, org.springframework.ai.chat.messages.Message>) org.springframework.test.util
                            .ReflectionTestUtils.getField(chat, "openingsTaken");
            assertThat(owed).as("a turn stopped before its first step still writes it").containsEntry(AGENT_CONVERSATION, taken);
        }
    }

    @Nested
    @DisplayName("the profile itself")
    class Profile {

        @Test
        @DisplayName("null means as an ordinary chat, for every field")
        void nullIsOrdinary() {
            AgentProfile none = new AgentProfile(" ", "", null, null, null, " ");
            assertThat(none.providerId()).isNull();
            assertThat(none.model()).isNull();
            assertThat(none.memoryKey()).isNull();
            assertThat(none.ownModel()).isFalse();
            assertThat(none.allows("anything")).isTrue();
            assertThat(none.reads(UUID.randomUUID())).isTrue();
        }

        @Test
        @DisplayName("sources are the given ones and no other")
        void sourcesNarrow() {
            UUID given = UUID.randomUUID();
            AgentProfile profile = new AgentProfile(null, null, null, null, Set.of(given), null);
            assertThat(profile.reads(given)).isTrue();
            assertThat(profile.reads(UUID.randomUUID())).isFalse();
            assertThat(new AgentProfile(null, null, null, null, Set.of(), null).reads(given))
                    .as("an agent given no source reads none").isFalse();
        }

        @Test
        @DisplayName("the first module with a profile answers; no conversation, no profile")
        void lookup() {
            module.profile = withholding("webFetch");
            assertThat(AgentProfiles.of(List.of(new AgentModule(), module), AGENT_CONVERSATION, "u-1"))
                    .as("a module with nothing to say is passed over").contains(module.profile);
            assertThat(AgentProfiles.of(List.of(module), null, "u-1")).isEmpty();
            assertThat(AgentProfiles.of(List.of(), AGENT_CONVERSATION, "u-1")).isEmpty();
        }

        @Test
        @DisplayName("a module that fails to answer FAILS CLOSED: nothing at all, never the user's whole account")
        void failureIsLocked() {
            AgentModule failing = new AgentModule();
            failing.fails = true;
            module.profile = withholding("webFetch");
            AgentProfile p = AgentProfiles.of(List.of(failing, module), AGENT_CONVERSATION, "u-1").orElseThrow();
            assertThat(p.locked()).isTrue();
            assertThat(p.allows("searchIndexedSources")).isFalse();
            assertThat(p.allows("remember")).isFalse();
            assertThat(p.allowsSkill("Jira")).isFalse();
            assertThat(p.reads(UUID.randomUUID())).isFalse();
            assertThat(p.narrowedSources()).contains(Set.of());
            assertThat(p.memoryKey()).isNull();
        }
    }
}
