# Satyaprakash | Developer Portfolio

MERN portfolio with React + Vite + Tailwind CSS, Express, MongoDB, JWT and Resend. This is the redesign; the original `main` branch remains unchanged.

## Local setup

Requires Node.js 22+ and a running MongoDB instance (local or Atlas).

1. Run `npm ci` in the repository root.
2. Copy `server/.env.example` to `server/.env`.
3. Set `MONGODB_URI`, `ADMIN_EMAIL`, and a random JWT secret (32+ characters). Generate a secret with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
4. Generate a bcrypt password hash without putting the password in shell history: run `node --input-type=module` from the root, then `import bcrypt from 'bcryptjs'; console.log(await bcrypt.hash('YOUR_PASSWORD', 12))` in the interactive prompt. Copy the hash into `ADMIN_PASSWORD_HASH`. Never commit your actual credentials. Use a strong unique password.
5. Set `RESEND_API_KEY`, `RESEND_FROM` and `CONTACT_TO`. With Resend's test sender, delivery is restricted to the account owner's approved address; verify a domain if needed for production. The form uses the visitor's email as Reply-To, not From.
6. Run `npm run dev`. Public frontend: http://localhost:5173. Private admin: http://localhost:5173/admin. The frontend dev proxy forwards API calls to port 5000.

The initial profile and projects are inserted into the database on first startup. GitHub and LinkedIn links are editable in admin Profile; the LinkedIn link came from the old portfolio and needs confirmation. No invented demo URLs, resume file, or project screenshots have been supplied. Add those URLs in the admin panel. The approved transparent folded-arms portrait is bundled in `client/public/portrait.webp`.

## What is implemented

- Public responsive home, filtered/searched project gallery, individual project details, experience, skills, credentials and contact form. No public admin navigation.
- JWT authentication using an HttpOnly cookie; same-origin API, origin checks, request validation, rate limits, protected admin endpoints.
- Contact persists into MongoDB before sending a Resend notification. Failed delivery is shown in the inbox and can be retried. No visitor mailbox login needed.
- Admin overview, inbox read/unread, starred, archived, deletion, reply via email client, project CRUD and editable profile/skills/experience/education/links.
- Portrait, resume and screenshot changes currently use uploaded/static or externally hosted asset URLs; no binary upload service is configured.

## Build and test

```bash
npm test
npm run build
```

Tests use dependency-injected in-memory models and mock mail delivery, not a live MongoDB database or a live Resend account. Verify real database and email delivery after setting environment variables. To preview the built UI without a server, run `npm run preview -w client`; public pages use the bundled seed data if the API is unavailable. Contact and admin need the server.

## Production (later)

Serve the Vite build with Express (single origin) by setting `NODE_ENV=production` and `FRONTEND_ORIGIN` to the actual HTTPS website origin. Build first with `npm run build`, then `npm start`. Configure secure environment secrets on the hosting provider, persistent MongoDB, HTTPS, and Resend. No production deployment is included in this commit. If behind a trusted reverse proxy, configure Express trust proxy for the actual infrastructure before relying on IP-based rate limiting; review production security and abuse protection.

## Review checklist

- Confirm your profile links, education/certifications, internship dates and project descriptions.
- Add real screenshots, live demo URLs and resume.
- Test desktop and mobile, send a real contact message, confirm MongoDB persistence and email notification.
- Check admin login, authorization, inbox and project/profile editing.
- Merge into main only after review and explicit approval.
