# Market Copilot

**A crypto chart-reading app where a team of 5 AI agents reads the candles, proposes a plan and explains it in plain words.**

[![Market Copilot: read a crypto chart with a team of 5 AI agents](docs/cover.jpg)](https://www.agentivity.io/apps/market-copilot/)

**[See the app](https://www.agentivity.io/apps/market-copilot/)** · **[Run it](#run-it)** · **[⭐ Star the repository](https://github.com/agentivity-labs/awesome-ai-vibe-apps)**

> **Market Copilot is a concept. Do not use it to trade.** It shows what a team of AI agents can do with one method, technical analysis on price charts. Nothing in it is financial, investment, tax or legal advice, or a recommendation to buy, sell or hold any asset. Plans are produced automatically and can be wrong. Prices come from a public Binance feed and may be delayed. Plans are paper trades only: the app places no order and connects to no exchange or bank account. Crypto-assets are very volatile, and people who trade them can lose all the money they put in.

Market Copilot reads crypto charts the way a technical analyst does. It reads Binance candles on three timeframes, finds the trend and the levels the market remembers, and writes a plan that waits for the price to come to a good place: a zone, a signal, a stop and a target. It draws the plan on the chart, explains it in words anyone can follow, and keeps a journal of the plans you save. Ask the desk about the chart on screen: the team answers with the same numbers.

Built with the [Agentivity React SDK](https://github.com/agentivity-labs/agentivity_sdk_react). The team runs in an [Agentivity](https://github.com/agentivity-labs/agentivity) workspace.

| The plan on the chart, and the desk's answer | The plan in plain words |
|---|---|
| ![The Copilot screen: the plan drawn on the chart as a position, and the desk's answer in the chat](docs/copilot.jpg) | ![The report: the plan explained for people who are not analysts](docs/report.jpg) |
| **A saved analysis: what happened, and the report** | **Start here: chart reading for beginners** |
| ![A saved analysis with its outcome and its report](docs/analysis.jpg) | ![The Start here page: candles, trend, levels, the plan](docs/start-here.jpg) |
| **Every saved plan, followed on the new candles** | **One desk per method** |
| ![Analyses: every saved plan with its chart and where it stands, target reached or stopped](docs/analyses.jpg) | ![Desks: the technical desk and its five agents, and the desks to come](docs/desks.jpg) |
| **The warning at launch** | |
| ![The launch warning: Market Copilot is a concept, do not use it to trade](docs/warning.jpg) | |

## A classic app, or an agentic app

<img src="docs/comic.jpg" width="820" alt="A comic in two rows. The classic app: a beginner alone with RSI and MACD jargon ends up guessing. The agentic app: the Market Reader reads three timeframes, the Setup Builder sets a zone, a stop and a target, the Skeptic rejects a claim the numbers do not back, and the Copilot explains the plan in plain words. A concept, not financial advice.">

## The screens

The app is in [`app/`](app/). There is no account: each browser is an anonymous visitor with its own analyses.

- **Copilot:** the chart of the coin you pick (4H, 1D, 1W), with the copilot's plan.
  - The copilot picks the side from the trend: you do not pick it, but you can show the other scenario.
  - The plan is drawn as a position: the zone, a red box for what it can lose, a green box for what it can gain, and the path it expects.
  - **Explain this plan in plain words** opens the report: what the chart says, why this zone, the plan step by step, what could go wrong, what would change the view, and the words used.
- **Ask the desk:** a chat with the team about the chart on screen. Every message carries the coin and the timeframe.
- **Analyses:** the plans you save, followed on the new candles: waiting, in the zone, target, stop or expired.
  - Open one to see what happened, its report, its versions and your comments.
  - **Add past analyses (replay)** runs the same script on past dates, with only the candles known then. It is a way to study the method, not a promise of results.
- **Alerts:** saving a plan watches its zone, target and stop. You can add your own levels.
- **Desks:** one method at a time. This desk reads charts only; news, flows or fundamentals would be other desks.
- **Start here:** chart reading in plain words, for people who have never read one.

The app opens with a warning that it is a concept and not a tool to trade with. It has a *Do not show this next time* box.

## What it shows

- **Numbers from a script, words from the agents.** Trend, levels, RSI, MACD, ATR, stop and target come from a fixed script on the candles (`app/src/analyze.js`), so the same candles always give the same numbers. The agents read them through that script, write the plan and explain it. They never make a number up.
- **A team that checks itself.** The Skeptic rejects any claim that the numbers do not back.
- **One method per team.** The desk reads charts and refuses the rest, such as news or price predictions. Other methods would be other teams.
- **No accounts.** A small server in the app asks the workspace for an anonymous visitor for each browser. It relays only the team's four tables.

## The team

The agents come from the **Market Copilot** Template:

| | Agent | Role |
| --- | --- | --- |
| | **Dispatcher** | Hands each message to the Copilot. |
| <img src="app/public/img/avatars/copilot.webp" width="56" alt="Copilot"> | **Copilot** | Talks to you, calls the specialists, writes the plan and saves it. |
| <img src="app/public/img/avatars/market-reader.webp" width="56" alt="Market Reader"> | **Market Reader** | Reads the candles through the analysis script: trend on three timeframes, levels, RSI, MACD, ATR. |
| <img src="app/public/img/avatars/setup-builder.webp" width="56" alt="Setup Builder"> | **Setup Builder** | Turns the reading into a plan: zone, signal, stop, target, reward/risk. |
| <img src="app/public/img/avatars/scanner.webp" width="56" alt="Scanner"> | **Scanner** | Looks at the other coins of the watchlist. |
| <img src="app/public/img/avatars/skeptic.webp" width="56" alt="Skeptic"> | **Skeptic** | Checks every claim against the numbers and says what could go wrong. |

## Run it

Before you start, follow **Run one now** in the [root README](../../README.md#-run-one-now): clone the repository, and have an Agentivity workspace connected to an AI model. The SDK comes from npm with `npm install`.

### 1. Import the team

Open the [Market Copilot Template on Synergi](https://synergi.agentivity.io/templates/market-copilot) and download it. Then, in your workspace, open **Templates > Import from file** and choose it. It brings the agents, the team, the *Analyze candles* workflow and four data tables: `mc_analyses`, `mc_versions`, `mc_comments` and `mc_alerts`.

Copy the IDs of the team (the **Info** panel of the team in the Studio) and of the four tables. Each workspace gives what it imports its own IDs, so you copy them once, here. What an ID is and where to find it: [The ID of what the app starts](https://www.agentivity.io/docs/vibeapps/connect-a-vibeapp-to-a-hosted-workspace/#the-id-of-what-the-app-starts).

### 2. Configure

From `app/`, copy `.env.example` to `.env.local` and fill it in:
- the workspace address;
- the team, and the four tables;
- an **API key** (Administration › API keys) for *Visitors of a demo*, with the permissions *Run*, *Users* and *Assets*, opening the Market Copilot team.

The key stays on the app's small server (`agentivity-key-server.ts`, inside `npm run dev` and `npm run preview`). Never give a key a `VITE_` name: anything named so ends up in the browser.

Without a key, the app still works on its own: the chart, the plan and the report are computed in the browser, and analyses stay in the browser. Only the chat needs the team.

### 3. Start

```bash
cd app
npm install
npm run dev
```

Open the address it prints.

## Project layout

```
app/
  agentivity-key-server.ts   The small server: one anonymous visitor per browser, and a relay to the team's four tables
  src/
    App.tsx                  Screens: Copilot, Analyses, Alerts, Desks
    analyze.js               The fixed analysis script: trend, levels, RSI, MACD, ATR, the two scenarios
    market.ts                Binance candles and prices (public API, no key)
    Chart.tsx                The candle chart and the plan drawn as a position
    explain.ts, Report.tsx   The plan in plain words
    DeskChat.tsx             "Ask the desk": the conversation with the team
    store.ts                 Saved analyses, versions, comments and alerts (the team's tables, or the browser)
    Learn.tsx                Start here
    Disclaimer.tsx           The launch warning
```

## Licence

[MIT](../../LICENSE)
