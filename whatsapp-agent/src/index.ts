import { WhatsAppAgent } from "./agent.ts";
import { assertReadyToTalk, loadConfig } from "./config.ts";
import { createLlmClient } from "./llm.ts";
import { createLogger } from "./logger.ts";
import { ChatMemory } from "./memory.ts";
import { startWhatsApp } from "./whatsapp.ts";

async function main(): Promise<void> {
  const config = loadConfig();
  assertReadyToTalk(config);
  const logger = createLogger(config.logLevel);

  const agent = new WhatsAppAgent({
    botName: config.botName,
    systemPrompt: config.systemPrompt,
    llm: createLlmClient(config.llm),
    memory: new ChatMemory(config.maxHistory),
    policy: {
      dmPolicy: config.dmPolicy,
      dmAllowFrom: config.dmAllowFrom,
      groupPolicy: config.groupPolicy,
      groupAllowFrom: config.groupAllowFrom,
      requireMention: config.requireMention,
    },
  });

  logger.info(
    {
      authMethod: config.authMethod,
      dmPolicy: config.dmPolicy,
      groupPolicy: config.groupPolicy,
      requireMention: config.requireMention,
      model: config.llm.mock ? "mock" : config.llm.model,
    },
    "Starting WhatsApp agent",
  );

  await startWhatsApp({ config, agent, logger });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
