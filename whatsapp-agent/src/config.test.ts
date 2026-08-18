import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { assertReadyToTalk, loadConfig } from "./config.ts";

const TRACKED = [
  "AUTH_METHOD",
  "BOT_PHONE",
  "DM_POLICY",
  "GROUP_POLICY",
  "LLM_MOCK",
  "LLM_MODEL",
  "LLM_BASE_URL",
  "LLM_API_KEY",
  "OPENAI_API_KEY",
  "OPENAI_BASE_URL",
  "OPENROUTER_API_KEY",
  "REQUIRE_MENTION",
] as const;

const original = Object.fromEntries(TRACKED.map((key) => [key, process.env[key]]));

function setEnv(overrides: Partial<Record<(typeof TRACKED)[number], string | undefined>>): void {
  for (const key of TRACKED) {
    const value = key in overrides ? overrides[key] : original[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

afterEach(() => {
  setEnv({});
});

describe("loadConfig", () => {
  it("defaults to QR auth, allowlists, and mention-only groups", () => {
    setEnv({
      OPENAI_API_KEY: "sk-test",
      OPENROUTER_API_KEY: undefined,
      LLM_API_KEY: undefined,
      LLM_MOCK: undefined,
      LLM_MODEL: undefined,
      AUTH_METHOD: undefined,
    });
    const config = loadConfig();
    assert.equal(config.authMethod, "qr");
    assert.equal(config.dmPolicy, "allowlist");
    assert.equal(config.groupPolicy, "allowlist");
    assert.equal(config.requireMention, true);
    assert.equal(config.llm.model, "gpt-4o-mini");
    assert.equal(config.llm.apiKey, "sk-test");
  });

  it("uses OpenRouter when OPENROUTER_API_KEY is set", () => {
    setEnv({
      OPENAI_API_KEY: undefined,
      LLM_API_KEY: undefined,
      OPENROUTER_API_KEY: "or-key",
      LLM_MODEL: undefined,
      LLM_BASE_URL: undefined,
      OPENAI_BASE_URL: undefined,
      LLM_MOCK: undefined,
    });
    const config = loadConfig();
    assert.equal(config.llm.apiKey, "or-key");
    assert.equal(config.llm.baseURL, "https://openrouter.ai/api/v1");
    assert.equal(config.llm.model, "openai/gpt-4o-mini");
  });

  it("requires BOT_PHONE for pairing", () => {
    setEnv({ AUTH_METHOD: "pairing", BOT_PHONE: undefined, LLM_MOCK: "true" });
    assert.throws(() => loadConfig(), /BOT_PHONE/);
  });

  it("accepts pairing when phone is present", () => {
    setEnv({ AUTH_METHOD: "pairing", BOT_PHONE: "+65 9123 4567", LLM_MOCK: "true" });
    const config = loadConfig();
    assert.equal(config.authMethod, "pairing");
    assert.equal(config.botPhone, "6591234567");
  });

  it("rejects unknown access policies", () => {
    setEnv({ DM_POLICY: "everyone", LLM_MOCK: "true" });
    assert.throws(() => loadConfig(), /DM_POLICY/);
  });
});

describe("assertReadyToTalk", () => {
  it("allows mock mode without a key", () => {
    setEnv({
      LLM_MOCK: "true",
      OPENAI_API_KEY: undefined,
      OPENROUTER_API_KEY: undefined,
      LLM_API_KEY: undefined,
    });
    assert.doesNotThrow(() => assertReadyToTalk(loadConfig()));
  });

  it("requires an API key when not mocking", () => {
    setEnv({
      LLM_MOCK: undefined,
      OPENAI_API_KEY: undefined,
      OPENROUTER_API_KEY: undefined,
      LLM_API_KEY: undefined,
    });
    assert.throws(() => assertReadyToTalk(loadConfig()), /OPENAI_API_KEY/);
  });
});
