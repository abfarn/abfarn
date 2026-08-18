import { config as loadEnv } from "dotenv";
import path from "node:path";
import type { AccessPolicy, AgentConfig } from "./types.ts";

loadEnv();

function read(name: string, fallback = ""): string {
  return (process.env[name] ?? fallback).trim();
}

function readBool(name: string, fallback = false): boolean {
  const raw = read(name);
  if (!raw) return fallback;
  return ["1", "true", "yes", "on"].includes(raw.toLowerCase());
}

function readList(name: string): string[] {
  return read(name)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function readPolicy(name: string, fallback: AccessPolicy): AccessPolicy {
  const raw = read(name, fallback).toLowerCase();
  if (raw === "open" || raw === "allowlist" || raw === "disabled") return raw;
  throw new Error(`${name} must be open, allowlist, or disabled (got ${raw})`);
}

function resolveLlm(): AgentConfig["llm"] {
  if (readBool("LLM_MOCK")) {
    return {
      mock: true,
      apiKey: "",
      baseURL: "",
      model: "mock",
    };
  }

  const openRouterKey = read("OPENROUTER_API_KEY");
  const openAiKey = read("OPENAI_API_KEY") || read("LLM_API_KEY");
  const apiKey = openRouterKey || openAiKey;
  const baseURL = read(
    "LLM_BASE_URL",
    read("OPENAI_BASE_URL", openRouterKey ? "https://openrouter.ai/api/v1" : "https://api.openai.com/v1"),
  );
  const model = read(
    "LLM_MODEL",
    openRouterKey ? "openai/gpt-4o-mini" : "gpt-4o-mini",
  );

  return { mock: false, apiKey, baseURL, model };
}

export function loadConfig(): AgentConfig {
  const authMethodRaw = read("AUTH_METHOD", "qr").toLowerCase();
  const authMethod = authMethodRaw === "pairing" ? "pairing" : "qr";
  const botPhone = read("BOT_PHONE").replace(/\D/g, "");

  if (authMethod === "pairing" && !botPhone) {
    throw new Error("BOT_PHONE is required when AUTH_METHOD=pairing (digits with country code, no +)");
  }

  return {
    botName: read("BOT_NAME", "WhatsApp Agent"),
    authMethod,
    botPhone,
    authDir: path.resolve(read("AUTH_DIR", "./data/auth")),
    llm: resolveLlm(),
    dmPolicy: readPolicy("DM_POLICY", "allowlist"),
    dmAllowFrom: readList("DM_ALLOW_FROM"),
    groupPolicy: readPolicy("GROUP_POLICY", "allowlist"),
    groupAllowFrom: readList("GROUP_ALLOW_FROM"),
    requireMention: readBool("REQUIRE_MENTION", true),
    mentionPatterns: readList("MENTION_PATTERNS").map((item) => item.toLowerCase()),
    systemPrompt: read(
      "SYSTEM_PROMPT",
      "You are a helpful WhatsApp assistant. Keep replies concise and useful. Do not claim to be WhatsApp or Meta.",
    ),
    maxHistory: Number.parseInt(read("MAX_HISTORY", "20"), 10) || 20,
    logLevel: read("LOG_LEVEL", "info"),
  };
}

export function assertReadyToTalk(config: AgentConfig): void {
  if (!config.llm.mock && !config.llm.apiKey) {
    throw new Error(
      "Set OPENAI_API_KEY or OPENROUTER_API_KEY, or set LLM_MOCK=true for local echo replies",
    );
  }
}
