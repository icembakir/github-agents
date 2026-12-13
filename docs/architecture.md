# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: Keep React routes and components responsible only for API requests, rendering, loading, empty, and error states. The shared `src/api/client.ts` will construct and execute API requests so every route uses the same relative `/api` behavior and `VITE_API_BASE_URL` override.
- Logic tier decision: Keep Express routes thin and put validation, reference checks, calculations, aggregation, and workout matching in explicit service functions under `src/services`. This tier owns deliberate 4xx responses and HTTP response shapes while Mongoose remains responsible for schema-level data rules.
- Data tier decision: Define User, Team, Activity, and Workout schemas in Mongoose with required fields and ObjectId references. Seed stable demo records with upserts, preserve unrelated records, and reconcile the demo user's team membership so repeated seeding is safe and data tests remain deterministic.
- Activity tracking approach: The presentation tier will submit the existing `userId`, `teamId`, `type`, and `minutes` fields and render the returned activity. The logic tier will validate ObjectIds and confirm that both referenced records exist before creation, return 4xx for invalid input, compute a positive points value from minutes, and store `occurredAt`; Mongoose schemas provide required-field enforcement.
- Team management approach: The presentation tier will list teams and expose their names and members through accessible data views. The logic tier will reject missing names with 400 and create teams with the submitted name and mascot while defaulting members to an empty array; the data tier stores the name, mascot, and User ObjectId members.
- Leaderboard approach: The presentation tier will render `teamName`, `totalPoints`, and 1-based rank in descending score order. The logic tier will aggregate Activity points by team, join each team name, sort highest first, and assign ranks; no separate leaderboard collection is needed.
- Workout suggestions approach: The presentation tier will request suggestions using the seeded email `mona@example.com` and render the title, focus, and reason. The logic tier will look up the exact user, derive the first suggestion from the user's fitness goal or recent activity type, match that focus among Workout records, return 404 for an unknown email, and include an explanatory reason.

## Test plan

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Validates Mongoose required fields for User, Team, Activity, and Workout, representative seed counts, sentinel-record preservation, the Mona fixture's team reconciliation, and idempotent repeated seeding.
  - Acceptance: every data-contract test passes; seed operations leave unrelated fixtures untouched, retain at least the seeded counts, move Mona to Octocats, and produce the same counts on a second run.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Validates activity creation/listing and 4xx handling for missing or malformed references, team creation/listing, descending leaderboard totals and ranks, workout matching, and unknown-email handling.
  - Acceptance: all API-contract tests pass; valid creates return 201, lists and leaderboard return 200, invalid activity/team input uses 400/other deliberate 4xx responses rather than 500, and unknown workout users receive a deliberate 4xx.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Validates React route rendering, shared fetch usage for all capabilities, the Mona workout email request, loading states, empty states, accessible API-failure alerts, and data visible to users.
  - Acceptance: all presentation-contract tests pass; each route renders without route-specific crashes and exposes loading, empty, success, and error states with accessible text.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Validates Express and Mongoose TypeScript types and confirms the backend source has no TypeScript or emit configuration errors.
  - Acceptance: the command exits successfully with no TypeScript diagnostics.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Validates React/TypeScript types and produces the Vite production bundle for the existing presentation routes.
  - Acceptance: type checking and Vite bundling both complete successfully with no build errors.
