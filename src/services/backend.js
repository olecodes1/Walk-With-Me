import { PLAN_DAYS, PLAN_META } from "../data/readingPlan";
import { isSupabaseEnabled, supabase } from "../lib/supabaseClient";
import * as local from "../lib/localBackend";
import { dayStatusFromProgress, passageKey } from "../utils/progressUtils";
import { defaultPreferences } from "../utils/preferences";

/**
 * One data API for the app. It uses Supabase when env values are present and
 * falls back to the local demo backend (browser storage) when they are not.
 */

export const demoMode = !isSupabaseEnabled;

function fail(error) {
  throw new Error(error?.message || "Something went wrong. Please try again.");
}

/* ------------------------------- auth ------------------------------- */

function mapProfileRow(row) {
  return {
    id: row.id,
    email: row.email || "",
    name: row.display_name || "",
    role: row.role || "user",
    createdAt: row.created_at,
  };
}

async function fetchProfile(authUser) {
  const columns = "id, email, display_name, role, created_at";
  const { data, error } = await supabase
    .from("profiles")
    .select(columns)
    .eq("id", authUser.id)
    .maybeSingle();
  if (error) fail(error);
  if (data) return mapProfileRow(data);

  const fallbackName = authUser.user_metadata?.name || "";
  const { data: created, error: insertError } = await supabase
    .from("profiles")
    .insert({ id: authUser.id, email: authUser.email || "", display_name: fallbackName })
    .select(columns)
    .maybeSingle();
  if (!insertError && created) return mapProfileRow(created);
  return {
    id: authUser.id,
    email: authUser.email || "",
    name: fallbackName,
    role: "user",
    createdAt: authUser.created_at,
  };
}

export async function getSessionUser() {
  if (!isSupabaseEnabled) return local.getSessionUser();
  const { data, error } = await supabase.auth.getSession();
  if (error) fail(error);
  const authUser = data.session?.user;
  return authUser ? fetchProfile(authUser) : null;
}

export function onAuthStateChange(callback) {
  if (!isSupabaseEnabled) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    const authUser = session?.user;
    if (!authUser) {
      callback(null);
      return;
    }
    // Defer database calls out of the auth callback to avoid a Supabase deadlock.
    setTimeout(async () => {
      try {
        callback(await fetchProfile(authUser));
      } catch (error) {
        callback({
          id: authUser.id,
          email: authUser.email || "",
          name: authUser.user_metadata?.name || "",
          role: "user",
          createdAt: authUser.created_at,
        });
      }
    }, 0);
  });
  return () => data.subscription.unsubscribe();
}

export async function signIn(email, password) {
  if (!isSupabaseEnabled) return local.signIn(email, password);
  const { data, error } = await supabase.auth.signInWithPassword({ email: String(email).trim(), password });
  if (error) fail(error);
  return fetchProfile(data.user);
}

export async function signUp({ name, email, password }) {
  if (!isSupabaseEnabled) return local.signUp({ name, email, password });
  const { data, error } = await supabase.auth.signUp({
    email: String(email).trim(),
    password,
    options: { data: { name: String(name || "").trim() } },
  });
  if (error) fail(error);
  if (!data.session || !data.user) return { user: null, needsEmailConfirmation: true };
  return { user: await fetchProfile(data.user), needsEmailConfirmation: false };
}

export async function signOut() {
  if (!isSupabaseEnabled) return local.signOut();
  const { error } = await supabase.auth.signOut();
  if (error) fail(error);
}

/* ------------------------------- data ------------------------------- */

function mapPreferences(row) {
  const defaults = defaultPreferences();
  if (!row) return defaults;
  return {
    theme: row.theme || defaults.theme,
    preferredTranslation: row.preferred_translation || defaults.preferredTranslation,
    readingSite: row.reading_site || defaults.readingSite,
    timezone: row.timezone || defaults.timezone,
    reminderEnabled: Boolean(row.reminder_enabled),
    reminderTime: String(row.reminder_time || defaults.reminderTime).slice(0, 5),
  };
}

