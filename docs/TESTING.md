# Testing and verification

## Final student-confirmed acceptance — 2026-12-08

The student confirms that all ten trailers played with audio and video; all 16 regular-user acceptance checks passed; administrator login, dashboard, and catalogue Create/Read/Update/Delete passed using a temporary title that was then deleted; and the MongoDB Compass insertion and query exercises were completed. The student also confirms capturing nine recommended Compass screenshots. The screenshot files were absent from this workspace, so their contents were not inspected. Temporary QA records were removed, and the student confirmed restarting the app after Atlas credential replacement with the server reporting `http://localhost:3000`. These results supersede earlier milestone entries below that marked trailer playback or administrator CRUD as pending; the earlier entries remain as historical records of what had been verified at those dates. Public deployment remains intentionally skipped, so the instructor's public-URL requirement is incomplete unless waived.

## Unit and mounted-route checks

The final Milestone E offline run of `npm test` reports **34 tests: 23 passed, 0 failed, 11 skipped**. Those 11 cases are explicitly gated database tests and are counted separately from the executed DB run below. The other checks use no database and cover schemas, validation, search filter construction/escaping, seed guards and sample relationships, authentication handlers, CSRF, watchlist response mapping, mounted admin API validation, malformed/oversized JSON, safe errors, catalogue empty states, access denial, and client-side behavior.

The passing set includes unit, mocked-handler and local HTTP tests. It does not prove MongoDB transaction behavior.

## Opt-in database integration suite

The suite accepts only a local MongoDB replica set at `SCREEN_SHELF_TEST_MONGODB_URI` with database path exactly `screen_shelf_test`, plus matching `SCREEN_SHELF_TEST_DATABASE=screen_shelf_test`; `SCREEN_SHELF_RUN_DB_TESTS=1` is required to run it. It rejects Atlas URIs and non-loopback hosts, never drops a database, and cleans only per-run fixture records and a randomly named, test-owned session collection. MongoStore uses a real MongoDB-backed collection during HTTP login/logout checks.

On 2026-12-07, all **11/11 database tests passed, 0 failed, 0 skipped** against MongoDB 9.0.8, single-node PRIMARY replica set `screenShelfTestRs` on `127.0.0.1:27019`. Coverage includes registration normalization/hash/duplicate rejection and forced role; failed/successful login, MongoDB session persistence, regeneration and logout invalidation; guest/user/admin page and direct-API authorization plus CSRF; movie/TV CRUD and persisted records; title/search filters, case handling, limits and invalid query shapes; ownership-scoped watchlists; 120 overlapping duplicate saves; admin deletion with two users' links; a cleanup failure injected after staged deletion writes and transaction rollback; and 10 reversed-order save/delete races. Test teardown left `screen_shelf_test` with zero users, titles or watchlist records. `npm run seed` and `npm run seed:expanded` were separately run twice in their own development databases; counts and safety are in `DATABASE_DESIGN.md`.

### Reproduce on Windows PowerShell

Start a separate mongod only if the dedicated test instance is not already running. Check the port first; if occupied, identify the listener and its configured data path before proceeding. Do not stop or reuse another service:

```powershell
Get-NetTCPConnection -LocalPort 27019 -State Listen -ErrorAction SilentlyContinue
```

Use the installed MongoDB binary, a new test-only data directory, and loopback binding; never point its data path at another service:

```powershell
$root = Join-Path $env:LOCALAPPDATA 'ScreenShelf-Mongo-Test'
$data = Join-Path $root 'data'
$logs = Join-Path $root 'logs'
New-Item -ItemType Directory -Path $data,$logs -Force | Out-Null
Start-Process -FilePath 'C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe' `
  -ArgumentList @('--replSet','screenShelfTestRs','--port','27019','--bind_ip','127.0.0.1',"--dbpath=$data","--logpath=$(Join-Path $logs 'mongod.log')",'--logappend') `
  -WindowStyle Hidden
```

Initialize a fresh instance once through the existing MongoDB Node driver (the installed machine had no `mongosh`):

```powershell
node -e "const {MongoClient}=require('mongodb');(async()=>{const c=new MongoClient('mongodb://127.0.0.1:27019/admin?directConnection=true');await c.connect();await c.db('admin').command({replSetInitiate:{_id:'screenShelfTestRs',members:[{_id:0,host:'127.0.0.1:27019'}]}});await c.close()})().catch(e=>{console.error(e.message);process.exit(1)})"
```

Wait for `hello.isWritablePrimary` to become true before running the suite. On an already initialized replica set, skip the initiation command. To restart the dedicated process, first verify that its mongod command line contains both `--port 27019` and `%LOCALAPPDATA%\ScreenShelf-Mongo-Test`; stop only that verified process, leave the test data directory intact, then follow the start/PRIMARY steps above. Never stop the MongoDB services on 27017 or 27018. Then run:

```powershell
$env:SCREEN_SHELF_RUN_DB_TESTS = '1'
$env:SCREEN_SHELF_TEST_MONGODB_URI = 'mongodb://127.0.0.1:27019/screen_shelf_test?replicaSet=screenShelfTestRs'
$env:SCREEN_SHELF_TEST_DATABASE = 'screen_shelf_test'
try { npm run test:integration }
finally { Remove-Item Env:SCREEN_SHELF_RUN_DB_TESTS,Env:SCREEN_SHELF_TEST_MONGODB_URI,Env:SCREEN_SHELF_TEST_DATABASE -ErrorAction SilentlyContinue }
```

This course baseline's integration guard requires `screen_shelf_test`, so it overrides the suggested longer DB name. The suite independently checks that exact DB name and loopback URI. Keep the server stopped through your own service manager when done only if you started this dedicated test process; leave unrelated MongoDB services alone. The retained data directory is disposable test data, but the suite itself never drops the database.

## Build and static checks

```powershell
npm run build:css
npm test
npm run test:integration
```

Additional checks in the Milestone C run: Node syntax check on every project JavaScript file (31 parsed), EJS compile check (20 templates), and poster existence scan (17 references, 0 missing). The Tailwind build succeeded; its tool noted that the bundled Browserslist `caniuse-lite` data is old. No dependencies were installed or changed.

## Manual browser checklist

Milestone G browser checks ran on the Atlas-backed app at `http://localhost:3000`; targeted outcomes and remaining checks are recorded below.

The earlier 2026-12-07 browser attempt could not reach a database-free local preview on `127.0.0.1:4173` (connection timed out); that attempt did not access Atlas. This historical checklist is retained for follow-up checks that Milestone G could not complete:

1. At 375, 768, 1024, and 1440 px: home, movies, TV, details, login/register and admin form layout; keyboard focus visibility and navigation.
2. Search `Stranger`, `Action`, and `Comedy`; combine genre/type; submit whitespace; type quickly to check debounce and stale-response cancellation.
3. Empty movies and TV catalogue: see “No titles have been added yet” before input; then apply a filter and see the separate no-match message.
4. Open each trailer dialog, tab through close/video/fallback, press Escape from the parent page, click the close control and backdrop, confirm opener focus returns, and confirm playback stops. Cross-origin YouTube controls are outside the parent document's key events; manual browser testing is needed before claiming full keyboard accessibility or successful embedding.
5. Save a title twice, remove it twice, and try to remove another user's link; confirm the documented statuses and ownership.
6. Test registration, login/session persistence/logout, CSRF failure, guest and standard-user admin denial, and administrator CRUD.

CSS build succeeded (the bundled Browserslist database emitted an outdated-data notice). Node syntax, EJS compilation, poster reference, and Compass sample checks are recorded in the Milestone E report. Local transactions do not complete the instructor's Atlas/Compass submission tasks.

## Atlas connectivity preflight (read-only)

After configuring `.env` with the current Netflix Clone URI, `node scripts/checkAtlasConnection.js` requires the exact cluster host `netflix-clone-cluster.6aqw5kt.mongodb.net`, actual database `netflix_clone_db`, authenticated user `netflix_db_user`, and exactly the `readWrite` role on that database. It performs a `ping`, reads `hello` topology metadata, lists existing collection names, reads required unique indexes when collections exist, and starts/ends a session. It prints no URI, password, or username and performs no writes. Replica-set and logical-session metadata indicates transaction topology eligibility; it does not prove a transaction commit. Never run `npm run test:integration` against Atlas; that suite still accepts loopback hosts only.

### Milestone F.4 — Atlas-backed application startup (2026-12-08)

The read-only preflight connected to the exact guarded host and reported `connected: true`, actual database `netflix_clone_db`, the expected authenticated user, and exactly one authenticated role: `readWrite` on `netflix_clone_db`. All three collections (`titles`, `users`, `watchlists`) existed. Required unique indexes were present: email, slug, and compound user/title (`missing: 0` for each). `hello` reported a replica set, logical sessions, and writable primary, so the topology is transaction-eligible. No transaction was executed. The preflight reported `writesPerformed: false`.

The app started with the existing `npm start` script at `http://localhost:3000`. Read-only HTTP smoke checks returned: title API 200 with 10 records, movie API 200 with 5, TV API 200 with 5, search API 200 with a match, live-title details 200 with matching title content; homepage, movies, TV shows, login, registration 200; CSS, JavaScript, and a poster asset 200. Unauthenticated `/my-list` redirected to login (302), and `/api/watchlist` returned 401. The API controller uses Mongoose `Title.find()` and the details page loads by the live API title ID, confirming the response came from the configured Atlas catalogue rather than a mock. No create/update/delete endpoint was called.

