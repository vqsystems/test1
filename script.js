// Authentication System with Real-time OTP Verification
class AuthSystem {
    constructor() {
        this.currentForm = 'signup';
        this.otpCode = '';
        this.userData = {};
        this.otpExpiry = null;
        this.resendTimer = null;
        
        this.init();
    }

    init() {
        this.bindEvents();
        this.setupRealTimeValidation();
        this.setupOTPInputs();
    }

    bindEvents() {
        // Form navigation
        document.getElementById('show-login').addEventListener('click', (e) => {
            e.preventDefault();
            this.showForm('login');
        });

        document.getElementById('show-signup').addEventListener('click', (e) => {
            e.preventDefault();
            this.showForm('signup');
        });

        document.getElementById('back-to-signup').addEventListener('click', (e) => {
            e.preventDefault();
            this.showForm('signup');
        });

        document.getElementById('go-to-login').addEventListener('click', (e) => {
            e.preventDefault();
            this.showForm('login');
        });

        // Form submissions
        document.getElementById('signupForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleSignup();
        });

        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        document.getElementById('otpForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleOTPVerification();
        });

        // OTP resend
        document.getElementById('resend-otp').addEventListener('click', (e) => {
            e.preventDefault();
            this.resendOTP();
        });

        // Password toggles
        document.querySelectorAll('.toggle-password').forEach(toggle => {
            toggle.addEventListener('click', (e) => {
                this.togglePassword(e.target);
            });
        });
    }

    setupRealTimeValidation() {
        // Email validation
        const emailInputs = ['signup-email', 'login-email'];
        emailInputs.forEach(id => {
            const input = document.getElementById(id);
            input.addEventListener('input', () => this.validateEmail(input));
            input.addEventListener('blur', () => this.validateEmail(input));
        });

        // Password validation
        const passwordInput = document.getElementById('signup-password');
        passwordInput.addEventListener('input', () => this.validatePassword(passwordInput));
        passwordInput.addEventListener('blur', () => this.validatePassword(passwordInput));

        // Confirm password validation
        const confirmPasswordInput = document.getElementById('signup-confirm-password');
        confirmPasswordInput.addEventListener('input', () => this.validateConfirmPassword(confirmPasswordInput));
        confirmPasswordInput.addEventListener('blur', () => this.validateConfirmPassword(confirmPasswordInput));

        // Phone validation
        const phoneInput = document.getElementById('signup-phone');
        phoneInput.addEventListener('input', () => this.validatePhone(phoneInput));
        phoneInput.addEventListener('blur', () => this.validatePhone(phoneInput));

        // Full name validation
        const fullnameInput = document.getElementById('signup-fullname');
        fullnameInput.addEventListener('input', () => this.validateFullName(fullnameInput));
        fullnameInput.addEventListener('blur', () => this.validateFullName(fullnameInput));
    }

    setupOTPInputs() {
        const otpInputs = document.querySelectorAll('.otp-digit');
        
        otpInputs.forEach((input, index) => {
            input.addEventListener('input', (e) => {
                this.handleOTPInput(e, index);
            });

            input.addEventListener('keydown', (e) => {
                this.handleOTPKeydown(e, index);
            });

            input.addEventListener('paste', (e) => {
                this.handleOTPPaste(e);
            });
        });
    }

    // Form Navigation
    showForm(formName) {
        const forms = ['signup', 'login', 'otp', 'success'];
        forms.forEach(form => {
            const element = document.getElementById(`${form}-form`);
            if (form === formName) {
                element.classList.remove('hidden');
                this.currentForm = formName;
            } else {
                element.classList.add('hidden');
            }
        });

        // Clear forms when switching
        if (formName === 'signup') {
            document.getElementById('signupForm').reset();
            this.clearAllErrors();
        } else if (formName === 'login') {
            document.getElementById('loginForm').reset();
            this.clearAllErrors();
        }
    }

    // Real-time Validation Methods
    validateEmail(input) {
        const email = input.value.trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const isValid = emailRegex.test(email);
        
        this.setFieldValidation(input, isValid, 'Please enter a valid email address');
        return isValid;
    }

    validatePassword(input) {
        const password = input.value;
        const minLength = password.length >= 8;
        const hasUpperCase = /[A-Z]/.test(password);
        const hasLowerCase = /[a-z]/.test(password);
        const hasNumbers = /\d/.test(password);
        const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
        
        const isValid = minLength && hasUpperCase && hasLowerCase && hasNumbers && hasSpecialChar;
        
        let errorMessage = '';
        if (!isValid) {
            const missing = [];
            if (!minLength) missing.push('at least 8 characters');
            if (!hasUpperCase) missing.push('one uppercase letter');
            if (!hasLowerCase) missing.push('one lowercase letter');
            if (!hasNumbers) missing.push('one number');
            if (!hasSpecialChar) missing.push('one special character');
            errorMessage = `Password must contain ${missing.join(', ')}`;
        }
        
        this.setFieldValidation(input, isValid, errorMessage);
        return isValid;
    }

    validateConfirmPassword(input) {
        const password = document.getElementById('signup-password').value;
        const confirmPassword = input.value;
        const isValid = password === confirmPassword && confirmPassword.length > 0;
        
        this.setFieldValidation(input, isValid, 'Passwords do not match');
        return isValid;
    }

    validatePhone(input) {
        const phone = input.value.replace(/\D/g, '');
        const isValid = phone.length >= 10;
        
        this.setFieldValidation(input, isValid, 'Please enter a valid phone number');
        return isValid;
    }

    validateFullName(input) {
        const fullName = input.value.trim();
        const isValid = fullName.length >= 2 && /^[a-zA-Z\s]+$/.test(fullName);
        
        this.setFieldValidation(input, isValid, 'Please enter a valid full name');
        return isValid;
    }

    setFieldValidation(input, isValid, errorMessage) {
        const inputField = input.closest('.input-field');
        const errorElement = inputField.querySelector('.error-message');
        
        inputField.classList.remove('valid', 'invalid');
        errorElement.classList.remove('show');
        
        if (input.value.length > 0) {
            if (isValid) {
                inputField.classList.add('valid');
            } else {
                inputField.classList.add('invalid');
                errorElement.textContent = errorMessage;
                errorElement.classList.add('show');
            }
        }
    }

    clearAllErrors() {
        document.querySelectorAll('.error-message').forEach(error => {
            error.classList.remove('show');
        });
        document.querySelectorAll('.input-field').forEach(field => {
            field.classList.remove('valid', 'invalid');
        });
    }

    // Form Submission Handlers
    async handleSignup() {
        const formData = this.getFormData('signupForm');
        
        // Validate all fields
        const isEmailValid = this.validateEmail(document.getElementById('signup-email'));
        const isPasswordValid = this.validatePassword(document.getElementById('signup-password'));
        const isConfirmPasswordValid = this.validateConfirmPassword(document.getElementById('signup-confirm-password'));
        const isPhoneValid = this.validatePhone(document.getElementById('signup-phone'));
        const isFullNameValid = this.validateFullName(document.getElementById('signup-fullname'));

        if (!isEmailValid || !isPasswordValid || !isConfirmPasswordValid || !isPhoneValid || !isFullNameValid) {
            this.showToast('Please fix the errors before submitting', 'error');
            return;
        }

        this.setLoading('signup-btn', true);
        
        try {
            // Call signup API
            const response = await fetch('/api/signup', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });
            
            const result = await response.json();
            
            if (!response.ok) {
                throw new Error(result.error || 'Signup failed');
            }
            
            // Store OTP ID for verification
            this.otpId = result.otpId;
            this.userData = formData;
            
            // Update OTP form with email
            document.getElementById('otp-email').textContent = formData.email;
            
            // Clear OTP inputs
            document.querySelectorAll('.otp-digit').forEach(input => input.value = '');
            
            // Show OTP form
            this.showForm('otp');
            
            // Start resend countdown
            this.startResendCountdown();
            
            this.showToast('Verification code sent to your email', 'success');
            
        } catch (error) {
            this.showToast(error.message || 'Signup failed. Please try again.', 'error');
        } finally {
            this.setLoading('signup-btn', false);
        }
    }

    async handleLogin() {
        const formData = this.getFormData('loginForm');
        
        // Validate email
        const isEmailValid = this.validateEmail(document.getElementById('login-email'));
        if (!isEmailValid) {
            this.showToast('Please enter a valid email address', 'error');
            return;
        }

        if (!formData.password) {
            this.showToast('Please enter your password', 'error');
            return;
        }

        this.setLoading('login-btn', true);
        
        try {
            // Call login API
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });
            
            const result = await response.json();
            
            if (!response.ok) {
                throw new Error(result.error || 'Login failed');
            }
            
            // Store token and user data
            localStorage.setItem('authToken', result.token);
            localStorage.setItem('userData', JSON.stringify(result.user));
            
            this.showToast('Login successful!', 'success');
            
            // In a real app, you would redirect or update the UI
            setTimeout(() => {
                this.showToast('Redirecting to dashboard...', 'success');
                // window.location.href = '/dashboard'; // Uncomment for actual redirect
            }, 1000);
            
        } catch (error) {
            this.showToast(error.message || 'Login failed', 'error');
        } finally {
            this.setLoading('login-btn', false);
        }
    }

    async handleOTPVerification() {
        const enteredOTP = Array.from(document.querySelectorAll('.otp-digit'))
            .map(input => input.value)
            .join('');

        if (enteredOTP.length !== 6) {
            this.showToast('Please enter the complete 6-digit code', 'error');
            return;
        }

        if (!this.otpId) {
            this.showToast('OTP session expired. Please sign up again.', 'error');
            this.showForm('signup');
            return;
        }

        this.setLoading('verify-otp-btn', true);
        
        try {
            // Call OTP verification API
            const response = await fetch('/api/verify-otp', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    otpId: this.otpId,
                    otp: enteredOTP
                })
            });
            
            const result = await response.json();
            
            if (!response.ok) {
                throw new Error(result.error || 'Verification failed');
            }
            
            // Store token and user data
            localStorage.setItem('authToken', result.token);
            localStorage.setItem('userData', JSON.stringify(result.user));
            
            // Clear OTP ID
            this.otpId = null;
            
            // Show success form
            this.showForm('success');
            this.showToast('Account verified successfully!', 'success');
            
        } catch (error) {
            this.showToast(error.message || 'Verification failed. Please try again.', 'error');
            this.clearOTPInputs();
        } finally {
            this.setLoading('verify-otp-btn', false);
        }
    }

    // OTP Input Handling
    handleOTPInput(e, currentIndex) {
        const input = e.target;
        const value = input.value;
        
        // Only allow digits
        if (!/^\d*$/.test(value)) {
            input.value = '';
            return;
        }
        
        // Move to next input if current is filled
        if (value.length === 1 && currentIndex < 5) {
            const nextInput = document.querySelector(`[data-index="${currentIndex + 1}"]`);
            nextInput.focus();
        }
        
        // Auto-submit when all fields are filled
        const allInputs = document.querySelectorAll('.otp-digit');
        const allFilled = Array.from(allInputs).every(input => input.value.length === 1);
        
        if (allFilled) {
            setTimeout(() => {
                document.getElementById('otpForm').dispatchEvent(new Event('submit'));
            }, 100);
        }
    }

    handleOTPKeydown(e, currentIndex) {
        const input = e.target;
        
        // Handle backspace
        if (e.key === 'Backspace' && input.value === '' && currentIndex > 0) {
            const prevInput = document.querySelector(`[data-index="${currentIndex - 1}"]`);
            prevInput.focus();
        }
        
        // Handle arrow keys
        if (e.key === 'ArrowLeft' && currentIndex > 0) {
            const prevInput = document.querySelector(`[data-index="${currentIndex - 1}"]`);
            prevInput.focus();
        }
        
        if (e.key === 'ArrowRight' && currentIndex < 5) {
            const nextInput = document.querySelector(`[data-index="${currentIndex + 1}"]`);
            nextInput.focus();
        }
    }

    handleOTPPaste(e) {
        e.preventDefault();
        const pastedData = e.clipboardData.getData('text').replace(/\D/g, '');
        
        if (pastedData.length === 6) {
            const inputs = document.querySelectorAll('.otp-digit');
            inputs.forEach((input, index) => {
                input.value = pastedData[index] || '';
            });
            
            // Focus last input
            inputs[5].focus();
            
            // Auto-submit
            setTimeout(() => {
                document.getElementById('otpForm').dispatchEvent(new Event('submit'));
            }, 100);
        }
    }

    clearOTPInputs() {
        document.querySelectorAll('.otp-digit').forEach(input => {
            input.value = '';
        });
        document.querySelector('[data-index="0"]').focus();
    }

    // Utility Methods
    getFormData(formId) {
        const form = document.getElementById(formId);
        const formData = new FormData(form);
        const data = {};
        
        for (let [key, value] of formData.entries()) {
            data[key] = value;
        }
        
        return data;
    }

    generateOTP() {
        return Math.floor(100000 + Math.random() * 900000).toString();
    }

    setLoading(buttonId, isLoading) {
        const button = document.getElementById(buttonId);
        const spinner = button.querySelector('.spinner');
        
        if (isLoading) {
            button.classList.add('loading');
            button.disabled = true;
            spinner.classList.add('show');
        } else {
            button.classList.remove('loading');
            button.disabled = false;
            spinner.classList.remove('show');
        }
    }

    async simulateAPICall(delay) {
        return new Promise((resolve, reject) => {
            setTimeout(() => {
                // Simulate 5% failure rate
                if (Math.random() < 0.05) {
                    reject(new Error('API Error'));
                } else {
                    resolve();
                }
            }, delay);
        });
    }

    async resendOTP() {
        if (this.resendTimer) {
            this.showToast('Please wait before requesting another code', 'warning');
            return;
        }
        
        if (!this.userData || !this.userData.email) {
            this.showToast('No email found. Please sign up again.', 'error');
            this.showForm('signup');
            return;
        }
        
        try {
            // Call resend OTP API
            const response = await fetch('/api/resend-otp', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: this.userData.email
                })
            });
            
            const result = await response.json();
            
            if (!response.ok) {
                throw new Error(result.error || 'Failed to resend OTP');
            }
            
            // Update OTP ID
            this.otpId = result.otpId;
            
            // Clear OTP inputs
            this.clearOTPInputs();
            
            // Start countdown
            this.startResendCountdown();
            
            this.showToast('New verification code sent', 'success');
            
        } catch (error) {
            this.showToast(error.message || 'Failed to resend OTP', 'error');
        }
    }

    startResendCountdown() {
        const countdownElement = document.getElementById('countdown');
        const resendLink = document.getElementById('resend-otp');
        
        let timeLeft = 60; // 60 seconds
        resendLink.style.pointerEvents = 'none';
        resendLink.style.opacity = '0.5';
        
        this.resendTimer = setInterval(() => {
            countdownElement.textContent = `Resend available in ${timeLeft}s`;
            timeLeft--;
            
            if (timeLeft < 0) {
                clearInterval(this.resendTimer);
                this.resendTimer = null;
                countdownElement.textContent = '';
                resendLink.style.pointerEvents = 'auto';
                resendLink.style.opacity = '1';
            }
        }, 1000);
    }

    togglePassword(toggleElement) {
        const input = toggleElement.previousElementSibling;
        const isPassword = input.type === 'password';
        
        input.type = isPassword ? 'text' : 'password';
        toggleElement.classList.toggle('fa-eye');
        toggleElement.classList.toggle('fa-eye-slash');
    }

    showToast(message, type = 'success') {
        const toastContainer = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icon = type === 'success' ? 'fa-check-circle' : 
                    type === 'error' ? 'fa-exclamation-circle' : 
                    'fa-exclamation-triangle';
        
        toast.innerHTML = `
            <i class="fas ${icon}"></i>
            <span class="toast-message">${message}</span>
            <button class="toast-close">&times;</button>
        `;
        
        toastContainer.appendChild(toast);
        
        // Show toast
        setTimeout(() => toast.classList.add('show'), 100);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 5000);
        
        // Close button
        toast.querySelector('.toast-close').addEventListener('click', () => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        });
    }
}