function mapEnrollment(row) {
  if (!row) return null;
  return {
    planId: row.plan_id,
    startedOn: row.started_on,
    startMode: row.start_mode,
    isActive: row.is_active,
    updatedAt: row.updated_at,
  };
}

function mapProgressRow(row) {
  return {
    planDay: row.plan_day,
    passageIndex: row.passage_index,
    status: row.status,
    completedAt: row.completed_at,
    updatedAt: row.updated_at,
  };
}

function mapJournalEntry(row) {
  return {
    id: row.id,
    planDay: row.plan_day,
    title: row.title || "",
    body: row.body || "",
    prayer: row.prayer || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function loadUserData(userId) {
  if (!isSupabaseEnabled) return local.loadUserData(userId);
  const [prefsRes, planRes, progressRes, journalRes] = await Promise.all([
    supabase.from("user_preferences").select("*").eq("user_id", userId).maybeSingle(),
    supabase.from("user_reading_plans").select("*").eq("user_id", userId).maybeSingle(),
    supabase
      .from("reading_progress")
      .select("plan_day, passage_index, status, completed_at, updated_at")
      .eq("user_id", userId),
    supabase
      .from("journal_entries")
      .select("id, plan_day, title, body, prayer, created_at, updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
  ]);
  for (const response of [prefsRes, planRes, progressRes, journalRes]) {
    if (response.error) fail(response.error);
  }
  const progress = {};
  for (const row of progressRes.data || []) {
    progress[passageKey(row.plan_day, row.passage_index)] = mapProgressRow(row);
  }
  return {
    preferences: mapPreferences(prefsRes.data),
    enrollment: mapEnrollment(planRes.data),
    progress,
    journal: (journalRes.data || []).map(mapJournalEntry),
  };
}

export async function savePreferences(userId, prefs) {
  if (!isSupabaseEnabled) return local.savePreferences(userId, prefs);
  const row = {
    user_id: userId,
    theme: prefs.theme,
    preferred_translation: prefs.preferredTranslation,
    reading_site: prefs.readingSite || "",
    timezone: prefs.timezone,
    reminder_enabled: prefs.reminderEnabled,
    reminder_time: prefs.reminderTime,
    updated_at: new Date().toISOString(),
  };
  let { data, error } = await supabase
    .from("user_preferences")
    .upsert(row, { onConflict: "user_id" })
    .select("*")
    .single();
  if (error && (error.code === "42703" || error.code === "PGRST204")) {
    // The reading_site column (migration 003) is not in the database yet.
    const { reading_site: _omit, ...legacyRow } = row;
    ({ data, error } = await supabase
      .from("user_preferences")
      .upsert(legacyRow, { onConflict: "user_id" })
      .select("*")
      .single());
  }
  if (error) fail(error);
  return mapPreferences(data);
}

export async function saveEnrollment(userId, enrollment) {
  if (!isSupabaseEnabled) return local.saveEnrollment(userId, enrollment);
  const row = {
    user_id: userId,
    plan_id: PLAN_META.id,
    started_on: enrollment.startedOn,
    start_mode: enrollment.startMode,
    is_active: true,
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await supabase
    .from("user_reading_plans")
    .upsert(row, { onConflict: "user_id" })
    .select("*")
    .single();
  if (error) fail(error);
  return mapEnrollment(data);
}

export async function saveProgressRows(userId, rowsToSave) {
  if (!isSupabaseEnabled) return local.saveProgressRows(userId, rowsToSave);
  const rows = rowsToSave.map((row) => ({
    user_id: userId,
    plan_day: row.planDay,
    passage_index: row.passageIndex,
    status: row.status,
    completed_at: row.completedAt || null,
    updated_at: row.updatedAt,
  }));
  const { error } = await supabase
    .from("reading_progress")
    .upsert(rows, { onConflict: "user_id,plan_day,passage_index" });
  if (error) fail(error);
  return rowsToSave;
}

export async function saveJournalEntry(userId, entry) {
  if (!isSupabaseEnabled) return local.saveJournalEntry(userId, entry);
  const now = new Date().toISOString();
  const payload = {
    plan_day: entry.planDay,
    title: entry.title ?? "",
    body: entry.body ?? "",
    prayer: entry.prayer ?? "",
    updated_at: now,
  };
  const columns = "id, plan_day, title, body, prayer, created_at, updated_at";
  if (entry.id) {
    const { data, error } = await supabase
      .from("journal_entries")
      .update(payload)
      .eq("id", entry.id)
      .eq("user_id", userId)
      .select(columns)
      .single();
    if (error) fail(error);
    return mapJournalEntry(data);
  }
  const { data, error } = await supabase
    .from("journal_entries")
    .insert({ ...payload, user_id: userId })
    .select(columns)
    .single();
  if (error) fail(error);
  return mapJournalEntry(data);
}

export async function deleteJournalEntry(userId, entryId) {
  if (!isSupabaseEnabled) return local.deleteJournalEntry(userId, entryId);
  const { error } = await supabase.from("journal_entries").delete().eq("id", entryId).eq("user_id", userId);
  if (error) fail(error);
}

export async function updateUserName(userId, name) {
  if (!isSupabaseEnabled) return local.updateUserName(userId, name);
  const { data, error } = await supabase
    .from("profiles")
    .update({ display_name: name })
    .eq("id", userId)
    .select("id, email, display_name, role, created_at")
    .single();
  if (error) fail(error);
  return mapProfileRow(data);
}

/* ------------------------------- admin ------------------------------- */

export async function getAdminData() {
  if (!isSupabaseEnabled) return local.getAdminData();
  const [profilesRes, plansRes, progressRes, journalRes] = await Promise.all([
    supabase.from("profiles").select("id, email, display_name, role, created_at").order("created_at", { ascending: false }),
    supabase.from("user_reading_plans").select("user_id, plan_id, started_on, start_mode, is_active, updated_at"),
    supabase.from("reading_progress").select("user_id, plan_day, passage_index, status, completed_at, updated_at"),
    supabase.from("journal_entries").select("user_id, updated_at"),
  ]);
  for (const response of [profilesRes, plansRes, progressRes, journalRes]) {
    if (response.error) fail(response.error);
  }

  const planByUser = new Map((plansRes.data || []).map((row) => [row.user_id, mapEnrollment(row)]));
  const progressByUser = new Map();
  for (const row of progressRes.data || []) {
    if (!progressByUser.has(row.user_id)) progressByUser.set(row.user_id, { map: {}, lastActivity: null });
    const bucket = progressByUser.get(row.user_id);
    bucket.map[passageKey(row.plan_day, row.passage_index)] = mapProgressRow(row);
    const stamp = row.completed_at || row.updated_at;
    if (stamp && (!bucket.lastActivity || stamp > bucket.lastActivity)) bucket.lastActivity = stamp;
  }
  const journalByUser = new Map();
  for (const row of journalRes.data || []) {
    if (!journalByUser.has(row.user_id)) journalByUser.set(row.user_id, { count: 0, lastActivity: null });
    const bucket = journalByUser.get(row.user_id);
    bucket.count += 1;
    if (row.updated_at && (!bucket.lastActivity || row.updated_at > bucket.lastActivity)) {
      bucket.lastActivity = row.updated_at;
    }
  }

  return (profilesRes.data || []).map((profile) => {
    const progress = progressByUser.get(profile.id)?.map || {};
    let completedDays = 0;
    for (const day of PLAN_DAYS) {
      if (dayStatusFromProgress(day, progress).status === "completed") completedDays += 1;
    }
    const stamps = [progressByUser.get(profile.id)?.lastActivity, journalByUser.get(profile.id)?.lastActivity]
      .filter(Boolean)
      .sort();
    return {
      ...mapProfileRow(profile),
      enrollment: planByUser.get(profile.id) || null,
      completedDays,
      journalCount: journalByUser.get(profile.id)?.count || 0,
      lastActivity: stamps.length ? stamps[stamps.length - 1] : null,
    };
  });
}

export async function setUserRole(targetUserId, role) {
  if (!isSupabaseEnabled) return local.setUserRole(targetUserId, role);
  const { error } = await supabase.rpc("admin_set_user_role", {
    target_user: targetUserId,
    new_role: role,
  });
  if (error) fail(error);
}
