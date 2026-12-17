# theCube

**Ask your data a question. A team of agents builds the analysis.** No dashboard to build in advance: for each question, 5 AI agents decide what to measure, query your company data with read-only SQL, check what the numbers say and draw the board that fits.

<a href="https://www.agentivity.io/apps/the-cube/"><img src="docs/the-cube.gif" width="820" alt="theCube at work: a question about churn, the five agents at work, then the board they built"></a>

**[See the app](https://www.agentivity.io/apps/the-cube/)** · **[Run it](#run-it)** · **[⭐ Star the repository](https://github.com/agentivity-labs/awesome-ai-vibe-apps)**

Ask "Compare churn rates across customer segments" or "Compare revenue growth across our regions". A Planner picks what to measure and the shape of the board. A Data Analyst gets every number with read-only SQL on four tables of company data. An Insight Analyst keeps only what the numbers show. A Board Designer draws the dashboard: KPIs, a chart, a ranking or a list of anomalies, and the insights. **How it was computed** shows the SQL behind each number, and every analysis is saved to your Library.

The app comes with sample data from a fictitious subscription company: 900 customers, seven months of revenue, 5,475 support tickets and seven months of campaign spend. The companies and people in it are invented.

Built with the [Agentivity React SDK](https://github.com/agentivity-labs/agentivity_sdk_react). The team runs in an [Agentivity](https://github.com/agentivity-labs/agentivity) workspace.

## A classic app, or an agentic app

<img src="docs/comic.jpg" width="820" alt="A comic in two rows. The classic app: the old dashboard does not answer, the ticket waits in the data team's queue, and weeks later the question has changed. The agentic app: the manager asks why churn went up, the Planner picks what to measure, the Data Analyst gets every number with read-only SQL, the Insight Analyst rejects a claim the numbers do not back, and a new board arrives in minutes.">

## The screens

The app is in [`app/`](app/). There is no account: each browser is an anonymous visitor with its own Library.

- **Analyze:** the chat with the team on the left, the dashboard on the right.
  - The pills show which agent is at work.
  - The board takes one of three shapes, chosen by the Planner for the question: **trend** (KPIs, a line chart, a split), **comparison** (KPIs, a ranking, a table) or **anomaly** (an alert, KPIs, a chart with the odd points marked).
  - When the numbers fit, the Planner adds one or two richer charts: a **radar** (a few segments compared on the same scale), a **heatmap** (one measure by two dimensions, such as tickets by category and weekday), a **waterfall** (from a start total to an end total through its gains and losses) or **stacked bars** (how a total splits, period by period). The app leaves out a chart whose numbers don't add up.
  - **How it was computed** lists each SQL query, with its table. **Export** saves the board as JSON.
- **Library:** the analyses asked from this browser, newest first. Open one to see its board again.
- **Data Sources:** the four tables the team reads, with their real number of rows.
- **Data Model:** what each table holds, how they link, and the definitions the team uses, such as the churn rate.
- **Team:** the five agents and the rules they work by.

| | |
| --- | --- |
| ![A question about churn by segment, and the board the team built to answer it, with a radar of the segments](docs/analyze.jpg) | ![How it was computed: the SQL query behind each number](docs/sql.jpg) |
| ![An anomaly board: a three-day spike in support tickets, and tickets by category and weekday](docs/anomaly.jpg) | ![A marketing board: the monthly split of spend by campaign, as stacked bars](docs/marketing.jpg) |
| ![A trend board: the monthly recurring revenue bridge from June to December](docs/trend.jpg) | ![The Library: every analysis asked from this browser](docs/library.jpg) |
| ![Data Sources: the four tables the team reads, with their real number of rows](docs/sources.jpg) | ![The Data Model: the tables, how they link and how strong each link is](docs/data-model.jpg) |

## What it shows

- **Every number comes from SQL.** The Data Analyst has read-only SQL on the four tables, one query per table, and returns each number with the query that gave it. No agent invents, estimates or rounds a number into something new.
- **A team that checks itself.** The Insight Analyst rejects any claim the numbers do not show, and says when a link between tables is weak.
- **Honest joins.** Tickets link to customers by email, and some emails match no customer: the team says how many. Campaign spend links to customers only by the company name as text: the team says so whenever it uses that link.
- **The data stays read-only.** The team can change none of the company data. It writes only the analyses it saves for the Library.
- **Company data only.** The team declines what the data cannot answer, and says what it can answer instead.

## The team

The agents come from the **theCube** Template:

| | Agent | Role |
| --- | --- | --- |
| <img src="app/public/img/avatars/cube-lead.webp" width="56" alt="Cube Lead"> | **Cube Lead** | Talks with you, hands the work to the specialists in order, and gives the answer with its dashboard. |
| <img src="app/public/img/avatars/planner.webp" width="56" alt="Planner"> | **Planner** | Turns the question into a plan: the domain, the board's shape and the numbers needed. |
| <img src="app/public/img/avatars/data-analyst.webp" width="56" alt="Data Analyst"> | **Data Analyst** | Gets every number with read-only SQL, and returns it with its query. |
| <img src="app/public/img/avatars/insight-analyst.webp" width="56" alt="Insight Analyst"> | **Insight Analyst** | Writes the headline and 2 to 4 insights, and checks each claim against the numbers. |
| <img src="app/public/img/avatars/board-designer.webp" width="56" alt="Board Designer"> | **Board Designer** | Builds the dashboard and saves it to the Library. |

## Run it

Before you start, follow **Run one now** in the [root README](../../README.md#-run-one-now): clone the repository, and have an Agentivity workspace connected to an AI model. The SDK comes from npm with `npm install`.

### 1. Import the team

Open the [theCube Template on Synergi](https://synergi.agentivity.io/templates/the-cube) and download it. Then, in your workspace, open **Templates > Import from file** and choose it. It brings the agents, the team and five data tables: `cube_customers`, `cube_subscriptions`, `cube_tickets` and `cube_marketing` hold the company data, and `cube_analyses` keeps the saved analyses.

Copy the IDs of the team (the **Info** panel of the team in the Studio) and of the five tables. Each workspace gives what it imports its own IDs, so you copy them once, here. What an ID is and where to find it: [The ID of what the app starts](https://www.agentivity.io/docs/vibeapps/connect-a-vibeapp-to-a-hosted-workspace/#the-id-of-what-the-app-starts).

The tables arrive empty: a Template carries at most 1,000 rows per table, and two of these hold more. The sample data is in [`data/`](data/), one CSV file per table; you load it in step 3.

### 2. Configure

From `app/`, copy `.env.example` to `.env.local` and fill it in:
- the workspace address;
- the team, and the five tables;
- an **API key** (Administration › API keys) for *Visitors of a demo*, with the permissions *Run*, *Users* and *Assets*, opening the theCube team.

The key stays on the app's small server (`agentivity-key-server.ts`, inside `npm run dev` and `npm run preview`). Never give a key a `VITE_` name: anything named so ends up in the browser.

### 3. Load the data and start

```bash
cd app
npm install
npm run load-data
npm run dev
```

`npm run load-data` sends the 12,744 rows of `data/` to the four company tables with the key of `.env.local`. It takes a few minutes, once; run again, it adds only the rows a table is missing.

Open the address it prints.

## Use your own data

Load your data into tables with the same columns, or change the columns and update the Data Analyst's instructions in the Studio: it lists the tables, their columns and how they link. The app reads its tables from `.env.local`.

## Project layout

```
app/
  agentivity-key-server.ts   The small server: one anonymous visitor per browser, and read-only access to the team's five tables
  src/
    App.tsx                  The screens
    lib/cube.ts              The workspace, the tables, reading the team's answer and the saved analyses
    lib/team.tsx             The five agents as the app shows them
    views/analyze/           Analyze: the chat with the team and the dashboard
    views/library/           Library: the saved analyses
    views/sources/           Data Sources
    views/catalog/           Data Model
    views/team/              Team
    widgets/                 The dashboard (trend, comparison, anomaly) and its charts
data/                        The sample data, one CSV per table
```

## Licence

[MIT](../../LICENSE)
