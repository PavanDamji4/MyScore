(() => {
  const button = document.getElementById('googleSignInBtn');
  const alertBox = document.getElementById('alert');
  if (!button || !alertBox) return;

  const showAlert = (message, type = 'error') => {
    alertBox.textContent = message;
    alertBox.className = `alert alert-${type}`;
    alertBox.style.display = 'block';
    alertBox.setAttribute('role', 'status');
  };

  const setBusy = (busy) => {
    button.disabled = busy;
    button.classList.toggle('is-loading', busy);
    if (busy) button.setAttribute('aria-busy', 'true');
    else button.removeAttribute('aria-busy');
  };

  const friendlyErrorMessage = (error) => {
    const messages = {
      'auth/popup-closed-by-user': 'Google sign-in was cancelled.',
      'auth/cancelled-popup-request': 'Google sign-in was cancelled. Please try again.',
      'auth/popup-blocked': 'Pop-up was blocked by your browser. Redirecting to Google sign-in…',
      'auth/unauthorized-domain': `Add "${window.location.hostname}" to Authorized Domains in Firebase Authentication → Settings.`,
      'auth/operation-not-allowed': 'Enable Google under Firebase Console → Authentication → Sign-in method.',
      'auth/account-exists-with-different-credential': 'An account already exists with this email using a different sign-in method.',
      'auth/network-request-failed': 'Network error communicating with Google/Firebase. Check your connection.'
    };
    if (messages[error?.code]) return messages[error.code];
    if (error instanceof TypeError) {
      return `Could not reach the MyScore backend (${API_BASE_URL}). Make sure the backend server is running and CORS allows this origin.`;
    }
    return error?.message || 'Google sign-in failed. Please try again.';
  };

  async function completeGoogleSession(user) {
    const token = await user.getIdToken(true);
    const response = await fetch(`${API_BASE_URL}/auth/google-session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ name: user.displayName || '' })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.success) {
      throw new Error(data.message || `Backend error (${response.status}): could not prepare your account.`);
    }

    localStorage.setItem('userId', data.userId);
    localStorage.setItem('userEmail', data.email);
    localStorage.setItem('userName', data.name || user.displayName || '');
    localStorage.setItem('token', token);
    window.location.assign('programs.html');
  }

  // Handle completion when returning from a mobile / fallback Google redirect flow
  if (typeof auth !== 'undefined') {
    auth.getRedirectResult()
      .then(async (result) => {
        if (result && result.user) {
          setBusy(true);
          await completeGoogleSession(result.user);
        }
      })
      .catch((error) => {
        setBusy(false);
        showAlert(friendlyErrorMessage(error));
      });
  }

  button.addEventListener('click', async () => {
    if (typeof auth === 'undefined' || !firebase?.auth?.GoogleAuthProvider) {
      showAlert('Firebase Auth SDK failed to load. Please refresh and try again.');
      return;
    }

    setBusy(true);
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.addScope('email');
    provider.addScope('profile');
    provider.setCustomParameters({ prompt: 'select_account' });

    try {
      const credential = await auth.signInWithPopup(provider);
      await completeGoogleSession(credential.user);
    } catch (error) {
      if (
        error?.code === 'auth/popup-blocked' ||
        error?.code === 'auth/operation-not-supported-in-this-environment'
      ) {
        showAlert('Redirecting to Google sign-in…', 'success');
        auth.signInWithRedirect(provider);
        return;
      }
      showAlert(friendlyErrorMessage(error));
      setBusy(false);
    }
  });
})();
