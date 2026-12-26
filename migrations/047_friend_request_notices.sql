create table if not exists friend_request_notices (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  friendship_id uuid not null references client_friendships(id) on delete cascade,
  other_client_id uuid not null references clients(id) on delete cascade,
  kind text not null check (kind in ('incoming', 'accepted')),
  created_at timestamptz not null default now(),
  alerted_at timestamptz,
  seen_at timestamptz,
  unique (client_id, friendship_id, kind)
);

create index if not exists friend_request_notices_client_idx
  on friend_request_notices (client_id, seen_at, created_at desc);

insert into friend_request_notices (client_id, friendship_id, other_client_id, kind, created_at)
select f.addressee_id, f.id, f.requester_id, 'incoming', f.created_at
from client_friendships f
where f.status = 'pending'
on conflict (client_id, friendship_id, kind) do nothing;
