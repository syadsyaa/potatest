create table public.potatest_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision uuid not null default gen_random_uuid(),
  progress jsonb not null check (
    jsonb_typeof(progress) = 'object'
    and progress ?& array['history', 'session']
    and jsonb_typeof(progress->'history') = 'array'
    and jsonb_typeof(progress->'session') in ('object', 'null')
  )
);

alter table public.potatest_progress enable row level security;
revoke all on public.potatest_progress from public, anon, authenticated;
grant select, insert (user_id, progress, revision), update (progress, revision)
  on public.potatest_progress to authenticated;

create policy own_progress on public.potatest_progress for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
