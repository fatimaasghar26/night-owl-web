# Night Owl Web 🦉

> **No one walks home alone.**

Night Owl Web is the website half of **Night Owl**, a safety system that matches people
(mainly female students and working women in Pakistan) who are walking similar routes at night.
Walkers use the Flutter mobile app; this website serves the **public**, **guardians**
(family and friends in a walker's trusted circle) and **administrators**.

| | |
| --- | --- |
| Course | Web Development — BS Computer Science |
| University | COMSATS University Islamabad, Wah Campus |
| Website | Fatima Asghar (FA24-BCS-091) |
| Mobile app | Saher Irfan (FA24-BCS-189) |

---

## 1. Run it

You need **Node.js 18 or newer** ([nodejs.org](https://nodejs.org)).

```bash
npm install      # download the libraries (only the first time)
npm run dev      # start the site → open http://localhost:5173
```

Other commands:

```bash
npm run build    # make an optimised version in dist/
npm run preview  # open that optimised version locally
npm run lint     # check the code for mistakes (oxlint)
```

### Demo accounts

There is no real backend yet, so the site comes with demo accounts. They are listed — with a
**Use** button that fills in the form — under **Login → Demo accounts**, and defined in
[`src/data/mockData.js`](src/data/mockData.js) (`DEMO_ACCOUNTS`).

| Role | Log in with |
| --- | --- |
| Guardian | Email + password, or phone + OTP (the code is shown on screen — no real SMS) |
| Admin | Email + password, or phone + OTP |

**Reset demo data:** walks that finish stay finished. To replay the demo, press
**Reset demo data** (admin dashboard, or the demo controls on any live map). You can also clear
the site's data in the browser (F12 → Application → Local Storage → delete the `nightowl_…` keys).

---

## 2. Features

### A. Public website
- **Home** — hero with illustration, tagline, *Download App* / *Learn More*, 4-step "How it works",
  6 feature cards, statistics strip, testimonials carousel, guardian call to action.
- **How It Works** — step timeline and the matching rules table
  (same gender · start within 1 km · destination within 1.5 km · depart within 30 min).
- **Safety Tips & Helplines** — tap-to-call cards for Police **15**, Rescue **1122**, Madadgar **1098**, grouped tips.
- **About Us** — purpose, problem statement, team, course information.
- **Contact / Feedback** — full validation, star rating, loading spinner, success message, saved to localStorage.

### B. Authentication (mock)
- **Login** — Guardian / Admin role choice; *University Email* tab (`.edu.pk` only) and *Phone* tab
  (`03XX-XXXXXXX`, 6-digit OTP with resend timer).
- **Register** — CNIC auto-format (`12345-1234567-1`), 13-digit / province-digit check, gender detected
  from the last digit (odd = male, even = female) with a confirmation checkbox, password strength meter.
  **Only the last 4 CNIC digits are stored.** Passwords are stored as SHA-256 hashes.
- **React Context** (`AuthProvider` + `useAuth()`) for the logged-in user;
  **`ProtectedRoute`** sends logged-out users to Login (and back afterwards) and blocks the wrong role.

### C. Guardian dashboard
- **Overview** — everyone who added me to their trusted circle with a live status badge
  (Walking / Arrived safely / SOS / Overdue), destination, partner, expected arrival, last update.
  Emergencies are shown first in red banners with helpline buttons.
- **Live Tracking** — Leaflet + OpenStreetMap map with start, destination, planned route and the path
  walked so far. Movement is **simulated with `setInterval`** (≈60 m every 3 s) and saved through the
  service layer; on reaching the destination the status becomes *Arrived safely*. SOS / Overdue show a
  red banner and a *Mark as safe* confirmation.
- **Alerts** — SOS and overdue alerts with type / new-seen / name filters, *Mark seen*, map links.
- **Walk History** — past walks with search, status filter and pagination.

### D. Admin panel
- **Dashboard** — KPI cards (total users, verified, walks today, active SOS) and Chart.js charts:
  walks per day (line), users by gender (doughnut), busiest areas (bar). Every chart has a
  *Show data table* option.
- **Users** — search, filters (role, gender, verified / unverified / blocked), sortable columns,
  pagination, and **full CRUD**: add, view details, edit, verify, block / unblock, delete
  (risky actions ask for confirmation; admins cannot block or delete themselves).
- **Reports** — users reporting users; *Resolve*, *Dismiss*, *Block user & resolve*, *Reopen*.
- **SOS Log** — every alert with filters, pagination and a **map preview** in a modal.

### Quality
- **Responsive** — tested at 360 px (phone), 768 px (tablet) and 1280 px (desktop), no sideways scrolling.
- **Accessible** — semantic HTML5 landmarks, labelled form fields with linked error messages, a
  *Skip to main content* link, visible keyboard focus, a unique page title per page, focus moved to the
  new page after navigation, status shown with icon + text (never colour alone), charts with data tables,
  `prefers-reduced-motion` respected. Checked with **axe-core: 0 violations on all 17 pages**.
- **Colour contrast** — all text meets WCAG AA (4.5 : 1). Muted text is `#665F45` (slightly darker than the
  app's `#7A7356`, which only reaches 3.7 : 1 on beige); chart colours were checked with a
  colour-blindness validator.
- **Fast** — the guardian and admin pages are **lazy-loaded** (`React.lazy`), so the map and chart
  libraries download only when needed (main bundle 822 kB → 408 kB).

---

## 3. Screenshots

> Replace these placeholders with your own screenshots (save them in `docs/screenshots/`).

| Page | Screenshot |
| --- | --- |
| Home | `![Home](docs/screenshots/home.png)` |
| Login (email + phone OTP) | `![Login](docs/screenshots/login.png)` |
| Register (CNIC gender detection) | `![Register](docs/screenshots/register.png)` |
| Guardian overview | `![Guardian overview](docs/screenshots/guardian-overview.png)` |
| Live tracking map | `![Live tracking](docs/screenshots/live-tracking.png)` |
| Admin dashboard (charts) | `![Admin dashboard](docs/screenshots/admin-dashboard.png)` |
| Users management | `![Users](docs/screenshots/admin-users.png)` |
| SOS log map preview | `![SOS log](docs/screenshots/admin-sos.png)` |
| Mobile view | `![Mobile](docs/screenshots/mobile.png)` |

---

## 4. Tech stack

| Purpose | Library |
| --- | --- |
| UI | React 19 (Vite), JavaScript |
| Styling | Bootstrap 5 + react-bootstrap + custom CSS (`src/styles/`) |
| Pages | react-router-dom |
| Maps | Leaflet + react-leaflet, OpenStreetMap tiles (free, no API key) |
| Charts | Chart.js + react-chartjs-2 |
| Data | Mock data + localStorage behind a service layer |

**Brand colours** (CSS variables in [`src/styles/theme.css`](src/styles/theme.css), Bootstrap's primary overridden with olive):
cream `#F8F2DC` · beige `#EBE3C0` · khaki `#B8B28A` · olive `#514A36` · text `#2F2A1D` ·
muted text `#665F45` · SOS red `#B23A2B` · safe green `#557A36`.

---

## 5. Folder structure

```
night-owl-web/
├── index.html
├── public/images/          owl_logo.svg, night_walk.svg (swap for your PNGs in src/data/images.js)
└── src/
    ├── main.jsx            entry point, loads CSS
    ├── App.jsx             all routes (public, auth, guardian, admin)
    ├── components/         reusable UI: Navbar, Footer, Layout, ProtectedRoute, MapView,
    │                       StatusBadge, StatCard, ChartCard, AlertBanner, ConfirmModal,
    │                       TablePagination, EmptyState, Loading, Icon …
    ├── pages/
    │   ├── public/         Home, HowItWorks, Safety, About, Contact
    │   ├── auth/           Login, Register
    │   ├── guardian/       GuardianLayout, Overview, LiveTracking, Alerts, WalkHistory
    │   └── admin/          AdminLayout, AdminDashboard, UsersManagement, UserFormModal, Reports, SosLog
    ├── services/           ⭐ the ONLY code that reads/writes data
    │   ├── storage.js        localStorage helpers
    │   ├── dataService.js    users, contacts, walk_requests, walk_sessions, live_tracks, alerts, reports
    │   ├── authService.js    login, OTP, register, session
    │   └── feedbackService.js
    ├── context/            AuthContext + AuthProvider (logged-in user)
    ├── hooks/              useAuth, useGuardianData, useAsyncData
    ├── data/               mockData.js (demo database), siteContent.js (page text), images.js
    ├── utils/              validation.js, format.js, geo.js, chartSetup.js
    └── styles/             theme.css (colours), pages.css, dashboard.css
```

---

## 6. Data model

The mock data uses **exactly the same collections and field names as the mobile app's Firebase
database**, so both apps can share one database:

| Collection | Fields |
| --- | --- |
| `users` | uid, name, email, phone, organization, verified, verifiedVia, gender, cnicLast4, walksCompleted, createdAt, role, blocked |
| `contacts` | id, ownerUid, name, phone, email, relation, linkedUid |
| `walk_requests` | id, uid, userName, gender, start{lat,lng,address}, destination{…}, departAt, status, sessionId |
| `walk_sessions` | id, participants[], status, departAt, createdAt, completedAt, members{ [uid]: {name, start, destination, location, arrived, arrivalDeadline, trackId} } |
| `live_tracks` | id, ownerUid, ownerName, ownerPhone, partnerName, sessionId, status, location, destination, expectedArrivalAt, updatedAt |
| `alerts` | id, type, uid, name, sessionId, trackId, location, createdAt, seen |
| `reports` | id, reporterUid, reportedUid, reason, createdAt, status |

All mock walks follow the app's rules: women are paired only with women and men only with men, and the
last CNIC digit always matches the gender.

---

## 7. Moving to Firebase later

Pages **never** touch localStorage. They only call functions in `src/services/`, and every one of
those functions already returns a **Promise** — exactly like Firebase. So switching to Firebase means
rewriting the *inside* of the service files; no page or component changes.

**Step 1 — install and configure**

```bash
npm install firebase
```

```js
// src/services/firebase.js
import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
import { getAuth } from 'firebase/auth'

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY, // keep keys in a .env file, never in git
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
})
export const db = getFirestore(app)
export const auth = getAuth(app)
```

**Step 2 — swap the function bodies** (same names, same return values)

```js
// src/services/dataService.js — before (mock)
export const getUsers = () => list('users')

// after (Firebase)
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore'
import { db } from './firebase'

export async function getUsers() {
  const snapshot = await getDocs(collection(db, 'users'))
  return snapshot.docs.map((d) => ({ uid: d.id, ...d.data() }))
}
export const updateUser = (uid, changes) => updateDoc(doc(db, 'users', uid), changes)
```

| Mock today (`authService.js`) | Firebase later |
| --- | --- |
| `loginWithEmail()` | `signInWithEmailAndPassword(auth, email, password)` |
| `requestOtp()` / `verifyOtp()` | `signInWithPhoneNumber(auth, phone, recaptcha)` → `confirmationResult.confirm(code)` |
| `register()` | `createUserWithEmailAndPassword()` + save the profile in `users` |
| `getCurrentUser()` | `onAuthStateChanged(auth, …)` |
| password hashing in `dataService.js` | handled by Firebase Authentication |

**Step 3 — real-time updates.** Today the guardian dashboard refreshes every 5 seconds and the live
map *simulates* movement. With Firebase, the mobile app writes the walker's GPS to `live_tracks`, and
the website listens with `onSnapshot()` — the map moves the moment the phone sends a new location,
and the simulation code is removed.

```js
import { doc, onSnapshot } from 'firebase/firestore'
// in LiveTracking.jsx
useEffect(() => onSnapshot(doc(db, 'live_tracks', trackId), (snap) => setTrack({ id: snap.id, ...snap.data() })), [trackId])
```

**Step 4 — security rules.** Firestore rules replace the checks that `ProtectedRoute` does in the browser,
e.g. a guardian may read a `live_tracks` document only if the walker has a `contacts` entry whose
`linkedUid` is that guardian, and only admins may update `users.blocked`.
