import crypto from "node:crypto";
import fs from "node:fs";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  hashPassword,
  verifyPassword,
  createSession,
  getUserFromRequest,
  deleteSession,
  setSessionCookie,
  clearSessionCookie,
} from "./auth.js";
import { q, one } from "./db.js";
import { PLAN_DAYS } from "../src/data/readingPlan.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: "1mb" }));

// ---------- helpers ----------

function bad(res, status, message) {
  return res.status(status).json({ error: message });
}

async function requireUser(req, res) {
  const user = await getUserFromRequest(req);
  if (!user) {
    bad(res, 401, "Please sign in first.");
    return null;
  }
  return user;
}

async function requireAdmin(req, res) {
  const user = await requireUser(req, res);
  if (!user) return null;
  if (user.role !== "admin") {
    bad(res, 403, "You do not have admin access.");
    return null;
  }
  return user;
}

// ---------- auth ----------

app.post("/api/auth/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanName = String(name || "").trim();
    if (!cleanEmail || !cleanEmail.includes("@")) return bad(res, 400, "Please enter a valid email.");
    if (String(password || "").length < 8) return bad(res, 400, "Password must be at least 8 characters.");
    const existing = await one("select id from profiles where email = $1", [cleanEmail]);
    if (existing) return bad(res, 409, "An account with this email already exists.");
    const id = crypto.randomUUID();
    const passwordHash = hashPassword(password);
    await q(
      "insert into profiles (id, email, display_name, role, password_hash) values ($1, $2, $3, 'user', $4)",
      [id, cleanEmail, cleanName, passwordHash]
    );
    await q("insert into user_preferences (user_id) values ($1) on conflict (user_id) do nothing", [id]);
    const token = await createSession(id);
    setSessionCookie(res, token);
    res.json({ user: { id, email: cleanEmail, name: cleanName, role: "user", createdAt: new Date().toISOString() }, needsEmailConfirmation: false });
  } catch (e) {
    bad(res, 500, e.message || "Could not create your account.");
  }
});

app.post("/api/auth/signin", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();
    const row = await one("select id, email, display_name, role, created_at, password_hash from profiles where email = $1", [cleanEmail]);
    if (!row || !verifyPassword(password || "", row.password_hash)) return bad(res, 401, "Invalid email or password.");
    const token = await createSession(row.id);
    setSessionCookie(res, token);
    res.json({ user: { id: row.id, email: row.email, name: row.display_name || "", role: row.role || "user", createdAt: row.created_at } });
  } catch (e) {
    bad(res, 500, e.message || "Could not sign in.");
  }
});

app.post("/api/auth/signout", async (req, res) => {
  try {
    await deleteSession(req);
    clearSessionCookie(res);
    res.json({ ok: true });
  } catch (e) {
    bad(res, 500, e.message || "Could not sign out.");
  }
});

app.get("/api/auth/me", async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return bad(res, 401, "Not signed in.");
    res.json({ user });
  } catch (e) {
    bad(res, 500, e.message || "Could not check your session.");
  }
});

// ---------- data ----------

app.get("/api/data", async (req, res) => {
  try {
    const user = await requireUser(req, res);
    if (!user) return;
    const [prefsRow, planRow, progressRows, journalRows] = await Promise.all([
      one("select * from user_preferences where user_id = $1", [user.id]),
      one("select * from user_reading_plans where user_id = $1", [user.id]),
      q("select plan_day, passage_index, status, completed_at, updated_at from reading_progress where user_id = $1", [user.id]),
      q("select id, plan_day, title, body, prayer, created_at, updated_at from journal_entries where user_id = $1 order by updated_at desc", [user.id]),
    ]);
    const progress = {};
    for (const r of progressRows) progress[`${r.plan_day}:${r.passage_index}`] = { planDay: r.plan_day, passageIndex: r.passage_index, status: r.status, completedAt: r.completed_at, updatedAt: r.updated_at };
    res.json({
      preferences: prefsRow ? {
        theme: prefsRow.theme,
        preferredTranslation: prefsRow.preferred_translation,
        readingSite: prefsRow.reading_site || "",
        timezone: prefsRow.timezone,
        reminderEnabled: !!prefsRow.reminder_enabled,
        reminderTime: String(prefsRow.reminder_time || "07:00").slice(0, 5),
      } : null,
      enrollment: planRow ? {
        planId: planRow.plan_id,
        startedOn: planRow.started_on,
        startMode: planRow.start_mode,
        isActive: planRow.is_active,
        updatedAt: planRow.updated_at,
      } : null,
      progress,
      journal: journalRows.map((r) => ({
        id: r.id,
        planDay: r.plan_day,
        title: r.title || "",
        body: r.body || "",
        prayer: r.prayer || "",
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      })),
    });
  } catch (e) {
    bad(res, 500, e.message || "Could not load your data.");
  }
});

