import { chatKindFromJid, isPhoneOrJidMatch } from "./extract.ts";
import type { AccessPolicy, IncomingMessage } from "./types.ts";

export type PolicyConfig = {
  dmPolicy: AccessPolicy;
  dmAllowFrom: string[];
  groupPolicy: AccessPolicy;
  groupAllowFrom: string[];
  requireMention: boolean;
};

export type PolicyDecision = {
  allow: boolean;
  reason: string;
};

export function evaluatePolicy(message: IncomingMessage, policy: PolicyConfig): PolicyDecision {
  if (message.fromMe) return deny("from_me");
  if (!message.text) return deny("empty_text");

  if (message.kind === "other") return deny("unsupported_chat");

  if (message.kind === "dm") {
    return evaluateAccess(policy.dmPolicy, message.senderId || message.chatId, policy.dmAllowFrom, "dm");
  }

  const groupAccess = evaluateAccess(policy.groupPolicy, message.chatId, policy.groupAllowFrom, "group");
  if (!groupAccess.allow) return groupAccess;

  if (policy.requireMention && !message.mentionsBot) {
    return deny("mention_required");
  }

  return allow("group_ok");
}

function evaluateAccess(
  mode: AccessPolicy,
  identity: string,
  allowFrom: string[],
  kind: "dm" | "group",
): PolicyDecision {
  if (mode === "disabled") return deny(`${kind}_disabled`);
  if (mode === "open") return allow(`${kind}_open`);
  if (allowFrom.length === 0) return deny(`${kind}_allowlist_empty`);
  if (isPhoneOrJidMatch(identity, allowFrom)) return allow(`${kind}_allowlist`);
  return deny(`${kind}_not_allowlisted`);
}

export function inferKind(chatId: string) {
  return chatKindFromJid(chatId);
}

function allow(reason: string): PolicyDecision {
  return { allow: true, reason };
}

function deny(reason: string): PolicyDecision {
  return { allow: false, reason };
}
