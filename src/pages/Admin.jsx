import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import EmptyState from "../components/common/EmptyState";
import Loading from "../components/common/Loading";
import ProgressBar from "../components/common/ProgressBar";
import { useAuth } from "../context/AuthContext";
import { PLAN_DAYS, PLAN_META, PLAN_MONTHS } from "../data/readingPlan";
import { demoMode, getAdminData, setUserRole } from "../services/backend";
import { formatShortDate } from "../utils/dateUtils";
import { startModeLabel } from "../utils/scheduleUtils";

const TABS = [
  { id: "overview", label: "Overview", icon: "bi-speedometer2" },
  { id: "users", label: "Users", icon: "bi-people" },
  { id: "plan", label: "Reading plan", icon: "bi-calendar3" },
];

function initialsOf(row) {
  const source = (row.name || row.email || "W").trim();
  return source
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function safeDate(value) {
  if (!value) return "—";
  return formatShortDate(String(value).slice(0, 10));
}

export default function Admin() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [tab, setTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setRows(await getAdminData());
    } catch (err) {
      setError(err?.message || "Could not load admin data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  const totals = useMemo(() => {
    const active = rows.filter((row) => row.enrollment);
    const admins = rows.filter((row) => row.role === "admin");
    const completedDays = rows.reduce((sum, row) => sum + (row.completedDays || 0), 0);
    const journalEntries = rows.reduce((sum, row) => sum + (row.journalCount || 0), 0);
    const calendarStarts = active.filter((row) => row.enrollment.startMode === "calendar").length;
    const freshStarts = active.filter((row) => row.enrollment.startMode === "fresh").length;
    const averageCompletion = active.length
      ? Math.round((completedDays / (active.length * PLAN_DAYS.length)) * 100)
      : 0;
    const needsNudge = active.filter((row) => (row.completedDays || 0) === 0);
    const recent = [...rows]
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
      .slice(0, 5);
    return {
      totalUsers: rows.length,
      adminCount: admins.length,
      activePlans: active.length,
      completedDays,
      journalEntries,
      calendarStarts,
      freshStarts,
      averageCompletion,
      needsNudge,
      recent,
    };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) =>
      [row.name, row.email, row.role].some((value) => String(value || "").toLowerCase().includes(needle))
    );
  }, [rows, search]);

  const totalPassages = useMemo(
    () => PLAN_DAYS.reduce((sum, day) => sum + day.references.length, 0),
    []
  );

  if (!isAdmin) {
    return (
      <div className="selah-card">
        <EmptyState
          icon="bi-shield-lock"
          title="Admin access only"
          action={
            <Link to="/" className="btn btn-selah">
              Back to today
            </Link>
          }
        >
          This area is for Walk With Me administrators. Ask an admin to give your account the admin role if you
          need access.
        </EmptyState>
      </div>
    );
  }

  const handleRoleToggle = async (target) => {
    const nextRole = target.role === "admin" ? "user" : "admin";
    const message =
      nextRole === "admin"
        ? `Give ${target.name || target.email} admin access?`
        : `Remove admin access from ${target.name || target.email}?`;
    if (!window.confirm(message)) return;
    setUpdatingId(target.id);
    setActionError("");
    try {
      await setUserRole(target.id, nextRole);
      await load();
    } catch (err) {
      setActionError(err?.message || "Could not change the role.");
    } finally {
      setUpdatingId("");
    }
  };

  return (
    <>
      <div className="page-heading d-flex flex-wrap justify-content-between align-items-end gap-3">
        <div>
          <p className="eyebrow mb-1">Admin</p>
          <h1 className="mb-1">System dashboard</h1>
          <p className="lead-text mb-0">Manage readers, roles and the shared reading plan.</p>
        </div>
        <button type="button" className="btn btn-selah-outline" onClick={load} disabled={loading}>
          <i className={`bi bi-arrow-clockwise me-1 ${loading ? "spin" : ""}`} aria-hidden="true" />
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {demoMode && (
        <p className="small text-muted-2 mb-3">
          <i className="bi bi-hdd me-1" aria-hidden="true" />
          Local demo mode: these readers come from accounts stored in this browser.
        </p>
      )}

      {error && (
        <div className="alert alert-danger d-flex flex-wrap align-items-center justify-content-between gap-2" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm btn-selah-outline" onClick={load}>
            Try again
          </button>
        </div>
      )}
      {actionError && (
        <div className="alert alert-danger py-2 small" role="alert">
          {actionError}
        </div>
      )}

      <div className="admin-tabs" role="tablist" aria-label="Admin sections">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`admin-tab ${tab === item.id ? "active" : ""}`}
            onClick={() => setTab(item.id)}
          >
            <i className={`bi ${item.icon} me-1`} aria-hidden="true" /> {item.label}
          </button>
        ))}
      </div>

      {loading && rows.length === 0 && <Loading label="Loading the admin dashboard…" />}

      {tab === "overview" && !(loading && rows.length === 0) && (
        <>
          <div className="stat-grid stat-grid-wide mb-4">
            <div className="selah-card stat-card">
              <span className="stat-icon" aria-hidden="true">
                <i className="bi bi-people" />
              </span>
              <div className="stat-value">{totals.totalUsers}</div>
              <div className="stat-label">Readers</div>
            </div>
            <div className="selah-card stat-card">
              <span className="stat-icon" aria-hidden="true">
                <i className="bi bi-bookmark-check" />
              </span>
              <div className="stat-value">{totals.activePlans}</div>
              <div className="stat-label">Active plans</div>
            </div>
            <div className="selah-card stat-card">
              <span className="stat-icon" aria-hidden="true">
                <i className="bi bi-check2-circle" />
              </span>
              <div className="stat-value">{totals.completedDays}</div>
              <div className="stat-label">Reading days completed</div>
            </div>
            <div className="selah-card stat-card">
              <span className="stat-icon" aria-hidden="true">
                <i className="bi bi-journal-text" />
              </span>
              <div className="stat-value">{totals.journalEntries}</div>
              <div className="stat-label">Journal entries</div>
            </div>
          </div>

          <div className="dashboard-grid cols-two mb-4">
            <section className="selah-card">
              <p className="eyebrow mb-1">Start modes</p>
              <h2 className="h5 mb-3">How readers begin</h2>
              <div className="mb-3">
                <div className="d-flex justify-content-between small mb-1">
                  <span>Continue from start date</span>
                  <strong>{totals.calendarStarts}</strong>
                </div>
                <ProgressBar
                  value={totals.activePlans ? (totals.calendarStarts / totals.activePlans) * 100 : 0}
                  label="Readers who continue from their start date"
                />
              </div>
              <div>
                <div className="d-flex justify-content-between small mb-1">
                  <span>Start from 1 January</span>
                  <strong>{totals.freshStarts}</strong>
                </div>
                <ProgressBar
                  value={totals.activePlans ? (totals.freshStarts / totals.activePlans) * 100 : 0}
                  label="Readers who start from 1 January"
                  tone="gold"
                />
              </div>
              <p className="small text-muted-2 mb-0 mt-3">
                Average completion across active readers: <strong className="text-strong">{totals.averageCompletion}%</strong>.
                {" "}Admins: <strong className="text-strong">{totals.adminCount}</strong>.
              </p>
            </section>

            <section className="selah-card">
              <p className="eyebrow mb-1">People</p>
              <h2 className="h5 mb-3">Recent readers</h2>
              {totals.recent.length === 0 ? (
                <p className="small text-muted-2 mb-0">No readers yet.</p>
              ) : (
                <ul className="list-unstyled mb-0 admin-people-list">
                  {totals.recent.map((reader) => (
                    <li key={reader.id}>
                      <span className="avatar" aria-hidden="true">
                        {initialsOf(reader)}
                      </span>
                      <span className="flex-grow-1">
                        <strong>{reader.name || "Unnamed reader"}</strong>
                        <small className="d-block text-muted-2">{reader.email}</small>
                      </span>
                      <span className={`role-badge role-${reader.role}`}>
                        {reader.role === "admin" ? "Admin" : "Reader"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {totals.needsNudge.length > 0 && (
            <section className="selah-card">
              <p className="eyebrow mb-1">Follow-up</p>
              <h2 className="h5 mb-3">Needs a gentle nudge</h2>
              <div className="d-flex flex-wrap gap-2">
                {totals.needsNudge.map((reader) => (
                  <span key={reader.id} className="nudge-chip">
                    <i className="bi bi-person me-1" aria-hidden="true" />
                    {reader.name || reader.email} · 0 days read
                  </span>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {tab === "users" && (
        <section className="selah-card">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
            <div>
              <p className="eyebrow mb-1">People</p>
              <h2 className="h5 mb-0">Readers and roles</h2>
            </div>
            <div className="position-relative admin-search">
              <i className="bi bi-search search-icon" aria-hidden="true" />
              <input
                type="search"
                className="form-control search-input"
                placeholder="Search name or email"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search readers"
              />
            </div>
          </div>

          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Reader</th>
                  <th>Role</th>
                  <th>Plan</th>
                  <th>Completed</th>
                  <th>Reflections</th>
                  <th>Last activity</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center text-muted-2 py-4">
                      No readers match your search.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <span className="avatar" aria-hidden="true">
                            {initialsOf(row)}
                          </span>
                          <div>
                            <div className="fw-semibold">
                              {row.name || "Unnamed reader"}
                              {row.id === user.id && <span className="you-tag">You</span>}
                            </div>
                            <div className="small text-muted-2">{row.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`role-badge role-${row.role}`}>
                          {row.role === "admin" ? "Admin" : "Reader"}
                        </span>
                      </td>
                      <td>
                        {row.enrollment ? (
                          <div>
                            <div className="small fw-semibold">
                              {startModeLabel(row.enrollment.startMode)}
                            </div>
                            <div className="small text-muted-2">
                              Started {safeDate(row.enrollment.startedOn)}
                            </div>
                          </div>
                        ) : (
                          <span className="small text-muted-2">Not started</span>
                        )}
                      </td>
                      <td className="admin-progress-cell">
                        <div className="fw-semibold">
                          {row.completedDays} <span className="small text-muted-2 fw-normal">/ 365</span>
                        </div>
                        <ProgressBar
                          value={(row.completedDays / PLAN_DAYS.length) * 100}
                          label={`${row.name || row.email} progress`}
                          height={5}
                        />
                      </td>
                      <td>{row.journalCount}</td>
                      <td className="small text-muted-2">{safeDate(row.lastActivity)}</td>
                      <td className="text-end">
                        {row.id === user.id ? (
                          <span className="small text-muted-2">Current account</span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-selah-outline btn-sm"
                            onClick={() => handleRoleToggle(row)}
                            disabled={updatingId === row.id}
                          >
                            {updatingId === row.id
                              ? "Saving…"
                              : row.role === "admin"
                                ? "Make reader"
                                : "Make admin"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <p className="small text-muted-2 mb-0 mt-3">
            Roles are enforced by the database when Supabase is connected. You cannot remove your own
            admin role.
          </p>
        </section>
      )}

      {tab === "plan" && (
        <>
          <section className="selah-card mb-4">
            <div className="d-flex flex-wrap justify-content-between gap-3">
              <div>
                <p className="eyebrow mb-1">Shared plan</p>
                <h2 className="h5 mb-1">{PLAN_META.name}</h2>
                <p className="text-muted-2 mb-2">{PLAN_META.description}</p>
                <p className="small text-muted-2 mb-0">
                  {PLAN_MONTHS.length} months · {PLAN_DAYS.length} days · {totalPassages} passages
                </p>
              </div>
              <a
                className="btn btn-selah-outline btn-sm align-self-start"
                href={PLAN_META.sourceUrl}
                target="_blank"
                rel="noreferrer"
              >
                View plan source <i className="bi bi-box-arrow-up-right ms-1" aria-hidden="true" />
              </a>
            </div>
          </section>

          <div className="month-grid">
            {PLAN_MONTHS.map((month) => (
              <article key={month.month} className="selah-card month-card">
                <span className="d-flex justify-content-between align-items-center">
                  <span className="month-number">Month {String(month.month).padStart(2, "0")}</span>
                  <span className="month-days">{month.days.length} days</span>
                </span>
                <h3 className="month-name mb-0">{month.name}</h3>
                <p className="month-theme mb-0">{month.header}</p>
                <span className="small text-muted-2 mt-auto pt-2">
                  {month.days.reduce((sum, day) => sum + day.references.length, 0)} passages · days{" "}
                  {month.days[0].dayNumber}–{month.days[month.days.length - 1].dayNumber}
                </span>
              </article>
            ))}
          </div>

          <p className="small text-muted-2 mt-3 mb-0">
            <i className="bi bi-info-circle me-1" aria-hidden="true" />
            The plan is stored in <code>src/data/readingPlan.js</code>. Change it there and redeploy to
            publish a new plan.
          </p>
        </>
      )}
    </>
  );
}
