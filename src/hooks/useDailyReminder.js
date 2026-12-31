import { useEffect, useRef } from "react";
import { useData } from "../context/DataContext";
import { getPlanDay } from "../data/readingPlan";
import {
  delayUntilNext,
  notificationPermission,
  showAppNotification,
} from "../services/reminderService";
import { todayISO } from "../utils/dateUtils";
import { dayStatusFromProgress } from "../utils/progressUtils";
import { planDayForToday } from "../utils/scheduleUtils";

const LAST_NOTIFIED_KEY = "selah:lastNotified";

/**
 * Schedules one local reminder a day at the chosen time while Walk With Me is open.
 * A reminder opens today's reading when clicked.
 */
export default function useDailyReminder() {
  const { preferences, enrollment, progress } = useData();
  const progressRef = useRef(progress);
  const enrollmentRef = useRef(enrollment);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    enrollmentRef.current = enrollment;
  }, [enrollment]);

  useEffect(() => {
    if (!preferences.reminderEnabled) return undefined;
    if (notificationPermission() !== "granted") return undefined;

    let timerId;
    let cancelled = false;

    const arm = () => {
      timerId = window.setTimeout(async () => {
        if (cancelled) return;
        try {
          const today = todayISO();
          const activeEnrollment = enrollmentRef.current;
          const info = activeEnrollment ? planDayForToday(activeEnrollment, today) : null;
          let alreadyNotified = false;
          try {
            alreadyNotified = localStorage.getItem(LAST_NOTIFIED_KEY) === today;
          } catch (error) {
            alreadyNotified = false;
          }
          if (info && !alreadyNotified) {
            const day = getPlanDay(info.dayNumber);
            if (day && dayStatusFromProgress(day, progressRef.current).status !== "completed") {
              const referenceText = day.references.map((item) => item.reference).join("; ");
              await showAppNotification("Time for today's walk", {
                body: `${referenceText} · Day ${info.dayNumber} of 365`,
                tag: "selah-daily",
                data: { url: `/read/${day.dayNumber}` },
              });
              try {
                localStorage.setItem(LAST_NOTIFIED_KEY, today);
              } catch (error) {
                /* ignore storage errors */
              }
            }
          }
        } finally {
          if (!cancelled) arm();
        }
      }, delayUntilNext(preferences.reminderTime));
    };

    arm();
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [preferences.reminderEnabled, preferences.reminderTime]);
}
