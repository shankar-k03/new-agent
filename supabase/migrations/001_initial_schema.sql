-- Business Agent AI: tenant-safe foundation
create extension if not exists pgcrypto;

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  industry text,
  primary_market text,
  business_goal text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.business_members (
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner','admin','member','viewer')),
  created_at timestamptz not null default now(),
  primary key (business_id, user_id)
);

create table if not exists public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  requested_by uuid not null references auth.users(id) on delete cascade,
  department text not null,
  mode text not null check (mode in ('chat','research')),
  prompt text not null,
  response text,
  status text not null default 'completed' check (status in ('queued','running','completed','failed')),
  created_at timestamptz not null default now()
);

create table if not exists public.approval_requests (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  requested_by uuid not null references auth.users(id) on delete cascade,
  action_type text not null,
  action_payload jsonb not null default '{}'::jsonb,
  rationale text,
  status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists businesses_owner_idx on public.businesses(owner_id);
create index if not exists agent_runs_business_created_idx on public.agent_runs(business_id, created_at desc);
create index if not exists approvals_business_status_idx on public.approval_requests(business_id, status);

alter table public.businesses enable row level security;
alter table public.business_members enable row level security;
alter table public.agent_runs enable row level security;
alter table public.approval_requests enable row level security;

create or replace function public.is_business_member(target_business uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.business_members m where m.business_id = target_business and m.user_id = auth.uid())
or exists (select 1 from public.businesses b where b.id = target_business and b.owner_id = auth.uid()); $$;

create policy "Owners can manage their businesses" on public.businesses
for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "Members can view their memberships" on public.business_members
for select using (user_id = auth.uid() or public.is_business_member(business_id));
create policy "Owners can add business members" on public.business_members
for insert with check (exists(select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));
create policy "Owners can remove business members" on public.business_members
for delete using (exists(select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));

create policy "Members can read agent runs" on public.agent_runs
for select using (public.is_business_member(business_id));
create policy "Members can create agent runs" on public.agent_runs
for insert with check (public.is_business_member(business_id) and requested_by = auth.uid());

create policy "Members can read approvals" on public.approval_requests
for select using (public.is_business_member(business_id));
create policy "Members can request approvals" on public.approval_requests
for insert with check (public.is_business_member(business_id) and requested_by = auth.uid());
create policy "Owners can review approvals" on public.approval_requests
for update using (exists(select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()))
with check (exists(select 1 from public.businesses b where b.id = business_id and b.owner_id = auth.uid()));

-- Create a membership record whenever a business is created.
create or replace function public.add_business_owner_membership()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  insert into public.business_members(business_id, user_id, role) values (new.id, new.owner_id, 'owner') on conflict do nothing;
  return new;
end; $$;
drop trigger if exists on_business_created_membership on public.businesses;
create trigger on_business_created_membership after insert on public.businesses
for each row execute function public.add_business_owner_membership();
