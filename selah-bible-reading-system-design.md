# Selah — Bible Reading & Reflection
## System Design and Implementation Plan

**Project type:** Personal Bible reading tracker, study companion and devotional journal  
**Frontend:** React + Vite  
**Hosting:** Vercel  
**Database and authentication:** Supabase (PostgreSQL + Supabase Auth)  
**Styling:** Bootstrap 5 + custom CSS  
**Initial target:** Responsive web application, mobile-first  
**Plan year:** Configurable (default to the calendar year selected by the user)

---

## 1. Project vision

Selah is a personal Bible reading and reflection application. It turns a year-long Bible reading schedule into a daily routine that combines:

1. **Read** — follow a structured daily reading plan.
2. **Understand** — explore concise explanations, context, themes and cross-references.
3. **Reflect** — record notes, questions, prayers and personal applications.
4. **Track** — see daily, monthly and annual reading progress.

The goal is not merely to count completed chapters. The application should encourage thoughtful engagement with Scripture and make it easy to return to previous readings and reflections.

### Design principles

- Calm, uncluttered and welcoming interface.
- Mobile-first, responsive layouts.
- Fast access to today's reading.
- Reading progress must never be confused with journal content.
- Devotional content must identify its sources and distinguish scholarship from personal application.
- The reading schedule must be editable/importable without changing a user's saved progress.
- Avoid gamification that makes Bible reading feel like a competition. Streaks and statistics are optional encouragement, not the purpose.

---

## 2. Important source-plan note

The supplied X post is the intended source for the twelve monthly reading-plan images:

https://x.com/churchtalkative/status/2138372051283157352

The post could not be retrieved in the research environment, so its individual daily references have **not** been transcribed or guessed in this document.

Before populating the production plan, obtain the twelve images (or screenshots) from the post and transcribe each date and Bible reference. Verify the transcription against the images. The application should support importing the resulting CSV/JSON rather than hard-coding readings into React components.

Suggested import format:

```csv
plan_year,month,day,sequence,book,chapter_start,verse_start,chapter_end,verse_end,display_reference
2027,1,1,1,Genesis,1,,,1,Genesis 1
2027,1,1,2,Matthew,1,,,1,Matthew 1
```

For a multi-chapter or multi-book reading, create one row per passage and keep the same `plan_year`, `month`, and `day`. The example rows above are format examples only, **not** a transcription of the X plan.

Import validation should check:
- Valid month and day for the selected year.
- Known Bible book names and canonical order.
- Positive chapter and verse numbers.
- End chapter/verse not preceding the start.
- Duplicate sequence numbers for a day.
- Missing dates and unexpectedly empty months.
- Whether a passage crosses chapter boundaries.

A plan can contain 365 or 366 dates depending on the year and source plan. Do not silently invent a reading for a missing date.

---

## 3. Technology choices

| Layer | Technology | Responsibility |
|---|---|---|
| UI | React | Components and application state |
| Build tooling | Vite | Local development and production build |
| Language | JavaScript initially; TypeScript is a good later upgrade | Application logic |
| CSS | Bootstrap 5 + custom CSS | Responsive layout and visual system |
| Routing | React Router | Dashboard, plan, reading and journal routes |
| Backend services | Supabase | Hosted PostgreSQL, authentication and data API |
| Authentication | Supabase Auth | Sign-in and session management |
| Database | PostgreSQL | Reading plan, progress, study notes and journal |
| Charts | Chart.js + react-chartjs-2 | Progress visualisations |
| Icons | Bootstrap Icons or Lucide React | Consistent interface icons |
| Hosting | Vercel | Frontend deployment and preview deployments |
| Version control | Git + GitHub | Source history and deployment workflow |

### Why React + Vite + Vercel?

Vite provides a lightweight React development setup and a production build suitable for static hosting. Vercel can detect a Vite project, build it and serve the generated `dist` directory. Git integration also makes preview and production deployments straightforward.

### Why Supabase?

