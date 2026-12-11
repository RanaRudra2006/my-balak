-- Supabase Dashboard > SQL Editor में पूरा paste करके एक बार Run करें

create table public.members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null check (role in ('admin','viewer'))
);

create table public.children (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  dob date not null,
  phone text not null,
  address text not null default '',
  photo_path text,
  created_at timestamptz not null default now()
);

create table public.attendance (
  child_id uuid not null references public.children(id) on delete cascade,
  day date not null,
  present boolean not null,
  primary key (child_id, day)
);

create table public.message_log (
  id bigint generated always as identity primary key,
  child_id uuid not null references public.children(id) on delete cascade,
  kind text not null check (kind in ('birthday','saturday')),
  sent_on date not null,
  status text not null default 'sending',
  error text,
  unique (child_id, kind, sent_on)   -- एक दिन में एक ही बार
);

-- logged-in व्यक्ति का role
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as
$$ select role from public.members where user_id = auth.uid() $$;

alter table public.members enable row level security;
alter table public.children enable row level security;
alter table public.attendance enable row level security;
alter table public.message_log enable row level security;

create policy members_read on public.members for select to authenticated
  using (user_id = auth.uid() or public.my_role() = 'admin');

create policy children_read on public.children for select to authenticated
  using (public.my_role() in ('admin','viewer'));
create policy children_admin on public.children for all to authenticated
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

create policy attendance_read on public.attendance for select to authenticated
  using (public.my_role() in ('admin','viewer'));
create policy attendance_admin on public.attendance for all to authenticated
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

create policy log_read on public.message_log for select to authenticated
  using (public.my_role() = 'admin');

-- बच्चों की photos: private bucket
insert into storage.buckets (id, name, public) values ('photos','photos',false)
  on conflict (id) do nothing;

create policy photos_read on storage.objects for select to authenticated
  using (bucket_id = 'photos' and public.my_role() in ('admin','viewer'));
create policy photos_admin on storage.objects for all to authenticated
  using (bucket_id = 'photos' and public.my_role() = 'admin')
  with check (bucket_id = 'photos' and public.my_role() = 'admin');

-- app (login किए users) और server functions को tables की permission
grant usage on schema public to authenticated, service_role;
grant select on public.members, public.message_log to authenticated;
grant select, insert, update, delete on public.children, public.attendance to authenticated;
grant select, insert, update, delete on public.members, public.children, public.attendance, public.message_log to service_role;
