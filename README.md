# Reading List - Assignment 10

The Reading List now stores books and authors in MongoDB. Each book has one author and can have up to five tags. The React app uses the same Express API for the list, forms and statistics.

## Run the app

Use Node.js 26 LTS and Docker with the Compose plugin. [Node.js releases](https://nodejs.org/en/about/previous-releases)

Start MongoDB from the repository root.

~~~sh
docker compose up -d
~~~

MongoDB listens on `127.0.0.1:27017`. Docker keeps the database in the `mongo_data` volume.

Open a terminal in `server/` and run these commands.

~~~sh
npm ci
cp .env.example .env
npm run seed
npm run dev
~~~

The seed command clears the current books and authors before adding eight books and four authors. Run it when you want to start with the example data. You can also start the API with `npm start`.

Open a second terminal in `client/` and run these commands.

~~~sh
npm ci
cp .env.example .env
npm run dev
~~~

In PowerShell, use `Copy-Item .env.example .env` for the copy command. Open `http://localhost:5173` in the browser.

### Settings

- `server/.env` sets `PORT` to `3000`, `CLIENT_ORIGIN` to `http://localhost:5173`, and `MONGODB_URI` to `mongodb://127.0.0.1:27017/readinglist` by default.
- `client/.env` sets `VITE_API_URL` to `http://localhost:3000` by default. Use the server's new URL here if you change its port.
- `.env.example` in each folder has the local settings you can copy. Keep private database URLs in `server/.env`.

### Files

- `compose.yaml` runs MongoDB. The port is published on the local machine only.
- `server/server.js` starts Express after `server/db.js` connects and the indexes are ready.
- `server/models/` holds the book and author schemas and their shared JSON transform. `server/routes/` holds the API routes and list filters.
- `server/seed.js` resets the example data.
- `client/src/api/` sends API requests through one shared fetch helper.
- `client/src/components/` has the book and author controls, filters, paging, and statistics.

### Book list and sorting

`GET /api/books` accepts `genre`, `read`, `author`, `tag`, `q`, `sort`, `order`, `page` and `limit`. It returns an array and an `X-Total-Count` header with the number of matches across all pages.

When sorting by rating, unrated books come first in ascending order and last in descending order. Their rating is `null`, which MongoDB sorts before numbers in ascending order. [MongoDB comparison and sort order](https://www.mongodb.com/docs/manual/reference/bson-type-comparison-order/)

## Reasoning questions

### 1. Persistence

The server restart kept all 8 books. Running `docker compose down` and then `docker compose up -d` also kept all 8. After using `docker compose down -v` and bringing MongoDB back up without seeding, there were 0 books and 0 authors. In `compose.yaml`, `mongo_data` is mounted at `/data/db`, and the `-v` option removes that volume. [Docker Compose down](https://docs.docker.com/reference/cli/docker/compose/down/)

### 2. Unique

Creating the same book again with different capitalization gave a `MongoServerError` with code `11000`. The unique index makes MongoDB reject the second write, while schema validators check a document's own values. The shared error handler turns that database error into HTTP `409`. [Mongoose validation](https://mongoosejs.com/docs/validation.html#the-unique-option-is-not-a-validator)

### 3. Update validators

With no options, `findByIdAndUpdate` saved `2076` as the year. After restoring `1968`, the same update with `runValidators: true` gave a `ValidationError` and the year stayed `1968`. Finding the book, applying the changes and calling `save()` lets Mongoose validate the whole document, including the relationship between `read` and `rating`. [Mongoose update validators](https://mongoosejs.com/docs/validation.html#update-validators)

### 4. Invalid id and missing id

A malformed id has the wrong format, such as `abc`. Mongoose would throw a `CastError` when casting that value for an ObjectId query, and the API checks it first and answers `400`. A well-formed id can be queried successfully, and if Mongoose returns `null` the API answers `404`. [Mongoose query casting](https://mongoosejs.com/docs/tutorials/query_casting.html)

### 5. Embedding and referencing

Tags are short strings that are read and saved with each book, so keeping them inside the book is simple. An author can have many books and can be edited in one place, so each book stores the author's id. If tags had their own descriptions and needed to be renamed across the whole library, I would give them a separate collection.

### 6. Integrity and populate

With the author's delete check temporarily removed, the delete returned `204` and the book still returned `200` with `"author": null`. On a page of ten books, Mongoose used one query to get the books and one query to get their authors together. The list endpoint sent a third query for the total matching count. [Mongoose populate](https://mongoosejs.com/docs/populate.html)

### 7. Secrets and configuration

`server/.env` contains the database URI used on this machine and is ignored by Git. The committed `server/.env.example` and `server/db.js` only contain the local example URI without credentials. A classmate can copy the example and set `MONGODB_URI` in `server/.env` to point to a different database.

## Self-study notes

- **Case-insensitive index.** The unique index includes `title` and `author`. I used a collation with strength `2` so capitalization does not make a new title for the same author. The curl example with `Small Favor` and `small FAVOR` shows the database rejecting the duplicate. [MongoDB case-insensitive indexes](https://www.mongodb.com/docs/manual/core/index-case-insensitive/)
- **Statistics.** `GET /api/stats` uses `Book.aggregate()` with `$group` for the overall counts and the per-genre counts. MongoDB calculates the average from the numeric ratings, so unrated books do not change it. [MongoDB $group](https://www.mongodb.com/docs/manual/reference/operator/aggregation/group/) · [MongoDB $avg](https://www.mongodb.com/docs/manual/reference/operator/aggregation/avg/)
- **ObjectId checks.** In a scratch check, `isValidObjectId` accepted a 12-byte Buffer and `isObjectIdOrHexString` rejected it. The routes check for a string and use `isObjectIdOrHexString`, so path ids have to be 24 hex characters. [Mongoose ObjectId helpers](https://mongoosejs.com/docs/api/mongoose.html#Mongoose.prototype.isObjectIdOrHexString())
- **Debug and populate.** I used a Mongoose debug callback to record the database operations for a ten-book page. It logged `books.find`, `books.countDocuments` and `authors.find`. [Mongoose debug option](https://mongoosejs.com/docs/api/mongoose.html#Mongoose.prototype.set())
- **Lean queries.** `lean()` gives back plain objects, so a Mongoose document's `toJSON` transform would not run. The book and author routes use documents so JSON has `id` and leaves out `_id` and `__v`. [Mongoose lean guide](https://mongoosejs.com/docs/tutorials/lean.html)
- **Docker logs.** `docker compose logs mongo` showed the database startup messages, including `Waiting for connections`. `docker compose logs -f mongo` follows the new messages as they appear. [Docker Compose logs](https://docs.docker.com/reference/cli/docker/compose/logs/)

## Challenges

The rating check needed to work even when a PATCH only changed `read`. I tested a PATCH that only set read to false on a rated book. The API rejected it and kept the old value. Paging also needed a second check after deleting the only book on the last page, so the client uses the new total to return to an available page.
