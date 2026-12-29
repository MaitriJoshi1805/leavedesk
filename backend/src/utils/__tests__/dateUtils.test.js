const test = require('node:test');
const assert = require('node:assert/strict');
const {
  parseDateOnly,
  formatDateOnly,
  calculateBusinessDays,
  datesOverlap,
} = require('../dateUtils');

test('parseDateOnly parses valid YYYY-MM-DD and rejects invalid dates', () => {
  const valid = parseDateOnly('2026-12-30');
  assert.ok(valid instanceof Date);
  assert.equal(formatDateOnly(valid), '2026-12-30');
  assert.equal(parseDateOnly('2026-02-31'), null);
  assert.equal(parseDateOnly('not-a-date'), null);
});

test('calculateBusinessDays excludes Saturday and Sunday', () => {
  // 2026-12-28 (Mon) to 2027-01-03 (Sun) -> 5 working days (Mon-Fri)
  assert.equal(calculateBusinessDays('2026-12-28', '2027-01-03'), 5);
  // Weekend only: 2026-12-26 (Sat) to 2026-12-27 (Sun) -> 0
  assert.equal(calculateBusinessDays('2026-12-26', '2026-12-27'), 0);
  // Single working day: 2026-12-29 (Tue) -> 1
  assert.equal(calculateBusinessDays('2026-12-29', '2026-12-29'), 1);
  // Start after end -> -1
  assert.equal(calculateBusinessDays('2026-12-30', '2026-12-29'), -1);
});

test('datesOverlap accurately detects inclusive overlapping ranges', () => {
  assert.equal(datesOverlap('2026-05-01', '2026-05-05', '2026-05-05', '2026-05-08'), true);
  assert.equal(datesOverlap('2026-05-01', '2026-05-10', '2026-05-03', '2026-05-04'), true);
  assert.equal(datesOverlap('2026-05-01', '2026-05-04', '2026-05-05', '2026-05-08'), false);
});
