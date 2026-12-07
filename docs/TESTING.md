# Testing and verification

## Unit and mounted-route checks

Run `npm test`. On the Milestone C run, Node's built-in runner reported **34 tests: 23 passed, 0 failed, 11 skipped**. The 11 database cases were skipped because no dedicated replica-set test database was configured. The other checks use no database and cover Mongoose schema rules, release-year boundaries, password hashing and field selection, safe title/genre search filter construction and regex escaping, development seed safeguards and sample counts, registration role forcing, invalid credentials, CSRF, watchlist response mapping, actual mounted POST/PUT admin API validation versus the EJS form response, malformed/oversized JSON, safe unexpected errors, empty movie/TV catalogue states, guest/standard-user access denial, and client-side safe DOM behavior.

The passing set includes unit, mocked-handler and local HTTP tests. It does not prove MongoDB transaction behavior.

## Opt-in database integration suite

`npm run test:integration` reports each database case as skipped unless `SCREEN_SHELF_RUN_DB_TESTS=1` is explicitly set. The suite accepts only a local MongoDB replica set at `SCREEN_SHELF_TEST_MONGODB_URI` with database path exactly `screen_shelf_test`, plus matching `SCREEN_SHELF_TEST_DATABASE=screen_shelf_test`. It rejects `mongodb+srv` URIs. It never drops a database and cleans only records created with unique per-run fixture names. Use a disposable local replica set. Do not set these values to an Atlas or course-submission URI.

The gated scenarios exercise registration and duplicate email handling, forced user role, login/session regeneration/persistence/logout, guest/user/admin access, catalogue CRUD, API validation and malformed IDs, watchlist insertion/removal/ownership, concurrent duplicate saves, atomic delete/cleanup, transaction rollback, save/delete concurrency, and course-seed selection. These scenarios are currently unexecuted because no dedicated local test database was configured. The course seed itself was not run.

## Build and static checks

```powershell
npm run build:css
npm test
npm run test:integration
```

Additional checks in the Milestone C run: Node syntax check on every project JavaScript file (31 parsed), EJS compile check (20 templates), and poster existence scan (17 references, 0 missing). The Tailwind build succeeded; its tool noted that the bundled Browserslist `caniuse-lite` data is old. No dependencies were installed or changed.

## Manual browser checklist

The in-app browser could not reach a database-free local preview on `127.0.0.1:4173` (connection timed out). No Atlas or database connection was attempted. Once the preview can be opened in a browser, check:

1. At 375, 768, 1024, and 1440 px: home, movies, TV, details, login/register and admin form layout; keyboard focus visibility and navigation.
2. Search `Stranger`, `Action`, and `Comedy`; combine genre/type; submit whitespace; type quickly to check debounce and stale-response cancellation.
3. Empty movies and TV catalogue: see “No titles have been added yet” before input; then apply a filter and see the separate no-match message.
4. Open each trailer dialog, tab through close/video/fallback, press Escape from the parent page, click the close control and backdrop, confirm opener focus returns, and confirm playback stops. Cross-origin YouTube controls are outside the parent document's key events; manual browser testing is needed before claiming full keyboard accessibility or successful embedding.
5. Save a title twice, remove it twice, and try to remove another user's link; confirm the documented statuses and ownership.
6. Test registration, login/session persistence/logout, CSRF failure, guest and standard-user admin denial, and administrator CRUD.

No browser, Atlas, Compass, public deployment, or live transaction result is claimed.
