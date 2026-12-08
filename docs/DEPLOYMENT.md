# Deployment checklist

Deployment has not been performed. Development uses the separate Netflix Clone Atlas environment. The student reports completing the Compass exercises and local browser acceptance, including administrator login/dashboard and all ten trailer playback checks. See [TESTING.md](TESTING.md) for verified and user-reported details.

Before public deployment, administrator catalogue CRUD is still not explicitly verified, and the recent QA user/watchlist cleanup awaits the student's approval. Do not remove the administrator or any course data.

## Prepare the database

1. The separate project `Netflix Clone`, M0 Free cluster `netflix-clone-cluster`, database `netflix_clone_db`, and dedicated `netflix_app_user` were verified in earlier milestones. Never reuse or access Hostel Management System resources.
2. The database user is restricted to `readWrite` on `netflix_clone_db`; local Atlas access uses the project's current-IP access list. For deployment, add only the hosting service's required egress address(es); never use `0.0.0.0/0` by default.
3. Keep the local Atlas SRV URI private and URL-encode special characters. Create a separate production secret configuration at the host; do not copy `.env` into Git or a public artifact.
4. The student reports completing the initial 10-title, 5-user, 5-watchlist Compass exercise and query work. Screenshots were not reviewed here. Do not run a seed script against `netflix_clone_db`.
5. The student has created and signed into the dedicated administrator account. `scripts/createAdmin.js` rejects an existing email; do not reuse a course account or provision another administrator unnecessarily.
6. For local development only, `npm run seed` or `npm run seed:expanded` can populate a separately named disposable database containing `dev`; set matching `SEED_DATABASE_NAME`, `CONFIRM_DEVELOPMENT_SEED=I_AM_SEEDING_<database-name>`, and `NODE_ENV=development`. The scripts are additive and never delete records. Compass sample files are prepared by `npm run samples:compass`.

## Deploy the Node application

Public deployment still requires an authorized repository push, a selected host, host-specific production environment values and Atlas network access, HTTPS, deployment smoke tests, and review of asset redistribution rights. No deployment or public repository action has been performed.

1. Push your reviewed project to a GitHub repository using your regular course checkpoints. Verify `.env` is ignored before pushing.
2. Create a Node.js web service on a host that supports persistent outbound MongoDB TLS connections.
3. Configure build command `npm install` (the `postinstall` hook builds the local Tailwind stylesheet) and start command `npm start`.
4. Configure `NODE_ENV=production`, `MONGODB_URI`, `SESSION_SECRET` and any required host port setting. The service reads `PORT` and defaults to 3000.
5. HTTPS is required in production for `Secure` session cookies. Set `TRUST_PROXY=1` only if your selected host documents a trusted reverse proxy in front of the app; otherwise leave it unset/0.
6. Confirm Atlas permits the hosting service to connect. Avoid opening Atlas to all IPs unless the provider requires it and course policy allows it.
7. Verify homepage, movie/TV separation, search, details, registration, sign-in, logout, My List ownership, admin access, and trailer fallback using the public HTTPS URL.

## Common issues

- **Missing `MONGODB_URI` / server selection timeout:** check secret names, encoded credentials, Atlas IP access and database user permissions.
- **Session secret warning:** use a random value at least 32 characters long; never reuse a public example.
- **Secure cookie not saved locally:** `Secure` cookies require HTTPS; production should use HTTPS.
- **Styles appear unstyled:** check build logs for `npm run build:css` and ensure `public/css/styles.css` is deployed.
- **Login redirects or CSRF errors:** use the same HTTPS origin and browser session, and do not cache form pages between deployments.
- **Trailer does not embed:** the official channel may disable embedding or the browser may block third-party media; the page provides an official YouTube fallback link.
- **Rate limit differs across app instances:** login and registration limits use process-local memory and reset when the process restarts. This is acceptable for the course's simple single-instance app; multiple instances need a shared limiter store if the deployment requires consistent cross-instance limits.

Do not claim a public URL until a real hosting deployment succeeds.
