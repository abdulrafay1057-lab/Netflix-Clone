# Course requirement traceability

Both instructor photographs were reviewed before this correction pass. Photo 1 specifies semantic pages, hand-written responsive CSS, browser behavior, Node/Express MVC, REST JSON, sessions/cookies/security, MongoDB/Mongoose, testing and public deployment. Photo 2 specifies the frontend pages/forms and sample content, shared headers/footers and project folders, then collections/relationships, 5–10 realistic documents per collection using MongoDB Compass, queries/screenshots, and finally the MVC backend, CRUD/API, accounts and deployment.

| Photo requirement | Project implementation | Evidence and remaining work | Status |
|---|---|---|---|
| Semantic pages, forms, shared navigation/footer | EJS views in `views/`, partials, route modules | Server-rendered smoke tests pass; full browser interaction not run | Implemented; browser review pending |
| Tailwind plus hand-written responsive CSS, Flexbox/Grid/media queries | `src/input.css`, Tailwind classes, `public/css/styles.css` | CSS build run in final checks; viewport review needs browser and database-backed app | Implemented; visual review pending |
| Vanilla JS/ES6, DOM and Fetch behavior | `public/js/site.js` | Syntax and safe-text regression checks; manual interactions pending | Implemented |
| Realistic movie and TV sample categories | 17 source records; default 10-title balanced course selection | Seed selection tests pass; seed not run against a database | Prepared; database run pending |
| Five to ten records in each application collection using Compass | 10 titles, five users, five watchlists in seed selection and sanitized Compass samples | `docs/compass/*.sample.json`; manual import, inspection and genuine screenshots remain student work | Prepared; Compass exercise pending |
| GitHub repository and checkpoint commits | Local Git repository initialized on `main` with one genuine baseline commit in Milestone D; no remote configured | Student must create the private GitHub repository, review public asset permissions, configure the exact remote URL, and push only after authorization | Local baseline complete; GitHub remote/push pending |
| MongoDB fields, rules, references, queries | Mongoose schemas and database documents | Model/query tests and docs; no Atlas/Compass connection | Implemented; live inspection pending |
| Express MVC and JSON API | `app.js`, `routes/`, `controllers/`, `models/`, `services/` | Route, validation, error and search tests; DB-dependent tests are opt-in and skipped without a dedicated local replica set | Implemented; real DB verification pending |
| Registration/login, hash, session and role checks | Auth controller, bcrypt, `express-session`, `connect-mongo`, auth middleware | Unit checks cover role forcing, hashing, invalid credentials, CSRF and guest/standard-user protections; full HTTP/database lifecycle pending | Implemented; integration pending |
| Watchlist ownership and title CRUD | Scoped watchlist controller and admin API | Handler contract tests; local replica-set verification pending | Implemented; integration pending |
| Security and error handling | Helmet, CSRF, input allowlists, rate limit, safe error middleware | Regression tests cover malformed/large bodies, sanitized 500, API validation and access checks | Implemented; broader manual review pending |
| Official trailer catalog with fallback | 17 official references; iframe is reset on close; fallback says “open the official trailer page” | Source matrix dated 2026-12-07; embedded playback remains untested | Implemented; playback pending |
| Tests and final review | Node built-in unit and opt-in DB suite | See `TESTING.md` for exact counts and execution status | Unit tests run; real DB and browser pending |
| Public deployment | Deployment guide | No account, Atlas connection, public URL or hosting action was made | Pending student deployment |

Photo 1's layers map to EJS pages (`views/`), Tailwind and handwritten CSS (`src/input.css` and `public/css/`), browser behavior (`public/js/site.js`), Express/MVC (`server.js`, `app.js`, `routes/`, `controllers/`, `models/`), accounts and data (`middleware/`, `services/`), testing and the deployment guide.

One local initial baseline commit now exists. No GitHub remote or push, Atlas/Compass screenshots, browser layout review, or deployment URL is claimed. `sessions` is an infrastructure collection created by real authentication and is not populated with fabricated documents to satisfy the three application-collection exercise.
