import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { evaluatePolicy, type PolicyConfig } from "./policy.ts";
import type { IncomingMessage } from "./types.ts";

function message(overrides: Partial<IncomingMessage>): IncomingMessage {
  return {
    id: "1",
    chatId: "6591111111@s.whatsapp.net",
    senderId: "6591111111@s.whatsapp.net",
    kind: "dm",
    text: "hello",
    mentionedJids: [],
    mentionsBot: false,
    fromMe: false,
    timestamp: Date.now(),
    ...overrides,
  };
}

const tight: PolicyConfig = {
  dmPolicy: "allowlist",
  dmAllowFrom: ["6591111111"],
  groupPolicy: "allowlist",
  groupAllowFrom: ["12036301@g.us"],
  requireMention: true,
};

describe("evaluatePolicy", () => {
  it("allows allowlisted DMs", () => {
    const decision = evaluatePolicy(message({}), tight);
    assert.equal(decision.allow, true);
  });

  it("denies unknown DMs", () => {
    const decision = evaluatePolicy(
      message({ chatId: "6590000000@s.whatsapp.net", senderId: "6590000000@s.whatsapp.net" }),
      tight,
    );
    assert.equal(decision.allow, false);
    assert.equal(decision.reason, "dm_not_allowlisted");
  });

  it("requires a mention in groups", () => {
    const group = message({
      kind: "group",
      chatId: "12036301@g.us",
      senderId: "6591111111@s.whatsapp.net",
      mentionsBot: false,
    });
    assert.equal(evaluatePolicy(group, tight).reason, "mention_required");
    assert.equal(evaluatePolicy({ ...group, mentionsBot: true }, tight).allow, true);
  });

  it("ignores own messages and empty text", () => {
    assert.equal(evaluatePolicy(message({ fromMe: true }), tight).allow, false);
    assert.equal(evaluatePolicy(message({ text: "" }), tight).allow, false);
  });

  it("can disable DMs entirely", () => {
    const decision = evaluatePolicy(message({}), { ...tight, dmPolicy: "disabled" });
    assert.equal(decision.reason, "dm_disabled");
  });
});
