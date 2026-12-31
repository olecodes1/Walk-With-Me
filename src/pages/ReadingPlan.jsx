import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Loading from "../components/common/Loading";
import ProgressBar from "../components/common/ProgressBar";
import StartPlanModal from "../components/plan/StartPlanModal";
import { useData } from "../context/DataContext";
import { PLAN_META, PLAN_MONTHS } from "../data/readingPlan";
import { formatShortDate } from "../utils/dateUtils";
import { summarizeProgress } from "../utils/progressUtils";
import { enrollmentEndDate, startModeLabel } from "../utils/scheduleUtils";

export default function ReadingPlan() {
  const { enrollment, progress, dataLoading } = useData();
  const [modalOpen, setModalOpen] = useState(false);
  const summary = useMemo(() => summarizeProgress(progress), [progress]);

  if (dataLoading) return <Loading label="Opening the plan…" />;

  return (
    <>
      <div className="page-heading">
        <p className="eyebrow mb-1">Reading plan</p>
        <h1 className="mb-1">365 days through the Bible</h1>
        <p className="lead-text mb-0">{PLAN_META.description}</p>
      </div>

      <section className="selah-card mb-4 plan-banner">
        <div className="row g-4 align-items-center">
          <div className="col-lg-8">
            <p className="eyebrow mb-1">{enrollment ? "Your journey" : "Not started yet"}</p>
            {enrollment ? (
              <>
                <h2 className="h5 mb-2">{summary.completedDays} of 365 days complete</h2>
                <ProgressBar value={summary.percentage} label="Plan progress" />
                <p className="small text-muted-2 mb-0 mt-2">
                  Started {formatShortDate(enrollment.startedOn)} · {startModeLabel(enrollment.startMode)} ·
                  Ends {formatShortDate(enrollmentEndDate(enrollment))}
                </p>
              </>
            ) : (
              <>
                <h2 className="h5 mb-1">Start whenever you are ready</h2>
                <p className="text-muted-2 mb-0">
                  Choose the date and whether day one is today's place in the plan or 1 January's reading.
                  You can browse every month below first.
                </p>
              </>
            )}
          </div>
          <div className="col-lg-4 d-flex flex-column flex-lg-row gap-2 justify-content-lg-end">
            <button type="button" className="btn btn-selah" onClick={() => setModalOpen(true)}>
              <i className={`bi ${enrollment ? "bi-sliders" : "bi-play-fill"} me-1`} aria-hidden="true" />
              {enrollment ? "Change start" : "Start your plan"}
            </button>
            {enrollment && (
              <Link to="/progress" className="btn btn-selah-outline">
                View progress
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="month-grid">
        {PLAN_MONTHS.map((month) => {
          const stats = summary.byMonth[month.month];
          const percent = Math.round((stats.completed / stats.total) * 100);
          return (
            <Link key={month.month} to={`/plan/${month.month}`} className="selah-card month-card">
              <span className="d-flex justify-content-between align-items-center">
                <span className="month-number">Month {String(month.month).padStart(2, "0")}</span>
                <span className="month-days">{month.days.length} days</span>
              </span>
              <h2 className="month-name mb-0">{month.name}</h2>
              <p className="month-theme mb-0">{month.header}</p>
              <span className="month-footer">
                <span className="d-flex justify-content-between small text-muted-2 mb-2">
                  <span>
                    {stats.completed} of {stats.total} days
                  </span>
                  <span>{percent}%</span>
                </span>
                <ProgressBar value={percent} label={`${month.name} progress`} height={7} />
                <span className="month-open-link mt-3">
                  View readings <i className="bi bi-arrow-right" aria-hidden="true" />
                </span>
              </span>
            </Link>
          );
        })}
      </div>

      <StartPlanModal open={modalOpen} onClose={() => setModalOpen(false)} currentEnrollment={enrollment} />
    </>
  );
}
