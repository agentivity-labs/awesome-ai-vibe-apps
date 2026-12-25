# Shopping Lab

**A shopping app where a team of 9 AI agents compares the stores for you.**

[![Shopping Lab: buy the right one, with a team of 9 AI agents](docs/cover.jpg)](https://www.agentivity.io/apps/shopping-lab/)

**[See the app](https://www.agentivity.io/apps/shopping-lab/)** · **[Run it](#run-it)** · **[⭐ Star the repository](https://github.com/agentivity-labs/awesome-ai-vibe-apps)**

Shopping Lab is a phone app for shoppers. You say what you want in your own words ("quiet headphones under $250"). The Needs Analyst asks only what is missing: budget, must-haves, what to avoid. Once you confirm the brief, the team reads each store's own pages, finds the same product across stores, puts the specs in the same units, reads the reviews, scores every product with your priorities and writes a visual report. Ask a question about the report afterwards: the team answers it without searching again.

Built with the [Agentivity React SDK](https://github.com/agentivity-labs/agentivity_sdk_react). The team runs in an [Agentivity](https://github.com/agentivity-labs/agentivity) workspace.

> Shopping Lab is a demo. The scouts read two US stores' public pages; prices are read on the stores' own pages and change. Nothing is bought, and the app has no link with the stores.

| Ask in your own words | The team's pick, and why |
|---|---|
| ![The home screen: say what you are shopping for](docs/start.jpg) | ![Results: the team's pick with its score, then the other products](docs/results.jpg) |
| **The Needs Analyst asks only what is missing** | **The report: the pick, the others and the sources** |
| ![The conversation: the Needs Analyst asks for the must-haves](docs/needs.jpg) | ![The report written by the Report Writer](docs/report.jpg) |
| **Compare side by side** | **The team** |
| ![Two products compared spec by spec](docs/compare.jpg) | ![The nine agents and what each one does](docs/team.jpg) |

## One app, for shoppers

The app is in [`shopper/`](shopper/). There is no account: each phone is a guest with its own searches and saved products.

- **Ask:** say what you want, or start from an example. The conversation opens and the Needs Analyst asks what is missing, with forms you tap.
- **Watch the team:** the nine portraits light up as each agent works.
- **Results:** the team's pick, its score and why, the other products by score, price or reviews, and those left out with the reason. When nothing fits the budget, the closest products are kept and marked *Over budget*.
- **Product:** the best offer in each store, the specs, what buyers say.
- **Compare:** two or three products, spec by spec.
- **Saved:** the products you keep, to compare later.
- **Follow-up questions:** ask about the report in the same conversation. The Report Writer answers; a question about the scores goes to the Scoring Analyst, which explains without changing anything.

## What it shows

- **A handoff team.** One agent works at a time and hands over to the next. A follow-up question goes straight to the agent that can answer it, so the team does not search again.
- **The shopper decides.** Nothing is read before the brief is confirmed, and the choice at the end is the shopper's.
- **Scores you can check.** The Scoring Analyst scores with a script, never by estimation, and the report shows the formula.
- **No accounts.** A small server in the app asks the workspace for an anonymous visitor for each phone, and relays only the tables the app needs.

## The team

The agents come from the **Shopping Lab** Template:

| | Agent | Role |
| --- | --- | --- |
| <img src="shopper/public/img/avatars/needs-analyst.webp" width="56" alt="Needs Analyst"> | **Needs Analyst** | Asks only what is missing: budget, must-haves, what to avoid. |
| <img src="shopper/public/img/avatars/query-planner.webp" width="56" alt="Query Planner"> | **Query Planner** | Turns the brief into the right search for each store. |
| <img src="shopper/public/img/avatars/quill-scout.webp" width="56" alt="Store scout"> <img src="shopper/public/img/avatars/staples-scout.webp" width="56" alt="Store scout"> | **Two store scouts** | Each reads one store's own pages: prices, stock, ratings, specs. |
| <img src="shopper/public/img/avatars/product-matcher.webp" width="56" alt="Product Matcher"> | **Product Matcher** | Finds the same product in both stores and checks the must-haves. |
| <img src="shopper/public/img/avatars/spec-normalizer.webp" width="56" alt="Spec Normalizer"> | **Spec Normalizer** | Puts every spec in the same units, so they compare. |
| <img src="shopper/public/img/avatars/reviews-analyst.webp" width="56" alt="Customer Reviews Analyst"> | **Customer Reviews Analyst** | Reads the reviews and keeps what comes back often. |
| <img src="shopper/public/img/avatars/scoring-analyst.webp" width="56" alt="Scoring Analyst"> | **Scoring Analyst** | Scores each product with your priorities, and explains a score when you ask. |
| <img src="shopper/public/img/avatars/report-writer.webp" width="56" alt="Report Writer"> | **Report Writer** | Writes the report and answers your questions about it. |

## Run it

Before you start, follow **Run one now** in the [root README](../../README.md#-run-one-now): clone the repository and
have an Agentivity workspace connected to an AI model. The SDK comes from npm with `npm install`.

### 1. Import the team

Open the [Shopping Lab Template on Synergi](https://synergi.agentivity.io/templates/shopping-lab), download it, then in your workspace open **Templates > Import from file** and choose it. It brings the nine agents, the team and its five data tables.

Then create one more data table, `shopping_saved`, for the products a shopper keeps, with the text columns `user`, `product id`, `search id`, `name`, `image address`, `best price`, `best store` and `saved at`.

Copy the IDs of the team (the **Info** panel of the team in the Studio) and of five tables: `shopping_searches`, `shopping_store_reports`, `shopping_products`, `shopping_comparison` and `shopping_saved` (the app does not read `shopping_candidates`, which only the team uses). Each workspace gives what it imports its own IDs, so you copy them once, here. What an ID is and where to find it: [The ID of what the app starts](https://www.agentivity.io/docs/vibeapps/connect-a-vibeapp-to-a-hosted-workspace/#the-id-of-what-the-app-starts).

### 2. Configure

From `shopper/`, copy `.env.example` to `.env.local` and fill it in: the workspace address, the team, those five tables, and an **API key** (Administration › API keys) for *Visitors of a demo*, with the permissions *Run*, *Users* and *Assets*, opening the Shopping Lab team. The key stays on the app's small server (`agentivity-key-server.ts`, inside `npm run dev` and `npm run preview`). Never give a key a `VITE_` name: anything named so ends up in the browser.

### 3. Start

```bash
cd shopper
npm install
npm run dev
```

Open the address it prints on your phone or in a narrow window, then **Get started**.

To see the app without a workspace, add `?demo` to the address: a scripted conversation with made-up stores and products.

## Project layout

```
shopper/
  agentivity-key-server.ts   The small server: one anonymous visitor per phone, and a relay to the app's tables
  src/
    App.tsx                  Provider, guest entry and screens
    ShopChat.tsx             The conversation with the team
    screens/                 Ask, searches, results, product, compare, saved, team
    team.tsx                 The nine agents, their portraits and roles
    demo.ts, DemoChat.tsx    The demo mode (?demo), with made-up data
  public/img/                Portraits and product photos (generated, owned by Agentivity: credits.json)
```

## Licence

[MIT](../../LICENSE)
