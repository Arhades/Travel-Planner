-- Roam Travel Planner — Couple Sync Schema (Supabase / Postgres)
-- Applied via Supabase migration `init_roam_couple_sync`

-- 1. Tables
create table if not exists public.spaces (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Our Trips' check (char_length(trim(name)) between 1 and 80),
  invite_code text not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.space_members (
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (space_id, user_id)
);

create index if not exists space_members_user_id_idx on public.space_members (user_id);

create table if not exists public.roam_sync_state (
  space_id uuid primary key references public.spaces(id) on delete cascade,
  state jsonb not null default '{"version":1,"activeTripId":null,"trips":[],"history":[]}'::jsonb,
  revision bigint not null default 1,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- 2. Explicit Data API grants (RLS still enforces row-level ownership)
grant usage on schema public to authenticated;
grant select on public.spaces to authenticated;
grant select, delete on public.space_members to authenticated;
grant select, insert, update on public.roam_sync_state to authenticated;

-- 3. Row Level Security
alter table public.spaces enable row level security;
alter table public.space_members enable row level security;
alter table public.roam_sync_state enable row level security;

create policy "space_members_select_own" on public.space_members
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "space_members_delete_own" on public.space_members
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "spaces_select_member" on public.spaces
  for select to authenticated
  using (
    exists (
      select 1 from public.space_members m
      where m.space_id = spaces.id
        and m.user_id = (select auth.uid())
    )
  );

create policy "roam_sync_state_select_member" on public.roam_sync_state
  for select to authenticated
  using (
    exists (
      select 1 from public.space_members m
      where m.space_id = roam_sync_state.space_id
        and m.user_id = (select auth.uid())
    )
  );

create policy "roam_sync_state_insert_member" on public.roam_sync_state
  for insert to authenticated
  with check (
    exists (
      select 1 from public.space_members m
      where m.space_id = roam_sync_state.space_id
        and m.user_id = (select auth.uid())
    )
  );

create policy "roam_sync_state_update_member" on public.roam_sync_state
  for update to authenticated
  using (
    exists (
      select 1 from public.space_members m
      where m.space_id = roam_sync_state.space_id
        and m.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.space_members m
      where m.space_id = roam_sync_state.space_id
        and m.user_id = (select auth.uid())
    )
  );

-- 4. Authenticated-only RPCs for creating / joining a shared couple space
create or replace function public.create_couple_space(p_name text default 'Our Trips')
returns public.spaces
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_name text := coalesce(nullif(left(trim(p_name), 80), ''), 'Our Trips');
  v_code text;
  v_space public.spaces;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  v_code := 'ROAM-' || upper(substr(encode(extensions.gen_random_bytes(5), 'hex'), 1, 8));

  insert into public.spaces (name, invite_code, created_by)
  values (v_name, v_code, v_uid)
  returning * into v_space;

  insert into public.space_members (space_id, user_id, role)
  values (v_space.id, v_uid, 'owner');

  insert into public.roam_sync_state (space_id, state, revision, updated_by)
  values (
    v_space.id,
    '{"version":1,"activeTripId":null,"trips":[],"history":[]}'::jsonb,
    1,
    v_uid
  );

  return v_space;
end;
$$;

create or replace function public.join_space_by_invite(p_code text)
returns public.spaces
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_norm text := upper(trim(coalesce(p_code, '')));
  v_space public.spaces;
  v_count int;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if v_norm = '' then
    raise exception 'Invite code is required';
  end if;

  select * into v_space
  from public.spaces
  where invite_code = v_norm;

  if v_space.id is null then
    raise exception 'Invite code not found';
  end if;

  if not exists (
    select 1 from public.space_members
    where space_id = v_space.id and user_id = v_uid
  ) then
    select count(*) into v_count
    from public.space_members
    where space_id = v_space.id;

    if v_count >= 6 then
      raise exception 'This shared space has reached its member limit';
    end if;

    insert into public.space_members (space_id, user_id, role)
    values (v_space.id, v_uid, 'member')
    on conflict do nothing;
  end if;

  return v_space;
end;
$$;

revoke all on function public.create_couple_space(text) from public, anon;
grant execute on function public.create_couple_space(text) to authenticated;

revoke all on function public.join_space_by_invite(text) from public, anon;
grant execute on function public.join_space_by_invite(text) to authenticated;

-- 5. Enable Realtime updates on roam_sync_state
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'roam_sync_state'
  ) then
    alter publication supabase_realtime add table public.roam_sync_state;
  end if;
end;
$$;

-- 6. Private Storage bucket for compressed photos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'roam-photos',
  'roam-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
)
on conflict (id) do nothing;

create policy "roam_photos_select_member" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'roam-photos'
    and exists (
      select 1 from public.space_members m
      where m.space_id::text = (storage.foldername(name))[1]
        and m.user_id = (select auth.uid())
    )
  );

create policy "roam_photos_insert_member" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'roam-photos'
    and exists (
      select 1 from public.space_members m
      where m.space_id::text = (storage.foldername(name))[1]
        and m.user_id = (select auth.uid())
    )
  );

create policy "roam_photos_update_member" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'roam-photos'
    and exists (
      select 1 from public.space_members m
      where m.space_id::text = (storage.foldername(name))[1]
        and m.user_id = (select auth.uid())
    )
  )
  with check (
    bucket_id = 'roam-photos'
    and exists (
      select 1 from public.space_members m
      where m.space_id::text = (storage.foldername(name))[1]
        and m.user_id = (select auth.uid())
    )
  );

create policy "roam_photos_delete_member" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'roam-photos'
    and exists (
      select 1 from public.space_members m
      where m.space_id::text = (storage.foldername(name))[1]
        and m.user_id = (select auth.uid())
    )
  );
