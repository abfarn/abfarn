import { parseCommand } from "./extract.ts";
import { ChatMemory } from "./memory.ts";
import { evaluatePolicy, type PolicyConfig } from "./policy.ts";
import type { IncomingMessage, LlmClient } from "./types.ts";

export class WhatsAppAgent {
  constructor(
    private readonly options: {
      botName: string;
      systemPrompt: string;
      llm: LlmClient;
      memory: ChatMemory;
      policy: PolicyConfig;
    },
  ) {}

  async reply(message: IncomingMessage): Promise<{ text: string; reason: string } | null> {
    const decision = evaluatePolicy(message, this.options.policy);
    if (!decision.allow) {
      return null;
    }

    const command = parseCommand(message.text);
    if (command === "reset") {
      this.options.memory.clear(message.chatId);
      return { text: "Conversation cleared.", reason: "command_reset" };
    }
    if (command === "help") {
      return { text: this.helpText(), reason: "command_help" };
    }

    const userContent = this.formatUserTurn(message);
    this.options.memory.add(message.chatId, { role: "user", content: userContent });

    const messages = [
      { role: "system" as const, content: this.options.systemPrompt },
      ...this.options.memory.get(message.chatId),
    ];

    const text = await this.options.llm.complete(messages);
    this.options.memory.add(message.chatId, { role: "assistant", content: text });
    return { text, reason: "llm" };
  }

  private formatUserTurn(message: IncomingMessage): string {
    const who = message.pushName || message.senderId;
    const quoted = message.quotedText ? `\nQuoted: ${message.quotedText}` : "";
    if (message.kind === "group") {
      return `[group ${message.chatId}] ${who}: ${message.text}${quoted}`;
    }
    return `${who}: ${message.text}${quoted}`;
  }

  private helpText(): string {
    return [
      `${this.options.botName}`,
      "Send a message and I will reply.",
      "In groups, mention me or include a trigger keyword.",
      "Commands: /help   /reset",
    ].join("\n");
  }
}
