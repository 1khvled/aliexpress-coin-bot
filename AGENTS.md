# AGENTS.md — rules for any agent working in this project

## Rule 0 (MANDATORY): keep `CHAT_CONTEXT.md` current
- `CHAT_CONTEXT.md` is the project's living memory. **Every session that inspects,
  changes, restarts, or debugs anything MUST append one entry** to its `## Timeline`
  section before finishing.
- Format: `### YYYY-MM-DD — <short title>` + 2–6 bullets (what changed, why, how verified).
- Newest entries go at the BOTTOM. Never rewrite or delete old entries; fix mistakes by
  appending a correction entry.
- If you changed runtime identity (process name, task name, paths, schedule, ports),
  also update the table in `## 2` and the cheat-sheet in `## 7` of `CHAT_CONTEXT.md`.

## Runtime safety
- Production runtime is **AWS EC2 `t3.micro`** (Ubuntu 24.04), systemd unit
  `aliexpress-coin-bot.service`, app dir `/opt/aliexpress-coin-bot`. Access is SSM-only
  (no inbound SSH); commands are in `CHAT_CONTEXT.md` §2a/§7.
- systemd restarts it on crash (`Restart=always`, 5s). Never run a second instance: the local
  Windows copy is stopped and `RuntimeHelper` is Disabled; two pollers on one bot token cause
  Telegram 409 conflicts.
- Restart: `systemctl restart aliexpress-coin-bot`; verify `systemctl is-active`, the journal
  boot lines, and Telegram TCP (149.154.x:443) owned by the node PID.
- `node --check` every edited file BEFORE restarting. The legacy Windows `start-bg.vbs`/
  `rtnode.exe` path is archive-only; do not use it while AWS is live.

## Data safety
- NEVER delete `data/bot.db` or `.env`. Debug artifacts live only in `data/debug/`.
- NEVER print or paste `BOT_TOKEN` / `ENCRYPT_SECRET` values into chat, logs, or files.
- `saveDebug()` is off unless `DEBUG_ARTIFACTS=true`; keep it that way.

## Evidence before claims
- Read the file yourself before describing it. Verify restarts via process list + log,
  not assumptions. If a finding contradicts an earlier note, say so and append a correction.
