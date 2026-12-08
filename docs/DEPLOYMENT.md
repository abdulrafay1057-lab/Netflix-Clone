# Deployment checklist

Deployment has not been performed. Development uses the separate Netflix Clone Atlas environment. The student reports completing the Compass exercises and local browser acceptance, including administrator login/dashboard and all ten trailer playback checks. See [TESTING.md](TESTING.md) for verified and user-reported details.

**Final demonstration decision:** keep the application local at `http://localhost:3000` using Atlas; do not configure a hosting platform. The instructor's shipping requirement asks for a public URL, so that course submission item remains incomplete unless the instructor waives it. Admin catalogue CRUD demonstration and Compass screenshot evidence are also still unconfirmed/missing as detailed in [COURSE_REQUIREMENTS.md](COURSE_REQUIREMENTS.md).

### Milestone H.3 — Atlas account replacement

On 2026-12-08, the read-only preflight authenticated the current `netflix_db_user` identity against authentication database `admin`, connected to `netflix_clone_db` on the guarded Netflix Clone hostname, and confirmed exactly `readWrite` on `netflix_clone_db`. Required unique indexes were present on users, titles, and watchlists. The topology reported replica-set, logical-session, and writable-primary support, so it is transaction-eligible; no transaction was run. Separate read-only counts confirmed 10 titles (5 movies, 5 TV shows), 6 accounts (including 1 administrator), and 5 watchlist records whose user and title references all resolve. The preflight and count check performed no writes. The retired database user is no longer used. This confirms topology capability, not transaction execution.

The current environment's startup check found an existing `node server.js` process listening on port 3000. Both `npm start` attempts connected to Atlas successfully using the updated local environment before the HTTP listener returned `EADDRINUSE`; no duplicate server was started. The existing process was not restarted or attributed to this project, so confirm its owner and perform a controlled restart before treating the port-3000 app instance as verified.

## Production readiness requirements

