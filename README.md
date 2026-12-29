# Satyaprakash | Developer Portfolio

MERN portfolio with React + Vite + Tailwind CSS, Express, MongoDB, JWT, Resend and Cloudinary. The redesigned portfolio is on the `main` branch; the original version is preserved separately.

## Local setup

Requires Node.js 22+ and a running MongoDB instance (local or Atlas).

1. Run `npm ci` in the repository root.
2. Copy `server/.env.example` to `server/.env`.
3. Set `MONGODB_URI`, `ADMIN_EMAIL`, and a random JWT secret (32+ characters). Generate a secret with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
4. Generate a bcrypt password hash without putting the password in shell history: run `node` from the root, then `console.log(await require("bcryptjs").hash("YOUR_PASSWORD", 12))` in the Node REPL, then `.exit`. Copy the hash into `ADMIN_PASSWORD_HASH`. Never commit your actual credentials. Use a strong unique password.
5. Set `RESEND_API_KEY`, `RESEND_FROM` and `CONTACT_TO`. With Resend's test sender, delivery is restricted to the account owner's approved address; verify a domain if needed for production. The form uses the visitor's email as Reply-To, not From.
6. Run `npm run dev`. Public frontend: http://localhost:5173. Private admin: http://localhost:5173/admin. The frontend dev proxy forwards API calls to port 5000.

The initial profile and projects are inserted into the database on first startup. GitHub and LinkedIn links are editable in admin Profile; the LinkedIn link came from the old portfolio and needs confirmation. No invented demo URLs, resume file, or project screenshots have been supplied. Upload the resume and screenshots in the admin panel. The user-selected portrait is configured in `shared/portfolio.json` and preserved.

## What is implemented

- Public responsive home, filtered/searched project gallery, individual project details, experience, skills, credentials and contact form. No public admin navigation.
- JWT authentication using an HttpOnly cookie; same-origin API, origin checks, request validation, rate limits, protected admin endpoints.
- Contact persists into MongoDB before sending a Resend notification. Failed delivery is shown in the inbox and can be retried. No visitor mailbox login needed.
- Admin overview, inbox read/unread, starred, archived, deletion, reply via email client, project CRUD and editable profile/skills/experience/education/links.
- Cloudinary uploads for project screenshots, experience logos and resume PDFs. Screenshots can be reordered and removed from the project. Legacy screenshot URLs remain supported.
- Shared public/admin theme toggle (dark by default), fixed-ratio screenshot galleries with overlay arrows, and styled HTML contact emails.
- Dedicated `/resume` route renders the uploaded PDF in React-PDF with page navigation and a download button; no browser-native PDF viewer is needed. The viewer and PDF worker load only when opened.
- Responsive admin profile editor with sections and shared Save profile action; viewport-sticky navigation keeps theme and sign out accessible.
- Saving a removed or replaced resume, project screenshot, or company logo, or deleting a project, queues the old managed Cloudinary asset for deletion. Deletion happens only after the MongoDB update succeeds and no saved profile or project still references the asset. Failed deletions are stored in the AssetCleanup collection and retried on later project/profile saves. Manually linked URLs outside the portfolio’s managed upload namespace and uploads abandoned before their first save are not automatically deleted; review those in Cloudinary manually. No new environment variables are required.

## Cloudinary setup

Set these values in `server/.env` using the API credentials from your Cloudinary product environment:

```dotenv
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Never put these credentials in the React client. Restart the API after editing the environment. In Cloudinary Security settings enable **Allow delivery of PDF and ZIP files** if PDF delivery is blocked on the Free plan. Only upload a resume intended to be publicly downloadable.

In the admin dashboard, open Projects to upload up to 12 JPEG, PNG or WebP screenshots per project, then save. Profile supports uploading a PDF resume and one logo per experience entry. Each upload is limited to 8 MB. MongoDB stores metadata, not binary data. Resume downloads use the server endpoint `/api/resume`. Existing records do not require a migration. For a project with existing URL images, uploaded gallery images take precedence; clear the legacy URL if you want to remove the fallback too.

## Frontend structure

- `main.jsx`: React entry point only.
- `App.jsx`: routes and providers.
- `pages/`: home, projects, case study, resume viewer, admin and login.
- `components/common/`, `components/layout/`, `components/portfolio/`, `components/admin/`: reusable UI and feature components.
- `context/`: portfolio data and theme state.
- `services/`: HTTP API and upload calls.

### Cold-start recovery

The frontend keeps the bundled public data visible while it checks `/api/health` and loads live profile and project data. Reads retry temporary network errors and HTTP 502/503/504 at five-second intervals within a 180-second window (60-second maximum per read attempt). The initial public refresh shares one deadline, cancels superseded reads, and updates the page when the server becomes ready. If recovery fails, a small status message offers manual retry. Admin session failures other than 401 show a connection error instead of treating the user as signed out; profile and project editors wait for live data.

Before sending a mutation (including contact, login, uploads and admin changes), the client checks backend readiness with a read-only health request. The mutation itself is submitted at most once and is never automatically replayed. If the Pages proxy reports an upstream failure, or the production frontend encounters a temporary gateway/network failure, it also attempts a credential-free GET to the public Render health endpoint (maximum one per minute per browser tab, only during an active recovery). The opaque browser response is not treated as proof of readiness; same-origin API reads still have to succeed. The proxy secret, session cookies and all other data remain on the normal protected proxy path. The static Content Security Policy allows the exact portfolio Render origin for this probe. The proxy sends a diagnostic result and logs only the request category, method, upstream status and elapsed time for temporary failures; inspect Pages Function logs when diagnosing an outage. No permanent polling, external monitor, new credentials, Axios dependency, or hosting change is required. Free Render cold starts can still occur, and a persistent upstream outage requires investigation.

## Build and verify

```bash
npm run build
```

Automated test files and the test-only dependency were removed after local checks at the owner’s request. Verify real database, Cloudinary and email delivery after setting environment variables. To preview the built UI without a server, run `npm run preview -w client`; public pages use the bundled seed data if the API is unavailable. Contact and admin need the server.

## Production: Cloudflare Pages + Render

The React frontend and private admin routes run on Cloudflare Pages. Express runs as a separate Render web service. The Pages Function at `functions/api/[[path]].js` proxies only `/api` requests to Render, preserving the JWT cookie, uploads and downloads. React continues using relative API URLs, just like the local Vite proxy. No cross-site admin cookies or frontend API URL are required. Static pages and assets do not invoke the Function.

### 1. Prepare the Render backend

Create a **Web Service**, choose the GitHub repository, and select `main` after merging the reviewed changes.

| Setting | Value |
| --- | --- |
| Instance type | Free |
| Runtime | Node |
| Root directory | Leave blank (repository root) |
| Build command | `npm ci --omit=dev` |
| Start command | `npm start` |
| Health check path | `/api/health` |

Use the repository root because the server and client share a workspace lockfile and seed data.

Set these environment variables in Render:

```dotenv
NODE_VERSION=22
NODE_ENV=production
API_ONLY=true
FRONTEND_ORIGIN=https://YOUR-PROJECT.pages.dev
API_PROXY_SECRET=YOUR_RANDOM_PROXY_SECRET
MONGODB_URI=
JWT_SECRET=
ADMIN_EMAIL=
ADMIN_PASSWORD_HASH=
RESEND_API_KEY=
RESEND_FROM=
CONTACT_TO=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Generate the proxy secret separately from the JWT secret using the random-secret command in Local setup. Use the same proxy secret on both hosts; never expose it in Vite variables or commit it. Render sets PORT automatically. Allow the Render service's outbound IP ranges in MongoDB Atlas network access and use a dedicated database user. Once the service is running, check `https://YOUR-SERVICE.onrender.com/api/health`. Other API requests require the Pages proxy's secret, and admin actions still require JWT authentication.

### 2. Prepare Cloudflare Pages

