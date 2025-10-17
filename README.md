# Real-time OTP Signup & Login (Express + EJS)

A minimal demo implementing signup and login with real-time form validation and email-based OTP verification.

- **Stack**: Node.js, Express, EJS, vanilla JS, Nodemailer, express-session
- **Data**: In-memory user store (for demo only)
- **OTP**: 6-digit codes, 5-minute TTL, 5 attempts, resend cooldown

## Features
- **Real-time validation**: Email format, password strength, password match, email availability
- **Two-step auth**: Password + OTP for both signup and login
- **Resend control**: 30s cooldown and max resends per session
- **Ethereal SMTP** (default): No real emails needed; preview emails in the browser

## Getting Started

### 1) Prerequisites
- Node.js 18+ (Node 22 LTS recommended)

### 2) Install dependencies
```bash
npm install
```

### 3) Configure environment
Copy the example env and edit values:
```bash
cp .env.example .env
```
- Set `SESSION_SECRET` to a strong random string
- Optionally set real SMTP credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`)
- If SMTP is not configured, the app uses Ethereal test SMTP automatically and prints a preview URL; you can also open `/debug/email-preview` after sending the first OTP.

### 4) Run the server
```bash
npm run start
```
- The app binds to `PORT` if set, otherwise `3000`.
- Open `http://localhost:3000` (or your environment’s forwarded port).

## Usage

### Signup flow (two-step)
1. Go to `http://localhost:3000/signup`
2. Fill name, email, password; fields validate in real-time
3. Submit; an OTP is sent via email
4. Enter the 6-digit code on the verify page; on success you’ll be logged in and redirected to `/home`

### Login flow (two-step)
1. Go to `http://localhost:3000/login`
2. Enter email and password
3. An OTP is sent; verify and you’ll be redirected to `/home`

### Resend control
- Resend is disabled for ~30 seconds between sends
- Maximum number of resends is limited
- Incorrect OTP decreases remaining attempts; after too many attempts, you must request a new code

## Dev Notes
- This project uses an in-memory store for users and OTPs; restart clears data. For production, replace maps with a persistent database and a proper mail provider.
- Ethereal test emails: Watch the server logs for a preview URL, or open `http://localhost:3000/debug/email-preview` after triggering an email.
- The UI uses vanilla JS in `public/js` for real-time validation and OTP input UX.

## Scripts
- `npm run start`: Start the server
- `npm run dev`: Start with `nodemon` (auto-restarts on change)

## Directory Structure
```
views/               # EJS templates (signup, login, verify, home)
public/css/          # Styles
public/js/           # Client-side JS (real-time validation, OTP UX)
server.js            # Express app, routes, OTP/email logic
.env.example         # Sample environment variables
```
