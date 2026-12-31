import { PLAN_DAYS, PLAN_META } from "../data/readingPlan";
import { api } from "../lib/apiClient";
import { dayStatusFromProgress, passageKey } from "../utils/progressUtils";
import { defaultPreferences } from "../utils/preferences";

export const demoMode = false;

function fail(error) {
  throw new Error(error?.message || "Something went wrong. Please try again.");
}

/* ------------------------------- auth ------------------------------- */

export async function getSessionUser() {
  try {
    const data = await api.get("/api/auth/me");
    return data.user || null;
  } catch {
    return null;
  }
}

export function onAuthStateChange(_callback) {
  return () => {};
}

export async function signIn(email, password) {
  try {
    const data = await api.post("/api/auth/signin", { email: String(email).trim(), password });
    return data.user;
  } catch (error) {
    fail(error);
  }
}

export async function signUp({ name, email, password }) {
  try {
    const data = await api.post("/api/auth/signup", { name: String(name || "").trim(), email: String(email).trim(), password });
    return { user: data.user, needsEmailConfirmation: !!data.needsEmailConfirmation };
  } catch (error) {
    fail(error);
  }
}

export async function signOut() {
  try {
    await api.post("/api/auth/signout");
  } catch (error) {
    fail(error);
  }
}

/* ------------------------------- data ------------------------------- */

function mapPreferences(row) {
  const defaults = defaultPreferences();
  if (!row) return defaults;
  return {
    theme: row.theme || defaults.theme,
    preferredTranslation: row.preferredTranslation || defaults.preferredTranslation,
    readingSite: row.readingSite || defaults.readingSite,
    timezone: row.timezone || defaults.timezone,
    reminderEnabled: Boolean(row.reminderEnabled),
    reminderTime: String(row.reminderTime || defaults.reminderTime).slice(0, 5),
  };
}

function mapEnrollment(row) {
  if (!row) return null;
  return {
    planId: row.planId,
    startedOn: row.startedOn,
    startMode: row.startMode,
    isActive: row.isActive,
    updatedAt: row.updatedAt,
  };
}

export async function loadUserData(_userId) {
  try {
    const data = await api.get("/api/data");
    const progress = {};
    for (const [key, row] of Object.entries(data.progress || {})) {
      progress[key] = {
        planDay: row.planDay,
        passageIndex: row.passageIndex,
        status: row.status,
        completedAt: row.completedAt,
        updatedAt: row.updatedAt,
      };
    }
    return {
      preferences: mapPreferences(data.preferences),
      enrollment: mapEnrollment(data.enrollment),
      progress,
      journal: (data.journal || []).map((r) => ({
        id: r.id,
        planDay: r.planDay,
        title: r.title || "",
        body: r.body || "",
        prayer: r.prayer || "",
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      })),
    };
  } catch (error) {
    fail(error);
  }
}

export async function savePreferences(_userId, prefs) {
  try {
    const saved = await api.put("/api/preferences", prefs);
    return mapPreferences(saved);
  } catch (error) {
    fail(error);
  }
}

export async function saveEnrollment(_userId, enrollment) {
  try {
    const saved = await api.put("/api/enrollment", { startedOn: enrollment.startedOn, startMode: enrollment.startMode });
    return mapEnrollment(saved);
  } catch (error) {
    fail(error);
  }
}

export async function saveProgressRows(_userId, rowsToSave) {
  try {
    const rows = rowsToSave.map((row) => ({
      planDay: row.planDay,
      passageIndex: row.passageIndex,
      status: row.status,
      completedAt: row.completedAt || null,
      updatedAt: row.updatedAt,
    }));
    await api.put("/api/progress", { rows });
    return rowsToSave;
  } catch (error) {
    fail(error);
  }
}

export async function saveJournalEntry(_userId, entry) {
  try {
    const saved = await api.post("/api/journal", entry);
    return {
      id: saved.id,
      planDay: saved.planDay,
      title: saved.title || "",
      body: saved.body || "",
      prayer: saved.prayer || "",
      createdAt: saved.createdAt,
      updatedAt: saved.updatedAt,
    };
  } catch (error) {
    fail(error);
  }
}

export async function deleteJournalEntry(_userId, entryId) {
  try {
    await api.delete(`/api/journal/${entryId}`);
  } catch (error) {
    fail(error);
  }
}

export async function updateUserName(_userId, name) {
  try {
    const saved = await api.patch("/api/profile", { name });
    return { id: saved.id, email: saved.email, name: saved.name, role: saved.role, createdAt: saved.createdAt };
  } catch (error) {
    fail(error);
  }
}

/* ------------------------------- admin ------------------------------- */

export async function getAdminData() {
  try {
    const users = await api.get("/api/admin/users");
    return (users || []).map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      createdAt: u.createdAt,
      enrollment: u.enrollment,
      completedDays: u.completedDays || 0,
      journalCount: u.journalCount || 0,
      lastActivity: u.lastActivity,
    }));
  } catch (error) {
    fail(error);
  }
}

export async function setUserRole(targetUserId, role) {
  try {
    await api.patch(`/api/admin/users/${targetUserId}/role`, { role });
  } catch (error) {
    fail(error);
  }
}
