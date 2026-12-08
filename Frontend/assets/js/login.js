// Get form elements
const loginForm = document.getElementById('loginForm');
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
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const email = emailInput.value.trim();
  const password = passwordInput.value;

  // Validation
  if (!email || !password) {
    showAlert('Please fill in all fields', 'error');
    return;
  }

  // Disable button and show loading
  loginBtn.disabled = true;
  loginBtn.textContent = 'Signing in...';

  try {
    // Call backend API
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json().catch(() => ({}));

    if (response.ok && data.success) {
      // Sign in with custom token to establish Firebase session
      const userCredential = await auth.signInWithCustomToken(data.token);

      // Get the real ID token (required for backend API calls)
      const idToken = await userCredential.user.getIdToken();

      // Store user data in localStorage
      localStorage.setItem('userId', data.userId);
      localStorage.setItem('userEmail', data.email);
      localStorage.setItem('userName', data.name || '');
      localStorage.setItem('token', idToken); // Store ID token, NOT custom token

      showAlert('Login successful! Redirecting...', 'success');

      // Redirect to program selection (MSBTE vs MIT-VPU)
      setTimeout(() => {
        window.location.href = 'programs.html';
      }, 1000);
    } else {
      showAlert(data.message || 'Login failed', 'error');
      loginBtn.disabled = false;
      loginBtn.textContent = 'Sign In';
    }

  } catch (error) {
    console.error('Login error:', error);
    const firebaseMessages = {
      'auth/custom-token-mismatch': 'The login token belongs to a different Firebase project. Check that the frontend and backend use the same project.',
      'auth/invalid-custom-token': 'Firebase rejected the login token. Check the backend service-account configuration.',
      'auth/network-request-failed': 'Could not reach Firebase. Check your internet connection and Firebase availability.'
    };
    const message = firebaseMessages[error.code]
      || (error instanceof TypeError
        ? 'Could not reach the backend. Make sure the API is running on port 5000.'
        : error.message || 'Login failed. Please try again.');
    showAlert(message, 'error');
    loginBtn.disabled = false;
    loginBtn.textContent = 'Sign In';
  }
});
