create extension if not exists pgcrypto;
create type public.app_role as enum ('customer','admin');
create type public.room_type as enum ('living_room','bedroom','kitchen','bathroom','dining_room','other');
create type public.generation_status as enum ('queued','processing','succeeded','failed','cancelled');
create type public.subscription_status as enum ('trialing','active','past_due','cancelled','expired');

create table public.profiles(
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text, company_name text, country_code text,
 role public.app_role not null default 'customer',
 created_at timestamptz not null default now()
);
create table public.plans(
 id uuid primary key default gen_random_uuid(), code text unique not null, name text not null,
 price_minor integer not null default 0, currency char(3) not null default 'INR',
 monthly_credits integer not null default 0, is_active boolean not null default true,
 created_at timestamptz default now(), check(price_minor>=0), check(monthly_credits>=0)
);
create table public.subscriptions(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles(id) on delete cascade,
 plan_id uuid not null references plans(id), provider text not null default 'razorpay',
 provider_subscription_id text unique, status public.subscription_status not null default 'trialing',
 current_period_start timestamptz, current_period_end timestamptz, cancel_at_period_end boolean default false,
 created_at timestamptz default now()
);
create table public.projects(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles(id) on delete cascade,
 title text not null default 'Untitled project', room_type public.room_type not null,
 created_at timestamptz default now(), updated_at timestamptz default now()
);
create table public.generations(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles(id) on delete cascade,
 project_id uuid references projects(id) on delete set null, status public.generation_status not null default 'queued',
 room_type public.room_type not null, design_style text not null, prompt text,
 source_storage_path text not null, output_storage_path text, provider text, provider_job_id text,
 credits_reserved integer not null default 1, credits_charged integer not null default 0,
 error_code text, created_at timestamptz default now(), completed_at timestamptz,
 check(credits_reserved>=0 and credits_charged>=0)
);
create table public.credit_transactions(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles(id) on delete cascade,
 generation_id uuid references generations(id) on delete set null,
 transaction_type text not null check(transaction_type in ('grant','reserve','charge','refund','purchase','adjustment')),
 amount integer not null, idempotency_key text unique, description text, created_at timestamptz default now()
);
create table public.payments(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles(id) on delete cascade,
 subscription_id uuid references subscriptions(id) on delete set null, provider text not null,
 provider_payment_id text unique, amount_minor integer not null, currency char(3) not null,
 status text not null, verified_at timestamptz, created_at timestamptz default now()
);
create table public.usage_logs(
 id uuid primary key default gen_random_uuid(), user_id uuid references profiles(id) on delete set null,
 generation_id uuid references generations(id) on delete set null, event_name text not null,
 provider_cost_minor integer, currency char(3) default 'INR', metadata jsonb default '{}'::jsonb,
 created_at timestamptz default now()
);
create table public.generation_jobs(
 id uuid primary key default gen_random_uuid(), generation_id uuid not null unique references generations(id) on delete cascade,
 run_after timestamptz not null default now(), attempts int not null default 0, locked_at timestamptz,
 completed_at timestamptz, last_error text, created_at timestamptz default now()
);
create table public.webhook_events(
 id uuid primary key default gen_random_uuid(), provider text not null, provider_event_id text not null,
 event_type text not null, payload jsonb not null, received_at timestamptz default now(),
 processed_at timestamptz, unique(provider,provider_event_id)
);
create index on projects(user_id,created_at desc);
create index on generations(user_id,created_at desc);
create index on subscriptions(user_id,status);
create index on credit_transactions(user_id,created_at desc);
create index on generation_jobs(run_after) where completed_at is null;

alter table profiles enable row level security;
alter table plans enable row level security;
alter table subscriptions enable row level security;
alter table projects enable row level security;
alter table generations enable row level security;
alter table credit_transactions enable row level security;
alter table payments enable row level security;
alter table usage_logs enable row level security;
alter table generation_jobs enable row level security;
alter table webhook_events enable row level security;