app.put("/api/preferences", async (req, res) => {
  try {
    const user = await requireUser(req, res);
    if (!user) return;
    const p = req.body || {};
    const row = await one(
      `insert into user_preferences (user_id, theme, preferred_translation, reading_site, timezone, reminder_enabled, reminder_time, updated_at)
       values ($1,$2,$3,$4,$5,$6,$7,now())
       on conflict (user_id) do update set
         theme=excluded.theme, preferred_translation=excluded.preferred_translation,
         reading_site=excluded.reading_site, timezone=excluded.timezone,
         reminder_enabled=excluded.reminder_enabled, reminder_time=excluded.reminder_time, updated_at=now()
       returning *`,
      [user.id, p.theme, p.preferredTranslation, p.readingSite || "", p.timezone, !!p.reminderEnabled, p.reminderTime]
    );
    res.json({
      theme: row.theme,
      preferredTranslation: row.preferred_translation,
      readingSite: row.reading_site || "",
      timezone: row.timezone,
      reminderEnabled: !!row.reminder_enabled,
      reminderTime: String(row.reminder_time || "07:00").slice(0, 5),
    });
  } catch (e) {
    bad(res, 500, e.message || "Could not save your preference.");
  }
});

app.put("/api/enrollment", async (req, res) => {
  try {
    const user = await requireUser(req, res);
    if (!user) return;
    const { startedOn, startMode } = req.body || {};
    const row = await one(
      `insert into user_reading_plans (user_id, plan_id, started_on, start_mode, is_active, updated_at)
       values ($1, 'selah-365', $2, $3, true, now())
       on conflict (user_id) do update set
         started_on=excluded.started_on, start_mode=excluded.start_mode, is_active=true, updated_at=now()
       returning *`,
      [user.id, startedOn, startMode]
    );
    res.json({
      planId: row.plan_id,
      startedOn: row.started_on,
      startMode: row.start_mode,
      isActive: row.is_active,
      updatedAt: row.updated_at,
    });
  } catch (e) {
    bad(res, 500, e.message || "Could not save your plan.");
  }
});

app.put("/api/progress", async (req, res) => {
  try {
    const user = await requireUser(req, res);
    if (!user) return;
    const rows = req.body?.rows || [];
    for (const r of rows) {
      await q(
        `insert into reading_progress (user_id, plan_day, passage_index, status, completed_at, updated_at)
         values ($1,$2,$3,$4,$5,now())
         on conflict (user_id, plan_day, passage_index) do update set
           status=excluded.status, completed_at=excluded.completed_at, updated_at=now()`,
        [user.id, r.planDay, r.passageIndex, r.status, r.completedAt || null]
      );
    }
    res.json({ ok: true });
  } catch (e) {
    bad(res, 500, e.message || "Could not save your progress.");
  }
});

app.post("/api/journal", async (req, res) => {
  try {
    const user = await requireUser(req, res);
    if (!user) return;
    const e = req.body || {};
    if (e.id) {
      const row = await one(
        `update journal_entries set title=$1, body=$2, prayer=$3, plan_day=$4, updated_at=now()
         where id=$5 and user_id=$6 returning id, plan_day, title, body, prayer, created_at, updated_at`,
        [e.title ?? "", e.body ?? "", e.prayer ?? "", e.planDay, e.id, user.id]
      );
      if (!row) return bad(res, 404, "Reflection not found.");
      res.json({ id: row.id, planDay: row.plan_day, title: row.title || "", body: row.body || "", prayer: row.prayer || "", createdAt: row.created_at, updatedAt: row.updated_at });
    } else {
      const row = await one(
        `insert into journal_entries (user_id, plan_day, title, body, prayer)
         values ($1,$2,$3,$4,$5) returning id, plan_day, title, body, prayer, created_at, updated_at`,
        [user.id, e.planDay, e.title ?? "", e.body ?? "", e.prayer ?? ""]
      );
      res.json({ id: row.id, planDay: row.plan_day, title: row.title || "", body: row.body || "", prayer: row.prayer || "", createdAt: row.created_at, updatedAt: row.updated_at });
    }
  } catch (err) {
    bad(res, 500, err.message || "Could not save your reflection.");
  }
});

app.delete("/api/journal/:id", async (req, res) => {
  try {
    const user = await requireUser(req, res);
    if (!user) return;
    await q("delete from journal_entries where id = $1 and user_id = $2", [req.params.id, user.id]);
    res.json({ ok: true });
  } catch (e) {
    bad(res, 500, e.message || "Could not delete your reflection.");
  }
});

