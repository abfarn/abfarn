import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  chatKindFromJid,
  extractQuotedText,
  extractTextFromContent,
  isBotMentioned,
  isPhoneOrJidMatch,
  parseCommand,
} from "./extract.ts";

describe("chatKindFromJid", () => {
  it("detects DMs and groups", () => {
    assert.equal(chatKindFromJid("6591111111@s.whatsapp.net"), "dm");
    assert.equal(chatKindFromJid("123@lid"), "dm");
    assert.equal(chatKindFromJid("12036301@g.us"), "group");
    assert.equal(chatKindFromJid("status@broadcast"), "other");
  });
});

describe("extractTextFromContent", () => {
  it("reads conversation, extended text, captions, and nested ephemeral messages", () => {
    assert.equal(extractTextFromContent({ conversation: " hi " }), "hi");
    assert.equal(extractTextFromContent({ extendedTextMessage: { text: "hello" } }), "hello");
    assert.equal(extractTextFromContent({ imageMessage: { caption: "pic" } }), "pic");
    assert.equal(
      extractTextFromContent({
        ephemeralMessage: { message: { conversation: "secret" } },
      }),
      "secret",
    );
  });

  it("reads quoted text from contextInfo", () => {
    const quoted = extractQuotedText({
      extendedTextMessage: {
        text: "reply",
        contextInfo: { quotedMessage: { conversation: "original" } },
      },
    });
    assert.equal(quoted, "original");
  });
});

describe("isBotMentioned", () => {
  it("matches mentioned JIDs and keyword patterns", () => {
    assert.equal(
      isBotMentioned({
        text: "hello",
        mentionedJids: ["6590000000@s.whatsapp.net"],
        botJids: ["6590000000:12@s.whatsapp.net"],
        patterns: ["bot"],
      }),
      true,
    );
    assert.equal(
      isBotMentioned({
        text: "hey bot please help",
        mentionedJids: [],
        botJids: ["6590000000@s.whatsapp.net"],
        patterns: ["bot"],
      }),
      true,
    );
    assert.equal(
      isBotMentioned({
        text: "hello everyone",
        mentionedJids: [],
        botJids: ["6590000000@s.whatsapp.net"],
        patterns: ["bot"],
      }),
      false,
    );
  });
});

describe("isPhoneOrJidMatch", () => {
  it("matches phone numbers with or without JID suffix", () => {
    assert.equal(isPhoneOrJidMatch("6591234567@s.whatsapp.net", ["6591234567"]), true);
    assert.equal(isPhoneOrJidMatch("12036301@g.us", ["12036301@g.us"]), true);
    assert.equal(isPhoneOrJidMatch("6590000000@s.whatsapp.net", ["6591234567"]), false);
  });
});

describe("parseCommand", () => {
  it("recognizes help and reset", () => {
    assert.equal(parseCommand("/help"), "help");
    assert.equal(parseCommand("!reset"), "reset");
    assert.equal(parseCommand("please help"), null);
  });
});
