# Course requirement traceability

Both instructor photographs were reviewed before this correction pass. Photo 1 specifies semantic pages, hand-written responsive CSS, browser behavior, Node/Express MVC, REST JSON, sessions/cookies/security, MongoDB/Mongoose, testing and public deployment. Photo 2 specifies the frontend pages/forms and sample content, shared headers/footers and project folders, then collections/relationships, 5–10 realistic documents per collection using MongoDB Compass, queries/screenshots, and finally the MVC backend, CRUD/API, accounts and deployment.

| Photo requirement | Project implementation | Evidence and remaining work | Status |
|---|---|---|---|
| Semantic pages, forms, shared navigation/footer | EJS views in `views/`, partials, route modules | Server-rendered smoke tests pass; full browser interaction not run | Implemented; browser review pending |
| Tailwind plus hand-written responsive CSS, Flexbox/Grid/media queries | `src/input.css`, Tailwind classes, `public/css/styles.css` | CSS build run in final checks; viewport review needs browser and database-backed app | Implemented; visual review pending |
| Vanilla JS/ES6, DOM and Fetch behavior | `public/js/site.js` | Syntax and safe-text regression checks; manual interactions pending | Implemented |
| Realistic movie and TV sample categories | 17 source records; default 10-title balanced course selection | Local seed DB verified 10 titles: five movies and five TV shows; expanded DB verified 17 | Local seed verified; Atlas/Compass pending |
| Five to ten records in each application collection using Compass | Local seed DB contains 10 titles, five users and five watchlist entries with valid references | Local MongoDB counts checked; manual import/inspection and genuine Compass screenshots remain student work | Local data verified; Compass exercise pending |
| GitHub repository and checkpoint commits | Local Git repository on `main` with the Milestone D baseline and Milestone E checkpoint | An `origin` remote was present at inspection and left unchanged; no fetch or push was performed. Review its target and asset permissions before any public use | Local checkpoint complete; remote review/push pending |
| MongoDB fields, rules, references, queries | Mongoose schemas and database documents | Model/query tests and docs; no Atlas/Compass connection | Implemented; live inspection pending |
| Express MVC and JSON API | `app.js`, `routes/`, `controllers/`, `models/`, `services/` | All 11 database integration cases passed against the local replica set | Local DB verification passed; Atlas pending |
| Registration/login, hash, session and role checks | Auth controller, bcrypt, `express-session`, `connect-mongo`, auth middleware | HTTP registration/login/logout tests used real users and MongoDB session documents; direct API auth and CSRF checks passed | Local integration passed |
| Watchlist ownership and title CRUD | Scoped watchlist controller and admin API | API creation/removal, two-user ownership, CRUD persistence, concurrent saves, transactions and actual indexes verified | Local integration passed |
| Security and error handling | Helmet, CSRF, input allowlists, rate limit, safe error middleware | Regression tests cover malformed/large bodies, sanitized 500, API validation and access checks | Implemented; broader manual review pending |
| Official trailer catalog with fallback | 17 official references; iframe is reset on close; fallback says “open the official trailer page” | Source matrix dated 2026-12-07; embedded playback remains untested | Implemented; playback pending |
| Tests and final review | Node built-in unit and opt-in DB suite | Offline 23 passed/11 gated skips; DB suite 11 passed/0 failed/0 skipped; CSS, syntax, EJS, poster and sample checks passed | Local checks passed; browser review pending |
| Public deployment | Deployment guide | No account, Atlas connection, public URL or hosting action was made | Pending student deployment |

Photo 1's layers map to EJS pages (`views/`), Tailwind and handwritten CSS (`src/input.css` and `public/css/`), browser behavior (`public/js/site.js`), Express/MVC (`server.js`, `app.js`, `routes/`, `controllers/`, `models/`), accounts and data (`middleware/`, `services/`), testing and the deployment guide.

One local initial baseline commit existed at Milestone D. Milestone E's local database verification does not complete Atlas/Compass, browser, GitHub remote/push, or deployment tasks. No screenshots or deployment URL are claimed. `sessions` is an infrastructure collection created by real authentication and is not populated with fabricated documents to satisfy the three application-collection exercise.
