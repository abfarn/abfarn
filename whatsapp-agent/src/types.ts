export type ChatKind = "dm" | "group" | "other";

export type IncomingMessage = {
  id: string;
  chatId: string;
  senderId: string;
  kind: ChatKind;
  text: string;
  quotedText?: string;
  mentionedJids: string[];
  mentionsBot: boolean;
  fromMe: boolean;
  timestamp: number;
  pushName?: string;
};

export type AccessPolicy = "open" | "allowlist" | "disabled";

export type AgentConfig = {
  botName: string;
  authMethod: "qr" | "pairing";
  botPhone: string;
  authDir: string;
  llm: {
    mock: boolean;
    apiKey: string;
    baseURL: string;
    model: string;
  };
  dmPolicy: AccessPolicy;
  dmAllowFrom: string[];
  groupPolicy: AccessPolicy;
  groupAllowFrom: string[];
  requireMention: boolean;
  mentionPatterns: string[];
  systemPrompt: string;
  maxHistory: number;
  logLevel: string;
};

export type LlmMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type LlmClient = {
  complete(messages: LlmMessage[]): Promise<string>;
};
