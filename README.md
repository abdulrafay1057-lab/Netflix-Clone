# Netflix Clone — CSC 324 Web Application Development

Netflix Clone is an independent university project for CSC 324 Web Application Development. It demonstrates a server-rendered Express/EJS website, MongoDB/Mongoose data, session accounts, Fetch APIs, and a personal watchlist. It is not affiliated with Netflix, does not ask for Netflix credentials, and links only to verified official trailers. It never hosts full films or episodes.

## Features

- Responsive home, movies, TV shows, search, title details, sign-in, registration, profile, My List, and admin pages.
- Server-side EJS rendering with shared navigation, title-card, messages, and footer partials.
- Separate movie and TV catalogues with search, genre filtering, and sorting.
- Mongoose validation, title indexes, user/title watchlist references, and a compound unique watchlist index.
- Bcrypt password hashes, MongoDB-backed sessions, CSRF protection, login rate limits, and server-side role checks.
- REST JSON routes for title search, catalogue retrieval, watchlist operations, and administrator CRUD.
- Official trailer modal using the privacy-enhanced YouTube embed; closing removes the iframe. Unverified trailers remain unavailable.
- Local Tailwind build plus handwritten CSS for responsive layout, grid, flexbox, and accessible focus styles.

## Stack and dependencies

Node.js and Express serve EJS pages and JSON APIs. Mongoose models MongoDB data; `express-session` and `connect-mongo` persist sessions; `bcryptjs` hashes passwords; `helmet` applies HTTP security headers; `express-rate-limit` limits login/registration requests; `dotenv` reads local settings. Tailwind CSS is compiled locally. Nodemon is a development convenience. No front-end framework, JWT, SQL, or external recommendation service is used.

## MVC and folder map

```text
app.js, server.js        Express configuration and startup
config/db.js             MongoDB connection
models/                  User, Title, Watchlist schemas
controllers/             Page, account, title, watchlist, admin logic
routes/                  HTML and JSON URL definitions
middleware/               Authentication, CSRF, validation, error handling
views/                    EJS pages and shared partials
public/css, public/js     Built stylesheet and browser JavaScript
public/images             Supplied poster assets
scripts/                  Development seed and admin provisioning
tests/                    Node built-in test suite
docs/                     Course, database, API, deployment and viva notes
```

Routes select a controller. Controllers call Mongoose models, then render an EJS view or return JSON. Shared access and validation rules live in middleware.

## Install and run (Windows PowerShell)

```powershell
cd C:\Users\laptop\OneDrive\Desktop\netflix_clone
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

Configure the ignored `.env` locally. Never replace an existing `.env` with `.env.example`, commit it, or share its contents. Set `PORT=3000`, `NODE_ENV=development`, and `TRUST_PROXY=0` for local use. Set `MONGODB_URI` to the private Netflix Clone Atlas URI for the approved cluster and `netflix_clone_db`, using the dedicated application account and `admin` authentication database. Set a unique `SESSION_SECRET` of at least 32 characters. `.env.example` shows the required variable names and URI shape but contains placeholders only. Do not put actual values in documentation or screenshots.

Start the final local demonstration with:

```powershell
npm start
```

The server should report `Netflix Clone is listening on http://localhost:3000`; open that address in the browser. `npm run dev` is available for development with automatic restarts. The application validates the Atlas hostname, database, and dedicated remote username before connecting. Do not run the seed scripts against Atlas. For separate disposable local development databases only, the seed commands require the explicit development confirmation described below.

The default course seed prepares 10 titles (five movies and five TV shows), five demo users, and five watchlist links. `npm run seed:expanded` selects all 17 title records. Both modes are additive and require `NODE_ENV=development`, a loopback MongoDB URI whose database name contains `dev`, matching `SEED_DATABASE_NAME`, and explicit `CONFIRM_DEVELOPMENT_SEED`. The app does not require seeding to start.

For example, configure a local development database in PowerShell:

```powershell
$env:NODE_ENV = 'development'
$env:MONGODB_URI = 'mongodb://127.0.0.1:27017/screen_shelf_dev'
$env:SEED_DATABASE_NAME = 'screen_shelf_dev'
$env:CONFIRM_DEVELOPMENT_SEED = 'I_AM_SEEDING_screen_shelf_dev'
npm run seed
# Optional expanded catalogue: npm run seed:expanded
Remove-Item Env:NODE_ENV,Env:MONGODB_URI,Env:SEED_DATABASE_NAME,Env:CONFIRM_DEVELOPMENT_SEED
```

