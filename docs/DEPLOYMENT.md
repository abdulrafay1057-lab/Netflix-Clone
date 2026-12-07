# Deployment checklist

Deployment has not been performed. It requires the student's Atlas and hosting accounts.

## Prepare the database

1. Create the separate Atlas project `Netflix Clone` and cluster `netflix-clone-cluster` on M0 Free, if Atlas confirms it is available. Use the logical database name `netflix_clone_db`; do not reuse or access Hostel Management System resources.
2. Create dedicated user `netflix_app_user` with `readWrite` only on `netflix_clone_db`. Configure a project-specific IP access list with only required current IPs; never use `0.0.0.0/0`.
3. Copy the Atlas SRV URI. Keep its username/password private and URL-encode special characters.
4. Add `MONGODB_URI` to the hosting provider's environment settings. Do not commit `.env`.
5. For the course exercise, create the initial 10 titles, 5 users and 5 watchlists through Compass as instructed in `COMPASS_GUIDE.md`; take evidence before any additional account is created. Do not run a seed script against `netflix_clone_db`.
6. For local development only, `npm run seed` or `npm run seed:expanded` can populate a separately named disposable database containing `dev`; set matching `SEED_DATABASE_NAME`, `CONFIRM_DEVELOPMENT_SEED=I_AM_SEEDING_<database-name>`, and `NODE_ENV=development`. The scripts are additive and never delete records. Compass sample files are prepared by `npm run samples:compass`.
7. Provision an administrator only after the initial five-user course evidence is captured. Use a new email, distinct from the Compass sample users, and private `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` values with `npm run admin:create`. Never use seed accounts in production.

## Deploy the Node application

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
