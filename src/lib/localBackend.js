import { PLAN_DAYS, PLAN_META } from "../data/readingPlan";
import { addDaysISO, todayISO } from "../utils/dateUtils";
import { defaultPreferences } from "../utils/preferences";
import { dayStatusFromProgress, passageKey } from "../utils/progressUtils";
import { planDayNumberForOffset } from "../utils/scheduleUtils";

/**
 * Local demo backend. Accounts and data live in this browser only.
 * It mirrors the Supabase adapter so the UI does not need to know which one is active.
 */

const NS = "selah:local:";
const KEYS = {
  users: `${NS}users`,
  session: `${NS}session`,
  seeded: `${NS}seeded:v1`,
};
const dataKey = (userId) => `${NS}data:${userId}`;

export const DEMO_ACCOUNTS = {
  reader: { email: "demo@selah.app", password: "selah1234" },
  admin: { email: "admin@selah.app", password: "admin1234" },
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    return fallback;
  }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function uid() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

async function hashPassword(password) {
  const input = `selah-demo:${password}`;
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv-${(hash >>> 0).toString(16)}`;
}

function isoDaysAgo(days) {
  return new Date(Date.now() - days * 86400000).toISOString();
}

function toPublicUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    createdAt: user.created_at,
  };
}

function completeDay(progress, dayNumber, completedAt) {
  const day = PLAN_DAYS[dayNumber - 1];
  if (!day) return;
  for (const reference of day.references) {
    progress[passageKey(dayNumber, reference.sequence)] = {
      planDay: dayNumber,
      passageIndex: reference.sequence,
      status: "completed",
      completedAt,
      updatedAt: completedAt,
    };
  }
}

function seededData({ name, startedOn, startMode, completedDays, journal }) {
  const progress = {};
  for (let offset = 0; offset < completedDays; offset += 1) {
    const dayNumber = planDayNumberForOffset(startedOn, startMode, offset);
    completeDay(progress, dayNumber, `${addDaysISO(startedOn, offset)}T07:30:00.000Z`);
  }
  return {
    preferences: defaultPreferences(),
    enrollment: {
      planId: PLAN_META.id,
      startedOn,
      startMode,
      isActive: true,
      updatedAt: new Date().toISOString(),
    },
    progress,
    journal,
  };
}

function makeJournalEntry({ planDay, title, body, prayer, daysAgo }) {
  const stamp = isoDaysAgo(daysAgo);
  return { id: uid(), planDay, title, body, prayer, createdAt: stamp, updatedAt: stamp };
}

let seedPromise = null;

export function ensureSeed() {
  if (!seedPromise) seedPromise = doSeed();
  return seedPromise;
}

async function doSeed() {
  if (localStorage.getItem(KEYS.seeded)) return;
  if (read(KEYS.users, []).length > 0) {
    localStorage.setItem(KEYS.seeded, "1");
    return;
  }

  const today = todayISO();
  const readerHash = await hashPassword("selah1234");
  const adminHash = await hashPassword(DEMO_ACCOUNTS.admin.password);

  const reader = {
    id: uid(),
    email: DEMO_ACCOUNTS.reader.email,
    name: "Demo Reader",
    role: "user",
    password_hash: readerHash,
    created_at: isoDaysAgo(2),
  };
  const admin = {
    id: uid(),
    email: DEMO_ACCOUNTS.admin.email,
    name: "Plan Admin",
    role: "admin",
    password_hash: adminHash,
    created_at: isoDaysAgo(14),
  };
  const thandi = {
    id: uid(),
    email: "thandi@example.com",
    name: "Thandi Mokoena",
    role: "user",
    password_hash: readerHash,
    created_at: isoDaysAgo(40),
  };
  const sipho = {
    id: uid(),
    email: "sipho@example.com",
    name: "Sipho Khumalo",
    role: "user",
    password_hash: readerHash,
    created_at: isoDaysAgo(5),
  };

  // Demo reader: follows the calendar, started two days ago, two days complete.
  const readerStart = addDaysISO(today, -2);
  const readerYesterdayDay = planDayNumberForOffset(readerStart, "calendar", 1);
  const readerYesterday = PLAN_DAYS[readerYesterdayDay - 1];
  write(
    dataKey(reader.id),
    seededData({
      name: reader.name,
      startedOn: readerStart,
      startMode: "calendar",
      completedDays: 2,
      journal: [
        makeJournalEntry({
          planDay: readerYesterdayDay,
          title: "Hope at the end of the story",
          body: `Today I read ${readerYesterday.reading}. Even when the world feels uncertain, God is not finished. The story moves toward worship, not despair.`,
          prayer: "Father, keep my hope in you today. Help me to trust your timing. Amen.",
          daysAgo: 1,
        }),
      ],
    })
  );

  // Admin reader: started from 1 January content twelve days ago, four days complete.
  const adminStart = addDaysISO(today, -12);
  const adminDay = PLAN_DAYS[3];
  write(
    dataKey(admin.id),
    seededData({
      name: admin.name,
      startedOn: adminStart,
      startMode: "fresh",
      completedDays: 4,
      journal: [
        makeJournalEntry({
          planDay: 4,
          title: "The Word became flesh",
          body: `I read ${adminDay.reading}. God did not stay far away. He came near, with a name and a face.`,
          prayer: "Jesus, thank you for coming near to us. Amen.",
          daysAgo: 4,
        }),
      ],
    })
  );

  // Thandi: started from 1 January content forty days ago, twelve days complete.
  const thandiStart = addDaysISO(today, -40);
  write(
    dataKey(thandi.id),
    seededData({
      name: thandi.name,
      startedOn: thandiStart,
      startMode: "fresh",
      completedDays: 12,
      journal: [
        makeJournalEntry({
          planDay: 12,
          title: "A wedding and a sign",
          body: `Today I read ${PLAN_DAYS[11].reading}. The first sign in John happens at an ordinary celebration. God cares about ordinary days too.`,
          prayer: "Lord, open my eyes to what you are doing in the ordinary. Amen.",
          daysAgo: 28,
        }),
        makeJournalEntry({
          planDay: 10,
          title: "Come and see",
          body: "The disciples did not have all the answers. They came, they saw, and they stayed. That is enough for today.",
          prayer: "Help me to come and see, even when I have questions. Amen.",
          daysAgo: 30,
        }),
      ],
    })
  );

  write(dataKey(sipho.id), {
    preferences: defaultPreferences(),
    enrollment: null,
    progress: {},
    journal: [],
  });

  write(KEYS.users, [reader, admin, thandi, sipho]);
  localStorage.setItem(KEYS.seeded, "1");
}

function getUserData(userId) {
  const existing = read(dataKey(userId), null);
  if (existing) {
    return {
      preferences: { ...defaultPreferences(), ...(existing.preferences || {}) },
      enrollment: existing.enrollment || null,
      progress: existing.progress || {},
      journal: existing.journal || [],
    };
  }
  const data = { preferences: defaultPreferences(), enrollment: null, progress: {}, journal: [] };
  write(dataKey(userId), data);
  return data;
}

function sortJournal(entries) {
  return [...entries].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}

export async function getSessionUser() {
  await ensureSeed();
  const session = read(KEYS.session, null);
  if (!session?.userId) return null;
  const user = read(KEYS.users, []).find((item) => item.id === session.userId);
  return user ? toPublicUser(user) : null;
}

export async function signIn(email, password) {
  await ensureSeed();
  const users = read(KEYS.users, []);
  const user = users.find((item) => item.email.toLowerCase() === String(email).trim().toLowerCase());
  if (!user) throw new Error("No account was found for this email.");
  const hash = await hashPassword(password);
  if (hash !== user.password_hash) throw new Error("The password is not correct.");
  write(KEYS.session, { userId: user.id });
  return toPublicUser(user);
}

export async function signUp({ name, email, password }) {
  await ensureSeed();
  const cleanName = String(name || "").trim();
  const cleanEmail = String(email || "").trim().toLowerCase();
  if (!cleanName) throw new Error("Please enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error("Please enter a valid email address.");
  if (String(password).length < 8) throw new Error("Use at least 8 characters for your password.");
  const users = read(KEYS.users, []);
  if (users.some((item) => item.email.toLowerCase() === cleanEmail)) {
    throw new Error("An account already exists for this email. Try signing in.");
  }
  const user = {
    id: uid(),
    email: cleanEmail,
    name: cleanName,
    role: "user",
    password_hash: await hashPassword(password),
    created_at: new Date().toISOString(),
  };
  users.push(user);
  write(KEYS.users, users);
  write(KEYS.session, { userId: user.id });
  return { user: toPublicUser(user), needsEmailConfirmation: false };
}

export async function signOut() {
  localStorage.removeItem(KEYS.session);
}

export async function loadUserData(userId) {
  await ensureSeed();
  const data = getUserData(userId);
  return {
    preferences: data.preferences,
    enrollment: data.enrollment,
    progress: data.progress,
    journal: sortJournal(data.journal),
  };
}

export async function savePreferences(userId, prefs) {
  const data = getUserData(userId);
  data.preferences = { ...data.preferences, ...prefs };
  write(dataKey(userId), data);
  return data.preferences;
}

export async function saveEnrollment(userId, enrollment) {
  const data = getUserData(userId);
  data.enrollment = {
    planId: PLAN_META.id,
    startedOn: enrollment.startedOn,
    startMode: enrollment.startMode,
    isActive: true,
    updatedAt: new Date().toISOString(),
  };
  write(dataKey(userId), data);
  return data.enrollment;
}

export async function saveProgressRows(userId, rows) {
  const data = getUserData(userId);
  for (const row of rows) {
    data.progress[passageKey(row.planDay, row.passageIndex)] = row;
  }
  write(dataKey(userId), data);
  return rows;
}

export async function saveJournalEntry(userId, entry) {
  await ensureSeed();
  const data = getUserData(userId);
  const now = new Date().toISOString();
  if (entry.id) {
    const index = data.journal.findIndex((item) => item.id === entry.id);
    if (index >= 0) {
      data.journal[index] = {
        ...data.journal[index],
        title: entry.title ?? "",
        body: entry.body ?? "",
        prayer: entry.prayer ?? "",
        updatedAt: now,
      };
      write(dataKey(userId), data);
      return data.journal[index];
    }
  }
  const created = {
    id: uid(),
    planDay: entry.planDay,
    title: entry.title ?? "",
    body: entry.body ?? "",
    prayer: entry.prayer ?? "",
    createdAt: now,
    updatedAt: now,
  };
  data.journal.unshift(created);
  write(dataKey(userId), data);
  return created;
}

export async function deleteJournalEntry(userId, entryId) {
  const data = getUserData(userId);
  data.journal = data.journal.filter((item) => item.id !== entryId);
  write(dataKey(userId), data);
}

export async function updateUserName(userId, name) {
  const users = read(KEYS.users, []);
  const index = users.findIndex((item) => item.id === userId);
  if (index < 0) throw new Error("User not found.");
  users[index].name = name;
  write(KEYS.users, users);
  return toPublicUser(users[index]);
}

export async function getAdminData() {
  await ensureSeed();
  const users = read(KEYS.users, []);
  return users.map((user) => {
    const data = getUserData(user.id);
    let completedDays = 0;
    for (const day of PLAN_DAYS) {
      if (dayStatusFromProgress(day, data.progress).status === "completed") completedDays += 1;
    }
    let lastActivity = null;
    for (const row of Object.values(data.progress)) {
      const stamp = row.completedAt || row.updatedAt;
      if (stamp && (!lastActivity || stamp > lastActivity)) lastActivity = stamp;
    }
    for (const entry of data.journal) {
      if (entry.updatedAt && (!lastActivity || entry.updatedAt > lastActivity)) lastActivity = entry.updatedAt;
    }
    return {
      ...toPublicUser(user),
      enrollment: data.enrollment,
      completedDays,
      journalCount: data.journal.length,
      lastActivity,
    };
  });
}

export async function setUserRole(targetUserId, role) {
  if (!["user", "admin"].includes(role)) throw new Error("Unknown role.");
  const users = read(KEYS.users, []);
  const index = users.findIndex((item) => item.id === targetUserId);
  if (index < 0) throw new Error("User not found.");
  users[index].role = role;
  write(KEYS.users, users);
}
