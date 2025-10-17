(function(){
  const form = document.getElementById('signupForm');
  const nameEl = document.getElementById('name');
  const emailEl = document.getElementById('email');
  const passwordEl = document.getElementById('password');
  const confirmEl = document.getElementById('confirmPassword');
  const submitBtn = document.getElementById('submitBtn');

  const nameHint = document.getElementById('nameHint');
  const emailHint = document.getElementById('emailHint');
  const passwordHint = document.getElementById('passwordHint');
  const confirmHint = document.getElementById('confirmHint');

  function isEmail(v){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
  function isStrongPassword(v){ return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{8,}$/.test(v); }

  let emailCheckTimeout = null;
  async function checkEmailAvailability(){
    const email = emailEl.value.trim();
    if (!isEmail(email)) { emailHint.textContent = 'Enter a valid email.'; return; }
    try {
      const res = await fetch(`/api/validate/email?email=${encodeURIComponent(email)}`);
      const data = await res.json();
      if (data.ok && data.exists) {
        emailHint.textContent = 'This email is already registered.';
      } else {
        emailHint.textContent = 'Email looks good!';
      }
    } catch { emailHint.textContent = ''; }
  }

  function update(){
    const name = nameEl.value.trim();
    const email = emailEl.value.trim();
    const pwd = passwordEl.value;
    const conf = confirmEl.value;

    nameHint.textContent = name ? '' : 'Enter your full name.';
    if (!email) { emailHint.textContent = 'Enter your email.'; }
    else if (!isEmail(email)) { emailHint.textContent = 'Enter a valid email.'; }

    if (!pwd) passwordHint.textContent = 'Enter a strong password.';
    else if (!isStrongPassword(pwd)) passwordHint.textContent = 'Weak: use upper, lower, number, special, 8+ chars.';
    else passwordHint.textContent = 'Looks strong!';

    if (!conf) confirmHint.textContent = '';
    else if (pwd !== conf) confirmHint.textContent = 'Passwords do not match.';
    else confirmHint.textContent = 'Passwords match.';

    const valid = name && isEmail(email) && isStrongPassword(pwd) && pwd === conf;
    submitBtn.disabled = !valid;
  }

  nameEl.addEventListener('input', update);
  emailEl.addEventListener('input', () => {
    update();
    if (emailCheckTimeout) clearTimeout(emailCheckTimeout);
    emailCheckTimeout = setTimeout(checkEmailAvailability, 400);
  });
  passwordEl.addEventListener('input', update);
  confirmEl.addEventListener('input', update);

  form.addEventListener('submit', (e) => {
    // Allow normal submit; server will handle final validation
  });

  update();
})();
