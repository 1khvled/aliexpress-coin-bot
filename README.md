# 🤖 AliExpress Daily Coin Collector & Deals Ecosystem

[![Channel](https://img.shields.io/badge/Telegram-Channel%20%40DzAliexpress0-blue?logo=telegram)](https://t.me/DzAliexpress0)
[![Coin Deals Bot](https://img.shields.io/badge/Telegram-Bot%20%40Alilo07BOT-green?logo=telegram)](https://t.me/Alilo07BOT)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)
![Node](https://img.shields.io/badge/node-%3E%3D20-brightgreen)
![Playwright](https://img.shields.io/badge/browser-Chromium_Playwright-blue)

Automatically collect 70 to 100+ AliExpress coins daily from your own PC/home connection without getting IP-banned!

> 📢 **Official Deals Partner:** Powered by [@DzAliexpress0](https://t.me/DzAliexpress0) — Curating the highest coin-discount deals (up to 70% OFF) & verified hardware/tech bargains.

---

## ⚡ Super Easy Setup (Install in 2 Minutes)

Anyone can install this on Windows, Mac, or Linux. No coding required!

### 🪟 Windows (1-Click Paste & Run)
1. Press `Windows Key + R`, type `cmd`, and press **Enter**.
2. Copy and paste this single line, then press **Enter**:

```bat
powershell -NoProfile -ExecutionPolicy Bypass -Command "$d=\"$env:USERPROFILE\Desktop\aliexpress-coin-bot\"; if(!(Get-Command git -EA SilentlyContinue)){winget install -e --id Git.Git --accept-package-agreements --accept-source-agreements}; $env:Path=[System.Environment]::GetEnvironmentVariable('Path','Machine')+';'+[System.Environment]::GetEnvironmentVariable('Path','User'); if(!(Test-Path $d)){git clone https://github.com/1khvled/aliexpress-coin-bot.git $d}; & \"$d\setup.bat\""
```

The script automatically installs everything, prompts for your Telegram bot token, and launches!

---

### 🐧 Linux / macOS
```bash
git clone https://github.com/1khvled/aliexpress-coin-bot.git
cd aliexpress-coin-bot
chmod +x setup.sh && ./setup.sh
```

---

## 🍪 How to Connect Your AliExpress Account (1 Minute)

1. Open Chrome and go to `chrome://extensions`.
2. Toggle **Developer mode** ON (top-right corner).
3. Click **Load unpacked** and select the `extension` folder inside this bot folder.
4. Go to [aliexpress.com](https://aliexpress.com) (make sure you are logged in).
5. Click the puzzle icon / **AE Cookie Extractor** extension icon and click **Copy All Cookies**.
6. Open your Telegram bot, send `/addaccount`, and paste! That's it!

Your bot will now collect coins automatically every 24 hours in the background.

---

## 📢 Telegram Deals & Community Hub

Unlock the full power of your coins with our partner ecosystem:

| Channel / Bot | Purpose | Link |
|---|---|---|
| **@DzAliexpress0** | Handpicked deals with up to 70% Coin discounts & Canadian/Korean region prices | [Join Channel](https://t.me/DzAliexpress0) |
| **@Alilo07BOT** | Send any AliExpress product URL to instantly convert it to max coin discount link | [Open Bot](https://t.me/Alilo07BOT) |

---

## 🛡️ Built-in Channel Membership Guard

To ensure a thriving community, this bot verifies that users are subscribed to **[@DzAliexpress0](https://t.me/DzAliexpress0)** before enabling daily automated collection sweeps.

---

## 📋 Bot Commands

| Command | Action |
|---|---|
| `/start` | Open menu & verify channel membership |
| `/addaccount` | Link AliExpress account via cookies |
| `/collect` | Collect daily coins right now |
| `/status` | View coins balance & today's collection log |
| `/accounts` | Manage connected AliExpress accounts |
| `/help` | Complete setup & cookie guide |

---

## ☁️ How It Runs & Why the Daily Amount Varies

**Runs 24/7 without your PC.** The bot runs on a small AWS EC2 instance (Ubuntu, systemd service with auto-restart), so your computer does not need to stay on. The old local Windows launcher is kept only as an archive. Only one copy may poll Telegram at a time — running two causes Telegram `409` conflicts.

**The daily amount is set by AliExpress, not by the bot.** The check-in reward follows your streak calendar, for example:

| Day | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| Coins | 10 | 15 | 20 | 25 | 30 | 40 | 40 |

Miss days (or let sessions expire) and the streak resets to day 1, so an "only 10 coins" day is usually a day-1 streak. Claiming daily rebuilds it. The bot verifies every claim by the actual balance change and reports the real delta.

**What about Canada?** `COIN_REGION=CA` forces the Canada storefront/locale, but the region does not set your reward tier — your account's streak/activity does. Switching region will not turn a day-1 10-coin check-in into 40.

**Sign-in vs. app tasks.** The daily sign-in is fully automated. The extra "earn more" browse tasks are app-only missions: completing them in a headless desktop browser earned **0 credit** in testing, so that automation stays off by default (`CLAIM_TASKS`). Coins from those tasks are the main reason manual app use can sometimes beat the bot.

**Sessions expire — that is normal.** AliExpress sessions die every days-to-weeks. When one does, the bot skips it instead of spamming failures. Refresh it with `/addaccount` + fresh cookies from the extension — the same account updates in place. Dead accounts can be cleaned up in one tap with the **🧹 Remove dead accounts** button on `/accounts` and `/status`.

**A note on cloud IPs.** Fresh cookies were verified working from AWS (10 Dec 2026: balance 2914 → 2924 on a day-1 streak). If AliExpress ever starts rejecting sessions immediately from a datacenter IP, route the browser through a residential/home connection — that is an egress issue, not a bot bug.

---

## 🧪 Tests

```bash
npm test   # 26 node:test cases — no browser, Telegram, or real cookies needed
```

## License
MIT — Open source for all AliExpress deal hunters.
