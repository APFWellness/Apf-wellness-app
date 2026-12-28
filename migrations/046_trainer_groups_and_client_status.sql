create table if not exists trainer_group_threads (
  id uuid primary key default gen_random_uuid(),
  scope text not null,
  trainer_id uuid not null references trainer_accounts(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (scope, trainer_id)
);

create table if not exists trainer_group_members (
  thread_id uuid not null references trainer_group_threads(id) on delete cascade,
  member_kind text not null,
  member_id uuid not null,
  joined_at timestamptz not null default now(),
  primary key (thread_id, member_kind, member_id),
  check (member_kind in ('trainer', 'client'))
);

create table if not exists trainer_group_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references trainer_group_threads(id) on delete cascade,
  sender_kind text not null,
  sender_id text not null,
  sender_name text not null,
  sender_role text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists trainer_group_messages_thread_idx
  on trainer_group_messages (thread_id, created_at);

create table if not exists trainer_group_reads (
  thread_id uuid not null references trainer_group_threads(id) on delete cascade,
  viewer_kind text not null,
  viewer_id text not null,
  last_read_at timestamptz not null default now(),
  primary key (thread_id, viewer_kind, viewer_id)
);

insert into trainer_group_threads (id, scope, trainer_id, name)
select gen_random_uuid(), t.scope, t.id, t.name || '''s Group'
from trainer_accounts t
where not exists (
  select 1 from trainer_group_threads g where g.trainer_id = t.id and g.scope = t.scope
);

insert into trainer_group_members (thread_id, member_kind, member_id)
select g.id, 'trainer', g.trainer_id
from trainer_group_threads g
where not exists (
  select 1 from trainer_group_members m
  where m.thread_id = g.id and m.member_kind = 'trainer' and m.member_id = g.trainer_id
);

insert into trainer_group_members (thread_id, member_kind, member_id)
select g.id, 'client', c.id
from clients c
join trainer_group_threads g on g.trainer_id = c.assigned_trainer_id and g.scope = c.scope
where c.assigned_trainer_id is not null
  and coalesce(c.status, 'active') = 'active'
  and not exists (
    select 1 from trainer_group_members m
    where m.thread_id = g.id and m.member_kind = 'client' and m.member_id = c.id
  );
