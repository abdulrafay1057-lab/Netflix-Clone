# Milestone C implementation report

> Historical Milestone C findings and their then-current verification are preserved below. The Milestone E addendum at the end records the completed local MongoDB verification and supersedes the earlier pending database statements.

## Final project status — 2026-12-08

The student confirms the ten trailers play with audio and video; all 16 regular-user acceptance checks passed; administrator login, dashboard and CRUD passed; the temporary CRUD title and QA records were removed; Compass insertion and query exercises were completed; nine recommended database screenshots were captured; and the application restarted after credential replacement and reported listening at `http://localhost:3000`. The screenshot files were not available in this workspace to inspect or include, so their contents are not verified here. Public deployment is intentionally skipped, and the instructor's public-URL requirement remains incomplete unless an exemption is granted. See `COURSE_REQUIREMENTS.md` and `SUBMISSION_CHECKLIST.md`.

## 1. Overall verdict (Milestone C — historical)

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

Milestone C did not perform Atlas, Compass account, hosting account or deployment work.

## 9. Final course compliance

Photo 1's architecture and implementation layers are represented in the existing EJS/CSS/vanilla-JS/Express/MVC/API/session/Mongoose source, with the requested correction tests and docs. Responsive styling is implemented and CSS builds; live viewport inspection remains open.

Photo 2's pages, forms, realistic movie/TV data, shared partials, folder structure, models, relationships, queries, CRUD, accounts and API are implemented. The course-sized data is ready in both additive seed selection and sanitized Compass import files. The required manual Compass work, screenshots, regular GitHub checkpoint commits and hosted deployment remain outstanding. The project therefore has a reviewable corrected implementation, but the external submission evidence has not been completed.

## Milestone E — real MongoDB addendum (2026-12-07)

### Verdict

**PASS WITH CONDITIONS.** All 11 opt-in database integration tests passed on an isolated local MongoDB replica set; default and expanded seeds passed twice each. The course's Atlas/Compass evidence, browser review, trailer playback, and public deployment remain separate tasks and are not claimed here.

### Starting checkpoint and isolation

