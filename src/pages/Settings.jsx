import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Loading from "../components/common/Loading";
import StartPlanModal from "../components/plan/StartPlanModal";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { demoMode } from "../services/backend";
import {
  notificationPermission,
  requestNotificationPermission,
  sendTestNotification,
} from "../services/reminderService";
import { formatShortDate } from "../utils/dateUtils";
import { READING_SITES, TRANSLATIONS, readingSiteName } from "../utils/preferences";
import { enrollmentEndDate, startModeLabel } from "../utils/scheduleUtils";

const THEME_OPTIONS = [
  { id: "light", label: "Light", icon: "bi-sun" },
  { id: "dark", label: "Dark", icon: "bi-moon-stars" },
  { id: "system", label: "System", icon: "bi-circle-half" },
];

const PERMISSION_INFO = {
  granted: { label: "Allowed", tone: "ok" },
  default: { label: "Not allowed yet", tone: "warn" },
  denied: { label: "Blocked in browser", tone: "bad" },
  unsupported: { label: "Not supported", tone: "bad" },
};

export default function Settings() {
  const { user, signOut } = useAuth();
  const { preferences, enrollment, dataLoading, updatePreferences, updateName } = useData();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || "");
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [prefError, setPrefError] = useState("");
  const [reminderError, setReminderError] = useState("");
  const [reminderNotice, setReminderNotice] = useState("");
  const [permission, setPermission] = useState(notificationPermission);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    setName(user?.name || "");
  }, [user?.name]);

  useEffect(() => {
    setPermission(notificationPermission());
  }, [dataLoading]);

  if (dataLoading) return <Loading label="Opening your settings…" />;

  const handlePref = async (patch) => {
    setPrefError("");
    try {
      await updatePreferences(patch);
      return true;
    } catch (err) {
      setPrefError(err?.message || "Could not save your preference.");
      return false;
    }
  };

  const handleNameSave = async (event) => {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setProfileError("Enter your name.");
      setProfileMessage("");
      return;
    }
    setSavingName(true);
    setProfileError("");
    setProfileMessage("");
    try {
      await updateName(cleanName);
      setProfileMessage("Profile updated.");
    } catch (err) {
      setProfileError(err?.message || "Could not update your profile.");
    } finally {
      setSavingName(false);
    }
  };

  const handleReminderToggle = async (event) => {
    const wantsReminders = event.target.checked;
    setReminderError("");
    setReminderNotice("");
    if (!wantsReminders) {
      await handlePref({ reminderEnabled: false });
      return;
    }
    try {
      let currentPermission = notificationPermission();
      if (currentPermission === "unsupported") {
        throw new Error("This browser does not support notifications.");
      }
      if (currentPermission === "denied") {
        throw new Error(
          "Notifications are blocked in your browser settings. Allow them for this site, then try again."
        );
      }
      if (currentPermission === "default") {
        currentPermission = await requestNotificationPermission();
      }
      setPermission(currentPermission);
      if (currentPermission !== "granted") {
        throw new Error("Notifications were not allowed. You can try again at any time.");
      }
      const saved = await handlePref({ reminderEnabled: true });
      if (saved) {
        setReminderNotice(`Reminders are on for ${preferences.reminderTime} each day.`);
      }
    } catch (err) {
      setReminderError(err?.message || "Could not enable reminders.");
    }
  };

  const handleReminderTime = async (event) => {
    const value = event.target.value;
    if (!value) return;
    setReminderNotice("");
    const saved = await handlePref({ reminderTime: value });
    if (saved && preferences.reminderEnabled) {
      setReminderNotice(`Reminder time saved: ${value} each day.`);
    }
  };

  const handleTest = async () => {
    setReminderError("");
    setReminderNotice("");
    setTesting(true);
    try {
      let currentPermission = notificationPermission();
      if (currentPermission === "unsupported") {
        throw new Error("This browser does not support notifications.");
      }
      if (currentPermission === "denied") {
        throw new Error("Notifications are blocked in your browser settings.");
      }
      if (currentPermission === "default") {
        currentPermission = await requestNotificationPermission();
      }
      setPermission(currentPermission);
      if (currentPermission !== "granted") {
        throw new Error("Allow notifications to send a test.");
      }
      await sendTestNotification();
      setReminderNotice("Test sent. Check your notifications.");
    } catch (err) {
      setReminderError(err?.message || "Could not send the test notification.");
    } finally {
      setTesting(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } finally {
      navigate("/login", { replace: true });
    }
  };

  const permissionInfo = PERMISSION_INFO[permission] || PERMISSION_INFO.unsupported;

  return (
    <>
      <div className="page-heading">
        <p className="eyebrow mb-1">Settings</p>
        <h1 className="mb-1">Make Walk With Me yours</h1>
        <p className="lead-text mb-0">
          Choose how the app looks, reads and reminds you. Changes save to your account.
        </p>
      </div>

      {demoMode && (
        <p className="small text-muted-2 mb-3">
          <i className="bi bi-hdd me-1" aria-hidden="true" />
          Local demo mode: your settings, readings and reflections stay in this browser.
        </p>
      )}

      {prefError && (
        <div className="alert alert-danger py-2 small" role="alert">
          {prefError}
        </div>
      )}

      <div className="settings-grid">
        <section className="selah-card">
          <h2 className="h6 settings-title">
            <i className="bi bi-person me-2" aria-hidden="true" /> Profile
          </h2>
          <form onSubmit={handleNameSave}>
            <label htmlFor="settings-name" className="form-label small fw-semibold">
              Name
            </label>
            <div className="d-flex flex-column flex-sm-row gap-2">
              <input
                id="settings-name"
                type="text"
                className="form-control"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setProfileMessage("");
                  setProfileError("");
                }}
                autoComplete="name"
              />
              <button type="submit" className="btn btn-selah" disabled={savingName}>
                {savingName ? "Saving…" : "Save"}
              </button>
            </div>
          </form>
          <p className="small text-muted-2 mb-0 mt-2">Email: {user?.email}</p>
          {profileError && (
            <p className="small text-danger mb-0 mt-2" role="alert">
              {profileError}
            </p>
          )}
          {profileMessage && (
            <p className="small saved-note mb-0 mt-2" role="status">
              {profileMessage}
            </p>
          )}
        </section>

        <section className="selah-card">
          <h2 className="h6 settings-title">
            <i className="bi bi-palette me-2" aria-hidden="true" /> Appearance
          </h2>
          <p className="small text-muted-2">Light is warm and paper-like. Dark is easy on the eyes at night.</p>
          <div className="theme-options" role="group" aria-label="Theme">
            {THEME_OPTIONS.map((option) => {
              const active = preferences.theme === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  className={`theme-option ${active ? "active" : ""}`}
                  onClick={() => handlePref({ theme: option.id })}
                  aria-pressed={active}
                >
                  <i className={`bi ${option.icon}`} aria-hidden="true" />
                  {option.label}
                </button>
              );
            })}
          </div>
        </section>

        <section className="selah-card">
          <h2 className="h6 settings-title">
            <i className="bi bi-book me-2" aria-hidden="true" /> Reading
          </h2>
          <label htmlFor="settings-translation" className="form-label small fw-semibold">
            Bible translation
          </label>
          <select
            id="settings-translation"
            className="form-select mb-1"
            value={preferences.preferredTranslation}
            onChange={(event) => handlePref({ preferredTranslation: event.target.value })}
          >
            {TRANSLATIONS.map((translation) => (
              <option key={translation.id} value={translation.id}>
                {translation.id} — {translation.name}
              </option>
            ))}
          </select>
          <p className="small text-muted-2 mb-0">
            Used for the “Read online” links. You can also change it the first time you tap “Read online”.
          </p>

          <label htmlFor="settings-reading-site" className="form-label small fw-semibold mt-3">
            Where do you read the Bible?
          </label>
          <select
            id="settings-reading-site"
            className="form-select mb-1"
            value={preferences.readingSite || ""}
            onChange={(event) => handlePref({ readingSite: event.target.value })}
          >
            <option value="">Ask me when I tap “Read online”</option>
            {READING_SITES.map((site) => (
              <option key={site.id} value={site.id}>
                {site.name}
              </option>
            ))}
          </select>
          <p className="small text-muted-2 mb-0">
            {readingSiteName(preferences.readingSite)
              ? `Online readings open on ${readingSiteName(preferences.readingSite)}.`
              : "You will choose a website or app the first time you tap “Read online”."}
          </p>

          <div className="settings-divider" />

          <p className="eyebrow mb-1">Your plan</p>
          {enrollment ? (
            <>
              <p className="mb-2">
                Started {formatShortDate(enrollment.startedOn)} · {startModeLabel(enrollment.startMode)} ·
                Ends {formatShortDate(enrollmentEndDate(enrollment))}
              </p>
              <button type="button" className="btn btn-selah-outline btn-sm" onClick={() => setModalOpen(true)}>
                <i className="bi bi-sliders me-1" aria-hidden="true" /> Change start date or mode
              </button>
            </>
          ) : (
            <>
              <p className="text-muted-2 mb-2">You have not started the plan yet.</p>
              <button type="button" className="btn btn-selah btn-sm" onClick={() => setModalOpen(true)}>
                Start your plan
              </button>
            </>
          )}
        </section>

        <section className="selah-card">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
            <h2 className="h6 settings-title mb-0">
              <i className="bi bi-bell me-2" aria-hidden="true" /> Daily reminder
            </h2>
            <span className={`permission-badge permission-${permissionInfo.tone}`}>
              {permissionInfo.label}
            </span>
          </div>
          <p className="small text-muted-2">
            One gentle nudge a day with today's reading. Click the notification to open it.
          </p>

          <div className="form-check form-switch mb-3">
            <input
              className="form-check-input"
              type="checkbox"
              role="switch"
              id="reminders-toggle"
              checked={preferences.reminderEnabled}
              onChange={handleReminderToggle}
            />
            <label className="form-check-label fw-semibold" htmlFor="reminders-toggle">
              Remind me to read
            </label>
          </div>

          <label htmlFor="reminder-time" className="form-label small fw-semibold">
            Reminder time
          </label>
          <div className="d-flex flex-column flex-sm-row gap-2 align-items-sm-center">
            <input
              id="reminder-time"
              type="time"
              className="form-control reminder-time-input"
              value={preferences.reminderTime}
              onChange={handleReminderTime}
            />
            <button type="button" className="btn btn-selah-outline" onClick={handleTest} disabled={testing}>
              <i className="bi bi-send me-1" aria-hidden="true" />
              {testing ? "Sending…" : "Send test notification"}
            </button>
          </div>

          <p className="small text-muted-2 mb-0 mt-3">
            <i className="bi bi-info-circle me-1" aria-hidden="true" />
            Reminders appear while Walk With Me is open or installed on this device. The browser asks for
            permission the first time. For delivery when the app is fully closed, a push service is
            needed.
          </p>

          {reminderError && (
            <div className="alert alert-danger py-2 small mt-3 mb-0" role="alert">
              {reminderError}
            </div>
          )}
          {reminderNotice && (
            <div className="alert alert-success py-2 small mt-3 mb-0" role="status">
              {reminderNotice}
            </div>
          )}
        </section>

        <section className="selah-card">
          <h2 className="h6 settings-title">
            <i className="bi bi-shield-check me-2" aria-hidden="true" /> Account
          </h2>
          <p className="small text-muted-2 mb-3">
            Signed in as <strong className="text-strong">{user?.email}</strong>
            {user?.role === "admin" ? " · Administrator" : ""}
          </p>
          <button type="button" className="btn btn-selah-outline" onClick={handleSignOut}>
            <i className="bi bi-box-arrow-right me-1" aria-hidden="true" /> Sign out
          </button>
        </section>
      </div>

      <StartPlanModal open={modalOpen} onClose={() => setModalOpen(false)} currentEnrollment={enrollment} />
    </>
  );
}
