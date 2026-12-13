# Trip Agency

**A travel agency where every adviser works with a team of 13 AI agents.**

[![Ask the team: the adviser picks a client and says the trip in a few words; the team answers with cards (watch the 27-second clip)](docs/agency-ask.jpg)](docs/trip-agency.mp4)

**[See the app](https://www.agentivity.io/apps/trip-agency/)** · **[Run it](#run-it)** · **[⭐ Star the repository](https://github.com/agentivity-labs/awesome-ai-vibe-apps)**

Trip Agency shows what a travel agency looks like when a team of AI agents does the planning. The client talks to their adviser, as always. The adviser hands the trip to the team in a few lines: the Trip Manager asks only what is missing and passes the work to its specialists: flights, hotels, restaurants, activities, documents, budget, payment. Each proposal comes to the adviser as a card, to pick or approve with the client. On the road, when a flight is cancelled, the adviser tells the team and it re-plans the day.

The advisers work on a desktop app. They ask the team from the first screen, see every client and every trip, answer what the team asks, approve what goes over budget and follow the clients who are travelling.

Built with the [Agentivity React SDK](https://github.com/agentivity-labs/agentivity_sdk_react). The team runs in an [Agentivity](https://github.com/agentivity-labs/agentivity) workspace.

> Trip Agency is a demo. Flights, hotels, prices and bookings are made up by the agents; no real airline, hotel or booking service is connected. An agency would connect its own systems.

| The adviser's day | Every client, and their next trip |
|---|---|
| ![Today in the agency app: what needs an adviser and who leaves soon](docs/agency-today.jpg) | ![Clients in the agency app, each with the photo of their next trip](docs/agency-clients.jpg) |
| **The trip file: what the team filed, and the adviser's conversation with it** | **On the road: a client's request, answered live by the team** |
| ![Claire's Rome trip file in the agency app, with the conversation with the team](docs/agency-trip-file.jpg) | ![Anna on the road in Lisbon: the team proposes two fado dinners](docs/agency-on-the-road.jpg) |
| **The AI team: each conversation gets its own full team** | |
| ![The AI team screen: conversations with the agents working in each](docs/agency-ai-team.jpg) | |

## One app, for the advisers

The app is in [`agency/`](agency/). Each adviser signs in with their own account of the workspace and stays signed in until they sign out. The app holds no secret and needs no server: it speaks to the workspace directly.

- **Ask the team:** the first screen. Choose the client, say what they want in your own words, or start from an idea (a new trip, inspiration, a road trip, a last-minute escape). The conversation opens and the team starts.
- **Today and Requests:** what needs the adviser now, who leaves soon, and what the team asks (over budget, refused payment…), beside the trip's conversation.
- **Clients and trips:** create a client, plan a trip for them, and open any trip as a full file: travellers as on their passports, payment, bookings, the plan day by day, decisions, and the conversation with the team.
- **On the road:** the clients travelling today, today's plan, and the conversation with the team, live.
- **AI team:** every conversation, its trip, and the agents working in it right now.

## What it shows

- **The team works, the adviser and the client decide.** Every choice and every change comes to the adviser as a card in the conversation, to pick or approve with the client. Nothing is booked or changed without it.
- **The agents choose how to answer.** Cards, choices, timelines and summaries are standard components that the agents pick themselves. The app adds no custom widget, so the same team also runs in Agentivity Studio.
- **A person only where it matters.** When a proposal goes over budget, a payment is refused or the team cannot answer, the Trip Manager files an approval. Any adviser can decide it from Requests, and the team goes on.
- **Many conversations at once.** The 13 agents are roles: every conversation gets its own full team, so ten trips move forward at the same time.
- **Colleagues in the loop.** With the right role, an adviser sees the conversations of the other advisers, and any of them can decide what the team asks in Requests.

## The team

The agents come from the **Trip Agency** Template:

| | Agent | Role |
| --- | --- | --- |
| <img src="agency/public/img/avatars/trip-manager.webp" width="56" alt="Trip Manager"> | **Trip Manager** | The only one who talks to the adviser. Asks what it needs and hands the work to the specialists. |
| <img src="agency/public/img/avatars/flights.webp" width="56" alt="Flight Specialist"> | **Flight Specialist** | Finds and proposes flights. |
| <img src="agency/public/img/avatars/hotels.webp" width="56" alt="Hotel Specialist"> | **Hotel Specialist** | Finds stays that fit the client. |
| <img src="agency/public/img/avatars/cars.webp" width="56" alt="Car Rental Specialist"> | **Car Rental Specialist** | Proposes rental cars. |
| <img src="agency/public/img/avatars/transfers.webp" width="56" alt="Ground Transport"> | **Ground Transport** | Airport transfers and passes. |
| <img src="agency/public/img/avatars/dining.webp" width="56" alt="Restaurants & Dining"> | **Restaurants & Dining** | Tables that fit tastes and diets. |
| <img src="agency/public/img/avatars/insurance.webp" width="56" alt="Travel Insurance"> | **Travel Insurance** | Cover levels to choose from. |
| <img src="agency/public/img/avatars/activities.webp" width="56" alt="Activity Planner"> | **Activity Planner** | The trip, day by day. |
| <img src="agency/public/img/avatars/documents.webp" width="56" alt="Visas & Documents"> | **Visas & Documents** | Entry rules and passports. |
| <img src="agency/public/img/avatars/budget.webp" width="56" alt="Currency & Budget"> | **Currency & Budget** | Keeps the total in the budget. |
| <img src="agency/public/img/avatars/payment.webp" width="56" alt="Payment Agent"> | **Payment Agent** | The payment step. |
| <img src="agency/public/img/avatars/reservations.webp" width="56" alt="Reservation Agent"> | **Reservation Agent** | Books everything once paid. |
| <img src="agency/public/img/avatars/on-trip.webp" width="56" alt="On-Trip Assistant"> | **On-Trip Assistant** | Helps on the road and re-plans when something changes. |

The Template also brings the tables the app reads: clients, trips, bookings, approvals, travellers and payments. Before booking flights, the Trip Manager asks for each traveller's passport details in a form; the Payment Agent keeps the payment status of each trip.

## Run it

Before you start, follow **Run one now** in the [root README](../../README.md#-run-one-now): clone the repository and have an Agentivity workspace connected to an AI model. The SDK comes from npm with `npm install`.

### 1. Add the team to your workspace

In your workspace, open **Templates** and add **Trip Agency**. It brings the team and its six tables: `clients`, `trips`, `trip_bookings`, `approvals`, `trip_travellers` and `trip_payments`. Copy the ID of the team (top of its **Info** panel) and of each table: each workspace gives them their own IDs, so you copy them once, here. What an ID is and where to find it: [The ID of what the app starts](https://www.agentivity.io/docs/vibeapps/connect-a-vibeapp-to-a-hosted-workspace/#the-id-of-what-the-app-starts).

### 2. Make the advisers' key and role

In **Administration › API keys**, make **the agency key**, for *the people of the workspace*: permissions *Run*, *Users* and *Assets* (the tables), opening the team. The app needs only its ID: each adviser signs in with their own account.

In **Administration › Roles**, make a role for the advisers with *read and edit data* and *read and start executions*; add *see the executions of others* if every adviser should see every conversation, rather than only their own and those shared with them. Then invite each adviser in **Administration › People**, with that role.

### 3. Configure and start the app

In `agency/`, copy `.env.example` to `.env.local` and fill it in: the workspace address, the key's ID, and the IDs of the team and the tables. None of them is a secret.

```bash
cd agency
npm install
npm run dev
```

The first line of each conversation names the client by their id (and the trip, when it is about one already filed): that is how the app finds which trip a conversation works on. With every message it also gives the team the client and today's date, so that the trip dates are never in the past.

## Project layout

```
agency/                 The advisers' app, desktop
  src/SignIn.tsx        Advisers sign in with their own account
  src/AdviserChat.tsx   The adviser's conversation with the team, cards included
  src/screens/          Ask the team, today, requests (approvals), clients, trips, on the road, AI team
docs/                   Screenshots and the clip, from the real app
```

## Credits

Photos: Wikimedia Commons, with their authors and licences in [`agency/public/img/credits.json`](agency/public/img/credits.json). Agent avatars: generated for Agentivity with Recraft.

## Licence

[MIT](../../LICENSE)
