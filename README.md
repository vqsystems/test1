# Authentication System with Real-time OTP Verification

A comprehensive sign up and login system with real-time form validation and OTP verification via email and SMS.

## Features

### Frontend
- **Modern UI/UX**: Beautiful, responsive design with smooth animations
- **Real-time Validation**: Instant feedback on form inputs with visual indicators
- **OTP Verification**: 6-digit OTP input with auto-focus and paste support
- **Form Persistence**: Auto-save form data to localStorage
- **Toast Notifications**: User-friendly success/error messages
- **Password Strength**: Real-time password strength validation
- **Responsive Design**: Works on desktop, tablet, and mobile devices

### Backend
- **RESTful API**: Clean API endpoints for all authentication operations
- **JWT Authentication**: Secure token-based authentication
- **Rate Limiting**: Protection against brute force attacks
- **Email Integration**: Send OTP codes via email using Nodemailer
- **SMS Integration**: Send OTP codes via SMS using Twilio
- **Password Hashing**: Secure password storage using bcrypt
- **OTP Management**: Time-based OTP with expiration and attempt limits

## Quick Start

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- Gmail account (for email OTP)
- Twilio account (for SMS OTP) - optional

### Installation

1. **Clone and install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment variables:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` file with your configuration:
   ```env
   PORT=3000
   JWT_SECRET=your-super-secret-jwt-key
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASS=your-app-password
   TWILIO_ACCOUNT_SID=your-account-sid
   TWILIO_AUTH_TOKEN=your-auth-token
   TWILIO_PHONE=+1234567890
   ```

3. **Start the server:**
   ```bash
   npm start
   ```
   
   For development with auto-restart:
   ```bash
   npm run dev
   ```

4. **Open your browser:**
   Navigate to `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/signup` - Create new user account
- `POST /api/login` - User login
- `POST /api/verify-otp` - Verify OTP code
- `POST /api/resend-otp` - Resend OTP code
- `POST /api/forgot-password` - Request password reset
- `POST /api/reset-password` - Reset password with OTP

### User Management
- `GET /api/profile` - Get user profile (requires JWT token)
- `GET /api/health` - Health check endpoint

## Usage Examples

### Sign Up Flow
1. Fill out the signup form with:
   - Full Name
   - Email Address
   - Phone Number
   - Password (with strength validation)
   - Confirm Password

2. Real-time validation provides instant feedback
3. Submit form to receive OTP via email
4. Enter 6-digit OTP code
5. Account is verified and activated

### Login Flow
1. Enter email and password
2. Real-time email validation
3. Submit to authenticate
4. Receive JWT token for session management

### OTP Features
- **Auto-focus**: Automatically moves to next input field
- **Paste Support**: Paste 6-digit code from clipboard
- **Keyboard Navigation**: Arrow keys for navigation
- **Resend Protection**: Rate limiting prevents spam
- **Expiration**: OTP expires after 5 minutes
- **Attempt Limits**: Maximum 3 attempts per OTP

## Configuration

### Email Setup (Gmail)
1. Enable 2-factor authentication on your Gmail account
2. Generate an App Password
3. Use your Gmail address and App Password in `.env`

### SMS Setup (Twilio)
1. Create a Twilio account
2. Get your Account SID and Auth Token
3. Purchase a phone number
4. Add credentials to `.env`

### Security Features
- **Rate Limiting**: 100 requests per 15 minutes per IP
- **OTP Rate Limiting**: 3 OTP requests per minute per IP
- **Password Hashing**: bcrypt with salt rounds
- **JWT Tokens**: 24-hour expiration
- **Input Validation**: Server-side validation for all inputs
- **CORS Protection**: Configurable CORS settings

## File Structure

```
├── index.html          # Main HTML file
├── styles.css          # CSS styles and animations
├── script.js           # Frontend JavaScript
├── server.js           # Backend Express server
├── package.json        # Dependencies and scripts
├── .env.example        # Environment variables template
└── README.md           # This file
```

## Customization

### Styling
- Modify `styles.css` to change colors, fonts, and layout
- CSS variables are used for easy theme customization
- Responsive breakpoints can be adjusted

### Validation Rules
- Password requirements in `script.js` `validatePassword()` method
- Email validation regex in `validateEmail()` method
- Phone validation in `validatePhone()` method

### API Configuration
- Rate limiting settings in `server.js`
- OTP expiration time (currently 5 minutes)
- JWT token expiration (currently 24 hours)

## Production Deployment

### Environment Variables
- Change `JWT_SECRET` to a strong, random string
- Use production email service (SendGrid, AWS SES, etc.)
- Configure proper CORS settings
- Use environment-specific database

### Security Considerations
- Use HTTPS in production
- Implement proper logging and monitoring
- Set up database instead of in-memory storage
- Add request logging and error tracking
- Implement proper session management

## Browser Support
- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## License
MIT License - feel free to use in your projects!

## Contributing
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## Support
For issues and questions, please create an issue in the repository.