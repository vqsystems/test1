const path = require('path');
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
require('dotenv').config();

const app = express();

// ----- App config
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'dev_secret_change_me',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 8, // 8 hours
    },
  })
);

// ----- In-memory stores (for demo only)
const usersByEmail = new Map(); // email -> { name, email, passwordHash, createdAt }
const pendingSignupsByEmail = new Map(); // email -> { name, email, passwordHash, requestedAt }
const otpStore = new Map(); // key -> { code, purpose, email, expiresAt, attemptsRemaining, resendAvailableAt, resendCount }

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const OTP_LENGTH = 6;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_MS = 30 * 1000; // 30s
const OTP_MAX_RESENDS = 5;

function generateOtp(length = OTP_LENGTH) {
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += Math.floor(Math.random() * 10).toString();
  }
  return code;
}

function otpKey(email, purpose) {
  return `${email}:${purpose}`;
}

function setOtp(email, purpose) {
  const code = generateOtp();
  const record = {
    code,
    purpose,
    email,
    expiresAt: Date.now() + OTP_TTL_MS,
    attemptsRemaining: OTP_MAX_ATTEMPTS,
    resendAvailableAt: Date.now() + OTP_RESEND_COOLDOWN_MS,
    resendCount: 0,
  };
  otpStore.set(otpKey(email, purpose), record);
  return record;
}

function canResendOtp(email, purpose) {
  const rec = otpStore.get(otpKey(email, purpose));
  if (!rec) return true;
  if (rec.resendCount >= OTP_MAX_RESENDS) return false;
  return Date.now() >= rec.resendAvailableAt;
}

function recordResend(email, purpose) {
  const rec = otpStore.get(otpKey(email, purpose));
  if (!rec) return;
  rec.resendCount += 1;
  rec.resendAvailableAt = Date.now() + OTP_RESEND_COOLDOWN_MS;
}

function clearOtp(email, purpose) {
  otpStore.delete(otpKey(email, purpose));
}

// ----- Email (Ethereal for dev by default)
let etherealLastPreviewUrl = null;
async function getMailer() {
  if (process.env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Boolean(process.env.SMTP_SECURE === 'true'),
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
  }
  const testAccount = await nodemailer.createTestAccount();
  return nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
}

async function sendOtpEmail(to, otp, purpose) {
  const transporter = await getMailer();
  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || 'OTP Demo <no-reply@example.com>',
    to,
    subject: 'Your OTP code',
    text: `Your ${purpose.toUpperCase()} OTP is: ${otp}. It expires in 5 minutes.`,
    html: `<p>Your <b>${purpose.toUpperCase()}</b> OTP is:</p><p style="font-size: 24px; letter-spacing: 6px;"><b>${otp}</b></p><p>This code expires in 5 minutes.</p>`,
  });
  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) {
    etherealLastPreviewUrl = previewUrl;
    console.log('Ethereal email preview URL:', previewUrl);
  }
}

// ----- Helpers
function ensureAuthed(req, res, next) {
  if (req.session && req.session.userEmail && usersByEmail.has(req.session.userEmail)) {
    return next();
  }
  return res.redirect('/login');
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePassword(password) {
  // Min 8, uppercase, lowercase, number, special
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{8,}$/.test(password);
}

// ----- Routes
app.get('/', (req, res) => {
  if (req.session && req.session.userEmail) return res.redirect('/home');
  return res.redirect('/login');
});

app.get('/signup', (req, res) => {
  res.render('signup', { error: null });
});

app.post('/signup', async (req, res) => {
  try {
    const { name, email, password, confirmPassword } = req.body;
    if (!name || !email || !password || !confirmPassword) {
      return res.status(400).render('signup', { error: 'All fields are required.' });
    }
    if (!validateEmail(email)) {
      return res.status(400).render('signup', { error: 'Invalid email format.' });
    }
    if (!validatePassword(password)) {
      return res.status(400).render('signup', { error: 'Password is too weak.' });
    }
    if (password !== confirmPassword) {
      return res.status(400).render('signup', { error: 'Passwords do not match.' });
    }
    if (usersByEmail.has(email)) {
      return res.status(400).render('signup', { error: 'Email is already registered.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    pendingSignupsByEmail.set(email, {
      name,
      email,
      passwordHash,
      requestedAt: Date.now(),
    });

    const record = setOtp(email, 'signup');
    await sendOtpEmail(email, record.code, 'signup');

    return res.redirect(`/verify?email=${encodeURIComponent(email)}&purpose=signup`);
  } catch (err) {
    console.error(err);
    return res.status(500).render('signup', { error: 'Unexpected error. Please try again.' });
  }
});

app.get('/login', (req, res) => {
  res.render('login', { error: null });
});

app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).render('login', { error: 'Email and password required.' });
    }
    const user = usersByEmail.get(email);
    if (!user) {
      return res.status(400).render('login', { error: 'Invalid credentials.' });
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(400).render('login', { error: 'Invalid credentials.' });
    }

    const record = setOtp(email, 'login');
    await sendOtpEmail(email, record.code, 'login');

    return res.redirect(`/verify?email=${encodeURIComponent(email)}&purpose=login`);
  } catch (err) {
    console.error(err);
    return res.status(500).render('login', { error: 'Unexpected error. Please try again.' });
  }
});