Compass sample files are under `docs/compass/`; user password-hash fields in the submission copy are redacted placeholders and cannot authenticate. The student reports already completing the manual Compass exercise. Do not rerun imports or seed Atlas for submission.

The `.env` values are read on each application start; restart after changing them. For a local Tailwind rebuild use `npm run build:css`. The app fails clearly if the MongoDB URI or session secret is missing.

### Provision an administrator

Use an unused email. Enter credentials privately in PowerShell; the password prompt is masked, the password is held only in the process environment for the command, then cleared. The script rejects an existing email and never promotes or overwrites that account:

```powershell
$env:ADMIN_NAME = Read-Host 'Administrator name'
$env:ADMIN_EMAIL = Read-Host 'New, unused administrator email'
$securePassword = Read-Host 'Administrator password (16+ characters, letters and numbers)' -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
    $env:ADMIN_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    npm run admin:create
}
finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
    $securePassword.Dispose()
    Remove-Item Env:ADMIN_NAME, Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD -ErrorAction SilentlyContinue
}
```

The script hashes the password and creates a new administrator only. Public registration always assigns the `user` role.

## Pages and REST API

Public HTML: `/`, `/movies`, `/tv-shows`, `/titles/:id`, `/search`, `/login`, `/register`. Signed-in pages: `/profile`, `/my-list`. Admin pages: `/admin`, `/admin/titles/new`, `/admin/titles/:id/edit`.

JSON: `GET /api/titles`, `GET /api/titles/search`, `GET /api/titles/:id`, `GET/POST /api/watchlist`, `DELETE /api/watchlist/:titleId`, and admin-only `POST/PUT/DELETE /api/admin/titles`. State changes require a session and CSRF header. Full route details and response expectations are in [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

## Database and Compass

Schema, fields, constraints, relationships, and local MongoDB results are in [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md). The Atlas and manual Compass exercise is in [docs/COMPASS_GUIDE.md](docs/COMPASS_GUIDE.md), with query filters and Mongoose equivalents in [docs/DATABASE_QUERIES.md](docs/DATABASE_QUERIES.md). All 17 catalogue records have official trailer references; their publisher and season context, source verification, and playback verification status are recorded in [docs/ASSET_SOURCES.md](docs/ASSET_SOURCES.md).

## Test

```powershell
npm test
```

Prior verification includes 23 offline checks passed with 11 opt-in database tests skipped, 11 local replica-set integration cases passed, Atlas preflight, and student-confirmed browser acceptance. The student confirms Compass insertion/query exercises, all ten trailer playbacks, all 16 regular-user checks, and administrator CRUD using a temporary title that was subsequently deleted. H.3 verified Atlas data counts read-only; after credential replacement the student restarted the app and confirmed the server reported listening at `http://localhost:3000`. The student also reports capturing nine recommended Compass screenshots, but the files were not present in this workspace and were not inspected. The intended demonstration is local with Atlas. Public deployment is intentionally skipped although the instructor explicitly requests a public URL; see [docs/COURSE_REQUIREMENTS.md](docs/COURSE_REQUIREMENTS.md).

## Security and content policy

Passwords are bcrypt hashes. Sessions are stored in MongoDB; cookies are HttpOnly, SameSite=Lax and Secure in production. CSRF tokens protect writes, login/registration are rate-limited, database filters are built from allowed fields, EJS escapes values, and browser results use DOM `textContent`. Admin permissions are checked on the server. Login and registration limits are process-local and intended for a single-instance course app. Only HTTPS YouTube references can be stored, and only verified official references are shown as trailers; Milestone G playback observations are recorded in [docs/ASSET_SOURCES.md](docs/ASSET_SOURCES.md).

## Course and viva

See [docs/COURSE_REQUIREMENTS.md](docs/COURSE_REQUIREMENTS.md) for the instructor-photo traceability table, evidence boundaries, and local-only demonstration decision. [docs/VIVA_GUIDE.md](docs/VIVA_GUIDE.md) explains request lifecycles using this code. [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) records the local demonstration and lists public-hosting requirements if the decision changes.