// Initialize the authentication system when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new AuthSystem();
});

// Additional utility functions for enhanced UX
document.addEventListener('DOMContentLoaded', () => {
    // Add smooth scrolling for better UX
    document.documentElement.style.scrollBehavior = 'smooth';
    
    // Add keyboard navigation support
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            // Close any open modals or reset forms
            const activeForm = document.querySelector('.form-wrapper:not(.hidden)');
            if (activeForm && activeForm.id !== 'signup-form') {
                document.getElementById('show-signup').click();
            }
        }
    });
    
    // Add form auto-save functionality (localStorage)
    const forms = ['signupForm', 'loginForm'];
    forms.forEach(formId => {
        const form = document.getElementById(formId);
        if (form) {
            // Load saved data
            const savedData = localStorage.getItem(formId);
            if (savedData) {
                const data = JSON.parse(savedData);
                Object.keys(data).forEach(key => {
                    const input = form.querySelector(`[name="${key}"]`);
                    if (input) {
                        input.value = data[key];
                        // Trigger validation
                        input.dispatchEvent(new Event('input'));
                    }
                });
            }
            
            // Save data on input
            form.addEventListener('input', (e) => {
                if (e.target.tagName === 'INPUT') {
                    const formData = new FormData(form);
                    const data = {};
                    for (let [key, value] of formData.entries()) {
                        data[key] = value;
                    }
                    localStorage.setItem(formId, JSON.stringify(data));
                }
            });
        }
    });
});