/**
 * Parse a YYYY-MM-DD string into a UTC Date at midnight to avoid timezone shifts.
 */
function parseDateOnly(dateInput) {
  if (!dateInput) return null;
  if (dateInput instanceof Date) {
    return new Date(Date.UTC(dateInput.getUTCFullYear(), dateInput.getUTCMonth(), dateInput.getUTCDate()));
  }
  const str = String(dateInput).trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(str);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(Date.UTC(year, month, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month ||
    d.getUTCDate() !== day
  ) {
    return null;
  }
  return d;
}

/**
 * Format a Date object as YYYY-MM-DD using UTC fields.
 */
function formatDateOnly(date) {
  const d = date instanceof Date ? date : new Date(date);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Get today's date in UTC midnight (date-only).
 */
function getTodayUTC() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

/**
 * Check if a date-only Date is strictly before today.
 */
function isPastDate(date) {
  const parsed = parseDateOnly(date);
  if (!parsed) return true;
  return parsed.getTime() < getTodayUTC().getTime();
}

/**
 * Calculate number of business days (Mon-Fri) inclusive between startDate and endDate.
 * Excludes Saturdays (6) and Sundays (0).
 */
function calculateBusinessDays(startInput, endInput) {
  const start = parseDateOnly(startInput);
  const end = parseDateOnly(endInput);
  if (!start || !end) return 0;
  if (start.getTime() > end.getTime()) return -1;

  let count = 0;
  const cursor = new Date(start.getTime());
  while (cursor.getTime() <= end.getTime()) {
    const dayOfWeek = cursor.getUTCDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      count += 1;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return count;
}

/**
 * Return true if [startA, endA] overlaps [startB, endB] (inclusive).
 */
function datesOverlap(startA, endA, startB, endB) {
  const a1 = parseDateOnly(startA).getTime();
  const a2 = parseDateOnly(endA).getTime();
  const b1 = parseDateOnly(startB).getTime();
  const b2 = parseDateOnly(endB).getTime();
  return a1 <= b2 && b1 <= a2;
}

/**
 * Safe public projection for User records (never exposes passwordHash).
 */
const USER_PUBLIC_SELECT = {
  id: true,
  employeeCode: true,
  fullName: true,
  email: true,
  departmentId: true,
  designation: true,
  role: true,
  joiningDate: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  department: {
    select: {
      id: true,
      name: true,
      code: true,
    },
  },
};

module.exports = {
  parseDateOnly,
  formatDateOnly,
  getTodayUTC,
  isPastDate,
  calculateBusinessDays,
  datesOverlap,
  USER_PUBLIC_SELECT,
};
