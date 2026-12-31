export const PLAN_MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MS_PER_DAY = 86400000;

export function pad2(value) {
  return String(value).padStart(2, "0");
}

export function toISODate(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function todayISO() {
  return toISODate(new Date());
}

export function parseISODate(iso) {
  const [year, month, day] = String(iso).split("-").map(Number);
  return new Date(year, month - 1, day);
}

function utcStamp(iso) {
  const [year, month, day] = String(iso).split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

export function addDaysISO(iso, days) {
  const stamp = new Date(utcStamp(iso) + days * MS_PER_DAY);
  return `${stamp.getUTCFullYear()}-${pad2(stamp.getUTCMonth() + 1)}-${pad2(stamp.getUTCDate())}`;
}

export function diffDaysISO(laterISO, earlierISO) {
  return Math.round((utcStamp(laterISO) - utcStamp(earlierISO)) / MS_PER_DAY);
}

/**
 * Maps a calendar date to its position in the 365-day plan (1 January = 1).
 * 29 February is not part of the plan, so it shares 28 February's position.
 */
export function planIndexForISO(iso) {
  const date = parseISODate(iso);
  const month = date.getMonth() + 1;
  let dayOfMonth = date.getDate();
  if (month === 2 && dayOfMonth === 29) dayOfMonth = 28;
  let index = dayOfMonth;
  for (let monthBefore = 1; monthBefore < month; monthBefore += 1) {
    index += PLAN_MONTH_LENGTHS[monthBefore - 1];
  }
  return index;
}

export function formatLongDate(iso) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parseISODate(iso));
}

export function formatShortDate(iso) {
  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parseISODate(iso));
}

export function formatDayMonth(iso) {
  return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "long" }).format(parseISODate(iso));
}

export function formatWeekdayDate(iso) {
  return new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short" }).format(
    parseISODate(iso)
  );
}

export function formatPlanDate(monthNumber, dayOfMonth) {
  return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "long" }).format(
    new Date(2026, monthNumber - 1, dayOfMonth)
  );
}

export function formatPlanDateShort(monthNumber, dayOfMonth) {
  return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" }).format(
    new Date(2026, monthNumber - 1, dayOfMonth)
  );
}

export function formatMonthYear(iso) {
  return new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(parseISODate(iso));
}
