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

## Reasoning questions

### 1. Middleware order

I moved CORS below the auth middleware in a local test server. The browser console said the preflight was blocked because the response was missing `Access-Control-Allow-Origin`. The `OPTIONS` request got `401` first because it only lists the headers it wants to send and has no bearer token, so the browser stopped before sending the authenticated GET.

### 2. Password hashing

SHA-256 is fast, so it would let someone try many password guesses quickly. bcrypt uses a salt and makes every hash or comparison take more work. Three hashes averaged about 46 ms at cost 10 and 728 ms at cost 14 on my computer, so the higher cost was about 16 times slower for guesses and would also make each login wait longer.

### 3. Token tampering

I changed the token's role from `user` to `admin` and kept its original signature. The API returned `401` because the signature did not match the new payload. `jwt.decode` still read `admin`, so decoded data alone cannot prove who signed a token.

### 4. Status codes

A call to `/api/me` without a token gave `401` because the API could not identify the caller, so role and resource lookup were irrelevant. A signed-in reader deleting an author got `403` because the user was known and the action required admin permission. A reader asking for a different reader's book got `404` so the response was the same as for a missing book, while `401` would wrongly imply that their valid session had failed and `403` could reveal that the book exists.

### 5. Login messages

A wrong password and an unknown email both gave `401`, the message “Invalid email or password”, and the same `WWW-Authenticate: Bearer` header. In six tries for each case, the wrong password took 185–197 ms and the unknown email took 184–190 ms. The dummy bcrypt hash keeps the main cost close in both cases, but a small, repeated database lookup timing difference could still reveal whether an email exists.

### 6. Logout

After logging out in the browser, the saved session disappeared, but `curl` could still use the old token for `GET /api/me` and got `200`. The server only checks that the token is signed, unexpired and belongs to an existing user. To invalidate it immediately, the server would need a way to remember revocation, such as a list of revoked tokens until they expire.

### 7. Token storage

The client stores the token and user in `localStorage`. A script running on the site through cross-site scripting (XSS) could read the token. JavaScript cannot read an `HttpOnly` cookie, but the browser sends cookies automatically, so cookie authentication needs to account for cross-site request forgery (CSRF). [MDN Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie) · [MDN CSRF](https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/CSRF)

## Self-study notes

