# Alwaax Studio – Workshop Management System (Phase 1)
Run: `node server.js` (Node 18+, no installs) → http://localhost:3000
Login: set `ADMIN_USER` and `ADMIN_PASSWORD_HASH` (create with `node server.js --hash "yourpassword"`).
With no hash set, a random temporary password is printed to the console on each start. In production set `NODE_ENV=production` and serve over HTTPS.
## Structure
- `server.js` – static hosting, scrypt password check, httpOnly SameSite sessions, login rate-limit, `/api/*` guarded by session. Phase 2: replace the credential lookup and in-memory `sessions` with the database, add API routes where marked.
- `public/js/config.js` – brand name/logo/tagline (Settings page will edit this). `i18n.js` – Somali/English strings. `sample.js` – SAMPLE data, replace with API calls. `app.js` – components, router, events.
## Phase 2
Replace placeholders in `app.js` (`ph()`) with real module views; add DB + `/api/customers` etc.
