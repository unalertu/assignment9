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

## Test output

The requests below were captured from the running API with the local MongoDB container.

### List books with genre, read status and a page size of one

~~~console
$ curl --include 'http://localhost:3000/api/books?genre=fantasy&read=false&limit=1'
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
X-Total-Count: 2
Content-Type: application/json; charset=utf-8
Content-Length: 283
ETag: W/"11b-rkaxmej4zQz6ilV9JXL9G7As1tU"
Date: Mon, 30 Nov 2026 10:49:05 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"title":"Storm Front","author":{"name":"Jim Butcher","id":"6b0d54039cd6acf75f7ca667"},"year":2000,"genre":"fantasy","read":false,"rating":null,"tags":["magic","mystery"],"createdAt":"2026-11-30T10:46:27.206Z","updatedAt":"2026-11-30T10:46:27.206Z","id":"6b0d54039cd6acf75f7ca66c"}]
~~~

### Get a book with its author

~~~console
$ curl --include 'http://localhost:3000/api/books/6b0d54039cd6acf75f7ca66c'
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 281
ETag: W/"119-qm/82VDolPGShuzIuOdB6QzOhws"
Date: Mon, 30 Nov 2026 10:49:05 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Storm Front","author":{"name":"Jim Butcher","id":"6b0d54039cd6acf75f7ca667"},"year":2000,"genre":"fantasy","read":false,"rating":null,"tags":["magic","mystery"],"createdAt":"2026-11-30T10:46:27.206Z","updatedAt":"2026-11-30T10:46:27.206Z","id":"6b0d54039cd6acf75f7ca66c"}
~~~

### Statistics before adding a book

~~~console
$ curl --include 'http://localhost:3000/api/stats'
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 99
ETag: W/"63-/CKUICZaTkG4YhGbkKMecndFGp4"
Date: Mon, 30 Nov 2026 10:49:05 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":8,"read":4,"unread":4,"averageRating":4.7,"byGenre":{"science":2,"fantasy":3,"fiction":3}}
~~~

### Create a book

~~~console
$ curl --include -X POST -H 'Content-Type: application/json' --data-binary '{"title":"  Small Favor  ","author":"6b0d54039cd6acf75f7ca667","year":2008,"genre":"fantasy","read":true,"rating":3,"tags":[" Magic ","SERIES"]}' 'http://localhost:3000/api/books'
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Location: /api/books/6b0d54a1a8605e7cda8db020
Content-Type: application/json; charset=utf-8
Content-Length: 276
ETag: W/"114-Wu5WPJ2lwHU5uOnYnTfqWEij+o8"
Date: Mon, 30 Nov 2026 10:49:05 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Small Favor","author":{"name":"Jim Butcher","id":"6b0d54039cd6acf75f7ca667"},"year":2008,"genre":"fantasy","read":true,"rating":3,"tags":["magic","series"],"createdAt":"2026-11-30T10:49:05.878Z","updatedAt":"2026-11-30T10:49:05.878Z","id":"6b0d54a1a8605e7cda8db020"}
~~~

### Invalid book body with field messages

~~~console
$ curl --include -X POST -H 'Content-Type: application/json' --data-binary '{"title":"   ","author":"6b0d54039cd6acf75f7ca667","year":900,"genre":"comedy"}' 'http://localhost:3000/api/books'
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 187
ETag: W/"bb-7j8xFTP9yZxjZNedBgJ8wS6Sj6U"
Date: Mon, 30 Nov 2026 10:49:05 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Path `title` is required.","Path `year` (900) is less than minimum allowed value (1000).","`comedy` is not a valid enum value for path `genre`."]}
~~~

### Rating on an unread book

~~~console
$ curl --include -X PATCH -H 'Content-Type: application/json' --data-binary '{"rating":4}' 'http://localhost:3000/api/books/6b0d54039cd6acf75f7ca66c'
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 87
ETag: W/"57-1FTH0fuEtX1aK3DeOl7FIp6RohA"
Date: Mon, 30 Nov 2026 10:49:05 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Only books marked as read can have a rating"]}
~~~

### Malformed book id

~~~console
$ curl --include 'http://localhost:3000/api/books/abc'
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 52
ETag: W/"34-2F9RTgPenTsZ7PN5CfAJCscS8cc"
Date: Mon, 30 Nov 2026 10:49:05 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid id. Use a 24-character ObjectId."}
~~~

### Valid book id with no match

~~~console
$ curl --include 'http://localhost:3000/api/books/000000000000000000000000'
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 30 Nov 2026 10:49:05 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
~~~

### Book with an author id that does not exist

~~~console
$ curl --include -X POST -H 'Content-Type: application/json' --data-binary '{"title":"Missing Author","author":"000000000000000000000000","year":2002}' 'http://localhost:3000/api/books'
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 61
ETag: W/"3d-yAOZwL5u17m1BVKgqFaivoGSs0s"
Date: Mon, 30 Nov 2026 10:49:05 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Author does not exist. Choose an existing author."}
~~~

### Duplicate book with different letter case

~~~console
$ curl --include -X POST -H 'Content-Type: application/json' --data-binary '{"title":"small FAVOR","author":"6b0d54039cd6acf75f7ca667","year":2008,"genre":"fantasy","read":true,"rating":3,"tags":[" Magic ","SERIES"]}' 'http://localhost:3000/api/books'
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 60
ETag: W/"3c-YJy0XpDp5agPe/8cl8QkvyagI8A"
Date: Mon, 30 Nov 2026 10:49:06 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"A book with this title and author already exists"}
~~~