Manual Compass results (reported by the user): 10 titles, 5 users, 5 watchlists, with all five watchlist references checked through aggregation. The preflight independently confirmed collection names and indexes, while the HTTP API independently confirmed title counts. Compass screenshots and the assigned query exercise were not reviewed or claimed. Compass executable/process/registry checks did not detect an installation on this Windows environment; the AppX package query was denied by Windows access controls. No remote integration suite or browser acceptance test was run.

### Milestone G — browser acceptance (2026-12-08)

Browser checks reached the running localhost app and Atlas-backed records. The homepage displayed featured content, catalogue rows, navigation and footer. Movies and TV catalogues and a live title detail rendered. Search matched a title; Action genre filtering and newest-first sorting returned expected live movie rows; a no-match query displayed the empty state. Login and registration pages rendered. An authorized synthetic standard user was registered, signed in, viewed its empty profile and My List, signed out, and then removed with a narrowly matched cleanup. The five original course users were not modified. Guest profile/My List and admin routes redirected to login; malformed title detail showed the not-found state. No administrator dashboard or catalogue CRUD was exercised because no administrator account was provisioned. Transient Atlas DNS resolution briefly caused a request failure; a retry resolved and the browser loaded the live catalogue.

Responsive layout was measured at 375, 768, 1024 and 1440 px for catalogue and registration form; document widths fit each viewport with no horizontal overflow. Poster cards retained portrait sizing, mobile navigation expanded/collapsed by keyboard with `aria-expanded`, and the registration form stayed within the viewport. Keyboard-activated trailer dialog open/close restored focus to its opener. Closing Atlas cleared its iframe source to `about:blank`. All ten live title trailer links opened a dialog and provided their configured YouTube fallback. Atlas exposed the official Netflix video title and player controls in the embed; playback progress was not confirmed. For the other nine titles the browser showed a player frame but not playback controls/title, so playback remains unconfirmed. Publisher/season metadata is listed in [ASSET_SOURCES.md](ASSET_SOURCES.md). No confirmed visual defect required a UI source change. Admin table layout, empty catalogue state, Escape/backdrop close, and playback for the other nine remain manual checks.

`tests/corrections.test.js` has a focused regression test that existing-email rejection in `scripts/createAdmin.js` neither saves nor changes an existing account. It passed via `node --test --test-name-pattern="administrator provisioning rejects an existing email" tests/corrections.test.js`; `node --check scripts/createAdmin.js` also passed. No database integration suite, seed, or styling rebuild was run.

### Milestone G.2 — final functional acceptance (2026-12-08)

**User-confirmed:** the student manually verified actual audio and video playback for each of the ten Atlas titles. Playback was not repeated for G.2; see [ASSET_SOURCES.md](ASSET_SOURCES.md). **Automated:** focused existing app tests passed for server-rendered empty states/404s and CSRF/authentication/guest admin protection (2 passed). Read-only GETs to the live app returned login/register 200, the player script 200, and guest `/admin`, `/profile`, and `/my-list` redirects (302). A narrowly scoped, read-only Atlas query confirmed `netflix_clone_db`: 10 titles, 5 users, 5 watchlists, and 0 users matching the prior temporary browser-QA identity. This milestone performed no Atlas writes; the earlier temporary test user had been removed in G.1. **Browser:** no browser acceptance was performed in that turn. The G.2 route checks were HTTP checks, not visual browser checks; the browser bridge failed initialization. Subsequent student-confirmed acceptance results are recorded in G.3 below.

#### Browser acceptance checklist — current status

- [x] Administrator creation, login, and dashboard access; student-reported dashboard counts were 5 movies, 5 TV shows, and 6 accounts before user testing.
- [x] Administrator-only route protection, per student-reported regular-user acceptance.
- [x] Student manually created, read, updated and deleted a temporary catalogue title; the temporary title was subsequently deleted.
- [x] Regular user registration, login, and profile.
- [x] My List add/remove, duplicate prevention, refresh/re-login persistence, and logout/session protection.
- [x] Trailer dialog close by Escape, backdrop, and close button; student confirmed audio/video stopped on close. No playback re-test was performed.
- [x] Remove the approved QA user and its Extraction 2 watchlist relationship transactionally; subsequent H.3 read-only verification found no changed course data.
- [x] Preserve the ten original titles, five course users, five course watchlists, and administrator. H.3 counts are 10 titles, 6 total accounts (5 course users plus administrator), and 5 valid watchlist relationships.

### Milestone G.1 — trailer playback correction

