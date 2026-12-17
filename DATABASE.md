# AICA Database Schema (PostgreSQL / Supabase)

When running in **Guest Mode**, AICA persists user records locally in `localStorage`. When **Supabase** is configured, apply the following SQL migration in the Supabase SQL Editor to enable authenticated multi-device storage with Row-Level Security (RLS).

## Passwordless Email OTP Setup (Supabase Auth)

AICA uses **passwordless Email OTP authentication** (`signInWithOtp` + `verifyOtp({ email, token, type: 'email' })`). No password forms or Google OAuth are required.

1. In Supabase Dashboard, open **Authentication → Providers** and ensure **Email** is enabled.
2. Open **Authentication → Email Templates → Magic Link** and customize the email body to prominently include `{{ .Token }}` (the 6-digit OTP code), for example:
   ```html
   <h2>Your AICA Sign-In Code</h2>
   <p>Enter this 6-digit verification code in AICA:</p>
   <p style="font-size: 24px; font-weight: bold; letter-spacing: 4px;">{{ .Token }}</p>
   ```
   > **Important**: By default Supabase sends a confirmation link (`{{ .ConfirmationURL }}`). Adding `{{ .Token }}` ensures users receive the 6-digit OTP required by the AICA OTP verification step.
3. Run the SQL schema below so `public.aica_user_workspaces` enforces RLS (`auth.uid() = user_id`), ensuring users can only read and update their own synced data.

```sql
-- Enable UUID extension
create extension if not exists "pgcrypto";

-- 1. User Profiles & Preferences
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Learner',
  target_career text not null default 'AI Engineer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferred_language text not null default 'Simple English',
  preferred_level text not null default 'Beginner',
  preferred_depth text not null default 'Standard explanation',
  theme text not null default 'dark',
  reduced_motion boolean not null default false,
  daily_goal_minutes integer not null default 30,
  updated_at timestamptz not null default now()
);

-- 2. Subjects, Topics & Cached Lessons
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text
);

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid references public.subjects(id) on delete cascade,
  title text not null,
  is_math boolean not null default false
);

create table if not exists public.generated_lessons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  topic_title text not null,
  level text not null,
  purpose text not null,
  language text not null,
  depth text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

-- 3. Learning Sessions & Progress
create table if not exists public.learning_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_title text not null,
  subject text not null,
  minutes_studied integer not null default 0,
  completed boolean not null default false,
  studied_at timestamptz not null default now()
);

create table if not exists public.learning_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  activity_date date not null,
  minutes_studied integer not null default 0,
  concepts_studied integer not null default 0,
  questions_answered integer not null default 0,
  unique (user_id, activity_date)
);

-- 4. Bookmarks & Notes
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('concept', 'formula', 'question')),
  title text not null,
  subject text not null,
  snippet text,
  created_at timestamptz not null default now()
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  subject text not null,
  topic text not null,
  content text not null,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Bomma Chat Conversations & Messages
create table if not exists public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  feedback text check (feedback in ('up', 'down')),
  created_at timestamptz not null default now()
);

-- 6. Practice Sessions & Answers
create table if not exists public.practice_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic text not null,
  subject text not null,
  total_questions integer not null,
  correct_count integer not null,
  accuracy numeric(5,2) not null,
  duration_seconds integer not null,
  created_at timestamptz not null default now()
);

create table if not exists public.practice_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.practice_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null,
  is_correct boolean not null,
  weak_topic text
);

-- 7. Flashcards & Revision Schedules
create table if not exists public.flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic text not null,
  category text not null,
  front text not null,
  back text not null,
  interval_days integer not null default 0,
  ease_factor numeric(4,2) not null default 2.50,
  repetitions integer not null default 0,
  next_review_date date not null default current_date
);

create table if not exists public.revision_schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic text not null,
  subject text not null,
  stage_days integer not null default 0,
  due_date date not null default current_date,
  confidence text not null default 'reviewing'
);

-- 8. Learning Paths & Progress
create table if not exists public.learning_paths (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal text not null,
  target_role text not null,
  level text not null,
  weekly_hours integer not null default 8,
  created_at timestamptz not null default now()
);

create table if not exists public.learning_path_progress (
  id uuid primary key default gen_random_uuid(),
  path_id uuid not null references public.learning_paths(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  step_title text not null,
  topic_query text not null,
  kind text not null,
  approx_hours numeric(4,1) not null default 2.0,
  completed boolean not null default false
);

-- 9. User Feedback & Guest Workspace Snapshot Sync
create table if not exists public.user_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  area text not null,
  rating integer check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

create table if not exists public.aica_user_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_sessions_user_time on public.learning_sessions(user_id, studied_at desc);
create index if not exists idx_notes_user on public.notes(user_id, updated_at desc);
create index if not exists idx_flashcards_due on public.flashcards(user_id, next_review_date);
create index if not exists idx_revisions_due on public.revision_schedules(user_id, due_date);

-- Row-Level Security (RLS)
alter table public.user_profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.generated_lessons enable row level security;
alter table public.learning_sessions enable row level security;
alter table public.learning_progress enable row level security;
alter table public.bookmarks enable row level security;
alter table public.notes enable row level security;
alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;
alter table public.practice_sessions enable row level security;
alter table public.practice_answers enable row level security;
alter table public.flashcards enable row level security;
alter table public.revision_schedules enable row level security;
alter table public.learning_paths enable row level security;
alter table public.learning_path_progress enable row level security;
alter table public.aica_user_workspaces enable row level security;

create policy "Users manage own workspace" on public.aica_user_workspaces
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own profile" on public.user_profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "Users manage own preferences" on public.user_preferences
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own notes" on public.notes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own bookmarks" on public.bookmarks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own flashcards" on public.flashcards
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own revisions" on public.revision_schedules
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
```