Connect the same GitHub repository and production branch to a **Pages** project (not a standalone Worker or container).

| Setting | Value |
| --- | --- |
| Production branch | `portfolio-redesign` |
| Root directory | Leave blank (repository root) |
| Framework preset | None / Vite |
| Build command | `npm run build` |
| Build output directory | `client/dist` |

Set production variables under Settings > Variables and Secrets:

- `NODE_VERSION`: `22` (build variable).
- `RENDER_API_ORIGIN`: the HTTPS Render service origin, e.g. `https://YOUR-SERVICE.onrender.com` (no API path).
- `API_PROXY_SECRET`: the same value as Render; store as an encrypted secret.

The root-level `functions/` directory must remain next to the root package.json, not inside `client/dist`. The build automatically copies `client/public/_routes.json` and `_headers` to the output. The former limits Functions invocations to API traffic; the latter sets static response security headers. Set Render's FRONTEND_ORIGIN to the exact production Pages origin once known. Do not share production API credentials with arbitrary preview deployments.

### 3. Verify before going live

- Open the Pages site and a directly entered project, resume and admin URL.
- Test `/api/health` through Pages, admin sign-in/out, protected CRUD, the public contact form, inbox, uploads and resume viewing/download.
- Confirm a direct request to Render's protected API without the proxy secret returns 403, and a request through Pages without an admin session returns 401 for admin-only data.
- Confirm weather/geolocation, light/dark themes and browser console/CSP on desktop and mobile.
- Free Render services can sleep, so the initial API request may be slow. The proxy returns JSON errors rather than upstream HTML when unavailable; the frontend attempts a bounded public health wake-up probe and retries through the proxy. If migrating the Render origin, update the exact public health URL and static CSP together. Rate limits are per visitor but in-memory and reset on backend restart. The proxy is not a substitute for authentication, validation or abuse monitoring.

Local development is unchanged. To use the previous single-origin deployment instead, leave API_ONLY off and API_PROXY_SECRET unset, build with `npm run build`, then serve the frontend with `npm start` and set FRONTEND_ORIGIN to the actual HTTPS website.

## Review checklist

- Confirm your profile links, education/certifications, internship dates and project descriptions.
- Add real screenshots, live demo URLs and resume.
- Test desktop and mobile, send a real contact message, confirm MongoDB persistence and email notification.
- Check admin login, authorization, inbox and project/profile editing. Switch profile sections before saving to confirm draft values persist; verify mobile layout and sticky sign out.
- Upload portrait, landscape and square screenshots and verify equal media sizes, overlay navigation and swipe. Open Resume from the public navbar; confirm all PDF pages are viewable and Download resume still downloads the original.
- Merge into main only after review and explicit approval.

## Local clock and weather

The small navbar box shows the visitor's local time and, after browser geolocation permission, the approximate city, temperature in Celsius and current weather icon. Time updates at minute boundaries. Weather updates every 15 minutes while the visitor is on public desktop pages (at least 1024 CSS pixels wide and not touch-only). Mobile, tablet and admin views never start location requests, weather API calls or clock timers. Resizing below the breakpoint unmounts the clock and cancels weather refreshes. No weather API keys or new environment variables are needed for this personal, non-commercial portfolio.

The browser calls Open-Meteo (weather) and BigDataCloud's free client-side reverse-geocoding endpoint (city name) using coordinates rounded to two decimal places. Coordinates are held in memory for the current app session and are never sent to the portfolio API or stored in MongoDB. If location is denied or unavailable, local time remains visible with an inline retry control when appropriate. No IP-based fallback is used. The successful weather display is not clickable; provider attribution appears in the desktop footer. Geolocation requires HTTPS or localhost. Check the providers' terms before commercial use.

Selected Work remains a grid on desktop and uses a swipeable, horizontally snapping carousel below 1024px or on touch-only devices. On smaller screens, swiping advances projects and the existing overlay arrows advance screenshots. The separate All Projects page remains unchanged.


