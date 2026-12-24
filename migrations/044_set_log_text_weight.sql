alter table set_logs
  alter column weight type text
  using case
    when weight is null then null
    else trim(weight::text)
  end;
