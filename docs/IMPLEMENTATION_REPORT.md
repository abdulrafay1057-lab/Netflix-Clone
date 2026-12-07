# Milestone C implementation report

## 1. Overall verdict

**PASS WITH CONDITIONS.** The source corrections, seed preparation, sample files, documentation and available local checks are complete. Real transaction/concurrency checks, the database seed, Compass screenshots, browser review and external course deliverables remain pending and are not represented as complete.

## 2. Repository inventory

- Modified source: `app.js`, `middleware/securityMiddleware.js`, `middleware/errorMiddleware.js`, `routes/apiRoutes.js`, `routes/adminRoutes.js`, `controllers/titleController.js`, `controllers/adminController.js`, `controllers/watchlistController.js`, `public/js/site.js`, `views/partials/catalogue.ejs`, `views/admin/title-form.ejs`, `scripts/seed.js`, `package.json`, `.env.example`, `tests/app.test.js`, `tests/models.test.js`, and rebuilt `public/css/styles.css`.
- Modified documentation: `README.md` and course, database, API, testing, asset, deployment and viva guides under `docs/`.
- New files: `config/catalogueRules.js`, `services/titleService.js`, `utils/slugify.js`, `utils/titleSearch.js`, `scripts/exportCompassSamples.js`, `tests/corrections.test.js`, `tests/database.integration.test.js`, `docs/IMPLEMENTATION_REPORT.md`, and three JSON samples in `docs/compass/`.
- Renamed asset: `public/images/better_call_soul.jpg` → `public/images/better_call_saul.jpg`.
- Removed files: none. Dependencies added or removed: none.

## 3. Audit findings resolution matrix

| Original finding | Correction and files | Verification | Status |
|---|---|---|---|
| API validation could return an HTML form because router-relative paths were used | Explicit JSON/page validator modes in `middleware/securityMiddleware.js`; mounted POST and PUT API routes in `routes/apiRoutes.js`; EJS path remains in `routes/adminRoutes.js` | Real local Express router tests assert API JSON 400 and form HTML 400 | Passed |
| Malformed request bodies could become 500 and internal details risked exposure | `middleware/errorMiddleware.js` maps parse/size errors and uses generic sanitized 500 responses; API failures remain JSON | Local HTTP tests exercise malformed, oversized and unexpected-error paths | Passed |
| Watchlist status/duplicate outcomes were unclear | `services/titleService.js` handles transactional inserts and expected unique-index conflicts; `watchlistController.js` returns 201/200/404 | Handler outcome tests; real DB race test is gated | Code and handler checks passed; DB pending |
| Free-text search ignored genres | `utils/titleSearch.js` safely escapes and bounds query input; `titleController.js` combines title/genre text search with exact genre/type filters | Automated filter, escaping, cap and matching checks | Passed |
| Empty database and no-match states were conflated | `views/partials/catalogue.ejs` exposes both messages and initial count; `public/js/site.js` toggles correctly | Local rendered `/movies` and `/tv-shows` smoke checks | Passed |
| Title delete logic was duplicated and could leave dangling links | Shared transaction in `services/titleService.js`; API controller calls it; unused duplicate admin delete removed | Source/route tests; rollback and race tests exist but require replica set | Implemented; DB pending |
| Save could race with title deletion | Both operations write the same title document in a transaction; unique compound index remains the duplicate guard | Gated local replica-set concurrency test | Implemented; runtime verification pending |
| Seed data exceeded course target and was unsafe for existing DBs | Default 10-title balanced mode, optional 17-title mode, exact dev DB name and confirmation checks, additive writes only, no password output | Seed guard/selection and Compass sample tests; seed itself not run | Passed locally; DB run pending |
| Compass exercise files and instructions were missing/inaccurate | `docs/compass/` sample arrays and import sequence in `docs/DATABASE_DESIGN.md` | Automated Extended JSON count/reference checks | Prepared; manual Compass work pending |
| Trailer coverage incomplete and Stranger Things ID unresolved | `scripts/seed.js` and `docs/ASSET_SOURCES.md` now record all 17 references, channel and season context; corrected Stranger Things ID | Official pages/channels reviewed on 2026-12-07; iframe embedding remains untested | Source references verified; playback pending |
| Modal focus/background behavior needed improvement | `public/js/site.js` remembers opener, moves focus inside, traps parent-document Tab where possible, inerts background, supports Escape/close/backdrop, resets iframe and restores focus | Syntax check; browser keyboard and playback checklist documented | Implemented; manual accessibility verification pending |
| Release-year bounds differed | `config/catalogueRules.js` shared by model, middleware and EJS locals/form | Mongoose tests verify 1888/2100 accepted and adjacent years rejected | Passed |
| Better Call Saul poster filename typo | Asset renamed and seed updated; old database path migration documented in `docs/DATABASE_DESIGN.md` | All 17 seeded poster paths exist; no missing references | Passed |
| Security coverage/documentation gaps | Added registration role, password hash, invalid credentials, CSRF, standard-user denial, ObjectId, API error and sanitization checks; process-local limiter limitation documented | Unit/local HTTP suite; broad session/ownership integration suite is gated | Partial: local tests pass, integration pending |