A separate custom API server is unnecessary for the first version. Supabase provides:
- Managed PostgreSQL.
- User authentication.
- A JavaScript client.
- Database access policies using Row Level Security (RLS).
- Optional file storage for future attachments or exports.

The Supabase publishable key may be used in the browser when database policies are correctly configured. Never expose a Supabase secret/service-role key in frontend code or a `VITE_` variable.

---

## 4. System architecture

```text
                 USER (Phone / Tablet / Desktop)
                              |
                              v
                    React + Vite Application
                              |
               +--------------+---------------+
               |              |               |
               v              v               v
           Dashboard      Reading Plan     Journal
               |              |               |
               +--------------+---------------+
                              |
                              v
                    Supabase JavaScript SDK
                              |
                    Supabase Authentication
                              |
                              v
                    PostgreSQL + RLS
                    |        |        |
                    v        v        v
                 Plans    Progress   Journal
                    |
                    v
              Study Content
              (curated notes,
               citations and
               references)

       GitHub Repository  ------>  Vercel Deployment
```

### Main data flow

1. User signs in through Supabase Auth.
2. React obtains the authenticated session.
3. The app retrieves the active reading plan and today's scheduled passages.
4. The user opens a passage, marks it read, or saves a reflection.
5. React sends the change through the Supabase client.
6. PostgreSQL stores the change, and RLS ensures the user can only access their own private progress and journal records.
7. The dashboard recalculates progress from the stored records.

The reading-plan catalogue can be shared/read-only, while progress, notes, bookmarks and preferences are user-owned.

---

## 5. Application modules and routes

| Route | Page | Purpose |
|---|---|---|
| `/` | Dashboard | Today's reading, progress and recent reflections |
| `/plan` | Reading plan | Year overview and monthly navigation |
| `/plan/:year/:month` | Monthly plan | Daily schedule for one month |
| `/read/:readingId` | Reading detail | Scripture references, study notes and completion |
| `/journal` | Journal | Search and browse personal entries |
| `/journal/:entryId` | Journal entry | View or edit a reflection |
| `/progress` | Progress | Monthly and annual statistics |
| `/bookmarks` | Bookmarks | Saved passages |
| `/settings` | Settings | Profile, plan year, Bible translation and preferences |
| `/login` | Sign in | Authentication |

Protect private routes so signed-out users are redirected to sign in. A future public demo mode may expose sample data without exposing private journal content.

---

## 6. User interface design

### 6.1 Dashboard

The dashboard should include:

- Greeting and current date.
- A prominent **Continue today's reading** card.
- Today's passage references.
- Reading completion indicator.
- Annual progress bar.
- Monthly completion summary.
- Current reading streak (optional).
- Recent journal entries.
- A short daily devotional thought.

Example layout:

```text
+--------------------------------------------------+
| Selah                              Profile / Menu |
+--------------------------------------------------+
| Good morning                                     |
| Make space for the Word today.                   |
|                                                  |
| TODAY'S READING                                  |
| Genesis 1–2                                      |
| [Open reading]                 [Mark completed]  |
|                                                  |
| YEARLY PROGRESS                                  |
| 24 / 365 days completed                          |
| [==================................]             |
|                                                  |
| THIS MONTH                                       |
|  18 completed     4 remaining     2 missed       |
|                                                  |
| RECENT REFLECTIONS                               |
| "God's faithfulness..."                          |
+--------------------------------------------------+
```

This is a conceptual layout, not a claim about actual progress values.

### 6.2 Reading-plan page

- Display all twelve months as a grid or list.
- Each month shows completion percentage.
- Selecting a month opens its daily schedule.
- Each day shows the reading references and status.
- Use clear states: Not started, In progress, Completed.
- Allow users to open past and future dates.
- A missed day remains available; later completion should not be blocked.

### 6.3 Reading and study page

Recommended sections:

