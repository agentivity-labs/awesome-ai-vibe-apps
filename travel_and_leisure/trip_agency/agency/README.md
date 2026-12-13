# Trip Agency · the advisers' app

The desktop app for the travel advisers of an agency whose trips are planned by a team of 13 AI agents. Each adviser works with the team in their own conversations, one per trip.

Status: **every screen is live**. Advisers sign in with their own account and stay signed in until they sign out. The app holds no secret and needs no server: it speaks to the workspace directly. Payment and bookings are simulated: no card is charged and nothing is really booked. Setup: see the [Trip Agency README](../README.md#run-it).

| Screen | What the adviser does |
|---|---|
| Today | Sees what needs them and who leaves soon, creates a client, plans a trip for a client |
| Requests | Answers what the team asks (over budget, refused payment…) beside the trip's conversation |
| Clients | Every client with the photo of their next trip; a client file with every trip |
| Trips | A board from the first message to the trip home; every card opens the trip file |
| Trip file | Travellers as on their passports, bookings with codes, payment status, the plan day by day, decisions, and the conversation with the team, cards included |
| On the road | Clients travelling today: today's plan, what waits for an adviser, the conversation with the team |
| AI team | Every conversation, its trip, and the agents working in it right now (each conversation gets its own full team); then the 13 roles and the open conversations each is in |

How it talks to the team: the first screen, **Ask the team**, is a message box with the client to choose and ideas to start from (a new trip, inspiration, a road trip, a last-minute escape). Sending it, or **Plan a trip** anywhere in the app, starts the adviser's own conversation with the team, which files the trip as it goes. The first line of the conversation names the client by their id (`For my client Elena Garcia (elena438078): …`), and the trip when it is about one already filed (`trip #9`): the app finds from it which trip a conversation works on. Every message also gives the team the client and today's date. A trip with no conversation of the adviser's gets one at their first message in its file. Conversations are the adviser's: a colleague sees them if their role lets them see the executions of others, or if the conversation is shared with them.

Environment (`.env.local`, see `.env.example`): the workspace address, the advisers' key ID, the team ID, and the ids of the `clients`, `trips`, `trip_bookings`, `approvals`, `trip_travellers` and `trip_payments` tables.

```bash
npm install
npm run dev
```

Photos: Wikimedia Commons, credits in `public/img/credits.json`. Agent avatars: generated for Agentivity with Recraft. Names, prices and bookings are examples.
