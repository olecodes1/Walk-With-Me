import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import EmptyState from "../components/common/EmptyState";
import Loading from "../components/common/Loading";
import { useData } from "../context/DataContext";
import { getPlanDay } from "../data/readingPlan";
import { formatPlanDate, formatShortDate } from "../utils/dateUtils";

export default function Journal() {
  const { journal, dataLoading, dataReady, refresh, removeEntry } = useData();
  const [query, setQuery] = useState("");
  const [deleteError, setDeleteError] = useState("");

  const enriched = useMemo(
    () =>
      journal.map((entry) => {
        const day = getPlanDay(entry.planDay);
        return {
          ...entry,
          referenceText: day ? day.references.map((item) => item.reference).join("; ") : "Reading",
          planDateText: day ? formatPlanDate(day.month, day.day) : "",
        };
      }),
    [journal]
  );

  const needle = query.trim().toLowerCase();
  const filtered = needle
    ? enriched.filter((entry) =>
        [entry.title, entry.body, entry.prayer, entry.referenceText, entry.planDateText]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(needle))
      )
    : enriched;

  if (dataLoading) return <Loading label="Opening your journal…" />;

  if (!dataReady) {
    return (
      <div className="selah-card">
        <EmptyState
          icon="bi-cloud-slash"
          title="We could not load your journal"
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

  const handleDelete = async (entry) => {
    if (!window.confirm("Delete this reflection? This cannot be undone.")) return;
    setDeleteError("");
    try {
      await removeEntry(entry.id);
    } catch (err) {
      setDeleteError(err?.message || "Could not delete the reflection.");
    }
  };

  return (
    <>
      <div className="page-heading">
        <p className="eyebrow mb-1">Journal</p>
        <h1 className="mb-1">Reflections &amp; prayers</h1>
        <p className="lead-text mb-0">A private record of what you notice, learn and pray.</p>
      </div>

      {deleteError && (
        <div className="alert alert-danger py-2 small" role="alert">
          {deleteError}
        </div>
      )}

      {enriched.length > 0 && (
        <div className="selah-card mb-4 journal-search-card">
          <label htmlFor="journal-search" className="form-label small fw-semibold">
            Search your reflections
          </label>
          <div className="position-relative">
            <i className="bi bi-search search-icon" aria-hidden="true" />
            <input
              id="journal-search"
              type="search"
              className="form-control search-input"
              placeholder="Search by word, prayer or Bible book…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <p className="small text-muted-2 mb-0 mt-2">
            {needle
              ? `${filtered.length} of ${enriched.length} reflections match “${query.trim()}”.`
              : `${enriched.length} ${enriched.length === 1 ? "reflection" : "reflections"} saved.`}
          </p>
        </div>
      )}

      {enriched.length === 0 && (
        <div className="selah-card">
          <EmptyState
            icon="bi-journal-text"
            title="Your journal is waiting"
            action={
              <Link to="/" className="btn btn-selah">
                Go to today's reading
              </Link>
            }
          >
            Open a reading and write what stood out. Your reflections will appear here.
          </EmptyState>
        </div>
      )}

      {enriched.length > 0 && filtered.length === 0 && (
        <div className="selah-card">
          <EmptyState
            icon="bi-search"
            title="No reflections match your search"
            action={
              <button type="button" className="btn btn-selah-outline" onClick={() => setQuery("")}>
                Clear search
              </button>
            }
          >
            Try another word, or search for a book like “Psalm” or “John”.
          </EmptyState>
        </div>
      )}

      {filtered.map((entry) => (
        <article key={entry.id} className="selah-card journal-card mb-3">
          <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
            <div>
              <p className="eyebrow mb-1">
                {entry.referenceText}
                {entry.planDateText ? ` · ${entry.planDateText}` : ""}
              </p>
              <h2 className="h5 mb-0">{entry.title || `Reflection on ${entry.referenceText}`}</h2>
            </div>
            <span className="small text-muted-2">
              {entry.updatedAt ? `Updated ${formatShortDate(String(entry.updatedAt).slice(0, 10))}` : ""}
            </span>
          </div>

          {entry.body && <p className="journal-body mb-2">{entry.body}</p>}
          {entry.prayer && (
            <div className="journal-prayer">
              <span className="prayer-label">
                <i className="bi bi-heart me-1" aria-hidden="true" />
                Prayer
              </span>
              <p className="mb-0">{entry.prayer}</p>
            </div>
          )}

          <div className="d-flex flex-wrap gap-2 mt-3">
            <Link to={`/read/${entry.planDay}`} className="btn btn-selah-outline btn-sm">
              <i className="bi bi-pencil me-1" aria-hidden="true" /> Open reading
            </Link>
            <button type="button" className="btn btn-soft btn-sm" onClick={() => handleDelete(entry)}>
              <i className="bi bi-trash3 me-1" aria-hidden="true" /> Delete
            </button>
          </div>
        </article>
      ))}
    </>
  );
}