- Project: `C:\Users\laptop\OneDrive\Desktop\netflix_clone`; branch `main`; clean starting tree; baseline `d8616cfe9c167b08ee65d73a1f5802c5e02dac6e`.
- Installed MongoDB 9.0.8 at `C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe`; `mongosh` was unavailable, so the installed project MongoDB Node driver initialized the replica set.
- Created `screenShelfTestRs`, single-node PRIMARY on `127.0.0.1:27019`, with data/log paths under `%LOCALAPPDATA%\ScreenShelf-Mongo-Test\`. The existing default service on 27017 and separate Hostel Management replica set on 27018 were not changed or queried.
- The existing integration suite requires database name `screen_shelf_test` (it takes precedence over the suggested `screen_shelf_integration_test`). The test guard checks that exact name, explicit URI/database match, and loopback-only host; Atlas is rejected. The database was initially empty and after test cleanup had zero fixture records. No database was dropped.
- MongoStore used a unique per-run session collection. Cleanup deletes documents only from that test-owned collection. Account/catalogue cleanup filters by this run's generated email/slug values.

### Verified behavior and findings

- Database suite: **11 total, 11 passed, 0 failed, 0 skipped**. Authentication covered normalized registration, bcrypt hash, duplicate email, invalid credentials, session regeneration and persisted MongoDB session, protected profile, logout invalidation and no rendered hash exposure. Public registration's admin role was ignored.
- Authorization covered guest/user/admin dashboard access, direct API admin create/update/delete denial, watchlist auth, ownership and CSRF behavior. Catalogue tests used API movie and TV writes, metadata/type changes, persistence reads, conditional field validation, bad poster/trailer, duplicate slug, invalid/missing IDs and delete responses. Search used real MongoDB rows for title/genre/case/type filters, sorting, empty/space/special inputs, 30-result cap, escaped regex and malformed parameter shapes.
- Watchlist tests verified API 201 then 200 save, one stored link, removal/idempotent repeated removal and ownership. Twelve overlapping saves × ten rounds produced one link each. Admin title deletion with two users' links removed both atomically. The rollback injection ran after title and link deletions were staged in the transaction; after abort, MongoDB still held the title and original link. Ten overlapping save/delete runs with alternating call order left no title or dangling link.
- Actual indexes read from MongoDB: unique `{ email: 1 }`, unique `{ slug: 1 }`, unique `{ user: 1, title: 1 }`; title text and type/year indexes were also present.
- Default seed database: 10 titles (5 movies/5 TV), 5 users, 5 valid links. Expanded database: 17 titles, 5 users, 5 valid links. Each mode was repeated; reruns added zero users/links and the additive script reported no deletions or overwrites. Poster paths and trailer ID formats passed checks. Embedded playback was not tested.
- Initial real run had two failing test assertions/fixture issues: a Mongoose `.exists()` result was compared by identity to `true`; then a fixture reused a watchlist link from the prior scenario. The tests were corrected to assert document existence and isolate/reset fixtures. A later missing-record test first received 400 because its payload was invalid; it was corrected to send a valid update body, and then returned 404. No application defect requiring a production-code change was demonstrated.

### Final regression checks

- `npm test`: **34 total, 23 passed, 0 failed, 11 skipped**. Those 11 are the opt-in database cases and are counted separately from the successful database run.
- `npm run test:integration`: **11 passed, 0 failed, 0 skipped**.
- `npm run build:css`: passed; emitted the existing outdated Browserslist data notice.
- JavaScript syntax: 31 files parsed. EJS: 20 templates compiled. Poster validation: 17 references, 0 missing. Compass sample check: 10 titles (5/5), 5 users, 5 valid references.
- Modified files: `tests/database.integration.test.js`, `README.md`, `docs/TESTING.md`, `docs/DATABASE_DESIGN.md`, `docs/DATABASE_QUERIES.md`, and `docs/COURSE_REQUIREMENTS.md`.

Reproduce the test environment using the Windows PowerShell commands in `TESTING.md`. They use only the dedicated local URI and temporary `SCREEN_SHELF_RUN_DB_TESTS`, `SCREEN_SHELF_TEST_MONGODB_URI`, and `SCREEN_SHELF_TEST_DATABASE` variables. Seed commands and their exact confirmation variables are documented in `README.md` and `DATABASE_DESIGN.md`. No credentials are needed for this local test instance.

Remaining manual tasks: inspect/import through the student's Compass session and capture genuine screenshots; complete the course Atlas task; review browser responsiveness and trailer dialog/playback; review asset redistribution rights before any public repository/deployment. Milestone E did not access Atlas or Compass, deploy or push. The repository had a configured `origin` remote at inspection, which was left unchanged and unused.

## Milestone F — Atlas and Compass preparation (2026-12-07)

### Current verdict

**IN PROGRESS — external steps pending.** The Atlas and Compass instructions, read-only Atlas preflight, and expanded Compass query guide are prepared. The real Atlas cluster, Compass connection, document insertion, Atlas queries, screenshots and Atlas-backed app startup have not been performed or verified.

### Initial inspection

- Checkout was clean on `main` at approved Milestone E commit `f164a1f3ca5f35b384711329492f4a6296561b33`; `origin` was inspected but left unchanged and unused.
- `MONGODB_URI`, `SESSION_SECRET`, `PORT`, `NODE_ENV`, and optional `TRUST_PROXY` are the current app settings. The local integration suite retains its explicit loopback-only `SCREEN_SHELF_TEST_*` settings.
- No `.env` existed. A private ignored `.env` was prepared with a locally generated 64-character random session secret; its Atlas URI remains the safe placeholder. `git check-ignore .env` confirmed it is ignored. The secret is not recorded here.
- MongoDB Compass was not found in the checked Windows program locations. User installation from the official MongoDB download page remains pending.
- Both instructor photographs were inspected: one specifies the semester stack and layers; the other requires Atlas collections, field/rule/reference design, 5–10 realistic documents in each collection through Compass, queries, and genuine Compass screenshots.

### Preparation and validation

- Added `scripts/checkAtlasConnection.js`, which refuses non-Atlas hosts or a DB name other than `netflix_clone_db`, performs only read commands, reports replica-set/session and existing index metadata, and never prints the URI. It has not been run against Atlas because no URI exists yet.
- Corrected Compass sample timestamp fields to Extended JSON `$date` values. Local tests validate the 10 title documents (5 movies, 5 TV), 5 synthetic users with bcrypt hashes, 5 valid ObjectId links, poster paths and trailer ID formats. The random sample-user source passwords are discarded, so those five accounts cannot sign in.
- Added `docs/COMPASS_GUIDE.md` with project/Free-tier setup, scoped DB user and IP guidance, `.env`, Compass entry steps, indexes, account caution, app smoke checks, screenshot checklist and blockers. Expanded `docs/DATABASE_QUERIES.md` with sample-based filters, sorting/projections, expected outcomes, `$lookup`, Mongoose equivalents, and an explicitly unrun temporary CRUD exercise.
- Updated README, database design, course traceability, testing and deployment guidance. No Atlas or local test database has been seeded or modified for Milestone F.

### Awaiting user participation

Sign into the existing Atlas account, create the separate Netflix Clone project and a Free cluster only if the Atlas UI confirms it is free, configure the dedicated `netflix_db_user` scoped to `netflix_clone_db` and current-IP allowlist entry, then place the URI in the ignored `.env` locally. Install the full MongoDB Compass edition if needed. Keep secrets out of chat and screenshots. When ready, run the read-only check before any manual Compass writes. Do not run seed scripts against Atlas.

## Milestone F.1 — Separate Netflix Clone Atlas environment (2026-12-07)

### Current status

**IN PROGRESS — Atlas setup and connection verification are pending.** The approved target is Atlas project `Netflix Clone`, cluster `netflix-clone-cluster` on M0 Free, database `netflix_clone_db`, and the dedicated database user with only `readWrite` on that database. No Atlas account, project, cluster, or Hostel Management System resource has been accessed in this milestone. The UI must stop if a separate M0 Free cluster is unavailable.

### Local isolation changes

- Replaced the superseded course database name in Atlas setup, Compass, deployment, test, and database guidance. `.env.example` names the current dedicated user and the `netflix_clone_db` URI path.
- `config/db.js` validates the URI before connecting. Local MongoDB targets remain available; remote targets must use the exact Atlas host `netflix-clone-cluster.6aqw5kt.mongodb.net` and database `netflix_clone_db`. Other remote hosts, Atlas clusters, and Atlas database names are refused before the application can write.
- Development seeding now explicitly rejects non-loopback hosts while preserving local development databases. The local integration suite and its `screen_shelf_test` replica-set guard were not changed.
- `scripts/checkAtlasConnection.js` is read-only and checks connected database, cluster hostname, authenticated username, exact `readWrite` role scope, ping, replica set/session topology, and existing indexes without printing secrets.
- The ignored `.env` still contains URI placeholders, so the preflight stopped before network I/O. Its missing session secret was regenerated locally for this project and is not recorded here. No Atlas connection was established and no database writes occurred.

### Verification and remaining actions

The focused database guard run passed all 3 selected tests, including the local-only seed safeguard and rejection-before-connect check. Atlas project creation, actual cluster availability, user role, network access, URI, permission response, and connectivity remain unverified until the user completes the manual Atlas steps and privately configures `.env`. Compass imports, document insertion, browser acceptance, and deployment are outside this milestone.

## Milestone F.1.1 — Atlas connection verification (2026-12-08)

- The user supplied the intended Atlas host `netflix-clone-cluster.6aqw5kt.mongodb.net`; the application and preflight now require that exact host and `netflix_clone_db`.
- The read-only preflight was invoked with process-level `MONGODB_URI` overrides removed, but `.env` still contained placeholder syntax and no `SESSION_SECRET`. It refused before attempting a network connection. A new local 64-character session secret was generated; the URI remains user-configured data and was not overwritten.
- No Atlas credentials, project resources, or Hostel Management System resources were accessed. No database writes occurred. The authenticated user, effective permissions, replica-set/session support, and actual connectivity remain unverified.
- Compass was not found at checked executable locations or in the Windows uninstall registry.

## Milestone F.4 — Atlas-backed application startup (2026-12-08)

- The read-only preflight connected to the exact guarded Atlas host, confirmed database `netflix_clone_db`, authenticated the then-current dedicated user, and exactly one role `readWrite` on that database. It found `titles`, `users`, and `watchlists`; all three required unique-index checks reported zero missing indexes. Replica-set, logical-session, and writable-primary fields were true, making the topology transaction-eligible; no transaction was executed and the preflight performed no writes. Milestone H.3 records the later replacement account and its re-verification.
- The app started with `npm start` at `http://localhost:3000`. The Atlas-backed title API returned 10 titles (5 movies, 5 TV); live details, search, page routes, static assets, and unauthenticated access guards passed targeted HTTP checks.
- The user reports Compass verified 10 titles, 5 users, 5 watchlists, and all five relationships through aggregation. Screenshots and the assigned query exercise were not reviewed or claimed. Compass availability was not independently confirmed by executable/process/registry checks; a Windows AppX query was denied.
- No seed, import, course-document update, remote integration test, browser acceptance test, or deployment was performed. Administrator provisioning was not run; use a new, unused email with the private PowerShell command in the completion report.

