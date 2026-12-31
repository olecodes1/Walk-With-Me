import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import EmptyState from "../components/common/EmptyState";
import Loading from "../components/common/Loading";
import StatusBadge from "../components/common/StatusBadge";
import StartPlanModal from "../components/plan/StartPlanModal";
import BibleSiteModal from "../components/reading/BibleSiteModal";
import { useData } from "../context/DataContext";
import { getPlanDay, getPlanMonth } from "../data/readingPlan";
import { reflectionPromptsForDay } from "../data/reflectionPrompts";
import { formatLongDate, formatPlanDate, formatShortDate } from "../utils/dateUtils";
import { readingSiteName, readingSiteUrl, translationName } from "../utils/preferences";
import { dayStatusFromProgress, passageKey } from "../utils/progressUtils";
import { scheduleByDayNumber } from "../utils/scheduleUtils";

const SITE_SHORT_NAMES = { youversion: "YouVersion", biblegateway: "Bible Gateway" };

export default function ReadingDetail() {
  const { dayNumber } = useParams();
  const {
    preferences,
    enrollment,
    progress,
    journal,
    dataLoading,
    dataReady,
    refresh,
    updatePreferences,
    saveEntry,
    removeEntry,
    setPassageStatus,
    setDayProgress,
  } = useData();

  const planDay = getPlanDay(dayNumber);
  const [busyKey, setBusyKey] = useState("");
  const [actionError, setActionError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [sitePromptRef, setSitePromptRef] = useState("");

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [prayer, setPrayer] = useState("");
  const [saveState, setSaveState] = useState("idle");
  const [saveMessage, setSaveMessage] = useState("");

  const existingEntry = useMemo(
    () => (planDay ? journal.find((entry) => entry.planDay === planDay.dayNumber) || null : null),
    [journal, planDay]
  );

  const prompts = useMemo(() => reflectionPromptsForDay(planDay), [planDay]);

  const scheduledDate = useMemo(() => {
    if (!enrollment || !planDay) return null;
    return scheduleByDayNumber(enrollment).get(planDay.dayNumber)?.scheduledDate || null;
  }, [enrollment, planDay]);

  useEffect(() => {
    if (!planDay) return;
    setTitle(existingEntry?.title || "");
    setBody(existingEntry?.body || "");
    setPrayer(existingEntry?.prayer || "");
    // Only refill the form when the day or the saved entry changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planDay?.dayNumber, existingEntry?.id]);

  useEffect(() => {
    setSaveState("idle");
    setSaveMessage("");
    setActionError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planDay?.dayNumber]);

  if (dataLoading) return <Loading label="Opening the reading…" />;

  if (!dataReady) {
    return (
      <div className="selah-card">
        <EmptyState
          icon="bi-cloud-slash"
          title="We could not load this reading"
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

  if (!planDay) {
    return (
      <div className="selah-card">
        <EmptyState
          icon="bi-book"
          title="That reading is not in the plan"
          action={
            <Link to="/plan" className="btn btn-selah">
              Browse the plan
            </Link>
          }
        >
          The plan has 365 days, from day 1 to day 365.
        </EmptyState>
      </div>
    );
  }

  const status = dayStatusFromProgress(planDay, progress);
  const planMonth = getPlanMonth(planDay.month);
  const referenceText = planDay.references.map((item) => item.reference).join("; ");
  const dayDone = status.status === "completed";

  const markEdited = () => {
    if (saveState === "saved" || saveState === "error") {
      setSaveState("idle");
      setSaveMessage("");
    }
  };

  const togglePassage = async (sequence) => {
    if (!enrollment) return;
    const key = passageKey(planDay.dayNumber, sequence);
    const current = progress[key]?.status || "not_started";
    setBusyKey(key);
    setActionError("");
    try {
      await setPassageStatus(planDay.dayNumber, sequence, current === "completed" ? "not_started" : "completed");
    } catch (err) {
      setActionError(err?.message || "Could not save your progress.");
    } finally {
      setBusyKey("");
    }
  };

  const toggleDay = async () => {
    if (!enrollment) return;
    if (dayDone && !window.confirm("Mark every passage in this day as not started?")) return;
    setBusyKey("day");
    setActionError("");
    try {
      await setDayProgress(planDay.dayNumber, dayDone ? "not_started" : "completed");
    } catch (err) {
      setActionError(err?.message || "Could not save your progress.");
    } finally {
      setBusyKey("");
    }
  };

  const handleSaveEntry = async (event) => {
    event.preventDefault();
    if (!enrollment) return;
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    const cleanPrayer = prayer.trim();
    if (!cleanTitle && !cleanBody && !cleanPrayer) {
      setSaveState("error");
      setSaveMessage("Write a title, a reflection or a prayer before saving.");
      return;
    }
    setSaveState("saving");
    setSaveMessage("");
    try {
      await saveEntry({
        id: existingEntry?.id,
        planDay: planDay.dayNumber,
        title: cleanTitle,
        body: cleanBody,
        prayer: cleanPrayer,
      });
      setSaveState("saved");
      setSaveMessage("Saved to your journal.");
    } catch (err) {
      setSaveState("error");
      setSaveMessage(err?.message || "Could not save your reflection.");
    }
  };

  const chosenSite = readingSiteName(preferences.readingSite) ? preferences.readingSite : "";
  const chosenSiteName = SITE_SHORT_NAMES[chosenSite] || "Bible Gateway";

  const handleSiteSelect = (siteId) => {
    const reference = sitePromptRef;
    setSitePromptRef("");
    // Open the page first, inside the click, so the browser does not block it.
    window.open(readingSiteUrl(siteId, reference, preferences.preferredTranslation), "_blank", "noopener,noreferrer");
    updatePreferences({ readingSite: siteId }).catch(() => {});
  };

  const handleDeleteEntry = async () => {
    if (!existingEntry) return;
    if (!window.confirm("Delete this reflection? This cannot be undone.")) return;
    try {
      await removeEntry(existingEntry.id);
      setTitle("");
      setBody("");
      setPrayer("");
      setSaveState("idle");
      setSaveMessage("Reflection deleted.");
    } catch (err) {
      setSaveState("error");
      setSaveMessage(err?.message || "Could not delete the reflection.");
    }
  };

  return (
    <>
      <Link to={`/plan/${planDay.month}`} className="back-link">
        <i className="bi bi-arrow-left" aria-hidden="true" /> {planMonth?.name || "Month"} readings
      </Link>

      <div className="page-heading mt-2">
        <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
          <p className="eyebrow mb-0">
            Day {planDay.dayNumber} of 365 · {formatPlanDate(planDay.month, planDay.day)}
          </p>
          <StatusBadge status={status.status} small />
        </div>
        <h1 className="reading-title mb-2">{referenceText}</h1>
        <p className="lead-text mb-0">
          {enrollment && scheduledDate
            ? `Your scheduled date: ${formatLongDate(scheduledDate)}`
            : "Read at your own pace."}
        </p>
        {planMonth && (
          <p className="small text-muted-2 mb-0 mt-1">
            <i className="bi bi-quote me-1" aria-hidden="true" />
            {planMonth.header}
          </p>
        )}
      </div>

      {actionError && (
        <div className="alert alert-danger py-2 small" role="alert">
          {actionError}
        </div>
      )}

      <div className="reading-layout">
        <div className="reading-main-col">
          <section className="selah-card mb-4">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
              <h2 className="h6 mb-0">Passages</h2>
              <span className="small text-muted-2">
                {status.completed} of {status.total} read
              </span>
            </div>

            <div>
              {planDay.references.map((reference) => {
                const key = passageKey(planDay.dayNumber, reference.sequence);
                const passageStatus = progress[key]?.status || "not_started";
                const isDone = passageStatus === "completed";
                return (
                  <div className="passage-row" key={reference.sequence}>
                    <span className="passage-index" aria-hidden="true">
                      {reference.sequence}
                    </span>
                    <span className="passage-ref">{reference.reference}</span>
                    <span className="passage-actions">
                      {chosenSite ? (
                        <a
                          className="link-online"
                          href={readingSiteUrl(
                            chosenSite,
                            reference.reference,
                            preferences.preferredTranslation
                          )}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Read on {chosenSiteName} <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          className="link-online link-online-btn"
                          onClick={() => setSitePromptRef(reference.reference)}
                        >
                          Read online <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
                        </button>
                      )}
                      {enrollment ? (
                        <button
                          type="button"
                          className={`btn btn-sm ${isDone ? "btn-soft" : "btn-selah-outline"}`}
                          onClick={() => togglePassage(reference.sequence)}
                          disabled={busyKey === key}
                          aria-pressed={isDone}
                        >
                          <i className={`bi ${isDone ? "bi-check-circle-fill" : "bi-circle"} me-1`} aria-hidden="true" />
                          {isDone ? "Read" : "Mark read"}
                        </button>
                      ) : (
                        <StatusBadge status="not_started" small />
                      )}
                    </span>
                  </div>
                );
              })}
            </div>

            {enrollment ? (
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3 pt-3 border-top-selah">
                <span className="small text-muted-2">
                  <i className="bi bi-info-circle me-1" aria-hidden="true" />
                  {chosenSite
                    ? `Readings open on ${readingSiteName(chosenSite)} in ${translationName(preferences.preferredTranslation)}. Change this in Settings.`
                    : "Choose a Bible website or app for your online readings. You can change it in Settings."}
                </span>
                {dayDone ? (
                  <button
                    type="button"
                    className="btn btn-selah-outline btn-sm"
                    onClick={toggleDay}
                    disabled={busyKey === "day"}
                  >
                    <i className="bi bi-arrow-counterclockwise me-1" aria-hidden="true" />
                    {busyKey === "day" ? "Saving…" : "Reset day"}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-selah btn-sm"
                    onClick={toggleDay}
                    disabled={busyKey === "day"}
                  >
                    <i className="bi bi-check2-all me-1" aria-hidden="true" />
                    {busyKey === "day" ? "Saving…" : "Mark whole day complete"}
                  </button>
                )}
              </div>
            ) : (
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3 pt-3 border-top-selah">
                <span className="small text-muted-2">
                  Start your plan to track progress and save reflections.
                </span>
                <button type="button" className="btn btn-selah btn-sm" onClick={() => setModalOpen(true)}>
                  Start your plan
                </button>
              </div>
            )}
          </section>

          {enrollment && (
            <section className="selah-card">
              <div className="d-flex justify-content-between align-items-center gap-2 flex-wrap mb-1">
                <h2 className="h6 mb-0">
                  <i className="bi bi-pencil-square me-2" aria-hidden="true" />
                  My reflection
                </h2>
                {existingEntry && (
                  <span className="small text-muted-2">
                    Last saved {formatShortDate(String(existingEntry.updatedAt).slice(0, 10))}
                  </span>
                )}
              </div>
              <p className="small text-muted-2 mb-3">
                Private to you. Write what you notice, what you learn and how you want to pray.
              </p>

              <form onSubmit={handleSaveEntry}>
                <label htmlFor="reflection-title" className="form-label small fw-semibold">
                  Title <span className="text-muted-2 fw-normal">(optional)</span>
                </label>
                <input
                  id="reflection-title"
                  type="text"
                  className="form-control mb-3"
                  placeholder="A short title for today"
                  value={title}
                  maxLength={120}
                  onChange={(event) => {
                    setTitle(event.target.value);
                    markEdited();
                  }}
                />

                <label htmlFor="reflection-body" className="form-label small fw-semibold">
                  What stood out?
                </label>
                <textarea
                  id="reflection-body"
                  className="form-control mb-3"
                  rows={5}
                  placeholder="God showed me…"
                  value={body}
                  onChange={(event) => {
                    setBody(event.target.value);
                    markEdited();
                  }}
                />

                <label htmlFor="reflection-prayer" className="form-label small fw-semibold">
                  Prayer
                </label>
                <textarea
                  id="reflection-prayer"
                  className="form-control mb-3"
                  rows={3}
                  placeholder="Lord, help me to…"
                  value={prayer}
                  onChange={(event) => {
                    setPrayer(event.target.value);
                    markEdited();
                  }}
                />

                <div className="d-flex flex-wrap align-items-center gap-3">
                  <button type="submit" className="btn btn-selah" disabled={saveState === "saving"}>
                    {saveState === "saving" ? "Saving…" : existingEntry ? "Save changes" : "Save reflection"}
                  </button>
                  {existingEntry && (
                    <button type="button" className="btn btn-link danger-link p-0 small" onClick={handleDeleteEntry}>
                      Delete reflection
                    </button>
                  )}
                  {saveMessage && (
                    <span
                      className={`small ${saveState === "error" ? "text-danger" : "saved-note"}`}
                      role="status"
                    >
                      {saveMessage}
                    </span>
                  )}
                </div>
              </form>
            </section>
          )}
        </div>

        <aside className="reading-side-col">
          <section className="selah-card mb-4">
            <p className="eyebrow mb-1">Reflection prompts</p>
            <h2 className="h6 mb-3">Questions to sit with</h2>
            <p className="small text-muted-2 mb-2">For {referenceText}</p>
            <ol className="prompt-list mb-0 ps-3">
              {prompts.map((prompt) => (
                <li key={prompt}>{prompt}</li>
              ))}
            </ol>
          </section>
          <section className="selah-card">
            <p className="eyebrow mb-1">A gentle tip</p>
            <p className="small text-muted-2 mb-0">
              Read slowly. You do not need to finish everything at once. A single verse can be enough for
              today.
            </p>
          </section>
        </aside>
      </div>

      <StartPlanModal open={modalOpen} onClose={() => setModalOpen(false)} currentEnrollment={enrollment} />
      <BibleSiteModal
        open={Boolean(sitePromptRef)}
        reference={sitePromptRef}
        onSelect={handleSiteSelect}
        onClose={() => setSitePromptRef("")}
      />
    </>
  );
}
