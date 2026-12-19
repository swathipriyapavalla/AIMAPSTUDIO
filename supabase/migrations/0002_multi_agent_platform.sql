-- WEB GRAFIX Multi-Agent Platform: execution registry and audit trail.
create table if not exists public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  generation_id uuid references public.generations(id) on delete set null,
  product_code text not null default 'interior_studio',
  workflow_code text not null default 'interior_design_v1',
  status text not null default 'queued' check (status in ('queued','running','succeeded','failed','cancelled')),
  input jsonb not null default '{}'::jsonb,
  output jsonb,
  error_code text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.agent_tasks (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.agent_runs(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  agent_code text not null,
  sequence_no integer not null,
  status text not null default 'queued' check (status in ('queued','running','succeeded','failed','skipped')),
  input jsonb not null default '{}'::jsonb,
  output jsonb,
  error_code text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(run_id, agent_code),
  unique(run_id, sequence_no)
);
create index if not exists agent_runs_user_created_idx on public.agent_runs(user_id, created_at desc);
create index if not exists agent_tasks_run_sequence_idx on public.agent_tasks(run_id, sequence_no);
alter table public.agent_runs enable row level security;
alter table public.agent_tasks enable row level security;
drop policy if exists "users read own agent runs" on public.agent_runs;
create policy "users read own agent runs" on public.agent_runs for select to authenticated using (auth.uid() = user_id);
drop policy if exists "users read own agent tasks" on public.agent_tasks;
create policy "users read own agent tasks" on public.agent_tasks for select to authenticated using (auth.uid() = user_id);
-- Writes are intentionally service-role only. No client INSERT/UPDATE/DELETE policies.
