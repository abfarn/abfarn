import type { LlmMessage } from "./types.ts";

export class ChatMemory {
  private readonly chats = new Map<string, LlmMessage[]>();

  constructor(private readonly maxMessages: number) {}

  add(chatId: string, message: LlmMessage): void {
    const history = this.chats.get(chatId) ?? [];
    history.push(message);
    const trimmed = history.slice(-this.maxMessages);
    this.chats.set(chatId, trimmed);
  }

  get(chatId: string): LlmMessage[] {
    return [...(this.chats.get(chatId) ?? [])];
  }

  clear(chatId: string): void {
    this.chats.delete(chatId);
  }
}
