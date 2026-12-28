-- Assigned trainer visibility. Null means unassigned and visible to every trainer.

alter table clients add column if not exists assigned_trainer_id uuid references trainer_accounts(id) on delete set null;

update clients c
set assigned_trainer_id = t.id
from coaches co
join trainer_accounts t
  on t.scope = co.scope
 and (
   (co.email is not null and lower(t.email) = lower(co.email))
   or t.name = co.name
 )
where c.coach_id = co.id
  and c.scope = co.scope
  and c.assigned_trainer_id is null;

create index if not exists clients_assigned_trainer_idx
  on clients (scope, assigned_trainer_id);
