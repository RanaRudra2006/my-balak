-- Run once in Supabase SQL Editor (adds scheduled messages)
create table public.scheduled_messages (
  id uuid primary key default gen_random_uuid(),
  message text not null check (length(trim(message)) > 0),
  send_at timestamptz not null,
  repeat text not null default 'once' check (repeat in ('once','weekly')),
  status text not null default 'pending' check (status in ('pending','done','missed')),
  sent int not null default 0,
  failed int not null default 0
);

-- one row per balak per send, so nobody gets the same message twice
create table public.scheduled_deliveries (
  message_id uuid not null references public.scheduled_messages(id) on delete cascade,
  send_at timestamptz not null,
  child_id uuid not null references public.children(id) on delete cascade,
  ok boolean,
  primary key (message_id, send_at, child_id)
);

alter table public.scheduled_messages enable row level security;
alter table public.scheduled_deliveries enable row level security;
create policy scheduled_admin on public.scheduled_messages for all to authenticated
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

grant select, insert, delete on public.scheduled_messages to authenticated;
grant select, insert, update, delete on public.scheduled_messages, public.scheduled_deliveries to service_role;