Source inspection confirmed Helmet's default `Referrer-Policy: no-referrer`, which conflicts with YouTube's documented requirement for an HTTP Referer; the old modal also created a raw iframe without player events or a timeout. The browser automation bridge failed initialization (`failed to write kernel assets: The system cannot find the path specified`), and requests to the listener on port 3000 timed out; a second app start reported `EADDRINUSE`. Therefore the user-reported continuous loading could not be reproduced in the browser, no console/player network diagnostics were captured, and no actual playback is claimed for any of the ten Atlas titles.

The app now uses YouTube's recommended `strict-origin-when-cross-origin` policy, permits only the YouTube IFrame API script host in CSP, and retains the privacy-enhanced `youtube-nocookie.com` iframe. The modal shows loading, ready, playing, buffering, unavailable, and error states; the official watch link remains visible. It handles autoplay blocking, API/readiness/start/buffering/progress timeouts, errors 2/5/100/101/150/153, stale callbacks, stop/destroy on close, and opener focus restoration. Focused mocked player tests cover readiness/progress reporting, API and player timeouts, buffering, error 153, CSP/referrer headers, and stale callbacks. They do not substitute for live playback confirmation.

### Milestone G.3 — final development checkpoint (2026-12-08)

**Student-confirmed browser results:** all ten trailers play audio and video; administrator creation, login, and dashboard access succeeded; dashboard showed 5 movies, 5 TV shows, and 6 accounts before regular-user testing. The student reports all 16 regular-user acceptance checks passed, including registration/authentication, profile, My List add/remove, duplicate prevention, persistence after refresh and re-login, admin access restrictions, Escape/backdrop/close-button trailer closing, playback cleanup on close, and logout/session protection. We did not repeat those browser tests.

Administrator catalogue CRUD verification is **not explicitly recorded**; create/edit/delete of a temporary title remains pending and is not claimed. Before cleanup, read-only Atlas inspection found 10 titles, 7 users, and 6 watchlists: five course users, one administrator, and the QA user `screenshelf-qa@example.com` (display name `user`). Its sole watchlist relationship pointed to **Extraction 2**. No post-baseline title was found. With explicit user approval, a MongoDB transaction deleted exactly that QA user and its one Extraction 2 watchlist relation. Post-transaction verification confirmed `netflix_clone_db` has 10 titles, 6 users, and 5 watchlists; all five original course user IDs, five original watchlist IDs/relationships, and ten original title IDs/names match the Compass samples. The administrator remains; no QA account or link remains.

Before G.3 documentation edits, `.env` remained ignored and untracked, the worktree was clean, and no credentials or screenshots were included. Development acceptance is complete based on student-reported browser results, with admin catalogue CRUD evidence still outstanding. Deployment prerequisites are summarized in [DEPLOYMENT.md](DEPLOYMENT.md). No deployment or push was performed; the only database writes were the two approved deletes inside the cleanup transaction.

#### Remaining deployment checklist

- [x] Remove the approved QA user and its single Extraction 2 watchlist relation transactionally; verify final counts and preserve all course/admin records.
- [ ] Record administrator catalogue create/edit/delete verification, or explicitly defer it.
- [ ] Review poster and other asset distribution rights before making the repository or site public.
- [ ] Push the reviewed Git checkpoint to the student's chosen repository when authorized.
- [ ] Select a Node.js host; configure production `MONGODB_URI`, a separate strong `SESSION_SECRET`, `NODE_ENV=production`, port, and trusted-proxy settings as the host requires.
- [ ] Configure Atlas network access for the hosting service without `0.0.0.0/0` unless specifically required and approved by course policy.
- [ ] Deploy with HTTPS and run the public-URL smoke checks in [DEPLOYMENT.md](DEPLOYMENT.md).

### Milestone I.1 — university submission readiness (2026-12-08)

- The student chose a local demonstration at `http://localhost:3000` using Atlas; public hosting is intentionally skipped. The instructor explicitly asks for a public URL, so this course requirement remains incomplete unless waived.
- H.3 read-only Atlas checks confirmed the replacement account, `admin` authentication database, `readWrite` scope on `netflix_clone_db`, all required unique indexes, transaction-eligible topology and counts of 10 titles, 6 accounts, and 5 valid watchlist relationships. No transaction was executed.
- The student reports completing Compass insertion/query exercises and final browser acceptance, and capturing nine recommended database screenshots. The original instructor images were inspected during I.1, but no screenshot files were available in the repository or `submission-evidence/database` for inspection.
- The student confirms administrator catalogue Create, Read, Update and Delete using a temporary title, which was then deleted. The student also confirms a successful application restart after Atlas credential replacement; the server reported listening on `http://localhost:3000`. These checks were not repeated for I.1. The exact requirement/evidence matrix is in [COURSE_REQUIREMENTS.md](COURSE_REQUIREMENTS.md).
- No tests or browser checks were repeated for I.1.
