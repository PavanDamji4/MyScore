// Check authentication
const userId = localStorage.getItem('userId');
const userEmail = localStorage.getItem('userEmail');

if (!userId || !userEmail) {
  window.location.href = '../login.html';
}

// Get all input fields
const inputs = document.querySelectorAll('.marks-input');
const totalObtainedEl = document.getElementById('totalObtained');
const percentageEl = document.getElementById('percentage');
const clearBtn = document.getElementById('clearBtn');
const printBtn = document.getElementById('printBtn');
const backBtn = document.getElementById('backBtn');
const logoutBtn = document.getElementById('logoutBtn');

// Constants
const CALCULATOR_PAGE = document.body.dataset;
const CALCULATOR_SEMESTER = Number(CALCULATOR_PAGE.semester || 6);
const TOTAL_MAX_MARKS = Number(CALCULATOR_PAGE.totalMax || 850);

async function getFreshAuthToken() {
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

// Calculate subject total for a row
function calculateSubjectTotal(row) {
  const rowInputs = row.querySelectorAll('.marks-input');
  let total = 0;

  rowInputs.forEach(input => {
    const value = parseInt(input.value) || 0;
    total += value;
  });

  const totalCell = row.querySelector('.subject-total');
  totalCell.textContent = total;

  return total;
}

// Calculate grand total and percentage
function calculateGrandTotal() {
  const rows = document.querySelectorAll('tbody tr');
  let grandTotal = 0;

  rows.forEach(row => {
    const subjectTotal = calculateSubjectTotal(row);
    grandTotal += subjectTotal;
  });

  // Update total obtained
  totalObtainedEl.textContent = grandTotal;

  // Calculate percentage
  const percentage = ((grandTotal / TOTAL_MAX_MARKS) * 100).toFixed(2);
  percentageEl.textContent = percentage + '%';

  return { grandTotal, percentage };
}

// Validate input
function validateInput(input) {
  const max = parseInt(input.getAttribute('data-max'));
  let value = parseInt(input.value);

  if (isNaN(value)) {
    input.value = '';
    return;
  }

  if (value < 0) {
    input.value = 0;
  } else if (value > max) {
    input.value = max;
    alert(`Maximum marks for this field is ${max}`);
  }

  calculateGrandTotal();
}

// Add event listeners to all inputs
inputs.forEach(input => {
  input.addEventListener('input', () => validateInput(input));
  input.addEventListener('change', () => validateInput(input));
});

// Add responsive mobile field labels on each input cell & subject total
(function labelResponsiveCells() {
  const topHeaders = Array.from(document.querySelectorAll('.calculator-table thead tr:first-child th'));
  const colNames = [
    topHeaders[4]?.textContent.trim() || 'FA-TH',
    topHeaders[5]?.textContent.trim() || 'SA-TH',
    topHeaders[6]?.textContent.trim() || 'FA-PR',
    topHeaders[7]?.textContent.trim() || 'SA-PR',
    topHeaders[8]?.textContent.trim() || 'SLA'
  ];
  document.querySelectorAll('tbody tr').forEach((row) => {
    const cells = row.children;
    [5, 7, 9, 11, 13].forEach((cellIdx, groupIdx) => {
      const cell = cells[cellIdx];
      const inp = cell?.querySelector('input');
      if (cell && inp) {
        const max = inp.getAttribute('data-max');
        cell.classList.add('input-cell');
        cell.setAttribute('data-field', `${colNames[groupIdx]} (Max ${max})`);
      }
    });
    const totalCell = row.querySelector('.subject-total');
    if (totalCell) totalCell.setAttribute('data-field', 'Subject Total');
  });
})();

const noticeEl = document.getElementById('calculatorNotice');
function setNotice(msg, isError = false) {
  if (!noticeEl) return;
  noticeEl.textContent = msg;
  noticeEl.style.color = isError ? '#b91c1c' : '#166534';
}

function markUnsaved() {
  setNotice('Unsaved changes — click Save Marks when ready.');
}

// Clear all inputs
clearBtn.addEventListener('click', () => {
  if (confirm('Are you sure you want to clear all marks?')) {
    inputs.forEach(input => {
      input.value = '';
    });
    calculateGrandTotal();
    setNotice('Marks cleared. Click Save Marks if you want to overwrite your saved record.');
  }
});

// Print functionality
printBtn.addEventListener('click', () => {
  window.print();
});

// Back button
backBtn.addEventListener('click', () => {
  localStorage.setItem('lastProgram', 'msbte-diploma');
  window.location.href = '../program-semesters.html';
});

// Logout
logoutBtn.addEventListener('click', () => {
  ['userId', 'userEmail', 'userName', 'token'].forEach((key) => localStorage.removeItem(key));
  auth.signOut().then(() => {
    window.location.href = '../login.html';
  });
});

// Custom manual Save Marks button (saves to Firestore only when user clicks Save)
const saveBtn = document.getElementById('saveBtn');
saveBtn?.addEventListener('click', async () => {
  const originalContent = saveBtn.innerHTML;
  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving…';

  try {
    const { grandTotal, percentage } = calculateGrandTotal();
    const token = await getFreshAuthToken();
    const subjects = [];
    document.querySelectorAll('tbody tr').forEach((row) => {
      const subjectName = row.querySelector('.course-title').textContent.trim();
      const subjectInputs = row.querySelectorAll('.marks-input');
      const marks = [];

      subjectInputs.forEach((input) => {
        marks.push(input.value === '' ? '' : parseInt(input.value, 10) || 0);
      });

      subjects.push({
        name: subjectName,
        marks,
        total: calculateSubjectTotal(row)
      });
    });

    const response = await fetch(`${API_BASE_URL}/calculator/save`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        program: 'msbte-diploma',
        semester: CALCULATOR_SEMESTER,
        subjects,
        totalObtained: grandTotal,
        totalMax: TOTAL_MAX_MARKS,
        percentage: parseFloat(percentage)
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.success) {
      throw new Error(data.message || 'Could not save marks.');
    }

    setNotice(`Semester ${CALCULATOR_SEMESTER} marks saved to your account.`);
  } catch (error) {
    console.error('Save error:', error);
    setNotice(error.message || 'Could not save marks. Please check your connection.', true);
  } finally {
    saveBtn.disabled = false;
    saveBtn.innerHTML = originalContent;
  }
});

document.getElementById('loadSavedBtn')?.addEventListener('click', async (event) => {
  const button = event.currentTarget;
  const originalContent = button.innerHTML;
  button.disabled = true;
  button.textContent = 'Loading…';
  try {
    const token = await getFreshAuthToken();
    const response = await fetch(`${API_BASE_URL}/calculator/latest/msbte-diploma/${CALCULATOR_SEMESTER}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Could not load saved marks.');
    const saved = data.calculation;
    if (!saved || !Array.isArray(saved.subjects)) throw new Error(`No saved Semester ${CALCULATOR_SEMESTER} marks were found.`);

    const rows = document.querySelectorAll('tbody tr');
    saved.subjects.forEach((subject, index) => {
      const row = rows[index];
      const select = row?.querySelector('.elective-select');
      if (select && subject.name) {
        const match = Array.from(select.options).find((opt) => opt.value.endsWith(`|${subject.name}`));
        if (match) {
          select.value = match.value;
          applyElectiveSelection(select);
        }
      }
      const rowInputs = row?.querySelectorAll('.marks-input');
      const marks = Array.isArray(subject.marks) ? subject.marks : [];
      rowInputs?.forEach((input, markIndex) => {
        input.value = marks[markIndex] ?? '';
      });
    });
    calculateGrandTotal();
    document.getElementById('calculatorNotice').textContent = `Your latest saved Semester ${CALCULATOR_SEMESTER} marks are loaded.`;
  } catch (error) {
    document.getElementById('calculatorNotice').textContent = error.message;
  } finally {
    button.disabled = false;
    button.innerHTML = originalContent;
  }
});

// PDF Export button click
const pdfBtn = document.getElementById('pdfBtn');
if (pdfBtn) {
  pdfBtn.addEventListener('click', () => {
    const totalObtained = parseInt(document.getElementById('totalObtained').textContent);

    if (totalObtained === 0) {
      alert('Please enter some marks before exporting PDF');
      return;
    }

    generatePDF();
  });
}

// Elective subject selector (e.g., Semester 5 Elective 1)
function applyElectiveSelection(select) {
  const [abbr, code, title] = String(select.value || '').split('|');
  const row = select.closest('tr');
  if (!row || !abbr || !code || !title) return;
  const titleEl = row.querySelector('.course-title');
  const abbrEl = row.querySelector('.course-abbr');
  const codeEl = row.querySelector('.course-code');
  if (titleEl) titleEl.textContent = title;
  if (abbrEl) abbrEl.textContent = abbr;
  if (codeEl) codeEl.textContent = code;
}

document.querySelectorAll('.elective-select').forEach((select) => {
  applyElectiveSelection(select);
  select.addEventListener('change', () => {
    applyElectiveSelection(select);
    markUnsaved();
  });
});

// Show unsaved hint when marks are edited
inputs.forEach(input => {
  input.addEventListener('input', markUnsaved);
});

// Initial calculation
calculateGrandTotal();