## 4. Database consistency report

Adding a title to My List and deleting the title both run in MongoDB transactions. The save increments `Title.__v` before inserting a link; deletion writes the title and deletes its links in the same transaction. MongoDB therefore detects a write conflict on the shared title document and retries one operation. A save either completes before deletion and is cleaned up, or retries after deletion and sees no title. The compound `{ user: 1, title: 1 }` unique index prevents duplicate links. Only a duplicate error identifying that index is treated as an already-saved outcome, and the existing link is confirmed before returning success. Other database errors propagate. A failed cleanup aborts the transaction; there is no non-transactional fallback. Watchlist deletion filters by the current user and is idempotent.

MongoDB transactions require a replica set. The transaction rollback, duplicate race, save/delete race and full account/session flows are implemented in `tests/database.integration.test.js`, but were not executed because no dedicated local replica-set test database was configured. No Atlas connection or database writes occurred in this milestone.

## 5. Course dataset report

Default course selection: 10 titles, five users and five watchlist links. Movies: Extraction 2, Damsel, Atlas, Venom, Jumanji: Welcome to the Jungle. TV: Stranger Things, Wednesday, Squid Game, Peaky Blinders, The Witcher. No substitution was made. Expanded selection: all 17 original title records, with the same five demo users and five links.

- `npm run seed` selects course mode.
- `npm run seed:expanded` selects all 17 titles.
- `npm run samples:compass` creates manual import arrays under `docs/compass/`.

The seed requires `NODE_ENV=development`, a URI with a database name containing `dev`, exact matching `SEED_DATABASE_NAME`, and `CONFIRM_DEVELOPMENT_SEED=I_AM_SEEDING_<database-name>`. It refuses placeholders, prints no credentials, skips existing documents and never removes/overwrites rows. The code reports pre-existing catalogue counts. The seed was not run; Compass import/screenshots remain the student's manual work. No fake session records were prepared.

## 6. Trailer verification matrix

Source references and channel/season context were checked on 2026-12-07. In each row, **source verified** means the video reference matched an official studio, distributor or verified rights-holder source. **Embedding untested** applies to every title; an official YouTube page alone does not prove embed playback.