- bcrypt only looks at the first 72 bytes. The registration and seed code use `Buffer.byteLength` with UTF-8 since some characters need more than one byte. Login also prevents a longer password from matching through truncation. [bcrypt security notes](https://github.com/kelektiv/node.bcrypt.js#security-issues-and-concerns)
- The login handler prepares a dummy cost-12 hash when starting the server. It runs the same bcrypt comparison even when an email has no match. [bcrypt compare](https://github.com/kelektiv/node.bcrypt.js#to-check-a-password)
- The secret command uses `randomBytes(32)`. That gives 32 random bytes and prints them as 64 hex characters for the local environment file. [Node.js randomBytes](https://nodejs.org/api/crypto.html#cryptorandombytessize-callback)
- Verification only allows HS256. `TokenExpiredError` and `JsonWebTokenError` cover expired and invalid tokens, so both can get the same outward response. I ran a second server on port `3001` with `JWT_EXPIRES_IN=1`, logged in there, and waited until the token expired before using it on port `3000`. [jsonwebtoken docs](https://github.com/auth0/node-jsonwebtoken#jwtverifytoken-secretorpublickey-options-callback)
- `WWW-Authenticate` tells the caller what authentication the server expects. The protected routes and failed logins send `Bearer` when they answer `401`. [HTTP 401 in RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.2)
- A refresh token is a second credential used to obtain a new access token. This project has one token and asks the user to log in again when it expires. [OAuth refresh tokens](https://www.rfc-editor.org/rfc/rfc6749.html#section-1.5)

## Challenges

The old unique index was still in the database after changing the schema. I tested the startup step with a database that had the old index and an old book. Startup removed the old index, created the owner index and kept the book. It then allowed two readers to save the same title and author while still catching a duplicate for one reader.

I also tested the list buttons against a book that had just been removed from the database. Marking it unread, rating it and deleting it all displayed the server's “Book not found” message in the browser. The list did not change in response to those failed requests.

## Browser Network preflight

In the Chromium Network trace, `OPTIONS /api/me?evidence=preflight` sent `Origin: http://localhost:5173`, `Access-Control-Request-Method: GET` and `Access-Control-Request-Headers: authorization`. The response was `204 No Content`, with `Access-Control-Allow-Origin: http://localhost:5173`, `Access-Control-Allow-Headers: authorization` and `Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE`. Chromium then sent the GET with its bearer header and the API returned `200`. [Express CORS preflight](https://expressjs.com/en/resources/middleware/cors/#enabling-cors-pre-flight)

## MongoDB output

~~~console
$ docker compose exec -T mongo mongosh --quiet readinglist --eval 'db.users.findOne()'
{
  _id: ObjectId('6b158d9e59b2dea77041a315'),
  email: 'reader2@example.test',
  passwordHash: '$2b$12$[redacted]',
  role: 'user',
  createdAt: ISODate('2026-12-06T16:30:22.811Z'),
  updatedAt: ISODate('2026-12-06T16:30:22.811Z'),
  __v: 0
}
~~~

MongoDB stored a bcrypt hash with cost 12 in `passwordHash` and kept the user's role and timestamps. The database document has no plain `password` field. The part of the hash after the cost is redacted here.

~~~console
$ docker compose exec -T mongo mongosh --quiet readinglist --eval 'db.books.findOne()'
{
  _id: ObjectId('6b158d9e59b2dea77041a31a'),
  title: 'A Wizard of Earthsea',
  author: ObjectId('6b158d9e59b2dea77041a316'),
  owner: ObjectId('6b158d9e59b2dea77041a314'),
  year: 1968,
  genre: 'fantasy',
  read: true,
  rating: 5,
  tags: [ 'magic', 'classic' ],
  __v: 0,
  createdAt: ISODate('2026-12-06T16:30:22.821Z'),
  updatedAt: ISODate('2026-12-06T16:30:22.821Z')
}
~~~

The book stores `author` and `owner` as ObjectIds. They point to an author and a user. The API populates the author's name for the React list.

## Curl output

These responses came from the local API with the example database. The token in the login response is redacted, and the headers and lengths are from the original response. The passwords shown in the request examples are placeholders. The token shell variables stand for tokens obtained from the matching reader or administrator login.

### Register a reader

~~~console
$ curl --include -H 'Origin: http://localhost:5173' -X POST -H 'Content-Type: application/json' --data '{"email":"curl-reader-1796574759676@example.test","password":"[local password]"}' 'http://localhost:3000/api/auth/register'
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 174
ETag: W/"ae-c8Codp+Ys6OSFWOc3yALeJgbc0w"
Date: Sun, 06 Dec 2026 16:32:39 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"curl-reader-1796574759676@example.test","role":"user","createdAt":"2026-12-06T16:32:39.908Z","updatedAt":"2026-12-06T16:32:39.908Z","id":"6b158e27ea0418732cb64053"}
~~~

### Register with an extra admin role field

~~~console
$ curl --include -H 'Origin: http://localhost:5173' -X POST -H 'Content-Type: application/json' --data '{"email":"curl-role-1796574759676@example.test","password":"[local password]","role":"admin","passwordHash":"ignored"}' 'http://localhost:3000/api/auth/register'
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 172
ETag: W/"ac-ELx7x5LpS5826ZI0uBRFE8FJ/ZQ"
Date: Sun, 06 Dec 2026 16:32:40 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"curl-role-1796574759676@example.test","role":"user","createdAt":"2026-12-06T16:32:40.140Z","updatedAt":"2026-12-06T16:32:40.140Z","id":"6b158e28ea0418732cb64054"}
~~~

### Reject a duplicate email

~~~console
$ curl --include -H 'Origin: http://localhost:5173' -X POST -H 'Content-Type: application/json' --data '{"email":" CURL-READER-1796574759676@EXAMPLE.TEST ","password":"[local password]"}' 'http://localhost:3000/api/auth/register'
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 44
ETag: W/"2c-mU2tpSBI6Ilg2rSDTxZoZ3Pt0QA"
Date: Sun, 06 Dec 2026 16:32:40 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"This email is already registered"}
~~~

### Reject an invalid email

~~~console
$ curl --include -H 'Origin: http://localhost:5173' -X POST -H 'Content-Type: application/json' --data '{"email":"invalid-email","password":"[local password]"}' 'http://localhost:3000/api/auth/register'
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 39
ETag: W/"27-7wBqbEJA8Gs1lohhZDpHVb4Lplw"
Date: Sun, 06 Dec 2026 16:32:40 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Enter a valid email address"}
~~~

### Log in with an uppercase email

~~~console
$ curl --include -H 'Origin: http://localhost:5173' -X POST -H 'Content-Type: application/json' --data '{"email":"READER1@EXAMPLE.TEST","password":"[local password]"}' 'http://localhost:3000/api/auth/login'
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 344
ETag: W/"158-M07TV/41Vjjwf1nYN5uElhY0hk0"
Date: Sun, 06 Dec 2026 16:32:40 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"token":"[redacted]","user":{"email":"reader1@example.test","role":"user","createdAt":"2026-12-06T16:30:22.810Z","updatedAt":"2026-12-06T16:30:22.810Z","id":"6b158d9e59b2dea77041a314"}}
~~~

### Reject a wrong password

~~~console
$ curl --include -H 'Origin: http://localhost:5173' -X POST -H 'Content-Type: application/json' --data '{"email":"reader1@example.test","password":"[local password]"}' 'http://localhost:3000/api/auth/login'
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-3YG4LRpklFolV4uVOnUIRm2hZA0"
Date: Sun, 06 Dec 2026 16:32:41 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
~~~

### Reject an unknown email

~~~console
$ curl --include -H 'Origin: http://localhost:5173' -X POST -H 'Content-Type: application/json' --data '{"email":"missing-1796574759676@example.test","password":"[local password]"}' 'http://localhost:3000/api/auth/login'
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-3YG4LRpklFolV4uVOnUIRm2hZA0"
Date: Sun, 06 Dec 2026 16:32:41 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
~~~

### Read the current user

~~~console
$ curl --include -H 'Origin: http://localhost:5173' -H "Authorization: Bearer $READER1_TOKEN" 'http://localhost:3000/api/me'
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 156
ETag: W/"9c-76Chi5o+DrSIwm40L4YVbgHU/C8"
Date: Sun, 06 Dec 2026 16:32:41 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"reader1@example.test","role":"user","createdAt":"2026-12-06T16:30:22.810Z","updatedAt":"2026-12-06T16:30:22.810Z","id":"6b158d9e59b2dea77041a314"}
~~~

### Reject a request with no token

~~~console
$ curl --include -H 'Origin: http://localhost:5173' 'http://localhost:3000/api/me'
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Sun, 06 Dec 2026 16:32:41 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
~~~

### Reject a token with a changed role

~~~console
$ curl --include -H 'Origin: http://localhost:5173' -H "Authorization: Bearer $TAMPERED_TOKEN" 'http://localhost:3000/api/me'
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Sun, 06 Dec 2026 16:32:41 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
~~~

### Reject the one-second token after expiry

~~~console
$ curl --include -H 'Origin: http://localhost:5173' -H "Authorization: Bearer $EXPIRED_TOKEN" 'http://localhost:3000/api/me'
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 35
ETag: W/"23-5acMW0iwqotvKDNixkkFKwa08HY"
Date: Sun, 06 Dec 2026 16:32:42 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Authentication required"}
~~~

### Hide a book from a different owner

~~~console
$ curl --include -H 'Origin: http://localhost:5173' -H "Authorization: Bearer $READER2_TOKEN" 'http://localhost:3000/api/books/6b158d9e59b2dea77041a31a'
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Sun, 06 Dec 2026 16:32:42 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
~~~

### Reject a missing JSON body

~~~console
$ curl --include -H 'Origin: http://localhost:5173' -X POST -H "Authorization: Bearer $READER1_TOKEN" 'http://localhost:3000/api/books'
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 50
ETag: W/"32-8a4BGAKJDNItTyLOO6BE8H/JglY"
Date: Sun, 06 Dec 2026 16:32:42 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"The request body must be a JSON object"}
~~~

