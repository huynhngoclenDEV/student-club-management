-- Student Club Management schema for Supabase
-- Run via Supabase SQL Editor or: supabase db push

create extension if not exists "pgcrypto";

create type public.user_role as enum ('ADMIN', 'USER');
create type public.club_type as enum ('STUDENT', 'FACULTY');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  name text not null,
  role public.user_role not null default 'USER',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.clubs (
  id bigserial primary key,
  name text not null,
  description text not null,
  image text,
  facebook_url text,
  type public.club_type not null default 'STUDENT',
  faculty text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.members (
  id bigserial primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  club_id bigint not null references public.clubs (id) on delete cascade,
  role text not null default 'member',
  joined_at timestamptz not null default now(),
  unique (user_id, club_id)
);

create table public.events (
  id bigserial primary key,
  title text not null,
  description text not null,
  club_id bigint not null references public.clubs (id) on delete cascade,
  start_date timestamptz not null,
  end_date timestamptz not null,
  location text,
  image text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index clubs_type_idx on public.clubs (type);
create index clubs_name_idx on public.clubs (name);
create index events_club_id_idx on public.events (club_id);
create index events_start_date_idx on public.events (start_date);
create index members_club_id_idx on public.members (club_id);
create index members_user_id_idx on public.members (user_id);
create index profiles_role_idx on public.profiles (role);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger clubs_set_updated_at
before update on public.clubs
for each row execute function public.set_updated_at();

create trigger events_set_updated_at
before update on public.events
for each row execute function public.set_updated_at();

-- Auto-create profile when a user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    coalesce((new.raw_app_meta_data->>'role')::public.user_role, 'USER')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Helper: check admin via app_metadata (not user_metadata)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'ADMIN',
    false
  )
  or exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'ADMIN'
  );
$$;

alter table public.profiles enable row level security;
alter table public.clubs enable row level security;
alter table public.members enable row level security;
alter table public.events enable row level security;

-- Profiles policies
create policy "Profiles are viewable by authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

create policy "Users can update own profile name"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Admins can update any profile"
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete profiles"
  on public.profiles for delete
  to authenticated
  using (public.is_admin());

-- Clubs: public read, admin write
create policy "Clubs are publicly readable"
  on public.clubs for select
  to anon, authenticated
  using (true);

create policy "Admins can insert clubs"
  on public.clubs for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update clubs"
  on public.clubs for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete clubs"
  on public.clubs for delete
  to authenticated
  using (public.is_admin());

-- Events: public read, admin write
create policy "Events are publicly readable"
  on public.events for select
  to anon, authenticated
  using (true);

create policy "Admins can insert events"
  on public.events for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update events"
  on public.events for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete events"
  on public.events for delete
  to authenticated
  using (public.is_admin());

-- Members: authenticated read, authenticated join/leave own, admin manage
create policy "Members readable by authenticated"
  on public.members for select
  to authenticated
  using (true);

create policy "Users can join clubs"
  on public.members for insert
  to authenticated
  with check (auth.uid() = user_id or public.is_admin());

create policy "Users can leave clubs or admin remove"
  on public.members for delete
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

-- Storage bucket for club/event images
insert into storage.buckets (id, name, public)
values ('club-images', 'club-images', true)
on conflict (id) do nothing;

create policy "Public read club images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'club-images');

create policy "Admins upload club images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'club-images' and public.is_admin());

create policy "Admins update club images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'club-images' and public.is_admin())
  with check (bucket_id = 'club-images' and public.is_admin());

create policy "Admins delete club images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'club-images' and public.is_admin());

-- Prevent public RPC abuse of security definer helpers
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.is_admin() from public, anon, authenticated;
grant execute on function public.is_admin() to authenticated;
