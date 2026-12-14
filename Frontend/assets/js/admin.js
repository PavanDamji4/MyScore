(() => {
  'use strict';

  const isAdmin = localStorage.getItem('isAdmin');
  let adminToken = localStorage.getItem('adminToken');
  const adminEmail = localStorage.getItem('adminEmail');

  if (!isAdmin || !adminToken) {
    window.location.href = 'admin-login.html';
    return;
  }

  const adminEmailLabel = document.getElementById('adminEmailLabel');
  if (adminEmailLabel && adminEmail) {
    adminEmailLabel.textContent = adminEmail;
  }

  const totalUsersEl = document.getElementById('totalUsers');
  const activeTodayEl = document.getElementById('activeToday');
  const active7DaysMetaEl = document.getElementById('active7DaysMeta');
  const neverLoggedInMetaEl = document.getElementById('neverLoggedInMeta');
  const newThisMonthEl = document.getElementById('newThisMonth');
  const newThisWeekEl = document.getElementById('newThisWeek');
  const totalCalculationsEl = document.getElementById('totalCalculations');
  const programSplitMetaEl = document.getElementById('programSplitMeta');
  const lastUpdatedLabel = document.getElementById('lastUpdatedLabel');
  const adminNotice = document.getElementById('adminNotice');

  const usersTableBody = document.getElementById('usersTableBody');
  const usersTable = document.getElementById('usersTable');
  const loadingState = document.getElementById('loadingState');
  const tableCountLabel = document.getElementById('tableCountLabel');

  const searchInput = document.getElementById('userSearchInput');
  const behaviorFilter = document.getElementById('behaviorFilter');
  const sortSelect = document.getElementById('sortSelect');
  const refreshBtn = document.getElementById('refreshBtn');
  const exportCsvBtn = document.getElementById('exportCsvBtn');
  const logoutBtn = document.getElementById('logoutBtn');

  let allUsers = [];
  let userGrowthChart = null;
  let semesterUsageChart = null;

  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
    );

  function showNotice(msg) {
    if (!adminNotice) return;
    if (!msg) {
      adminNotice.style.display = 'none';
      return;
    }
    adminNotice.textContent = msg;
    adminNotice.style.display = 'block';
  }

  async function getFreshAdminToken() {
    if (typeof auth !== 'undefined') {
      const user = await new Promise((resolve) => {
        let unsub = () => {};
        unsub = auth.onAuthStateChanged((u) => {
          unsub();
          resolve(u);
        });
      });
      if (user) {
        adminToken = await user.getIdToken(true);
        localStorage.setItem('adminToken', adminToken);
        return adminToken;
      }
    }
    return adminToken;
  }

  function handleUnauthorized(status) {
    if (status === 401 || status === 403) {
      ['isAdmin', 'adminToken', 'adminId', 'adminEmail'].forEach((k) => localStorage.removeItem(k));
      window.location.href = 'admin-login.html';
      return true;
    }
    return false;
  }

  function relativeTime(dateValue) {
    if (!dateValue) return 'Never';
    const ts = new Date(dateValue).getTime();
    if (Number.isNaN(ts)) return 'Unknown';
    const diffMs = Date.now() - ts;
    const mins = Math.floor(diffMs / 60000);
    if (mins < 2) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days === 1) return 'Yesterday';
    if (days < 30) return `${days}d ago`;
    const months = Math.floor(days / 30);
    return `${months}mo ago`;
  }

  function formatDateTime(dateValue) {
    if (!dateValue) return '—';
    const d = new Date(dateValue);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function formatDateOnly(dateValue) {
    if (!dateValue) return 'N/A';
    const d = new Date(dateValue);
    if (Number.isNaN(d.getTime())) return 'N/A';
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  function loginStatusBadge(lastLogin) {
    if (!lastLogin) return '<span class="status-badge status-never">Never</span>';
    const diffHours = (Date.now() - new Date(lastLogin).getTime()) / (1000 * 60 * 60);
    if (diffHours <= 24) return '<span class="status-badge status-today">Active today</span>';
    if (diffHours <= 24 * 7) return `<span class="status-badge status-week">${relativeTime(lastLogin)}</span>`;
    return `<span class="status-badge status-idle">${relativeTime(lastLogin)}</span>`;
  }

  function filterAndSortUsers() {
    const query = (searchInput?.value || '').trim().toLowerCase();
    const filter = behaviorFilter?.value || 'all';
    const sortBy = sortSelect?.value || 'lastLogin_desc';

    const now = Date.now();
    const ms24h = 24 * 60 * 60 * 1000;
    const ms7d = 7 * ms24h;

    const filtered = allUsers.filter((u) => {
      if (query) {
        const hay = `${u.name || ''} ${u.email || ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }

      const lastTs = u.lastLogin ? new Date(u.lastLogin).getTime() : null;
      switch (filter) {
        case 'active_24h':
          return lastTs !== null && now - lastTs <= ms24h;
        case 'active_7d':
          return lastTs !== null && now - lastTs <= ms7d;
        case 'inactive_7d':
          return lastTs !== null && now - lastTs > ms7d;
        case 'never_login':
          return lastTs === null;
        case 'has_saved':
          return (u.savedCount || 0) > 0;
        case 'no_saved':
          return (u.savedCount || 0) === 0;
        default:
          return true;
      }
    });

    const ts = (d, fallback) => (d ? new Date(d).getTime() : fallback);

    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'lastLogin_asc':
          return ts(a.lastLogin, Infinity) - ts(b.lastLogin, Infinity);
        case 'createdAt_desc':
          return ts(b.createdAt, -Infinity) - ts(a.createdAt, -Infinity);
        case 'createdAt_asc':
          return ts(a.createdAt, Infinity) - ts(b.createdAt, Infinity);
        case 'activity_desc':
          if ((b.savedCount || 0) !== (a.savedCount || 0)) {
            return (b.savedCount || 0) - (a.savedCount || 0);
          }
          return ts(b.lastLogin, -Infinity) - ts(a.lastLogin, -Infinity);
        case 'name_asc':
          return (a.name || a.email || '').localeCompare(b.name || b.email || '');
        case 'name_desc':
          return (b.name || b.email || '').localeCompare(a.name || a.email || '');
        case 'email_asc':
          return (a.email || '').localeCompare(b.email || '');
        case 'lastLogin_desc':
        default: {
          const diff = ts(b.lastLogin, -Infinity) - ts(a.lastLogin, -Infinity);
          if (diff !== 0) return diff;
          return ts(b.createdAt, -Infinity) - ts(a.createdAt, -Infinity);
        }
      }
    });

    return filtered;
  }

  function renderUsersTable() {
    const rows = filterAndSortUsers();
    loadingState.style.display = 'none';
    usersTable.style.display = 'table';

    tableCountLabel.textContent = `Showing ${rows.length} of ${allUsers.length} users`;
    usersTableBody.innerHTML = '';

    if (rows.length === 0) {
      usersTableBody.innerHTML =
        '<tr><td colspan="5" class="empty-table-cell">No users match the current filter or search.</td></tr>';
      return;
    }

    rows.forEach((user, index) => {
      const tr = document.createElement('tr');
      const displayName = user.name ? esc(user.name) : '<span class="muted-italic">No name</span>';
      const signupText = formatDateOnly(user.createdAt);
      const signupRel = user.createdAt ? relativeTime(user.createdAt) : '';
      const lastLoginExact = user.lastLogin ? formatDateTime(user.lastLogin) : 'Never signed in';

      const programBadges =
        user.programs && user.programs.length
          ? user.programs.map((p) => `<span class="prog-tag">${esc(p)}</span>`).join(' ')
          : '<span class="muted-italic">No saves yet</span>';

      tr.innerHTML = `
        <td class="num-col">${index + 1}</td>
        <td>
          <div class="user-primary">${displayName}</div>
          <div class="user-email">${esc(user.email)}</div>
        </td>
        <td class="date-text">
          <div>${signupText}</div>
          ${signupRel ? `<small class="sub-time">${signupRel}</small>` : ''}
        </td>
        <td class="date-text">
          <div class="login-cell">
            ${loginStatusBadge(user.lastLogin)}
            <small class="sub-time">${lastLoginExact}</small>
          </div>
        </td>
        <td>
          <div class="activity-cell">
            ${programBadges}
            ${user.savedCount ? `<small class="sub-time">${user.savedCount} saved record${user.savedCount > 1 ? 's' : ''}</small>` : ''}
          </div>
        </td>
      `;
      usersTableBody.appendChild(tr);
    });
  }

  function updateHeaderSortIndicators() {
    const val = sortSelect.value;
    document.querySelectorAll('th.sortable').forEach((th) => {
      const col = th.dataset.sortCol;
      th.classList.remove('active-sort');
      const baseLabel = {
        name: 'User',
        createdAt: 'Signup Date',
        lastLogin: 'Last Login',
        activity: 'Saved Activity'
      }[col];
      if (val.startsWith(col)) {
        th.classList.add('active-sort');
        th.textContent = `${baseLabel} ${val.endsWith('_asc') ? '↑' : '↓'}`;
      } else {
        th.textContent = baseLabel;
      }
    });
  }

  async function fetchStats() {
    const token = await getFreshAdminToken();
    const response = await fetch(`${API_BASE_URL}/admin/stats`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (handleUnauthorized(response.status)) return null;
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.success) throw new Error(data.message || 'Failed to load stats');

    const s = data.stats;
    totalUsersEl.textContent = s.totalUsers ?? 0;
    activeTodayEl.textContent = s.activeToday ?? 0;
    active7DaysMetaEl.textContent = `${s.activeLast7Days ?? 0} active in last 7 days`;
    neverLoggedInMetaEl.textContent = `${s.neverLoggedIn ?? 0} never logged in`;
    newThisWeekEl.textContent = s.newThisWeek ?? 0;
    newThisMonthEl.textContent = s.newThisMonth ?? 0;
    totalCalculationsEl.textContent = s.totalCalculations ?? 0;

    const mit = s.programUsage?.mitvpuSem3 ?? 0;
    const msb = s.programUsage?.msbteSem6 ?? 0;
    programSplitMetaEl.textContent = `MIT-VPU: ${mit} · MSBTE: ${msb}`;

    return s;
  }

  async function fetchUsers() {
    const token = await getFreshAdminToken();
    const sort = encodeURIComponent(sortSelect?.value || 'lastLogin_desc');
    const response = await fetch(`${API_BASE_URL}/admin/users?sort=${sort}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (handleUnauthorized(response.status)) return;
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.success) throw new Error(data.message || 'Failed to load users');

    allUsers = data.users || [];
    renderUsersTable();
  }

  function createUserGrowthChart(monthlySignups) {
    const ctx = document.getElementById('userGrowthChart').getContext('2d');
    const labels = (monthlySignups || []).map((m) => m.label);
    const counts = (monthlySignups || []).map((m) => m.count);

    if (userGrowthChart) userGrowthChart.destroy();

    userGrowthChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'New Signups',
            data: counts,
            borderColor: '#2563eb',
            backgroundColor: 'rgba(37, 99, 235, 0.12)',
            pointBackgroundColor: '#2563eb',
            pointRadius: 4,
            tension: 0.35,
            fill: true
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0 }
          }
        }
      }
    });
  }

  function createProgramUsageChart(programUsage) {
    const ctx = document.getElementById('semesterUsageChart').getContext('2d');
    const mit = programUsage?.mitvpuSem3 || 0;
    const msb = programUsage?.msbteSem6 || 0;
    const other = programUsage?.other || 0;
    const hasData = mit + msb + other > 0;

    if (semesterUsageChart) semesterUsageChart.destroy();

    semesterUsageChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: hasData ? ['MIT-VPU Sem 3', 'MSBTE Sem 6', 'Other'] : ['No saves yet'],
        datasets: [
          {
            data: hasData ? [mit, msb, other] : [1],
            backgroundColor: hasData ? ['#2563eb', '#10b981', '#94a3b8'] : ['#e2e8f0'],
            borderWidth: 0
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' }
        }
      }
    });
  }

  async function loadDashboard() {
    showNotice('');
    loadingState.style.display = 'block';
    usersTable.style.display = 'none';

    try {
      const [stats] = await Promise.all([fetchStats(), fetchUsers()]);
      if (stats) {
        createUserGrowthChart(stats.monthlySignups);
        createProgramUsageChart(stats.programUsage);
      }
      lastUpdatedLabel.textContent = `Updated ${new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit'
      })}`;
    } catch (error) {
      console.error('Admin dashboard error:', error);
      loadingState.style.display = 'none';
      showNotice(error.message || 'Unable to load admin dashboard data.');
    }
  }

  // Event listeners for sorting, filtering & searching
  searchInput?.addEventListener('input', renderUsersTable);

  behaviorFilter?.addEventListener('change', () => {
    document.querySelectorAll('.filter-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.filter === behaviorFilter.value);
    });
    renderUsersTable();
  });

  document.querySelectorAll('.filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      behaviorFilter.value = chip.dataset.filter;
      document.querySelectorAll('.filter-chip').forEach((c) => c.classList.toggle('active', c === chip));
      renderUsersTable();
    });
  });

  sortSelect?.addEventListener('change', () => {
    updateHeaderSortIndicators();
    renderUsersTable();
  });

  document.querySelectorAll('th.sortable').forEach((th) => {
    th.addEventListener('click', () => {
      const col = th.dataset.sortCol;
      const cur = sortSelect.value;
      if (col === 'lastLogin') {
        sortSelect.value = cur === 'lastLogin_desc' ? 'lastLogin_asc' : 'lastLogin_desc';
      } else if (col === 'createdAt') {
        sortSelect.value = cur === 'createdAt_desc' ? 'createdAt_asc' : 'createdAt_desc';
      } else if (col === 'name') {
        sortSelect.value = cur === 'name_asc' ? 'name_desc' : 'name_asc';
      } else if (col === 'activity') {
        sortSelect.value = 'activity_desc';
      }
      updateHeaderSortIndicators();
      renderUsersTable();
    });
  });

  exportCsvBtn?.addEventListener('click', () => {
    const rows = filterAndSortUsers();
    if (!rows.length) return;
    const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['Name', 'Email', 'Signup Date', 'Last Login', 'Saved Count', 'Programs'];
    const lines = [
      header.join(','),
      ...rows.map((u) =>
        [
          csvEscape(u.name || ''),
          csvEscape(u.email || ''),
          csvEscape(u.createdAt ? new Date(u.createdAt).toISOString() : ''),
          csvEscape(u.lastLogin ? new Date(u.lastLogin).toISOString() : 'Never'),
          u.savedCount || 0,
          csvEscape((u.programs || []).join('; '))
        ].join(',')
      )
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MyScore_Users_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  });

  refreshBtn?.addEventListener('click', loadDashboard);

  logoutBtn?.addEventListener('click', () => {
    ['isAdmin', 'adminToken', 'adminId', 'adminEmail'].forEach((k) => localStorage.removeItem(k));
    if (typeof auth !== 'undefined') {
      auth.signOut().finally(() => {
        window.location.href = 'admin-login.html';
      });
    } else {
      window.location.href = 'admin-login.html';
    }
  });

  updateHeaderSortIndicators();
  loadDashboard();
})();
