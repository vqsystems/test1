# OTP Authentication System

A modern, full-stack authentication system with real-time OTP verification for sign up and login.

## Features

✨ **Sign Up Flow**
- Complete registration form with validation
- Real-time field validation
- OTP sent via email for verification
- Secure user registration

✨ **Login Flow**
- Email and password authentication
- OTP verification for enhanced security
- Session management

✨ **OTP Verification**
- 6-digit OTP code
- Real-time input validation
- Auto-focus and auto-submit
- Paste support
- Resend OTP functionality with countdown timer
- 5-minute OTP expiry

✨ **Modern UI/UX**
- Beautiful gradient design
- Smooth animations
- Responsive layout
- Real-time error messages
- Loading states

## Tech Stack

**Frontend:**
- React 18
- React Router for navigation
- Modern CSS with animations
- Vite for fast development

**Backend:**
- Node.js with Express
- Nodemailer for email OTP delivery
- In-memory storage (can be replaced with database)
- RESTful API

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

This will start:
- Backend server on http://localhost:5000
- Frontend development server on http://localhost:3000

3. Open your browser and navigate to http://localhost:3000

## Usage

### Sign Up
1. Navigate to `/signup`
2. Fill in your details (name, email, phone, password)
3. Click "Sign Up"
4. Check console for OTP (displayed for development)
5. Enter the 6-digit OTP
6. You'll be redirected to the dashboard upon successful verification

### Login
1. Navigate to `/login`
2. Enter your email and password
3. Click "Login"
4. Check console for OTP
5. Enter the 6-digit OTP
6. You'll be redirected to the dashboard upon successful verification

## API Endpoints

### Authentication

**POST** `/api/auth/signup`
- Register a new user
- Sends OTP to email
- Body: `{ name, email, phone, password }`

**POST** `/api/auth/verify-signup-otp`
- Verify OTP and complete registration
- Body: `{ email, otp }`

**POST** `/api/auth/login`
- Authenticate user credentials
- Sends OTP to email
- Body: `{ email, password }`

**POST** `/api/auth/verify-login-otp`
- Verify OTP and complete login
- Body: `{ email, otp }`

**POST** `/api/auth/resend-otp`
- Resend OTP code
- Body: `{ email }`

**GET** `/api/auth/me`
- Get current user details
- Requires: Authorization header with session token

**POST** `/api/auth/logout`
- Logout user
- Requires: Authorization header with session token

## Development Notes

### OTP Delivery
The system uses [Ethereal Email](https://ethereal.email/) for development. OTP codes are:
- Displayed in the server console
- Shown in the UI for testing (remove in production)
- Preview URLs logged in console to view emails

### Production Considerations

Before deploying to production:

1. **Replace In-Memory Storage**: Use a database (PostgreSQL, MongoDB, etc.)
2. **Hash Passwords**: Implement bcrypt for password hashing
3. **Real Email Service**: Use SendGrid, AWS SES, or similar
4. **Environment Variables**: Store sensitive config in .env
5. **Remove Dev OTP Display**: Remove `devOTP` from responses
6. **Add Rate Limiting**: Prevent OTP spam
7. **HTTPS Only**: Ensure all traffic is encrypted
8. **Session Management**: Use Redis or similar for sessions
9. **Input Sanitization**: Add additional security measures
10. **Error Handling**: Implement comprehensive error logging

## File Structure

```
/workspace
├── server/
│   └── index.js          # Express backend server
├── src/
│   ├── components/
│   │   ├── SignUp.jsx    # Sign up form component
│   │   ├── Login.jsx     # Login form component
│   │   ├── OTPVerification.jsx  # OTP verification component
│   │   ├── Dashboard.jsx # User dashboard
│   │   ├── Auth.css      # Authentication styles
│   │   └── Dashboard.css # Dashboard styles
│   ├── App.jsx           # Main app component with routing
│   ├── main.jsx          # React entry point
│   ├── App.css           # App styles
│   └── index.css         # Global styles
├── index.html            # HTML template
├── vite.config.js        # Vite configuration
├── package.json          # Dependencies and scripts
└── README.md             # This file
```

## Features in Detail

### Form Validation
- **Name**: Minimum 2 characters
- **Email**: Valid email format
- **Phone**: 10-digit number
- **Password**: Minimum 6 characters
- **Confirm Password**: Must match password

### OTP Features
- 6-digit numeric code
- 5-minute expiry
- Auto-focus next input
- Auto-submit when complete
- Paste support for quick entry
- Resend with 60-second cooldown
- Real-time error feedback

### Security Features
- Password confirmation
- Email verification via OTP
- Session-based authentication
- OTP expiry mechanism
- Failed attempt handling

## License

MIT

## Support

For issues or questions, please create an issue in the repository.
