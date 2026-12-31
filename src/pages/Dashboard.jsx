import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import EmptyState from "../components/common/EmptyState";
import Loading from "../components/common/Loading";
import ProgressBar from "../components/common/ProgressBar";
import StatusBadge from "../components/common/StatusBadge";
import StartPlanModal from "../components/plan/StartPlanModal";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { getPlanDay, getPlanMonth } from "../data/readingPlan";
import {
  formatLongDate,
  formatMonthYear,
  formatPlanDate,
  formatShortDate,
  todayISO,
} from "../utils/dateUtils";
import {
  calendarMonthStats,
  calculateStreak,
  dayStatusFromProgress,
  streakIsHot,
  summarizeProgress,
} from "../utils/progressUtils";
import {
  enrollmentEndDate,
  firstPlanDayNumber,
  planDayForToday,
  startModeLabel,
} from "../utils/scheduleUtils";

function greetingForNow() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function safeShortDate(value) {
  if (!value) return "";
  return formatShortDate(String(value).slice(0, 10));
}

export default function Dashboard() {
  const { user } = useAuth();
  const {
    enrollment,
    progress,
    journal,
    dataLoading,
    dataReady,
    dataError,
    refresh,
    setDayProgress,
  } = useData();
  const [modalOpen, setModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const today = todayISO();
  const firstName = (user?.name || "").trim().split(/\s+/)[0] || "friend";
  const todayInfo = enrollment ? planDayForToday(enrollment, today) : null;
  const todayDay = todayInfo ? getPlanDay(todayInfo.dayNumber) : null;
  const todayStatus = todayDay ? dayStatusFromProgress(todayDay, progress) : null;

  const summary = useMemo(() => summarizeProgress(progress), [progress]);
  const streak = useMemo(() => calculateStreak(enrollment, progress, today), [enrollment, progress, today]);
  const monthStats = useMemo(
    () => calendarMonthStats(enrollment, progress, today),
    [enrollment, progress, today]
  );

  if (dataLoading) return <Loading label="Preparing today's reading…" />;

  if (!dataReady) {
    return (
      <div className="selah-card">
        <EmptyState
          icon="bi-cloud-slash"
          title="We could not load your reading data"
          action={
            <button type="button" className="btn btn-selah" onClick={refresh}>
              Try again
            </button>
          }
        >
          {dataError || "Check your connection and try again."}
        </EmptyState>
      </div>
    );
  }

  const monthThought = todayDay ? getPlanMonth(todayDay.month) : null;
  const recentEntries = journal.slice(0, 3);

  const handleToggleToday = async () => {
    if (!todayDay) return;
    setBusy(true);
    setActionError("");
    try {
      await setDayProgress(
        todayDay.dayNumber,
        todayStatus.status === "completed" ? "not_started" : "completed"
      );
    } catch (err) {
      setActionError(err?.message || "Could not save your progress.");
    } finally {
      setBusy(false);
    }
  };

  const renderNoEnrollment = () => (
    <section className="selah-card today-card text-center py-5">
      <div className="position-relative mx-auto welcome-inner">
        <span className="welcome-icon" aria-hidden="true">
          <i className="bi bi-book-half" />
        </span>
        <p className="eyebrow">A year in the Word</p>
        <h2 className="h2 mb-3">Your one-year journey starts here</h2>
        <p className="text-muted-2 mb-4">
          Read the whole Bible in 365 days, one day at a time. You choose whether day one is today's
          place in the plan or 1 January's reading.
        </p>
        <div className="d-flex justify-content-center gap-2 flex-wrap">
          <button type="button" className="btn btn-selah btn-lg" onClick={() => setModalOpen(true)}>
            Start your plan <i className="bi bi-arrow-right ms-1" aria-hidden="true" />
          </button>
          <Link to="/plan" className="btn btn-selah-outline btn-lg">
            Browse the plan
          </Link>
        </div>
      </div>
    </section>
  );

  const renderOutsideWindow = () => {
    const notStartedYet = today < enrollment.startedOn;
    const firstDay = getPlanDay(firstPlanDayNumber(enrollment.startedOn, enrollment.startMode));
    const firstRefs = firstDay ? firstDay.references.map((item) => item.reference).join("; ") : "";
    return (
      <section className="selah-card today-card mb-4">
        <div className="position-relative">
          <p className="eyebrow mb-1">{notStartedYet ? "Coming up" : "Plan window ended"}</p>
          {notStartedYet ? (
            <>
              <h2 className="h2 mb-2">Your plan starts on {formatLongDate(enrollment.startedOn)}</h2>
              <p className="text-muted-2 mb-2">
                Your first reading will be <strong className="text-strong">{firstRefs}</strong>.
              </p>
              <p className="text-muted-2 small mb-4">
                You chose: {startModeLabel(enrollment.startMode)}. Your 365 days end on{" "}
                {formatShortDate(enrollmentEndDate(enrollment))}.
              </p>
            </>
          ) : (
            <>
              <h2 className="h2 mb-2">
                {summary.completedDays === 365
                  ? "You finished the whole plan. Well done."
                  : "Your 365-day window has ended"}
              </h2>
              <p className="text-muted-2 mb-4">
                You completed {summary.completedDays} of 365 days. You can start a new year at any time,
                and your completed readings stay saved.
              </p>
            </>
          )}
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-selah" onClick={() => setModalOpen(true)}>
              {notStartedYet ? "Change start date" : "Set a new start date"}
            </button>
            <Link to="/plan" className="btn btn-selah-outline">
              Browse the plan
            </Link>
          </div>
        </div>
      </section>
    );
  };

  return (
    <>
      <div className="page-heading">
        <p className="eyebrow mb-1">{formatLongDate(today)}</p>
        <h1 className="mb-1">
          {greetingForNow()}, {firstName}
        </h1>
        <p className="lead-text mb-0">Make space for the Word today.</p>
      </div>

      {!enrollment && renderNoEnrollment()}
      {enrollment && !todayInfo && renderOutsideWindow()}

      {enrollment && todayDay && todayStatus && (
        <>
          <section className="selah-card today-card mb-4">
            <div className="position-relative">
              <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                <span className="day-chip">
                  <i className="bi bi-book-half me-1" aria-hidden="true" /> Day {todayInfo.dayOfJourney} of 365
                </span>
                <span className="small text-muted-2">
                  Plan date: {formatPlanDate(todayDay.month, todayDay.day)}
                </span>
                <StatusBadge status={todayStatus.status} small />
              </div>
              <p className="eyebrow mb-1">Today's reading</p>
              <h2 className="today-reference">
                {todayDay.references.map((item) => item.reference).join("; ")}
              </h2>
              {monthThought && (
                <p className="text-muted-2 mb-4">
                  <i className="bi bi-quote me-1" aria-hidden="true" />
                  {monthThought.header}
                </p>
              )}
              {actionError && (
                <div className="alert alert-danger py-2 small" role="alert">
                  {actionError}
                </div>
              )}
              <div className="d-flex flex-wrap gap-2">
                <Link to={`/read/${todayDay.dayNumber}`} className="btn btn-selah">
                  Open reading <i className="bi bi-arrow-right ms-1" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  className={`btn ${todayStatus.status === "completed" ? "btn-soft" : "btn-selah-outline"}`}
                  onClick={handleToggleToday}
                  disabled={busy}
                >
                  <i
                    className={`bi ${
                      todayStatus.status === "completed" ? "bi-check-circle-fill" : "bi-check2"
                    } me-1`}
                    aria-hidden="true"
                  />
                  {busy
                    ? "Saving…"
                    : todayStatus.status === "completed"
                      ? "Completed · Undo"
                      : "Mark as read"}
                </button>
              </div>
            </div>
          </section>

          <div className="dashboard-grid cols-two mb-4">
            <section className="selah-card">
              <div className="d-flex justify-content-between align-items-start gap-3 mb-2">
                <div>
                  <p className="eyebrow mb-1">Yearly progress</p>
                  <h2 className="h5 mb-0">{summary.completedDays} of 365 days complete</h2>
                </div>
                <span className="big-percent">{summary.percentage}%</span>
              </div>
              <ProgressBar value={summary.percentage} label="Yearly progress" />
              {streakIsHot(streak) && (
                <p className="small streak-hot-text mb-0 mt-2">
                  <i className="bi bi-fire streak-flame me-1" aria-hidden="true" />
                  Your streak is glowing. Keep going, one day at a time.
                </p>
              )}
              <div className="d-flex flex-wrap gap-3 mt-3 small text-muted-2">
                <span className={streakIsHot(streak) ? "streak-hot-text" : ""}>
                  {streakIsHot(streak) && (
                    <i className="bi bi-fire streak-flame me-1" aria-hidden="true" />
                  )}
                  <strong className="text-strong">{streak}</strong> day streak
                </span>
                <span>
                  <strong className="text-strong">{365 - summary.completedDays}</strong> days to go
                </span>
                <span>
                  Started {formatShortDate(enrollment.startedOn)} · ends{" "}
                  {formatShortDate(enrollmentEndDate(enrollment))}
                </span>
              </div>
            </section>

            <section className="selah-card">
              <p className="eyebrow mb-1">This month</p>
              <h2 className="h5 mb-3">{formatMonthYear(today)}</h2>
              <div className="stat-grid">
                <div className="stat-tile">
                  <div className="value">{monthStats.completed}</div>
                  <div className="label">Completed</div>
                </div>
                <div className="stat-tile">
                  <div className="value">{monthStats.upcoming}</div>
                  <div className="label">Still to read</div>
                </div>
                <div className="stat-tile">
                  <div className="value">{monthStats.missed}</div>
                  <div className="label">Missed</div>
                </div>
              </div>
              <p className="small text-muted-2 mb-0 mt-3">
                Missed days are never locked. Open the plan and catch up any time.
              </p>
            </section>
          </div>

          <div className="dashboard-grid cols-two">
            <section className="selah-card">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h2 className="h6 mb-0">Recent reflections</h2>
                <Link to="/journal" className="small link-accent">
                  Open journal <i className="bi bi-arrow-right" aria-hidden="true" />
                </Link>
              </div>
              {recentEntries.length === 0 ? (
                <p className="small text-muted-2 mb-0">
                  Reflections you write will appear here. Open today's reading to begin.
                </p>
              ) : (
                <ul className="list-unstyled mb-0 reflection-list">
                  {recentEntries.map((entry) => {
                    const day = getPlanDay(entry.planDay);
                    return (
                      <li key={entry.id}>
                        <Link to={`/read/${entry.planDay}`} className="reflection-item">
                          <span className="reflection-title">
                            {entry.title || (day ? day.references[0].reference : "Reflection")}
                          </span>
                          <span className="reflection-snippet">
                            {entry.body || entry.prayer || "No text yet."}
                          </span>
                          <span className="reflection-meta">
                            {day ? `${day.references.map((item) => item.reference).join("; ")} · ` : ""}
                            {safeShortDate(entry.updatedAt)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="selah-card month-thought-card">
              <p className="eyebrow mb-1">This month's thought</p>
              {monthThought ? (
                <>
                  <h2 className="h5 mb-2">{monthThought.name}</h2>
                  <p className="thought-text">{monthThought.header}</p>
                  <Link to={`/plan/${monthThought.month}`} className="btn btn-selah-outline btn-sm mt-2">
                    View {monthThought.name}'s readings
                  </Link>
                </>
              ) : (
                <p className="small text-muted-2 mb-0">No reading scheduled for today.</p>
              )}
            </section>
          </div>
        </>
      )}

      <StartPlanModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        currentEnrollment={enrollment}
      />
    </>
  );
}