1. **Reading** — list of passages and translation selector.
2. **Overview** — concise summary of the chapter or passage.
3. **Context** — author/audience where known, historical setting, literary genre and surrounding context.
4. **Key verses** — selected verses with explanation.
5. **Themes** — important theological and literary themes.
6. **Cross-references** — related passages with a short explanation of the connection.
7. **Reflect** — questions and application prompts.
8. **My notes** — personal notes, questions and prayer.

A user should be able to mark each scheduled passage as read. The daily item is complete only when all required passages for that date are complete. If the user prefers a simple daily checkbox, provide that as an alternative completion mode.

### 6.4 Journal

- Create, edit and delete entries.
- Associate an entry with a reading date and one or more Scripture references.
- Add a title, free-form note, reflection prompts and prayer.
- Search entries by text or Scripture reference.
- Filter by month, book of the Bible or entry type.
- Autosave carefully, with a visible saved/unsaved state.
- Export entries to Markdown or JSON in a future release.

### 6.5 Progress page

Useful statistics:
- Scheduled reading days.
- Completed days.
- Partially completed days.
- Not-started days.
- Completion percentage.
- Monthly completion chart.
- Books read and chapters completed, where the data model supports accurate calculation.
- Reading streak, calculated from consecutive completed scheduled dates.

Do not count a day as missed simply because its date has passed if the user later completes it. Show historical completion separately from current schedule status.

---

## 7. Database design

Use UUID primary keys and UTC timestamps. Store the plan year and local reading date explicitly so progress is not accidentally shifted by timezone conversions.

### 7.1 Entity relationships

```text
auth.users
    |
    +---- user_preferences
    |
    +---- user_reading_plans ---- reading_plans
    |                                  |
    |                                  +---- reading_days
    |                                            |
    |                                            +---- reading_passages
    |
    +---- reading_progress ---------------- reading_passages
    |
    +---- journal_entries
    |          |
    |          +---- journal_entry_passages
    |
    +---- bookmarks
```

### 7.2 Tables

#### `reading_plans`

Stores the identity and metadata of a plan.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | TEXT | Plan name |
| `plan_year` | INTEGER | Intended year |
| `description` | TEXT | Optional description |
| `source_url` | TEXT | Original plan source |
| `is_published` | BOOLEAN | Whether users can select it |
| `created_at` | TIMESTAMPTZ | Creation time |

#### `reading_days`

One scheduled calendar date in a plan.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `plan_id` | UUID | Foreign key |
| `reading_date` | DATE | Calendar date |
| `day_number` | INTEGER | Day within plan/year |
| `title` | TEXT | Optional daily title |

Unique constraint: `(plan_id, reading_date)`.

#### `reading_passages`

One or more Scripture references assigned to a reading day.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `reading_day_id` | UUID | Foreign key |
| `sequence` | INTEGER | Display order |
| `book` | TEXT | Canonical book name |
| `start_chapter` | INTEGER | Starting chapter |
| `start_verse` | INTEGER | Nullable |
| `end_chapter` | INTEGER | Nullable |
| `end_verse` | INTEGER | Nullable |
| `display_reference` | TEXT | Human-readable reference |

Keep structured chapter/verse fields as well as the display string. This supports filtering, validation and future Scripture API integration.

#### `user_reading_plans`

Connects a user to a selected plan.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `user_id` | UUID | `auth.users` |
| `plan_id` | UUID | Selected plan |
| `started_on` | DATE | User's start date |
| `is_active` | BOOLEAN | Current plan |

#### `reading_progress`

Stores completion at passage level.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `user_id` | UUID | Owner |
| `reading_passage_id` | UUID | Scheduled passage |
| `status` | TEXT | `not_started`, `in_progress`, `completed` |
| `completed_at` | TIMESTAMPTZ | Nullable |
| `updated_at` | TIMESTAMPTZ | Last update |

Unique constraint: `(user_id, reading_passage_id)`.

The UI can calculate a day's status from its passages:
- Not started: no passages completed or started.
- In progress: at least one passage started/completed, but not all completed.
- Completed: every scheduled passage completed.