### Delete an author who still has books

~~~console
$ curl --include -X DELETE 'http://localhost:3000/api/authors/6b0d54039cd6acf75f7ca667'
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 39
ETag: W/"27-2HbbHal22hg7G3pEwl3ikKKyG6s"
Date: Mon, 30 Nov 2026 10:49:06 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"This author still has books"}
~~~

### Statistics after adding the book

~~~console
$ curl --include 'http://localhost:3000/api/stats'
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 99
ETag: W/"63-3b03n/FjQPx365U7WuRfYvICUJk"
Date: Mon, 30 Nov 2026 10:49:06 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":9,"read":5,"unread":4,"averageRating":4.3,"byGenre":{"fiction":3,"fantasy":4,"science":2}}
~~~

### Turn a rated book unread without clearing rating

~~~console
$ curl --include -X PATCH -H 'Content-Type: application/json' --data-binary '{"read":false}' 'http://localhost:3000/api/books/6b0d54a1a8605e7cda8db020'
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 87
ETag: W/"57-1FTH0fuEtX1aK3DeOl7FIp6RohA"
Date: Mon, 30 Nov 2026 10:49:06 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Only books marked as read can have a rating"]}
~~~

### Replace a book and reset omitted fields

~~~console
$ curl --include -X PUT -H 'Content-Type: application/json' --data-binary '{"title":"Small Favor","author":"6b0d54039cd6acf75f7ca667","year":2008}' 'http://localhost:3000/api/books/6b0d54a1a8605e7cda8db020'
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 262
ETag: W/"106-mJI4S0dxo7vgdrg9rVXuaobK6r0"
Date: Mon, 30 Nov 2026 10:49:06 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Small Favor","author":{"name":"Jim Butcher","id":"6b0d54039cd6acf75f7ca667"},"year":2008,"genre":"other","read":false,"rating":null,"tags":[],"createdAt":"2026-11-30T10:49:05.878Z","updatedAt":"2026-11-30T10:49:06.133Z","id":"6b0d54a1a8605e7cda8db020"}
~~~

### Delete the new book

~~~console
$ curl --include -X DELETE 'http://localhost:3000/api/books/6b0d54a1a8605e7cda8db020'
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Date: Mon, 30 Nov 2026 10:49:06 GMT
Connection: keep-alive
Keep-Alive: timeout=5
~~~

### Delete the same book again

~~~console
$ curl --include -X DELETE 'http://localhost:3000/api/books/6b0d54a1a8605e7cda8db020'
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 30 Nov 2026 10:49:06 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
~~~

### Malformed JSON

~~~console
$ curl --include -X POST -H 'Content-Type: application/json' --data-binary '{"title":' 'http://localhost:3000/api/books'
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 40
ETag: W/"28-0K10ULgDokGAqOMOBZpUejepY2o"
Date: Mon, 30 Nov 2026 10:49:06 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid JSON in request body"}
~~~

### Repeated query parameter

~~~console
$ curl --include 'http://localhost:3000/api/books?genre=fiction&genre=history'
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 38
ETag: W/"26-lxepMkDRVvPlaLI1MymRjo2aMRU"
Date: Mon, 30 Nov 2026 10:49:06 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"genre must not be repeated"}
~~~

### Unmatched API path

~~~console
$ curl --include 'http://localhost:3000/api/missing'
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count
Content-Type: application/json; charset=utf-8
Content-Length: 21
ETag: W/"15-bm7tJgu8FHlq5QU+Y6gDxOGPfRc"
Date: Mon, 30 Nov 2026 10:49:06 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Not found"}
~~~

### Inspect one book

~~~console
$ docker compose exec -T mongo mongosh readinglist --quiet --eval 'db.books.findOne()'
{
  _id: ObjectId('6b0d54039cd6acf75f7ca66a'),
  title: 'A Wizard of Earthsea',
  author: ObjectId('6b0d54039cd6acf75f7ca666'),
  year: 1968,
  genre: 'fantasy',
  read: true,
  rating: 5,
  tags: [ 'magic', 'classic' ],
  __v: 0,
  createdAt: ISODate('2026-11-30T10:46:27.206Z'),
  updatedAt: ISODate('2026-11-30T10:46:27.206Z')
}
~~~

The book stores an ObjectId in its author field. The tags are strings in the same document.

### Inspect one author

~~~console
$ docker compose exec -T mongo mongosh readinglist --quiet --eval 'db.authors.findOne()'
{
  _id: ObjectId('6b0d54039cd6acf75f7ca666'),
  name: 'Ursula K. Le Guin',
  born: 1929,
  __v: 0,
  createdAt: ISODate('2026-11-30T10:46:27.201Z'),
  updatedAt: ISODate('2026-11-30T10:46:27.201Z')
}
~~~

The author's name and birth year live in the authors collection. The book can point to this document by its _id.

### Inspect book indexes

~~~console
$ docker compose exec -T mongo mongosh readinglist --quiet --eval 'db.books.getIndexes()'
[
  { v: 2, key: { _id: 1 }, name: '_id_' },
  {
    v: 2,
    key: { title: 1, author: 1 },
    name: 'unique_title_author',
    unique: true,
    collation: {
      locale: 'en',
      caseLevel: false,
      caseFirst: 'off',
      strength: 2,
      numericOrdering: false,
      alternate: 'non-ignorable',
      maxVariable: 'punct',
      normalization: false,
      backwards: false,
      version: '57.1'
    }
  }
]
~~~

The index named unique_title_author uses title and author together. Its collation compares titles without treating capital and lowercase letters as different.
