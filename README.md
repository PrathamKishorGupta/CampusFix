# CampusFix

CampusFix helps students report campus maintenance issues and track progress. A student submits a report and receives a ticket ID. Staff unlock the queue and move the ticket from **Open → In Progress → Resolved**. The student can look up the ticket and see its status history.

## Stack and architecture

React + Vite + Tailwind CSS, Node.js + Express, and MongoDB using the official Node.js driver. React is the view; Express separates routes, controllers and models:

```text
React form → POST /api/tickets → routes/ticketRoutes.js
           → controllers/ticketController.js → models/ticketModel.js → MongoDB
           ← 201 + ticket reference and status
```

The controller validates incoming data. The model is responsible for MongoDB operations. A staff middleware checks the configured key before the staff controller runs. A status update checks the old status and appends to the history within one MongoDB write.

## Setup on Windows / PowerShell

Use Node.js 22.12+ (Node 24 is fine). Put the `frontend` and `backend` folders beside each other.

### 1. Connect MongoDB

Use a **separate database named `campusfix`**. An existing Atlas cluster is fine; do not change another project’s credentials or database. In Atlas, make a dedicated database user with read/write privileges only for `campusfix` and allow your current IP. Copy the connection URI from **Connect → Drivers → Node.js**. Replace credential placeholders in the URI. If credentials contain special characters, percent-encode the username and password separately. Keep the URI private and do not open Atlas to all IPs just for the demo. A local MongoDB server also works with the example URI.

Open a terminal in `backend`:

```powershell
npm ci
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(24).toString('hex'))"
```

Put the new random string in `STAFF_KEY` and the Atlas connection string in `MONGO_URI` in **backend/.env**. Leave `MONGO_DB=campusfix` and `PORT=3002`. Do not paste either secret into React, chat, screenshots or GitHub.

```powershell
npm run dev
```

Open `http://127.0.0.1:3002/api/health`. A connected server returns `{"ok":true,"database":"connected"}`. If Atlas rejects the connection, check the URI, database user's permissions and IP Access List.

### 2. Run the frontend

Open a second terminal in `frontend`:

```powershell
npm ci
npm run dev
```

Open the **Local** URL shown by Vite. Browser requests to `/api` are forwarded to port 3002. If you deploy the two parts separately, set `VITE_API_BASE_URL` in the frontend deployment (include `/api`), and set `FRONTEND_ORIGIN` to the exact frontend origin and `HOST=0.0.0.0` in the backend deployment. Use HTTPS, and keep staff keys and Atlas credentials out of any public demo.

## Demo and verification

1. Go to **Report issue**. Enter a sample water issue in Hostel A and create it. Save the ID.
2. Go to **Staff queue**. Try a wrong key first. Enter your staff key, then mark the ticket **In Progress** and **Resolved**.
3. Go to **Track ticket** and look up the ID. Refresh and repeat the lookup to check that it persisted. The ticket history should contain all three statuses.
4. In Atlas Data Explorer, open `campusfix → tickets` and filter by the new ticket ID in the `reference` field.

Run `npm test` inside either folder, and `npm run build` inside `frontend`. Backend `npm test` uses an in-memory model for its normal HTTP test. To exercise the real Mongo model, set `MONGO_TEST_URI` to a **disposable local MongoDB** connection, then run `npm run test:mongo` in the backend. The integration test creates and drops an isolated randomly named test database.

## API

| Method and path | Access | Purpose |
|---|---|---|
| GET /api/health | Public | Verify the MongoDB connection |
| POST /api/tickets | Public | Create a ticket |
| GET /api/tickets/:reference | Ticket ID | View the ticket and history |
| GET /api/staff/tickets | Staff key | List the 100 newest tickets |
| PATCH /api/staff/tickets/:reference/status | Staff key | Advance the status using `expectedStatus` |

## Known limitations

This assessment app uses a single shared staff key, not per-staff accounts or auditing. Anyone who holds a ticket ID can view that ticket; do not put private information in reports or share real ticket IDs. There is no history import from the frontend-only demo, no file uploads, and no notifications. Public production use should add per-user authentication, rate limits and pagination.

## Code0 development notes

- **Copy Ticket ID:** I used Code0 to review a snippet from `TicketDetails.jsx` and suggest a clipboard button. I adapted its suggestion to handle clipboard errors. I verified that copying and pasting the ID into Track Ticket opened the same ticket.
- **Title validation:** I used Code0 to suggest two manual browser tests. I verified that a spaces-only title showed a validation error without creating a ticket, while a valid title created a ticket.
- **Ticket lookup recovery:** I used Code0 to draft a two-step test. I verified that an unknown ID showed “Ticket not found” without a ticket card. Searching again with a valid ID cleared the error and displayed the correct resolved ticket.

## Example screenshot

![Sample CampusFix ticket with all three status updates](backend/docs/ticket-history.png)
