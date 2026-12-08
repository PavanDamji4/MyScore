(() => {
  const userId = localStorage.getItem('userId');
  const form = document.getElementById('profileForm');
  const nameInput = document.getElementById('profileName');
  const emailInput = document.getElementById('profileEmail');
  const message = document.getElementById('profileMessage');
  const saveButton = document.getElementById('saveProfileBtn');

  if (!userId || !localStorage.getItem('userEmail')) {
    window.location.replace('login.html');
    return;
  }

  function showMessage(text, type = 'error') {
    message.hidden = false;
    message.textContent = text;
    message.className = `alert alert-${type}`;
  }

  async function getToken() {
    const user = await new Promise((resolve) => {
      let unsubscribe = () => {};
      unsubscribe = auth.onAuthStateChanged((currentUser) => {
        unsubscribe();
        resolve(currentUser);
      });
    });
    if (!user) throw new Error('Your session expired. Please sign in again.');
    const token = await user.getIdToken(true);
    localStorage.setItem('token', token);
    return token;
  }

  async function loadProfile() {
    emailInput.value = localStorage.getItem('userEmail') || '';
    nameInput.value = localStorage.getItem('userName') || '';
    try {
      const token = await getToken();
      const response = await fetch(`${API_BASE_URL}/auth/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not load your profile.');
      nameInput.value = data.profile.name || nameInput.value;
      emailInput.value = data.profile.email || emailInput.value;
      localStorage.setItem('userName', nameInput.value);
    } catch (error) {
      showMessage(error.message);
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = nameInput.value.trim();
    if (name.length < 2 || name.length > 80) {
      showMessage('Enter a name between 2 and 80 characters.');
      return;
    }

    saveButton.disabled = true;
    saveButton.textContent = 'Saving…';
    try {
      const token = await getToken();
      const response = await fetch(`${API_BASE_URL}/auth/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name })
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not update your name.');
      localStorage.setItem('userName', data.profile.name);
      if (auth.currentUser) {
        await auth.currentUser.updateProfile({ displayName: data.profile.name }).catch(() => {});
      }
      showMessage('Your name has been updated.', 'success');
    } catch (error) {
      showMessage(error.message);
    } finally {
      saveButton.disabled = false;
      saveButton.textContent = 'Save changes';
    }
  });

  document.getElementById('profileLogout').addEventListener('click', async () => {
    ['userId', 'userEmail', 'userName', 'token'].forEach((key) => localStorage.removeItem(key));
    await auth.signOut();
    window.location.replace('login.html');
  });

  loadProfile();
})();
