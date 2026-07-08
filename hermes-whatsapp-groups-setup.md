# Hermes WhatsApp Groups Setup Guide (Baileys)

Use this guide to run **Hermes Agent** in **real WhatsApp groups**. This is the only supported Hermes path for native group chat.

> **Important:** Hermes does **not** support Twilio WhatsApp for groups. Use the **Baileys bridge** (`hermes whatsapp`), which emulates WhatsApp Web. This is unofficial and carries a small ban risk — use a **dedicated bot number**, not your personal WhatsApp account.

---

## Table of Contents

1. [What You Are Building](#what-you-are-building)
2. [Prerequisites](#prerequisites)
3. [Step 1 — Install Hermes](#step-1--install-hermes)
4. [Step 2 — Configure the AI Model](#step-2--configure-the-ai-model)
5. [Step 3 — Get a Dedicated Phone Number](#step-3--get-a-dedicated-phone-number)
6. [Step 4 — Register the Number in WhatsApp](#step-4--register-the-number-in-whatsapp)
7. [Step 5 — Pair Hermes via QR Code](#step-5--pair-hermes-via-qr-code)
8. [Step 6 — Configure Hermes (.env)](#step-6--configure-hermes-env)
9. [Step 7 — Configure Group Behavior (config.yaml)](#step-7--configure-group-behavior-configyaml)
10. [Step 8 — Add the Bot to Your WhatsApp Group](#step-8--add-the-bot-to-your-whatsapp-group)
11. [Step 9 — Find Your Group ID (Optional but Recommended)](#step-9--find-your-group-id-optional-but-recommended)
12. [Step 10 — Start the Gateway](#step-10--start-the-gateway)
13. [Step 11 — Test in the Group](#step-11--test-in-the-group)
14. [Copy-Paste Configuration Templates](#copy-paste-configuration-templates)
15. [Self-Configure Prompt for Hermes](#self-configure-prompt-for-hermes)
16. [Troubleshooting](#troubleshooting)
17. [Security Checklist](#security-checklist)
18. [Quick Reference Commands](#quick-reference-commands)

---

## What You Are Building

```text
Phone with bot WhatsApp account
        │
        ▼
Hermes Baileys bridge (hermes whatsapp)
        │
        ▼
Hermes Gateway (hermes gateway)
        │
        ▼
AI Agent replies in WhatsApp groups
```

**Supported:**

| Feature | Baileys (`hermes whatsapp`) |
|---|---|
| Real WhatsApp groups | Yes |
| Direct messages | Yes |
| Official Meta Business API | No (use `hermes whatsapp-cloud` for DMs only) |
| Twilio WhatsApp | No |

---

## Prerequisites

Before you start, make sure you have:

- [ ] A Linux, macOS, or WSL machine (or a always-on server/VPS)
- [ ] `git` installed
- [ ] Internet access
- [ ] A **dedicated phone number** for the bot (see Step 3)
- [ ] A phone with WhatsApp installed (for QR pairing and keeping the account alive)
- [ ] An LLM API key or Nous Portal account

Hermes installer automatically handles Python, Node.js, and bridge dependencies.

---

## Step 1 — Install Hermes

### Linux / macOS / W WSL2

```bash
curl -fsSL https://hermes-agent.nousresearch.com/install.sh | bash
source ~/.bashrc   # or: source ~/.zshrc
```

### Windows (PowerShell)

```powershell
iex (irm https://hermes-agent.nousresearch.com/install.ps1)
```

### Verify installation

```bash
hermes doctor
```

Expected: no critical missing dependencies.

---

## Step 2 — Configure the AI Model

Hermes must know which LLM to use before it can reply.

### Option A — Interactive setup

```bash
hermes model
```

### Option B — Nous Portal (recommended, simplest)

```bash
hermes setup --portal
```

### Option C — Manual API key

```bash
hermes config set OPENROUTER_API_KEY your_key_here
```

---

## Step 3 — Get a Dedicated Phone Number

Do **not** use Twilio/VoIP numbers for WhatsApp registration if you can avoid it — WhatsApp often blocks them.

| Option | Cost | Reliability | Notes |
|---|---|---|---|
| Prepaid SIM | $5–15 one-time | Best | Activate, verify WhatsApp, keep SIM active |
| Google Voice | Free | Medium | US only |
| TextNow / VoIP | Free–$5/mo | Low | Often rejected by Whatsapp |

**Recommendation:** use a cheap prepaid SIM and register it as a **bot-only** number.

---

## Step 4 — Register the Number in WhatsApp

On a phone:

1. Install **WhatsApp** or **WhatsApp Business**
2. Register using your **bot number**
3. Complete SMS/voice verification
4. Keep the phone connected to Wi‑Fi when possible

This number becomes your bot identity in groups.

---

## Step 5 — Pair Hermes via QR Code

Run the WhatsApp setup wizard:

```bash
hermes whatsapp
```

When prompted:

1. Choose mode: **`bot`** (recommended for groups)
2. Wait for dependencies to install if needed
3. A **QR code** appears in your terminal

On the phone logged into the **bot WhatsApp account**:

1. Open WhatsApp
2. Go to **Settings → Linked Devices**
3. Tap **Link a Device**
4. Scan the terminal QR code

On success:

- Pairing completes in the wizard
- Session is saved to: `~/.hermes/platforms/whatsapp/session`
- You should **not** need to scan again on normal restarts

### Re-pair later if needed

```bash
hermes whatsapp
```

Use this if you see logout/session errors or after a WhatsApp protocol update.

---

## Step 6 — Configure Hermes (.env)

Edit `~/.hermes/.env`:

```bash
# Required
WHATSAPP_ENABLED=true
WHATSAPP_MODE=bot

# Access control for DMs (country code, no + sign)
# Example: US number +1 555 123 4567 → 15551234567
WHATSAPP_ALLOWED_USERS=15551234567

# Optional: allow everyone to DM (not recommended for public bots)
# WHATSAPP_ALLOWED_USERS=*
# WHATSAPP_ALLOW_ALL_USERS=true

# Optional: enable debug logging to discover group IDs
# WHATSAPP_DEBUG=true
```

### Notes

- Without `WHATSAPP_ALLOWED_USERS` (or `*`), Hermes **denies all incoming messages** by default
- For group-only bots, you will still configure group rules separately in `config.yaml`

---

## Step 7 — Configure Group Behavior (config.yaml)

Edit `~/.hermes/config.yaml`.

### Recommended: groups only, mention-only, no random DMs

```yaml
whatsapp:
  unauthorized_dm_behavior: ignore
  dm_policy: disabled
  group_policy: allowlist
  group_allow_from:
    - "120363001234567890@g.us"   # replace with your real group ID
  require_mention: true
  mention_patterns:
    - "hermes"
    - "bot"
  reply_prefix: "⚕ Hermes Agent\n──────\n"
```

### Config options explained

| Setting | Values | Purpose |
|---|---|---|
| `unauthorized_dm_behavior` | `ignore`, `pair` | What to do when strangers DM the bot number |
| `dm_policy` | `open`, `allowlist`, `disabled` | Control direct messages |
| `group_policy` | `open`, `allowlist`, `disabled` | Control which groups Hermes responds in |
| `group_allow_from` | list of `@g.us` IDs | Allowed group JIDs when using `allowlist` |
| `require_mention` | `true` / `false` | Only reply in groups when triggered |
| `mention_patterns` | list of strings | Keywords/mentions that trigger replies |
| `reply_prefix` | string | Prefix added to bot replies; set `""` to disable |

### Alternative: respond in all groups, but only when mentioned

```yaml
whatsapp:
  unauthorized_dm_behavior: ignore
  group_policy: open
  require_mention: true
  mention_patterns:
    - "hermes"
```

---

## Step 8 — Add the Bot to Your WhatsApp Group

Hermes **cannot auto-join** a group from an invite link. You must add the bot manually.

### Method A — Add as participant (easiest)

From a group where you are admin:

1. Open the group
2. Tap group info
3. **Add participant**
4. Add the **bot phone number**
5. Confirm

### Method B — Invite link

1. Generate a group invite link
2. Send it to the bot number
3. Open the link on the bot phone and join

Once joined, Hermes can see group messages through the Baileys bridge.

---

## Step 9 — Find Your Group ID (Optional but Recommended)

If you use `group_policy: allowlist`, you need the group JID (`...@g.us`).

1. Add to `~/.hermes/.env`:

```bash
WHATSAPP_DEBUG=true
```

2. Start the gateway (Step 10)
3. Send any message in the target group
4. Read the bridge log:

```bash
tail -f ~/.hermes/platforms/whatsapp/bridge.log
```

5. Look for a value like:

```text
120363001234567890@g.us
```

6. Add it to `group_allow_from` in `~/.hermes/config.yaml`
7. Restart the gateway

---

## Step 10 — Start the Gateway

### Foreground (good for first test)

```bash
hermes gateway
```

### Background service (recommended for always-on bots)

```bash
hermes gateway install
hermes gateway start
```

### Linux system service (boot-time)

```bash
sudo hermes gateway install --system
```

You should see WhatsApp bridge connected in the logs.

---

## Step 11 — Test in the Group

In your WhatsApp group, send a message that triggers the bot, for example:

```text
@hermes what is 2+2?
```

Or, if you configured keyword triggers:

```text
hermes: summarize this thread
```

If `require_mention: true`, a normal message with no trigger may be ignored — that is expected.

---

## Copy-Paste Configuration Templates

### Template A — Minimal working setup

**`~/.hermes/.env`**

```bash
WHATSAPP_ENABLED=true
WHATSAPP_MODE=bot
WHATSAPP_ALLOWED_USERS=15551234567
```

**`~/.hermes/config.yaml`**

```yaml
whatsapp:
  require_mention: true
  mention_patterns:
    - "hermes"
```

---

### Template B — Production group bot (recommended)

**`~/.hermes/.env`**

```bash
WHATSAPP_ENABLED=true
WHATSAPP_MODE=bot
WHATSAPP_ALLOWED_USERS=15551234567
WHATSAPP_DEBUG=false
```

**`~/.hermes/config.yaml`**

```yaml
whatsapp:
  unauthorized_dm_behavior: ignore
  dm_policy: disabled
  group_policy: allowlist
  group_allow_from:
    - "REPLACE_WITH_YOUR_GROUP_ID@g.us"
  require_mention: true
  mention_patterns:
    - "hermes"
  reply_prefix: ""
```

Replace:

- `15551234567` → your allowed DM sender(s), country code, no `+`
- `REPLACE_WITH_YOUR_GROUP_ID@g.us` → your real group JID

---

### Template C — Multi-group bot

**`~/.hermes/config.yaml`**

```yaml
whatsapp:
  unauthorized_dm_behavior: ignore
  dm_policy: disabled
  group_policy: allowlist
  group_allow_from:
    - "120363001234567890@g.us"
    - "120363009876543210@g.us"
  require_mention: true
  mention_patterns:
    - "hermes"
    - "@bot"
```

---

## Self-Configure Prompt for Hermes

Copy the block below and paste it into Hermes after installation. Replace the placeholder values first.

```text
Please configure Hermes for WhatsApp group use using the Baileys bridge.

Goals:
- Bot number: +1-555-123-4567
- Allowed DM users: 15551234567
- Group-only behavior (ignore DMs)
- Mention-only replies in groups
- Allowed group ID: 120363001234567890@g.us

Tasks:
1. Verify Hermes is installed (`hermes doctor`)
2. Ensure LLM provider is configured (`hermes model` or `hermes setup --portal`)
3. Run `hermes whatsapp` if not already paired (bot mode)
4. Update ~/.hermes/.env with:
   WHATSAPP_ENABLED=true
   WHATSAPP_MODE=bot
   WHATSAPP_ALLOWED_USERS=15551234567
5. Update ~/.hermes/config.yaml with:
   whatsapp:
     unauthorized_dm_behavior: ignore
     dm_policy: disabled
     group_policy: allowlist
     group_allow_from:
       - "120363001234567890@g.us"
     require_mention: true
     mention_patterns:
       - "hermes"
6. Start gateway with `hermes gateway install` and `hermes gateway start`
7. Confirm bridge session exists at ~/.hermes/platforms/whatsapp/session
8. Tell me exactly what remains manual:
   - adding bot number to WhatsApp group
   - scanning QR code on bot phone if session missing

After configuration, show me the final .env and config.yaml contents and how to test in the group.
```

---

## Troubleshooting

| Problem | Likely cause | Fix |
|---|---|---|
| QR code won't scan | Terminal too narrow / bad Unicode | Widen terminal to 60+ columns; rerun `hermes whatsapp` |
| QR expires | Normal timeout | Rerun `hermes whatsapp` and scan quickly |
| Bot added to group but silent | Mention/allowlist rules | Check `require_mention`, `group_allow_from`, and logs |
| No messages processed at all | Missing allowlist | Set `WHATSAPP_ALLOWED_USERS` or `*` |
| Session logged out | Phone offline / device unlinked | Re-pair with `hermes whatsapp` |
| Bridge crashes after WA update | Protocol change | Run `hermes update`, then re-pair |
| VoIP number rejected | WhatsApp blocked number | Use prepaid SIM instead |
| Strangers get pairing codes | Default DM behavior | Set `whatsapp.unauthorized_dm_behavior: ignore` |

### Useful diagnostic commands

```bash
hermes doctor
hermes config check
hermes gateway setup
hermes whatsapp
tail -f ~/.hermes/platforms/whatsapp/bridge.log
```

---

## Security Checklist

- [ ] Use a **dedicated bot number**, not your personal WhatsApp
- [ ] Set `WHATSAPP_ALLOWED_USERS` before going live
- [ ] Use `group_policy: allowlist` for production
- [ ] Enable `require_mention: true` in groups
- [ ] Set `dm_policy: disabled` if you only want group usage
- [ ] Protect session directory permissions:

```bash
chmod 700 ~/.hermes/platforms/whatsapp/session
```

- [ ] Do not commit or share `~/.hermes/platforms/whatsapp/session`
- [ ] If compromised: unlink device in WhatsApp → Settings → Linked Devices

---

## Quick Reference Commands

```bash
# Install
curl -fsSL https://hermes-agent.nousresearch.com/install.sh | bash

# Health check
hermes doctor

# Model setup
hermes model
hermes setup --portal

# WhatsApp pairing
hermes whatsapp

# Gateway
hermes gateway
hermes gateway install
hermes gateway start

# Update Hermes
hermes update
```

---

## Final Checklist

- [ ] Hermes installed and `hermes doctor` passes
- [ ] LLM provider configured
- [ ] Dedicated bot number registered in WhatsApp app
- [ ] `hermes whatsapp` paired successfully (QR scan)
- [ ] `WHATSAPP_ENABLED=true` in `~/.hermes/.env`
- [ ] Group rules set in `~/.hermes/config.yaml`
- [ ] Bot number added to target WhatsApp group manually
- [ ] Group JID added to `group_allow_from` (if using allowlist)
- [ ] Gateway running (`hermes gateway start`)
- [ ] Test message with `@hermes` works in group

---

## Official Docs

- WhatsApp (Baileys): https://hermes-agent.nousresearch.com/docs/user-guide/messaging/whatsapp
- Installation: https://hermes-agent.nousresearch.com/docs/getting-started/installation
- Hermes repo: https://github.com/NousResearch/hermes-agent

---

*Last updated: July 2026*
