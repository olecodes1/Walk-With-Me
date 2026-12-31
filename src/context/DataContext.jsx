import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getPlanDay } from "../data/readingPlan";
import {
  deleteJournalEntry,
  loadUserData,
  saveEnrollment,
  saveJournalEntry,
  savePreferences,
  saveProgressRows,
  updateUserName,
} from "../services/backend";
import { defaultPreferences } from "../utils/preferences";
import { passageKey } from "../utils/progressUtils";
import { useAuth } from "./AuthContext";
import { useTheme } from "./ThemeContext";

const DataContext = createContext(null);

function sortEntries(entries) {
  return [...entries].sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
}

export function DataProvider({ children }) {
  const { user, updateUser } = useAuth();
  const { setTheme } = useTheme();

  const [preferences, setPreferences] = useState(defaultPreferences);
  const [enrollment, setEnrollment] = useState(null);
  const [progress, setProgress] = useState({});
  const [journal, setJournal] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [readyFor, setReadyFor] = useState(null);

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const data = await loadUserData(user.id);
      const nextPreferences = { ...defaultPreferences(), ...(data.preferences || {}) };
      setPreferences(nextPreferences);
      setEnrollment(data.enrollment || null);
      setProgress(data.progress || {});
      setJournal(sortEntries(data.journal || []));
      setReadyFor(user.id);
      setTheme(nextPreferences.theme);
    } catch (err) {
      setError(err?.message || "Could not load your data.");
    } finally {
      setLoading(false);
    }
  }, [user, setTheme]);

  useEffect(() => {
    if (!user) {
      setPreferences(defaultPreferences());
      setEnrollment(null);
      setProgress({});
      setJournal([]);
      setReadyFor(null);
      setLoading(false);
      setError(null);
      return;
    }
    refresh();
    // Only reload when the signed-in user changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const updatePreferences = useCallback(
    async (patch) => {
      const previous = preferences;
      const next = { ...previous, ...patch };
      setPreferences(next);
      if (patch.theme) setTheme(patch.theme);
      if (!user) return next;
      try {
        const saved = await savePreferences(user.id, next);
        const merged = { ...next, ...saved };
        setPreferences(merged);
        if (patch.theme && merged.theme) setTheme(merged.theme);
        return merged;
      } catch (err) {
        setPreferences(previous);
        if (patch.theme) setTheme(previous.theme);
        setError(err?.message || "Could not save your preference.");
        throw err;
      }
    },
    [preferences, user, setTheme]
  );

  const startPlan = useCallback(
    async ({ startedOn, startMode }) => {
      if (!user) throw new Error("Please sign in first.");
      const saved = await saveEnrollment(user.id, { startedOn, startMode });
      setEnrollment(saved);
      return saved;
    },
    [user]
  );

  const setPassageStatus = useCallback(
    async (planDay, passageIndex, status) => {
      if (!user) return;
      const now = new Date().toISOString();
      const row = {
        planDay,
        passageIndex,
        status,
        completedAt: status === "completed" ? now : null,
        updatedAt: now,
      };
      const previous = progress;
      setProgress((current) => ({ ...current, [passageKey(planDay, passageIndex)]: row }));
      try {
        await saveProgressRows(user.id, [row]);
      } catch (err) {
        setProgress(previous);
        setError(err?.message || "Could not save your progress.");
        throw err;
      }
    },
    [progress, user]
  );

  const setDayProgress = useCallback(
    async (dayNumber, status) => {
      if (!user) return;
      const day = getPlanDay(dayNumber);
      if (!day) return;
      const now = new Date().toISOString();
      const rows = day.references.map((reference) => ({
        planDay: dayNumber,
        passageIndex: reference.sequence,
        status,
        completedAt: status === "completed" ? now : null,
        updatedAt: now,
      }));
      const previous = progress;
      const next = { ...previous };
      for (const row of rows) next[passageKey(row.planDay, row.passageIndex)] = row;
      setProgress(next);
      try {
        await saveProgressRows(user.id, rows);
      } catch (err) {
        setProgress(previous);
        setError(err?.message || "Could not save your progress.");
        throw err;
      }
    },
    [progress, user]
  );

  const saveEntry = useCallback(
    async (entry) => {
      if (!user) throw new Error("Please sign in first.");
      const saved = await saveJournalEntry(user.id, entry);
      setJournal((previous) => {
        const exists = previous.some((item) => item.id === saved.id);
        const next = exists
          ? previous.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...previous];
        return sortEntries(next);
      });
      return saved;
    },
    [user]
  );

  const removeEntry = useCallback(
    async (entryId) => {
      if (!user) return;
      try {
        await deleteJournalEntry(user.id, entryId);
        setJournal((previous) => previous.filter((item) => item.id !== entryId));
      } catch (err) {
        setError(err?.message || "Could not delete the reflection.");
        throw err;
      }
    },
    [user]
  );

  const updateName = useCallback(
    async (name) => {
      if (!user) throw new Error("Please sign in first.");
      const saved = await updateUserName(user.id, name);
      updateUser({ name: saved.name });
      return saved;
    },
    [user, updateUser]
  );

  const dataLoading = Boolean(user) && (loading || (readyFor !== user.id && !error));
  const dataReady = Boolean(user) && readyFor === user.id;

  const value = useMemo(
    () => ({
      preferences,
      enrollment,
      progress,
      journal,
      dataLoading,
      dataReady,
      dataError: error,
      refresh,
      clearError: () => setError(null),
      updatePreferences,
      startPlan,
      setPassageStatus,
      setDayProgress,
      saveEntry,
      removeEntry,
      updateName,
    }),
    [
      preferences,
      enrollment,
      progress,
      journal,
      dataLoading,
      dataReady,
      error,
      refresh,
      updatePreferences,
      startPlan,
      setPassageStatus,
      setDayProgress,
      saveEntry,
      removeEntry,
      updateName,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) throw new Error("useData must be used inside DataProvider.");
  return context;
}