#### `journal_entries`

Stores personal reflections.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `user_id` | UUID | Owner |
| `reading_day_id` | UUID | Nullable link to a scheduled day |
| `title` | TEXT | Optional title |
| `body` | TEXT | Main reflection |
| `what_stood_out` | TEXT | Optional prompt |
| `what_i_learned` | TEXT | Optional prompt |
| `application` | TEXT | Optional prompt |
| `prayer` | TEXT | Optional prayer |
| `created_at` | TIMESTAMPTZ | Creation time |
| `updated_at` | TIMESTAMPTZ | Last update |

#### `journal_entry_passages`

Many-to-many link between journal entries and Scripture passages/references.

| Column | Type | Notes |
|---|---|---|
| `journal_entry_id` | UUID | Foreign key |
| `reading_passage_id` | UUID | Foreign key |

#### `study_notes`

Curated application content, not the user's private journal.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `book` | TEXT | Bible book |
| `chapter_start` | INTEGER | Start chapter |
| `chapter_end` | INTEGER | End chapter |
| `title` | TEXT | Note heading |
| `overview` | TEXT | Original summary |
| `historical_context` | TEXT | Context |
| `interpretation` | TEXT | Explanation |
| `application` | TEXT | Devotional application |
| `review_status` | TEXT | Draft/reviewed/published |
| `created_at` | TIMESTAMPTZ | Creation time |
| `updated_at` | TIMESTAMPTZ | Last update |

#### `study_note_sources`

Tracks the resources used to prepare each study note.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `study_note_id` | UUID | Foreign key |
| `source_title` | TEXT | Book/article/video title |
| `publisher` | TEXT | Publisher/organisation |
| `source_url` | TEXT | URL |
| `author` | TEXT | Nullable |
| `accessed_at` | DATE | Research date |
| `citation_note` | TEXT | Specific attribution |

#### `bookmarks`

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `user_id` | UUID | Owner |
| `book` | TEXT | Bible book |
| `chapter` | INTEGER | Chapter |
| `verse_start` | INTEGER | Nullable |
| `verse_end` | INTEGER | Nullable |
| `note` | TEXT | Optional bookmark note |
| `created_at` | TIMESTAMPTZ | Creation time |

#### `user_preferences`

| Column | Type | Notes |
|---|---|---|
| `user_id` | UUID | Primary key, auth user |
| `preferred_translation` | TEXT | Bible translation |
| `timezone` | TEXT | IANA timezone |
| `week_starts_on` | INTEGER | 0–6 |
| `reminder_enabled` | BOOLEAN | Future feature |
| `created_at` | TIMESTAMPTZ | Creation time |

---

## 8. Security and Row Level Security

Enable RLS on every table exposed through the Supabase Data API.

Core rules:

- Users can select, insert, update and delete only their own `user_reading_plans`.
- Users can access only their own `reading_progress`.
- Users can access only their own `journal_entries`.
- Users can access only their own bookmarks and preferences.
- Published reading plans and reviewed study notes can be readable to authenticated users (or public visitors if deliberately configured).
- Only an authorised administrator can insert, update or publish shared plans and study notes.

Example policy for a private journal table:

```sql
alter table public.journal_entries enable row level security;

create policy "Users can read their own journal entries"
on public.journal_entries
for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can create their own journal entries"
on public.journal_entries
for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can update their own journal entries"
on public.journal_entries
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete their own journal entries"
on public.journal_entries
for delete
to authenticated
using (auth.uid() = user_id);
```

Apply equivalent ownership policies to all user-owned tables. For linked records, ensure the referenced reading day or passage belongs to a plan the user is allowed to access. Do not rely only on hiding UI controls for security.

---

## 9. Scripture and devotional content strategy

### 9.1 Scripture text

Do not assume that every Bible translation is free to reproduce.