| Title | Official video reference | Publisher and trailer context | Source | Playback |
|---|---|---|---|---|
| Extraction 2 | [Y274jZs5s7s](https://www.youtube.com/watch?v=Y274jZs5s7s) | Netflix, film trailer | Verified | Untested |
| Damsel | [iM150ZWovZM](https://www.youtube.com/watch?v=iM150ZWovZM) | Netflix, film trailer | Verified | Untested |
| Atlas | [Jokpt_LJpbw](https://www.youtube.com/watch?v=Jokpt_LJpbw) | Netflix, film trailer | Verified | Untested |
| Spectral | [rmC3ZhIHHi4](https://www.youtube.com/watch?v=rmC3ZhIHHi4) | Netflix, film trailer | Verified | Untested |
| Venom | [u9Mv98Gr5pY](https://www.youtube.com/watch?v=u9Mv98Gr5pY) | Sony Pictures Entertainment, film trailer | Verified | Untested |
| Jumanji: Welcome to the Jungle | [2QKg5SZ_35I](https://www.youtube.com/watch?v=2QKg5SZ_35I) | Sony Pictures, film trailer | Verified | Untested |
| Anaconda (2025) | [az8M5Mai0X4](https://www.youtube.com/watch?v=az8M5Mai0X4) | Sony Pictures, film trailer | Verified | Untested |
| Apex (2026) | [kgv8jf_8dm0](https://www.youtube.com/watch?v=kgv8jf_8dm0) | Netflix, film trailer | Verified | Untested |
| Stranger Things | [PssKpzB0Ah0](https://www.youtube.com/watch?v=PssKpzB0Ah0) | Netflix, Season 5 trailer | Verified; corrected prior mismatch | Untested |
| Wednesday | [03u4xyj0TH4](https://www.youtube.com/watch?v=03u4xyj0TH4) | Netflix, Season 2 trailer | Verified | Untested |
| Breaking Bad | [XZ8daibM3AE](https://www.youtube.com/watch?v=XZ8daibM3AE) | Sony Pictures At Home UK, series seasons 1–5 | Verified | Untested |
| Money Heist | [_InqQJRqGW4](https://www.youtube.com/watch?v=_InqQJRqGW4) | Netflix, series trailer | Verified | Untested |
| Dark | [M4GIS5WoIIw](https://www.youtube.com/watch?v=M4GIS5WoIIw) | Netflix Germany, Season 1 trailer | Verified | Untested |
| Squid Game | [zgGTVaG2UiQ](https://www.youtube.com/watch?v=zgGTVaG2UiQ) | Netflix, Season 3 trailer | Verified | Untested |
| Peaky Blinders | [2nsT9uQPIrk](https://www.youtube.com/watch?v=2nsT9uQPIrk) | BBC, Series 6 trailer | Verified | Untested |
| Better Call Saul | [Qz3u06eXf0E](https://www.youtube.com/watch?v=Qz3u06eXf0E) | Breaking Bad & Beyond (official Sony Pictures Television channel), Season 6 trailer | Verified | Untested |
| The Witcher | [ndl1W4ltcmg](https://www.youtube.com/watch?v=ndl1W4ltcmg) | Netflix, series main trailer | Verified | Untested |

The official [Breaking Bad & Beyond channel](https://www.youtube.com/channel/UCc0YbtMkRdhcqwhu3Oad-lw) identifies itself as the official channel and is associated with Sony Pictures Television. [Sony's Better Call Saul title page](https://www.sonypictures.com/tv/bettercallsaul) confirms the series is produced by Sony Pictures Television. A [Google Play listing for Spectral](https://play.google.com/store/movies/details/Spectral?hl=en-US&id=6D5381C077D6192FMV) states 107 minutes; other catalogues list 108 or 109, so the seed follows that storefront value and records the disagreement in `ASSET_SOURCES.md`.

## 7. Testing report

Executed in the project workspace:

- `npm test` — **34 total: 23 passed, 0 failed, 11 skipped**. The skipped tests are the explicitly gated local replica-set cases.
- `npm run test:integration` — **11 skipped, 0 failed** because the suite was not enabled. No connection was made.
- `npm run build:css` — passed. Tailwind printed an outdated Browserslist data notice; no package update was run.
- Node syntax validation — 31 project JavaScript files parsed.
- EJS compilation — 20 templates compiled.
- Poster validation — 17 references, zero missing.
- `npm run samples:compass` — generated 10-title/5-user/5-link arrays; unit test validated counts and ObjectId references.

Unit, mocked-handler and local HTTP checks are distinguished from real database integration. The database-free preview started, but the in-app browser could not reach `127.0.0.1:4173` and timed out, so no browser interaction or visual check completed. No real MongoDB integration check ran.

## 8. Remaining blockers

- Run the opt-in database suite against a dedicated local replica set, never the course or production database.
- Manually import/inspect the sample data with MongoDB Compass and capture genuine screenshots; the seed/sample JSON alone does not satisfy this exercise.
- Review the interface at 375, 768, 1024 and 1440 px; test trailer focus, keyboard behavior, backdrop/Escape close, playback stop and fallback link in a browser.
- Create the student's GitHub repository and checkpoint history, then perform the course's public deployment with their own accounts after review.
- If an existing user database contains the misspelled Better Call Saul image path, inspect it and perform the documented targeted manual migration separately.

No Git, Atlas, Compass account, hosting account or deployment work was performed.

## 9. Final course compliance

Photo 1's architecture and implementation layers are represented in the existing EJS/CSS/vanilla-JS/Express/MVC/API/session/Mongoose source, with the requested correction tests and docs. Responsive styling is implemented and CSS builds; live viewport inspection remains open.

Photo 2's pages, forms, realistic movie/TV data, shared partials, folder structure, models, relationships, queries, CRUD, accounts and API are implemented. The course-sized data is ready in both additive seed selection and sanitized Compass import files. The required manual Compass work, screenshots, regular GitHub checkpoint commits and hosted deployment remain outstanding. The project therefore has a reviewable corrected implementation, but the external submission evidence has not been completed.
