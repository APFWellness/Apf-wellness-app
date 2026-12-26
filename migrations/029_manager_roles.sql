-- Amy and Katie are managers. Leah and LaShara are trainers.

update trainer_accounts
set role = 'Manager'
where lower(email) in ('fitbodybyamy@gmail.com', 'apfwellnesscenter@gmail.com', 'katie@apfwellness.com')
   or name in ('Amy Brantner', 'Katie Hornberger');

update trainer_accounts
set role = 'Trainer'
where lower(email) in ('leah.hofacker@gmail.com', 'lasharadaviscpt@gmail.com')
   or name in ('Leah Hofacker', 'LaShara Davis');