app.patch("/api/profile", async (req, res) => {
  try {
    const user = await requireUser(req, res);
    if (!user) return;
    const { name } = req.body || {};
    const row = await one(
      "update profiles set display_name = $1 where id = $2 returning id, email, display_name, role, created_at",
      [String(name || "").trim(), user.id]
    );
    res.json({ id: row.id, email: row.email, name: row.display_name || "", role: row.role || "user", createdAt: row.created_at });
  } catch (e) {
    bad(res, 500, e.message || "Could not update your name.");
  }
});

// ---------- admin ----------

app.get("/api/admin/users", async (req, res) => {
  try {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const profiles = await q("select id, email, display_name, role, created_at from profiles order by created_at desc");
    const plans = await q("select user_id, plan_id, started_on, start_mode, is_active, updated_at from user_reading_plans");
    const progress = await q("select user_id, plan_day, passage_index, status, completed_at, updated_at from reading_progress");
    const journals = await q("select user_id, updated_at from journal_entries");
    const planByUser = new Map(plans.map((r) => [r.user_id, { planId: r.plan_id, startedOn: r.started_on, startMode: r.start_mode, isActive: r.is_active, updatedAt: r.updated_at }]));
    const progressByUser = new Map();
    for (const r of progress) {
      if (!progressByUser.has(r.user_id)) progressByUser.set(r.user_id, { map: {}, lastActivity: null });
      const b = progressByUser.get(r.user_id);
      b.map[`${r.plan_day}:${r.passage_index}`] = { planDay: r.plan_day, passageIndex: r.passage_index, status: r.status, completedAt: r.completed_at, updatedAt: r.updated_at };
      const stamp = r.completed_at || r.updated_at;
      if (stamp && (!b.lastActivity || stamp > b.lastActivity)) b.lastActivity = stamp;
    }
    const journalByUser = new Map();
    for (const r of journals) {
      if (!journalByUser.has(r.user_id)) journalByUser.set(r.user_id, { count: 0, lastActivity: null });
      const b = journalByUser.get(r.user_id);
      b.count += 1;
      if (r.updated_at && (!b.lastActivity || r.updated_at > b.lastActivity)) b.lastActivity = r.updated_at;
    }
    const result = profiles.map((p) => {
      const prog = progressByUser.get(p.id)?.map || {};
      let completedDays = 0;
      for (const day of PLAN_DAYS) {
        if (day.references.every((r) => prog[`${day.day}:${r.sequence}`]?.status === "completed")) completedDays += 1;
      }
      const stamps = [progressByUser.get(p.id)?.lastActivity, journalByUser.get(p.id)?.lastActivity].filter(Boolean).sort();
      return {
        id: p.id,
        email: p.email,
        name: p.display_name || "",
        role: p.role || "user",
        createdAt: p.created_at,
        enrollment: planByUser.get(p.id) || null,
        completedDays,
        journalCount: journalByUser.get(p.id)?.count || 0,
        lastActivity: stamps.length ? stamps[stamps.length - 1] : null,
      };
    });
    res.json(result);
  } catch (e) {
    bad(res, 500, e.message || "Could not load admin data.");
  }
});

app.patch("/api/admin/users/:id/role", async (req, res) => {
  try {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const { role } = req.body || {};
    if (role !== "user" && role !== "admin") return bad(res, 400, "Role must be user or admin.");
    if (req.params.id === admin.id && role === "user") return bad(res, 400, "You cannot remove your own admin role.");
    await q("update profiles set role = $1 where id = $2", [role, req.params.id]);
    res.json({ ok: true });
  } catch (e) {
    bad(res, 500, e.message || "Could not change the role.");
  }
});

// ---------- unknown API routes ----------

app.use("/api", (req, res) => bad(res, 404, "Not found."));

// ---------- static + spa fallback ----------

const distDir = path.resolve(__dirname, "..", "dist");
const indexHtml = path.join(distDir, "index.html");
const hasBuild = fs.existsSync(indexHtml);

if (hasBuild) {
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    res.sendFile(indexHtml, (err) => {
      if (err && !res.headersSent) res.status(404).send("Page not found.");
    });
  });
} else {
  app.use((req, res) => {
    res.status(404).json({
      error: "No built app found. Use npm run dev for development, or run npm run build first.",
    });
  });
}

// ---------- error handler ----------

app.use((err, req, res, _next) => {
  console.error("Unhandled request error:", err);
  if (res.headersSent) return;
  if (req.path.startsWith("/api")) return bad(res, 500, "Something went wrong. Please try again.");
  res.status(500).send("Something went wrong.");
});

const PORT = process.env.API_PORT || 8787;
const server = app.listen(PORT, "127.0.0.1", () => {
  console.log(`Walk With Me API listening on http://127.0.0.1:${PORT}`);
});
server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use. Stop the other server or set API_PORT in .env.local.`);
    process.exit(1);
  }
  console.error("Server error:", err);
});