Options:
- Start with Scripture references and links to a Bible website/app.
- Integrate a Bible API whose terms explicitly permit the intended display and use.
- Use a public-domain translation where appropriate, while clearly identifying the translation.
- Add other translations only after confirming licensing, attribution and usage limits.

Store the translation identifier with any cached text. Do not scrape Bible websites or redistribute copyrighted Bible text without permission.

### 9.2 Study-note structure

Each note should follow a repeatable editorial template:

**Passage:** Genesis 1 (example of a reference format)

**1. Overview**  
A concise explanation of the passage's main movement and purpose.

**2. Historical and literary context**  
Explain the setting, audience where known, genre, structure and relationship to surrounding chapters. Avoid presenting uncertain authorship or dating as settled fact.

**3. What does it mean?**  
Explain key phrases and themes in context. Distinguish the text's meaning from a modern application.

**4. Key themes**  
For example: creation, covenant, holiness, wisdom, redemption or discipleship, depending on the passage.

**5. Cross-references**  
Provide related passages and explain why they are connected.

**6. Reflection**  
Offer two to four open-ended questions.

**7. Personal application**  
A short, careful devotional reflection that invites the reader to respond.

**8. Sources**  
List the sources used, with links and attribution.

### 9.3 Editorial and AI-assisted workflow

AI may help draft an initial overview or suggest questions, but it should not be treated as an authority or as a substitute for careful interpretation.

Recommended workflow:
1. Identify the passage and its literary context.
2. Consult the biblical text in the selected translation.
3. Compare reputable commentaries and scholarly resources.
4. Check historical claims and cross-references.
5. Draft an original summary in clear language.
6. Separate established context from interpretive viewpoints.
7. Add source citations.
8. Review the note before publishing it in the app.

Where Christian traditions differ, identify the difference fairly rather than presenting one denominational interpretation as universally accepted.

### 9.4 Suggested research library

- BibleProject — book overviews, biblical themes and literary structure: https://bibleproject.com/
- Bible Odyssey (Society of Biblical Literature) — biblical scholarship and historical context: https://www.bibleodyssey.org/
- NET Bible — translation notes and textual explanations: https://netbible.org/
- OpenBible.info — topical references and cross-references: https://www.openbible.info/
- STEP Bible — language tools and biblical study resources: https://www.stepbible.org/

These are research starting points. Record the exact article, video, commentary or note used for each study entry. Check licensing before reproducing transcripts, articles, diagrams or translation text. Prefer original summaries with citations over copied material.

---

## 10. Suggested React file structure

