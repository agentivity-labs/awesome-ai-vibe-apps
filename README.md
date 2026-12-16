<div align="center">

# Awesome AI Vibe Apps

**Runnable AI apps, each with a team of AI agents behind it. MIT, ready to clone, change and ship.**

Every app here is a VibeApp: real screens built around a conversation with a team of agents. The agents run on
[Agentivity](https://agentivity.io), the AI cloud of your app, where you follow token use, improve the agents and
optimise them without touching the app's code.

**[Run one now](#-run-one-now)** · **[All apps](#-all-apps)** · **[How Agentivity fits](#-how-agentivity-fits)** · **[Add your app](CONTRIBUTING.md)**

<br>

<a href="https://www.agentivity.io/apps/momentum/"><img src="health_and_fitness/momentum/docs/app/promo/promo-16x9.gif" width="820" alt="Momentum: five AI coaches, one plan that follows your week"></a>

<sub><b>Momentum</b>, the first app: five AI coaches, one plan that follows your week. <a href="https://www.agentivity.io/apps/momentum/">See the app</a> · <a href="health_and_fitness/momentum/">Get the code</a></sub>

<br><br>

<a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-7c5cff" alt="MIT licence"></a>
<a href="https://www.npmjs.com/package/@agentivity-labs/sdk-react"><img src="https://img.shields.io/npm/v/@agentivity-labs/sdk-react?label=React%20SDK&color=7c5cff" alt="React SDK on npm"></a>
<a href="https://github.com/agentivity-labs/awesome-ai-vibe-apps/stargazers"><img src="https://img.shields.io/github/stars/agentivity-labs/awesome-ai-vibe-apps?style=social" alt="Stars"></a>

**⭐ Star the repository to get each new app as it lands.**

</div>

## 🚀 Run one now

You need [Node.js](https://nodejs.org) 20 or later, Git, and an Agentivity workspace (step 2).

**1. Get the code**

```bash
git clone https://github.com/agentivity-labs/awesome-ai-vibe-apps.git
cd awesome-ai-vibe-apps
```

Each app installs the [Agentivity React SDK](https://www.npmjs.com/package/@agentivity-labs/sdk-react) from npm with
its own `npm install`.

**2. Get a workspace, either way**

- **On your machine:** with [Docker](https://docs.docker.com/get-started/get-docker/), run the Community edition and
  open http://localhost:5005.

  ```bash
  docker run -d --name agentivity -p 5005:5005 -v agentivity-data:/app/_data agentivitylabs/agentivity
  ```

- **In the cloud:** start the [14-day trial](https://agentivity.io/start), no card needed.

Then connect an AI model with your own key, in the workspace.

**3. Add the app's agents, and start the app**

Each app's folder has its Template in `agentivity/`. Import it (**Templates > Import from file**), then follow the
app's README. For Momentum:

```bash
cd health_and_fitness/momentum
npm install
npm run dev
```

**About the team ID**

An app starts its team of agents by the team's **ID**. Importing a Template creates a new team in your workspace, with an
ID of its own, so every workspace has a different one and no app can ship with it: you copy it once, after the import.

- **Where:** open the team in the Studio. The ID is at the top of its **Info** panel, with a copy button. Or, in
  **Studio > Agents & Workflows**, open the menu of its line and choose **Copy ID**.
- **What it does:** it tells the app which team to start. It stays the same if you rename the team or move it to
  another folder.
- **Where it goes:** in the app's `.env.local`, under the name its README gives (for Momentum, `VITE_COACH_TEAM_ID`).

The guide: [The ID of what the app starts](https://www.agentivity.io/docs/vibeapps/connect-a-vibeapp-to-a-hosted-workspace/#the-id-of-what-the-app-starts).

## 📂 All apps

### 🏋️ Health and fitness

<table>
  <tr>
    <td width="46%"><a href="https://www.agentivity.io/apps/momentum/"><img src="health_and_fitness/momentum/docs/app/promo/promo-1x1.gif" alt="Momentum in motion"></a></td>
    <td>
      <h3><a href="health_and_fitness/momentum/">Momentum</a></h3>
      Five AI coaches build your training and food plan with you, in the chat. Every move is drawn in 3D, the plan follows
      your week, and you approve each change before it applies.
      <br><br>
      <img src="health_and_fitness/momentum/public/coaches/head.webp" width="44" alt="Head Coach">
      <img src="health_and_fitness/momentum/public/coaches/training.webp" width="44" alt="Training Coach">
      <img src="health_and_fitness/momentum/public/coaches/load.webp" width="44" alt="Load Coach">
      <img src="health_and_fitness/momentum/public/coaches/nutrition.webp" width="44" alt="Nutrition Coach">
      <img src="health_and_fitness/momentum/public/coaches/safety.webp" width="44" alt="Safety Coach">
      <br><sub>5 coaches · 32 exercises in 3D · React SDK · MIT</sub>
      <br><br>
      <a href="https://www.agentivity.io/apps/momentum/"><b>See the app</b></a> ·
      <a href="health_and_fitness/momentum/"><b>Code</b></a> ·
      <a href="https://synergi.agentivity.io/templates/momentum-coaches"><b>Template</b></a>
    </td>
  </tr>
</table>

### ✈️ Travel and leisure

<table>
  <tr>
    <td width="46%"><a href="https://www.agentivity.io/apps/trip-agency/"><img src="travel_and_leisure/trip_agency/docs/agency-ask.jpg" alt="Trip Agency: the adviser asks the team for a client's trip"></a></td>
    <td>
      <h3><a href="travel_and_leisure/trip_agency/">Trip Agency</a></h3>
      The desktop app of a travel agency's advisers. They say a client's trip in a few words; a team of 13 AI agents
      proposes flights, hotels and tables as cards to pick, files the trip, and helps the clients on the road.
      <br><br>
      <img src="travel_and_leisure/trip_agency/agency/public/img/avatars/trip-manager.webp" width="44" alt="Trip Manager">
      <img src="travel_and_leisure/trip_agency/agency/public/img/avatars/flights.webp" width="44" alt="Flight Specialist">
      <img src="travel_and_leisure/trip_agency/agency/public/img/avatars/hotels.webp" width="44" alt="Hotel Specialist">
      <img src="travel_and_leisure/trip_agency/agency/public/img/avatars/dining.webp" width="44" alt="Restaurants &amp; Dining">
      <img src="travel_and_leisure/trip_agency/agency/public/img/avatars/activities.webp" width="44" alt="Activity Planner">
      <img src="travel_and_leisure/trip_agency/agency/public/img/avatars/on-trip.webp" width="44" alt="On-Trip Assistant">
      <br><sub>13 agents · 6 tables · React SDK · MIT</sub>
      <br><br>
      <a href="https://www.agentivity.io/apps/trip-agency/"><b>See the app</b></a> ·
      <a href="travel_and_leisure/trip_agency/"><b>Code</b></a> ·
      <a href="https://synergi.agentivity.io/templates/trip-agency"><b>Template</b></a>
    </td>
  </tr>
</table>

### 🛒 Shopping and money

<table>
  <tr>
    <td width="46%"><a href="https://www.agentivity.io/apps/shopping-lab/"><img src="shopping_and_money/shopping_lab/docs/cover.jpg" alt="Shopping Lab: a team of AI agents compares the stores for you"></a></td>
    <td>
      <h3><a href="shopping_and_money/shopping_lab/">Shopping Lab</a></h3>
      A phone app for shoppers. Say what you want; the Needs Analyst asks only what is missing, then a team of 9 AI agents
      reads the stores, compares the same products, scores them with your priorities and writes a visual report.
      <br><br>
      <img src="shopping_and_money/shopping_lab/shopper/public/img/avatars/needs-analyst.webp" width="44" alt="Needs Analyst">
      <img src="shopping_and_money/shopping_lab/shopper/public/img/avatars/product-matcher.webp" width="44" alt="Product Matcher">
      <img src="shopping_and_money/shopping_lab/shopper/public/img/avatars/reviews-analyst.webp" width="44" alt="Customer Reviews Analyst">
      <img src="shopping_and_money/shopping_lab/shopper/public/img/avatars/scoring-analyst.webp" width="44" alt="Scoring Analyst">
      <img src="shopping_and_money/shopping_lab/shopper/public/img/avatars/report-writer.webp" width="44" alt="Report Writer">
      <br><sub>9 agents · handoff team · no accounts · React SDK · MIT</sub>
      <br><br>
      <a href="https://www.agentivity.io/apps/shopping-lab/"><b>See the app</b></a> ·
      <a href="shopping_and_money/shopping_lab/"><b>Code</b></a> ·
      <a href="https://synergi.agentivity.io/templates/shopping-lab"><b>Template</b></a>
    </td>
  </tr>
  <tr>
    <td width="46%"><a href="https://www.agentivity.io/apps/market-copilot/"><img src="shopping_and_money/market_copilot/docs/cover.jpg" alt="Market Copilot: read a crypto chart with a team of 5 AI agents"></a></td>
    <td>
      <h3><a href="shopping_and_money/market_copilot/">Market Copilot</a></h3>
      A concept app that reads crypto charts the way a technical analyst does. A team of 5 AI agents reads the candles
      through a fixed script, draws a plan on the chart, explains it in plain words and keeps a journal of analyses.
      <b>A concept, not a tool to trade with:</b> analysis only, not financial advice.
      <br><br>
      <sub>5 agents · numbers from a script, words from the agents · no accounts · React SDK · MIT</sub>
      <br><br>
      <a href="https://www.agentivity.io/apps/market-copilot/"><b>See the app</b></a> ·
      <a href="shopping_and_money/market_copilot/"><b>Code</b></a> ·
      <a href="https://synergi.agentivity.io/templates/market-copilot"><b>Template</b></a>
    </td>
  </tr>
</table>

### 📊 Productivity

<table>
  <tr>
    <td width="46%"><a href="https://www.agentivity.io/apps/the-cube/"><img src="productivity/the_cube/docs/cover.jpg" alt="theCube: ask your data a question, a team of 5 AI agents answers with a dashboard"></a></td>
    <td>
      <h3><a href="productivity/the_cube/">theCube</a></h3>
      Ask your company data a question in plain words. A team of 5 AI agents reads the data tables with read-only SQL,
      keeps only the claims the numbers support and answers with a dashboard. <b>How it was computed</b> shows the
      query behind every number.
      <br><br>
      <img src="productivity/the_cube/app/public/img/avatars/cube-lead.webp" width="44" alt="Cube Lead">
      <img src="productivity/the_cube/app/public/img/avatars/planner.webp" width="44" alt="Planner">
      <img src="productivity/the_cube/app/public/img/avatars/data-analyst.webp" width="44" alt="Data Analyst">
      <img src="productivity/the_cube/app/public/img/avatars/insight-analyst.webp" width="44" alt="Insight Analyst">
      <img src="productivity/the_cube/app/public/img/avatars/board-designer.webp" width="44" alt="Board Designer">
      <br><sub>5 agents · every number from SQL · sample data included · no accounts · React SDK · MIT</sub>
      <br><br>
      <a href="https://www.agentivity.io/apps/the-cube/"><b>See the app</b></a> ·
      <a href="productivity/the_cube/"><b>Code</b></a> ·
      <a href="https://synergi.agentivity.io/templates/the-cube"><b>Template</b></a>
    </td>
  </tr>
</table>

More apps are on the way. **Which one should we build next?** [Tell us in an issue](https://github.com/agentivity-labs/awesome-ai-vibe-apps/issues/new?title=App%20idea:%20). They go in these folders:

| Folder | For apps about |
| --- | --- |
| `health_and_fitness/` | Training, food, sleep, well-being |
| `travel_and_leisure/` | Trips, outings, events |
| `shopping_and_money/` | Comparing, buying, budgets |
| `work_and_business/` | Support, finance, hiring, sales |
| `productivity/` | Data, reports, everyday work tools |
| `creative_and_media/` | Images, video, writing, music |
| `learning/` | Lessons, practice, tutoring |
| `games_and_fun/` | Games, stories, quizzes |

## 🧩 How Agentivity fits

- **The app** is plain React in its folder: screens, widgets, and the chat from the
  [Agentivity React SDK](https://github.com/agentivity-labs/agentivity_sdk_react) (`npm i @agentivity-labs/sdk-react`).
- **The agents** live in your Agentivity workspace, imported from the app's Template. You change their instructions,
  their model or their tools there, and the app follows.
- **Running it:** every execution, its steps and its token use are visible in the workspace, so you can see what each
  agent costs and improve it.
- **Keys stay on a server.** No app puts an Agentivity key in the browser.

## 🤝 Add your app

Every app here must be one you would show off: it runs from a clean clone, it looks finished, and its README gets a
developer to a first result in minutes. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

The apps in this repository are open source, under the [MIT licence](LICENSE). Agentivity itself is a separate product
with its own terms.
