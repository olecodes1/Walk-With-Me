import { addDaysISO, diffDaysISO, planIndexForISO, todayISO } from "./dateUtils";

export const START_MODES = [
  {
    id: "calendar",
    label: "Continue from my start date",
    shortLabel: "From my start date",
  },
  {
    id: "fresh",
    label: "Start from 1 January",
    shortLabel: "From 1 January",
  },
];

export function startModeLabel(mode) {
  return START_MODES.find((item) => item.id === mode)?.shortLabel || START_MODES[0].shortLabel;
}

/** Plan day number for the Nth day (offset 0 = start date) of an enrollment. */
export function planDayNumberForOffset(startedOn, startMode, offset) {
  if (startMode === "fresh") return offset + 1;
  const startIndex = planIndexForISO(startedOn);
  return ((startIndex - 1 + offset) % 365) + 1;
}

/**
 * Every plan day with the real date on which this reader will read it.
 * Both modes run for 365 days from the start date. The difference is where the
 * reader begins in the plan: on the calendar date (May 5 content) or at day 1
 * (1 January content).
 */
export function scheduleForEnrollment(enrollment) {
  const { startedOn, startMode } = enrollment;
  const days = [];
  for (let offset = 0; offset < 365; offset += 1) {
    days.push({
      dayNumber: planDayNumberForOffset(startedOn, startMode, offset),
      scheduledDate: addDaysISO(startedOn, offset),
      dayOfJourney: offset + 1,
    });
  }
  return days;
}

export function scheduleByDayNumber(enrollment) {
  const map = new Map();
  for (const item of scheduleForEnrollment(enrollment)) {
    map.set(item.dayNumber, item);
  }
  return map;
}

/** The reading scheduled for a real date, or null before the start / after the end. */
export function planDayForToday(enrollment, today = todayISO()) {
  if (!enrollment) return null;
  const offset = diffDaysISO(today, enrollment.startedOn);
  if (offset < 0 || offset >= 365) return null;
  return {
    dayNumber: planDayNumberForOffset(enrollment.startedOn, enrollment.startMode, offset),
    scheduledDate: today,
    dayOfJourney: offset + 1,
  };
}

export function enrollmentEndDate(enrollment) {
  return addDaysISO(enrollment.startedOn, 364);
}

/** Which plan day a reader starts on for a chosen start date and mode. */
export function firstPlanDayNumber(startedOn, startMode) {
  return startMode === "fresh" ? 1 : planIndexForISO(startedOn);
}
