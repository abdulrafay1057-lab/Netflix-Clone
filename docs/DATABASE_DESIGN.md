# Database design

Netflix Clone is an independent university project and is not affiliated with Netflix. It uses MongoDB with Mongoose and has three course collections: `users`, `titles`, and `watchlists`. Milestone E verified these schemas and indexes against a local MongoDB 9.0.8 replica set. Milestone F.4 also verified the isolated Netflix Clone Atlas connection and required unique indexes; the user separately reports Compass data and relationship checks. See [COMPASS_GUIDE.md](COMPASS_GUIDE.md) and [TESTING.md](TESTING.md) for the evidence boundaries.

## Relationship diagram

```text
users (1) ────< watchlists >──── (1) titles
                       each saved entry belongs to one user and one title
```

## Collections and rules

### `users`

| Field | BSON type | Rules |
|---|---|---|
| `_id` | ObjectId | MongoDB generated primary key |
| `name` | String | Required, trimmed, 2–60 characters |
| `email` | String | Required, trimmed, lowercase, valid email shape, unique, max 254 |
| `passwordHash` | String | Required, bcrypt hash only, omitted from ordinary queries |
| `role` | String | `user` or `admin`; public registrations always set `user` |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

Example (hash intentionally abbreviated for documentation):

```javascript
{ _id: ObjectId("665000000000000000000001"), name: "Demo Reader 01",
  email: "demo-reader-01@screen-shelf.local", passwordHash: "$2b$12$…",
  role: "user", createdAt: ISODate("2026-12-07T00:00:00Z") }
```

### `titles`

| Field | BSON type | Rules |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `title` | String | Required, trimmed, 1–120 characters |
| `slug` | String | Required, lowercase, unique |
| `type` | String | Required enum: `movie` or `tv` |
| `description` | String | Required, 10–2,000 characters |
| `releaseYear` | Number | Integer in the course-era range 1888–2100 |
| `genres` | Array<String> | 1–8 values; each max 40 characters |
| `cast` | Array<String> | Optional, max 20 values |
| `ageRating` | String | Allowed rating enum, defaults to `NR` |
| `durationMinutes` | Number | Required integer for movies; 1–600; omitted for TV |
| `seasons` | Number | Required integer for TV; 1–100; omitted for movies |
| `posterPath`, `backdropPath` | String | `/images/name.jpg` only |
| `trailerVideoId` | String | Optional 11-character YouTube ID |
| `officialTrailerUrl` | String | Optional HTTPS YouTube URL |
| `trailerVerified` | Boolean | Defaults false; true requires a trailer reference |
| `featured`, `trending` | Boolean | Defaults false |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

Indexes: unique `slug`; text index on `title` and `genres`; compound `{ type: 1, releaseYear: -1 }` for catalogue pages.

Example:

```javascript
{ title: "Damsel", slug: "damsel", type: "movie", releaseYear: 2024,
  genres: ["Fantasy", "Adventure"], ageRating: "PG-13", durationMinutes: 110,
  posterPath: "/images/damsel.jpg", trailerVideoId: "iM150ZWovZM",
  officialTrailerUrl: "https://www.youtube.com/watch?v=iM150ZWovZM",
  trailerVerified: true, featured: false, trending: true }
```

### `watchlists`

| Field | BSON type | Rules |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `user` | ObjectId | Required reference to `users._id` |
| `title` | ObjectId | Required reference to `titles._id` |
| `addedAt` | Date | Defaults to current time |

Compound unique index `{ user: 1, title: 1 }` prevents saving a title twice. When an administrator deletes a title, associated watchlist links are removed. Example: `{ user: ObjectId("665000000000000000000001"), title: ObjectId("665000000000000000000010"), addedAt: ISODate("2026-12-07T00:00:00Z") }`.

## Sample data and Compass submission

`npm run seed` prepares a course set of 10 titles (five movies, five TV shows), five users, and five watchlist references in a disposable development database. `npm run seed:expanded` selects all 17 title definitions while retaining five demo users and five links. Both modes skip matching records, never update/delete existing rows, and do not reduce a pre-populated database. They refuse to run unless `NODE_ENV=development`, the configured URI points to a loopback host and a database whose name includes `dev`, `SEED_DATABASE_NAME` exactly matches the URI database name, and `CONFIRM_DEVELOPMENT_SEED=I_AM_SEEDING_<database-name>` is set. Never use course or production data for development seeding. Newly generated user password hashes have no exposed credentials. **The application connection guard also rejects every remote database except `netflix_clone_db` on the `netflix-clone-cluster` Atlas host; the seed validator is local-only. Do not run either seed against `netflix_clone_db`; course records remain a separate manual task.**

