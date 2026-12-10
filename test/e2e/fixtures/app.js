const auth = new WebAuthnPasskey.WebAuthnClient({
  endpoints: {
    registerOptions: (u) => `/api/register/options?username=${encodeURIComponent(u)}`,
    registerVerify: () => '/api/register/verify',
    loginOptions: (u) => `/api/login/options?username=${encodeURIComponent(u)}`,
    loginVerify: () => '/api/login/verify',
  },
});

const status = document.getElementById('status');
const username = document.getElementById('username');

document.getElementById('register').onclick = async () => {
  status.className = '';
  status.textContent = 'Waiting…';
  try {
    await auth.register(username.value, 'Liora Addo');
    status.className = 'success';
    status.textContent = 'Passkey created';
  } catch (e) {
    status.className = 'error';
    status.textContent = e.message;
  }
};

document.getElementById('login').onclick = async () => {
  status.className = '';
  status.textContent = 'Waiting…';
  try {
    const r = await auth.login(username.value);
    status.className = 'success';
    status.textContent = 'Welcome back, ' + r.username;
  } catch (e) {
    status.className = 'error';
    status.textContent = e.message;
  }
};
