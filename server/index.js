import express from 'express';
import cors from 'cors';
import nodemailer from 'nodemailer';

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// In-memory storage (replace with database in production)
const users = new Map();
const otpStore = new Map();
const sessions = new Map();

// Generate 6-digit OTP
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Configure email transporter (using ethereal email for demo)
// In production, use a real email service like SendGrid, AWS SES, etc.
let transporter;

async function createTransporter() {
  const testAccount = await nodemailer.createTestAccount();
  transporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
}

createTransporter();

// Send OTP via email
async function sendOTP(email, otp) {
  try {
    const info = await transporter.sendMail({
      from: '"Auth System" <noreply@authsystem.com>',
      to: email,
      subject: 'Your OTP Code',
      text: `Your OTP code is: ${otp}. Valid for 5 minutes.`,
      html: `<b>Your OTP code is: ${otp}</b><br>Valid for 5 minutes.`,
    });
    
    console.log('Message sent: %s', info.messageId);
    console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    return false;
  }
}

// API Routes

// Sign Up - Step 1: Register user and send OTP
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    // Validation
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Check if user already exists
    if (users.has(email)) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    // Generate OTP
    const otp = generateOTP();
    const otpExpiry = Date.now() + 5 * 60 * 1000; // 5 minutes

    // Store OTP temporarily
    otpStore.set(email, {
      otp,
      expiry: otpExpiry,
      userData: { name, email, phone, password },
      type: 'signup'
    });

    // Send OTP
    const sent = await sendOTP(email, otp);
    
    if (sent) {
      console.log(`OTP for ${email}: ${otp}`); // For demo purposes
      res.json({ 
        message: 'OTP sent successfully',
        email,
        // For demo purposes only - remove in production
        devOTP: otp
      });
    } else {
      res.status(500).json({ error: 'Failed to send OTP' });
    }
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Sign Up - Step 2: Verify OTP and complete registration
app.post('/api/auth/verify-signup-otp', (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and OTP are required' });
    }

    const otpData = otpStore.get(email);

    if (!otpData) {
      return res.status(400).json({ error: 'OTP not found or expired' });
    }

    if (otpData.type !== 'signup') {
      return res.status(400).json({ error: 'Invalid OTP type' });
    }

    if (Date.now() > otpData.expiry) {
      otpStore.delete(email);
      return res.status(400).json({ error: 'OTP expired' });
    }

    if (otpData.otp !== otp) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    // OTP verified - create user
    const { userData } = otpData;
    users.set(email, {
      name: userData.name,
      email: userData.email,
      phone: userData.phone,
      password: userData.password, // In production, hash the password
      verified: true,
      createdAt: new Date().toISOString()
    });

    // Create session
    const sessionId = Math.random().toString(36).substring(7);
    sessions.set(sessionId, { email, createdAt: Date.now() });

    // Clean up OTP
    otpStore.delete(email);

    res.json({
      message: 'Registration successful',
      sessionId,
      user: {
        name: userData.name,
        email: userData.email,
        phone: userData.phone
      }
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Login - Step 1: Validate credentials and send OTP
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = users.get(email);

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Verify password (in production, compare hashed passwords)
    if (user.password !== password) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Generate OTP
    const otp = generateOTP();
    const otpExpiry = Date.now() + 5 * 60 * 1000; // 5 minutes

    // Store OTP temporarily
    otpStore.set(email, {
      otp,
      expiry: otpExpiry,
      type: 'login'
    });

    // Send OTP
    const sent = await sendOTP(email, otp);
    
    if (sent) {
      console.log(`Login OTP for ${email}: ${otp}`); // For demo purposes
      res.json({ 
        message: 'OTP sent successfully',
        email,
        // For demo purposes only - remove in production
        devOTP: otp
      });
    } else {
      res.status(500).json({ error: 'Failed to send OTP' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Login - Step 2: Verify OTP and complete login
app.post('/api/auth/verify-login-otp', (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and OTP are required' });
    }

    const otpData = otpStore.get(email);

    if (!otpData) {
      return res.status(400).json({ error: 'OTP not found or expired' });
    }

    if (otpData.type !== 'login') {
      return res.status(400).json({ error: 'Invalid OTP type' });
    }

    if (Date.now() > otpData.expiry) {
      otpStore.delete(email);
      return res.status(400).json({ error: 'OTP expired' });
    }

    if (otpData.otp !== otp) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    const user = users.get(email);

    // Create session
    const sessionId = Math.random().toString(36).substring(7);
    sessions.set(sessionId, { email, createdAt: Date.now() });

    // Clean up OTP
    otpStore.delete(email);

    res.json({
      message: 'Login successful',
      sessionId,
      user: {
        name: user.name,
        email: user.email,
        phone: user.phone
      }
    });
  } catch (error) {
    console.error('Verify login OTP error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Resend OTP
app.post('/api/auth/resend-otp', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const existingOTP = otpStore.get(email);

    if (!existingOTP) {
      return res.status(400).json({ error: 'No pending OTP request found' });
    }

    // Generate new OTP
    const otp = generateOTP();
    const otpExpiry = Date.now() + 5 * 60 * 1000; // 5 minutes

    // Update OTP
    otpStore.set(email, {
      ...existingOTP,
      otp,
      expiry: otpExpiry
    });

    // Send OTP
    const sent = await sendOTP(email, otp);
    
    if (sent) {
      console.log(`Resent OTP for ${email}: ${otp}`); // For demo purposes
      res.json({ 
        message: 'OTP resent successfully',
        // For demo purposes only - remove in production
        devOTP: otp
      });
    } else {
      res.status(500).json({ error: 'Failed to send OTP' });
    }
  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get current user
app.get('/api/auth/me', (req, res) => {
  try {
    const sessionId = req.headers.authorization?.replace('Bearer ', '');

    if (!sessionId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const session = sessions.get(sessionId);

    if (!session) {
      return res.status(401).json({ error: 'Invalid session' });
    }

    const user = users.get(session.email);

    res.json({
      user: {
        name: user.name,
        email: user.email,
        phone: user.phone
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  try {
    const sessionId = req.headers.authorization?.replace('Bearer ', '');

    if (sessionId) {
      sessions.delete(sessionId);
    }

    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