app.get('/verify', (req, res) => {
  const { email, purpose } = req.query;
  if (!email || !purpose) return res.redirect('/login');
  res.render('verify', {
    email,
    purpose,
    etherealLastPreviewUrl,
  });
});

// ---- API endpoints for real-time checks
app.get('/api/validate/email', (req, res) => {
  const { email } = req.query;
  if (!email || typeof email !== 'string') return res.json({ ok: false, error: 'Missing email' });
  return res.json({ ok: true, exists: usersByEmail.has(email) });
});

app.post('/api/otp/send', async (req, res) => {
  try {
    const { email, purpose } = req.body;
    if (!email || !purpose) return res.status(400).json({ ok: false, error: 'Missing fields' });

    if (purpose === 'signup') {
      if (!pendingSignupsByEmail.has(email)) {
        return res.status(400).json({ ok: false, error: 'No pending signup for this email.' });
      }
    } else if (purpose === 'login') {
      if (!usersByEmail.has(email)) {
        return res.status(400).json({ ok: false, error: 'Account not found.' });
      }
    } else {
      return res.status(400).json({ ok: false, error: 'Invalid purpose' });
    }

    if (!canResendOtp(email, purpose)) {
      const rec = otpStore.get(otpKey(email, purpose));
      const waitMs = Math.max(0, (rec?.resendAvailableAt || 0) - Date.now());
      return res.status(429).json({ ok: false, error: 'Please wait before resending.', retryAfterMs: waitMs });
    }

    const rec = setOtp(email, purpose);
    await sendOtpEmail(email, rec.code, purpose);
    recordResend(email, purpose);

    return res.json({ ok: true, message: 'OTP sent.' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ ok: false, error: 'Failed to send OTP.' });
  }
});

app.post('/api/otp/verify', async (req, res) => {
  try {
    const { email, purpose, code } = req.body;
    if (!email || !purpose || !code) return res.status(400).json({ ok: false, error: 'Missing fields' });

    const key = otpKey(email, purpose);
    const rec = otpStore.get(key);
    if (!rec) return res.status(400).json({ ok: false, error: 'No pending OTP. Please request a new code.' });

    if (Date.now() > rec.expiresAt) {
      clearOtp(email, purpose);
      return res.status(400).json({ ok: false, error: 'OTP expired. Please request a new code.' });
    }

    if (rec.attemptsRemaining <= 0) {
      clearOtp(email, purpose);
      return res.status(400).json({ ok: false, error: 'Too many attempts. Code reset.' });
    }

    if (String(code) !== String(rec.code)) {
      rec.attemptsRemaining -= 1;
      return res.status(400).json({ ok: false, error: 'Incorrect code.', attemptsRemaining: rec.attemptsRemaining });
    }

    // Success: finalize flow
    clearOtp(email, purpose);

    if (purpose === 'signup') {
      const pending = pendingSignupsByEmail.get(email);
      if (!pending) return res.status(400).json({ ok: false, error: 'No pending signup.' });
      usersByEmail.set(email, {
        name: pending.name,
        email,
        passwordHash: pending.passwordHash,
        createdAt: Date.now(),
      });
      pendingSignupsByEmail.delete(email);
    }

    // create session
    req.session.userEmail = email;

    return res.json({ ok: true, redirect: '/home' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ ok: false, error: 'Verification failed.' });
  }
});

app.get('/home', ensureAuthed, (req, res) => {
  const user = usersByEmail.get(req.session.userEmail);
  res.render('home', { user });
});

app.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
});

// Debug route to show Ethereal preview (dev only)
app.get('/debug/email-preview', (req, res) => {
  if (etherealLastPreviewUrl) {
    return res.send(`<a href="${etherealLastPreviewUrl}" target="_blank">Open Ethereal preview</a>`);
  }
  return res.send('No email sent yet.');
});

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

module.exports = { app };
