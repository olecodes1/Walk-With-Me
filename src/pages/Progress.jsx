import { useMemo, useState } from "react";
import EmptyState from "../components/common/EmptyState";
import Loading from "../components/common/Loading";
import ProgressBar from "../components/common/ProgressBar";
import StartPlanModal from "../components/plan/StartPlanModal";
import MonthlyChart from "../components/progress/MonthlyChart";
import { useData } from "../context/DataContext";
import { formatShortDate, todayISO } from "../utils/dateUtils";
import { calculateStreak, streakIsHot, summarizeProgress } from "../utils/progressUtils";
import { enrollmentEndDate, startModeLabel } from "../utils/scheduleUtils";

export default function Progress() {
  const { enrollment, progress, dataLoading, dataReady, refresh } = useData();
  const [modalOpen, setModalOpen] = useState(false);
  const summary = useMemo(() => summarizeProgress(progress), [progress]);
  const streak = useMemo(
    () => calculateStreak(enrollment, progress, todayISO()),
    [enrollment, progress]
  );

  if (dataLoading) return <Loading label="Counting your days…" />;

  if (!dataReady) {
    return (
      <div className="selah-card">
        <EmptyState
          icon="bi-cloud-slash"
          title="We could not load your progress"
          action={
            <button type="button" className="btn btn-selah" onClick={refresh}>
              Try again
            </button>
          }
        >
          Check your connection and try again.
        </EmptyState>
      </div>
    );
  }

  return (
    <>
      <div className="page-heading">
        <p className="eyebrow mb-1">Progress</p>
        <h1 className="mb-1">Your reading journey</h1>
        <p className="lead-text mb-0">
          A steady view of the days you have read. No pressure, no competition.
        </p>
      </div>

      {!enrollment ? (
        <div className="selah-card">
          <EmptyState
            icon="bi-graph-up-arrow"
            title="Progress starts with your first reading"
            action={
              <button type="button" className="btn btn-selah" onClick={() => setModalOpen(true)}>
                Start your plan
              </button>
            }
          >
            Choose a start date and Walk With Me will track every reading day with you.
          </EmptyState>
        </div>
      ) : (
        <>
          <section className="selah-card mb-4">
            <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-2">
              <div>
                <p className="eyebrow mb-1">Your journey</p>
                <h2 className="h5 mb-1">{summary.percentage}% of the plan complete</h2>
                <p className="small text-muted-2 mb-0">
                  Started {formatShortDate(enrollment.startedOn)} · {startModeLabel(enrollment.startMode)} ·
                  Ends {formatShortDate(enrollmentEndDate(enrollment))}
                </p>
              </div>
              <span className="big-percent">{summary.percentage}%</span>
            </div>
            <ProgressBar value={summary.percentage} label="Plan completion" />
          </section>

          <div className="stat-grid stat-grid-wide mb-4">
            <div className="selah-card stat-card">
              <span className="stat-icon" aria-hidden="true">
                <i className="bi bi-check2-circle" />
              </span>
              <div className="stat-value">{summary.completedDays}</div>
              <div className="stat-label">Days completed</div>
            </div>
            <div className="selah-card stat-card">
              <span className="stat-icon" aria-hidden="true">
                <i className="bi bi-circle-half" />
              </span>
              <div className="stat-value">{summary.byStatus.in_progress}</div>
              <div className="stat-label">Partially read</div>
            </div>
            <div className="selah-card stat-card">
              <span className="stat-icon" aria-hidden="true">
                <i className="bi bi-circle" />
              </span>
              <div className="stat-value">{summary.byStatus.not_started}</div>
              <div className="stat-label">Not started</div>
            </div>
            <div className={`selah-card stat-card ${streakIsHot(streak) ? "streak-hot-card" : ""}`}>
              <span className={`stat-icon ${streakIsHot(streak) ? "streak-hot-icon" : ""}`} aria-hidden="true">
                <i className={`bi bi-fire ${streakIsHot(streak) ? "streak-flame" : ""}`} />
              </span>
              <div className="stat-value">{streak}</div>
              <div className="stat-label">
                Day streak{streakIsHot(streak) ? " · on fire" : ""}
              </div>
            </div>
          </div>

          <section className="selah-card mb-4">
            <p className="eyebrow mb-1">Monthly overview</p>
            <h2 className="h5 mb-3">Days completed each month</h2>
            <MonthlyChart byMonth={summary.byMonth} />
            <p className="small text-muted-2 mb-0 mt-3">
              Month totals follow the reading plan (January to December), not the date on which you read
              them. A passed day is never locked, so you can always catch up.
            </p>
          </section>
        </>
      )}

      <StartPlanModal open={modalOpen} onClose={() => setModalOpen(false)} currentEnrollment={enrollment} />
    </>
  );
}