```text
selah/
│
├── public/
│   ├── favicon.svg
│   └── images/
│       └── logo.svg
│
├── src/
│   ├── assets/
│   │   ├── images/
│   │   └── styles/
│   │       ├── variables.css
│   │       ├── global.css
│   │       └── responsive.css
│   │
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppLayout.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   └── MobileNavigation.jsx
│   │   ├── dashboard/
│   │   │   ├── TodayReadingCard.jsx
│   │   │   ├── ProgressOverview.jsx
│   │   │   ├── MonthlySummary.jsx
│   │   │   └── RecentReflections.jsx
│   │   ├── reading/
│   │   │   ├── ReadingDayCard.jsx
│   │   │   ├── PassageList.jsx
│   │   │   ├── ReadingStatus.jsx
│   │   │   └── TranslationSelector.jsx
│   │   ├── study/
│   │   │   ├── PassageOverview.jsx
│   │   │   ├── HistoricalContext.jsx
│   │   │   ├── KeyThemes.jsx
│   │   │   ├── CrossReferences.jsx
│   │   │   └── ReflectionQuestions.jsx
│   │   ├── journal/
│   │   │   ├── JournalEditor.jsx
│   │   │   ├── JournalCard.jsx
│   │   │   └── JournalSearch.jsx
│   │   └── common/
│   │       ├── Loading.jsx
│   │       ├── EmptyState.jsx
│   │       ├── ConfirmDialog.jsx
│   │       └── ProgressBar.jsx
│   │
│   ├── pages/
│   │   ├── Dashboard.jsx
│   │   ├── ReadingPlan.jsx
│   │   ├── MonthlyPlan.jsx
│   │   ├── ReadingDetail.jsx
│   │   ├── Journal.jsx
│   │   ├── JournalDetail.jsx
│   │   ├── Progress.jsx
│   │   ├── Bookmarks.jsx
│   │   ├── Settings.jsx
│   │   └── Login.jsx
│   │
│   ├── hooks/
│   │   ├── useAuth.js
│   │   ├── useReadingPlan.js
│   │   ├── useReadingProgress.js
│   │   └── useJournal.js
│   │
│   ├── services/
│   │   ├── readingPlanService.js
│   │   ├── progressService.js
│   │   ├── journalService.js
│   │   ├── studyNotesService.js
│   │   └── bibleService.js
│   │
│   ├── lib/
│   │   └── supabaseClient.js
│   │
│   ├── context/
│   │   └── AuthContext.jsx
│   │
│   ├── utils/
│   │   ├── dateUtils.js
│   │   ├── progressUtils.js
│   │   ├── bibleReferenceUtils.js
│   │   └── validation.js
│   │
│   ├── App.jsx
│   └── main.jsx
│
├── supabase/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql
│   │   ├── 002_rls_policies.sql
│   │   └── 003_seed_reference_data.sql
│   └── seed/
│       └── reading-plan-template.csv
│
├── scripts/
│   └── import-reading-plan.js
│
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── vite.config.js
├── vercel.json
└── README.md
```

### Folder responsibilities

- `components/`: reusable interface elements.
- `pages/`: route-level screens.
- `hooks/`: reusable React state and data-fetching logic.
- `services/`: database operations, separated from presentation.
- `lib/`: external client initialisation.
- `context/`: global authentication state.
- `utils/`: pure helper functions.
- `supabase/migrations/`: version-controlled database schema and policies.
- `supabase/seed/`: sample or initial plan data.
- `scripts/`: plan import and validation tools.

---

## 11. Initial implementation

### 11.1 Create the React application

```bash
npm create vite@latest selah -- --template react
cd selah
npm install
```

Install the main dependencies:

```bash
npm install @supabase/supabase-js
npm install react-router-dom
npm install bootstrap bootstrap-icons
npm install chart.js react-chartjs-2
npm install lucide-react
```

Run locally:

```bash
npm run dev
```

### 11.2 Environment variables

Create `.env.local`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

Add `.env.local` to `.gitignore`. Never commit real credentials.

### 11.3 Supabase client

`src/lib/supabaseClient.js`

```javascript
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Missing Supabase environment variables.");
}

export const supabase = createClient(supabaseUrl, supabaseKey);
```

### 11.4 Application entry point

`src/main.jsx`

```jsx
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./assets/styles/global.css";
import App from "./App";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
```

### 11.5 Routing

`src/App.jsx`

```jsx
import { Routes, Route } from "react-router-dom";

import Dashboard from "./pages/Dashboard";
import ReadingPlan from "./pages/ReadingPlan";
import MonthlyPlan from "./pages/MonthlyPlan";
import ReadingDetail from "./pages/ReadingDetail";
import Journal from "./pages/Journal";
import Progress from "./pages/Progress";
import Settings from "./pages/Settings";

import AppLayout from "./components/layout/AppLayout";

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/plan" element={<ReadingPlan />} />
        <Route path="/plan/:year/:month" element={<MonthlyPlan />} />
        <Route path="/read/:readingId" element={<ReadingDetail />} />
        <Route path="/journal" element={<Journal />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}
```

Authentication guards and error/404 routes should be added before production.

### 11.6 Example reading-progress service

`src/services/progressService.js`

