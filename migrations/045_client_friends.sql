create table if not exists client_friendships (
  id uuid primary key default gen_random_uuid(),
  scope text not null,
  requester_id uuid not null references clients(id) on delete cascade,
  addressee_id uuid not null references clients(id) on delete cascade,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (requester_id <> addressee_id),
  check (status in ('pending', 'accepted'))
);

create unique index if not exists client_friendships_pair_idx
  on client_friendships (scope, least(requester_id, addressee_id), greatest(requester_id, addressee_id));

create table if not exists friend_messages (
  id uuid primary key default gen_random_uuid(),
  friendship_id uuid not null references client_friendships(id) on delete cascade,
  sender_client_id uuid not null references clients(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists friend_messages_thread_idx
  on friend_messages (friendship_id, created_at);

create table if not exists friend_thread_reads (
  client_id uuid not null references clients(id) on delete cascade,
  friendship_id uuid not null references client_friendships(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (client_id, friendship_id)
);
