const test = require('node:test');
const assert = require('node:assert/strict');
const { courses, defaults } = require('../Frontend/assets/js/mitvpu/rules');
const E = require('../Frontend/assets/js/mitvpu/engine');
const settings = JSON.parse(JSON.stringify(defaults));

const fixtures = [
  { minor1: 38, minor2: 40, project: 18, esa: 100 },
  { minor1: 30, minor2: 37, project: 18, esa: 100 },
  { cia: 53.75, esa: 20 },
  { scale1: 20, scale2: 20, minor1: 33, minor2: 34, project: 9, esa: 100 },
  { minor1: 31, minor2: 38, project: 19, esa: 100 },
  { cia: 69, esa: 20 },
  { cia: 69, esa: 20 },
  { cia: 69, esa: 20 },
  { cia: 69, esa: 20 }
];

test('curriculum totals 23 credits and only DLCA allows scale switching', () => {
  assert.equal(courses.reduce((sum, c) => sum + c.credits, 0), 23);
  const scaleSelectable = courses.filter((c) => c.allowScaleSelect).map((c) => c.code);
  assert.deepEqual(scaleSelectable, ['SE2191']);
  assert.equal(courses[2].kind, 'single');
});

test('verified fixture CIA values follow 15/15 and DLCA 20/20 scaling', () => {
  const expected = [47.25, 43.125, 53.75, 42.5, 44.875];
  expected.forEach((value, i) => assert.ok(Math.abs(E.calculate(courses[i], fixtures[i], settings).cia - value) < 1e-9));
});

test('non-DLCA theory courses stay fixed at 15/15 scaling even if scale fields exist', () => {
  const em = E.calculate(courses[0], { scale1: 20, scale2: 20, minor1: 40, minor2: 40, project: 20, esa: 100 }, settings);
  assert.equal(em.cia, 50);
  assert.equal(em.parts[2].max, 20);
});

test('fixture required final marks match grade thresholds', () => {
  const expected = [[66, 46, 86], [74, 54], [], [75, 55], [71, 51]];
  [[80, 70, 90], [80, 70], [], [80, 70], [80, 70]].forEach((minima, i) => {
    minima.forEach((min, j) => assert.equal(E.requiredESA(courses[i], fixtures[i], min).raw, expected[i][j]));
  });
  assert.ok(Math.abs(E.requiredESA(courses[2], fixtures[2], 70).raw - 16.25) < 1e-9);
  assert.equal(E.requiredESA(courses[2], fixtures[2], 80).reachable, false);
  assert.equal(E.requiredESA(courses[7], fixtures[7], 70).raw, 1);
  assert.equal(E.requiredESA(courses[7], fixtures[7], 80).raw, 11);
});

test('liveSgpa updates immediately as marks are entered while strict sgpa tracks completion', () => {
  const partial = courses.map((c, i) =>
    i === 0 ? E.calculate(c, { minor1: 40, minor2: 40, project: 20, esa: 100 }, settings) : E.calculate(c, {}, settings)
  );
  assert.equal(E.sgpa(partial, courses), null);
  assert.ok(Math.abs(E.liveSgpa(partial, courses) - (4 * 10) / 23) < 1e-9);
  assert.equal(E.liveCreditPoints(partial, courses), 40);
});

test('marks above maximum clamp and produce a warning', () => {
  const result = E.calculate(courses[0], { minor1: 50, minor2: 40, project: 20, esa: 100 }, settings);
  assert.equal(result.parts[0].value, 40);
  assert.ok(result.warnings.some((w) => /clamped/i.test(w)));
});

test('DLCA scale options warn on invalid scales and clamp project maximum', () => {
  assert.equal(E.theoryProjectMax(20, 20), 10);
  const result = E.calculate(courses[3], { scale1: 20, scale2: 20, minor1: 1, minor2: 1, project: 11, esa: 50 }, settings);
  assert.equal(result.parts[2].max, 10);
  assert.ok(result.warnings.some((w) => /clamped/i.test(w)));
  assert.ok(E.calculate(courses[3], { scale1: 30, scale2: 20 }, settings).warnings.some((w) => /inconsistent/i.test(w)));
});

test('grade boundaries and rounding switch behave as configured', () => {
  assert.equal(E.gradeFor(69.99, settings).point, 7);
  assert.equal(E.gradeFor(70, settings).point, 8);
  assert.equal(E.gradeFor(79.99, settings).point, 8);
  assert.equal(E.gradeFor(80, settings).point, 9);
  assert.equal(E.gradeFor(69.99, { ...settings, rounding: true }).point, 8);
});

test('ESA minimum pass percentage fails a course uniformly across 50/50 and 80/20', () => {
  const strictSettings = { ...settings, esaMinimum: { enabled: true, value: 40 } };
  const failTheory = E.calculate(courses[0], { minor1: 40, minor2: 40, project: 20, esa: 35 }, strictSettings);
  assert.equal(failTheory.complete, true);
  assert.equal(failTheory.failedEsa, true);
  assert.equal(failTheory.grade.point, 0);

  const passLab = E.calculate(courses[5], { cia: 70, esa: 8 }, strictSettings);
  assert.equal(passLab.complete, true);
  assert.equal(passLab.failedEsa, false);
  assert.equal(passLab.grade.point, 8);
});

test('SGPA, CGPA, and scholarship strict > 8.25 rule behave accurately', () => {
  const allNines = courses.map(() => ({ complete: true, grade: { point: 9 } }));
  assert.equal(E.creditPoints(allNines, courses), 207);
  assert.equal(E.sgpa(allNines, courses), 9);
  assert.equal(E.requiredSGPA4(9, 23, 23, 8.25), 7.5);
  assert.equal(E.cgpa([{ credits: 23, sgpa: 9 }, { credits: 20, sgpa: 8 }]), (23 * 9 + 20 * 8) / 43);

  assert.equal(E.scholarshipStatus(189 / 23, 189, 23).eligible, false);
  assert.equal(E.scholarshipStatus(190 / 23, 190, 23).eligible, true);
  assert.equal(E.scholarshipStatus(8.25, 190, 23).eligible, false);
});

test('planner detects reachable and unreachable targets', () => {
  const target = E.plan(courses, fixtures, settings, 8.26);
  assert.equal(target.possible, true);
  assert.ok(target.points >= 190);
  const tooHigh = E.plan(courses, fixtures, settings, 10.01);
  assert.equal(tooHigh.possible, false);
  assert.ok(tooHigh.best <= 10);
  assert.equal(E.requiredSGPA4(10, 23, 3, 8.25) <= 0, true);
});
