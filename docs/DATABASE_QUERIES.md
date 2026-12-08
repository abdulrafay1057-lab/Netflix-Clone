# MongoDB Compass query and CRUD exercise

Use these examples after manually populating `netflix_clone_db` in Compass. The expected outcomes below are derived from the prepared course sample files, not from an Atlas query; the Atlas connection was verified in Milestone F.4, but these query exercises were not run as part of that smoke check. Sample ObjectIds are fixed values in `docs/compass/*.sample.json`.

In Compass, select a collection, enter the MongoDB expression into **Filter**, optionally enter the listed documents under **Options → Sort** and **Project**, then click **Find**. Field names and case matter (`genres`, `releaseYear`, `trailerVideoId`, `user`, `title`). Compass query expressions use shell notation such as `ObjectId("...")`.

## Read queries

| Purpose / collection | Filter | Sort | Projection | Expected result from samples | Equivalent Mongoose |
|---|---|---|---|---|---|
| All titles — `titles` | `{}` | `{}` | `{}` | 10 documents | `Title.find({})` |
| Movies — `titles` | `{ type: "movie" }` | `{ title: 1 }` | `{ title: 1, type: 1, releaseYear: 1 }` | 5 movies | `Title.find({ type: 'movie' }).sort({ title: 1 }).select('title type releaseYear')` |
| TV shows — `titles` | `{ type: "tv" }` | `{ title: 1 }` | `{ title: 1, type: 1, releaseYear: 1 }` | 5 TV titles | `Title.find({ type: 'tv' }).sort({ title: 1 }).select('title type releaseYear')` |
| Action genre — `titles` | `{ genres: "Action" }` | `{ title: 1 }` | `{ title: 1, type: 1, genres: 1 }` | 4: Extraction 2, Atlas, Venom, The Witcher | `Title.find({ genres: 'Action' }).sort({ title: 1 }).select('title type genres')` |
| Released after 2020 — `titles` | `{ releaseYear: { $gt: 2020 } }` | `{ releaseYear: -1, title: 1 }` | `{ title: 1, releaseYear: 1, type: 1 }` | 5: Damsel, Atlas, Wednesday, Squid Game, Extraction 2 | `Title.find({ releaseYear: { $gt: 2020 } }).sort({ releaseYear: -1, title: 1 }).select('title releaseYear type')` |
| Trending — `titles` | `{ trending: true }` | `{ title: 1 }` | `{ title: 1, trending: 1 }` | 5: Extraction 2, Damsel, Stranger Things, Wednesday, Squid Game | `Title.find({ trending: true }).sort({ title: 1 }).select('title trending')` |
| Featured — `titles` | `{ featured: true }` | `{}` | `{ title: 1, featured: 1 }` | 1: Extraction 2 | `Title.find({ featured: true }).select('title featured')` |
| Specific title — `titles` | `{ slug: "damsel" }` | `{}` | `{ title: 1, slug: 1, type: 1, releaseYear: 1 }` | Damsel, one document | `Title.findOne({ slug: 'damsel' }).select('title slug type releaseYear')` |
| ObjectId lookup — `titles` | `{ _id: ObjectId("665000000000000000000001") }` | `{}` | `{ title: 1, slug: 1, type: 1 }` | Extraction 2, one document | `Title.findById('665000000000000000000001').select('title slug type')` |
| One user's watchlist — `watchlists` | `{ user: ObjectId("665000000000000000000065") }` | `{ addedAt: -1 }` | `{ user: 1, title: 1, addedAt: 1 }` | 1 link: Course Reader 01 → Extraction 2 | `Watchlist.find({ user: '665000000000000000000065' }).sort({ addedAt: -1 }).populate('title', 'title slug type')` |

The title sample IDs are `...0001` through `...000a`; the user IDs are `...0065` through `...0069`. Copy complete 24-character IDs from the JSON rather than typing the ellipses. Keep `_id` out of public screenshots if the instructor asks to avoid identifiers.

## Sorting, projection and limit

