(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MITVPU_RULES = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const defaults = {
    grades: [
      { min: 90, label: 'O', point: 10 },
      { min: 80, label: 'A+', point: 9 },
      { min: 70, label: 'A', point: 8 },
      { min: 60, label: 'B+', point: 7 },
      { min: 50, label: 'B', point: 6 },
      { min: 40, label: 'C', point: 5 },
      { min: 0, label: 'F', point: 0 }
    ],
    rounding: false,
    esaMinimum: { enabled: false, value: 40 }
  };

  const courses = [
    {
      code: 'AS2007',
      type: 'BS',
      abbr: 'EM',
      name: 'Engineering Mathematics',
      ltp: '3-1-0',
      credits: 4,
      kind: 'theory',
      allowScaleSelect: false
    },
    {
      code: 'AS2008',
      type: 'BS',
      abbr: 'DM',
      name: 'Discrete Mathematics',
      ltp: '3-0-0',
      credits: 3,
      kind: 'theory',
      allowScaleSelect: false
    },
    {
      code: 'SC2023',
      type: 'ES',
      abbr: 'PDS',
      name: 'Python for Data Science',
      ltp: '0-1-2',
      credits: 3,
      kind: 'single'
    },
    {
      code: 'SE2191',
      type: 'ES',
      abbr: 'DLCA',
      name: 'Digital Logic and Computer Architecture',
      ltp: '3-0-0',
      credits: 3,
      kind: 'theory',
      allowScaleSelect: true
    },
    {
      code: 'SC2110',
      type: 'PC',
      abbr: 'DBMS',
      name: 'Database Management Systems',
      ltp: '3-0-0',
      credits: 3,
      kind: 'theory',
      allowScaleSelect: false
    },
    {
      code: 'SE2291',
      type: 'ES',
      abbr: 'DLCA Lab',
      name: 'Digital Logic and Computer Architecture Lab',
      ltp: '0-0-1',
      credits: 1,
      kind: 'single'
    },
    {
      code: 'SC2112',
      type: 'PC',
      abbr: 'DBMS Lab',
      name: 'Database Management Systems Lab',
      ltp: '0-0-1',
      credits: 1,
      kind: 'single'
    },
    {
      code: 'UC1101',
      type: 'UC',
      abbr: 'DTS',
      name: 'Design Thinking for Sustainability',
      ltp: '0-0-3',
      credits: 3,
      kind: 'single'
    },
    {
      code: 'UC1601',
      type: 'UC',
      abbr: 'HWB',
      name: 'Health and Well Being',
      ltp: '0-1-1',
      credits: 2,
      kind: 'single'
    }
  ];

  return {
    defaults,
    courses,
    totalCredits: 23,
    scholarshipThreshold: 8.25,
    sem3ScholarshipMinPoints: 190,
    unverified: [
      'Grade bands and grade points (90-100 = 10 down to <40 = 0)',
      'Whether course total is rounded before grade lookup',
      'Whether ESA has a minimum pass mark percentage',
      'DLCA (SE2191) minor scaling choice (15/15 vs 20/20)'
    ]
  };
});
