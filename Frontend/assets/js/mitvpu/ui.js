(() => {
  'use strict';

  const { courses, defaults, totalCredits, scholarshipThreshold, sem3ScholarshipMinPoints, unverified } = MITVPU_RULES;
  const E = MITVPU_ENGINE;

  const uid = localStorage.getItem('userId');
  const email = localStorage.getItem('userEmail');
  if (!uid || !email) {
    window.location.href = '../login.html';
    return;
  }

  document.getElementById('studentEmail').textContent = email;
  const studentName = localStorage.getItem('userName') || '';

  async function getFreshToken() {
    const currentUser = await new Promise((resolve) => {
      let unsubscribe = () => {};
      unsubscribe = auth.onAuthStateChanged((user) => {
        unsubscribe();
        resolve(user);
      });
    });
    if (!currentUser) throw new Error('Your session expired. Please sign in again.');
    const token = await currentUser.getIdToken(true);
    localStorage.setItem('token', token);
    return token;
  }

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const load = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };

  function defaultState() {
    return courses.map((c) =>
      c.kind === 'theory'
        ? c.allowScaleSelect
          ? { scale1: 15, scale2: 15, minor1: '', minor2: '', project: '', esa: '' }
          : { minor1: '', minor2: '', project: '', esa: '' }
        : { cia: '', esa: '' }
    );
  }

  const stateStorageKey = `mitvpuSem3_${uid}`;
  const settingsStorageKey = `mitvpuSettings_${uid}`;

  let settings = load(settingsStorageKey, clone(defaults));
  let state = load(stateStorageKey, defaultState());
  // Normalize legacy saved state for courses where Python moved to single /80 or fixed 15/15
  state = courses.map((c, i) => {
    const prev = state[i] || {};
    if (c.kind === 'theory') {
      return c.allowScaleSelect
        ? {
            scale1: Number(prev.scale1 || 15),
            scale2: Number(prev.scale2 || 15),
            minor1: prev.minor1 ?? '',
            minor2: prev.minor2 ?? '',
            project: prev.project ?? '',
            esa: prev.esa ?? ''
          }
        : {
            minor1: prev.minor1 ?? '',
            minor2: prev.minor2 ?? '',
            project: prev.project ?? '',
            esa: prev.esa ?? ''
          };
    }
    // Migrate legacy partitioned Python marks if present
    let ciaVal = prev.cia ?? '';
    if (ciaVal === '' && Array.isArray(prev.parts) && prev.parts.some((v) => v !== '' && v != null)) {
      ciaVal = prev.parts.reduce((sum, v) => sum + (Number(v) || 0), 0);
    }
    return {
      cia: ciaVal,
      esa: prev.esa ?? ''
    };
  });

  let plannerTarget = 8.26;
  let sem4Credits = 23;
  let sem4TargetCgpa = 8.26;
  let sem3ManualOverride = '';

  const $ = (s) => document.querySelector(s);
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
    );
  const n = (v) => (v == null ? '—' : Number(v).toFixed(2).replace(/\.00$/, ''));

  function saveLocal() {
    localStorage.setItem(stateStorageKey, JSON.stringify(state));
    localStorage.setItem(settingsStorageKey, JSON.stringify(settings));
  }

  function liveResults() {
    return courses.map((c, i) => E.calculate(c, state[i] || {}, settings));
  }

  function renderSummary(results) {
    const res = results || liveResults();
    const enteredCourses = res.filter((r) => r.anyEntered).length;
    const sg = E.liveSgpa(res, courses);
    const pts = E.liveCreditPoints(res, courses);
    const hasAnyMarks = enteredCourses > 0;
    const sch = E.scholarshipStatus(hasAnyMarks ? sg : null, pts, totalCredits, scholarshipThreshold);

    $('#evaluatedCount').textContent = `${enteredCourses} / ${courses.length} subjects entered`;
    $('#summaryPoints').textContent = `${n(pts)} / 230`;
    $('#summarySgpa').textContent = sg.toFixed(2);
    $('#summaryCgpa').textContent = sg.toFixed(2);

    const badge = $('#scholarshipBadge');
    const note = $('#scholarshipNote');
    badge.className = 'badge';
    if (!hasAnyMarks) {
      badge.classList.add('badge-pending');
      badge.textContent = 'Enter Marks';
      note.textContent = `Need ≥ ${sem3ScholarshipMinPoints} credit-pts (> 8.25)`;
    } else if (sch.status === 'eligible') {
      badge.classList.add('badge-eligible');
      badge.textContent = 'Eligible';
      note.textContent = `${n(pts)} pts (${sg.toFixed(2)} > 8.25)`;
    } else {
      badge.classList.add('badge-ineligible');
      badge.textContent = 'Below 8.25';
      note.textContent = `${n(pts)} pts · Need ${sch.pointsRemaining} more pts (min ${sem3ScholarshipMinPoints})`;
    }
  }

  function field(label, key, value, max, idx) {
    const attrs = `type="number" inputmode="decimal" min="0" step="0.01" ${
      max != null ? `max="${max}"` : ''
    } data-course="${idx}" data-key="${key}" value="${value ?? ''}" placeholder="0"`;
    return `<label>${esc(label)}${max != null ? ` <span class="out-of">/ ${n(max)}</span>` : ''}<input ${attrs} aria-label="${esc(
      courses[idx].name
    )} ${esc(label)}"></label>`;
  }

  function updateRowOutputs(index, r) {
    const row = document.querySelector(`tr[data-course-row="${index}"]`);
    if (!row) return;
    const c = courses[index];
    const ciaEl = row.querySelector('[data-out="cia"]');
    const totalEl = row.querySelector('[data-out="total"]');
    const gradeEl = row.querySelector('[data-out="grade"]');
    const ptsEl = row.querySelector('[data-out="points"]');
    const warnEl = row.querySelector('[data-out="warnings"]');
    const breakdownEl = row.querySelector('[data-out="breakdown"]');

    if (ciaEl) ciaEl.textContent = n(r.cia);
    if (totalEl) totalEl.textContent = n(r.total);
    if (gradeEl) gradeEl.textContent = r.liveGrade ? r.liveGrade.label : '—';
    if (ptsEl) {
      const crPts = c.credits * (r.liveGrade?.point ?? 0);
      ptsEl.textContent = `${r.liveGrade?.point ?? 0} pt · ${crPts} cr-pts`;
    }
    if (warnEl) {
      warnEl.innerHTML = r.warnings.map((w) => `<small class="warning">${esc(w)}</small>`).join('');
    }
    if (breakdownEl) {
      breakdownEl.innerHTML =
        r.parts
          .map(
            (part, partIndex) =>
              `<li>${esc(part.label || ['Minor 1', 'Minor 2', 'Project'][partIndex])}: ${
                part.value === null
                  ? '0'
                  : `${n(part.value)}/${n(part.max)}${
                      c.kind === 'theory' && partIndex < 2 ? ` × ${n(part.scale)}/40 = ${n(part.scaled)}` : ''
                    }`
              }</li>`
          )
          .join('') +
        `<li>CIA: ${n(r.cia)} / ${r.ciaMax}</li>
         <li>ESA scaled: ${r.esaRaw === null ? '0' : n(r.esaScaled)} / ${c.kind === 'theory' ? 50 : 20}</li>`;
    }
  }

  function renderCourses() {
    const host = $('#courseList');
    const results = liveResults();

    host.innerHTML = `<table class="marksheet">
      <thead>
        <tr>
          <th>Subject</th>
          <th>CIA Marks (Out Off)</th>
          <th class="num">CIA</th>
          <th>ESA (Final Exam)</th>
          <th class="num">Total / 100</th>
          <th>Grade &amp; Cr-Pts</th>
        </tr>
      </thead>
      <tbody>${courses
        .map((course, index) => {
          const input = state[index] || {};
          const r = results[index];

          let ciaFields = '';
          if (course.kind === 'theory') {
            const s1 = course.allowScaleSelect ? Number(input.scale1 ?? 15) : 15;
            const s2 = course.allowScaleSelect ? Number(input.scale2 ?? 15) : 15;
            const projectMax = Math.max(0, E.theoryProjectMax(s1, s2));

            const scaleHeader = course.allowScaleSelect
              ? `<div class="scale-row">
                  <label>Minor 1 scale
                    <select data-course="${index}" data-key="scale1">
                      <option value="15" ${s1 === 15 ? 'selected' : ''}>Scaled to 15</option>
                      <option value="20" ${s1 === 20 ? 'selected' : ''}>Scaled to 20</option>
                    </select>
                  </label>
                  <label>Minor 2 scale
                    <select data-course="${index}" data-key="scale2">
                      <option value="15" ${s2 === 15 ? 'selected' : ''}>Scaled to 15</option>
                      <option value="20" ${s2 === 20 ? 'selected' : ''}>Scaled to 20</option>
                    </select>
                  </label>
                </div>`
              : `<div class="fixed-scale-pill">Minors scaled to <strong>15 + 15</strong> · Project max <strong>20</strong></div>`;

            ciaFields = `
              ${scaleHeader}
              <div class="mark-grid">
                ${field('Minor 1', 'minor1', input.minor1, 40, index)}
                ${field('Minor 2', 'minor2', input.minor2, 40, index)}
                ${field('Project', 'project', input.project, projectMax, index)}
              </div>`;
          } else {
            ciaFields = `<div class="mark-grid single-grid">${field('CIA Marks', 'cia', input.cia, 80, index)}</div>`;
          }

          const maxESA = course.kind === 'theory' ? 100 : 20;
          const crPts = course.credits * (r.liveGrade?.point ?? 0);

          return `<tr data-course-row="${index}">
            <td class="course-cell" data-label="Subject">
              <span class="course-index">${String(index + 1).padStart(2, '0')}</span>
              <div class="course-meta">
                <strong>${esc(course.name)}</strong>
                <div class="course-badges">
                  <span class="tag">${course.code}</span>
                  <span class="tag">${course.type}</span>
                  <span class="tag tag-blue">${course.credits} Cr</span>
                  <span class="tag">${course.kind === 'theory' ? '50/50' : '80/20'}</span>
                </div>
              </div>
            </td>
            <td data-label="CIA Marks">
              <div class="cia-entry">${ciaFields}</div>
              <div data-out="warnings">${r.warnings.map((w) => `<small class="warning">${esc(w)}</small>`).join('')}</div>
            </td>
            <td class="num output-cell" data-label="CIA">
              <strong data-out="cia">${n(r.cia)}</strong>
              <span>/ ${r.ciaMax}</span>
            </td>
            <td data-label="ESA">
              <div class="esa-entry">
                ${field(course.kind === 'theory' ? 'Final Exam' : 'ESA Marks', 'esa', input.esa, maxESA, index)}
                <small class="scale-note">${
                  course.kind === 'theory' ? 'Out of 100 → ÷ 2 (50)' : 'Direct out of 20'
                }</small>
              </div>
            </td>
            <td class="num output-cell" data-label="Total">
              <strong data-out="total">${n(r.total)}</strong>
              <span>/ 100</span>
            </td>
            <td class="grade-cell" data-label="Grade">
              <strong data-out="grade">${r.liveGrade ? esc(r.liveGrade.label) : '—'}</strong>
              <span data-out="points">${r.liveGrade?.point ?? 0} pt · ${crPts} cr-pts</span>
              <details>
                <summary>Breakdown</summary>
                <ul data-out="breakdown">
                  ${r.parts
                    .map(
                      (part, partIndex) =>
                        `<li>${esc(part.label || ['Minor 1', 'Minor 2', 'Project'][partIndex])}: ${
                          part.value === null
                            ? '0'
                            : `${n(part.value)}/${n(part.max)}${
                                course.kind === 'theory' && partIndex < 2 ? ` × ${n(part.scale)}/40 = ${n(part.scaled)}` : ''
                              }`
                        }</li>`
                    )
                    .join('')}
                  <li>CIA: ${n(r.cia)} / ${r.ciaMax}</li>
                  <li>ESA scaled: ${r.esaRaw === null ? '0' : n(r.esaScaled)} / ${course.kind === 'theory' ? 50 : 20}</li>
                </ul>
              </details>
            </td>
          </tr>`;
        })
        .join('')}</tbody>
    </table>`;

    renderSummary(results);
  }

  function renderPlanOutputHtml() {
    const planResult = E.plan(courses, state, settings, Number(plannerTarget || 8.26));
    return planResult.possible
      ? `<div class="plan-banner plan-ok">
          <strong>Achievable!</strong> Target ${Number(plannerTarget).toFixed(2)} can be reached with <strong>${planResult.points} credit-points</strong> (SGPA ${planResult.projectedSgpa.toFixed(2)}; max possible from current CIA: ${planResult.best.toFixed(2)}).
        </div>
        <div class="table-scroll">
          <table class="compact-table">
            <thead><tr><th>Course</th><th class="num">Cr</th><th>Target Grade</th><th class="num">Final / ESA Needed</th></tr></thead>
            <tbody>
              ${planResult.choices
                .map(
                  (ch) => `<tr>
                    <td>${esc(ch.course.name)}</td>
                    <td class="num">${ch.course.credits}</td>
                    <td><strong>${esc(ch.grade.label)}</strong> (${ch.grade.point} pt)</td>
                    <td class="num">${ch.secured ? '<span class="pill pill-secured">Secured</span>' : `${n(ch.required)} / ${n(ch.max)}`}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>`
      : `<div class="plan-banner plan-warn">
          <strong>Not reachable</strong> with currently entered CIA marks. Maximum achievable SGPA from entered CIA is <strong>${planResult.best.toFixed(2)}</strong>.
        </div>`;
  }

  function renderSem4OutputHtml(activeSem3Sgpa) {
    const reqSem4 = E.requiredSGPA4(activeSem3Sgpa, 23, Number(sem4Credits || 23), Number(sem4TargetCgpa || 8.26));
    return `<div class="sem4-result ${reqSem4 > 10 ? 'plan-warn' : 'plan-ok'}">
      <span>Required Sem 4 SGPA</span>
      <strong>${
        reqSem4 <= 0
          ? 'Already secured (≤ 0)'
          : reqSem4 > 10
          ? `${reqSem4.toFixed(2)} (Not achievable — > 10.00)`
          : reqSem4.toFixed(2)
      }</strong>
      <small>${
        reqSem4 > 10
          ? 'Target CGPA exceeds maximum possible even with 10.00 SGPA in Sem 4.'
          : reqSem4 <= 0
          ? 'Target CGPA is already locked in regardless of Sem 4 SGPA.'
          : `With Sem 3 = ${activeSem3Sgpa.toFixed(2)} (23 cr) and Sem 4 = ${reqSem4.toFixed(2)} (${sem4Credits} cr), overall CGPA = ${Number(
              sem4TargetCgpa
            ).toFixed(2)}.`
      }</small>
    </div>`;
  }

  function renderPlanner() {
    const host = $('#plannerContent');
    if (!host) return;

    const res = liveResults();
    const sgLive = E.liveSgpa(res, courses);
    const activeSem3Sgpa = sem3ManualOverride !== '' ? Number(sem3ManualOverride) : res.some((r) => r.anyEntered) ? sgLive : 8.26;
    const passingGrades = settings.grades.filter((g) => Number(g.point) > 0);

    const targetRows = courses
      .map((c, i) => {
        const inp = state[i] || {};
        const calc = res[i];
        const maxEsa = c.kind === 'theory' ? 100 : 20;
        const cells = passingGrades
          .map((g) => {
            const need = E.requiredESA(c, inp, g.min, settings);
            if (need.secured) return `<td><span class="pill pill-secured">Secured</span></td>`;
            if (!need.reachable) return `<td><span class="pill pill-unreachable">Unreachable</span></td>`;
            return `<td><strong>${n(need.raw)}</strong><small>/${n(maxEsa)}</small></td>`;
          })
          .join('');
        return `<tr>
          <td><strong>${esc(c.name)}</strong><span class="course-detail">${c.code} · ${c.credits} cr · CIA ${n(calc.cia)}/${calc.ciaMax}</span></td>
          ${cells}
        </tr>`;
      })
      .join('');

    host.innerHTML = `
      <div class="planner-grid">
        <article class="planner-card">
          <h3>1. Target SGPA &amp; Scholarship Optimizer</h3>
          <p class="muted-text">Computes the lowest-effort final exam scores across all 9 courses using your current CIA marks.</p>
          <div class="planner-controls">
            <label>Target SGPA / CGPA
              <input id="plannerTargetInput" type="number" min="4" max="10" step="0.01" value="${plannerTarget}">
            </label>
            <div class="preset-btns">
              <button type="button" class="preset-btn" data-target="8.26">Scholarship (&gt;8.25)</button>
              <button type="button" class="preset-btn" data-target="8.50">8.50</button>
              <button type="button" class="preset-btn" data-target="9.00">9.00</button>
            </div>
          </div>
          <div id="plannerPlanOutput">${renderPlanOutputHtml()}</div>
        </article>

        <article class="planner-card">
          <h3>2. Required Semester 4 SGPA Calculator</h3>
          <p class="muted-text">Formula: <code>(target × (C₃ + C₄) − SGPA₃ × C₃) / C₄</code>. Aim slightly above 8.25 (e.g. 8.26+) because scholarship requires strictly <strong>CGPA &gt; 8.25</strong>.</p>
          <div class="sem4-form">
            <label>Sem 3 SGPA (C₃ = 23 cr)
              <input id="sem3SgpaInput" type="number" min="0" max="10" step="0.01" value="${activeSem3Sgpa.toFixed(2)}">
            </label>
            <label>Sem 4 Credits (C₄)
              <input id="sem4CreditsInput" type="number" min="1" max="40" step="1" value="${sem4Credits}">
            </label>
            <label>Target Overall CGPA
              <input id="sem4TargetInput" type="number" min="0" max="10" step="0.01" value="${sem4TargetCgpa}">
            </label>
          </div>
          <div id="sem4Output">${renderSem4OutputHtml(activeSem3Sgpa)}</div>
        </article>
      </div>

      <div class="rules-block">
        <h3>3. Required Final / ESA Marks Per Course (By Grade)</h3>
        <p class="muted-text">Minimum raw marks needed in Final Exam (/100 for 50/50 courses; /20 for 80/20 courses) based on your current CIA.</p>
        <div class="table-scroll">
          <table class="compact-table">
            <thead>
              <tr>
                <th>Course</th>
                ${passingGrades.map((g) => `<th>${esc(g.label)} (${g.min}+)</th>`).join('')}
              </tr>
            </thead>
            <tbody>${targetRows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderRules() {
    const grades = settings.grades
      .map((g, i) => {
        const range = i === 0 ? `${g.min}–100` : g.min === 0 ? `Below ${settings.grades[i - 1].min}` : `${g.min}–${settings.grades[i - 1].min - 1}`;
        return `<tr><td>${range}</td><td>${esc(g.label)}</td><td class="num">${g.point}</td></tr>`;
      })
      .join('');

    $('#rulesContent').innerHTML = `
      <div class="rules-block">
        <h3>1. Semester 3 Curriculum &amp; Credits (Total: 23)</h3>
        <div class="table-scroll">
          <table>
            <thead>
              <tr><th>#</th><th>Code</th><th>Type</th><th>Course</th><th>L-T-P</th><th class="num">Credits</th><th class="num">CIA / ESA</th></tr>
            </thead>
            <tbody>
              ${courses
                .map(
                  (c, i) => `<tr>
                    <td>${i + 1}</td><td>${c.code}</td><td>${c.type}</td><td>${esc(c.name)}</td><td>${c.ltp}</td>
                    <td class="num">${c.credits}</td><td class="num">${c.kind === 'theory' ? '50 / 50' : '80 / 20'}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
            <tfoot><tr><th colspan="5">Total Credits</th><th class="num">23</th><th></th></tr></tfoot>
          </table>
        </div>
      </div>

      <div class="rules-build">
        <article>
          <h3>2. 50/50 Theory Courses (EM, DM, DLCA, DBMS)</h3>
          <ul>
            <li>Minor 1 &amp; Minor 2 are each written out of <strong>40</strong>.</li>
            <li><strong>EM, DM, DBMS:</strong> both minors scale to <strong>15</strong> each (<code>(marks / 40) × 15</code>), and Project is out of <strong>20</strong>.</li>
            <li><strong>DLCA (SE2191):</strong> scale dropdown lets you choose <strong>15</strong> or <strong>20</strong> (<code>Project max = 50 − scale1 − scale2</code>).</li>
            <li><code>CIA (out of 50) = scaledMinor1 + scaledMinor2 + project</code></li>
            <li>Final exam is out of 100 and halved: <code>ESA = final / 2</code> (out of 50)</li>
            <li><strong>Course Total = CIA + ESA (out of 100)</strong></li>
          </ul>
        </article>
        <article>
          <h3>3. 80/20 Courses (Python, Labs, Design Thinking, Health &amp; Well Being)</h3>
          <ul>
            <li>CIA is entered directly out of <strong>80</strong>, ESA is entered directly out of <strong>20</strong>.</li>
            <li>Applies to Python for Data Science, DLCA Lab, DBMS Lab, Design Thinking for Sustainability, and Health and Well Being.</li>
            <li><strong>Course Total = CIA + ESA (out of 100)</strong></li>
          </ul>
        </article>
      </div>

      <div class="rules-build">
        <article>
          <h3>4. Grade Points <span class="unverified">Unverified · Editable in Settings</span></h3>
          <table>
            <thead><tr><th>Total Score</th><th>Grade</th><th class="num">Grade Point</th></tr></thead>
            <tbody>${grades}</tbody>
          </table>
        </article>
        <article>
          <h3>5. SGPA, CGPA &amp; Scholarship Rule</h3>
          <div class="formula">SGPA = Σ(credits × gradePoint) / Σ credits</div>
          <p>Example: Grade point 9 in all courses = 23 × 9 = 207 points → SGPA = 207 / 23 = 9.00.</p>
          <div class="formula">CGPA = Σ(semCredits × semSGPA) / Σ semCredits</div>
          <p><strong>Lateral Entry:</strong> Semester 3 is your first semester, so <strong>CGPA = SGPA</strong> after Sem 3.</p>
          <div class="formula">Scholarship: CGPA &gt; 8.25 (strictly above, not ≥)</div>
          <p>For Sem 3 alone (23 cr): requires at least <strong>190 credit-points</strong> (190 / 23 = 8.26). 189 points gives 8.22 and fails.</p>
        </article>
      </div>

      <div class="rules-block">
        <h3>Unverified Rules (Confirm with MIT-VPU)</h3>
        <ul class="checklist">${unverified.map((x) => `<li>${esc(x)} <span class="unverified">Editable in Grade Settings</span></li>`).join('')}</ul>
      </div>
      <p class="disclaimer">Student aid only — not an official MIT-VPU result source.</p>
    `;
  }

  function renderMath() {
    const activeIdx = courses.findIndex(
      (c, i) => c.kind === 'theory' && ['minor1', 'minor2', 'project'].some((k) => state[i]?.[k] !== '' && state[i]?.[k] != null)
    );
    const i = activeIdx < 0 ? 0 : activeIdx;
    const c = courses[i];
    const inp = state[i] || {};
    const r = E.calculate(c, inp, settings);
    const sampleMinor = inp.minor1 !== '' && inp.minor1 != null ? Number(inp.minor1) : 38;
    const s1 = c.allowScaleSelect ? Number(inp.scale1 || 15) : 15;
    const s2 = c.allowScaleSelect ? Number(inp.scale2 || 15) : 15;

    $('#mathContent').innerHTML = `
      <div class="formula">Minor Scaling: scaledMinor = (marksObtained / 40) × scale</div>
      <p>Live example (${esc(c.name)}): ${n(sampleMinor)} / 40 scaled to ${s1} gives <strong>${n((sampleMinor / 40) * s1)}</strong>.</p>
      <div class="formula">Project Max = 50 − scale1 − scale2</div>
      <p>With scales ${s1} and ${s2}, project maximum is <strong>${n(E.theoryProjectMax(s1, s2))}</strong>.</p>
      <div class="formula">CIA (50/50) = scaledMinor1 + scaledMinor2 + project · CIA (80/20) = CIA / 80</div>
      <div class="formula">ESA (50/50) = final / 2 · ESA (80/20) = ESA / 20</div>
      <div class="formula">Course Total = CIA + ESA (out of 100)</div>
      <p>Current ${esc(c.name)}: CIA ${n(r.cia)} + ESA ${r.esaRaw == null ? '0' : n(r.esaScaled)} = <strong>${n(r.total)}</strong>. Grade lookup uses ${
      settings.rounding ? 'nearest integer rounding' : 'unrounded total'
    }.</p>
      <div class="formula">SGPA = Σ(credits × gradePoint) / 23 · CGPA = Σ(credits × gradePoint across semesters) / Σ credits</div>
      <div class="formula">Required Final (50/50) = (T − CIA) × 2 · Required ESA (80/20) = T − CIA</div>
      <div class="formula">Required Sem 4 SGPA = [targetCGPA × (C₃ + C₄) − SGPA₃ × C₃] / C₄</div>
    `;
  }

  function renderAll() {
    renderCourses();
    renderPlanner();
    renderRules();
    renderMath();
    saveLocal();
  }

  function gradeRows() {
    return settings.grades
      .map(
        (g, i) => `<div class="grade-settings">
          <label>${esc(g.label)} min
            <input type="number" min="0" max="100" data-grade-min="${i}" value="${g.min}">
          </label>
          <label>${esc(g.label)} point
            <input type="number" min="0" max="10" step="0.1" data-grade-point="${i}" value="${g.point}">
          </label>
          <span class="muted">Score range</span>
          <strong>${g.min}${i === 0 ? '–100' : `–${settings.grades[i - 1].min - 1}`}</strong>
        </div>`
      )
      .join('');
  }

  function renderSettings() {
    $('#gradeSettings').innerHTML = gradeRows();
    $('#rounding').checked = Boolean(settings.rounding);
    $('#esaMinimumEnabled').checked = Boolean(settings.esaMinimum?.enabled);
    $('#esaMinimum').value = settings.esaMinimum?.value ?? 40;
  }

  document.querySelectorAll('.tab').forEach((btn) =>
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((t) => {
        t.classList.toggle('active', t === btn);
        t.setAttribute('aria-selected', t === btn ? 'true' : 'false');
      });
      document.querySelectorAll('.tab-view').forEach((v) => {
        v.classList.toggle('active', v.id === `view-${btn.dataset.tab}`);
      });
    })
  );

  function handleCourseEdit(el) {
    const i = Number(el.dataset.course);
    if (!Number.isInteger(i) || !el.dataset.key) return;
    state[i][el.dataset.key] = el.value;

    // When DLCA minor scales change, update the Project input max & label in place without rebuilding the DOM
    if (el.tagName === 'SELECT' && courses[i]?.allowScaleSelect) {
      const s1 = Number(state[i].scale1 ?? 15);
      const s2 = Number(state[i].scale2 ?? 15);
      const projectMax = Math.max(0, E.theoryProjectMax(s1, s2));
      const row = document.querySelector(`tr[data-course-row="${i}"]`);
      const projectInput = row?.querySelector('input[data-key="project"]');
      if (projectInput) {
        projectInput.max = String(projectMax);
        const outOf = projectInput.parentElement?.querySelector('.out-of');
        if (outOf) outOf.textContent = `/ ${n(projectMax)}`;
      }
    }

    const results = liveResults();
    updateRowOutputs(i, results[i]);
    renderSummary(results);
    renderPlanner();
    renderMath();
    saveLocal();
    $('#notice').textContent = 'Unsaved changes — click Save Marks to store in your account.';
  }

  $('#courseList').addEventListener('input', (e) => handleCourseEdit(e.target));
  $('#courseList').addEventListener('change', (e) => handleCourseEdit(e.target));

  $('#plannerContent').addEventListener('click', (e) => {
    const btn = e.target.closest('.preset-btn');
    if (!btn) return;
    plannerTarget = Number(btn.dataset.target);
    const input = $('#plannerTargetInput');
    if (input) input.value = plannerTarget;
    const out = $('#plannerPlanOutput');
    if (out) out.innerHTML = renderPlanOutputHtml();
  });

  $('#plannerContent').addEventListener('input', (e) => {
    if (e.target.id === 'plannerTargetInput') {
      plannerTarget = Number(e.target.value) || 8.26;
      const out = $('#plannerPlanOutput');
      if (out) out.innerHTML = renderPlanOutputHtml();
    } else if (e.target.id === 'sem3SgpaInput' || e.target.id === 'sem4CreditsInput' || e.target.id === 'sem4TargetInput') {
      if (e.target.id === 'sem3SgpaInput') sem3ManualOverride = e.target.value;
      if (e.target.id === 'sem4CreditsInput') sem4Credits = Number(e.target.value) || 23;
      if (e.target.id === 'sem4TargetInput') sem4TargetCgpa = Number(e.target.value) || 8.26;

      const res = liveResults();
      const sgLive = E.liveSgpa(res, courses);
      const activeSem3Sgpa = sem3ManualOverride !== '' ? Number(sem3ManualOverride) : res.some((r) => r.anyEntered) ? sgLive : 8.26;
      const out = $('#sem4Output');
      if (out) out.innerHTML = renderSem4OutputHtml(activeSem3Sgpa);
    }
  });

  $('#settingsBtn').addEventListener('click', () => {
    renderSettings();
    $('#settingsDialog').showModal();
  });

  $('#resetSettings').addEventListener('click', () => {
    settings = clone(defaults);
    renderSettings();
    renderAll();
  });

  $('#saveSettings').addEventListener('click', () => {
    const mins = [...document.querySelectorAll('[data-grade-min]')];
    const points = [...document.querySelectorAll('[data-grade-point]')];
    settings.grades = mins
      .map((el, i) => ({ ...settings.grades[i], min: Number(el.value), point: Number(points[i].value) }))
      .sort((a, b) => b.min - a.min);
    settings.rounding = $('#rounding').checked;
    settings.esaMinimum = {
      enabled: $('#esaMinimumEnabled').checked,
      value: Number($('#esaMinimum').value)
    };
    $('#settingsDialog').close();
    renderAll();
  });

  $('#clearBtn').addEventListener('click', () => {
    if (!confirm('Are you sure you want to clear all MIT-VPU Semester 3 marks?')) return;
    state = defaultState();
    sem3ManualOverride = '';
    renderAll();
    $('#notice').textContent = 'All marks cleared.';
  });

  $('#printBtn').addEventListener('click', () => {
    window.print();
  });

  const saveBtn = $('#saveBtn');
  if (saveBtn) {
    saveBtn.addEventListener('click', saveRemote);
  }

  async function saveRemote() {
    const button = $('#saveBtn');
    const originalHtml = button ? button.innerHTML : '';
    if (button) {
      button.disabled = true;
      button.textContent = 'Saving…';
    }
    const rs = liveResults();
    const sgpaVal = E.liveSgpa(rs, courses);
    const pts = E.liveCreditPoints(rs, courses);
    try {
      const token = await getFreshToken();
      const resp = await fetch(`${API_BASE_URL}/calculator/save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          program: 'mitvpu-btech-it-le',
          semester: 3,
          credits: totalCredits,
          creditPoints: pts,
          sgpa: sgpaVal,
          cgpa: sgpaVal,
          inputState: state,
          settings,
          results: rs.map((r) => ({
            cia: r.cia,
            esa: r.esaScaled,
            total: r.total,
            grade: r.liveGrade?.label || null,
            gradePoint: r.liveGrade?.point ?? null
          })),
          subjects: courses.map((c, i) => ({
            code: c.code,
            name: c.name,
            credits: c.credits,
            input: state[i],
            result: {
              cia: rs[i].cia,
              esa: rs[i].esaScaled,
              total: rs[i].total,
              grade: rs[i].liveGrade?.label || null,
              gradePoint: rs[i].liveGrade?.point ?? null
            }
          })),
          totalObtained: rs.reduce((a, r) => a + r.total, 0),
          totalMax: 900,
          percentage: null
        })
      });
      if (!resp.ok) throw new Error('Save request failed');
      $('#notice').textContent = 'Semester 3 marks saved to your account.';
    } catch (err) {
      $('#notice').textContent = err.message || 'Could not save to cloud. Your entries remain in this browser.';
    } finally {
      if (button) {
        button.disabled = false;
        button.innerHTML = originalHtml;
      }
    }
  }

  $('#loadBtn').addEventListener('click', async () => {
    const button = $('#loadBtn');
    const originalContent = button.innerHTML;
    button.disabled = true;
    button.textContent = 'Loading…';
    try {
      const token = await getFreshToken();
      const resp = await fetch(`${API_BASE_URL}/calculator/latest/mitvpu-btech-it-le/3`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.message || 'Could not load saved history.');
      const last = data.calculation;
      if (!last) throw new Error('No saved MIT-VPU Semester 3 record found.');
      const loaded = Array.isArray(last.inputState)
        ? last.inputState
        : (last.subjects || []).map((subject) => subject.input);
      if (!loaded.length) throw new Error('This saved record has no marks to restore.');
      state = courses.map((c, i) => loaded[i] || defaultState()[i]);
      if (last.settings) settings = last.settings;
      renderAll();
      $('#notice').textContent = 'Loaded your latest saved Semester 3 record.';
    } catch (err) {
      $('#notice').textContent = err.message;
    } finally {
      button.disabled = false;
      button.innerHTML = originalContent;
    }
  });

  $('#pdfBtn').addEventListener('click', () => {
    const { jsPDF } = window.jspdf || {};
    if (!jsPDF) {
      $('#notice').textContent = 'PDF library could not be loaded.';
      return;
    }

    const doc = new jsPDF('p', 'mm', 'a4');
    const rs = liveResults();
    const sg = E.liveSgpa(rs, courses);
    const pts = E.liveCreditPoints(rs, courses);
    const sch = E.scholarshipStatus(sg, pts, totalCredits, scholarshipThreshold);
    const currentDate = new Date().toLocaleDateString('en-IN');

    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 38, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont(undefined, 'bold');
    doc.text('MyScore', 105, 17, { align: 'center' });
    doc.setFontSize(11);
    doc.setFont(undefined, 'normal');
    doc.text('MIT-VPU · B.Tech IT (Lateral Entry) · Semester 3 Marksheet', 105, 27, { align: 'center' });

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(10);
    doc.text(`Student Name: ${studentName || 'Not provided'}`, 14, 47);
    doc.text(`Student Email: ${email}`, 14, 53);
    doc.text(`Date: ${currentDate}`, 14, 59);
    doc.text('Total Credits: 23   |   Assessment: CIA + ESA', 14, 65);

    doc.setDrawColor(59, 130, 246);
    doc.setLineWidth(0.5);
    doc.line(14, 70, 196, 70);

    doc.autoTable({
      startY: 75,
      head: [['Code', 'Course', 'Wt', 'Cr', 'CIA', 'ESA (Scaled)', 'Total / 100', 'Grade', 'Pt', 'Cr-Pts']],
      body: courses.map((c, i) => {
        const r = rs[i];
        const crPts = c.credits * (r.liveGrade?.point ?? 0);
        return [
          c.code,
          c.name,
          c.kind === 'theory' ? '50/50' : '80/20',
          c.credits,
          n(r.cia),
          n(r.esaScaled ?? 0),
          n(r.total),
          r.liveGrade?.label || '—',
          r.liveGrade?.point ?? 0,
          crPts
        ];
      }),
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2, halign: 'center' },
      columnStyles: { 1: { halign: 'left', cellWidth: 52 } },
      headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: 'bold' },
      margin: { left: 14, right: 14 }
    });

    const y = doc.lastAutoTable.finalY + 8;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.rect(14, y, 182, 32, 'FD');

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.setFont(undefined, 'bold');
    doc.text('Results Summary', 20, y + 8);
    doc.setFont(undefined, 'normal');
    doc.setFontSize(10);
    doc.text(`Credit-Points: ${n(pts)} / 230`, 20, y + 16);
    doc.text(`SGPA (Sem 3): ${sg.toFixed(2)}`, 82, y + 16);
    doc.text(`CGPA (Lateral Entry): ${sg.toFixed(2)}`, 138, y + 16);

    const schText =
      sch.status === 'eligible'
        ? 'Scholarship (> 8.25): ELIGIBLE'
        : 'Scholarship (> 8.25): BELOW 8.25 (need >= 190 credit-pts)';
    doc.setFont(undefined, 'bold');
    doc.text(schText, 20, y + 25);

    doc.setFont(undefined, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Assumptions: Rounding ${settings.rounding ? 'nearest integer' : 'none'} | ESA min ${
        settings.esaMinimum?.enabled ? `${settings.esaMinimum.value}%` : 'off'
      } | Student aid only - not an official MIT-VPU result.`,
      14,
      y + 40
    );

    doc.save(`MyScore_MITVPU_Sem3_${currentDate.replace(/\//g, '-')}.pdf`);
  });

  $('#logoutBtn').addEventListener('click', () => {
    ['userId', 'userEmail', 'userName', 'token'].forEach((k) => localStorage.removeItem(k));
    if (typeof auth !== 'undefined') {
      auth.signOut().finally(() => {
        window.location.href = '../login.html';
      });
    } else {
      window.location.href = '../login.html';
    }
  });

  renderAll();
})();
