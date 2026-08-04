-- Allow authenticated users to insert their own profile (fallback if trigger missed)
-- + backfill any auth.users without a profiles row

create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

insert into public.profiles (id, email, name, role)
select
  u.id,
  coalesce(u.email, u.id::text),
  coalesce(u.raw_user_meta_data->>'name', split_part(coalesce(u.email, 'user'), '@', 1)),
  'USER'::public.user_role
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
on conflict (id) do nothing;
