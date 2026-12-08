# Netflix Clone — Final University Project Report

**Course:** CSC 324 Web Application Development  
**Project:** Netflix Clone (independent educational project; not affiliated with Netflix)  
**Demonstration plan:** local application at `http://localhost:3000` using the separate MongoDB Atlas database  
**Status:** implementation and manual acceptance complete by student report; public URL requirement remains incomplete because deployment is intentionally skipped and no instructor waiver has been obtained.

## 1. Introduction

Netflix Clone is a server-rendered movie and television discovery application developed as a semester project. Visitors can browse a catalogue, search and filter titles, and view details. Registered users can manage a personal watchlist. Administrators can manage catalogue titles. The system uses MongoDB Atlas for the course database and serves the application locally for the final demonstration.

This is an independent university project. It is not affiliated with Netflix, does not request Netflix credentials, and links to official trailer sources rather than hosting films or episodes.

## 2. Project objectives

- Build a semantic, server-rendered web application with Express and EJS.
- Use the course technology stack: Node.js, Express, MVC, REST JSON, Vanilla JavaScript, Tailwind CSS, handwritten CSS, Mongoose, MongoDB Atlas, and session authentication.
- Model a catalogue and its user/watchlist relationships with documented fields, validation rules, and indexes.
- Provide public browsing, search/filtering, account pages, protected user features, and administrator catalogue management.
- Complete Compass insertion/query exercises and verify the Atlas-backed dataset.
- Perform security, automated, database, and student-led browser acceptance checks.

## 3. Functional requirements

The application supports:

- Homepage, movie and TV catalogues, search, genre filtering, sorting, and dynamic title details.
- Registration, login, profile, logout, and protected My List pages.
- Watchlist add/remove operations with ownership enforcement and duplicate prevention.
- Administrator dashboard and catalogue create/read/update/delete flows.
- Trailer dialogs with official external fallback links.
- JSON APIs for catalogue, search, title details, watchlists, and administrator operations.

The student confirms all 16 regular-user acceptance checks passed, all ten trailers played with audio and video, administrator login/dashboard succeeded, and manual administrator CRUD succeeded using a temporary title that was subsequently deleted. Temporary QA records were removed. These are student-confirmed results and were not repeated for this report.

## 4. Technology stack

| Area | Technology |
|---|---|
| Runtime and server | Node.js 24+ and Express 4 |
| Server-rendered UI | EJS templates and shared partials |
| Browser behavior | Vanilla JavaScript / ES6 and Fetch API |
| Styling | Tailwind CSS plus handwritten responsive CSS |
| Database and ODM | MongoDB Atlas and Mongoose |
| Accounts and sessions | bcryptjs, express-session, connect-mongo |
| Security | Helmet, CSRF protection, request validation, role checks, and rate limits |
| Tests | Node.js built-in test runner; local MongoDB replica-set integration suite |

No frontend JavaScript framework is used.

## 5. System architecture

The application follows MVC. Routes map URLs to controllers. Controllers and services use Mongoose models, then render EJS or return JSON. Browser JavaScript consumes the JSON APIs for dynamic interactions.

```mermaid
flowchart LR
  B[Browser: EJS pages and Vanilla JS] --> R[Express routes]
  R --> M[Security and session middleware]
  M --> C[Controllers and services]
  C --> V[EJS views and shared partials]
  C --> D[Mongoose models]
  D --> A[(MongoDB Atlas: netflix_clone_db)]
  M --> S[(MongoDB-backed sessions)]
```

Source layout: `routes/`, `controllers/`, `models/`, `services/`, `middleware/`, `views/`, `public/`, and `config/`. Detailed request flow is described in [VIVA_GUIDE.md](VIVA_GUIDE.md).

## 6. Database schemas and relationships

The three course application collections are `users`, `titles`, and `watchlists`. The `sessions` collection is session-store infrastructure, not a fourth course dataset.

| Collection | Main fields and rules |
|---|---|
| `users` | `name` (required, trimmed, 2–60 chars); `email` (required, lowercase, valid shape, unique); `passwordHash` (bcrypt hash, excluded from normal reads); `role` (`user` or `admin`); timestamps. |
| `titles` | `title` (required, 1–120 chars); unique lowercase `slug`; `type` (`movie`/`tv`); description; integer `releaseYear`; 1–8 genres; optional cast/rating; movie runtime or TV seasons; local poster path; optional official trailer reference; featured/trending flags; timestamps. |
| `watchlists` | Required ObjectId `user` reference to `users`, required ObjectId `title` reference to `titles`, and `addedAt`. Unique compound `{ user: 1, title: 1 }` prevents duplicate links. |

Relationship: `users` one-to-many `watchlists`, and `titles` one-to-many `watchlists`; together, watchlists represent the many-to-many user/title relationship. Unique indexes also enforce `users.email` and `titles.slug`.

H.3 read-only Atlas verification confirmed 10 titles (5 movies, 5 TV shows), 6 accounts (5 course accounts plus the administrator), and 5 watchlist records with valid user and title references. Required unique indexes were present. Replica-set, logical-session and writable-primary metadata indicated transaction topology eligibility; no Atlas transaction was executed.

The student reports completing the manual Compass insertion and query exercises. The student also reports capturing nine recommended database screenshots; image files were not available in this workspace, so their contents could not be inspected or included here.

## 7. REST API overview