PowerShell Compass preparation example: set `NODE_ENV`, `MONGODB_URI`, `SEED_DATABASE_NAME`, and `CONFIRM_DEVELOPMENT_SEED` as shown in the README, then run `npm run seed` only against an explicitly disposable development database. The standalone sanitized samples are made with `npm run samples:compass` and saved in `docs/compass/`: import `users.sample.json` and `titles.sample.json` before `watchlists.sample.json`. Compass JSON import supports Extended JSON `$oid` values. These files are sample preparation, not proof the manual Compass exercise was performed. The manual exercise requires importing/creating and inspecting records with the student's own Compass session and capturing genuine screenshots. No fake `sessions` rows are supplied; `connect-mongo` creates session documents after real authentication. The course's three application collections are `users`, `titles`, and `watchlists`.

To inspect through Compass, choose either manual import from the sanitized JSON files or the authorized course seed on your own disposable development database. Inspect collection documents, references, and indexes; run filters in `DATABASE_QUERIES.md`; capture genuine screenshots of each collection, a filtered title query, and a populated watchlist. Never include credentials in screenshots. Atlas access and screenshots remain pending.

### Milestone E local results (2026-12-07)

The isolated instance uses replica set `screenShelfTestRs`, binds only to `127.0.0.1:27019`, stores files under `%LOCALAPPDATA%\ScreenShelf-Mongo-Test\data` and logs under `%LOCALAPPDATA%\ScreenShelf-Mongo-Test\logs`, and runs MongoDB 9.0.8. It is separate from the default MongoDB service on 27017 and the other project's replica set on 27018. `hello` reported this node as `PRIMARY`; Mongoose transactions and MongoStore session persistence succeeded.

| Local database | Users | Titles | Watchlists | Watchlist refs valid |
|---|---:|---:|---:|---:|
| `screen_shelf_test` after teardown | 0 | 0 | 0 | 0 |
| `screen_shelf_seed_dev` (default) | 5 | 10 (5 movies, 5 TV) | 5 | 5 |
| `screen_shelf_expanded_dev` | 5 | 17 | 5 | 5 |

Both seed modes were run twice. The second run reported zero new users and links, and the code reports that no existing records were deleted or overwritten. All seeded titles referenced poster paths in the expected `/images/<name>.jpg` form and 11-character trailer IDs; playback was not tested. The test database's actual indexes include unique `users.email_1`, `titles.slug_1`, and `watchlists.user_1_title_1`, plus the declared title text and type/year indexes. Exact setup and test commands are in `TESTING.md`.

### Consistency when saving and deleting

Both adding a title to a watchlist and deleting the title use MongoDB transactions. A save increments the title document's `__v` field inside its transaction before inserting the user's link. A delete writes the title and removes its links in the same transaction. Those writes make a save and delete contend on the same title document: MongoDB retries one transaction, so the save either finishes before the delete (and its link is deleted), or retries after deletion and reports that the title is missing. The unique `{ user: 1, title: 1 }` index is the final duplicate guard. Duplicate-key errors count as an already-saved result only when the error names that expected index and the matching row is confirmed. Transactions require a replica set; the code has no non-transactional fallback.

The local suite passed 120 overlapping saves (12 calls in each of 10 rounds), alternating initial save/delete call order in 10 save/delete rounds, administrator deletion of a title with two user links, and an injected failure after both delete writes were staged. MongoDB showed the title and original link still present after rollback, and no orphan after successful deletes/races. These bounded runs do not exhaust every scheduler or network failure and do not substitute for the course Atlas demonstration.

### Existing Better Call Saul poster paths

The shipped poster file is now `public/images/better_call_saul.jpg`. Existing databases may still store `/images/better_call_soul.jpg`. This milestone did not modify any database. If a database contains that old value, first back it up and inspect the affected records, then update only those title documents in Compass using filter `{ posterPath: "/images/better_call_soul.jpg" }` and update `{ $set: { posterPath: "/images/better_call_saul.jpg" } }`. Verify the new asset path before applying the change.
