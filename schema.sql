-- Run this once in the Supabase SQL editor, then set USE_SUPABASE = true
-- and fill in SUPABASE_URL / SUPABASE_ANON_KEY in src/config.ts.
--
-- There is no auth in this app, so these policies are deliberately open.
-- Only put coaching content in here — nothing about individual children.

create table if not exists public.drills (
  id          text primary key,
  kind        text not null default 'drill',   -- 'drill' | 'move'
  name        text not null,
  youtube_url text,
  description text not null default '',
  layout      jsonb not null default '{"markers":[],"strokes":[]}'::jsonb,
  created_at  bigint not null,
  updated_at  bigint not null
);

-- A training day. blocks = [{ id, drillId, minutes, coaches?: string[] }] in running order;
-- each block's clock time is derived from start + the durations before it.
create table if not exists public.training (
  id     text primary key,
  date   text not null,                 -- YYYY-MM-DD
  start  integer not null default 540,  -- minutes from midnight, 540 = 09:00
  note   text,
  blocks jsonb not null default '[]'::jsonb,
  notes  jsonb not null default '[]'::jsonb   -- [{ id, author, text, createdAt }] written after training
);

create index if not exists training_date_idx on public.training (date);

alter table public.drills   enable row level security;
alter table public.training enable row level security;

create policy "anon full access to drills"
  on public.drills for all using (true) with check (true);

create policy "anon full access to training"
  on public.training for all using (true) with check (true);
