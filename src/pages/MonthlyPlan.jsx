import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import EmptyState from "../components/common/EmptyState";
import Loading from "../components/common/Loading";
import StatusBadge from "../components/common/StatusBadge";
import StartPlanModal from "../components/plan/StartPlanModal";
import { useData } from "../context/DataContext";
import { getPlanMonth } from "../data/readingPlan";
import { formatPlanDate, formatWeekdayDate } from "../utils/dateUtils";
import { dayStatusFromProgress } from "../utils/progressUtils";
import { scheduleByDayNumber } from "../utils/scheduleUtils";

export default function MonthlyPlan() {
  const { month } = useParams();
  const { enrollment, progress, dataLoading } = useData();
  const [modalOpen, setModalOpen] = useState(false);
  const planMonth = getPlanMonth(month);
  const scheduleMap = useMemo(
    () => (enrollment ? scheduleByDayNumber(enrollment) : null),
    [enrollment]
  );

  if (dataLoading) return <Loading label="Opening the month…" />;

  if (!planMonth) {
    return (
      <div className="selah-card">
        <EmptyState
          icon="bi-calendar-x"
          title="That month is not in the plan"
          action={
            <Link to="/plan" className="btn btn-selah">
              Back to the plan
            </Link>
          }
        >
          Choose a month from January to December.
        </EmptyState>
      </div>
    );
  }

  const completed = planMonth.days.filter(
    (day) => dayStatusFromProgress(day, progress).status === "completed"
  ).length;

  return (
    <>
      <Link to="/plan" className="back-link">
        <i className="bi bi-arrow-left" aria-hidden="true" /> All months
      </Link>
      <div className="page-heading mt-2">
        <p className="eyebrow mb-1">Month {String(planMonth.month).padStart(2, "0")} of 12</p>
        <h1 className="mb-1">{planMonth.name}</h1>
        <p className="lead-text mb-0">{planMonth.header}</p>
      </div>

      <section className="selah-card mb-4 d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div className="d-flex flex-wrap align-items-center gap-3">
          <span className="day-chip">
            <i className="bi bi-calendar-check me-1" aria-hidden="true" /> {completed} of{" "}
            {planMonth.days.length} days complete
          </span>
          <span className="small text-muted-2">
            {enrollment
              ? "Your dates in this month follow your plan start."
              : "Start the plan to mark days complete and keep reflections."}
          </span>
        </div>
        {!enrollment && (
          <button type="button" className="btn btn-selah btn-sm" onClick={() => setModalOpen(true)}>
            Start your plan
          </button>
        )}
      </section>

      <div className="reading-list">
        {planMonth.days.map((day) => {
          const status = dayStatusFromProgress(day, progress).status;
          const scheduled = scheduleMap?.get(day.dayNumber)?.scheduledDate;
          return (
            <Link key={day.dayNumber} to={`/read/${day.dayNumber}`} className="selah-card reading-row">
              <span className="reading-day-badge" aria-hidden="true">
                <small>{planMonth.name.slice(0, 3)}</small>
                {day.day}
              </span>
              <span className="reading-main">
                <span className="reading-refs">{day.reading}</span>
                <span className="reading-sub">
                  Plan date: {formatPlanDate(planMonth.month, day.day)}
                  {scheduled ? ` · Your date: ${formatWeekdayDate(scheduled)}` : ""}
                </span>
              </span>
              <StatusBadge status={status} small />
              <i className="bi bi-chevron-right text-muted-2 reading-chevron" aria-hidden="true" />
            </Link>
          );
        })}
      </div>

      <StartPlanModal open={modalOpen} onClose={() => setModalOpen(false)} currentEnrollment={enrollment} />
    </>
  );
}
