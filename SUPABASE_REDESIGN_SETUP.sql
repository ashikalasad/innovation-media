-- Innovation Media PMS redesign: Tasks, Calendar and self-service profile fields
-- Run once in Supabase SQL Editor. This does not alter existing project/billing tables.
begin;

alter table if exists public.employee_directory
  add column if not exists auth_user_id uuid references auth.users(id) on delete set null,
  add column if not exists address text,
  add column if not exists avatar_url text,
  add column if not exists avatar_path text,
  add column if not exists is_active boolean not null default true;

create index if not exists employee_directory_auth_user_id_idx
  on public.employee_directory(auth_user_id);

-- Backfill auth_user_id from the legacy user_id field only when it contains a UUID.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='employee_directory' and column_name='user_id'
  ) then
    execute $q$
      update public.employee_directory
      set auth_user_id = user_id::uuid
      where auth_user_id is null
        and user_id::text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    $q$;
  end if;
end $$;

-- If the employee directory stores email, link it to the matching Auth user as a fallback.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='employee_directory' and column_name='email'
  ) then
    execute $q$
      update public.employee_directory ed
      set auth_user_id = au.id
      from auth.users au
      where ed.auth_user_id is null
        and lower(ed.email) = lower(au.email)
    $q$;
  end if;
end $$;

create or replace function public.pms_can_manage_workspace()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    auth.uid() = 'bc251129-3b29-4111-8f59-e68a577a1501'::uuid
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.is_active = true
        and p.role::text in ('boss','admin','super_admin')
    )
    or exists (
      select 1
      from public.profiles p
      join public.role_permissions rp on rp.role::text = p.role::text
      where p.id = auth.uid()
        and p.is_active = true
        and rp.can_manage_employees = true
    );
$$;