### Ignore the owner field supplied on create

~~~console
$ curl --include -H 'Origin: http://localhost:5173' -X POST -H "Authorization: Bearer $READER1_TOKEN" -H 'Content-Type: application/json' --data '{"title":"Curl ownership check 1796574759676","year":2024,"author":"6b158d9e59b2dea77041a316","genre":"history","owner":"6b158d9e59b2dea77041a315"}' 'http://localhost:3000/api/books'
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Location: /api/books/6b158e2aea0418732cb64056
Content-Type: application/json; charset=utf-8
Content-Length: 328
ETag: W/"148-uMNLJmqmyNVixrLAq/k5fPQKZIg"
Date: Sun, 06 Dec 2026 16:32:42 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Curl ownership check 1796574759676","author":{"name":"Ursula K. Le Guin","id":"6b158d9e59b2dea77041a316"},"owner":"6b158d9e59b2dea77041a314","year":2024,"genre":"history","read":false,"rating":null,"tags":[],"createdAt":"2026-12-06T16:32:42.586Z","updatedAt":"2026-12-06T16:32:42.586Z","id":"6b158e2aea0418732cb64056"}
~~~

### Ignore unknown fields in a book patch

~~~console
$ curl --include -H 'Origin: http://localhost:5173' -X PATCH -H "Authorization: Bearer $READER1_TOKEN" -H 'Content-Type: application/json' --data '{"owner":"6b158d9e59b2dea77041a315","unknown":true}' 'http://localhost:3000/api/books/6b158e2aea0418732cb64056'
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 328
ETag: W/"148-uMNLJmqmyNVixrLAq/k5fPQKZIg"
Date: Sun, 06 Dec 2026 16:32:42 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Curl ownership check 1796574759676","author":{"name":"Ursula K. Le Guin","id":"6b158d9e59b2dea77041a316"},"owner":"6b158d9e59b2dea77041a314","year":2024,"genre":"history","read":false,"rating":null,"tags":[],"createdAt":"2026-12-06T16:32:42.586Z","updatedAt":"2026-12-06T16:32:42.586Z","id":"6b158e2aea0418732cb64056"}
~~~

