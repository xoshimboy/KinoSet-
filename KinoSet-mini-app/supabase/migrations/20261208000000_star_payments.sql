create table if not exists public.star_payments (
  charge_id text primary key,
  telegram_id bigint not null,
  amount integer not null,
  created_at timestamptz not null default now()
);

alter table public.star_payments enable row level security;

create index if not exists star_payments_telegram_id_idx on public.star_payments (telegram_id);
