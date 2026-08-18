import OpenAI from "openai";
import type { LlmClient, LlmMessage } from "./types.ts";

export function createLlmClient(options: {
  mock: boolean;
  apiKey: string;
  baseURL: string;
  model: string;
}): LlmClient {
  if (options.mock) {
    return {
      async complete(messages: LlmMessage[]): Promise<string> {
        const lastUser = [...messages].reverse().find((message) => message.role === "user");
        return `[mock] ${lastUser?.content ?? ""}`.trim();
      },
    };
  }

  const client = new OpenAI({
    apiKey: options.apiKey,
    baseURL: options.baseURL,
    defaultHeaders: {
      "HTTP-Referer": "https://github.com/abfarn/whatsapp-agent",
      "X-Title": "WhatsApp Agent",
    },
  });

  return {
    async complete(messages: LlmMessage[]): Promise<string> {
      const response = await client.chat.completions.create({
        model: options.model,
        messages,
        temperature: 0.4,
      });
      const text = response.choices[0]?.message?.content?.trim();
      if (!text) throw new Error("LLM returned an empty reply");
      return text;
    },
  };
}
