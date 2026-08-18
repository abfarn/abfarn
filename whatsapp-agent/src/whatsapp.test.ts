import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { toIncomingMessage } from "./whatsapp.ts";

describe("toIncomingMessage", () => {
  it("maps a group mention into IncomingMessage", () => {
    const incoming = toIncomingMessage(
      {
        key: {
          remoteJid: "12036301@g.us",
          participant: "6591111111@s.whatsapp.net",
          id: "ABC",
          fromMe: false,
        },
        message: {
          extendedTextMessage: {
            text: "@bot summarize this",
            contextInfo: {
              mentionedJid: ["6590000000@s.whatsapp.net"],
              quotedMessage: { conversation: "long thread" },
            },
          },
        },
        messageTimestamp: 1700000000,
        pushName: "Abraham",
      },
      ["6590000000:11@s.whatsapp.net"],
      ["bot"],
    );

    assert.equal(incoming?.kind, "group");
    assert.equal(incoming?.text, "@bot summarize this");
    assert.equal(incoming?.quotedText, "long thread");
    assert.equal(incoming?.mentionsBot, true);
    assert.equal(incoming?.pushName, "Abraham");
  });

  it("ignores status broadcasts and protocol messages", () => {
    assert.equal(
      toIncomingMessage(
        {
          key: { remoteJid: "status@broadcast", id: "1", fromMe: false },
          message: { conversation: "story" },
        },
        [],
        [],
      ),
      null,
    );
    assert.equal(
      toIncomingMessage(
        {
          key: { remoteJid: "6591111111@s.whatsapp.net", id: "1", fromMe: false },
          message: { protocolMessage: { type: 0 } },
        },
        [],
        [],
      ),
      null,
    );
  });
});
