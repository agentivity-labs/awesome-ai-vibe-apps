# Momentum

**A team of AI coaches builds your training plan with you, in the chat.**

<a href="https://www.agentivity.io/apps/momentum/"><img src="docs/app/promo/promo-16x9.gif" width="820" alt="Momentum: five AI coaches, one plan that follows your week"></a>

**[See the app](https://www.agentivity.io/apps/momentum/)** · **[Run it](#run-it)** · **[Template on Synergi](https://synergi.agentivity.io/templates/momentum-coaches)** · **[⭐ Star the repository](https://github.com/agentivity-labs/awesome-ai-vibe-apps)**

Momentum is a showcase of a VibeApp: an application whose screens are built around a conversation with a team of AI agents. You tell the coaches about your body, your time and your gear. They answer with widgets right in the chat, such as animated 3D exercises, a week of sessions, a meal plan and choice cards, and they build a first plan for you. When something changes ("the machine is taken", "my shoulder hurts"), you say it, and the team adapts the plan.

Built with the [Agentivity React SDK](https://github.com/agentivity-labs/agentivity_sdk_react). The coaches run in an [Agentivity](https://github.com/agentivity-labs/agentivity) workspace.

> Momentum is a demo, not a product. It is not a coaching or medical service, and it cannot be used as is to sell one.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/home.png" width="250" alt="Home screen with today's session"><br><sub>Today's session, ready to start</sub></td>
    <td align="center"><img src="docs/screenshots/exercise-3d.png" width="250" alt="An exercise drawn in 3D with the muscles at work"><br><sub>Every exercise drawn in 3D</sub></td>
    <td align="center"><img src="docs/screenshots/change-card.png" width="250" alt="A change card to approve in the chat"><br><sub>Each change shown before it applies</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/plan-changed.png" width="250" alt="The plan after a change, with changed and new exercises marked"><br><sub>The plan, with what changed</sub></td>
    <td align="center"><img src="docs/screenshots/food-week.png" width="250" alt="A week of meals"><br><sub>A week of simple meals</sub></td>
    <td align="center"><img src="docs/screenshots/unsafe-request.png" width="250" alt="The Head Coach declines an unsafe request and offers choices"><br><sub>An unsafe request, declined</sub></td>
  </tr>
</table>

## What it shows

- **Widgets in the chat.** The coaches name exercises from a catalogue, and the app draws them in 3D. Plans, meals, progress and choices also come as widgets, not as walls of text.
- **A conversation instead of forms.** Questions, changes and "the machine is taken" all go through the team.
- **Classic screens where they work better.** Home, the plan, the session runner, food and progress are plain screens that read what the team built. Each one opens the chat with its own context.
- **You approve every change.** A change comes as a card that shows what was there and what replaces it. The plan is updated only after you approve, except a swap during a session, where you pick the replacement yourself.
- **Agents stay inside a frame.** The coaches pick exercises only from the catalogue of 32. An exercise outside it cannot appear.

## The team

The coaches come from the **Momentum Coaches** Template:

| | Coach | Role |
| --- | --- | --- |
| <img src="public/coaches/head.webp" width="56" alt="Head Coach"> | **Head Coach** | The only one who talks to you. Asks what it needs in a few short questions and hands the work to the others. |
| <img src="public/coaches/training.webp" width="56" alt="Training Coach"> | **Training Coach** | Picks the exercises, only from the catalogue, for your goal, level, place and equipment. |
| <img src="public/coaches/load.webp" width="56" alt="Load Coach"> | **Load Coach** | Sets the sets, reps, weight and rest for each exercise. |
| <img src="public/coaches/nutrition.webp" width="56" alt="Nutrition Coach"> | **Nutrition Coach** | Builds simple food rules and example meals around your goal, habits and allergies. |
| <img src="public/coaches/safety.webp" width="56" alt="Safety Coach"> | **Safety Coach** | Checks the whole plan against injuries, pain, age and allergies before it reaches you. |

## Run it

Before you start, follow **Run one now** in the [root README](../../README.md#-run-one-now): clone the repository and
have an Agentivity workspace connected to an AI model. The SDK comes from npm with `npm install`.

### 1. Import the coach team

In your workspace, open **Templates > Import from file** and choose
[`agentivity/momentum-coaches.template.json`](agentivity/momentum-coaches.template.json). It brings the five coaches and
the catalogue of 32 exercises. The same Template is also on [Synergi](https://synergi.agentivity.io/templates/momentum-coaches).

Then open the team in the Studio and copy the ID at the top of its **Info** panel. Each workspace gives the imported
team its own ID, so you copy it once, here. What it is and where to find it: [The ID of what the app starts](https://www.agentivity.io/docs/vibeapps/connect-a-vibeapp-to-a-hosted-workspace/#the-id-of-what-the-app-starts).

### 2. Configure

From this folder, copy `.env.example` to `.env.local` and fill it in:

```
VITE_AGENTIVITY_BASE_URL=<your workspace URL, for example http://localhost:5005>
VITE_COACH_TEAM_ID=<the ID you copied>
AGENTIVITY_API_KEY=<only if your workspace asks to sign in>
```

On a workspace that asks to sign in, make an **API key** (Administration › API keys) with the permissions *Run* and *Users*, for *Visitors of a demo*, opening the coach team, and put it in `AGENTIVITY_API_KEY`. It stays on the demo's server (`agentivity-key-server.ts`, inside `npm run dev` and `npm run preview`), which asks a new anonymous visitor for each browser: each has their own conversations. Never give a key a `VITE_` name: anything named so ends up in the browser.

### 3. Start

```bash
npm install
npm run dev
```

Open the address it prints, then **Meet your team**.

## How the 3D figure works

`src/figure/exercises.json` holds each exercise as a few key positions, plus the muscles at work. `src/figure/engine.js` turns them into a 3D body by applying fixed rules: a knee or an elbow bends one way only, and supports stay on their surface. In development, `checks` in the same file measures each exercise against anatomy, balance and contact rules.

The 3D character (Xbot, from the three.js examples) is loaded at run time and is not copied into this repository.

## Project layout

```
src/
  App.tsx            Provider and screens
  screens/           Home, plan, session, food, progress, and the coach chat
  widgets/           The widgets the coaches answer with (plan week, food week, change card, choices…)
  figure/            The 3D exercise figure and its catalogue of poses
  plan.ts            The plan the team built, shared by the screens
agentivity/
  momentum-coaches.template.json   The coach team, to import into your workspace
```

## Licence

[MIT](../../LICENSE)