| Goal / collection | Filter | Sort | Projection | Expected result | Equivalent Mongoose |
|---|---|---|---|---|---|
| Alphabetical titles — `titles` | `{}` | `{ title: 1 }` | `{ title: 1, type: 1 }` | All 10 ordered A→Z | `Title.find({}).sort({ title: 1 }).select('title type')` |
| Newest first — `titles` | `{}` | `{ releaseYear: -1, title: 1 }` | `{ title: 1, releaseYear: 1 }` | Damsel and Atlas (2024) appear before the 2023 titles | `Title.find({}).sort({ releaseYear: -1, title: 1 }).select('title releaseYear')` |
| Safe public user fields — `users` | `{}` | `{ email: 1 }` | `{ name: 1, email: 1, role: 1, _id: 0 }` | 5 synthetic users; excludes `passwordHash` | `User.find({}).sort({ email: 1 }).select('name email role -_id')` |
| First three titles — `titles` | `{}` | `{ title: 1 }` | `{ title: 1, type: 1 }` | 3 alphabetical results | `Title.find({}).sort({ title: 1 }).select('title type').limit(3)` |

Avoid the mixed inclusion/exclusion projection `{ passwordHash: 0, name: 1 }`; the inclusion-only user projection above both selects the public fields and omits the hash. Do not screenshot user documents in the default unprojected view.

## Show the watchlist relationships

1. In `watchlists`, filter `{ user: ObjectId("665000000000000000000065") }`. The sample record should contain `user: ...0065` and `title: ...0001`.
2. In `users`, filter `{ _id: ObjectId("665000000000000000000065") }` to verify the referenced person is Course Reader 01. In `titles`, filter `{ _id: ObjectId("665000000000000000000001") }` to verify Extraction 2. MongoDB stores the references as ObjectIds; these collections are related by those values.
3. Optional Compass Aggregations example, starting in `watchlists`:

```javascript
[
  { $match: { user: ObjectId("665000000000000000000065") } },
  { $lookup: { from: "users", localField: "user", foreignField: "_id", as: "userRecord" } },
  { $unwind: "$userRecord" },
  { $lookup: { from: "titles", localField: "title", foreignField: "_id", as: "titleRecord" } },
  { $unwind: "$titleRecord" },
  { $project: { _id: 0, addedAt: 1, "userRecord.name": 1, "userRecord.email": 1, "titleRecord.title": 1, "titleRecord.type": 1 } }
]
```

Expected sample output: Course Reader 01, `course-reader-01@example.edu`, Extraction 2, type `movie`. Equivalent Mongoose:

```javascript
Watchlist.find({ user: '665000000000000000000065' })
  .populate('user', 'name email role')
  .populate('title', 'title type slug');
```

## Temporary CRUD demonstration

This is a mutating Atlas exercise. First capture the initial 10-title count and get explicit authorization before running it. If the database is not exactly the intended course dataset, stop. Use a unique suffix in the slug and filter by that exact slug for every action; do not delete a course title.

Create one temporary movie through Compass **Insert Document** in `titles`:

```javascript
{
  title: "Compass Demo Temporary",
  slug: "compass-demo-temp-<your-unique-suffix>",
  type: "movie",
  description: "Temporary document for the Compass CRUD exercise.",
  releaseYear: 2026,
  genres: ["Drama"],
  durationMinutes: 90,
  posterPath: "/images/damsel.jpg",
  trailerVerified: false,
  featured: false,
  trending: false
}
```

Then verify, update, verify, and remove only that temporary document:

| Step | Collection | Filter | Update | Expected | Mongoose equivalent |
|---|---|---|---|---|---|
| Insert | `titles` | (document above) | — | 11 titles temporarily | `Title.create({ title, slug, type: 'movie', description, releaseYear: 2026, genres: ['Drama'], durationMinutes: 90, posterPath: '/images/damsel.jpg' })` |
| Retrieve | `titles` | `{ slug: "compass-demo-temp-<your-unique-suffix>" }` | — | Exactly the temporary document | `Title.findOne({ slug })` |
| Update | `titles` | same unique slug | `{ $set: { featured: true } }` | `featured` becomes `true` | `Title.findOneAndUpdate({ slug }, { $set: { featured: true } }, { new: true, runValidators: true })` |
| Delete | `titles` | same unique slug | — | No match; count returns to 10 | `Title.findOneAndDelete({ slug })` |

In Compass, verify the update before deleting and confirm the 10 course titles remain. Never use an empty filter in a delete operation. These operations have not been run against Atlas.

## Application search versus Compass query filters

The application API also checks title/genre text with case-insensitive, escaped patterns and caps results. Those API behaviors passed against real local MongoDB in Milestone E. They are not a substitute for the Compass queries above. Browser-side live search, Atlas performance, and the Atlas-backed application remain unverified until those manual checks are complete.

See [COMPASS_GUIDE.md](COMPASS_GUIDE.md) for the current Atlas setup, document insertion, index, connection and screenshot instructions.
