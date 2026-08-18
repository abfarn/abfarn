import { Boom } from "@hapi/boom";
import makeWASocket, {
  Browsers,
  DisconnectReason,
  fetchLatestBaileysVersion,
  isJidBroadcast,
  isJidStatusBroadcast,
  useMultiFileAuthState,
  type WAMessage,
  type WASocket,
} from "@whiskeysockets/baileys";
import { mkdir } from "node:fs/promises";
import pino, { type Logger } from "pino";
import qrcode from "qrcode-terminal";
import type { WhatsAppAgent } from "./agent.ts";
import {
  chatKindFromJid,
  extractMentionedJids,
  extractQuotedText,
  extractTextFromContent,
  isBotMentioned,
} from "./extract.ts";
import type { AgentConfig, IncomingMessage } from "./types.ts";

export async function startWhatsApp(options: {
  config: AgentConfig;
  agent: WhatsAppAgent;
  logger: Logger;
}): Promise<void> {
  const { config, agent, logger } = options;
  await mkdir(config.authDir, { recursive: true });

  const inflight = new Set<string>();

  const connect = async (): Promise<void> => {
    const { state, saveCreds } = await useMultiFileAuthState(config.authDir);
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
      version,
      auth: state,
      logger: pino({ level: "silent" }),
      browser: Browsers.ubuntu(config.botName),
      markOnlineOnConnect: false,
      syncFullHistory: false,
    });

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        if (config.authMethod === "pairing") {
          if (!sock.authState.creds.registered) {
            const code = await sock.requestPairingCode(config.botPhone);
            logger.info({ code }, "Enter this pairing code in WhatsApp → Linked Devices → Link with phone number");
          }
        } else {
          logger.info("Scan this QR code in WhatsApp → Linked Devices → Link a device");
          qrcode.generate(qr, { small: true });
        }
      }

      if (connection === "open") {
        logger.info({ user: sock.user }, "WhatsApp connected");
      }

      if (connection === "close") {
        const status = (lastDisconnect?.error as Boom | undefined)?.output?.statusCode;
        const loggedOut = status === DisconnectReason.loggedOut;
        logger.warn({ status, loggedOut }, "WhatsApp connection closed");
        if (loggedOut) {
          logger.error(`Logged out. Delete ${config.authDir} and pair again.`);
          return;
        }
        await connect();
      }
    });

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify") return;
      for (const raw of messages) {
        try {
          await handleMessage(sock, raw);
        } catch (error) {
          logger.error({ err: error }, "Failed to handle message");
        }
      }
    });
  };

  const handleMessage = async (sock: WASocket, raw: WAMessage): Promise<void> => {
    const botJids = [sock.user?.id, (sock.user as { lid?: string } | undefined)?.lid].filter(
      (jid): jid is string => Boolean(jid),
    );
    const incoming = toIncomingMessage(raw, botJids, config.mentionPatterns);
    if (!incoming) return;

    if (inflight.has(incoming.chatId)) {
      logger.debug({ chatId: incoming.chatId }, "Skipping message; already answering this chat");
      return;
    }

    inflight.add(incoming.chatId);
    try {
      const reply = await agent.reply(incoming);
      if (!reply) return;

      await sock.sendPresenceUpdate("composing", incoming.chatId);
      await sock.sendMessage(incoming.chatId, { text: reply.text });
      await sock.sendPresenceUpdate("paused", incoming.chatId);
      logger.info({ chatId: incoming.chatId, reason: reply.reason }, "Replied");
    } finally {
      inflight.delete(incoming.chatId);
    }
  };

  await connect();
}

export function toIncomingMessage(
  raw: Pick<WAMessage, "key" | "message" | "messageTimestamp" | "pushName">,
  botJids: string[],
  mentionPatterns: string[],
): IncomingMessage | null {
  const chatId = raw.key.remoteJid;
  if (!chatId) return null;
  if (isJidBroadcast(chatId) || isJidStatusBroadcast(chatId)) return null;
  if (!raw.message || raw.message.protocolMessage || raw.message.senderKeyDistributionMessage) {
    return null;
  }

  const text = extractTextFromContent(raw.message);
  const mentionedJids = extractMentionedJids(raw.message);
  const kind = chatKindFromJid(chatId);
  const senderId = kind === "group" ? raw.key.participant || "" : chatId;

  return {
    id: raw.key.id ?? "",
    chatId,
    senderId,
    kind,
    text,
    quotedText: extractQuotedText(raw.message),
    mentionedJids,
    mentionsBot: isBotMentioned({ text, mentionedJids, botJids, patterns: mentionPatterns }),
    fromMe: Boolean(raw.key.fromMe),
    timestamp: Number(raw.messageTimestamp ?? Date.now()),
    pushName: raw.pushName ?? undefined,
  };
}
