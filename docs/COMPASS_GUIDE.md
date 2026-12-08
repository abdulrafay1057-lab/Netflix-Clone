# MongoDB Atlas and Compass course exercise

## Current status as of 2026-12-08

Final student confirmation: Compass document insertion and query exercises are complete; all ten trailers, all 16 regular-user checks, administrator login/dashboard, and temporary-title CRUD passed; and the temporary CRUD title was deleted. The student reports capturing nine recommended Compass screenshots, but no image files were available in this workspace to inspect. The later student confirmation supersedes earlier procedural notes below that described CRUD/query work as pending; those steps remain reference material and must not be repeated against Atlas.

- The user identifies the Atlas project as **Netflix Clone**. Milestone F.4 verified the exact host `netflix-clone-cluster.6aqw5kt.mongodb.net`, database `netflix_clone_db`, the then-current database user and its `readWrite` scope. In Milestone H.3 the old user was retired and replaced by `netflix_db_user`; the read-only preflight verified the new authenticated identity on `admin` with exactly `readWrite` on `netflix_clone_db`, all required indexes, and transaction-eligible replica-set metadata. No transaction was executed.
- Read-only Atlas verification confirmed 10 titles (5 movies, 5 TV shows), 6 accounts (including 1 administrator), and 5 valid watchlist relationships. The student reports completing Compass document insertion/query exercises and capturing nine recommended database screenshots. No screenshot files were present in the project workspace during finalization, so they were not inspected or added to the submission evidence folder.
- Compass was not detected at checked executable paths, running-process list, or Windows uninstall registry. The user reports a successful Compass connection; install status is not independently confirmed on this Windows environment.
- `.env` is Git-ignored and contains the private Atlas URI and a separate session secret. Never send the URI, password, or session secret in chat or screenshots.
- The instructor photos require a server-rendered Express/EJS MVC app and a MongoDB Atlas/Compass exercise: collection design, fields/rules/references, 5–10 realistic documents per collection, query work, and screenshots. The selected course data is 10 titles, 5 users, 5 watchlists.

## 1. Create the Atlas project and free cluster

