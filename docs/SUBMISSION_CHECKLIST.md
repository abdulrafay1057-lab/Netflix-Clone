# University Submission Checklist

## Deliverables

- [x] Project source repository, README, package metadata, MVC folders, EJS templates, browser JavaScript, CSS, and static assets.
- [x] `docs/FINAL_PROJECT_REPORT.md` — consolidated final project report.
- [x] `docs/COURSE_REQUIREMENTS.md` — instructor requirement matrix, evidence, and incomplete items.
- [x] `docs/DATABASE_DESIGN.md` — collection fields, types, rules, indexes, and relationships.
- [x] `docs/DATABASE_QUERIES.md` — Compass query examples and Mongoose equivalents.
- [x] `docs/API_DOCUMENTATION.md` — page/API routes, access, validation, and response behavior.
- [x] `docs/COMPASS_GUIDE.md` — Atlas/Compass guidance and evidence boundaries.
- [x] `docs/TESTING.md` — automated, database, browser, and student-reported results.
- [x] `docs/IMPLEMENTATION_REPORT.md` — milestone history and final status.
- [x] `docs/DEPLOYMENT.md` — local demonstration choice and production requirements if the choice changes.
- [x] `docs/ASSET_SOURCES.md` and `docs/VIVA_GUIDE.md` — source/context and architecture explanation.
- [ ] Compass screenshots: the student reports capturing nine recommended database screenshots, but no image files were available in this workspace. Locate them, copy only the intended evidence into `submission-evidence/database/`, then inspect each image before submission. Do not claim they were reviewed here.

The instructor requires screenshots of Compass data but does not prescribe an exact count. The nine reported screenshots are student-confirmed, not available for inspection in this checkout. Optional website screenshots are not required.

## Course compliance and remaining requirement

- [x] The application, database integration, Compass insertion/query exercises, student-reported browser acceptance, and administrator catalogue CRUD are recorded as complete. The temporary CRUD title was deleted afterward.
- [ ] Public URL: the instructor explicitly requires a public URL with Atlas. Public deployment is intentionally skipped. This requirement remains incomplete unless the instructor grants an exemption.
- [ ] If submitting through the GitHub remote, review and push the final local documentation commits manually. The last user-confirmed synchronized source checkpoint was `4447f5f`; subsequent finalization documentation commits have not been pushed.

## Local demonstration

1. Ensure the private local `.env` is present and ignored by Git. It must use the Netflix Clone Atlas database and current dedicated database user. Never print or copy secret values into submission files.
2. From the project root, start the server:

   ```powershell
   npm start
   ```

3. Confirm the server reports `Netflix Clone is listening on http://localhost:3000`, then open [http://localhost:3000](http://localhost:3000).
4. Demonstrate public pages, search/filtering, a title detail, login, profile/My List, admin dashboard, and trailer playback using the student's private accounts. Do not show credentials, session cookies, or password hashes.
5. The student reports that CRUD and user/trailer acceptance already passed. Do not seed Atlas, repeat Compass insertion, or modify course records for this checklist. If the port is occupied, identify the existing process instead of launching a duplicate server.

## Submission hygiene

- [x] `.env` is ignored and not tracked; `.env.example` contains placeholders only.
- [x] `node_modules/` is ignored and not tracked.
- [x] No Compass screenshot files were present in this workspace for inspection.
- [x] The local sample user JSON contains redacted password-hash placeholders rather than actual hashes.
- [ ] Before adding the nine reported screenshots, inspect them for credentials, password hashes, session information, and unrelated personal data.
- [x] No public deployment was performed, and no full submission package was generated during this documentation task.
