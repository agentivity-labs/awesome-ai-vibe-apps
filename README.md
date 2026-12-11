<div align="center">

# Awesome AI Vibe Apps

**Runnable AI apps, each with a team of AI agents behind it. MIT, ready to clone, change and ship.**

Every app here is a VibeApp: real screens built around a conversation with a team of agents. The agents run on
[Agentivity](https://agentivity.io), the AI cloud of your app, where you follow token use, improve the agents and
optimise them without touching the app's code.

**[Run one now](#-run-one-now)** · **[All apps](#-all-apps)** · **[How Agentivity fits](#-how-agentivity-fits)** · **[Add your app](CONTRIBUTING.md)**

<br>

<a href="health_and_fitness/momentum/"><img src="health_and_fitness/momentum/docs/screenshots/exercise-3d.png" width="260" alt="Momentum: an exercise drawn in 3D, chosen by a team of AI coaches"></a>

<sub><b>Momentum</b>: a team of AI coaches builds your training plan with you, in the chat.</sub>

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

## 📂 All apps

### 🏋️ Health and fitness

| App | What it does | Agents |
| --- | --- | --- |
| [**Momentum**](health_and_fitness/momentum/) | A team of AI coaches builds your training plan in the chat, draws each exercise in 3D, and adapts the plan when your week changes. | 5 coaches, a catalogue of 32 exercises |

More apps are on the way, in these folders:

| Folder | For apps about |
| --- | --- |
| `health_and_fitness/` | Training, food, sleep, well-being |
| `travel_and_leisure/` | Trips, outings, events |
| `shopping_and_money/` | Comparing, buying, budgets |
| `work_and_business/` | Support, finance, hiring, sales |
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
