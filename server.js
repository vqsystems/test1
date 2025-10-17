const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const nodemailer = require('nodemailer');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('.'));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// OTP rate limiting (more restrictive)
const otpLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 3, // limit each IP to 3 OTP requests per minute
  message: 'Too many OTP requests, please try again later.'
});

// In-memory storage (use database in production)
const users = new Map();
const otpStore = new Map();

// Email configuration (using Gmail as example)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'your-email@gmail.com',
    pass: process.env.EMAIL_PASS || 'your-app-password'
  }
});

// SMS configuration (using Twilio as example)
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
let client = null;

if (accountSid && authToken && accountSid.startsWith('AC')) {
  client = require('twilio')(accountSid, authToken);
}

// Utility functions
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

const sendOTPEmail = async (email, otp) => {
  try {
    const mailOptions = {
      from: process.env.EMAIL_USER || 'your-email@gmail.com',
      to: email,
      subject: 'Verification Code',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Email Verification</h2>
          <p>Your verification code is:</p>
          <div style="background: #f4f4f4; padding: 20px; text-align: center; margin: 20px 0;">
            <h1 style="color: #667eea; font-size: 32px; margin: 0; letter-spacing: 5px;">${otp}</h1>
          </div>
          <p>This code will expire in 5 minutes.</p>
          <p>If you didn't request this code, please ignore this email.</p>
        </div>
      `
    };
    
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Email sending failed:', error);
    return false;
  }
};

const sendOTPSMS = async (phone, otp) => {
  try {
    if (!client) {
      console.log('SMS not configured - skipping SMS send');
      return false;
    }
    
    await client.messages.create({
      body: `Your verification code is: ${otp}. This code will expire in 5 minutes.`,
      from: process.env.TWILIO_PHONE || '+1234567890',
      to: phone
    });
    return true;
  } catch (error) {
    console.error('SMS sending failed:', error);
    return false;
  }
};

// API Routes

// Sign up endpoint
app.post('/api/signup', async (req, res) => {
  try {
    const { fullname, email, phone, password } = req.body;
    
    // Validation
    if (!fullname || !email || !phone || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    
    // Check if user already exists
    if (users.has(email)) {
      return res.status(409).json({ error: 'User already exists' });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Generate OTP
    const otp = generateOTP();
    const otpId = uuidv4();
    
    // Store OTP
    otpStore.set(otpId, {
      email,
      phone,
      otp,
      expires: Date.now() + (5 * 60 * 1000), // 5 minutes
      attempts: 0
    });
    
    // Send OTP via email
    const emailSent = await sendOTPEmail(email, otp);
    
    // Send OTP via SMS (optional)
    const smsSent = await sendOTPSMS(phone, otp);
    
    if (!emailSent) {
      return res.status(500).json({ error: 'Failed to send verification email' });
    }
    
    // Store user data temporarily (will be confirmed after OTP verification)
    users.set(email, {
      fullname,
      email,
      phone,
      password: hashedPassword,
      verified: false,
      createdAt: new Date()
    });
    
    res.json({
      success: true,
      message: 'Verification code sent to your email',
      otpId,
      emailSent,
      smsSent
    });
    
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Verify OTP endpoint
app.post('/api/verify-otp', async (req, res) => {
  try {
    const { otpId, otp } = req.body;
    
    if (!otpId || !otp) {
      return res.status(400).json({ error: 'OTP ID and code are required' });
    }
    
    const otpData = otpStore.get(otpId);
    
    if (!otpData) {
      return res.status(404).json({ error: 'Invalid OTP ID' });
    }
    
    // Check if OTP has expired
    if (Date.now() > otpData.expires) {
      otpStore.delete(otpId);
      return res.status(400).json({ error: 'OTP has expired' });
    }
    
    // Check attempt limit
    if (otpData.attempts >= 3) {
      otpStore.delete(otpId);
      return res.status(400).json({ error: 'Too many attempts. Please request a new code.' });
    }
    
    // Verify OTP
    if (otpData.otp !== otp) {
      otpData.attempts++;
      otpStore.set(otpId, otpData);
      return res.status(400).json({ error: 'Invalid verification code' });
    }
    
    // OTP is correct, verify user
    const user = users.get(otpData.email);
    if (user) {
      user.verified = true;
      users.set(otpData.email, user);
    }
    
    // Clean up OTP
    otpStore.delete(otpId);
    
    // Generate JWT token
    const token = jwt.sign(
      { email: otpData.email, verified: true },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    
    res.json({
      success: true,
      message: 'Account verified successfully',
      token,
      user: {
        fullname: user.fullname,
        email: user.email,
        phone: user.phone
      }
    });
    
  } catch (error) {
    console.error('OTP verification error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Resend OTP endpoint
app.post('/api/resend-otp', otpLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }
    
    const user = users.get(email);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Generate new OTP
    const otp = generateOTP();
    const otpId = uuidv4();
    
    // Store new OTP
    otpStore.set(otpId, {
      email,
      phone: user.phone,
      otp,
      expires: Date.now() + (5 * 60 * 1000),
      attempts: 0
    });
    
    // Send OTP
    const emailSent = await sendOTPEmail(email, otp);
    
    if (!emailSent) {
      return res.status(500).json({ error: 'Failed to send verification email' });
    }
    
    res.json({
      success: true,
      message: 'New verification code sent',
      otpId
    });
    
  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Login endpoint
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    
    const user = users.get(email);
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    if (!user.verified) {
      return res.status(401).json({ error: 'Account not verified' });
    }
    
    const isValidPassword = await bcrypt.compare(password, user.password);
    
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Generate JWT token
    const token = jwt.sign(
      { email: user.email, verified: true },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    
    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        fullname: user.fullname,
        email: user.email,
        phone: user.phone
      }
    });
    
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Forgot password endpoint
app.post('/api/forgot-password', otpLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }
    
    const user = users.get(email);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Generate OTP for password reset
    const otp = generateOTP();
    const otpId = uuidv4();
    
    otpStore.set(otpId, {
      email,
      otp,
      expires: Date.now() + (10 * 60 * 1000), // 10 minutes for password reset
      attempts: 0,
      type: 'password-reset'
    });
    
    // Send OTP
    const emailSent = await sendOTPEmail(email, otp);
    
    if (!emailSent) {
      return res.status(500).json({ error: 'Failed to send reset code' });
    }
    
    res.json({
      success: true,
      message: 'Password reset code sent to your email',
      otpId
    });
    
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Reset password endpoint
app.post('/api/reset-password', async (req, res) => {
  try {
    const { otpId, otp, newPassword } = req.body;
    
    if (!otpId || !otp || !newPassword) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    
    const otpData = otpStore.get(otpId);
    
    if (!otpData || otpData.type !== 'password-reset') {
      return res.status(404).json({ error: 'Invalid reset code' });
    }
    
    if (Date.now() > otpData.expires) {
      otpStore.delete(otpId);
      return res.status(400).json({ error: 'Reset code has expired' });
    }
    
    if (otpData.otp !== otp) {
      return res.status(400).json({ error: 'Invalid reset code' });
    }
    
    // Update password
    const user = users.get(otpData.email);
    if (user) {
      user.password = await bcrypt.hash(newPassword, 10);
      users.set(otpData.email, user);
    }
    
    // Clean up OTP
    otpStore.delete(otpId);
    
    res.json({
      success: true,
      message: 'Password reset successfully'
    });
    
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user profile endpoint
app.get('/api/profile', (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }
    
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = users.get(decoded.email);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({
      success: true,
      user: {
        fullname: user.fullname,
        email: user.email,
        phone: user.phone,
        verified: user.verified,
        createdAt: user.createdAt
      }
    });
    
  } catch (error) {
    console.error('Profile error:', error);
    res.status(401).json({ error: 'Invalid token' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
  console.log(`Frontend: http://localhost:${PORT}`);
});

// Clean up expired OTPs every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [id, data] of otpStore.entries()) {
    if (now > data.expires) {
      otpStore.delete(id);
    }
  }
}, 5 * 60 * 1000);