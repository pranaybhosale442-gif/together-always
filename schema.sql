create table public.capsules (
 id uuid primary key default gen_random_uuid(), sender text not null, kind text not null, email text not null, recipient text not null, message text not null, created_at timestamptz not null default now(), due_at timestamptz not null default '2027-12-04 18:30:00+00', sent_at timestamptz
);
alter table public.capsules enable row level security;
revoke all on public.capsules from anon, authenticated;
