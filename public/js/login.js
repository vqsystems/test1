(function(){
  const emailEl = document.getElementById('email');
  const passwordEl = document.getElementById('password');
  const emailHint = document.getElementById('emailHint');
  const passwordHint = document.getElementById('passwordHint');

  function isEmail(v){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

  function update(){
    const email = emailEl.value.trim();
    const pwd = passwordEl.value;
    emailHint.textContent = !email ? 'Enter your email.' : (!isEmail(email) ? 'Invalid email.' : '');
    passwordHint.textContent = pwd ? '' : 'Enter your password.';
  }

  emailEl.addEventListener('input', update);
  passwordEl.addEventListener('input', update);
  update();
})();