create table if not exists public.pms_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  project_id uuid references public.projects(id) on delete set null,
  assigned_employee_id uuid references public.employee_directory(id) on delete set null,
  assigned_user_id uuid references auth.users(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete cascade,
  status text not null default 'todo' check (status in ('todo','in_progress','checking','done')),
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  due_date date,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pms_tasks_project_idx on public.pms_tasks(project_id);
create index if not exists pms_tasks_assigned_user_idx on public.pms_tasks(assigned_user_id);
create index if not exists pms_tasks_due_date_idx on public.pms_tasks(due_date);
alter table public.pms_tasks enable row level security;
drop policy if exists pms_tasks_read_assigned_or_manager on public.pms_tasks;
create policy pms_tasks_read_assigned_or_manager on public.pms_tasks
for select to authenticated
using (public.pms_can_manage_workspace() or created_by = auth.uid() or assigned_user_id = auth.uid());
drop policy if exists pms_tasks_create_manager on public.pms_tasks;
create policy pms_tasks_create_manager on public.pms_tasks
for insert to authenticated
with check (public.pms_can_manage_workspace() and created_by = auth.uid());
drop policy if exists pms_tasks_update_assigned_or_manager on public.pms_tasks;
create policy pms_tasks_update_assigned_or_manager on public.pms_tasks
for update to authenticated
using (public.pms_can_manage_workspace() or assigned_user_id = auth.uid())
with check (public.pms_can_manage_workspace() or assigned_user_id = auth.uid());
drop policy if exists pms_tasks_delete_manager on public.pms_tasks;
create policy pms_tasks_delete_manager on public.pms_tasks
for delete to authenticated
using (public.pms_can_manage_workspace());

-- Assigned employees may move a task through statuses, but cannot reassign or rewrite task details.
create or replace function public.pms_guard_assigned_task_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.pms_can_manage_workspace() then
    if new.title is distinct from old.title
      or new.description is distinct from old.description
      or new.project_id is distinct from old.project_id
      or new.assigned_employee_id is distinct from old.assigned_employee_id
      or new.assigned_user_id is distinct from old.assigned_user_id
      or new.created_by is distinct from old.created_by
      or new.priority is distinct from old.priority
      or new.due_date is distinct from old.due_date then
      raise exception 'Employees may only update task status.';
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists pms_tasks_guard_assigned_update on public.pms_tasks;
create trigger pms_tasks_guard_assigned_update
before update on public.pms_tasks
for each row execute function public.pms_guard_assigned_task_update();

create table if not exists public.pms_calendar_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  event_type text not null default 'meeting',
  project_id uuid references public.projects(id) on delete set null,
  start_at timestamptz not null,
  end_at timestamptz,
  assigned_user_ids uuid[] not null default '{}',
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pms_calendar_events_start_idx on public.pms_calendar_events(start_at);
create index if not exists pms_calendar_events_project_idx on public.pms_calendar_events(project_id);
alter table public.pms_calendar_events enable row level security;
drop policy if exists pms_calendar_events_read_assigned_or_manager on public.pms_calendar_events;
create policy pms_calendar_events_read_assigned_or_manager on public.pms_calendar_events
for select to authenticated
using (public.pms_can_manage_workspace() or created_by = auth.uid() or auth.uid() = any(assigned_user_ids));
drop policy if exists pms_calendar_events_create_manager on public.pms_calendar_events;
create policy pms_calendar_events_create_manager on public.pms_calendar_events
for insert to authenticated
with check (public.pms_can_manage_workspace() and created_by = auth.uid());
drop policy if exists pms_calendar_events_update_manager on public.pms_calendar_events;
create policy pms_calendar_events_update_manager on public.pms_calendar_events
for update to authenticated
using (public.pms_can_manage_workspace())
with check (public.pms_can_manage_workspace());
drop policy if exists pms_calendar_events_delete_manager on public.pms_calendar_events;
create policy pms_calendar_events_delete_manager on public.pms_calendar_events
for delete to authenticated
using (public.pms_can_manage_workspace());

-- Safe self-service name update without exposing role/is_active fields to clients.
create or replace function public.pms_update_own_profile_name(p_full_name text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required.';
  end if;
  if length(trim(coalesce(p_full_name,''))) < 2 or length(trim(p_full_name)) > 100 then
    raise exception 'Name must be between 2 and 100 characters.';
  end if;
  update public.profiles
  set full_name = trim(p_full_name)
  where id = auth.uid();
end;
$$;
grant execute on function public.pms_update_own_profile_name(text) to authenticated;

-- Employees may update their own profile row only. Admin policies already in place remain intact.
drop policy if exists employee_directory_self_update on public.employee_directory;
create policy employee_directory_self_update on public.employee_directory
for update to authenticated
using (auth_user_id = auth.uid())
with check (auth_user_id = auth.uid());

grant select, insert, update, delete on public.pms_tasks to authenticated;
grant select, insert, update, delete on public.pms_calendar_events to authenticated;

commit;

-- Storage: create employee-photos bucket if it does not exist.
insert into storage.buckets (id,name,public)
values ('employee-photos','employee-photos',true)
on conflict (id) do nothing;

drop policy if exists employee_photos_self_upload on storage.objects;
create policy employee_photos_self_upload on storage.objects
for insert to authenticated
with check (bucket_id = 'employee-photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists employee_photos_self_update on storage.objects;
create policy employee_photos_self_update on storage.objects
for update to authenticated
using (bucket_id = 'employee-photos' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'employee-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Idempotent project-to-task synchronization. Manual tasks are never modified.
alter table public.pms_tasks
  add column if not exists source_project_id uuid references public.projects(id) on delete cascade,
  add column if not exists source_role text;
create unique index if not exists pms_tasks_project_source_role_uidx
  on public.pms_tasks(source_project_id, source_role)
  where source_project_id is not null and source_role is not null;

create or replace function public.pms_sync_project_tasks()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  project_json jsonb := to_jsonb(new);
  project_status text;
  mapped_status text;
  assignment record;
  employee_id uuid;
  employee_user_id uuid;
  task_due date;
  actor_id uuid := auth.uid();
begin
  project_status := lower(coalesce(project_json->>'status_label', project_json->>'status', ''));
  if project_status like '%hold%' then mapped_status := 'todo';
  elsif project_status like '%completed%' or project_status like '%handover%' then mapped_status := 'done';
  elsif project_status like '%cancel%' then mapped_status := 'todo';
  else mapped_status := 'in_progress'; end if;

  begin
    task_due := nullif(project_json->>'deadline_date','')::date;
  exception when others then task_due := null;
  end;

  for assignment in
    select * from (values
      ('designer', nullif(trim(project_json->>'assigned_designer_name'),'')),
      ('pasting', nullif(trim(project_json->>'assigned_pasting_name'),'')),
      ('marketing', nullif(trim(project_json->>'assigned_marketing_name'),''))
    ) as a(source_role, employee_name)
  loop
    if assignment.employee_name is null then
      delete from public.pms_tasks
       where source_project_id = (project_json->>'id')::uuid
         and source_role = assignment.source_role;
      continue;
    end if;

    select id, auth_user_id into employee_id, employee_user_id
      from public.employee_directory
     where lower(trim(full_name)) = lower(assignment.employee_name)
     order by is_active desc nulls last
     limit 1;

    if employee_id is null then continue; end if;

    insert into public.pms_tasks
      (title, description, project_id, source_project_id, source_role,
       assigned_employee_id, assigned_user_id, created_by, status, priority, due_date)
    values
      (coalesce(project_json->>'project_name','Project task') || ' — ' || initcap(assignment.source_role),
       'Automatically created from project assignment.',
       (project_json->>'id')::uuid, (project_json->>'id')::uuid, assignment.source_role,
       employee_id, employee_user_id, coalesce(actor_id, employee_user_id), mapped_status, 'medium', task_due)
    on conflict (source_project_id, source_role) where source_project_id is not null and source_role is not null
    do update set
      title = excluded.title,
      description = excluded.description,
      assigned_employee_id = excluded.assigned_employee_id,
      assigned_user_id = excluded.assigned_user_id,
      status = excluded.status,
      due_date = excluded.due_date,
      updated_at = now();
  end loop;
  return new;
end;
$$;

drop trigger if exists pms_projects_sync_tasks on public.projects;
create trigger pms_projects_sync_tasks
after insert or update of assigned_designer_name, assigned_pasting_name, assigned_marketing_name,
  status, status_label, deadline_date, handover_date, project_name
on public.projects
for each row execute function public.pms_sync_project_tasks();

-- Backfill currently assigned projects once after installing the trigger.
update public.projects set project_name = project_name
where assigned_designer_name is not null
   or assigned_pasting_name is not null
   or assigned_marketing_name is not null;