Use Node.js 24 LTS or a newer supported LTS release. The project now declares Node.js `>=24`; Node.js 20 reached end of life on 2026-03-24. [Node.js release schedule](https://nodejs.org/en/about/previous-releases/)

Set these environment variables in the hosting provider's private settings (do not commit them):

| Name | Production setting |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | Use the port assigned by the host; the application defaults to `3000` when unset. |
| `MONGODB_URI` | Private SRV URI for `netflix-clone-cluster.6aqw5kt.mongodb.net/netflix_clone_db`, authenticated as `netflix_db_user` with `authSource=admin` (implicit driver default if omitted). Percent-encode reserved password characters. |
| `SESSION_SECRET` | Newly generated, unique random secret of at least 32 characters. |
| `TRUST_PROXY` | Set to `1` only when the app is behind exactly one trusted reverse proxy that sets forwarded headers. Otherwise use `0` or leave unset. |

Do not configure seed variables in production. The Atlas connection guard permits remote access only to the confirmed Netflix Clone hostname and `netflix_clone_db`; preserve that guard. The Atlas IP access list must allow only the host's documented outbound IP address(es), never `0.0.0.0/0`. Confirm the M0 cluster's available connection capacity and provider egress behavior before selecting a host.

Build and start with `npm install` (the `postinstall` hook runs the Tailwind build) and `npm start`. `npm run build:css` is available for an explicit build. The app uses Helmet CSP that permits the YouTube IFrame API script and `youtube-nocookie.com` trailer frames; retain those host-specific directives. CSRF tokens are enforced for unsafe requests. Sessions use the Atlas-backed `sessions` collection with a 14-day TTL and `httpOnly`, `sameSite=lax`, `secure` cookies in production. Use HTTPS and configure `TRUST_PROXY` to match the actual trusted proxy topology so Express recognizes secure requests and cookies.

The server validates a configured `SESSION_SECRET` length and validates the database URI against the fixed Atlas hostname and database before connecting. Database connection failures stop startup. Client errors are generic; unexpected 500 details are logged only on the server. Protect host logs and avoid logging environment values or connection URIs.

### Session-secret rotation before deployment

The previous Atlas database user was retired and replaced by `netflix_db_user` in Milestone H.3. Its credentials are kept in the ignored local `.env`; the old account was deleted. The previously exposed session secret still needs a fresh production value unless the student has separately confirmed that it was rotated. Do not reuse any exposed secret.

1. Generate a unique random production session secret (at least 32 characters; 48 random bytes is suitable) and store it in a password manager.
2. Enter it directly into the hosting provider's private `SESSION_SECRET` setting. Do not put it in a command, chat, ticket, source file, or screenshot.
3. Restart/redeploy the application so it reads the new value. Changing the session secret invalidates existing signed sessions, so users will need to sign in again. Update the local ignored `.env` only if local development should use the new secret.
4. Remove the previously exposed value from provider settings and any locations where it was disclosed, if applicable. Never commit `.env` or a secret-bearing deployment file.

Before public deployment, administrator catalogue CRUD is still not explicitly verified. The authorized QA user/watchlist cleanup is complete; the administrator and course data remain intact.

## Prepare the database

1. The separate project `Netflix Clone`, M0 Free cluster `netflix-clone-cluster`, database `netflix_clone_db`, and dedicated `netflix_db_user` were verified in earlier milestones. Never reuse or access Hostel Management System resources.
2. The database user is restricted to `readWrite` on `netflix_clone_db`; local Atlas access uses the project's current-IP access list. For deployment, add only the hosting service's required egress address(es); never use `0.0.0.0/0` by default.
3. Keep the local Atlas SRV URI private and URL-encode special characters. Create a separate production secret configuration at the host; do not copy `.env` into Git or a public artifact.
4. The student reports completing the initial 10-title, 5-user, 5-watchlist Compass exercise and query work. Screenshots were not reviewed here. Do not run a seed script against `netflix_clone_db`.
5. The student has created and signed into the dedicated administrator account. `scripts/createAdmin.js` rejects an existing email; do not reuse a course account or provision another administrator unnecessarily.
6. For local development only, `npm run seed` or `npm run seed:expanded` can populate a separately named disposable database containing `dev`; set matching `SEED_DATABASE_NAME`, `CONFIRM_DEVELOPMENT_SEED=I_AM_SEEDING_<database-name>`, and `NODE_ENV=development`. The scripts are additive and never delete records. Compass sample files are prepared by `npm run samples:compass`.

## Deploy the Node application

Public deployment still requires an authorized repository push, a selected host, host-specific production environment values and Atlas network access, HTTPS, deployment smoke tests, and review of asset redistribution rights. No deployment or public repository action has been performed.

1. Push your reviewed project to a GitHub repository using your regular course checkpoints. Verify `.env` is ignored before pushing.
2. Create a Node.js web service on a host that supports persistent outbound MongoDB TLS connections.
3. Use a supported Node.js LTS version 24 or newer. Configure build command `npm install` (the `postinstall` hook builds the local Tailwind stylesheet) and start command `npm start`.
4. Configure the production variables listed above, including the rotated secrets and host-assigned `PORT`.
5. HTTPS is required in production for `Secure` session cookies. Set `TRUST_PROXY=1` only for exactly one trusted reverse proxy; otherwise leave it unset/0.
6. Confirm Atlas permits the hosting service to connect. Avoid opening Atlas to all IPs unless the provider requires it and course policy allows it.
7. Verify homepage, movie/TV separation, search, details, registration, sign-in, logout, My List ownership, admin access, and trailer fallback using the public HTTPS URL.

## Common issues

- **Missing `MONGODB_URI` / server selection timeout:** check secret names, encoded credentials, Atlas IP access and database user permissions.
- **Session secret warning:** use a random value at least 32 characters long; never reuse a public example.
- **Secure cookie not saved locally:** `Secure` cookies require HTTPS; production should use HTTPS.
- **Styles appear unstyled:** check build logs for `npm run build:css` and ensure `public/css/styles.css` is deployed.
- **Login redirects or CSRF errors:** use the same HTTPS origin and browser session, and do not cache form pages between deployments.
- **Trailer does not embed:** the official channel may disable embedding or the browser may block third-party media; the page provides an official YouTube fallback link.
- **Poster asset rights:** the bundled poster files came with the starter project, but their source credits and redistribution licenses were not supplied. Public redistribution rights remain unverified for the entire bundled poster collection. Do not deploy/publish those files until permission is confirmed or the posters are replaced with licensed assets. See [ASSET_SOURCES.md](ASSET_SOURCES.md).
- **Rate limit differs across app instances:** login and registration limits use process-local memory and reset when the process restarts. This is acceptable for the course's simple single-instance app; multiple instances need a shared limiter store if the deployment requires consistent cross-instance limits.

Do not claim a public URL until a real hosting deployment succeeds.
