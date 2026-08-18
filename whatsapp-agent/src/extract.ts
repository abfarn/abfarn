import type { ChatKind } from "./types.ts";

const PHONE_RE = /^\d{7,15}$/;

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function jidLocalPart(jid: string): string {
  return jid.split("@")[0] ?? "";
}

export function normalizePhone(value: string): string {
  const local = jidLocalPart(value);
  const digits = digitsOnly(local.includes(":") ? local.split(":")[0] ?? local : local);
  return digits;
}

export function chatKindFromJid(jid: string): ChatKind {
  if (jid.endsWith("@g.us")) return "group";
  if (jid.endsWith("@s.whatsapp.net") || jid.endsWith("@lid") || jid.endsWith("@c.us")) {
    return "dm";
  }
  return "other";
}

export function isPhoneOrJidMatch(candidate: string, allowed: string[]): boolean {
  const needlePhone = normalizePhone(candidate);
  const needleLower = candidate.toLowerCase();
  return allowed.some((entry) => {
    const entryLower = entry.toLowerCase();
    if (entryLower === needleLower) return true;
    const entryPhone = normalizePhone(entry);
    return Boolean(entryPhone) && entryPhone === needlePhone;
  });
}

export function looksLikePhone(value: string): boolean {
  return PHONE_RE.test(normalizePhone(value));
}

export function extractTextFromContent(content: unknown): string {
  if (!content || typeof content !== "object") return "";
  const msg = content as Record<string, unknown>;

  const nested =
    asObject(msg.ephemeralMessage)?.message ??
    asObject(msg.viewOnceMessage)?.message ??
    asObject(msg.viewOnceMessageV2)?.message ??
    asObject(msg.documentWithCaptionMessage)?.message ??
    asObject(msg.editedMessage)?.message;

  if (nested) return extractTextFromContent(nested);

  if (typeof msg.conversation === "string") return msg.conversation.trim();

  const extended = asObject(msg.extendedTextMessage);
  if (typeof extended?.text === "string") return extended.text.trim();

  const image = asObject(msg.imageMessage);
  if (typeof image?.caption === "string") return image.caption.trim();

  const video = asObject(msg.videoMessage);
  if (typeof video?.caption === "string") return video.caption.trim();

  const document = asObject(msg.documentMessage);
  if (typeof document?.caption === "string") return document.caption.trim();

  const buttons = asObject(msg.buttonsResponseMessage);
  if (typeof buttons?.selectedDisplayText === "string") return buttons.selectedDisplayText.trim();

  const template = asObject(msg.templateButtonReplyMessage);
  if (typeof template?.selectedDisplayText === "string") return template.selectedDisplayText.trim();

  const list = asObject(msg.listResponseMessage);
  const listTitle = asObject(list?.singleSelectReply)?.selectedRowId;
  if (typeof list?.title === "string") return list.title.trim();
  if (typeof listTitle === "string") return listTitle.trim();

  return "";
}

export function extractQuotedText(content: unknown): string | undefined {
  const context = contextInfo(content);
  const quoted = context?.quotedMessage;
  if (!quoted) return undefined;
  const text = extractTextFromContent(quoted);
  return text || undefined;
}

export function extractMentionedJids(content: unknown): string[] {
  const context = contextInfo(content);
  const mentioned = context?.mentionedJid;
  return Array.isArray(mentioned) ? mentioned.filter((jid): jid is string => typeof jid === "string") : [];
}

export function isBotMentioned(options: {
  text: string;
  mentionedJids: string[];
  botJids: string[];
  patterns: string[];
}): boolean {
  const { text, mentionedJids, botJids, patterns } = options;
  const botPhones = new Set(botJids.map(normalizePhone).filter(Boolean));
  const botLower = new Set(botJids.map((jid) => jid.toLowerCase()));

  if (
    mentionedJids.some((jid) => botLower.has(jid.toLowerCase()) || botPhones.has(normalizePhone(jid)))
  ) {
    return true;
  }

  const lowered = text.toLowerCase();
  return patterns.some((pattern) => pattern && lowered.includes(pattern.toLowerCase()));
}

export function parseCommand(text: string): "reset" | "help" | null {
  const normalized = text.trim().toLowerCase();
  if (normalized === "/reset" || normalized === "!reset") return "reset";
  if (normalized === "/help" || normalized === "!help") return "help";
  return null;
}

function asObject(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : undefined;
}

function contextInfo(content: unknown): Record<string, unknown> | undefined {
  if (!content || typeof content !== "object") return undefined;
  const msg = content as Record<string, unknown>;
  const nested =
    asObject(msg.ephemeralMessage)?.message ??
    asObject(msg.viewOnceMessage)?.message ??
    asObject(msg.viewOnceMessageV2)?.message ??
    asObject(msg.documentWithCaptionMessage)?.message;
  if (nested) return contextInfo(nested);

  return (
    asObject(asObject(msg.extendedTextMessage)?.contextInfo) ??
    asObject(asObject(msg.imageMessage)?.contextInfo) ??
    asObject(asObject(msg.videoMessage)?.contextInfo) ??
    asObject(asObject(msg.conversation)?.contextInfo)
  );
}