| Method and endpoint | Purpose | Access |
|---|---|---|
| `GET /api/titles` | List/filter/sort catalogue titles | Public |
| `GET /api/titles/search` | Search title and genre text | Public |
| `GET /api/titles/:id` | Retrieve a title | Public |
| `GET /api/watchlist` | Read current user's saved titles | Signed in |
| `POST /api/watchlist` | Add a title to current user's list | Signed in + CSRF |
| `DELETE /api/watchlist/:titleId` | Remove current user's saved title | Signed in + CSRF |
| `POST /api/admin/titles` | Create a title | Admin + CSRF |
| `PUT /api/admin/titles/:id` | Update a title | Admin + CSRF |
| `DELETE /api/admin/titles/:id` | Delete a title and related links transactionally | Admin + CSRF |

Response shapes, validation, and status codes are in [API_DOCUMENTATION.md](API_DOCUMENTATION.md).

## 8. Authentication and authorization

Registration hashes passwords with bcrypt and always assigns the standard `user` role. Login creates a server-side session stored in MongoDB. Protected routes require an authenticated user; administrator routes additionally require the `admin` role. Watchlist operations are scoped to the current user. Unsafe form/API requests require a CSRF token. Logout invalidates the session. Session cookies use `httpOnly`, `sameSite=lax`, and `secure` in production.

The remote database connection is restricted by application guards to the confirmed Netflix Clone Atlas hostname, database `netflix_clone_db`, and dedicated `netflix_db_user`. The database user is limited to `readWrite` on that database. Secrets remain in ignored `.env` and are not included in this report.

## 9. Implementation details

- EJS pages use common navigation, head, footer, message, catalogue, and title-card partials.
- Search and filter requests use JSON endpoints; rendered pages use Mongoose-backed catalogue data.
- Title and watchlist operations validate inputs and preserve ownership rules. A unique watchlist index prevents duplicate relationships.
- Deleting a title removes its watchlist links within a transaction.
- Helmet configures security headers and a host-specific YouTube CSP. Trailer dialogs support player states, close cleanup, focus restoration, and an official fallback link.
- Tailwind CSS is compiled locally; handwritten styles provide responsive layout behavior.
- The application runs locally with `npm start`, using Atlas for persistent database and session storage. Public hosting is intentionally skipped.

## 10. Testing and acceptance results

Previously recorded automated results (not rerun for this finalization):

- Offline Node test run: 23 passed, 11 opt-in database tests skipped.
- Local MongoDB replica-set integration suite: 11 passed, 0 failed, 0 skipped. Coverage included authentication/session persistence, authorization/CSRF, CRUD persistence, search, watchlist ownership, duplicate handling, and transaction/concurrency cases.
- H.3 Atlas preflight: connected to the exact guarded cluster and `netflix_clone_db`; verified the active user/authentication database and exact permission scope, required unique indexes, and transaction-eligible topology. It performed no writes.
- H.3 data counts: 10 titles, 6 accounts, and 5 valid watchlist relationships.
- The student confirms all 16 regular-user browser checks passed; all ten trailers played audio/video; admin login/dashboard and temporary-title CRUD passed; the temporary title was deleted; and the application restarted after credential replacement with the server reporting `http://localhost:3000`.
- The student confirms nine recommended Compass screenshots were captured. They are not present in the workspace and were not inspected for secret content.

See [TESTING.md](TESTING.md) for milestone-level evidence boundaries and [ASSET_SOURCES.md](ASSET_SOURCES.md) for trailer source/playback records.

## 11. Limitations and remaining requirements

- **Public URL:** the instructor explicitly requests deployment to a public URL with Atlas. Public deployment is intentionally skipped; this requirement remains incomplete unless the instructor grants an exemption.
- **Compass screenshots:** nine are reported captured, but the files were not available in this workspace for review or inclusion. Do not claim their contents were inspected.
- **Optional website screenshots:** not required by the instructor and not required for this submission checklist.
- **Transaction testing on Atlas:** topology is transaction-eligible, but no Atlas transaction was run. Prior transaction testing was against the local replica set.
- **Asset redistribution:** bundled poster provenance and public redistribution rights remain unverified. The final demonstration is local; do not publicly redistribute the poster files without permission or licensed replacements.
- **Remote synchronization:** `4447f5f` was the last user-confirmed synchronized checkpoint. Final documentation commits are local and have not been pushed.

## 12. Conclusion

The application, database integration, security controls, project documentation, and student-reported functional acceptance are complete for a local Atlas-backed demonstration. The submission is not fully compliant with the instructor's shipping requirement because no public URL or waiver exists. The nine Compass screenshots are reported captured but remain unavailable in the project workspace for inspection or inclusion.

## 13. References

- Original instructor requirement images in the project root: `WhatsApp Image 2026-12-07 at 7.35.35 PM.jpeg` and `WhatsApp Image 2026-12-07 at 7.50.09 PM.jpeg`.
- Project documentation: [README](../README.md), [course compliance matrix](COURSE_REQUIREMENTS.md), [database design](DATABASE_DESIGN.md), [database queries](DATABASE_QUERIES.md), [API documentation](API_DOCUMENTATION.md), [Compass guide](COMPASS_GUIDE.md), [testing record](TESTING.md), [implementation history](IMPLEMENTATION_REPORT.md), [asset sources](ASSET_SOURCES.md), [deployment readiness](DEPLOYMENT.md), and [Viva guide](VIVA_GUIDE.md).
- [Node.js documentation](https://nodejs.org/docs/), [Express documentation](https://expressjs.com/), [EJS documentation](https://ejs.co/), [Mongoose documentation](https://mongoosejs.com/docs/), [MongoDB Manual](https://www.mongodb.com/docs/manual/), [Tailwind CSS documentation](https://tailwindcss.com/docs), and [YouTube IFrame Player API](https://developers.google.com/youtube/iframe_api_reference).
