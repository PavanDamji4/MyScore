(() => {
  'use strict';

  const userId = localStorage.getItem('userId');
  const userEmail = localStorage.getItem('userEmail');
  const userName = localStorage.getItem('userName');

  if (!userId || !userEmail) {
    window.location.href = 'login.html';
    return;
  }

  const emailEl = document.getElementById('userEmail');
  if (emailEl) {
    emailEl.textContent = userName ? `${userName} (${userEmail})` : userEmail;
  }

  const greetingEl = document.getElementById('welcomeGreeting');
  if (greetingEl && userName) {
    greetingEl.textContent = `Welcome back, ${userName} — pick your academic track`;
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
    : 'Choose a semester to calculate your MSBTE K-Scheme percentage';
  document.getElementById('crumbProgram').textContent = programShort;

  const countLabel = document.getElementById('semesterCountLabel');
  if (countLabel) {
    countLabel.textContent = isMit ? '1 of 6 semesters active' : '4 of 6 semesters active';
  }

  const summaryCard = document.getElementById('programSummaryCard');
  if (summaryCard) {
    summaryCard.innerHTML = isMit
      ? `<div>
          <span class="banner-eyebrow">Active Track · Semester 3 Ready</span>
          <h2>B.Tech IT (Lateral Entry) · 23 Credits</h2>
          <p>9 courses across 50/50 theory and 80/20 lab/CIA subjects with live SGPA, CGPA, scholarship (&gt; 8.25), and target planning.</p>
        </div>
        <a href="mitvpu/sem3.html" class="summary-cta">Open Semester 3 →</a>`
      : `<div>
          <span class="banner-eyebrow">Active Tracks · Semesters 1, 3, 5 &amp; 6 Ready</span>
          <h2>MSBTE Diploma · Four Calculators Available</h2>
          <p>Enter marks for Semesters 1, 3, 5, or 6 with custom Save Marks, Load Saved, and instant PDF marksheets.</p>
        </div>
        <a href="msbte/sem5.html" class="summary-cta">Open Semester 5 →</a>`;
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
        ? '9 Courses · 23 Credits · Live CGPA'
        : sem === 1
          ? '7 Courses · 20 Credits · 850 Marks'
          : sem === 3
            ? '6 Courses · 20 Credits · 850 Marks'
            : sem === 5
              ? '6 Courses + Elective · 20 Cr · 850'
              : '7 Courses · 850 Marks · %'
      : 'Curriculum coming soon';

    card.innerHTML = `
      <div class="sem-card-top">
        <span class="semester-badge">${isMit ? 'B.Tech' : 'Diploma'}</span>
        <span class="semester-status ${active ? 'status-active' : 'status-coming-soon'}">
          ${active ? 'Live' : 'Coming Soon'}
        </span>
      </div>
      <div class="semester-number">${String(sem).padStart(2, '0')}</div>
      <div class="semester-title">Semester ${sem}</div>
      <p class="semester-meta">${detailText}</p>
      <span class="sem-card-footer">
        ${active ? 'Open Calculator <span class="cta-arrow" aria-hidden="true">→</span>' : 'Not available yet'}
      </span>
    `;
    grid.appendChild(card);
  }

  const footerInfo = document.getElementById('semesterFooterInfo');
  if (footerInfo) {
    footerInfo.innerHTML = isMit
      ? `<article class="info-card">
          <span class="info-tag">01 · Lateral Entry</span>
          <h3>Live SGPA &amp; CGPA</h3>
          <p>Since Semester 3 is your first semester in Lateral Entry, your Semester 3 SGPA equals your CGPA.</p>
        </article>
        <article class="info-card">
          <span class="info-tag">02 · Scholarship</span>
          <h3>Strict &gt; 8.25 Rule</h3>
          <p>Requires strictly above 8.25 CGPA — at least 190 credit-points out of 230 in Semester 3.</p>
        </article>
        <article class="info-card">
          <span class="info-tag">03 · Custom Save</span>
          <h3>Save &amp; Export PDF</h3>
          <p>Save marks whenever you want, review Rules &amp; Sem 4 Planner tabs, and export a PDF marksheet.</p>
        </article>`
      : `<article class="info-card">
          <span class="info-tag">01 · K-Scheme</span>
          <h3>Official Weightage</h3>
          <p>Semesters 1, 3 &amp; 5 follow the MSBTE K Scheme: FA-TH, SA-TH, FA-PR, SA-PR, and SLA marks.</p>
        </article>
        <article class="info-card">
          <span class="info-tag">02 · Custom Save</span>
          <h3>Save &amp; Load Anytime</h3>
          <p>Click Save Marks whenever you're ready to store your scores, and restore them across devices.</p>
        </article>
        <article class="info-card">
          <span class="info-tag">03 · Mobile + PDF</span>
          <h3>Clean PDF Marksheet</h3>
          <p>Mobile card layout for easy phone entry plus formatted A4 PDF export with your student name.</p>
        </article>`;
  }
})();
