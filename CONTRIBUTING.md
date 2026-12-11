# Adding an app

Thank you for building on Agentivity. Every app in this repository is meant to be shown off, so the bar is high. An app
is accepted when it meets everything below.

## The folder

Put the app in `<category>/<app_name>/`, in lower case with underscores, for example `travel_and_leisure/trip_planner/`.
Pick the category from the root README; if none fits, say so in your pull request.

```
<category>/<app_name>/
  README.md          What it does, a GIF or screenshots, quickstart, the agents
  agentivity/        The app's Template (<name>.template.json), exported from Agentivity
  docs/              Screenshots and the GIF used in the README
  src/               The app
  package.json       Depends on "@agentivity-labs/sdk-react" from npm
  .env.example       Every setting, empty, with a comment
```

The app is self-contained: it runs from its own folder with `npm install` and `npm run dev`, with nothing from another app.

## The README

1. One line that says what the app does for its user.
2. A GIF or a short video of the app running, then screenshots.
3. The agents: a table with each agent and its job.
4. **Run it**, in numbered steps that work from a clean clone: import the Template, fill `.env.local`, `npm install`,
   `npm run dev`. A developer who already has a workspace must reach a first result in under 5 minutes.
5. How it is built, in a few lines, and the project layout.

## The rules

- **No key in the browser.** Anything named `VITE_…` ends up in the page. An Agentivity key stays on a server, as
  Momentum's `agentivity-key-server.ts` does.
- **No secret and no real person's data** in the code, the Template, the screenshots or the history.
- **The agents stay inside a frame.** They work from the data in the Template, and the app shows what they decide
  before it changes anything the user cares about.
- **It looks finished,** on a phone and on a desktop, with no error on screen.
- **The Template imports cleanly** into a new workspace, and needs nothing but a connection to an AI model, or says
  what else it needs in its `requires`.
- **MIT.** By contributing, you agree that your app is published under the licence at the root.

## The pull request

Say what the app does, how you tested it from a clean clone, and how long the first run took.
