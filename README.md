# Reading List - Assignment 11

Sign in to keep a private reading list and see your own reading statistics. All signed-in users can add authors, and administrators can edit and delete them.

## Run locally

Use Node.js 26 LTS and Docker Compose. Start MongoDB from the repository root.

~~~sh
docker compose up -d
~~~

### Server

Open a terminal in `server/`.

~~~sh
npm ci
cp .env.example .env
node --input-type=module -e "import { randomBytes } from 'node:crypto'; console.log(randomBytes(32).toString('hex'))"
~~~

Paste the generated value into `JWT_SECRET` in `server/.env`. Set `SEED_PASSWORD` before running the demo seed. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before running the separate admin command. Both passwords have the same limits as a new user's password.

~~~sh
npm run seed
npm run dev
~~~

Use `npm start` to run the API without watch mode. The API uses port `3000`, reads `CLIENT_ORIGIN` for CORS, and connects to `MONGODB_URI` (by default `mongodb://127.0.0.1:27017/readinglist`). `JWT_EXPIRES_IN` is in seconds and defaults to `3600`.

`npm run seed` clears the books, authors and users in the configured database. It creates `reader1@example.test`, `reader2@example.test` and the demo administrator with `SEED_PASSWORD`. The default admin email is `admin@example.test`. The first reader starts with five books and the second starts with three.

Run `npm run seed-admin` to set the admin email and password from your local settings. Running it again with the same email updates the account and keeps its id.

### Client

Open a second terminal in `client/`.

~~~sh
npm ci
cp .env.example .env
npm run dev
~~~

In PowerShell, use `Copy-Item .env.example .env` in both folders. Open `http://localhost:5173`. `VITE_API_URL` is set to `http://localhost:3000` by default. Update both client and server settings if you change the development ports. `npm run build` builds the client.

## Files and middleware

- `server/models/` has the three models and the shared JSON transform. The `User` model excludes `passwordHash` from normal queries and removes it when sending JSON.
- `server/server.js` registers the routes. `server/routes/` has plain handler functions and the book filters, and `server/middleware/` has the logger and auth checks.
- `server/seed.js` creates the demo data. `server/seed-admin.js` creates or updates the administrator.
- `client/src/api/` has the shared fetch helper and the calls for books, authors and auth. `AuthContext.jsx` restores the session, `ProtectedRoute.jsx` checks for it, and `pages/` has the login and books pages.

Requests go through these steps.

1. The logger runs first so it can record how long the whole request took and include the final status.
2. CORS handles preflight and adds the browser's headers even when a later handler sends an error.
3. `express.json()` parses request bodies so the handlers can read JSON.
4. The two public auth routes accept registrations and logins.
5. `requireAuth` checks the bearer token and loads the user on the `/api/me`, `/api/books`, `/api/authors` and `/api/stats` prefixes.
6. `validateId` checks the format of any path id before a database lookup. The author edit and delete routes also run `requireRole("admin")` before their handler.
7. The API fallback sends a JSON `404` for unknown paths. The last middleware sends JSON for parsing, database and unexpected errors.

### Books from Assignment 10

Old books have no owner. They stay in MongoDB, but are hidden from personal lists and statistics until an owner is assigned. Startup replaces the old global title-and-author uniqueness rule with a per-owner index. To start over with example data, run the seed against a database where you are happy to reset the data.

### Book list

`GET /api/books` still accepts `genre`, `read`, `author`, `tag`, `q`, `sort`, `order`, `page` and `limit`. `X-Total-Count` gives the number of matches for the current reader across all pages.