1. In your browser, sign in at [MongoDB Atlas](https://cloud.mongodb.com/) with your existing account. Atlas account users and database users are separate identities.
2. Create a new project named **Netflix Clone**. Keep it separate from the Hostel Management System project; do not open, inspect, reuse, or change that project's resources.
3. Choose **Create** and select the option explicitly labeled **Free** (currently Atlas calls this an M0 Free cluster). Choose a provider and the closest region Atlas currently offers for Free clusters. Atlas exposes only a subset of regions for Free; stop if the UI offers only a paid tier. Do not enable optional paid backup features or accept an upgrade. Atlas documents one Free cluster per project. [Free cluster setup and current limits](https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/), [Free cluster limits](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/).
4. Name the cluster exactly `netflix-clone-cluster`. If Atlas says the account/project cannot create an M0 Free cluster, stop and report that blocker; do not choose a paid tier or modify the Hostel Management System cluster. Wait for deployment to finish.
5. Under **Security → Database & Network Access → Database Users**, use the dedicated username `netflix_db_user` with its private password. Assign only built-in **readWrite** on database `netflix_clone_db`; do not use `Atlas admin`, `dbAdmin`, `readWriteAnyDatabase`, or `userAdmin`. If offered **Restrict Access to Specific Clusters**, select only `netflix-clone-cluster`. Save the password in your password manager. [Atlas database users and roles](https://www.mongodb.com/docs/atlas/security-add-mongodb-users/), [readWrite role actions](https://www.mongodb.com/docs/manual/reference/built-in-roles/).
6. In this new project's **Security → Network Access → IP Access List**, select **Add My Current IP Address**. This project has its own access list; do not copy or edit the Hostel Management System project's rules. Add only this computer's current IP, preferably as a temporary one-week entry if Atlas offers it. Do not add `0.0.0.0/0`. [Atlas IP access lists](https://www.mongodb.com/docs/atlas/security/ip-access-list/).
7. In the cluster's **Connect → Drivers → Node.js** dialog, copy the URI locally. Select a driver version compatible with the installed Mongoose/Node packages. Set its path to `/netflix_clone_db` and keep the query options Atlas supplies. Do not paste the URI into chat.

The URI must use username `netflix_db_user` and path `/netflix_clone_db`. This is a new URI for this project's cluster, not the Hostel Management System URI. If the password contains URI-reserved characters, percent-encode those characters in the URI credential portion only; do not encode the entire URI. Keep the password in your password manager and the URI only in the ignored local `.env`. Never paste either into chat.

## 2. Configure the application privately

The source uses `MONGODB_URI`, `SESSION_SECRET`, `PORT`, `NODE_ENV`, and optionally `TRUST_PROXY`. `server.js` loads `.env`; `config/db.js` connects Mongoose; `app.js` uses `MONGODB_URI` for `connect-mongo` sessions. The existing local integration suite uses separate `SCREEN_SHELF_TEST_*` values and rejects remote/Atlas hosts. Never point that suite at Atlas.

The ignored `.env` already exists. Open it locally only after the new cluster and database user are ready:

```powershell
notepad .env
```

Replace the placeholder `MONGODB_URI` with the URI copied from **Netflix Clone → netflix-clone-cluster**. Confirm it uses `netflix_db_user` and `/netflix_clone_db`. Keep `PORT=3000`, `NODE_ENV=development`, and this project's generated `SESSION_SECRET`. Do not copy `.env.example` over `.env` after this. Confirm it remains ignored:

```powershell
git check-ignore .env
```

This should print `.env`. Do not use `Get-Content .env`, `Write-Output $env:MONGODB_URI`, or screenshots of the URI. If you need to regenerate the session secret, generate it locally without printing it:

```powershell
$bytes = New-Object byte[] 48
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$secret = [Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+','-').Replace('/','_')
```

Use that value only in the local `.env` `SESSION_SECRET` line; do not commit or share it. This value protects browser sessions and is not your Atlas database password.

### Read-only Atlas check

After the URI is configured, run:

```powershell
node scripts/checkAtlasConnection.js
```

The check refuses any database other than `netflix_clone_db` and any host other than `netflix-clone-cluster.6aqw5kt.mongodb.net`. It verifies the actual connected database and checks that Atlas reports exactly one authenticated role: `readWrite` on `netflix_clone_db`. It performs a ping, reads `hello` topology information, lists existing collection names, inspects existing required unique indexes where collections exist, starts/ends a driver session, and prints no URI, password, or username. It makes no database writes. With a fresh cluster, an empty collection list and missing indexes are expected. Replica-set and logical-session values indicate transaction topology eligibility; they do not execute or prove a transaction commit.

## 3. Connect MongoDB Compass

Compass was not found installed. Install the full edition from the [official download page](https://www.mongodb.com/try/download/compass). In Atlas, open **Connect → Compass** and copy the Compass connection string. In Compass:

1. Open **New Connection** and paste the URI in the local dialog.
2. Name it `Netflix Clone Atlas` if desired. Do not save credentials in Compass if you share this Windows account; choose **Connect** without saving when possible.
3. Click **Connect**. If you edit the URI in the form, Compass may show credentials in plaintext; use **Advanced Connection Options → Authentication** to change credentials without displaying the password. Do not capture connection dialogs. [Compass Atlas connection steps](https://www.mongodb.com/docs/atlas/compass-connection/), [Compass connection safety and options](https://www.mongodb.com/docs/compass/connect/).
4. Select database `netflix_clone_db`. If it does not exist, create it with the first collection `titles` using Compass **Create Database**. If it already exists or has records, stop before importing: record the existing counts and do not drop, clear, or duplicate them.

## 4. Insert the course documents manually

The student reports that the instructor's manual document entry is complete; do not repeat imports against Atlas. The prepared reference files in `docs/compass/` contain schema-shaped example data. For submission safety, the five sample user `passwordHash` values are redacted placeholders, not usable hashes or login credentials. The student's Atlas documents are separate from those local examples.

The original insertion procedure follows for reference only. It is not an instruction to rerun the already completed Compass exercise:

1. In `titles`, choose **Add Data → Insert Document → JSON**. Copy one object at a time from `titles.sample.json`, including the `$oid` and `$date` values, click **Insert**, and repeat until all 10 are inserted.
2. Create `users` and repeat with the five objects in `users.sample.json`.
3. Create `watchlists` and insert its five objects from `watchlists.sample.json` only after the referenced users and titles exist.
4. Refresh Compass and check counts: titles 10 (five `movie`, five `tv`), users 5 in the original course set (6 including the administrator), watchlists 5. Filters for linked IDs should find exactly one matching user and title for each watchlist. Compass JSON insert supports Extended JSON BSON wrappers such as `$oid` and `$date`. If the instructor permits bulk import, Compass **Add Data → Import JSON or CSV File** also accepts JSON arrays; confirm with the instructor whether bulk import satisfies the manual-entry requirement before using it. [Compass Insert Documents](https://www.mongodb.com/docs/compass/documents/insert/), [Compass JSON import](https://www.mongodb.com/docs/compass/import-export/).

**Do not run `npm run seed` against this Atlas course database.** The existing seed requires a database name containing `dev`; it is intended for the separate local development databases, not `netflix_clone_db`. The student reports the manual Compass data insertion and query exercise are complete; current read-only Atlas counts are recorded above. Do not repeat the import or queries for this submission review.

### Create and verify indexes before the application writes

In each collection's **Indexes** tab, check for existing indexes first. Create only missing ones:

| Collection | Index keys | Option |
|---|---|---|
| `users` | `email: 1` | Unique |
| `titles` | `slug: 1` | Unique |
| `watchlists` | `user: 1`, then `title: 1` | Compound, Unique |
| `titles` | `type: 1`, then `releaseYear: -1` | Compound |
| `titles` | `title: text`, then `genres: text` | Compound text |

The first three are required uniqueness constraints. The last two match `models/Title.js`. The sample values have unique emails, slugs, and user/title pairs, so the unique indexes should build. If an index build reports duplicates, stop and inspect the offending records; do not delete records to force it. Compass documents index creation in [Manage Indexes](https://www.mongodb.com/docs/compass/indexes/).

The `sessions` collection is created by `connect-mongo` after authentication; it is not one of the three initial course data collections. The five sample hashes are not credentials. The current six-account total is the five course accounts plus the administrator. The administrator has already been created. If provisioning is ever repeated, use an unused email: `scripts/createAdmin.js` rejects an existing email and will not promote or overwrite it. Never make a sample account admin or use demo credentials on a public deployment.

## 5. Run the Compass query exercise

The complete query table, filters, sort/projection documents, expected sample results, and equivalent Mongoose calls are in [DATABASE_QUERIES.md](DATABASE_QUERIES.md). The student reports running the Compass query exercises; this review did not repeat them. No query-result screenshots were found in the project evidence folder.

## 6. Temporary CRUD exercise

The insert/update/delete task is prepared in `DATABASE_QUERIES.md`; it is not run here. Only perform it after you have verified the 10/5/5 baseline and captured those screenshots. Use the unique slug filter for every action, verify the update, and delete only that temporary record so the title count returns to 10. Never delete a course sample or existing record. The user explicitly requested that mutating Atlas exercises wait for authorization; no Atlas write has occurred.

## 7. Start and smoke-check the application

After Compass confirms the three collections, relationships, and indexes, start from the project root:

```powershell
npm run dev
```

Then in a second PowerShell window make read-only HTTP requests:

```powershell
(Invoke-WebRequest http://localhost:3000/).StatusCode
(Invoke-RestMethod http://localhost:3000/api/titles).data.Count
(Invoke-RestMethod 'http://localhost:3000/api/titles?type=movie').data.Count
(Invoke-RestMethod 'http://localhost:3000/api/titles?type=tv').data.Count
```

Expected catalogue counts are 10 titles, 5 movies and 5 TV shows. The H.3 read-only inspection also confirmed 6 accounts and 5 valid watchlist relationships. Milestone F.4 previously verified Atlas-backed page/API responses; current credential and collection verification is in [DEPLOYMENT.md](DEPLOYMENT.md). Do not report visual responsiveness or embedded playback without the separate Milestone G browser evidence.

### Administrator provisioning

The `admin:create` script reads `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` from the environment plus `MONGODB_URI` from `.env`; password length must be at least 16 characters. The administrator already exists. If you provision a separate administrator in a future disposable environment, use an unused email; the script rejects existing email addresses.

```powershell
$env:ADMIN_NAME = 'Netflix Clone Administrator'
$env:ADMIN_EMAIL = 'your-new-unused-address@example.edu'
$secure = Read-Host 'Enter a new private administrator password (16+ chars)' -AsSecureString
$env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', $secure).Password
npm run admin:create
Remove-Item Env:ADMIN_NAME,Env:ADMIN_EMAIL,Env:ADMIN_PASSWORD -ErrorAction SilentlyContinue
Remove-Variable secure -ErrorAction SilentlyContinue
```

The script succeeds only when it creates a new account. Do not run it against the submission Atlas database for this review. Never capture or share the password prompt, shell output containing environment values, or a user document's `passwordHash`.

## 8. Screenshot checklist

The instructor explicitly requires screenshots of data in Compass but gives no exact screenshot count or prescribed query screenshot list. The items below are suggested views to demonstrate the work, not additional instructor requirements. No screenshot files were found in `submission-evidence/database`. If preparing separate evidence, capture genuine Compass screenshots and exclude connection URIs, passwords, session cookies, and password hashes.

1. Atlas project and Free cluster overview, with no credentials visible.
2. Connected Compass sidebar and the `netflix_clone_db` database.
3. Collections list and current counts: titles 10, users 6, watchlists 5.
4. Titles list filtered to `type: "movie"` (5 results).
5. Titles list filtered to `type: "tv"` (5 results).
6. Genre filter `genres: "Action"` (4 results).
7. Release year filter/sort.
8. ObjectId lookup for Extraction 2.
9. Watchlist record and relationship aggregation; show names/titles, not hashes.
10. Indexes tab showing email, slug, and compound user/title unique indexes.
11. Temporary CRUD insert, updated field, and deleted result, if CRUD screenshots are assigned; then show title count restored to 10.
12. Application homepage/API response backed by hosted titles.

Take user collection screenshots only with a projection such as `{ name: 1, email: 1, role: 1, _id: 0 }`; this excludes `passwordHash`. The student reports capturing nine recommended database screenshots, but no screenshot files were available in the repository to inspect during finalization.

## 9. Common connection errors

- **IP not on access list / server selection timeout:** recheck that Atlas contains this computer's current public IP. Add only that address; networks may change.
- **Authentication failed:** confirm the database username/password (not Atlas website login), percent-encode reserved characters in the URI credential section, and ensure the user is assigned on this project.
- **Authentication succeeds but access denied:** confirm `readWrite` is assigned to `netflix_clone_db` and Compass/application use that same URI database path.
- **SRV/DNS lookup failure:** check the copied SRV hostname, network DNS, and Atlas cluster status. Do not disable TLS verification.
- **Missing unique index:** inspect duplicates first. Build the required unique index in Compass; do not start normal app writes until it exists.
- **Collection list empty:** on a new Atlas database this is expected until Compass creates collections and inserts documents.

## 10. Reproducibility and boundaries

Local regression commands and the exact `SCREEN_SHELF_TEST_*` variables are in [TESTING.md](TESTING.md). Keep those variables pointed to `127.0.0.1:27019/screen_shelf_test`; they are not Atlas variables. The Atlas preflight is read-only. It does not prove transaction execution. Milestone F.4 performed no seed/import, course-record update, deployment, or public push.
