# WhatsApp Agent

A small TypeScript agent that links to WhatsApp as a companion device (Baileys) and replies with an OpenAI-compatible LLM.

It supports:

- QR or pairing-code login, with a saved session
- Direct messages and real WhatsApp groups
- Allowlists, mention-only group replies, and `/reset` + `/help`
- OpenAI, OpenRouter, or a local mock mode

This is unofficial WhatsApp access. Use a **dedicated bot number**, not your personal account. There is a small ban risk.

## Quick start

```bash
cd whatsapp-agent
cp .env.example .env
# set OPENAI_API_KEY or OPENROUTER_API_KEY
# set DM_ALLOW_FROM to your phone number, country code, no +
npm install
npm start
```

Scan the QR code (or enter the pairing code) in WhatsApp → **Linked Devices**. Then message the bot number.

Mock mode, no LLM key:

```bash
LLM_MOCK=true DM_POLICY=open GROUP_POLICY=disabled npm start
```

## Configuration

| Variable | Purpose |
|---|---|
| `OPENAI_API_KEY` / `OPENROUTER_API_KEY` | LLM credentials |
| `LLM_MODEL` | Model id (`gpt-4o-mini` or `openai/gpt-4o-mini`) |
| `LLM_MOCK` | Echo replies without calling an API |
| `AUTH_METHOD` | `qr` (default) or `pairing` |
| `BOT_PHONE` | Bot number for pairing (digits only, with country code) |
| `DM_POLICY` | `open`, `allowlist`, or `disabled` |
| `DM_ALLOW_FROM` | Allowed DM senders |
| `GROUP_POLICY` | `open`, `allowlist`, or `disabled` |
| `GROUP_ALLOW_FROM` | Group JIDs (`...@g.us`) |
| `REQUIRE_MENTION` | Groups only reply when mentioned / keyword matches |
| `MENTION_PATTERNS` | Keywords such as `bot,agent` |

### Groups

1. Add the **bot phone number** to the group (the agent cannot join from an invite link by itself).
2. Leave `REQUIRE_MENTION=true` so it does not answer every message.
3. To lock it to one group, set `GROUP_POLICY=allowlist` and `GROUP_ALLOW_FROM` to the group JID.

Find a group JID: send a triggering message, then check logs for `chatId` ending in `@g.us`.

## Commands

- `/help` — short usage
- `/reset` — clear that chat’s memory

## Tests

```bash
npm test
npm run typecheck
```

## Move to its own GitHub repo

This folder is self-contained. After you create `abfarn/whatsapp-agent`:

```bash
cd whatsapp-agent
git init
git add .
git commit -m "Initial WhatsApp agent"
git remote add origin git@github.com:abfarn/whatsapp-agent.git
git push -u origin main
```
