# Deployment checklist

Deployment has not been performed. It requires the student's Atlas and hosting accounts.

## Prepare the database

1. Create an Atlas project and database named `screenshelf`.
2. Create a database user with a long unique password and allow only your deployment host's egress IP where practical.
3. Copy the Atlas SRV URI. Keep its username/password private and URL-encode special characters.
4. Add `MONGODB_URI` to the hosting provider's environment settings. Do not commit `.env`.
5. Do not use production Atlas data for course seeding. For course sample preparation, point the seed only at an explicitly disposable development database whose name includes `dev`; set matching `SEED_DATABASE_NAME` and `CONFIRM_DEVELOPMENT_SEED=I_AM_SEEDING_<database-name>` plus `NODE_ENV=development`.
6. Run `npm run seed` for 10 course titles, five demo users and five watchlist links; optionally run `npm run seed:expanded` for all 17 titles. The scripts are additive, skip existing rows, and never delete records. Use `npm run samples:compass` to prepare JSON import files; the required Compass exercise and screenshots must be completed manually.
7. Provision production administrator credentials separately with `npm run admin:create` using private `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` environment variables. Never use the seed accounts in production.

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
