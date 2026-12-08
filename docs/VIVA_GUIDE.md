# Viva guide: explaining Netflix Clone

## How the application starts

`server.js` loads `.env`, calls `connectDatabase()` from `config/db.js`, creates the Express app from `app.js`, and listens on `PORT`. Node.js runs JavaScript outside the browser and provides the server runtime and built-in modules. Express handles HTTP requests and responses.

`app.use()` adds middleware in order. Netflix Clone uses it for security headers, request body parsing, static assets, sessions, loading the current account, CSRF checks, routes, and final error handling. A route matches a URL and HTTP method; a route handler/controller decides what data to load and what response to send.

## MVC and server-rendered pages

- **Model:** `models/Title.js`, `models/User.js`, and `models/Watchlist.js` define MongoDB documents, validation, indexes, and references.
- **View:** files in `views/` are EJS templates. `<%= value %>` escapes data into HTML. Partials share the navbar, footer, messages, and title cards.
- **Controller:** files in `controllers/` load records, apply application rules, and choose an EJS response or JSON response.
- **Route:** files in `routes/` map the HTTP method/path to middleware and a controller.

Example browsing lifecycle: `GET /movies` → Express route in `routes/pageRoutes.js` → `pageController.catalogue('movie')` → `Title.find({ type: 'movie' })` → MongoDB → controller renders `views/movies.ejs` using the catalogue partial → completed HTML returns to the browser.

## MongoDB and Mongoose

MongoDB stores documents in collections. A collection groups records of one kind. Mongoose supplies schemas and validators before documents are written. `Title.js` requires movie runtimes and TV season counts and disallows mixing those fields. A watchlist document refers to one user and one title by ObjectId. The unique `{ user, title }` index prevents duplicate saved entries.

Atlas is the hosted MongoDB service expected by the course. Compass is a desktop GUI that lets the student inspect real collections, documents, indexes, and queries. This repository cannot create or inspect the student's Atlas project until their credentials and account are available.

## Registration, password hashes, sessions, and authorization

`POST /register` checks the name/email/password on the server, normalizes the email, hashes the password with bcrypt, and saves `role: 'user'`. The submitted password is never stored. Hashing is one-way; at login bcrypt compares the supplied password to the saved hash.

`POST /login` loads the hash explicitly, checks it, regenerates the session ID, stores the user's ID in the session, and redirects. The browser receives an HttpOnly session cookie; JavaScript cannot read it. The server-side session is stored in MongoDB through `connect-mongo`. Each request reloads the account so the server can enforce current role and account existence. `requireAuth` protects the profile/list; `requireAdmin` additionally checks `role === 'admin'`. Logout destroys the session and expires its cookie.

## Search and Fetch

On catalogue pages `public/js/site.js` debounces input, calls `GET /api/titles/search?q=…`, waits with `async`/`await`, and parses JSON. It uses `AbortController` to cancel older requests, then builds cards using `document.createElement` and `textContent`. User-controlled text never enters `innerHTML`. The search result is one small DOM update; the whole HTML page is not reloaded.

## Watchlists and CRUD

When a signed-in viewer adds a title, the browser sends `POST /api/watchlist` with JSON and a CSRF header. `watchlistController.add` checks ObjectId syntax and calls a shared transactional service that writes the title document before adding a watchlist link. A new link returns 201, an existing link returns 200, and the unique `{ user, title }` index is a final duplicate guard. Removal filters by both the signed-in user and title, so repeating a removal is safe and one user cannot delete another user's link. Admin create/edit/delete uses validated, role-protected routes. The shared title deletion transaction removes the title and all its saved references together.

## Trailer playback

The database stores a YouTube video ID only when it has been verified as an official trailer. Browser code embeds it at `youtube-nocookie.com` in a modal. Closing the modal changes the iframe to `about:blank`, stopping playback. A fallback points to the official YouTube page. The app does not download, upload, or stream full episodes or films.

## Security and deployment

CSRF protection checks session-bound random tokens on every non-GET request. Helmet sets security headers and allows the privacy-enhanced YouTube frame. JSON and form bodies are limited to 20 KB. Login and registration share a process-local rate limiter: it fits a single-instance course deployment, but separate instances do not share counters and a restart resets them. EJS escapes dynamic text; poster paths and trailer URLs have allowlists. Production secrets belong in the host's environment settings, not GitHub. Deployment connects the production Node service to Atlas over HTTPS; detailed manual steps are in `docs/DEPLOYMENT.md`.

## One request from browser to database

```text
Browser clicks Add to My List
 → POST /api/watchlist with cookie, JSON titleId, and CSRF token
 → Express parses JSON and session middleware identifies the user
 → csrfProtection checks the token; requireAuth checks the user
 → watchlistController validates the ID and checks Title exists
 → Mongoose upserts a Watchlist document in MongoDB
 → controller returns a JSON success response
 → site.js displays a status message and changes the button label
```