```javascript
import { supabase } from "../lib/supabaseClient";

export async function updatePassageProgress({
  userId,
  passageId,
  status
}) {
  const completedAt =
    status === "completed" ? new Date().toISOString() : null;

  const { data, error } = await supabase
    .from("reading_progress")
    .upsert(
      {
        user_id: userId,
        reading_passage_id: passageId,
        status,
        completed_at: completedAt,
        updated_at: new Date().toISOString()
      },
      { onConflict: "user_id,reading_passage_id" }
    )
    .select()
    .single();

  if (error) throw error;

  return data;
}
```

The authenticated user's ID must come from the validated Supabase session, not from a user-editable form field. RLS remains the security boundary.

### 11.7 Example journal service

`src/services/journalService.js`

```javascript
import { supabase } from "../lib/supabaseClient";

export async function createJournalEntry(entry) {
  const { data, error } = await supabase
    .from("journal_entries")
    .insert(entry)
    .select()
    .single();

  if (error) throw error;

  return data;
}

export async function getJournalEntries() {
  const { data, error } = await supabase
    .from("journal_entries")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data;
}
```

RLS should enforce ownership even if a service is accidentally called with an invalid user ID.

---

## 12. Reading-plan import process

The plan should be imported once and then maintained through a controlled admin/import workflow.

Recommended process:

1. Obtain the original twelve monthly images.
2. Transcribe each date and Scripture reference.
3. Store the transcription in a CSV file.
4. Run a validation script.
5. Review the output against the original images.
6. Import the validated data into `reading_plans`, `reading_days` and `reading_passages`.
7. Publish the plan.
8. Allow users to select it.

Suggested future command:

```bash
npm run import:plan -- --file ./supabase/seed/reading-plan.csv
```

The importer should be idempotent: rerunning it should not create duplicate reading days or passages. Use a stable plan identifier and database unique constraints.

Do not use OCR output without human verification. A single incorrect chapter or verse can make the daily schedule unreliable.

---

## 13. Deployment on Vercel

### Step 1 — GitHub

Create a repository and push the project:

```bash
git init
git add .
git commit -m "Initial Selah application"
git branch -M main
git remote add origin YOUR_GITHUB_REPOSITORY_URL
git push -u origin main
```

### Step 2 — Supabase

1. Create a Supabase project.
2. Run the SQL migrations.
3. Enable authentication and configure the sign-in method.
4. Apply and test RLS policies.
5. Add the project URL and publishable key to the local environment.
6. Import the verified reading plan.

### Step 3 — Vercel

1. Sign in to Vercel.
2. Import the GitHub repository.
3. Select Vite as the framework preset.
4. Confirm the build command is `npm run build`.
5. Confirm the output directory is `dist`.
6. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to Vercel environment variables.
7. Deploy.

For Vite single-page applications, configure a fallback rewrite so direct visits and reloads of nested React Router routes serve `index.html`.

`vercel.json`

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

After deployment, test sign-in, direct navigation, refresh behaviour, database writes and journal privacy.

---

## 14. Development roadmap

### Phase 1 — Foundation

- [ ] Create React + Vite project.
- [ ] Install Bootstrap and dependencies.
- [ ] Create responsive application layout.
- [ ] Configure React Router.
- [ ] Create Supabase project and client.
- [ ] Set up authentication.
- [ ] Create database migrations and RLS policies.

**Deliverable:** A deployed application with a working login and navigation shell.

### Phase 2 — Reading plan

- [ ] Obtain the twelve source images.
- [ ] Transcribe and verify the daily references.
- [ ] Create plan import CSV.
- [ ] Build import validation script.
- [ ] Import the plan.
- [ ] Build year and month views.
- [ ] Build daily reading cards.

**Deliverable:** The actual source reading plan is visible in the application.

### Phase 3 — Reading progress

- [ ] Mark individual passages as started/completed.
- [ ] Calculate daily completion status.
- [ ] Calculate monthly and annual progress.
- [ ] Add catch-up support for previous dates.
- [ ] Build progress charts.

**Deliverable:** Progress is saved to the user's account and remains after signing out and back in.

### Phase 4 — Journal

