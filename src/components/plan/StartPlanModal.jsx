import { useEffect, useState } from "react";
import { useData } from "../../context/DataContext";
import { getPlanDay } from "../../data/readingPlan";
import { addDaysISO, formatDayMonth, formatShortDate, todayISO } from "../../utils/dateUtils";
import { firstPlanDayNumber } from "../../utils/scheduleUtils";

const OPTIONS = [
  {
    id: "calendar",
    icon: "bi-bookmark-heart",
    title: "Continue from my start date",
    helper: "Start where the calendar is today.",
  },
  {
    id: "fresh",
    icon: "bi-arrow-counterclockwise",
    title: "Start from 1 January",
    helper: "Read the plan from day 1, whatever the date.",
  },
];

export default function StartPlanModal({ open, onClose, currentEnrollment = null }) {
  const { startPlan } = useData();
  const [startedOn, setStartedOn] = useState(todayISO());
  const [startMode, setStartMode] = useState("calendar");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setStartedOn(currentEnrollment?.startedOn || todayISO());
    setStartMode(currentEnrollment?.startMode || "calendar");
    setError("");
    setSaving(false);
  }, [open, currentEnrollment?.startedOn, currentEnrollment?.startMode]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (event) => {
      if (event.key === "Escape" && !saving) onClose();
    };
    document.addEventListener("keydown", handleKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, saving, onClose]);

  if (!open) return null;

  const endDate = startedOn ? addDaysISO(startedOn, 364) : "";

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!startedOn) {
      setError("Choose a start date.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await startPlan({ startedOn, startMode });
      onClose();
    } catch (err) {
      setError(err?.message || "Could not start the plan. Please try again.");
      setSaving(false);
    }
  };

  return (
    <div
      className="selah-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div className="selah-modal" role="dialog" aria-modal="true" aria-labelledby="start-plan-title">
        <div className="d-flex justify-content-between align-items-start gap-3 mb-2">
          <div>
            <p className="eyebrow mb-1">{currentEnrollment ? "Plan settings" : "Start your plan"}</p>
            <h2 id="start-plan-title" className="h4 mb-1">
              {currentEnrollment ? "Change your start" : "When would you like to begin?"}
            </h2>
            <p className="text-muted-2 small mb-0">
              Choose a start date and how the readings should line up with it.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} disabled={saving} aria-label="Close">
            <i className="bi bi-x-lg" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-3">
          <label className="form-label fw-semibold small" htmlFor="start-date">
            Start date
          </label>
          <input
            id="start-date"
            type="date"
            className="form-control mb-3"
            value={startedOn}
            onChange={(event) => setStartedOn(event.target.value)}
            required
          />

          <div className="d-grid gap-2 mb-3">
            {OPTIONS.map((option) => {
              const firstDay = startedOn ? getPlanDay(firstPlanDayNumber(startedOn, option.id)) : null;
              const referenceText = firstDay
                ? firstDay.references.map((item) => item.reference).join("; ")
                : "";
              const selected = startMode === option.id;
              return (
                <button
                  type="button"
                  key={option.id}
                  className={`start-option ${selected ? "selected" : ""}`}
                  onClick={() => setStartMode(option.id)}
                  aria-pressed={selected}
                >
                  <span className="d-flex align-items-start gap-3">
                    <span className="radio-dot mt-1" aria-hidden="true" />
                    <span className="flex-grow-1">
                      <span className="d-flex align-items-center gap-2 fw-semibold">
                        <i className={`bi ${option.icon}`} aria-hidden="true" /> {option.title}
                      </span>
                      <span className="d-block small text-muted-2 mt-1">{option.helper}</span>
                      {startedOn && firstDay && (
                        <span className="d-block small mt-2 start-example">
                          Start on {formatDayMonth(startedOn)}: your first reading is{" "}
                          <strong>{referenceText}</strong>. You finish on {formatShortDate(endDate)}.
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {currentEnrollment && (
            <p className="small text-muted-2 mb-3">
              <i className="bi bi-info-circle me-1" aria-hidden="true" />
              Changing the start changes your schedule. Days you already marked complete stay complete.
            </p>
          )}

          {error && (
            <div className="alert alert-danger py-2 small" role="alert">
              {error}
            </div>
          )}

          <div className="d-flex justify-content-end gap-2 flex-wrap">
            <button type="button" className="btn btn-selah-outline" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-selah" disabled={saving}>
              {saving ? "Saving…" : currentEnrollment ? "Save start" : "Start my 365 days"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
