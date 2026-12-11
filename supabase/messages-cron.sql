-- Needs WhatsApp set up. Replace YOUR_PROJECT_REF and YOUR_CRON_SECRET, then Run.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('balak-scheduled-messages', '*/5 * * * *', $$
  select net.http_post(
    url     := 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/send-scheduled',
    headers := jsonb_build_object('x-cron-secret', 'YOUR_CRON_SECRET'),
    timeout_milliseconds := 60000
  );
$$);
