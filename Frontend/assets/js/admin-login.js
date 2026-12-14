// Get form elements
const adminLoginForm = document.getElementById('adminLoginForm');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const loginBtn = document.getElementById('loginBtn');
const alertBox = document.getElementById('alert');

// Show alert function
function showAlert(message, type) {
  alertBox.textContent = message;
  alertBox.className = `alert alert-${type}`;
  alertBox.style.display = 'block';

  setTimeout(() => {
    alertBox.style.display = 'none';
  }, 5000);
}

// Handle form submission
adminLoginForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    showAlert('Please fill in all fields', 'error');
    return;
  }

  loginBtn.disabled = true;
  loginBtn.textContent = 'Signing in...';

  try {
    const response = await fetch(`${API_BASE_URL}/auth/admin-login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json().catch(() => ({}));

    if (response.ok && data.success) {
      const userCredential = await auth.signInWithCustomToken(data.adminToken);
      const idToken = await userCredential.user.getIdToken(true);

      localStorage.setItem('adminId', data.adminId);
      localStorage.setItem('adminEmail', email);
      localStorage.setItem('adminToken', idToken);
      localStorage.setItem('isAdmin', 'true');

      showAlert('Admin login successful! Redirecting...', 'success');

      setTimeout(() => {
        window.location.href = 'admin-dashboard.html';
      }, 900);
    } else {
      showAlert(data.message || 'Invalid admin credentials', 'error');
      loginBtn.disabled = false;
      loginBtn.textContent = 'Sign In to Dashboard';
    }
  } catch (error) {
    console.error('Admin login error:', error);
    const message =
      error instanceof TypeError
        ? `Could not reach the backend API (${API_BASE_URL}). Please try again in a moment.`
        : error.message || 'Network error. Please try again.';
    showAlert(message, 'error');
    loginBtn.disabled = false;
    loginBtn.textContent = 'Sign In to Dashboard';
  }
});
