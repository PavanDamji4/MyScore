(() => {
  'use strict';

  const userId = localStorage.getItem('userId');
  const userEmail = localStorage.getItem('userEmail');

  if (!userId || !userEmail) {
    window.location.href = 'login.html';
    return;
  }

  const emailEl = document.getElementById('userEmail');
  if (emailEl) {
    emailEl.textContent = userEmail;
  }

  document.getElementById('logoutBtn')?.addEventListener('click', () => {
    ['userId', 'userEmail', 'userName', 'token'].forEach((k) => localStorage.removeItem(k));
    if (typeof auth !== 'undefined') {
      auth.signOut().finally(() => {
        window.location.href = 'login.html';
      });
    } else {
      window.location.href = 'login.html';
    }
  });

  document.querySelectorAll('[data-program]').forEach((el) => {
    el.addEventListener('click', () => {
      localStorage.setItem('lastProgram', el.dataset.program);
    });
  });

  const grid = document.getElementById('semesterGrid');
  if (!grid) return;

  const program = localStorage.getItem('lastProgram');
  if (!['msbte-diploma', 'mitvpu-btech-it-le'].includes(program)) {
    window.location.href = 'programs.html';
    return;
  }

  const isMit = program === 'mitvpu-btech-it-le';
  const programName = isMit ? 'MIT-VPU (B.Tech IT · Lateral Entry)' : 'MSBTE Diploma';
  const programShort = isMit ? 'MIT-VPU' : 'MSBTE Diploma';

  document.title = `${programShort} Semesters - MyScore`;
  document.getElementById('programTitle').textContent = programName;
  document.getElementById('programSubtitle').textContent = isMit
    ? 'Select a semester to calculate your SGPA, CGPA, and target marks'
    : 'Choose a semester to calculate your MSBTE percentage';
  document.getElementById('crumbProgram').textContent = programShort;

  const summaryCard = document.getElementById('programSummaryCard');
  if (summaryCard) {
    summaryCard.innerHTML = isMit
      ? `<div>
          <span class="banner-eyebrow">Active Track · Semester 3 Ready</span>
          <h2>B.Tech IT (Lateral Entry) · 23 Credits</h2>
          <p>9 courses across 50/50 theory and 80/20 lab/CIA subjects with live SGPA, CGPA, scholarship (&gt; 8.25), and target planning.</p>
        </div>
        <a href="mitvpu/sem3.html" class="summary-cta">Open Semester 3 Calculator →</a>`
      : `<div>
          <span class="banner-eyebrow">Active Tracks · Semesters 1, 3, 5 &amp; 6 Ready</span>
          <h2>MSBTE Diploma · Four calculators available</h2>
          <p>Choose Semester 1, 3, 5 (20 credits, 850 marks), or Semester 6 (850 marks) to enter marks, save your work, and export a PDF.</p>
        </div>
        <a href="msbte/sem5.html" class="summary-cta">Open Semester 5 Calculator →</a>`;
  }

  const fromSem = isMit ? 3 : 1;
  const toSem = isMit ? 8 : 6;

  for (let sem = fromSem; sem <= toSem; sem++) {
    const active = isMit ? sem === 3 : [1, 3, 5, 6].includes(sem);
    const card = document.createElement(active ? 'a' : 'div');
    card.className = `semester-card ${active ? 'active' : 'disabled'}`;

    if (active) {
      card.href = isMit ? 'mitvpu/sem3.html' : `msbte/sem${sem}.html`;
    } else {
      card.setAttribute('aria-disabled', 'true');
    }

    const detailText = active
      ? isMit
        ? '9 Subjects · 23 Credits · CGPA'
        : sem === 1
          ? '7 Subjects · 20 Credits · 850 Marks'
          : sem === 3
            ? '6 Subjects · 20 Credits · 850 Marks'
            : sem === 5
              ? '6 Subjects (incl. Elective) · 20 Credits · 850 Marks'
              : '7 Subjects · 850 Marks · %'
      : 'Not available yet';

    card.innerHTML = `
      <div class="semester-number">${sem}</div>
      <div class="semester-title">Semester ${sem}</div>
      <p class="semester-meta">${detailText}</p>
      <span class="semester-status ${active ? 'status-active' : 'status-coming-soon'}">
        ${active ? 'Open calculator →' : 'Unavailable'}
      </span>
    `;
    grid.appendChild(card);
  }

  const footerInfo = document.getElementById('semesterFooterInfo');
  if (footerInfo) {
    footerInfo.innerHTML = isMit
      ? `<article class="info-card">
          <h3>Live SGPA &amp; CGPA</h3>
          <p>Since Semester 3 is the first semester for Lateral Entry students, your Semester 3 SGPA equals your CGPA.</p>
        </article>
        <article class="info-card">
          <h3>Scholarship &gt; 8.25 Rule</h3>
          <p>Requires strictly above 8.25 CGPA — at least 190 credit-points out of 230 in Semester 3.</p>
        </article>
        <article class="info-card">
          <h3>University Rules &amp; PDF</h3>
          <p>Includes a dedicated Rules &amp; Marking Scheme tab, Sem 4 SGPA planner, and instant PDF export.</p>
        </article>`
      : `<article class="info-card">
          <h3>MSBTE Weightage</h3>
          <p>Semesters 1, 3 &amp; 5 follow the MSBTE K Scheme: FA-TH, SA-TH, FA-PR, SA-PR and SLA weightages.</p>
        </article>
        <article class="info-card">
          <h3>Auto-Save &amp; Print</h3>
          <p>Your entered marks sync automatically to your account and support clean print layout.</p>
        </article>
        <article class="info-card">
          <h3>PDF Marksheet</h3>
          <p>Export a formatted A4 PDF summary for the selected semester, with your name and course marks.</p>
        </article>`;
  }
})();
