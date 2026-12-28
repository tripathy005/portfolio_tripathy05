# Satyaprakash | Developer Portfolio

MERN portfolio with React + Vite + Tailwind CSS, Express, MongoDB, JWT, Resend and Cloudinary. This is the redesign; the original `main` branch remains unchanged.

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
- Removing or replacing an upload removes its reference from the portfolio when saved; the original Cloudinary asset is retained. Delete unused files manually in the Cloudinary console.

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

## Build and test

```bash
npm test
npm run build
```

Tests use dependency-injected in-memory models and mock mail and upload delivery, not a live MongoDB database or a live Resend account. Verify real database and email delivery after setting environment variables. To preview the built UI without a server, run `npm run preview -w client`; public pages use the bundled seed data if the API is unavailable. Contact and admin need the server.

## Production (later)

Serve the Vite build with Express (single origin) by setting `NODE_ENV=production` and `FRONTEND_ORIGIN` to the actual HTTPS website origin. Build first with `npm run build`, then `npm start`. Configure secure environment secrets on the hosting provider, persistent MongoDB, HTTPS, and Resend. No production deployment is included in this commit. If behind a trusted reverse proxy, configure Express trust proxy for the actual infrastructure before relying on IP-based rate limiting; review production security and abuse protection.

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

Run the new weather-service and responsive-rule unit tests separately with:

```bash
node --test client/test/*.test.js
```
