import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { WhatsAppAgent } from "./agent.ts";
import { ChatMemory } from "./memory.ts";
import type { IncomingMessage, LlmClient, LlmMessage } from "./types.ts";

function message(overrides: Partial<IncomingMessage> = {}): IncomingMessage {
  return {
    id: "1",
    chatId: "6591111111@s.whatsapp.net",
    senderId: "6591111111@s.whatsapp.net",
    kind: "dm",
    text: "what is 2+2?",
    mentionedJids: [],
    mentionsBot: false,
    fromMe: false,
    timestamp: Date.now(),
    ...overrides,
  };
}

function agent(llm: LlmClient) {
  return new WhatsAppAgent({
    botName: "Test Bot",
    systemPrompt: "Be brief.",
    llm,
    memory: new ChatMemory(10),
    policy: {
      dmPolicy: "open",
      dmAllowFrom: [],
      groupPolicy: "open",
      groupAllowFrom: [],
      requireMention: true,
    },
  });
}

describe("WhatsAppAgent", () => {
  it("returns an LLM reply and remembers the turn", async () => {
    const seen: LlmMessage[][] = [];
    const llm: LlmClient = {
      async complete(messages) {
        seen.push(messages);
        return "4";
      },
    };
    const bot = agent(llm);
    const reply = await bot.reply(message());
    assert.equal(reply?.text, "4");
    assert.match(seen[0]?.at(-1)?.content ?? "", /2\+2/);

    await bot.reply(message({ text: "again" }));
    const secondCall = seen[1] ?? [];
    assert.ok(secondCall.some((item) => item.content.includes("2+2")));
    assert.match(secondCall.at(-1)?.content ?? "", /again/);
  });

  it("handles /reset and /help without calling the LLM", async () => {
    let calls = 0;
    const llm: LlmClient = {
      async complete() {
        calls += 1;
        return "nope";
      },
    };
    const bot = agent(llm);
    assert.equal((await bot.reply(message({ text: "/help" })))?.reason, "command_help");
    assert.equal((await bot.reply(message({ text: "/reset" })))?.text, "Conversation cleared.");
    assert.equal(calls, 0);
  });

  it("stays silent in groups without a mention", async () => {
    const llm: LlmClient = {
      async complete() {
        throw new Error("should not be called");
      },
    };
    const bot = agent(llm);
    const reply = await bot.reply(
      message({
        kind: "group",
        chatId: "12036301@g.us",
        text: "casual chat",
        mentionsBot: false,
      }),
    );
    assert.equal(reply, null);
  });
});
