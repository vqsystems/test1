(function(){
  const container = document.getElementById('otpInputs');
  const statusEl = document.getElementById('status');
  const resendBtn = document.getElementById('resendBtn');
  const countdownEl = document.getElementById('countdown');

  const email = container.dataset.email;
  const purpose = container.dataset.purpose;
  const inputs = Array.from(container.querySelectorAll('input'));

  let cooldown = 30;
  let timer = null;

  function startCooldown(seconds){
    cooldown = seconds;
    resendBtn.disabled = true;
    countdownEl.textContent = `Resend available in ${cooldown}s`;
    if (timer) clearInterval(timer);
    timer = setInterval(() => {
      cooldown -= 1;
      if (cooldown <= 0) {
        clearInterval(timer);
        countdownEl.textContent = '';
        resendBtn.disabled = false;
      } else {
        countdownEl.textContent = `Resend available in ${cooldown}s`;
      }
    }, 1000);
  }

  function focusNext(idx){
    if (idx + 1 < inputs.length) inputs[idx + 1].focus();
  }

  function focusPrev(idx){
    if (idx - 1 >= 0) inputs[idx - 1].focus();
  }

  function getCode(){
    return inputs.map(i => (i.value || '').trim()).join('');
  }

  async function verifyIfComplete(){
    const code = getCode();
    if (code.length !== 6) return;
    statusEl.textContent = 'Verifying…';
    try {
      const res = await fetch('/api/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, purpose, code })
      });
      const data = await res.json();
      if (data.ok) {
        statusEl.textContent = 'Verified! Redirecting…';
        window.location.href = data.redirect || '/home';
      } else {
        statusEl.textContent = data.error || 'Verification failed.';
        // select all inputs to allow retype
        inputs.forEach(i => i.select());
      }
    } catch {
      statusEl.textContent = 'Network error. Try again.';
    }
  }

  inputs.forEach((input, idx) => {
    input.addEventListener('input', (e) => {
      const v = input.value.replace(/\D/g, '').slice(0,1);
      input.value = v;
      if (v) focusNext(idx);
      verifyIfComplete();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !input.value) {
        focusPrev(idx);
      }
      if (e.key === 'ArrowLeft') focusPrev(idx);
      if (e.key === 'ArrowRight') focusNext(idx);
    });
    input.addEventListener('paste', (e) => {
      const text = (e.clipboardData || window.clipboardData).getData('text');
      if (text && /\d{6}/.test(text)) {
        e.preventDefault();
        const digits = text.replace(/\D/g, '').slice(0,6).split('');
        inputs.forEach((i, j) => { i.value = digits[j] || ''; });
        inputs[5].focus();
        verifyIfComplete();
      }
    });
  });

  resendBtn.addEventListener('click', async () => {
    resendBtn.disabled = true;
    statusEl.textContent = 'Sending new code…';
    try {
      const res = await fetch('/api/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, purpose })
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        statusEl.textContent = 'New code sent.';
        startCooldown(30);
        inputs.forEach(i => i.value = '');
        inputs[0].focus();
      } else {
        const wait = Math.ceil((data.retryAfterMs || 0)/1000);
        statusEl.textContent = data.error || 'Unable to resend.';
        if (wait > 0) startCooldown(wait);
        else resendBtn.disabled = false;
      }
    } catch {
      statusEl.textContent = 'Network error.';
      resendBtn.disabled = false;
    }
  });

  // initial focus and cooldown based on default value
  inputs[0].focus();
  startCooldown(30);
})();