create policy "profile own select" on profiles for select using(auth.uid()=id);
create policy "profile own update" on profiles for update using(auth.uid()=id) with check(auth.uid()=id and role='customer');
create policy "active plans read" on plans for select to authenticated using(is_active);
create policy "own subscriptions read" on subscriptions for select using(auth.uid()=user_id);
create policy "own projects all" on projects for all using(auth.uid()=user_id) with check(auth.uid()=user_id);
create policy "own generations read" on generations for select using(auth.uid()=user_id);
create policy "own credits read" on credit_transactions for select using(auth.uid()=user_id);
create policy "own payments read" on payments for select using(auth.uid()=user_id);
create policy "own usage read" on usage_logs for select using(auth.uid()=user_id);
-- Jobs and webhook events are server-only; no client policies.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into public.profiles(id,full_name) values(new.id, coalesce(new.raw_user_meta_data->>'full_name',''));
 insert into public.credit_transactions(user_id,transaction_type,amount,idempotency_key,description)
 values(new.id,'grant',3,'signup-trial-'||new.id::text,'Initial trial credits');
 return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Atomic reservation: only the server/service role should call this function.
create or replace function public.reserve_generation_credit(p_user_id uuid,p_generation_id uuid,p_amount integer)
returns boolean language plpgsql security definer set search_path=public as $$
declare balance integer;
begin
 if p_amount<=0 then raise exception 'invalid credit amount'; end if;
 perform pg_advisory_xact_lock(hashtext(p_user_id::text));
 select coalesce(sum(amount),0) into balance from public.credit_transactions where user_id=p_user_id;
 if balance<p_amount then raise exception 'INSUFFICIENT_CREDITS'; end if;
 if exists(select 1 from public.credit_transactions where generation_id=p_generation_id and transaction_type='reserve') then return true; end if;
 insert into public.credit_transactions(user_id,generation_id,transaction_type,amount,idempotency_key,description)
 values(p_user_id,p_generation_id,'reserve',-p_amount,'reserve-'||p_generation_id::text,'Reserve generation credits');
 return true;
end; $$;

create or replace function public.settle_generation_credit(p_generation_id uuid,p_success boolean)
returns boolean language plpgsql security definer set search_path=public as $$
declare uid uuid; reserved integer; already boolean;
begin
 select user_id,credits_reserved into uid,reserved from public.generations where id=p_generation_id for update;
 if uid is null then raise exception 'generation not found'; end if;
 if exists(select 1 from public.credit_transactions where generation_id=p_generation_id and transaction_type in ('charge','refund')) then return true; end if;
 if p_success then
  insert into public.credit_transactions(user_id,generation_id,transaction_type,amount,idempotency_key,description)
  values(uid,p_generation_id,'charge',0,'settle-charge-'||p_generation_id::text,'Credit reservation consumed');
 else
  insert into public.credit_transactions(user_id,generation_id,transaction_type,amount,idempotency_key,description)
  values(uid,p_generation_id,'refund',reserved,'settle-refund-'||p_generation_id::text,'Failed generation credit refund');
 end if;
 return true;
end; $$;

revoke all on function public.reserve_generation_credit(uuid,uuid,integer) from public,anon,authenticated;
revoke all on function public.settle_generation_credit(uuid,boolean) from public,anon,authenticated;
grant execute on function public.reserve_generation_credit(uuid,uuid,integer) to service_role;
grant execute on function public.settle_generation_credit(uuid,boolean) to service_role;

insert into plans(code,name,price_minor,currency,monthly_credits) values
('free','Free',0,'INR',3),('starter','Starter',49900,'INR',10),
('professional','Professional',149900,'INR',40),('studio','Studio',299900,'INR',100)
on conflict(code) do nothing;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('interior-private','interior-private',false,10485760,array['image/jpeg','image/png','image/webp'])
on conflict(id) do nothing;

create policy "users upload own interior images" on storage.objects for insert to authenticated
with check(bucket_id='interior-private' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "users read own interior images" on storage.objects for select to authenticated
using(bucket_id='interior-private' and (storage.foldername(name))[1]=auth.uid()::text);


-- Claim a small batch of due jobs atomically. Invoke only from trusted service-role worker.
create or replace function public.claim_generation_jobs(p_limit integer default 5)
returns table(job_id uuid, generation_id uuid)
language plpgsql security definer set search_path=public as $$
begin
 return query
 with picked as (
   select j.id,j.generation_id
   from public.generation_jobs j
   where j.completed_at is null
     and j.run_after <= now()
     and (j.locked_at is null or j.locked_at < now() - interval '5 minutes')
   order by j.run_after
   for update skip locked
   limit greatest(1,least(p_limit,20))
 )
 update public.generation_jobs j
 set locked_at=now(), attempts=j.attempts+1
 from picked
 where j.id=picked.id
 returning j.id,j.generation_id;
end; $$;
revoke all on function public.claim_generation_jobs(integer) from public,anon,authenticated;
grant execute on function public.claim_generation_jobs(integer) to service_role;
