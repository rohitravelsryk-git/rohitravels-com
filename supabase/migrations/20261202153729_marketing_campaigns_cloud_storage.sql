create table if not exists public.marketing_campaigns (
  id text primary key,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.marketing_campaigns enable row level security;

revoke all on table public.marketing_campaigns from anon, authenticated;
grant select, insert, update, delete on table public.marketing_campaigns to service_role;

comment on table public.marketing_campaigns is
  'Saved ROHI marketing campaigns. Accessed only through authenticated admin server functions.';
