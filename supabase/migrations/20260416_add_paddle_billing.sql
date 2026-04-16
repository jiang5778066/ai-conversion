alter table public.subscriptions
  add column if not exists provider_price_id text,
  add column if not exists provider_status text,
  add column if not exists cancel_at_period_end boolean not null default false,
  add column if not exists canceled_at timestamptz,
  add column if not exists last_event_at timestamptz,
  add column if not exists raw_provider_snapshot jsonb;

create table if not exists public.billing_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  event_type text not null,
  payload jsonb not null,
  processed_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  unique (provider, event_id)
);

create index if not exists billing_webhook_events_provider_processed_idx
  on public.billing_webhook_events(provider, processed_at desc);

alter table public.billing_webhook_events enable row level security;