### Reject author deletion by a regular reader

~~~console
$ curl --include -H 'Origin: http://localhost:5173' -X DELETE -H "Authorization: Bearer $READER1_TOKEN" 'http://localhost:3000/api/authors/6b158e2aea0418732cb6405a'
HTTP/1.1 403 Forbidden
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 49
ETag: W/"31-tOIbbMEhPTFcjU/BM6gto+l5irk"
Date: Sun, 06 Dec 2026 16:32:42 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"You do not have permission to do this"}
~~~

### Let the administrator delete the unused author

~~~console
$ curl --include -H 'Origin: http://localhost:5173' -X DELETE -H "Authorization: Bearer $ADMIN_TOKEN" 'http://localhost:3000/api/authors/6b158e2aea0418732cb6405a'
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Date: Sun, 06 Dec 2026 16:32:42 GMT
Connection: keep-alive
Keep-Alive: timeout=5
~~~

### Keep an author who still has books

~~~console
$ curl --include -H 'Origin: http://localhost:5173' -X DELETE -H "Authorization: Bearer $ADMIN_TOKEN" 'http://localhost:3000/api/authors/6b158d9e59b2dea77041a316'
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 39
ETag: W/"27-2HbbHal22hg7G3pEwl3ikKKyG6s"
Date: Sun, 06 Dec 2026 16:32:42 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"This author still has books"}
~~~

### Read the first reader's statistics

~~~console
$ curl --include -H 'Origin: http://localhost:5173' -H "Authorization: Bearer $READER1_TOKEN" 'http://localhost:3000/api/stats'
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 97
ETag: W/"61-6Dxca/agsxRrRjWTN/rMGg/ERdA"
Date: Sun, 06 Dec 2026 16:32:42 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":5,"read":2,"unread":3,"averageRating":5,"byGenre":{"science":1,"fantasy":3,"fiction":1}}
~~~

### Read the second reader's statistics

~~~console
$ curl --include -H 'Origin: http://localhost:5173' -H "Authorization: Bearer $READER2_TOKEN" 'http://localhost:3000/api/stats'
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 85
ETag: W/"55-uhGQENZxUoae6j5tE6FKxZzD+9M"
Date: Sun, 06 Dec 2026 16:32:42 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":3,"read":2,"unread":1,"averageRating":4,"byGenre":{"fiction":2,"science":1}}
~~~
