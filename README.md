# Night Owl Web 🦉

> **No one walks home alone.**

**Live site:** https://night-owl-web-sooty.vercel.app

Night Owl Web is the website half of **Night Owl**, a safety system that matches people
(mainly female students and working women in Pakistan) who are walking similar routes at night.
The website serves **walkers** (plan a walk, get matched, share location, SOS), **guardians**
(family and friends in a walker's trusted circle), **administrators** and the **public**.
The Flutter mobile app can use the same API.

It is a full **MERN** application: **M**ongoDB Atlas · **E**xpress · **R**eact · **N**ode.js.

| | |
| --- | --- |
| Course | Web Development — BS Computer Science |
| University | COMSATS University Islamabad, Wah Campus |
| Website | Fatima Asghar |
| Mobile app | Saher Irfan |

---

## 1. How it fits together

```
 Browser ──►  React website (Vite)                    src/
               │  every request goes through src/services/api.js
               │  with the login token:  Authorization: Bearer <JWT>
               ▼
             Express API  /api/...                    server/src/
               │  checks the token + role, validates input, applies the rules
               ▼
             MongoDB Atlas  (database "nightowl")     server/src/models/
```

- **In development** the website runs on `localhost:5173` and the API on `localhost:5050`;
  Vite forwards every `/api/...` request to the API.
- **Online** both run on **Vercel** at the same address: the website as static files, and the API as a
  serverless function (`api/index.js`) in the Mumbai region, next to the Atlas database.

---

## 2. Run it on your computer

You need **Node.js 22 or newer** ([nodejs.org](https://nodejs.org)).

**1. Install** (first time only)

```bash
npm install              # website
npm run server:install   # API (server/)
```

**2. Create `server/.env`** — copy [`server/.env.example`](server/.env.example) and fill in:

| Variable | What it is |
| --- | --- |
| `MONGODB_URI` | Your Atlas connection string (Atlas → Cluster → Connect → Drivers), with the database name `/nightowl` before the `?` |
| `JWT_SECRET` | A long random string that signs login tokens: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `PORT` | `5050` |
| `CLIENT_URL` | `http://localhost:5173` |
| `DEMO_MODE` | `true` on your computer for presentations (Reset demo data, simulated walking, demo emails on Login) |
| `DEMO_WALKER_PASSWORD`, `DEMO_GUARDIAN_PASSWORD` | Your own passwords for the demo accounts (8+ characters, letters and a number) |
| `OTP_DEMO_MODE` | `true` only to try phone login locally — the code is shown on screen. Always off in production |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Optional. Without them, "verify your email" links are printed in the server console |

`server/.env` is ignored by git — never commit it.

**3. Load the demo data into the database** (also resets it)

```bash
cd server
npm run seed
```

**4. Start both parts** (two terminals)

```bash
npm run server   # API → http://localhost:5050/api/health
npm run dev      # website → http://localhost:5173
```

Other commands: `npm run build` (production build in `dist/`), `npm run lint` (oxlint).

### Demo accounts

In demo mode the login page has a **Demo accounts** box with a **Use** button that fills in the email.
The two walkers and two guardians are listed in
[`server/src/seed/demoAccounts.js`](server/src/seed/demoAccounts.js) and created by `npm run seed`.
**No password is in the code or sent to the browser:** the demo passwords come from
`DEMO_WALKER_PASSWORD` / `DEMO_GUARDIAN_PASSWORD` in `server/.env`, and the presenter types them.
Phone login only works on your own computer with `OTP_DEMO_MODE=true` (the code is shown on screen,
because there is no SMS service yet). It is always off in production. Admins always log in by email.

**The admin password is never in the code.** Set it privately (it asks you in the terminal):

```bash
cd server
npm run set-admin-password
```

**Before a presentation**, press **Reset demo data** on the admin dashboard.
**Clear all data** (also on the admin dashboard, type `CLEAR` to confirm) deletes everything except the
admin accounts, for an empty start; *Reset demo data* brings the demo back. Walk times are set when the data is created, so after a while walkers correctly turn *Overdue*;
a reset makes everything fresh.

---

## 3. Deployment (free)

| Part | Where | Cost |
| --- | --- | --- |
| Website + API | **Vercel** Hobby plan, project `night-owl-web` | Free |
| Database | **MongoDB Atlas** M0 cluster (AWS Mumbai) | Free |

Every push to `main` on GitHub redeploys automatically. [`vercel.json`](vercel.json) tells Vercel to:
install both `package.json` files, run the API function in Mumbai (`bom1`), send `/api/...` to
[`api/index.js`](api/index.js), and serve `index.html` for every other page (so refreshing a page never
gives a 404).

**Vercel → Settings → Environment Variables**

| Variable | Value |
| --- | --- |
| `MONGODB_URI` | Atlas connection string (secret) |
| `JWT_SECRET` | Long random string (secret) — different from the local one |
| `DEMO_MODE` | `true` only while presenting — "Reset demo data" + simulated walking. Leave unset / `false` for a real launch |
| `DEMO_WALKER_PASSWORD`, `DEMO_GUARDIAN_PASSWORD` | Only with `DEMO_MODE=true`: passwords for the demo accounts (secret) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Email account for "verify your email" links. Without it, admins verify new users by hand |
| `APP_URL` | The site's address for links in emails, e.g. `https://night-owl-web-sooty.vercel.app` |

`OTP_DEMO_MODE` is ignored on Vercel: phone login stays off until a real SMS service is connected,
because a code shown on screen would let anyone log in with only a phone number.

After changing a variable, redeploy (Deployments → ⋯ → Redeploy) — settings only apply to new builds.

**Atlas → Security → Network Access** must allow `0.0.0.0/0`, because Vercel's servers have no fixed
IP address. The database is still protected by the `nightowl_app` user's password, which can only read
and write data (no admin rights).

---

## 4. Features

### A. Public website
- **Home** — hero, tagline, 4-step "How it works", feature cards, statistics, testimonials carousel.
- **How It Works** — step timeline and the matching rules
  (same gender · start within 1 km · destination within 1.5 km · depart within 30 min).
- **Safety Tips & Helplines** — tap-to-call Police **15**, Rescue **1122**, Madadgar **1098**.
- **About Us** — purpose, problem statement, team, course information.
- **Contact / Feedback** — validated form, star rating; messages are **saved in MongoDB**.

### B. Accounts
- **Login** — Walker / Guardian / Admin role; *University Email* (`.edu.pk`). *Phone* (`03XX-XXXXXXX` + 6-digit OTP)
  only in local OTP demo mode.
- **Email verification** — new accounts get a one-time link (24 hours). Until it is opened, walkers can't post
  walks and guardians aren't connected to anyone's trusted circle. A yellow bar offers *Resend link*.
- **Register** — as a Walker or a Guardian; CNIC auto-format and 13-digit check; gender detected from the last digit
  (odd = male, even = female) and confirmed by the user. **Only the last 4 CNIC digits are stored.**
- **Show / Hide** button on every password field.
- **My profile** — edit name, phone and organization; change password; notification settings;
  delete account (needs the password and typing `DELETE`; the only admin cannot delete themselves).

### C. Walker page (`/walk`)
- **Plan a walk** — from a list of places in Wah Cantt (or *My current location*), to a place, at a time.
- **Find a partner** — a ranked list (score 0–100, same formula as the mobile app) of people of the same
  gender starting within 1 km, going within 1.5 km of my destination and leaving within 30 minutes.
- **Walk requests** — *Send walk request*, *Accept*, *Decline*, *Withdraw*. If two people ask each other,
  they are matched at once. Accepting starts the walk for both.
- **Chat** with my walking partner, with quick replies (same as the mobile app).
- **Walking together** — live map with me and my partner (no phone numbers are shared), *Share my live location* (browser GPS),
  **SOS** (alerts my trusted circle), **I've arrived**, *End walk*.
- **Arrival check** — still walking after the expected time → *Overdue* + an alert to the trusted circle.
- **Trusted circle** — add / remove people; anyone with a guardian account and the same email is linked
  and sees my walks live.

### D. Guardian dashboard
- **Overview** — everyone who added me to their trusted circle, with a live status
  (Walking / Arrived safely / SOS / Overdue). Emergencies first, in red banners with helpline buttons.
- **Live Tracking** — Leaflet + OpenStreetMap map with start, destination, planned route and path walked.
  In demo mode the **server** moves the walker ~60 m every 3 s and applies the real rules
  (within 50 m → *Arrived*; past the expected time → *Overdue* + alert). SOS / Overdue → *Mark as safe*.
- **Alerts** — filters, *Mark seen*, *Mark all as seen*.
- **Walk History** — search, status filter, pagination.

### E. Admin panel
- **Dashboard** — KPI cards and Chart.js charts (walks per day, users by gender, busiest areas),
  **calculated inside MongoDB** with aggregation pipelines. Every chart has a data table.
- **Users** — search, filters, sorting, pagination and full CRUD (add, view, edit, verify, block, delete).
- **Reports** — resolve, dismiss, block user & resolve, reopen.
- **SOS Log** — every alert with a map preview.
- **Feedback** — messages from the Contact page, with the average rating.
- New users added by the admin get a **starting password** they can change in their profile.

### Quality
- **Responsive** — 360 px, 768 px and 1280 px tested; no sideways scrolling.
- **Accessible** — semantic HTML, labelled fields with linked errors, skip link, keyboard focus, page titles,
  icon + text for every status, data tables for charts. **axe-core: 0 violations on all pages.**
- **Colour contrast** — all text meets WCAG AA (4.5 : 1); chart colours checked for colour blindness.
- **Fast** — dashboard pages are lazy-loaded (main bundle 822 kB → 408 kB).

---

## 5. Security

- **Passwords** are hashed with **bcrypt** and never sent back by the API.
- **JWT login tokens** (7 days). Changing your password logs out every other device.
- **Every private route is checked on the server** (`requireAuth`, `requireRole`), not just hidden in the website.
- **Privacy rule:** a guardian only ever receives data about walkers who added them to their trusted circle;
  anything else returns "not found".
- **Rate limits** on login, OTP, email links, chat and the contact form, to stop password guessing and spam.
  The counters are stored in MongoDB, so they also work on Vercel, where every request can hit a new server.
- **No double matches / duplicate alerts:** accepting a walk request, completing a walk and the overdue check
  are single atomic database updates, backed by unique indexes.
- **OTP codes** are stored hashed, expire after 5 minutes, work once, and are deleted after 5 wrong tries.
- **Validation in two places** — the website and the server share the same rules
  ([`src/utils/validation.js`](src/utils/validation.js)), and the database schemas enforce them again
  (e.g. the last CNIC digit must match the gender).
- **Security headers** (no `X-Powered-By`, `nosniff`, no framing, HSTS) set in `vercel.json` and Express.
- **Secrets** live only in `server/.env` (git-ignored) and in Vercel's settings.

---

## 6. API endpoints

| Area | Method + path | Who |
| --- | --- | --- |
| Health | `GET /api/health` | anyone |
| Auth | `POST /api/auth/register`, `/login`, `/otp/request`, `/otp/verify`, `/logout` | anyone |
| My account | `GET·PATCH·DELETE /api/auth/me`, `PATCH /api/auth/me/settings`, `PATCH /api/auth/password` | logged in |
| Walker | `GET·POST /api/walker/contacts`, `DELETE /contacts/:id`, `GET·POST /walk`, `POST /walk/location`, `/walk/sos`, `/walk/arrived`, `/walk/cancel` | walkers |
| Guardian | `GET /api/guardian/overview`, `GET /tracks/:id`, `POST /tracks/:id/safe`, `POST /alerts/:id/seen`, `POST /alerts/seen-all` | guardians |
| Admin | `GET /api/admin/stats`, `GET·POST /users`, `PATCH·DELETE /users/:uid`, `GET /contacts`, `GET /reports`, `PATCH /reports/:id`, `GET /alerts`, `PATCH /alerts/:id`, `GET /live-tracks`, `GET /feedback` | admins |
| Feedback | `POST /api/feedback` | anyone |
| Config | `GET /api/config` (demo mode on/off, phone login on/off) | anyone |
| Demo | `POST /api/demo/reset`, `POST /api/demo/clear` (admins), `POST /api/demo/tracks/:id/step` (guardian of that walker) | demo mode only |

Errors always look like `{ "message": "...", "fields": { "email": "..." } }`, so the website can show
each message under the right input.

---

## 7. Folder structure

```
night-owl-web/
├── api/index.js            Vercel entry: runs the Express app as a serverless function
├── vercel.json             build + routing settings for Vercel
├── index.html
├── public/images/          owl_logo.svg, night_walk.svg
├── src/                    ── the React website ──
│   ├── App.jsx             all routes (public, auth, profile, walker, guardian, admin)
│   ├── components/         Navbar, Footer, Layout, ProtectedRoute, MapView, PasswordInput, StatusBadge …
│   ├── pages/              public/, auth/, walker/, guardian/, admin/, Profile.jsx, NotFound.jsx
│   ├── services/           ⭐ the ONLY code that talks to the API
│   │   ├── api.js            fetch wrapper: token, JSON, errors
│   │   ├── authService.js    login, OTP, register, profile, password, delete account
│   │   └── dataService.js    walker, guardian, admin, feedback and demo calls
│   ├── context/, hooks/    logged-in user (AuthProvider, useAuth), useGuardianData, useAsyncData
│   ├── data/               mockData.js (demo data, also used by the seed), siteContent.js, images.js
│   ├── utils/              validation.js (shared with the server), format.js, geo.js, chartSetup.js
│   └── styles/             theme.css (colours), pages.css, dashboard.css
└── server/                 ── the Express API ──
    ├── .env.example        settings template (copy to .env)
    └── src/
        ├── server.js       start: connect to MongoDB, listen on PORT
        ├── app.js          middleware + routes
        ├── config/db.js    Mongoose connection (with a DNS fallback for Atlas)
        ├── models/         User, Contact, WalkRequest, WalkSession, LiveTrack, Alert, Report, Feedback, OtpCode
        ├── controllers/    auth, walker, guardian, admin
        ├── routes/         auth, walker, guardian, admin, feedback, config, demo
        ├── middleware/     auth (requireAuth, requireRole), rateLimit, errorHandlers
        ├── seed/           npm run seed (demo data), npm run set-admin-password
        └── utils/          tokens (JWT), httpError, demo, arrivalCheck
```

---

## 8. Data model (MongoDB collections)

The field names match the mobile app's original design, so the app can use the same data.

| Collection | Fields |
| --- | --- |
| `users` | _id (shown as uid), name, email, phone, organization, verified, verifiedVia, gender, cnicLast4, walksCompleted, createdAt, role, blocked, settings, passwordHash (hidden) |
| `contacts` | ownerUid, name, phone, email, relation, linkedUid |
| `walk_requests` | uid, userName, gender, start{lat,lng,address}, destination{…}, departAt, status, sessionId |
| `walk_sessions` | participants[2], status, departAt, createdAt, completedAt, members{ [uid]: {name, start, destination, location, arrived, arrivalDeadline, trackId} } |
| `live_tracks` | ownerUid, ownerName, ownerPhone, partnerName, sessionId, status, location, destination, expectedArrivalAt, updatedAt |
| `alerts` | type, uid, name, sessionId, trackId, location, createdAt, seen |
| `reports` | reporterUid, reportedUid, reason, createdAt, status |
| `feedback` | name, email, subject, message, rating, createdAt |
| `otp_codes` | _id (phone), codeHash, role, attempts, expiresAt (deleted automatically) |

All demo walks follow the app's rules: women are paired only with women and men only with men,
and the last CNIC digit always matches the gender.

---

## 9. Connecting the mobile app

For website and app users to be matched and to see each other's walks, the Flutter app should use this
same API instead of its own database:

- Log in with `POST /api/auth/login` (or the OTP routes) and send the token as `Authorization: Bearer <token>`.
- Walker features use the `/api/walker/...` routes (see section 6), so a walk planned in the app can be
  matched with one planned on the website, and guardians see both.

---

## 10. Tech stack

| Part | Technology |
| --- | --- |
| Website | React 19 (Vite), JavaScript, React Router, Bootstrap 5 + react-bootstrap, custom CSS |
| Maps / charts | Leaflet + react-leaflet (OpenStreetMap, no API key), Chart.js + react-chartjs-2 |
| API | Node.js, Express 5, Mongoose 9, bcryptjs, jsonwebtoken, cors |
| Database | MongoDB Atlas |
| Hosting | Vercel (website + serverless API), GitHub for code |

**Brand colours** ([`src/styles/theme.css`](src/styles/theme.css)): cream `#F8F2DC` · beige `#EBE3C0` ·
khaki `#B8B28A` · olive `#514A36` · text `#2F2A1D` · muted text `#665F45` · SOS red `#B23A2B` · safe green `#557A36`.
