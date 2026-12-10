-- ARC Prosthetics & Mobility: booking database (run once in the Supabase SQL editor)

create table if not exists public.bookings (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null check (char_length(name) between 2 and 100),
  phone       text not null check (char_length(phone) between 6 and 30),
  email       text check (email is null or char_length(email) <= 120),
  service     text not null check (service in ('lower','upper','fitting','repair','other')),
  appt_date   date not null,
  appt_time   time not null,
  notes       text check (notes is null or char_length(notes) <= 1000),
  lang        text not null default 'ar' check (lang in ('ar','en')),
  status      text not null default 'pending' check (status in ('pending','confirmed','cancelled','done'))
);

-- One active booking per time slot
create unique index if not exists bookings_slot_unique
  on public.bookings (appt_date, appt_time)
  where status <> 'cancelled';

-- Who may use the admin page (add Ahmad's login email after creating his user)
create table if not exists public.admins (
  email text primary key
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where email = (auth.jwt() ->> 'email'));
$$;
grant execute on function public.is_admin() to authenticated;

alter table public.bookings enable row level security;
alter table public.admins   enable row level security;

-- Visitors can only create a pending booking for a future date; they can never read bookings
drop policy if exists "public can book" on public.bookings;
create policy "public can book" on public.bookings
  for insert to anon, authenticated
  with check (status = 'pending' and appt_date >= current_date);

drop policy if exists "admin reads" on public.bookings;
create policy "admin reads" on public.bookings
  for select to authenticated using (public.is_admin());

drop policy if exists "admin updates" on public.bookings;
create policy "admin updates" on public.bookings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Visitors see only which times are taken on a day (no names or phones)
create or replace function public.taken_slots(d date)
returns setof time language sql stable security definer set search_path = public as $$
  select appt_time from public.bookings where appt_date = d and status <> 'cancelled';
$$;
grant execute on function public.taken_slots(date) to anon, authenticated;

-- After creating Ahmad's user in Authentication > Users, run:
-- insert into public.admins (email) values ('arcprosthetic@gmail.com');
