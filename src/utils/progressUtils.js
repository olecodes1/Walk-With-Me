import { PLAN_DAYS, PLAN_MONTHS, getPlanDay } from "../data/readingPlan";
import { addDaysISO, todayISO } from "./dateUtils";
import { scheduleForEnrollment } from "./scheduleUtils";

export function passageKey(dayNumber, sequence) {
  return `${dayNumber}:${sequence}`;
}

/** Status of one reading day, derived from its passage records. */
export function dayStatusFromProgress(planDay, progressMap) {
  if (!planDay) return { status: "not_started", completed: 0, total: 0 };
  const statuses = planDay.references.map(
    (reference) => progressMap?.[passageKey(planDay.dayNumber, reference.sequence)]?.status || "not_started"
  );
  const completed = statuses.filter((status) => status === "completed").length;
  const total = statuses.length;
  if (completed === total) return { status: "completed", completed, total };
  if (statuses.some((status) => status === "completed" || status === "in_progress")) {
    return { status: "in_progress", completed, total };
  }
  return { status: "not_started", completed: 0, total };
}

/** A streak of this many days or more earns a glowing flame. */
export const HOT_STREAK_DAYS = 3;

export function streakIsHot(streak) {
  return streak >= HOT_STREAK_DAYS;
}

export function dayStatusLabel(status) {
  if (status === "completed") return "Completed";
  if (status === "in_progress") return "In progress";
  return "Not started";
}

/** Plan-wide progress summary: status counts plus a month-by-month breakdown. */
export function summarizeProgress(progressMap) {
  const byStatus = { completed: 0, in_progress: 0, not_started: 0 };
  const byMonth = {};
  for (const month of PLAN_MONTHS) {
    byMonth[month.month] = {
      total: month.days.length,
      completed: 0,
      inProgress: 0,
      references: 0,
    };
  }
  for (const day of PLAN_DAYS) {
    byMonth[day.month].references += day.references.length;
    const { status } = dayStatusFromProgress(day, progressMap);
    byStatus[status] += 1;
    if (status === "completed") byMonth[day.month].completed += 1;
    if (status === "in_progress") byMonth[day.month].inProgress += 1;
  }
  const total = PLAN_DAYS.length;
  return {
    total,
    byStatus,
    byMonth,
    completedDays: byStatus.completed,
    inProgressDays: byStatus.in_progress,
    percentage: total ? Math.round((byStatus.completed / total) * 100) : 0,
  };
}

/** Completed days that fall in one calendar month of a reader's schedule. */
export function calendarMonthStats(enrollment, progressMap, today = todayISO()) {
  const stats = { completed: 0, missed: 0, upcoming: 0, total: 0 };
  if (!enrollment) return stats;
  const monthPrefix = today.slice(0, 7);
  for (const item of scheduleForEnrollment(enrollment)) {
    if (!item.scheduledDate.startsWith(monthPrefix)) continue;
    const day = getPlanDay(item.dayNumber);
    if (!day) continue;
    const { status } = dayStatusFromProgress(day, progressMap);
    stats.total += 1;
    if (status === "completed") stats.completed += 1;
    else if (item.scheduledDate < today) stats.missed += 1;
    else stats.upcoming += 1;
  }
  return stats;
}

/**
 * Consecutive completed days up to today. Today counts when it is complete;
 * otherwise the streak is counted up to yesterday so the day is not lost early.
 */
export function calculateStreak(enrollment, progressMap, today = todayISO()) {
  if (!enrollment) return 0;
  const statusByDate = new Map();
  for (const item of scheduleForEnrollment(enrollment)) {
    const day = getPlanDay(item.dayNumber);
    statusByDate.set(item.scheduledDate, dayStatusFromProgress(day, progressMap).status);
  }
  if (statusByDate.size === 0) return 0;
  let cursor = today;
  if (statusByDate.get(cursor) !== "completed") cursor = addDaysISO(today, -1);
  let streak = 0;
  while (statusByDate.get(cursor) === "completed") {
    streak += 1;
    cursor = addDaysISO(cursor, -1);
  }
  return streak;
}
