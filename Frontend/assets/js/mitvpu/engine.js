(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MITVPU_ENGINE = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const clamp = (value, max) => {
    if (value == null || value === '') return null;
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return null;
    return Math.max(0, Math.min(numeric, max));
  };

  function theoryProjectMax(scale1, scale2) {
    return 50 - Number(scale1) - Number(scale2);
  }

  function gradeFor(total, settings) {
    const score = settings.rounding ? Math.round(total) : total;
    return (
      settings.grades.find((g) => score >= Number(g.min)) ||
      settings.grades[settings.grades.length - 1]
    );
  }

  function resolveScales(course, input = {}) {
    if (!course.allowScaleSelect) {
      return { s1: 15, s2: 15 };
    }
    return {
      s1: Number(input.scale1 ?? 15),
      s2: Number(input.scale2 ?? 15)
    };
  }

  function calculate(course, input = {}, settings) {
    const ciaMax = course.kind === 'theory' ? 50 : 80;
    let parts = [];
    let ciaComplete = true;
    let ciaEntered = false;
    const warnings = [];

    if (course.kind === 'theory') {
      const { s1, s2 } = resolveScales(course, input);
      const projectMax = theoryProjectMax(s1, s2);
      if (![15, 20].includes(s1) || ![15, 20].includes(s2) || projectMax < 0) {
        warnings.push('Inconsistent CIA scales; project maximum is invalid.');
      }

      const clampedProjectMax = Math.max(0, projectMax);
      const keys = ['minor1', 'minor2', 'project'];
      const maxes = [40, 40, clampedProjectMax];
      const scales = [s1, s2, 1];
      const vals = keys.map((key, idx) => clamp(input[key], maxes[idx]));

      ciaEntered = vals.some((v) => v !== null);
      ciaComplete = vals.every((v) => v !== null) && projectMax >= 0;

      parts = vals.map((v, idx) => ({
        label: ['Minor 1', 'Minor 2', 'Project'][idx],
        value: v,
        max: maxes[idx],
        scale: scales[idx],
        scaled: v === null ? null : idx < 2 ? (v / maxes[idx]) * scales[idx] : v
      }));

      if (vals.some((v, idx) => v !== null && Number(input[keys[idx]]) > maxes[idx])) {
        warnings.push('Marks above the maximum were clamped.');
      }
    } else {
      const ciaSingle = clamp(input.cia, 80);
      ciaEntered = ciaSingle !== null;
      ciaComplete = ciaSingle !== null;
      parts = [{ label: 'CIA', value: ciaSingle, max: 80, scaled: ciaSingle }];
      if (ciaSingle !== null && Number(input.cia) > 80) {
        warnings.push('Marks above the maximum were clamped.');
      }
    }

    const ciaValue = parts.reduce((sum, part) => sum + (part.scaled || 0), 0);
    const esaMax = course.kind === 'theory' ? 100 : Number(input.esaMax || 20);
    const esaWeight = course.kind === 'theory' ? 50 : 20;
    const esaRaw = clamp(input.esa, esaMax);
    if (esaRaw !== null && Number(input.esa) > esaMax) {
      warnings.push('ESA marks above the maximum were clamped.');
    }

    const esaScaled = esaRaw === null ? null : (esaRaw / esaMax) * esaWeight;
    const total = ciaValue + (esaScaled || 0);
    const complete = ciaComplete && esaRaw !== null;
    const esaPercent = esaRaw === null ? null : (esaRaw / esaMax) * 100;
    const failedEsa = Boolean(
      esaRaw !== null &&
        settings.esaMinimum?.enabled &&
        esaPercent < Number(settings.esaMinimum.value || 0)
    );

    const failGrade = settings.grades.find((g) => Number(g.point) === 0) || { min: 0, label: 'F', point: 0 };
    const liveGrade = failedEsa ? failGrade : gradeFor(total, settings);
    const grade = complete ? liveGrade : null;

    if (complete && failedEsa) {
      warnings.push(`ESA below minimum (${settings.esaMinimum.value}%).`);
    }

    return {
      cia: ciaValue,
      ciaMax,
      ciaEntered,
      ciaComplete,
      esaRaw,
      esaMax,
      esaScaled,
      esaPercent,
      failedEsa,
      total,
      grade,
      liveGrade,
      anyEntered: ciaEntered || esaRaw !== null,
      complete,
      parts,
      warnings
    };
  }

  function sgpa(results, courses) {
    if (results.some((r) => !r.complete)) return null;
    const points = results.reduce((sum, r, i) => sum + courses[i].credits * r.grade.point, 0);
    const credits = courses.reduce((sum, c) => sum + c.credits, 0);
    return credits ? points / credits : null;
  }

  function liveSgpa(results, courses) {
    const credits = courses.reduce((sum, c) => sum + c.credits, 0);
    if (!credits) return 0;
    const points = results.reduce(
      (sum, r, i) => sum + courses[i].credits * (r.liveGrade?.point ?? 0),
      0
    );
    return points / credits;
  }

  function creditPoints(results, courses) {
    return results.reduce((sum, r, i) => sum + courses[i].credits * (r.grade?.point || 0), 0);
  }

  function liveCreditPoints(results, courses) {
    return results.reduce((sum, r, i) => sum + courses[i].credits * (r.liveGrade?.point || 0), 0);
  }

  function requiredESA(course, input = {}, gradeMin, settings) {
    const cia = calculate(course, input, {
      grades: [{ min: 0, label: 'F', point: 0 }],
      rounding: false,
      esaMinimum: { enabled: false }
    }).cia;

    const max = course.kind === 'theory' ? 100 : Number(input.esaMax || 20);
    const weight = course.kind === 'theory' ? 50 : 20;
    const needScaled = Math.max(0, Number(gradeMin) - cia);
    let raw = (needScaled / weight) * max;

    if (settings?.esaMinimum?.enabled && Number(gradeMin) > 0) {
      const minRawForPass = (Number(settings.esaMinimum.value || 0) / 100) * max;
      if (minRawForPass > raw) raw = minRawForPass;
    }

    const rounded = course.kind === 'theory' ? Math.ceil(raw - 1e-10) : Math.round(raw * 100) / 100;
    return {
      raw: Math.min(rounded, max),
      exactRaw: raw,
      max,
      secured: raw <= 0,
      reachable: raw <= max,
      percent: (Math.min(rounded, max) / max) * 100,
      over: raw > max
    };
  }

  function plan(courses, inputs, settings, target) {
    let dp = new Map([[0, { cost: 0, choices: [] }]]);
    courses.forEach((course, idx) => {
      const next = new Map();
      const input = inputs[idx] || {};
      const max = course.kind === 'theory' ? 100 : Number(input.esaMax || 20);
      settings.grades.forEach((grade) => {
        const need = requiredESA(course, input, grade.min, settings);
        const cost = need.reachable ? need.raw / max : Infinity;
        if (!Number.isFinite(cost)) return;
        for (const [points, entry] of dp) {
          const nextPoints = points + course.credits * grade.point;
          const candidate = {
            cost: entry.cost + cost,
            choices: [
              ...entry.choices,
              { course, grade, required: need.raw, max, secured: need.secured, cost }
            ]
          };
          if (!next.has(nextPoints) || candidate.cost < next.get(nextPoints).cost) {
            next.set(nextPoints, candidate);
          }
        }
      });
      dp = next;
    });

    const credits = courses.reduce((sum, c) => sum + c.credits, 0);
    const thresholdPoints = target * credits;
    const winning = [...dp]
      .filter(([points]) => points >= thresholdPoints - 1e-9)
      .sort((a, b) => a[1].cost - b[1].cost);
    const best = dp.size ? Math.max(...dp.keys()) / credits : 0;

    return winning.length
      ? {
          possible: true,
          best,
          points: winning[0][0],
          projectedSgpa: winning[0][0] / credits,
          ...winning[0][1]
        }
      : { possible: false, best };
  }

  function requiredSGPA4(sgpa3, c3, c4, target) {
    return (target * (c3 + c4) - sgpa3 * c3) / c4;
  }

  function cgpa(rows) {
    const credits = rows.reduce((sum, r) => sum + Number(r.credits || 0), 0);
    if (!credits) return null;
    return (
      rows.reduce((sum, r) => sum + Number(r.sgpa || 0) * Number(r.credits || 0), 0) / credits
    );
  }

  function scholarshipStatus(cgpaValue, currentPoints, totalCredits = 23, threshold = 8.25) {
    const minPoints = Math.floor(threshold * totalCredits) + 1;
    if (cgpaValue === null || cgpaValue === undefined) {
      return {
        status: 'pending',
        eligible: null,
        threshold,
        minPoints,
        currentPoints: currentPoints || 0,
        pointsRemaining: Math.max(0, minPoints - (currentPoints || 0))
      };
    }
    const eligible = cgpaValue > threshold;
    return {
      status: eligible ? 'eligible' : 'ineligible',
      eligible,
      threshold,
      minPoints,
      currentPoints,
      pointsRemaining: Math.max(0, minPoints - currentPoints)
    };
  }

  return {
    clamp,
    theoryProjectMax,
    gradeFor,
    calculate,
    sgpa,
    liveSgpa,
    creditPoints,
    liveCreditPoints,
    requiredESA,
    plan,
    requiredSGPA4,
    cgpa,
    scholarshipStatus
  };
});