- [ ] Create journal editor.
- [ ] Add optional reflection prompts.
- [ ] Link entries to reading days/passages.
- [ ] Add editing and deletion.
- [ ] Add search and filters.
- [ ] Add save-state feedback.

**Deliverable:** A private, searchable devotional journal.

### Phase 5 — Study notes

- [ ] Create study-note content model.
- [ ] Add source attribution.
- [ ] Prepare notes for the first group of readings.
- [ ] Review biblical context and interpretation.
- [ ] Add key themes and cross-references.
- [ ] Add reflection questions.

**Deliverable:** A useful, referenced study companion. Expand coverage gradually rather than publishing unreviewed notes for every chapter.

### Phase 6 — Polish and launch

- [ ] Test mobile and desktop layouts.
- [ ] Test RLS with two separate user accounts.
- [ ] Test plan import and duplicate handling.
- [ ] Test journal autosave and error handling.
- [ ] Add loading, empty and error states.
- [ ] Test deployment and direct route refresh.
- [ ] Add privacy and backup/export guidance.

**Deliverable:** A reliable personal application ready for everyday use.

---

## 15. Future enhancements

These are deliberately outside the first release:

- Optional daily reading reminders.
- Installable Progressive Web App (PWA).
- Offline access to the plan and previously loaded notes.
- Audio Bible integration through a licensed provider.
- Multiple Bible translations.
- Scripture highlighting.
- Tags for reflections, such as Faith, Prayer, Obedience and Forgiveness.
- Prayer journal and answered-prayer tracking.
- Export the journal to Markdown or PDF.
- Search across Scripture references and personal notes.
- Annual archive so previous years remain accessible.
- Optional AI-assisted study questions with source citations and clear review status.

Avoid adding an AI chat feature before the basic reading, progress and journaling experience works well.

---

## 16. Acceptance criteria

The first usable release is complete when:

1. A user can sign in and sign out.
2. The verified twelve-month reading plan is displayed correctly.
3. A user can navigate to any scheduled date.
4. A user can mark each passage as not started, in progress or completed.
5. Daily and annual progress are calculated correctly.
6. A user can create, edit, search and delete personal journal entries.
7. A journal entry can be associated with a Bible reading.
8. The application works on mobile and desktop.
9. Refreshing or signing back in does not lose saved data.
10. One user cannot access another user's private journal or progress.
11. Study notes identify their sources and distinguish interpretation from devotional application.
12. The application can be redeployed by pushing changes to GitHub.

---

## 17. References and implementation documentation

Technical documentation:

1. Vite — Getting Started: https://vite.dev/guide/
2. Vite — Static deployment: https://vite.dev/guide/static-deploy.html
3. Vercel — Vite deployment: https://vercel.com/docs/frameworks/frontend/vite
4. Supabase — React quickstart: https://supabase.com/docs/guides/getting-started/quickstarts/reactjs
5. Supabase — React authentication: https://supabase.com/docs/guides/auth/quickstarts/react
6. Supabase — Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security
7. React Router — Documentation: https://reactrouter.com/

Biblical research resources:

1. BibleProject: https://bibleproject.com/
2. Bible Odyssey: https://www.bibleodyssey.org/
3. NET Bible: https://netbible.org/
4. OpenBible.info: https://www.openbible.info/
5. STEP Bible: https://www.stepbible.org/

---

## 18. Recommended first milestone

Build the foundation and the actual reading-plan experience before investing time in extensive devotional content.

The first milestone should be:

- A working dashboard.
- Twelve monthly views.
- Correct daily passages from the supplied source.
- Passage-level completion tracking.
- A simple personal notes field for each reading day.

Once this works, add the richer journal and reviewed devotional notes. This approach gives you a useful application early and keeps the architecture maintainable as the project grows.

**Important outstanding input:** The twelve monthly reading-plan images from the X post are required to populate the actual daily schedule accurately. The schema and importer are designed for them, but no dates or references have been invented.
