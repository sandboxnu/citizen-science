create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

create function private.poll_nws()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  url text := (select decrypted_secret from vault.decrypted_secrets where name = 'poll_nws_url');
  api_key text := (select decrypted_secret from vault.decrypted_secrets where name = 'poll_nws_key');
begin
  if url is null or api_key is null then
    return;
  end if;
  perform net.http_post(
    url := url,
    headers := jsonb_build_object('apikey', api_key, 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
end;
$$;

revoke all on function private.poll_nws() from public, anon, authenticated;

select cron.schedule('poll-nws', '*/5 * * * *', 'select private.poll_nws()');
