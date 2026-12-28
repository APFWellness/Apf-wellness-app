-- Per-user chat read state so unread badges stay independent for each trainer and client.

create table if not exists message_thread_reads (
  viewer_kind text not null,
  viewer_id text not null,
  client_id uuid not null references clients(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (viewer_kind, viewer_id, client_id)
);