## Milestone G — browser acceptance (2026-12-08)

- `scripts/createAdmin.js` now refuses an existing email without changing the account. A focused regression test verifies no save or create occurs on that path. Administrator provisioning was not run.
- The running app was reachable at `http://localhost:3000` and rendered the Atlas catalogue. Homepage, movie/TV catalogues, a live detail, title search, genre filter, sort order, empty search result, login/registration, guest route protection, logout, profile, and empty My List were checked in the browser. One synthetic standard-user test account was removed after the checks; original course users and catalogue records were untouched.
- Layouts were checked at 375, 768, 1024 and 1440 px, including the registration form. No horizontal overflow or confirmed visual defect was found. Admin table/CRUD remained untested because no admin account was created.
- All ten current title trailer dialogs opened and exposed their configured YouTube fallback. Atlas displayed the official Netflix video identity and player controls, but playback progress was not confirmed. The remaining nine embeds did not expose player controls/title in this browser, so their playback is unconfirmed. Close restored opener focus and cleared the Atlas iframe source.
- Targeted administrator regression passed; no full suite, remote integration, seed, CSS rebuild, Compass insertion exercise, or deployment was run. Remaining manual items are listed in `docs/TESTING.md`.

## Milestone G.2 — final functional acceptance (2026-12-08)

