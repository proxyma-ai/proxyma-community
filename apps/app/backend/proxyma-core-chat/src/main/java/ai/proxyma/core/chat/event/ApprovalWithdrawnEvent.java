package ai.proxyma.core.chat.event;

/**
 * A write waiting in the approvals inbox, or approved and held, taken out without being made - answered or deleted at the
 * service meanwhile, its card not whole, for another channel, withdrawn by its agent - with why. Apart from
 * ApprovalDecidedEvent, which is a person's or a rule's decision and what the listeners of that one learn from; a
 * withdrawal decides nothing (2026-12-19, the maintainer: "ensure all other activities are logged" - a channel's Logs
 * section writes it down, CommentQueue.onWithdrawn).
 */
public record ApprovalWithdrawnEvent(String requestId, String rootConversationId, String toolName, String arguments,
                                     String reason) {}
