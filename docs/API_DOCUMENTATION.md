# Pages and REST API

## HTML pages

Public pages: `GET /`, `/movies`, `/tv-shows`, `/search`, `/titles/:id`, `/login`, `/register`. Signed-in pages: `GET /profile`, `/my-list`. Admin pages: `GET /admin`, `/admin/titles/new`, `/admin/titles/:id/edit`; title forms submit to `POST /admin/titles` and `POST /admin/titles/:id/edit`.

## JSON responses

Successful JSON uses `{ "success": true, "message"?: "...", "data"?: ... }`. Errors use `{ "success": false, "message": "...", "errors": [] }`; title validation includes a descriptive object in `errors`. Writes require an authenticated session where specified and a CSRF token in the `X-CSRF-Token` header (the page's `csrf-token` meta value). Invalid JSON is 400, a request body above the 20 KB application limit is 413, unauthorized requests are 401, forbidden requests are 403, missing resources are 404, duplicate keys are 409, and unexpected errors return a generic 500. Internal exceptions are logged server-side and are not returned.

| Method / route | Access | Behavior and status |
|---|---|---|
| `GET /api/titles` | Public | Catalogue; optional `type`, `genre`, `sort`; 200 |
| `GET /api/titles/search?q=&genre=&type=` | Public | Case-insensitive free-text match across title and genres; optional exact genre/type filters; 200 |
| `GET /api/titles/:id` | Public | One title; 400 malformed ID, 404 absent |
| `GET /api/watchlist` | Signed in | Current user's saved titles; 200 |
| `POST /api/watchlist` | Signed in + CSRF | `{ "titleId": "ObjectId" }`; 201 newly saved, 200 already saved, 400 invalid ID, 404 missing title |
| `DELETE /api/watchlist/:titleId` | Signed in + CSRF | Removes only current user's entry; 200 even if already absent (idempotent) |
| `POST /api/admin/titles` | Admin + CSRF | Create title; 201 on success, 400 validation, 409 duplicate slug |
| `PUT /api/admin/titles/:id` | Admin + CSRF | Update title; 200 success, 400 invalid ID/data, 404 absent, 409 duplicate slug |
| `DELETE /api/admin/titles/:id` | Admin + CSRF | Transactionally delete title and saved links; 200 success, 400 invalid ID, 404 absent |

Admin create/update accepts: `title`, `type` (`movie` or `tv`), `description`, integer `releaseYear` 1888–2100, comma-separated or array `genres` (1–8), optional `cast`, `ageRating`, movie-only `durationMinutes` (1–600), TV-only `seasons` (1–100), existing local `posterPath` (`/images/name.jpg`), optional 11-character `trailerVideoId`, optional HTTPS YouTube `officialTrailerUrl`, and boolean form/API flags `trailerVerified`, `featured`, and `trending`. Movie runtime and TV season count are mutually exclusive. `trailerVerified` should only be set after checking an official source; player playback may still be untested.

Both page and API writes share title input validation, with explicit response modes. API validation always remains JSON even inside an Express router; admin form errors re-render the EJS form with submitted values and a message. See `middleware/securityMiddleware.js` and `routes/apiRoutes.js`.