- The student reports personally confirming actual audio and video playback for all ten Atlas-backed title trailers. Playback was not repeated during G.2.
- Targeted existing app tests passed for rendered catalogue empty/404 states and CSRF, authentication, and guest admin protection (2 passed). Read-only live HTTP checks returned 200 for login, registration, and the trailer-player asset, and 302 for guest `/admin`, `/profile`, and `/my-list`. Browser automation was unavailable, so these are HTTP results, not visual browser results.
- A read-only Atlas count check confirmed `netflix_clone_db` contains 10 titles, 5 users, and 5 watchlists; no temporary browser-QA account matching the prior test identity remains. G.2 performed no database writes. No user, title, or watchlist records were changed.
- The README now provides a private PowerShell prompt for administrator provisioning and notes that existing emails are rejected. The remaining admin/user/watchlist/modal-closing acceptance steps are in `docs/TESTING.md`; no administrator credentials were requested or entered, no temporary records were created, and no deployment or push occurred.

## Milestone G.3 — final development checkpoint (2026-12-08)

- The student confirms all ten trailers play with audio and video, administrator account creation/login/dashboard succeeded, and all 16 regular-user acceptance checks passed. The dashboard showed 5 movies, 5 TV shows, and 6 accounts before regular-user testing. These browser results were recorded without repeating the tests.
- Read-only Atlas inspection found the QA user `screenshelf-qa@example.com` (role `user`, display name `user`) with exactly one watchlist relation to Extraction 2. After explicit authorization, a MongoDB transaction deleted exactly that user and relation. Post-transaction verification confirmed 10 titles, 6 users, and 5 watchlists; five original course users, five original course watchlist relationships, ten original title identities, and the administrator remain. No temporary QA account or link remains, and no post-baseline title was found.
- The available documentation does not explicitly confirm administrator catalogue create/edit/delete. It remains unverified. The G.3 acceptance details, completed QA cleanup, and deployment prerequisites are in `docs/TESTING.md` and `docs/DEPLOYMENT.md`.
- Git was clean before documentation edits; `.env` was ignored and untracked. No credential or screenshot was added. No seed, unrelated database write, deployment, or push occurred; the only database writes were the two approved deletes inside the documented transaction.
- Development acceptance is complete by student report, subject to the unverified admin CRUD check. Public deployment remains pending a host, production secrets/configuration, host-specific Atlas access, rights review for the assets, authorized repository push, HTTPS deployment, and public smoke checks.

## Milestone I.1 — university submission readiness (2026-12-08)

- The student selected a local final demonstration at `http://localhost:3000` with MongoDB Atlas and intentionally skipped public deployment. The instructor's shipping row explicitly requests a public URL; that course requirement is therefore incomplete unless the instructor waives it.
- The original two instructor requirement images were inspected. The compliance matrix and evidence inventory are in `COURSE_REQUIREMENTS.md`. The student reports capturing nine recommended Compass screenshots, but the files were not available in the repository to inspect or include.
- The student reports completing Compass document insertion/query exercises and final browser acceptance. H.3 separately verified 10 Atlas titles, 6 accounts, 5 valid watchlist relationships, the current restricted Atlas identity/indexes, and transaction-topology capability without running a transaction.
- The student confirms manual administrator Create, Read, Update and Delete using a temporary title that was subsequently deleted. The student also confirms restarting the application after Atlas credential replacement and seeing the server report `http://localhost:3000`. No regression, browser, or Atlas checks were repeated during I.1; only documentation was updated.
