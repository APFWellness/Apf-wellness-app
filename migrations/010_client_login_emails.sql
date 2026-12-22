-- Give every seeded client a login email so first-time password setup works.
-- Gregg's Trainerize export did not capture an email; use the studio address
-- already assigned in the earlier client seed.

update clients
set email = 'gregg.brantner@apfwellness.com'
where trainerize_id = 3328696
  and (email is null or email = '');

update client_accounts a
set email = nullif(c.email, '')
from clients c
where a.client_id = c.id
  and a.scope = c.scope
  and (a.email is null or a.email = '')
  and c.email is not null
  and c.email <> '';
